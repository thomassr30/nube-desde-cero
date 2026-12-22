"""Servidor del portal del curso.

Entrega el contenido de los cursos, guarda el progreso de cada uno y ejecuta las
verificaciones de los laboratorios contra Floci y AWS Emulator.
Solo usa la biblioteca estándar, boto3 (incluido en la imagen) y las
bibliotecas de la carpeta vendor.
"""

import configparser
import json
import mimetypes
import os
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI / "vendor"))

import boto3  # noqa: E402
import jmespath  # noqa: E402
import markdown  # noqa: E402
import yaml  # noqa: E402
from botocore.config import Config  # noqa: E402
from botocore.exceptions import BotoCoreError, ClientError  # noqa: E402

CONTENIDO = Path(os.environ.get("CURSO_CONTENIDO", AQUI.parent / "contenido"))
WEB = Path(os.environ.get("CURSO_WEB", AQUI.parent / "web"))
DATOS = Path(os.environ.get("CURSO_DATOS", "/datos"))
PUERTO = int(os.environ.get("CURSO_PUERTO", "8090"))
FLOCI_URL = os.environ.get("FLOCI_URL", "http://floci:4566")
OFICIAL_URL = os.environ.get("OFICIAL_URL", "https://127.0.0.1:9297")
OFICIAL_DIR = Path(os.environ.get("OFICIAL_DIR", "/aws-emulator")) / urlsplit(OFICIAL_URL).netloc.split(":")[-1]
PERFILES = Path(os.environ.get("CURSO_PERFILES", "/perfiles/credentials"))
# Conexiones que el alumno agrega en StackPort: en modo consola reemplazan a los perfiles.
CONEXIONES_STACKPORT = Path(os.environ.get("CURSO_STACKPORT", "/stackport/endpoints.json"))
# Lo escribe lab.sh: "si" cuando StackPort tiene los formularios del curso, "no" cuando es la versión oficial.
FORMULARIOS_STACKPORT = CONEXIONES_STACKPORT.with_name("formularios")
REGION = os.environ.get("AWS_REGION", "us-east-1")
HOSTS_PERMITIDOS = {"localhost", "127.0.0.1", "[::1]"}

CONFIG_BOTO = Config(
    retries={"max_attempts": 1},
    connect_timeout=3,
    read_timeout=40,
    s3={"addressing_style": "path"},
)

mimetypes.add_type("font/woff2", ".woff2")

NOTAS = {
    "examen": "En el examen",
    "real": "En AWS real",
    "ojo": "Ojo",
}

# ---------------------------------------------------------------- contenido


def leer_yaml(ruta: Path):
    with ruta.open(encoding="utf-8") as f:
        return yaml.safe_load(f) or {}


def separar_encabezado(texto: str):
    """Separa el encabezado YAML (entre líneas ---) del cuerpo en Markdown."""
    if texto.startswith("---"):
        partes = texto.split("\n---", 1)
        if len(partes) == 2:
            return yaml.safe_load(partes[0][3:]) or {}, partes[1].lstrip("\n")
    return {}, texto


# Bloque para el modo consola: una operación del API Explorer de StackPort y el JSON que se
# pega en su pestaña JSON. Se escribe así:
#     ```explorador ec2 CreateVpc
#     {"CidrBlock": "10.0.0.0/16"}
#     ```
_RE_EXPLORADOR = re.compile(r"^```explorador[ \t]+([\w-]+)[ \t]+(\w+)[ \t]*\n(.*?)\n```[ \t]*$", re.S | re.M)
STACKPORT = "http://localhost:8080"


def _explorador(m: re.Match) -> str:
    servicio, operacion, cuerpo = m.group(1), m.group(2), m.group(3)
    enlace = f"{STACKPORT}/explorer?service={servicio}&amp;operation={operacion}"
    return (f'\n\n<p class="explorador">En el API Explorer, abre <a href="{enlace}">{operacion} de {servicio}</a>, '
            f"pega esto en la pestaña JSON y presiona Run.</p>\n\n```json\n{cuerpo}\n```\n\n")


