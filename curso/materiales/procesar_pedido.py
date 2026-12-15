# Función Lambda del proyecto integrador.
# Recibe mensajes de una cola SQS y guarda cada pedido en una tabla DynamoDB.
import json
import os

import boto3

tabla = boto3.resource("dynamodb").Table(os.environ.get("TABLA", "curso-pedidos"))


def handler(event, context):
    registros = event.get("Records", [])
    for registro in registros:
        pedido = json.loads(registro["body"])
        tabla.put_item(Item={
            "id": str(pedido["id"]),
            "producto": pedido.get("producto", "sin nombre"),
            "estado": "procesado",
        })
    return {"procesados": len(registros)}
