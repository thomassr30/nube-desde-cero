def handler(event, context):
    nombre = (event or {}).get("nombre", "laboratorio")
    return {"mensaje": f"hola {nombre}"}
