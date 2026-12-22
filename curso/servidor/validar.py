"""Revisa el contenido de cada curso: formato, identificadores y respuestas.

Uso, con el laboratorio encendido:
    docker compose exec curso python3 /app/servidor/validar.py
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import servidor as s  # noqa: E402

problemas = []
portal = s.leer_portal()
for cid in s.leer_yaml(s.CONTENIDO / "portal.yaml").get("cursos", []):
    if cid not in portal["cursos"]:
        problemas.append(f"portal.yaml: el curso {cid!r} no tiene carpeta con curso.yaml, o su id usa algo distinto de minúsculas, números y guiones")
if not portal["cursos"]:
    problemas.append("portal.yaml no lista ningún curso con su curso.yaml")


def revisar_explorador(servicio, operacion, cuerpo):
    """Un bloque del API Explorer debe traer JSON válido y una operación que exista."""
    try:
        parametros = json.loads(cuerpo)
    except json.JSONDecodeError as e:
        return f"el JSON no es válido ({e.msg}, línea {e.lineno})"
    if not isinstance(parametros, dict):
        return "el JSON debe ser un objeto con los parámetros"
    try:
        import botocore.session
        modelo = botocore.session.get_session().get_service_model(servicio)
    except ImportError:
        return None
    except Exception:
        return f"no existe el servicio {servicio}"
    if operacion not in modelo.operation_names:
        return f"{servicio} no tiene la operación {operacion}"
    entrada = modelo.operation_model(operacion).input_shape
    sobran = set(parametros) - set(entrada.members if entrada else {})
    if sobran:
        return f"parámetros que {operacion} no acepta: {', '.join(sorted(sobran))}"
    return None


def revisar_curso(cid):
    base = s.CONTENIDO / cid
    curso = s.leer_yaml(base / "curso.yaml")
    vistos = {}
    total_preguntas = 0
    for entrada in curso.get("modulos", []):
        carpeta = base / "modulos" / entrada["id"]
        if not carpeta.is_dir():
            continue
        for archivo in sorted(carpeta.iterdir()):
            donde = f"{cid}/{entrada['id']}/{archivo.name}"
            try:
                if archivo.suffix == ".md":
                    encabezado, cuerpo = s.separar_encabezado(archivo.read_text(encoding="utf-8"))
                    if not encabezado.get("titulo"):
                        problemas.append(f"{donde}: falta el título")
                    s.a_html(cuerpo)
                    continue
                if archivo.suffix not in (".yaml", ".yml"):
                    continue
                datos = s.leer_yaml(archivo)
            except Exception as e:  # noqa: BLE001
                problemas.append(f"{donde}: no se puede leer ({str(e).splitlines()[0]})")
                continue
            if datos.get("tipo") == "laboratorio":
                ids = [p.get("id") for p in datos.get("pasos", [])]
                if len(ids) != len(set(ids)):
                    problemas.append(f"{donde}: hay pasos con el mismo id")
                for servicio, operacion, cuerpo in (m.groups() for m in s._RE_EXPLORADOR.finditer(datos.get("cierre_consola") or "")):
                    problema = revisar_explorador(servicio, operacion, cuerpo)
                    if problema:
                        problemas.append(f"{donde}: cierre_consola, bloque {servicio} {operacion}: {problema}")
                for p in datos.get("pasos", []):
                    v = p.get("verificar")
                    for c in ([v] if isinstance(v, dict) else (v or [])):
                        if not c.get("servicio") or not c.get("operacion"):
                            problemas.append(f"{donde}: el paso {p.get('id')} tiene una verificación sin servicio u operación")
                    for texto in (p.get("consola") or "", ):
                        for servicio, operacion, cuerpo in (m.groups() for m in s._RE_EXPLORADOR.finditer(texto)):
                            problema = revisar_explorador(servicio, operacion, cuerpo)
                            if problema:
                                problemas.append(f"{donde}: el paso {p.get('id')}, bloque {servicio} {operacion}: {problema}")
            elif datos.get("tipo") == "cuestionario":
                for p in datos.get("preguntas", []):
                    total_preguntas += 1
                    pid = p.get("id", "?")
                    if pid in vistos:
                        problemas.append(f"{donde}: el id {pid} ya se usó en {vistos[pid]}")
                    vistos[pid] = donde
                    opciones, correctas = p.get("opciones", []), p.get("correctas", [])
                    if not isinstance(p.get("enunciado"), str) or not all(isinstance(o, (str, int, float)) for o in opciones):
                        problemas.append(f"{donde}: la pregunta {pid} tiene texto mal formado; revisa las comillas")
                    if len(opciones) < 2 or not correctas or any(not isinstance(c, int) or c < 0 or c >= len(opciones) for c in correctas):
                        problemas.append(f"{donde}: la pregunta {pid} tiene respuestas fuera de rango")
                    if not p.get("explicacion"):
                        problemas.append(f"{donde}: la pregunta {pid} no tiene explicación")
            else:
                problemas.append(f"{donde}: falta 'tipo: laboratorio' o 'tipo: cuestionario'")

    disponibles = sum(1 for m in s.cargar_curso(cid)["modulos"] if m["disponible"])
    print(f"{cid}: {disponibles} de {len(curso.get('modulos', []))} módulos disponibles, {total_preguntas} preguntas.")


for cid in portal["cursos"]:
    revisar_curso(cid)
if problemas:
    print("Problemas encontrados:")
    for p in problemas:
        print("  -", p)
    sys.exit(1)
print("Contenido sin problemas.")