_RE_NOTA = re.compile(r"^:::\s*(\w+)\s*\n(.*?)\n:::\s*$", re.S | re.M)
_RE_CODIGO = re.compile(r"(```.*?```|`[^`\n]+`)", re.S)
_RE_MARCA = re.compile(r"==(?=\S)(.+?)(?<=\S)==")


def _md(texto: str) -> str:
    return markdown.markdown(texto, extensions=["markdown.extensions.fenced_code", "markdown.extensions.tables", "markdown.extensions.sane_lists"])


def _resaltar(texto: str) -> str:
    """Convierte ==texto== en <mark>, sin tocar el código."""
    trozos = _RE_CODIGO.split(texto)
    for i in range(0, len(trozos), 2):
        trozos[i] = _RE_MARCA.sub(r"<mark>\1</mark>", trozos[i])
    return "".join(trozos)


def a_html(texto: str) -> str:
    """Markdown a HTML, con resaltado ==así== y notas al margen ::: tipo."""
    if not texto:
        return ""
    texto = _RE_EXPLORADOR.sub(_explorador, texto)
    salida, pos = [], 0
    for m in _RE_NOTA.finditer(texto):
        salida.append(_md(_resaltar(texto[pos:m.start()])))
        tipo = m.group(1) if m.group(1) in NOTAS else "ojo"
        salida.append(
            f'<aside class="nota nota-{tipo}"><p class="nota-titulo">{NOTAS[tipo]}</p>'
            f"{_md(_resaltar(m.group(2)))}</aside>"
        )
        pos = m.end()
    salida.append(_md(_resaltar(texto[pos:])))
    return "".join(salida)


_RE_ID = re.compile(r"[a-z0-9][a-z0-9-]*")


def leer_portal():
    """Nombre del proyecto y lista de cursos, en el orden de portal.yaml."""
    portal = leer_yaml(CONTENIDO / "portal.yaml")
    ids = [c for c in portal.get("cursos", []) if isinstance(c, str) and _RE_ID.fullmatch(c)]
    return {
        "titulo": portal.get("titulo", "Cursos"),
        "titulo_corto": portal.get("titulo_corto") or portal.get("titulo", "Cursos"),
        "descripcion": portal.get("descripcion", ""),
        "cursos": [c for c in ids if (CONTENIDO / c / "curso.yaml").is_file()],
    }


def carpeta_curso(cid: str) -> Path:
    """Carpeta de un curso listado en portal.yaml. Cualquier otro id es un error."""
    if cid not in leer_portal()["cursos"]:
        raise CursoInexistente(cid)
    return CONTENIDO / cid


class CursoInexistente(Exception):
    pass


def resumen_portal():
    portal = leer_portal()
    cursos = []
    for cid in portal["cursos"]:
        datos = leer_yaml(CONTENIDO / cid / "curso.yaml")
        cursos.append({"id": cid, "titulo": datos.get("titulo", cid),
                       "titulo_corto": datos.get("titulo_corto") or datos.get("titulo", cid),
                       "resumen": datos.get("resumen", ""),
                       "examen": datos.get("examen", {})})
    return {"titulo": portal["titulo"], "titulo_corto": portal["titulo_corto"],
            "descripcion": portal["descripcion"], "cursos": cursos}


def cargar_curso(cid: str):
    """Lee toda la estructura de un curso desde su carpeta de contenido."""
    base = carpeta_curso(cid)
    curso = leer_yaml(base / "curso.yaml")
    modulos = []
    for entrada in curso.get("modulos", []):
        mod = {
            "id": entrada["id"],
            "numero": entrada["numero"],
            "titulo": entrada["titulo"],
            "dominio": entrada.get("dominio", 0),
            "resumen": entrada.get("resumen", ""),
            "disponible": False,
            "unidades": [],
        }
        carpeta = base / "modulos" / entrada["id"]
        if carpeta.is_dir():
            for archivo in sorted(carpeta.iterdir()):
                unidad = describir_unidad(archivo)
                if unidad:
                    mod["unidades"].append(unidad)
            mod["disponible"] = bool(mod["unidades"])
        modulos.append(mod)
    return {
        "id": cid,
        "titulo": curso.get("titulo", "Curso"),
        "titulo_corto": curso.get("titulo_corto") or curso.get("titulo", "Curso"),
        "resumen": curso.get("resumen", ""),
        "examen": curso.get("examen", {}),
        "dominios": curso.get("dominios", []),
        "modulos": modulos,
    }


