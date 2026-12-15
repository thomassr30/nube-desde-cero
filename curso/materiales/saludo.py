# Función Lambda del módulo 4.
# Lambda llama a "handler" cada vez que llega un evento.


def handler(event, context):
    nombre = (event or {}).get("nombre", "mundo")
    return {"mensaje": f"hola {nombre}", "funcion": context.function_name}
