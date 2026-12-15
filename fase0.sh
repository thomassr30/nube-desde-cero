#!/usr/bin/env bash
# Diagnóstico del laboratorio AWS local (Fase 0): levanta Floci, AWS Emulator y
# StackPort, ejecuta los chequeos y genera resultados/matriz.md.
# Necesita partir con el laboratorio vacío; para el uso diario está lab.sh.
#
# Uso:
#   bash fase0.sh              chequeos livianos (unos minutos)
#   bash fase0.sh --completo   agrega Lambda, EC2 y RDS con contenedores reales
#   bash fase0.sh --limpio     borra el estado anterior del laboratorio antes de partir
#   bash fase0.sh --apagar     detiene el laboratorio
set -u
cd "$(dirname "$0")" || exit 1

COMPLETO=0; LIMPIO=0; APAGAR=0
for arg in "$@"; do
  case "$arg" in
    --completo) COMPLETO=1 ;;
    --limpio) LIMPIO=1 ;;
    --apagar) APAGAR=1 ;;
    *) echo "Opción desconocida: $arg"; exit 2 ;;
  esac
done
export COMPLETO

titulo() { printf '\n== %s ==\n' "$1"; }
fallo() { printf '\nERROR: %s\n' "$1" >&2; exit 1; }

# --- Requisitos ---
command -v docker >/dev/null 2>&1 || fallo "Docker no está instalado. Instala Docker Desktop u OrbStack y vuelve a ejecutar."
docker info >/dev/null 2>&1 || fallo "Docker está instalado pero no está en ejecución. Ábrelo y vuelve a ejecutar."
docker compose version >/dev/null 2>&1 || fallo "Falta Docker Compose v2 (viene incluido en Docker Desktop y OrbStack)."

case "$(uname -m)" in
  arm64|aarch64) export RPM_ARCH=aarch64 ;;
  x86_64|amd64) export RPM_ARCH=x86_64 ;;
  *) fallo "Procesador no soportado: $(uname -m)" ;;
esac

DC="docker compose"
CLI="docker compose --profile herramientas run --rm -T"

if [ "$APAGAR" = 1 ]; then
  $DC --profile herramientas down --remove-orphans
  # Contenedores que Floci crea por su cuenta (Lambda, EC2, RDS, consola web).
  creados="$(docker ps -q --filter label=floci=true)"
  [ -n "$creados" ] && docker stop $creados >/dev/null
  echo "Laboratorio detenido. El estado sigue guardado en la carpeta estado/."
  exit 0
fi

if [ "$LIMPIO" = 1 ]; then
  if [ -d estado/floci ] && [ -n "$(ls -A estado/floci 2>/dev/null)" ]; then
    echo "--limpio borra todos los usuarios, recursos y bases de datos del laboratorio."
    printf 'Escribe BORRAR para confirmar: '
    read -r respuesta
    [ "$respuesta" = BORRAR ] || { echo "Cancelado."; exit 0; }
  fi
  titulo "Borrando el estado anterior"
  $DC --profile herramientas down --remove-orphans >/dev/null 2>&1
  # Contenedores y volúmenes que Floci creó por su cuenta (Lambda, EC2, RDS, consola web).
  creados="$(docker ps -aq --filter label=floci=true)"
  [ -n "$creados" ] && docker rm -f $creados >/dev/null
  volumenes="$(docker volume ls -q --filter label=floci=true)"
  [ -n "$volumenes" ] && docker volume rm $volumenes >/dev/null
  # Los archivos los crean los contenedores, por eso se borran desde uno.
  docker run --rm -v "$PWD:/kit" --entrypoint sh amazon/aws-cli:latest -c 'rm -rf /kit/estado /kit/resultados' 2>/dev/null || rm -rf estado resultados
fi

if [ -d estado/floci ] && [ -n "$(ls -A estado/floci 2>/dev/null)" ]; then
  fallo "El laboratorio ya tiene estado guardado y este diagnóstico necesita partir vacío. Para borrarlo todo y repetir: bash fase0.sh --limpio"
fi

mkdir -p estado/floci estado/aws-emulator estado/stackport estado/aws-cli estado/tmp resultados/datos resultados/registros trabajo puntos-de-control
chmod a+rwx estado/aws-emulator 2>/dev/null || true

esperar_floci() {
  local i
  for i in $(seq 1 60); do
    if $CLI cli-floci -c 'aws sts get-caller-identity >/dev/null 2>&1' >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  return 1
}

esperar_oficial() {
  local i
  for i in $(seq 1 60); do
    if [ -f estado/aws-emulator/9297/ca.pem ] && \
       $CLI cli-oficial -c 'aws sts get-caller-identity >/dev/null 2>&1' >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  return 1
}

# --- Arranque ---
titulo "Descargando imágenes e iniciando Floci"
$DC up -d floci || fallo "No se pudo iniciar Floci. Si el mensaje dice toomanyrequests, ejecuta docker login o espera una hora y repite."
esperar_floci || fallo "Floci no respondió. Revisa: docker compose logs floci"

titulo "Iniciando la consola StackPort"
$DC up -d stackport || echo "AVISO: no se pudo iniciar StackPort; los chequeos siguen sin la consola."

OFICIAL=1
titulo "Construyendo e iniciando AWS Emulator (descarga unos 250 MB)"
if ! $DC up -d --build aws-emulator; then
  OFICIAL=0
  echo "AVISO: no se pudo construir AWS Emulator; se sigue solo con Floci."
elif ! esperar_oficial; then
  OFICIAL=0
  echo "AVISO: AWS Emulator no respondió; se sigue solo con Floci. Revisa: docker compose logs aws-emulator"
fi

{
  echo "Equipo: $(uname -s) $(uname -m)"
  echo "Floci: $(docker inspect --format '{{index .Config.Labels "org.opencontainers.image.version"}}' "$($DC ps -q floci)" 2>/dev/null || echo desconocida), almacenamiento persistent, IAM exigido"
  if [ "$OFICIAL" = 1 ]; then
    echo "AWS Emulator: $($DC exec -T aws-emulator aws-emulator --version 2>/dev/null | head -n 1 | sed 's/^Version: //' || echo desconocida)"
  fi
  [ "$COMPLETO" = 1 ] && echo "Modo: completo (con contenedores reales)" || echo "Modo: liviano"
} > resultados/datos/versiones.txt

# --- Chequeos en Floci ---
titulo "Floci: creando recursos"
$CLI cli-floci /lab/chequeos.sh crear

titulo "Floci: deteniendo e iniciando para probar la persistencia"
$DC stop floci
$DC start floci
esperar_floci || fallo "Floci no volvió a responder tras el reinicio."

titulo "Floci: verificando qué sobrevivió"
$CLI cli-floci /lab/chequeos.sh verificar

titulo "Floci: pruebas de permisos IAM"
$CLI cli-floci /lab/chequeos.sh iam

# --- Chequeos en AWS Emulator ---
if [ "$OFICIAL" = 1 ]; then
  titulo "AWS Emulator: creando recursos"
  $CLI cli-oficial /lab/chequeos.sh crear
  titulo "AWS Emulator: pruebas de permisos IAM"
  $CLI cli-oficial /lab/chequeos.sh iam
fi

titulo "Generando la matriz"
$CLI cli-floci /lab/matriz.sh

cat <<FIN

Listo. Resultado: resultados/matriz.md

El laboratorio queda encendido, con los recursos de prueba creados.
  Consola StackPort      http://localhost:8080
  Consola de Floci       http://localhost:4566/_floci/ui
Para detenerlo:          bash lab.sh detener
Para partir de cero:     bash lab.sh borrar-todo
FIN