def describir_unidad(archivo: Path):
    uid = archivo.stem
    if archivo.suffix == ".md":
        encabezado, _ = separar_encabezado(archivo.read_text(encoding="utf-8"))
        return {"id": uid, "tipo": "leccion", "titulo": encabezado.get("titulo", uid),
                "minutos": encabezado.get("minutos")}
    if archivo.suffix in (".yaml", ".yml"):
        datos = leer_yaml(archivo)
        tipo = datos.get("tipo")
        if tipo == "laboratorio":
            return {"id": uid, "tipo": "laboratorio", "titulo": datos.get("titulo", "Laboratorio"),
                    "minutos": datos.get("minutos"),
                    "pasos": [p["id"] for p in datos.get("pasos", [])]}
        if tipo == "cuestionario":
            return {"id": uid, "tipo": "cuestionario", "titulo": datos.get("titulo", "Cuestionario"),
                    "preguntas": len(datos.get("preguntas", []))}
    return None


def ruta_unidad(cid: str, mod_id: str, uid: str):
    base = carpeta_curso(cid)
    carpeta = (base / "modulos" / mod_id).resolve()
    if base.resolve() not in carpeta.parents:
        return None
    for ext in (".md", ".yaml", ".yml"):
        ruta = carpeta / f"{uid}{ext}"
        if ruta.is_file():
            return ruta
    return None


def preparar_pregunta(p: dict, mod_id: str, dominio: int):
    return {
        "id": p["id"],
        "modulo": mod_id,
        "dominio": p.get("dominio", dominio),
        "enunciado": a_html(p["enunciado"]),
        "opciones": [a_html(str(o)) for o in p["opciones"]],
        "correctas": sorted(p["correctas"]),
        "explicacion": a_html(p.get("explicacion", "")),
    }


def dominio_del_modulo(cid: str, mod_id: str) -> int:
    for m in leer_yaml(carpeta_curso(cid) / "curso.yaml").get("modulos", []):
        if m["id"] == mod_id:
            return m.get("dominio", 0)
    return 0


def cargar_unidad(cid: str, mod_id: str, uid: str):
    ruta = ruta_unidad(cid, mod_id, uid)
    if not ruta:
        return None
    if ruta.suffix == ".md":
        encabezado, cuerpo = separar_encabezado(ruta.read_text(encoding="utf-8"))
        return {"tipo": "leccion", "titulo": encabezado.get("titulo", uid),
                "minutos": encabezado.get("minutos"), "html": a_html(cuerpo)}
    datos = leer_yaml(ruta)
    if datos.get("tipo") == "laboratorio":
        pasos = []
        for p in datos.get("pasos", []):
            v = p.get("verificar")
            objetivo = None
            if v:
                primero = v[0] if isinstance(v, list) else v
                objetivo = primero.get("objetivo", "floci")
            pasos.append({"id": p["id"], "titulo": p["titulo"], "html": a_html(p.get("texto", "")),
                          "html_consola": a_html(p.get("consola", "")),
                          "verificable": bool(v), "objetivo": objetivo})
        return {"tipo": "laboratorio", "titulo": datos.get("titulo", "Laboratorio"),
                "minutos": datos.get("minutos"), "html": a_html(datos.get("introduccion", "")),
                "html_consola": a_html(datos.get("introduccion_consola", "")),
                "con_consola": any(p.get("consola") for p in datos.get("pasos", [])),
                "cierre": a_html(datos.get("cierre", "")),
                "cierre_consola": a_html(datos.get("cierre_consola", "")), "pasos": pasos}
    if datos.get("tipo") == "cuestionario":
        dominio = dominio_del_modulo(cid, mod_id)
        return {"tipo": "cuestionario", "titulo": datos.get("titulo", "Cuestionario"),
                "html": a_html(datos.get("introduccion", "")),
                "preguntas": [preparar_pregunta(p, mod_id, dominio) for p in datos.get("preguntas", [])]}
    return None


