# Puntos de control de AWS Emulator

AWS Emulator guarda todo en memoria: cada vez que arranca parte vacío.
Los scripts `.sh` de esta carpeta se ejecutan en orden alfabético después de
cada arranque, con AWS CLI apuntando a AWS Emulator, para reconstruir lo que
quieras tener siempre disponible.

Ejemplo, guardado como `10-bucket-base.sh`:

    #!/usr/bin/env bash
    aws s3 mb s3://mi-bucket-base
    aws s3 cp /trabajo/archivo.txt s3://mi-bucket-base/

Reglas:

- Solo se ejecutan los archivos terminados en `.sh`.
- Dentro del script, tus archivos están en `/trabajo`.
- Para aplicarlos sin apagar el laboratorio: `bash lab.sh reiniciar-oficial`.

Floci no necesita puntos de control porque guarda su estado en disco.
