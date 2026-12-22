#!/usr/bin/env bash
# Comando único del laboratorio AWS local.
# Ejecuta "bash lab.sh ayuda" para ver las órdenes disponibles.
set -u
ORIGEN="$PWD"
cd "$(dirname "$0")" || exit 1

DC="docker compose"
RUN="docker compose --profile herramientas run --rm"

ayuda() {
  cat <<'FIN'
Uso: bash lab.sh <orden>

  iniciar              Levanta el laboratorio y el portal de cursos. La primera vez descarga
                       y construye las imágenes.
  detener              Detiene todo. El estado de Floci queda guardado.
  estado               Muestra qué está encendido y las direcciones de acceso.

  consola              Terminal con AWS CLI contra Floci, como cuenta raíz.
  consola oficial      Terminal con AWS CLI contra AWS Emulator.
  como <perfil>        Terminal con AWS CLI contra Floci usando un perfil guardado
                       (un usuario IAM configurado con "aws configure --profile <perfil>").
  aws <argumentos>     Ejecuta un comando de AWS CLI contra Floci.  Ej.: bash lab.sh aws s3 ls
  oficial aws <args>   Ejecuta un comando de AWS CLI contra AWS Emulator.

  entorno              Muestra las variables para usar un AWS CLI o SDK instalado en tu equipo.
  entorno oficial      Lo mismo, para AWS Emulator.
  reiniciar-oficial    Reinicia AWS Emulator (queda vacío) y aplica los puntos de control.
  borrar-todo          Borra todo el estado del laboratorio. Pide confirmación.

  exportar [archivo]   Guarda el laboratorio completo en un solo archivo para llevarlo a otro
                       equipo: el curso, tu avance, los recursos creados, las bases de datos
                       y las imágenes de Docker. Con --sin-imagenes el archivo queda liviano,
                       pero el otro equipo necesita internet para descargarlas.
  importar             Se ejecuta en el otro equipo, dentro de la carpeta que resulta de
                       descomprimir el archivo exportado.

Carpetas:
  trabajo/             Tus archivos. En la consola aparece como /trabajo.
  puntos-de-control/   Scripts que reconstruyen AWS Emulator cada vez que arranca.
  estado/              Datos de los emuladores. No la edites a mano.
FIN
}

fallo() { printf 'ERROR: %s\n' "$1" >&2; exit 1; }

requisitos() {
  command -v docker >/dev/null 2>&1 || fallo "Docker no está instalado. Instala Docker Desktop u OrbStack."
  docker info >/dev/null 2>&1 || fallo "Docker no está en ejecución. Ábrelo y repite."
  docker compose version >/dev/null 2>&1 || fallo "Falta Docker Compose v2."
  case "$(uname -m)" in
    arm64|aarch64) export RPM_ARCH=aarch64 ;;
    x86_64|amd64) export RPM_ARCH=x86_64 ;;
    *) fallo "Procesador no soportado: $(uname -m)" ;;
  esac
}

encendido() { [ -n "$($DC ps -q --status running "$1" 2>/dev/null)" ]; }

exigir_encendido() {
  encendido floci || fallo "El laboratorio está detenido. Ejecuta: bash lab.sh iniciar"
}

exigir_oficial() {
  encendido aws-emulator || fallo "AWS Emulator no está encendido. Ejecuta: bash lab.sh iniciar"
  [ -f estado/aws-emulator/9297/ca.pem ] || fallo "AWS Emulator todavía está arrancando. Espera unos segundos y repite."
}

esperar_floci() {
  local i
  for i in $(seq 1 60); do
    $RUN -T cli-floci -c 'aws sts get-caller-identity >/dev/null 2>&1' >/dev/null 2>&1 && return 0
    sleep 2
  done
  return 1
}

preparar_oficial() {
  # Si quedó de antes la carpeta de llaves vacía, AWS Emulator puede no arrancar
  # ("Operation not permitted"). rmdir la quita solo si no tiene nada dentro.
  rmdir estado/aws-emulator/9297 2>/dev/null
  return 0
}

