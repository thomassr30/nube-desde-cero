"""Hace que StackPort le hable a Athena con el protocolo que Floci entiende.

La librería de AWS que trae StackPort (botocore) llama a Athena con rutas propias por
operación ("rest-json"). Floci solo atiende el protocolo anterior, JSON 1.1, y toma esas
rutas por nombres de buckets de S3. AWS Emulator acepta los dos.

botocore busca primero en ~/.aws/models las definiciones de los servicios. Este script deja
ahí la de Athena, igual a la original salvo por el protocolo. Se ejecuta al construir la
imagen, así que siempre parte de la definición de la versión instalada.
"""

import json
from pathlib import Path

from botocore.loaders import Loader

modelo = Loader(include_default_search_paths=False, extra_search_paths=[Loader.BUILTIN_DATA_PATH]).load_service_model(
    "athena", "service-2"
)
metadatos = modelo["metadata"]
metadatos.update(protocol="json", protocols=["json"], jsonVersion="1.1", targetPrefix="AmazonAthena")
for operacion in modelo["operations"].values():
    operacion["http"] = {"method": "POST", "requestUri": "/"}
# En JSON 1.1 todos los parámetros van en el cuerpo, ninguno en la ruta.
for forma in modelo["shapes"].values():
    for miembro in (forma.get("members") or {}).values():
        miembro.pop("location", None)
        miembro.pop("locationName", None)

carpeta = Path.home() / ".aws" / "models" / "athena" / metadatos["apiVersion"]
carpeta.mkdir(parents=True, exist_ok=True)
(carpeta / "service-2.json").write_text(json.dumps(modelo), encoding="utf-8")
print(f"Athena con JSON 1.1: {len(modelo['operations'])} operaciones")
