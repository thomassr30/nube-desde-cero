#!/usr/bin/env bash
# Combina los resultados de la Fase 0 en resultados/matriz.md.
set -u
D=/resultados/datos
OUT=/resultados/matriz.md

declare -A F_CREA F_DET F_VER O_CREA O_DET TIPO CAT
ORDEN=()

leer_creacion() { # archivo destino(F|O)
  local archivo="$1" quien="$2" nombre categoria tipo res det
  [ -f "$archivo" ] || return 0
  while IFS=$'\t' read -r nombre categoria tipo res det; do
    [ -n "$nombre" ] || continue
    if [ -z "${CAT[$nombre]+x}" ]; then ORDEN+=("$nombre"); fi
    CAT[$nombre]="$categoria"; TIPO[$nombre]="$tipo"
    if [ "$quien" = F ]; then F_CREA[$nombre]="$res"; F_DET[$nombre]="$det"
    else O_CREA[$nombre]="$res"; O_DET[$nombre]="$det"; fi
  done < "$archivo"
}

leer_creacion "$D/floci-crear.tsv" F
leer_creacion "$D/oficial-crear.tsv" O
if [ -f "$D/floci-verificar.tsv" ]; then
  while IFS=$'\t' read -r nombre _ _ res _; do
    [ -n "$nombre" ] && F_VER[$nombre]="$res"
  done < "$D/floci-verificar.tsv"
fi

HAY_OFICIAL=0; [ -s "$D/oficial-crear.tsv" ] && HAY_OFICIAL=1
HAY_VERIF=0; [ -s "$D/floci-verificar.tsv" ] && HAY_VERIF=1

palabra() { case "${1:-}" in OK) echo "Sí";; COMOREAL) echo "Sí, como AWS real";; NOEMULA) echo "No lo emula";; FALLA) echo "**Falla**";; OMITIDO) echo "No probado";; *) echo "—";; esac; }
responde() { [ "${1:-}" = OK ] || [ "${1:-}" = COMOREAL ]; }

total=0; f_ok=0; o_ok=0; est=0; per=0; f_no=0; o_no=0; f_mal=0; o_mal=0
for n in "${ORDEN[@]}"; do
  [ "${F_CREA[$n]:-}" = OMITIDO ] && continue
  total=$((total+1))
  responde "${F_CREA[$n]:-}" && f_ok=$((f_ok+1))
  responde "${O_CREA[$n]:-}" && o_ok=$((o_ok+1))
  [ "${F_CREA[$n]:-}" = NOEMULA ] && f_no=$((f_no+1))
  [ "${O_CREA[$n]:-}" = NOEMULA ] && o_no=$((o_no+1))
  [ "${F_CREA[$n]:-}" = FALLA ] && f_mal=$((f_mal+1))
  [ "${O_CREA[$n]:-}" = FALLA ] && o_mal=$((o_mal+1))
  if [ "${TIPO[$n]}" != consulta ] && [ "${F_CREA[$n]:-}" = OK ]; then
    est=$((est+1)); [ "${F_VER[$n]:-}" = OK ] && per=$((per+1))
  fi
done