def banco_de_preguntas(cid: str):
    """Todas las preguntas de los cuestionarios de un curso, para su simulacro."""
    banco = []
    base = carpeta_curso(cid)
    curso = leer_yaml(base / "curso.yaml")
    for entrada in curso.get("modulos", []):
        carpeta = base / "modulos" / entrada["id"]
        if not carpeta.is_dir():
            continue
        for archivo in sorted(carpeta.glob("*.y*ml")):
            datos = leer_yaml(archivo)
            if datos.get("tipo") == "cuestionario":
                for p in datos.get("preguntas", []):
                    banco.append(preparar_pregunta(p, entrada["id"], entrada.get("dominio", 0)))
    return banco


# ----------------------------------------------------------------- progreso

_candado = threading.Lock()
ARCHIVO_PROGRESO = DATOS / "progreso.json"
PROGRESO_VACIO = {"lecciones": {}, "pasos": {}, "cuestionarios": {}, "simulacros": [], "ultima": None}


def vacio():
    return json.loads(json.dumps(PROGRESO_VACIO))


def leer_archivo_progreso():
    """El archivo guarda el avance de cada curso por separado: {"cursos": {id: avance}}.

    Las versiones anteriores, con un solo curso, guardaban el avance en la raíz del
    archivo. Ese avance pasa al primer curso de portal.yaml, que era ese curso.
    """
    try:
        datos = json.loads(ARCHIVO_PROGRESO.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        datos = {}
    if "cursos" not in datos:
        antiguo = {k: datos[k] for k in PROGRESO_VACIO if k in datos}
        datos = {"cursos": {}}
        primero = (leer_portal()["cursos"] or [None])[0]
        if antiguo and primero:
            datos["cursos"][primero] = antiguo
    return datos


def leer_progreso(cid: str):
    carpeta_curso(cid)
    avance = leer_archivo_progreso()["cursos"].get(cid, {})
    for clave, valor in PROGRESO_VACIO.items():
        avance.setdefault(clave, json.loads(json.dumps(valor)))
    return avance


def cambiar_progreso(cid: str, funcion):
    """Aplica un cambio al avance de un curso y guarda el archivo de forma atómica."""
    carpeta_curso(cid)
    with _candado:
        datos = leer_archivo_progreso()
        avance = datos["cursos"].setdefault(cid, {})
        for clave, valor in PROGRESO_VACIO.items():
            avance.setdefault(clave, json.loads(json.dumps(valor)))
        funcion(avance)
        DATOS.mkdir(parents=True, exist_ok=True)
        temporal = ARCHIVO_PROGRESO.with_suffix(".tmp")
        temporal.write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
        temporal.replace(ARCHIVO_PROGRESO)
        return avance


def ahora():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


# ------------------------------------------------------------ verificación


class SinConexion(Exception):
    pass


def llaves_de_conexion(nombre: str):
    """Llaves de una conexión de StackPort con credenciales propias que apunta a Floci."""
    try:
        conexiones = json.loads(CONEXIONES_STACKPORT.read_text(encoding="utf-8")).get("endpoints", {})
    except (OSError, ValueError):
        return None
    c = conexiones.get(nombre) if isinstance(conexiones, dict) else None
    if not c or c.get("auth_type") != "credentials" or "floci" not in (c.get("url") or ""):
        return None
    if not c.get("auth_access_key_id") or not c.get("auth_secret_access_key"):
        return None
    return c["auth_access_key_id"], c["auth_secret_access_key"]


def llaves_de_perfil(perfil: str):
    """Llaves de un usuario: del perfil de AWS CLI o, si no existe, de la conexión de StackPort."""
    lector = configparser.ConfigParser()
    lector.read(PERFILES, encoding="utf-8")
    if lector.has_section(perfil):
        return lector.get(perfil, "aws_access_key_id"), lector.get(perfil, "aws_secret_access_key")
    llaves = llaves_de_conexion(perfil)
    if llaves:
        return llaves
    raise SinConexion(
        f"No existe el perfil «{perfil}» ni una conexión de StackPort con ese nombre. Con comandos, "
        f"créalo con: aws configure --profile {perfil}. En la consola, agrega en StackPort la "
        f"conexión {perfil} con sus llaves."
    )


def cliente(servicio: str, objetivo: str = "floci", perfil: str | None = None):
    if objetivo == "oficial":
        credenciales = OFICIAL_DIR / "emulator_credentials"
        certificado = OFICIAL_DIR / "ca.pem"
        if not certificado.is_file():
            raise SinConexion("AWS Emulator no está encendido. Ejecuta: bash lab.sh iniciar")
        lector = configparser.ConfigParser()
        lector.read(credenciales, encoding="utf-8")
        return boto3.client(
            servicio, endpoint_url=OFICIAL_URL, region_name=REGION, verify=str(certificado),
            aws_access_key_id=lector.get("default", "aws_access_key_id"),
            aws_secret_access_key=lector.get("default", "aws_secret_access_key"),
            config=CONFIG_BOTO,
        )
    llave, secreta = ("test", "test") if not perfil else llaves_de_perfil(perfil)
    return boto3.client(
        servicio, endpoint_url=FLOCI_URL, region_name=REGION,
        aws_access_key_id=llave, aws_secret_access_key=secreta, config=CONFIG_BOTO,
    )


def limpiar(valor):
    """Deja la respuesta de AWS en tipos que JMESPath y JSON entienden."""
    if isinstance(valor, dict):
        return {k: limpiar(v) for k, v in valor.items() if k != "ResponseMetadata"}
    if isinstance(valor, (list, tuple)):
        return [limpiar(v) for v in valor]
    if isinstance(valor, (str, int, float, bool)) or valor is None:
        return valor
    if hasattr(valor, "read"):
        return valor.read().decode("utf-8", "replace")
    return str(valor)


def sustituir(valor, variables: dict):
    """Reemplaza {nombre} por lo guardado en comprobaciones anteriores del mismo paso."""
    if isinstance(valor, str):
        for nombre, dato in variables.items():
            valor = valor.replace("{" + nombre + "}", str(dato))
        return valor
    if isinstance(valor, dict):
        return {k: sustituir(x, variables) for k, x in valor.items()}
    if isinstance(valor, list):
        return [sustituir(x, variables) for x in valor]
    return valor


def una_verificacion(v: dict, variables: dict | None = None):
    """Ejecuta una comprobación. Devuelve (ok, detalle)."""
    variables = variables if variables is not None else {}
    objetivo = v.get("objetivo", "floci")
    try:
        c = cliente(v["servicio"], objetivo, v.get("perfil"))
        parametros = sustituir(v.get("parametros") or {}, variables)
        respuesta = limpiar(getattr(c, v["operacion"])(**parametros))
    except ClientError as e:
        codigo = e.response.get("Error", {}).get("Code", "")
        mensaje = e.response.get("Error", {}).get("Message", "")
        esperado = v.get("esperar_error")
        if esperado and esperado.lower() in codigo.lower():
            return True, f"El emulador respondió {codigo}, que es lo esperado."
        return False, f"El emulador respondió {codigo}: {mensaje}".strip(": ")
    except SinConexion as e:
        return False, str(e)
    except (BotoCoreError, OSError) as e:
        nombre = "AWS Emulator" if objetivo == "oficial" else "Floci"
        return False, f"No pude conectarme a {nombre}. ¿Está encendido el laboratorio? ({type(e).__name__})"

    if v.get("esperar_error"):
        return False, f"La operación fue permitida y debía ser rechazada con {v['esperar_error']}."
    if v.get("esperar") and not jmespath.search(v["esperar"], respuesta):
        return False, ""
    for nombre, expresion in (v.get("guardar") or {}).items():
        dato = jmespath.search(expresion, respuesta)
        if dato in (None, "", [], {}):
            return False, ""
        variables[nombre] = dato
    detalle = ""
    if v.get("mostrar"):
        encontrado = jmespath.search(v["mostrar"], respuesta)
        if encontrado not in (None, "", [], {}):
            detalle = encontrado if isinstance(encontrado, str) else json.dumps(encontrado, ensure_ascii=False)
    return True, detalle


def verificar_paso(cid: str, mod_id: str, uid: str, paso_id: str):
    ruta = ruta_unidad(cid, mod_id, uid)
    datos = leer_yaml(ruta) if ruta and ruta.suffix != ".md" else {}
    paso = next((p for p in datos.get("pasos", []) if p["id"] == paso_id), None)
    if not paso or not paso.get("verificar"):
        return {"ok": False, "mensaje": "Este paso no tiene verificación."}
    comprobaciones = paso["verificar"]
    if isinstance(comprobaciones, dict):
        comprobaciones = [comprobaciones]
    detalles = []
    variables = {}
    for v in comprobaciones:
        ok, detalle = una_verificacion(v, variables)
        if not ok:
            partes = [v.get("si_falla") or paso.get("si_falla") or "Todavía no se cumple este paso."]
            if detalle:
                partes.append(detalle)
            return {"ok": False, "mensaje": " ".join(partes)}
        if detalle:
            detalles.append(detalle)
    clave = f"{mod_id}/{uid}/{paso_id}"
    cambiar_progreso(cid, lambda d: d["pasos"].__setitem__(clave, ahora()))
    return {"ok": True, "mensaje": paso.get("si_pasa", "Verificado."), "detalle": " ".join(detalles)}


def estado_laboratorio():
    estado = {}
    for objetivo in ("floci", "oficial"):
        try:
            cliente("sts", objetivo).get_caller_identity()
            estado[objetivo] = True
        except Exception:  # noqa: BLE001 - cualquier fallo significa "no responde"
            estado[objetivo] = False
    try:
        estado["formularios"] = FORMULARIOS_STACKPORT.read_text(encoding="utf-8").strip() == "si"
    except OSError:
        estado["formularios"] = None  # el laboratorio se inició sin lab.sh: no se sabe
    return estado


# -------------------------------------------------------------------- HTTP


class Portal(BaseHTTPRequestHandler):
    server_version = "CursoAWSLocal/1"

    def log_message(self, formato, *args):  # silencio en la terminal
        pass

    def responder(self, cuerpo, estado=200, tipo="application/json; charset=utf-8"):
        if not isinstance(cuerpo, (bytes, bytearray)):
            cuerpo = json.dumps(cuerpo, ensure_ascii=False).encode("utf-8")
        self.send_response(estado)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(cuerpo)

    def host_valido(self):
        host = (self.headers.get("Host") or "").rsplit(":", 1)[0].lower()
        return host in HOSTS_PERMITIDOS

    def do_GET(self):
        if not self.host_valido():
            return self.responder({"error": "Host no permitido"}, 403)
        ruta = unquote(urlsplit(self.path).path)
        try:
            if ruta == "/api/portal":
                return self.responder(resumen_portal())
            if ruta == "/api/estado":
                return self.responder(estado_laboratorio())
            m = re.fullmatch(r"/api/(curso|progreso|banco)/([\w-]+)", ruta)
            if m:
                accion = {"curso": cargar_curso, "progreso": leer_progreso, "banco": banco_de_preguntas}[m.group(1)]
                return self.responder(accion(m.group(2)))
            m = re.fullmatch(r"/api/unidad/([\w-]+)/([\w-]+)/([\w-]+)", ruta)
            if m:
                unidad = cargar_unidad(m.group(1), m.group(2), m.group(3))
                return self.responder(unidad or {"error": "No existe"}, 200 if unidad else 404)
            if ruta.startswith("/api/"):
                return self.responder({"error": "No existe"}, 404)
            return self.archivo(ruta)
        except CursoInexistente:
            return self.responder({"error": "No existe ese curso"}, 404)
        except Exception as e:  # noqa: BLE001
            return self.responder({"error": f"{type(e).__name__}: {e}"}, 500)

    def archivo(self, ruta):
        relativo = ruta.lstrip("/") or "index.html"
        destino = (WEB / relativo).resolve()
        if WEB.resolve() not in destino.parents or not destino.is_file():
            destino = WEB / "index.html"
        tipo = mimetypes.guess_type(destino.name)[0] or "application/octet-stream"
        if tipo.startswith("text/") or tipo in ("application/javascript",):
            tipo += "; charset=utf-8"
        self.responder(destino.read_bytes(), 200, tipo)

    def do_POST(self):
        if not self.host_valido():
            return self.responder({"error": "Host no permitido"}, 403)
        if "application/json" not in (self.headers.get("Content-Type") or ""):
            return self.responder({"error": "Se esperaba JSON"}, 415)
        try:
            largo = int(self.headers.get("Content-Length") or 0)
            cuerpo = json.loads(self.rfile.read(largo) or b"{}")
            ruta = urlsplit(self.path).path
            cid = str(cuerpo["curso"])
            if ruta == "/api/verificar":
                return self.responder(verificar_paso(cid, cuerpo["modulo"], cuerpo["unidad"], cuerpo["paso"]))
            if ruta == "/api/progreso/leccion":
                clave = f"{cuerpo['modulo']}/{cuerpo['unidad']}"
                return self.responder(cambiar_progreso(cid, lambda d: d["lecciones"].__setitem__(clave, ahora())))
            if ruta == "/api/progreso/paso":
                clave = f"{cuerpo['modulo']}/{cuerpo['unidad']}/{cuerpo['paso']}"
                return self.responder(cambiar_progreso(cid, lambda d: d["pasos"].__setitem__(clave, ahora())))
            if ruta == "/api/progreso/ultima":
                donde = {"modulo": cuerpo["modulo"], "unidad": cuerpo["unidad"]}
                return self.responder(cambiar_progreso(cid, lambda d: d.__setitem__("ultima", donde)))
            if ruta == "/api/progreso/cuestionario":
                def guardar(d):
                    clave = f"{cuerpo['modulo']}/{cuerpo['unidad']}"
                    previo = d["cuestionarios"].get(clave, {"mejor": 0, "intentos": 0})
                    d["cuestionarios"][clave] = {
                        "mejor": max(previo.get("mejor", 0), int(cuerpo["aciertos"])),
                        "total": int(cuerpo["total"]),
                        "ultimo": int(cuerpo["aciertos"]),
                        "intentos": previo.get("intentos", 0) + 1,
                        "fecha": ahora(),
                    }
                return self.responder(cambiar_progreso(cid, guardar))
            if ruta == "/api/progreso/simulacro":
                registro = {"fecha": ahora(), "aciertos": int(cuerpo["aciertos"]), "total": int(cuerpo["total"]),
                            "minutos": cuerpo.get("minutos"), "por_dominio": cuerpo.get("por_dominio", {})}
                if cuerpo.get("puntaje") is not None:
                    registro["puntaje"] = int(cuerpo["puntaje"])
                return self.responder(cambiar_progreso(cid, lambda d: d["simulacros"].append(registro)))
            if ruta == "/api/progreso/reiniciar":
                if cuerpo.get("confirmar") != "REINICIAR":
                    return self.responder({"error": "Falta la confirmación"}, 400)
                return self.responder(cambiar_progreso(cid, lambda d: (d.clear(), d.update(vacio()))))
            return self.responder({"error": "No existe"}, 404)
        except CursoInexistente:
            return self.responder({"error": "No existe ese curso"}, 404)
        except (KeyError, ValueError, TypeError) as e:
            return self.responder({"error": f"Solicitud inválida: {e}"}, 400)
        except Exception as e:  # noqa: BLE001
            return self.responder({"error": f"{type(e).__name__}: {e}"}, 500)


if __name__ == "__main__":
    DATOS.mkdir(parents=True, exist_ok=True)
    print(f"Portal del curso en el puerto {PUERTO}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PUERTO), Portal).serve_forever()
