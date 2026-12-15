#!/usr/bin/env bash
# Ejecuta los chequeos de la Fase 0 dentro del contenedor de AWS CLI.
# Uso: chequeos.sh crear | verificar | iam
set -u -o pipefail

FASE="${1:?Uso: chequeos.sh crear|verificar|iam}"
export OBJ="${OBJETIVO:?Falta OBJETIVO (floci u oficial)}"
export A=/lab/archivos
export TMP="/estado/tmp/$OBJ"
COMPLETO="${COMPLETO:-0}"

mkdir -p "$TMP" /resultados/datos /resultados/registros
SALIDA="/resultados/datos/$OBJ-$FASE.tsv"
REGISTRO="/resultados/registros/$OBJ-$FASE.log"
: > "$SALIDA"
: > "$REGISTRO"

CUENTA="$(aws sts get-caller-identity --query Account --output text 2>/dev/null || true)"
export CUENTA="${CUENTA:-000000000000}"

# Ejecuta un comando con limite de tiempo. Deja en RC el codigo de salida
# y en DETALLE la ultima linea util de la salida.
correr() {
  local limite="$1" comando="$2" salida
  salida="$(timeout "$limite" bash -o pipefail -c "$comando" 2>&1)"
  RC=$?
  {
    echo "### $ACTUAL"
    echo "\$ $comando"
    echo "$salida"
    echo "(codigo de salida: $RC)"
    echo
  } >> "$REGISTRO"
  DETALLE="$(printf '%s\n' "$salida" | grep -v '^[[:space:]]*$' | tail -n 1 | tr '\t|' '  ' | cut -c1-180)"
  [ "$RC" -eq 124 ] && DETALLE="Sin respuesta dentro de ${limite}s"
  return 0
}

anotar() { printf '%s\t%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$4" "$5" >> "$SALIDA"; }

chk() {
  local nombre="$1" categoria="$2" tipo="$3" crear="$4" verificar="${5:-}"
  local limite=60
  ACTUAL="$nombre"

  if [ "$tipo" = pesado ]; then
    limite=420
    if [ "$COMPLETO" != 1 ]; then
      [ "$FASE" = crear ] && anotar "$nombre" "$categoria" "$tipo" OMITIDO "Solo con --completo"
      return 0
    fi
  fi

  case "$FASE" in
    crear)
      correr "$limite" "$crear"
      if [ "$RC" -eq 0 ]; then
        anotar "$nombre" "$categoria" "$tipo" OK ""
        printf '  ok        %s\n' "$nombre"
      else
        case "$DETALLE" in
          *SubscriptionRequiredException*)
            # AWS real responde lo mismo a una cuenta con el plan de soporte gratuito.
            anotar "$nombre" "$categoria" "$tipo" COMOREAL "$DETALLE"
            printf '  ok        %s (exige plan de soporte de pago, igual que AWS real)\n' "$nombre" ;;
          *UnknownOperationException*|*UnsupportedOperation*|*NotImplemented*|*"(404) when calling"*|*"(405) when calling"*)
            anotar "$nombre" "$categoria" "$tipo" NOEMULA "$DETALLE"
            printf '  no emula  %s\n' "$nombre" ;;
          *)
            anotar "$nombre" "$categoria" "$tipo" FALLA "$DETALLE"
            printf '  FALLA     %s\n' "$nombre" ;;
        esac
      fi
      ;;
    verificar)
      [ "$tipo" = consulta ] && return 0
      correr "$limite" "$verificar"
      if [ "$RC" -eq 0 ]; then
        anotar "$nombre" "$categoria" "$tipo" OK ""
        printf '  sigue     %s\n' "$nombre"
      else
        anotar "$nombre" "$categoria" "$tipo" FALLA "$DETALLE"
        printf '  PERDIDO   %s\n' "$nombre"
      fi
      ;;
  esac
}

# Prueba de permisos: compara lo que ocurre con lo que haria AWS real.
prueba_iam() {
  local nombre="$1" esperado="$2" comando="$3" obtenido coincide
  ACTUAL="IAM: $nombre"
  correr 60 "$comando"
  if [ "$RC" -eq 0 ]; then obtenido=permitido; else obtenido=denegado; fi
  if [ "$obtenido" = "$esperado" ]; then coincide=si; else coincide=no; fi
  [ "$obtenido" = permitido ] && DETALLE=""
  anotar "$nombre" "$esperado" "$obtenido" "$coincide" "$DETALLE"
  printf '  %-9s (AWS real: %-9s) %s\n' "$obtenido" "$esperado" "$nombre"
}

echo "== $OBJ: fase $FASE (cuenta $CUENTA) =="

if [ "$FASE" = iam ]; then
  if [ ! -s "$TMP/lector.llaves" ]; then
    echo "  No hay llaves del usuario lab-lector; se omiten las pruebas de permisos."
    exit 0
  fi
  # Las llaves viajan por variables de entorno para que no queden en el registro.
  LLAVE_ID="$(cut -f1 "$TMP/lector.llaves")"
  LLAVE_SECRETA="$(cut -f2 "$TMP/lector.llaves")"
  export LLAVE_ID LLAVE_SECRETA
  # Las pruebas corren como el usuario lab-lector (solo lectura de S3).
  COMO_LECTOR='unset AWS_SHARED_CREDENTIALS_FILE AWS_SESSION_TOKEN; export AWS_ACCESS_KEY_ID="$LLAVE_ID" AWS_SECRET_ACCESS_KEY="$LLAVE_SECRETA";'
  COMO_DESCONOCIDO='unset AWS_SHARED_CREDENTIALS_FILE AWS_SESSION_TOKEN; export AWS_ACCESS_KEY_ID=LLAVEINVENTADA000000 AWS_SECRET_ACCESS_KEY=llave-que-no-existe;'

  prueba_iam "El lector se identifica como lab-lector" permitido \
    "$COMO_LECTOR aws sts get-caller-identity --query Arn --output text | grep lab-lector"
  prueba_iam "El lector lista los buckets" permitido \
    "$COMO_LECTOR aws s3 ls"
  prueba_iam "El lector lee un objeto" permitido \
    "$COMO_LECTOR aws s3 cp s3://lab-datos-$OBJ/hola.txt -"
  prueba_iam "El lector crea un bucket" denegado \
    "$COMO_LECTOR aws s3 mb s3://lab-intruso-$OBJ"
  prueba_iam "El lector borra un objeto" denegado \
    "$COMO_LECTOR aws s3 rm s3://lab-datos-$OBJ/historico/hola.txt"
  prueba_iam "El lector crea una cola SQS" denegado \
    "$COMO_LECTOR aws sqs create-queue --queue-name lab-cola-intrusa"
  prueba_iam "El lector lee una tabla DynamoDB" denegado \
    "$COMO_LECTOR aws dynamodb scan --table-name lab-tabla"
  prueba_iam "El lector crea un usuario IAM" denegado \
    "$COMO_LECTOR aws iam create-user --user-name lab-intruso"
  prueba_iam "El lector lee un secreto" denegado \
    "$COMO_LECTOR aws secretsmanager get-secret-value --secret-id lab/secreto"
  prueba_iam "Una llave inexistente lista los buckets" denegado \
    "$COMO_DESCONOCIDO aws s3 ls"
  exit 0
fi

# shellcheck source=/dev/null
. /lab/servicios.sh
echo "== $OBJ: fase $FASE terminada =="