{
  echo "# Matriz de compatibilidad - Fase 0"
  echo
  echo "Generada el $(date -u '+%Y-%m-%d %H:%M') UTC."
  [ -f /resultados/datos/versiones.txt ] && { echo; sed 's/^/- /' /resultados/datos/versiones.txt; }
  echo
  echo "## Resumen"
  echo
  echo "- Chequeos ejecutados: $total"
  echo "- Floci responde correctamente: $f_ok de $total ($f_no no los emula, $f_mal fallas)"
  if [ "$HAY_VERIF" = 1 ]; then
    echo "- Floci conserva el recurso tras reiniciar: $per de $est recursos creados"
  else
    echo "- Persistencia de Floci: no se probó"
  fi
  if [ "$HAY_OFICIAL" = 1 ]; then
    echo "- AWS Emulator responde correctamente: $o_ok de $total ($o_no no los emula, $o_mal fallas)"
  else
    echo "- AWS Emulator: no se probó (no se pudo construir o iniciar)"
  fi
  echo
  echo "Cómo leer las columnas: *Funciona* indica que la operación terminó sin error."
  echo "*Persiste* indica que el recurso seguía ahí después de detener e iniciar Floci;"
  echo "en los chequeos de solo consulta no aplica. AWS Emulator guarda todo en memoria,"
  echo "por eso no tiene columna de persistencia."
  echo
  echo "*No lo emula* significa que el emulador no tiene ese servicio u operación: no se"
  echo "corrige con configuración. *Falla* es un error inesperado y conviene revisarlo."
  echo "*Sí, como AWS real* marca los servicios que exigen un plan de soporte de pago:"
  echo "AWS real responde el mismo error a una cuenta con el plan gratuito."

  anterior=""
  for n in "${ORDEN[@]}"; do
    if [ "${CAT[$n]}" != "$anterior" ]; then
      anterior="${CAT[$n]}"
      echo
      echo "## $anterior"
      echo
      echo "| Chequeo | Floci funciona | Floci persiste | AWS Emulator funciona | Observación |"
      echo "|---|---|---|---|---|"
    fi
    persiste="No aplica"
    if [ "${TIPO[$n]}" != consulta ]; then
      if responde "${F_CREA[$n]:-}" && [ "$HAY_VERIF" = 1 ]; then persiste="$(palabra "${F_VER[$n]:-}")"; else persiste="—"; fi
    fi
    obs=""
    [ "${F_CREA[$n]:-}" = FALLA ] && obs="Floci: ${F_DET[$n]:-}"
    if [ "${O_CREA[$n]:-}" = COMOREAL ] || [ "${F_CREA[$n]:-}" = COMOREAL ]; then
      obs="Exige un plan de soporte de pago, igual que AWS real"
    elif [ "${O_CREA[$n]:-}" = FALLA ]; then
      [ -n "$obs" ] && obs="$obs. "
      obs="${obs}AWS Emulator: ${O_DET[$n]:-}"
    fi
    echo "| $n | $(palabra "${F_CREA[$n]:-}") | $persiste | $(palabra "${O_CREA[$n]:-}") | $obs |"
  done

  echo
  echo "## Permisos IAM"
  echo
  echo "Pruebas ejecutadas como el usuario \`lab-lector\`, que solo tiene la política"
  echo "administrada AmazonS3ReadOnlyAccess. La columna *AWS real* es el resultado esperado."
  echo
  echo "| Prueba | AWS real | Floci | AWS Emulator |"
  echo "|---|---|---|---|"
  declare -A IF IO IE; IORD=()
  for quien in floci oficial; do
    [ -f "$D/$quien-iam.tsv" ] || continue
    while IFS=$'\t' read -r nombre esperado obtenido _ _; do
      [ -n "$nombre" ] || continue
      [ -z "${IE[$nombre]+x}" ] && IORD+=("$nombre")
      IE[$nombre]="$esperado"
      if [ "$quien" = floci ]; then IF[$nombre]="$obtenido"; else IO[$nombre]="$obtenido"; fi
    done < "$D/$quien-iam.tsv"
  done
  marca() { # obtenido esperado
    if [ -z "${1:-}" ]; then echo "—"; elif [ "$1" = "$2" ]; then echo "$1"; else echo "**$1** (difiere)"; fi
  }
  for n in "${IORD[@]:-}"; do
    [ -n "$n" ] || continue
    echo "| $n | ${IE[$n]} | $(marca "${IF[$n]:-}" "${IE[$n]}") | $(marca "${IO[$n]:-}" "${IE[$n]}") |"
  done
  echo
  echo "El detalle de cada comando y su salida está en \`resultados/registros/\`."
} > "$OUT"

echo "Matriz escrita en resultados/matriz.md"