esperar_oficial() {
  local i
  for i in $(seq 1 60); do
    # Si el contenedor se cerró al arrancar, no tiene sentido seguir esperando.
    [ -n "$($DC ps -aq --status exited aws-emulator 2>/dev/null)" ] && return 1
    if [ -f estado/aws-emulator/9297/ca.pem ] && \
       $RUN -T cli-oficial -c 'aws sts get-caller-identity >/dev/null 2>&1' >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  return 1
}

puntos_de_control() {
  local n=0 f
  for f in puntos-de-control/*.sh; do
    [ -f "$f" ] || continue
    n=$((n+1))
    printf '  aplicando %s\n' "$(basename "$f")"
    $RUN -T cli-oficial "/puntos-de-control/$(basename "$f")" || printf '  AVISO: %s terminó con error\n' "$(basename "$f")"
  done
  [ "$n" -eq 0 ] && echo "  (no hay puntos de control; AWS Emulator parte vacío)"
  return 0
}

detener_creados_por_floci() {
  local c
  anotar_imagenes
  c="$(docker ps -q --filter label=floci=true)"
  [ -n "$c" ] && docker stop $c >/dev/null
  return 0
}

# Imagen pequeña del propio laboratorio que trae "tar". Se usa para leer y escribir
# archivos que pertenecen a los contenedores.
UTIL="davireis/stackport:${STACKPORT_TAG:-0.4.16}"

arquitectura() {
  case "$(uname -m)" in
    arm64|aarch64) echo arm64 ;;
    *) echo amd64 ;;
  esac
}

en_contenedor() {
  # Ejecuta un comando de shell con la carpeta del laboratorio montada en /kit.
  docker run --rm --user 0 -e DUENO="$(id -u):$(id -g)" -v "$PWD:/kit" --entrypoint sh "$UTIL" -c "$1"
}

imagenes_de_floci() {
  # Imágenes con las que Floci creó contenedores para Lambda, EC2 y RDS.
  local c
  for c in $(docker ps -aq --filter label=floci=true) $(docker ps -aq --filter name=floci-aws-); do
    docker image inspect --format '{{range .RepoTags}}{{println .}}{{end}}' \
      "$(docker inspect --format '{{.Image}}' "$c" 2>/dev/null)" 2>/dev/null
  done
}

anotar_imagenes() {
  # Floci elimina varios de sus contenedores al detenerlos. Se anota qué imágenes usó
  # para poder incluirlas en una exportación aunque el laboratorio esté apagado.
  [ -d estado ] || return 0
  { cat estado/imagenes-usadas.txt 2>/dev/null; imagenes_de_floci; } \
    | grep -v '<none>' | grep . | sort -u > estado/.imagenes.tmp 2>/dev/null \
    && mv estado/.imagenes.tmp estado/imagenes-usadas.txt 2>/dev/null
  return 0
}

imagenes_del_laboratorio() {
  # Las del archivo compose, las de Floci y las que Floci usó para Lambda, EC2 y RDS.
  {
    $DC --profile herramientas config --images 2>/dev/null
    docker images --format '{{.Repository}}:{{.Tag}}' | grep '^floci/'
    imagenes_de_floci
    cat estado/imagenes-usadas.txt 2>/dev/null
  } | grep -v '<none>' | sort -u | while read -r i; do
    [ -n "$i" ] && docker image inspect "$i" >/dev/null 2>&1 && echo "$i"
  done
}

tamano() { du -h "$1" 2>/dev/null | cut -f1; }

huella_stackport() {
  # Resume el contenido de la carpeta stackport, para saber si la imagen está al día.
  (cd stackport && find . -type f | LC_ALL=C sort | while read -r f; do printf '%s\n' "$f"; cat "$f"; done) | cksum | cut -d' ' -f1
}

preparar_stackport() {
  # StackPort se construye en este equipo con los formularios del curso: la primera vez
  # y cada vez que cambia la carpeta stackport. Si no se puede, se usa la imagen oficial.
  local huella actual
  huella="$(huella_stackport)"
  actual="$(docker image inspect --format '{{index .Config.Labels "nube-desde-cero.huella"}}' aws-lab/stackport:local 2>/dev/null)"
  [ "$huella" = "$actual" ] && return 0
  echo "== Construyendo StackPort con los formularios del curso (la primera vez tarda unos minutos) =="
  if HUELLA_STACKPORT="$huella" $DC build stackport; then
    return 0
  fi
  if ! docker image inspect aws-lab/stackport:local >/dev/null 2>&1; then
    echo "AVISO: no se pudo construir StackPort. Se usa la versión oficial, sin los botones Create."
    docker image inspect "$UTIL" >/dev/null 2>&1 || docker pull "$UTIL" >/dev/null
    docker tag "$UTIL" aws-lab/stackport:local 2>/dev/null
  else
    echo "AVISO: no se pudo actualizar StackPort. Sigue la versión que ya estaba construida."
  fi
}

anotar_formularios() {
  # Deja anotado para el portal si StackPort quedó con los formularios del curso.
  local huella
  huella="$(docker image inspect --format '{{index .Config.Labels "nube-desde-cero.huella"}}' aws-lab/stackport:local 2>/dev/null)"
  if [ -n "$huella" ]; then echo si; else echo no; fi > estado/stackport/formularios
}

direcciones() {
  cat <<'FIN'
  Portal de cursos                       http://localhost:8090
  StackPort, la consola web              http://localhost:8080
  Consola de Floci                       http://localhost:4566/_floci/ui
  API de Floci                           http://localhost:4566
  API de AWS Emulator                    https://127.0.0.1:9297
  Bases de datos de RDS                  localhost, puertos 7001 a 7020
FIN
}

orden="${1:-ayuda}"
[ $# -gt 0 ] && shift

case "$orden" in
  ayuda|-h|--help)
    ayuda
    ;;

  iniciar)
    requisitos
    mkdir -p estado/floci estado/aws-emulator estado/stackport estado/aws-cli estado/curso estado/tmp resultados trabajo puntos-de-control
    chmod a+rwx estado/aws-emulator 2>/dev/null || true

    preparar_stackport
    anotar_formularios
    echo "== Iniciando Floci, StackPort y el portal de cursos =="
    $DC up -d floci stackport curso || fallo "No se pudo iniciar. Si el mensaje dice toomanyrequests, ejecuta docker login o espera una hora."
    esperar_floci || fallo "Floci no respondió. Revisa: docker compose logs floci"

    echo "== Iniciando AWS Emulator =="
    oficial_responde=0
    ya_estaba=0; encendido aws-emulator && ya_estaba=1
    [ "$ya_estaba" = 1 ] || preparar_oficial
    # La imagen se construye en este equipo y no existe en ningún registro. Si falta, se
    # construye antes de encender, para que Compose no intente descargarla primero.
    if ! docker image inspect aws-lab/aws-emulator:local >/dev/null 2>&1; then
      echo "Construyendo la imagen de AWS Emulator; solo ocurre la primera vez."
      $DC build aws-emulator || echo "AVISO: no se pudo construir la imagen de AWS Emulator."
    fi
    if ! $DC up -d aws-emulator; then
      echo "AVISO: no se pudo construir o iniciar AWS Emulator. Floci y StackPort siguen disponibles."
    elif ! esperar_oficial; then
      echo "AVISO: AWS Emulator no respondió. Revisa: docker compose logs aws-emulator"
    else
      oficial_responde=1
      if [ "$ya_estaba" = 0 ]; then
        echo "== Puntos de control de AWS Emulator =="
        puntos_de_control
      fi
    fi

    echo
    if [ "$oficial_responde" = 1 ]; then
      echo "Laboratorio encendido."
    else
      echo "Laboratorio encendido, pero AWS Emulator no responde."
      echo "Solo afecta a los pasos que lo usan: el último del laboratorio del módulo 0 y el de AWS Config del módulo 9."
    fi
    direcciones
    ;;

  detener)
    requisitos
    detener_creados_por_floci
    $DC --profile herramientas stop
    echo "Laboratorio detenido. El estado de Floci queda guardado; AWS Emulator partirá vacío."
    ;;

  estado)
    requisitos
    for s in floci stackport curso aws-emulator; do
      if encendido "$s"; then printf '  %-14s encendido\n' "$s"; else printf '  %-14s detenido\n' "$s"; fi
    done
    creados="$(docker ps --filter label=floci=true --format '{{.Names}}' | wc -l | tr -d ' ')"
    printf '  Contenedores creados por Floci (Lambda, EC2, RDS): %s en ejecución\n' "$creados"
    if encendido floci; then echo; direcciones; fi
    ;;

  consola)
    requisitos
    if [ "${1:-}" = oficial ]; then
      exigir_oficial
      exec $RUN -e LAB_ETIQUETA="oficial" cli-oficial --rcfile /lab/consola.rc -i
    fi
    exigir_encendido
    exec $RUN -e LAB_ETIQUETA="floci raíz" cli-floci --rcfile /lab/consola.rc -i
    ;;

  como)
    requisitos; exigir_encendido
    perfil="${1:-}"
    [ -n "$perfil" ] || fallo "Indica el perfil. Ej.: bash lab.sh como ana"
    grep -q "^\[$perfil\]" estado/aws-cli/credentials 2>/dev/null || \
      grep -q "^\[profile $perfil\]" estado/aws-cli/config 2>/dev/null || \
      fallo "No existe el perfil '$perfil'. Créalo en la consola con: aws configure --profile $perfil"
    shift
    if [ $# -gt 0 ]; then
      exec $RUN -T -e AWS_PROFILE="$perfil" cli-floci -c 'unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY; "$@"' lab "$@"
    fi
    exec $RUN -e AWS_PROFILE="$perfil" -e LAB_ETIQUETA="floci $perfil" cli-floci --rcfile /lab/consola.rc -i
    ;;

  aws)
    requisitos; exigir_encendido
    exec $RUN -T cli-floci -c 'aws "$@"' lab "$@"
    ;;

  oficial)
    requisitos; exigir_oficial
    [ "${1:-}" = aws ] || fallo "Uso: bash lab.sh oficial aws <argumentos>"
    shift
    exec $RUN -T cli-oficial -c 'aws "$@"' lab "$@"
    ;;

  entorno)
    if [ "${1:-}" = oficial ]; then
      d="$PWD/estado/aws-emulator/9297"
      [ -f "$d/ca.pem" ] || fallo "AWS Emulator no está encendido."
      cat <<FIN
# Pega estas líneas en tu terminal. Las llaves cambian cada vez que AWS Emulator arranca.
export AWS_ENDPOINT_URL=https://127.0.0.1:9297
export AWS_SHARED_CREDENTIALS_FILE="$d/emulator_credentials"
export AWS_CA_BUNDLE="$d/ca.pem"
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
export AWS_EC2_METADATA_DISABLED=true AWS_DISABLE_HOST_PREFIX_INJECTION=true
unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_PROFILE
FIN
    else
      cat <<'FIN'
# Pega estas líneas en tu terminal para usar Floci como cuenta raíz.
export AWS_ENDPOINT_URL=http://localhost:4566
export AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
export AWS_EC2_METADATA_DISABLED=true
unset AWS_SESSION_TOKEN AWS_PROFILE AWS_CA_BUNDLE AWS_SHARED_CREDENTIALS_FILE
FIN
    fi
    ;;

  reiniciar-oficial)
    requisitos
    encendido stackport || fallo "El laboratorio está detenido. Ejecuta: bash lab.sh iniciar"
    echo "== Reiniciando AWS Emulator =="
    $DC stop aws-emulator >/dev/null 2>&1
    preparar_oficial
    $DC up -d aws-emulator || fallo "No se pudo iniciar AWS Emulator."
    esperar_oficial || fallo "AWS Emulator no respondió."
    echo "== Puntos de control =="
    puntos_de_control
    ;;

  borrar-todo)
    requisitos
    echo "Esto borra los usuarios, recursos y bases de datos del laboratorio."
    echo "No toca las carpetas trabajo/ ni puntos-de-control/."
    printf 'Escribe BORRAR para confirmar: '
    read -r respuesta
    [ "$respuesta" = BORRAR ] || { echo "Cancelado."; exit 0; }
    $DC --profile herramientas down --remove-orphans >/dev/null 2>&1
    c="$( { docker ps -aq --filter label=floci=true; docker ps -aq --filter name=floci-aws-; } | sort -u)"
    [ -n "$c" ] && docker rm -f $c >/dev/null
    v="$( { docker volume ls -q --filter label=floci=true; docker volume ls -q --filter name=floci-aws-; } | sort -u)"
    [ -n "$v" ] && docker volume rm $v >/dev/null
    # Los archivos los crean los contenedores, por eso se borran desde uno.
    docker run --rm -v "$PWD:/kit" --entrypoint sh "amazon/aws-cli:${AWS_CLI_TAG:-2.43.0}" -c 'rm -rf /kit/estado /kit/resultados' 2>/dev/null || rm -rf estado resultados
    echo "Estado borrado. Ejecuta: bash lab.sh iniciar"
    ;;

  exportar)
    requisitos
    sin_imagenes=0; destino=""
    while [ $# -gt 0 ]; do
      case "$1" in
        --sin-imagenes) sin_imagenes=1 ;;
        -*) fallo "Opción desconocida: $1" ;;
        *) destino="$1" ;;
      esac
      shift
    done
    base="$(basename "$PWD")"
    [ -n "$destino" ] || destino="$(dirname "$PWD")/nube-desde-cero-$(date +%Y%m%d-%H%M).tar"
    case "$destino" in /*) ;; *) destino="$ORIGEN/$destino" ;; esac
    case "$destino" in "$PWD"/*) fallo "Elige un destino fuera de la carpeta del laboratorio." ;; esac
    [ -e "$destino" ] && fallo "Ya existe $destino. Bórralo o indica otro nombre."
    [ -d "$(dirname "$destino")" ] || fallo "No existe la carpeta $(dirname "$destino")."
    docker image inspect "$UTIL" >/dev/null 2>&1 || fallo "Faltan las imágenes del laboratorio. Ejecuta primero: bash lab.sh iniciar"

    estaba=0; encendido floci && estaba=1
    if [ "$estaba" = 1 ]; then
      echo "== Deteniendo el laboratorio para copiar un estado consistente =="
      detener_creados_por_floci
      $DC --profile herramientas stop >/dev/null 2>&1
    fi

    [ -d _exportacion ] && en_contenedor 'rm -rf /kit/_exportacion'
    mkdir -p _exportacion/volumenes
    arquitectura > _exportacion/arquitectura.txt

    echo "== Estado de los emuladores y avance de los cursos =="
    if [ -d estado ]; then
      # Las llaves de AWS Emulator cambian en cada arranque: no se llevan.
      en_contenedor 'cd /kit && tar -cf _exportacion/estado.tar --exclude estado/aws-emulator --exclude estado/tmp estado' \
        || fallo "No se pudo copiar la carpeta estado."
    else
      echo "  (el laboratorio no tiene estado todavía)"
    fi

    echo "== Volúmenes de datos (bases de RDS y discos de EC2) =="
    n=0
    for v in $(docker volume ls -q --filter label=floci=true); do
      n=$((n+1))
      printf '  %s\n' "$v"
      docker volume inspect --format '{{range $k, $x := .Labels}}{{$k}}={{$x}}{{println}}{{end}}' "$v" \
        > "_exportacion/volumenes/$v.etiquetas"
      docker run --rm --user 0 -v "$v:/origen:ro" -v "$PWD/_exportacion/volumenes:/salida" \
        --entrypoint sh "$UTIL" -c "tar -C /origen -czf '/salida/$v.tar.gz' ." \
        || fallo "No se pudo copiar el volumen $v."
    done
    [ "$n" -eq 0 ] && echo "  (no hay)"

    if [ "$sin_imagenes" = 0 ]; then
      echo "== Imágenes de Docker (es el paso más lento) =="
      lista="$(imagenes_del_laboratorio)"
      printf '%s\n' "$lista" | sed 's/^/  /'
      printf '%s\n' "$lista" > _exportacion/imagenes.txt
      # shellcheck disable=SC2086
      docker save -o _exportacion/imagenes.tar $lista || fallo "No se pudieron guardar las imágenes."
    else
      echo "== Imágenes de Docker: omitidas (--sin-imagenes) =="
    fi

    echo "== Empaquetando =="
    COPYFILE_DISABLE=1 tar -cf "$destino" -C "$(dirname "$PWD")" \
      --exclude "$base/estado" --exclude "$base/resultados" --exclude '__pycache__' --exclude '.DS_Store' \
      "$base" || fallo "No se pudo crear $destino."
    en_contenedor 'rm -rf /kit/_exportacion'

    echo
    echo "Listo: $destino ($(tamano "$destino"))"
    echo "En el otro equipo, con Docker instalado y abierto:"
    echo "  tar -xf $(basename "$destino")"
    echo "  cd $base"
    echo "  bash lab.sh importar"
    echo "  bash lab.sh iniciar"
    [ "$estaba" = 1 ] && { echo; echo "Este laboratorio quedó detenido. Para seguir aquí: bash lab.sh iniciar"; }
    exit 0
    ;;

  importar)
    requisitos
    [ -d _exportacion ] || fallo "No hay nada que importar. Esta orden se usa dentro de la carpeta que resulta de descomprimir un archivo creado con 'bash lab.sh exportar'."
    if [ -n "$(ls -A estado/floci 2>/dev/null)" ]; then
      fallo "Esta carpeta ya tiene un laboratorio con datos. Si quieres reemplazarlo, ejecuta 'bash lab.sh borrar-todo' y repite."
    fi
    for f in _exportacion/volumenes/*.tar.gz; do
      [ -f "$f" ] || continue
      v="$(basename "$f" .tar.gz)"
      docker volume inspect "$v" >/dev/null 2>&1 && \
        fallo "Este equipo ya tiene el volumen $v de otro laboratorio. Ejecuta 'bash lab.sh borrar-todo' y repite."
    done

    origen="$(cat _exportacion/arquitectura.txt 2>/dev/null)"
    if [ ! -f _exportacion/imagenes.tar ]; then
      echo "== El archivo no trae imágenes: se descargarán al iniciar (requiere internet) =="
    elif [ "$origen" != "$(arquitectura)" ]; then
      echo "== Las imágenes guardadas son para $origen y este equipo es $(arquitectura) =="
      echo "   Se omiten. Las correctas se descargarán al iniciar (requiere internet)."
    else
      echo "== Cargando las imágenes de Docker (es el paso más lento) =="
      docker load -i _exportacion/imagenes.tar | sed 's/^/  /' || fallo "No se pudieron cargar las imágenes."
    fi
    docker image inspect "$UTIL" >/dev/null 2>&1 || docker pull "$UTIL" \
      || fallo "No se pudo descargar $UTIL. Revisa la conexión a internet."

    echo "== Estado de los emuladores y avance de los cursos =="
    mkdir -p estado
    if [ -f _exportacion/estado.tar ]; then
      en_contenedor 'cd /kit && tar -xf _exportacion/estado.tar && chown "$DUENO" estado estado/* 2>/dev/null; true' \
        || fallo "No se pudo restaurar la carpeta estado."
    fi

    echo "== Volúmenes de datos =="
    n=0
    for f in _exportacion/volumenes/*.tar.gz; do
      [ -f "$f" ] || continue
      n=$((n+1))
      v="$(basename "$f" .tar.gz)"
      printf '  %s\n' "$v"
      etiquetas=""
      while IFS= read -r l; do
        [ -n "$l" ] && etiquetas="$etiquetas --label $l"
      done < "_exportacion/volumenes/$v.etiquetas"
      # shellcheck disable=SC2086
      docker volume create $etiquetas "$v" >/dev/null || fallo "No se pudo crear el volumen $v."
      docker run --rm --user 0 -v "$v:/destino" -v "$PWD/_exportacion/volumenes:/entrada:ro" \
        --entrypoint sh "$UTIL" -c "tar -C /destino -xzf '/entrada/$v.tar.gz'" \
        || fallo "No se pudo restaurar el volumen $v."
    done
    [ "$n" -eq 0 ] && echo "  (no hay)"

    en_contenedor 'rm -rf /kit/_exportacion'
    echo
    echo "Importación terminada. Ejecuta: bash lab.sh iniciar"
    ;;

  *)
    echo "Orden desconocida: $orden"; echo
    ayuda
    exit 2
    ;;
esac
