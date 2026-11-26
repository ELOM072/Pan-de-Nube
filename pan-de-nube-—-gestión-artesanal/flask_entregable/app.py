"""
Pan de Nube — Backend REST API en Python + Flask
Adapta la lógica de consola original manteniendo exactamente la estructura
de los archivos .txt: usuarios.txt, ingredientes.txt, recetas.txt y gastos.txt.
"""

from datetime import date
from functools import wraps
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import base64
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

# Servimos index.html, styles.css y app.js desde la misma carpeta
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, static_folder=BASE_DIR, static_url_path="")

# Configura CORS restringido al mismo origen o al puerto de desarrollo local
CORS(app, resources={r"/api/*": {"origins": ["http://127.0.0.1:5000", "http://localhost:5000"]}})

# Llave de sesión en memoria (o desde variable de entorno SESSION_SECRET)
SESSION_SECRET = os.environ.get("SESSION_SECRET") or secrets.token_hex(32)

ARCHIVOS = {
    "usuarios": os.path.join(BASE_DIR, "usuarios.txt"),
    "ingredientes": os.path.join(BASE_DIR, "ingredientes.txt"),
    "recetas": os.path.join(BASE_DIR, "recetas.txt"),
    "gastos": os.path.join(BASE_DIR, "gastos.txt"),
}


def inicializar_archivos():
    """Asegura que los cuatro archivos .txt existan al iniciar la aplicación."""
    for ruta in ARCHIVOS.values():
        with open(ruta, "a", encoding="utf-8"):
            pass


inicializar_archivos()


def limpiar_campo(valor):
    """Evita inyección de comas o saltos de línea en los archivos .txt."""
    if not isinstance(valor, str):
        return ""
    return valor.replace(",", "").replace("\r", "").replace("\n", "").strip()


def extraer_unidad(texto, respaldo="g"):
    """Detecta la unidad (ml, pza, g) tal como en el código de consola original."""
    if respaldo in ("g", "ml", "pza"):
        return respaldo
    for uni in ("ml", "pza", "g"):
        if uni in texto:
            return uni
    return "g"


def limpiar_numero(texto):
    """Remueve las unidades (g, ml, pza) y convierte el valor a float."""
    limpio = texto.replace("ml", "").replace("pza", "").replace("g", "").strip()
    try:
        return float(limpio)
    except ValueError:
        return 0.0


def formatear_cantidad(valor, unidad):
    """Formatea enteros para piezas y decimales limpios para gramos/mililitros."""
    if unidad == "pza":
        return f"{int(valor)}{unidad}"
    redondeado = round(float(valor), 2)
    if redondeado.is_integer():
        return f"{int(redondeado)}.0{unidad}"
    return f"{redondeado}{unidad}"


def crear_token(usuario):
    """Genera un token firmado HMAC-SHA256 con vigencia de 12 horas."""
    carga = json.dumps({"usuario": usuario, "exp": int(time.time()) + 43200}).encode("utf-8")
    payload = base64.urlsafe_b64encode(carga).decode("utf-8").rstrip("=")
    firma = hmac.new(SESSION_SECRET.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).digest()
    firma_b64 = base64.urlsafe_b64encode(firma).decode("utf-8").rstrip("=")
    return f"{payload}.{firma_b64}"


def verificar_token(token):
    """Valida firma y expiración del token Bearer."""
    try:
        payload, firma = token.split(".", 1)
        esperada = hmac.new(SESSION_SECRET.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).digest()
        esperada_b64 = base64.urlsafe_b64encode(esperada).decode("utf-8").rstrip("=")
        if not hmac.compare_digest(firma, esperada_b64):
            return None
        padding = "=" * (-len(payload) % 4)
        datos = json.loads(base64.urlsafe_b64decode(payload + padding).decode("utf-8"))
        if datos.get("exp", 0) < time.time():
            return None
        return datos.get("usuario")
    except Exception:
        return None


def requiere_sesion(fn):
    """Decorador que protege los endpoints privados mediante Authorization: Bearer."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return jsonify({"ok": False, "error": "Sesión no autorizada. Inicia sesión."}), 401
        usuario = verificar_token(auth[7:].strip())
        if not usuario:
            return jsonify({"ok": False, "error": "Tu sesión expiró. Inicia sesión nuevamente."}), 401
        request.usuario_actual = usuario
        return fn(*args, **kwargs)
    return wrapper


def leer_ingredientes_archivo():
    """Lee ingredientes.txt manteniendo el formato nombre,cant+u,min+u,$costo,u."""
    inicializar_archivos()
    lista = []
    with open(ARCHIVOS["ingredientes"], "r", encoding="utf-8") as archivo:
        for linea in archivo:
            linea = linea.strip()
            if not linea:
                continue
            datos = linea.split(",")
            if len(datos) < 4:
                continue

            nombre = datos[0].strip()
            cantidad_txt = datos[1].strip()
            minimo_txt = datos[2].strip()
            costo_txt = datos[3].strip()
            unidad = extraer_unidad(cantidad_txt, datos[4].strip() if len(datos) > 4 else "")
            cantidad = limpiar_numero(cantidad_txt)
            minimo = limpiar_numero(minimo_txt)
            try:
                costo = float(costo_txt.replace("$", "").strip())
            except ValueError:
                costo = 0.0

            lista.append({
                "nombre": nombre,
                "cantidadTexto": cantidad_txt,
                "minimoTexto": minimo_txt,
                "costoTexto": costo_txt,
                "unidad": unidad,
                "cantidad": cantidad,
                "minimo": minimo,
                "costo": costo,
                "bajoStock": cantidad <= minimo,
            })
    return lista


# ==========================================
#   RUTAS ESTÁTICAS DEL FRONTEND
# ==========================================
@app.route("/")
def inicio_web():
    return send_from_directory(BASE_DIR, "index.html")


# ==========================================
#   ENDPOINTS DE AUTENTICACIÓN (usuarios.txt)
# ==========================================
@app.route("/api/registrar", methods=["POST"])
def api_registrar():
    inicializar_archivos()
    body = request.get_json(silent=True) or {}
    usuario = limpiar_campo(body.get("usuario", ""))
    contrasena = limpiar_campo(body.get("contraseña") or body.get("password") or "")

    if len(usuario) < 2 or len(contrasena) < 3:
        return jsonify({
            "ok": False,
            "error": "El usuario debe tener al menos 2 caracteres y la contraseña 3.",
        }), 400

    with open(ARCHIVOS["usuarios"], "r", encoding="utf-8") as archivo:
        for linea in archivo:
            datos = linea.strip().split(",")
            if datos and datos[0] == usuario:
                return jsonify({"ok": False, "error": "Este usuario ya está registrado."}), 409

    with open(ARCHIVOS["usuarios"], "a", encoding="utf-8") as archivo:
        archivo.write(f"{usuario},{contrasena}\n")

    return jsonify({"ok": True, "mensaje": "Usuario registrado correctamente."}), 201


@app.route("/api/login", methods=["POST"])
def api_login():
    inicializar_archivos()
    body = request.get_json(silent=True) or {}
    usuario = limpiar_campo(body.get("usuario", ""))
    contrasena = limpiar_campo(body.get("contraseña") or body.get("password") or "")

    if not usuario or not contrasena:
        return jsonify({"ok": False, "error": "Ingresa usuario y contraseña."}), 400

    encontrado = False
    with open(ARCHIVOS["usuarios"], "r", encoding="utf-8") as archivo:
        for linea in archivo:
            datos = linea.strip().split(",")
            if len(datos) >= 2 and datos[0] == usuario and datos[1] == contrasena:
                encontrado = True
                break

    if not encontrado:
        return jsonify({"ok": False, "error": "Usuario o contraseña incorrectos."}), 401

    token = crear_token(usuario)
    return jsonify({
        "ok": True,
        "mensaje": "Inicio de sesión exitoso.",
        "usuario": usuario,
        "token": token,
    })


# ==========================================
#   ENDPOINTS DE INVENTARIO (ingredientes.txt)
# ==========================================
@app.route("/api/ingredientes", methods=["GET"])
@requiere_sesion
def api_obtener_ingredientes():
    return jsonify({"ok": True, "ingredientes": leer_ingredientes_archivo()})


@app.route("/api/ingredientes", methods=["POST"])
@requiere_sesion
def api_registrar_ingrediente():
    inicializar_archivos()
    body = request.get_json(silent=True) or {}
    nombre = limpiar_campo(body.get("nombre", "")).lower()
    unidad = limpiar_campo(body.get("unidad", ""))

    if not nombre:
        return jsonify({"ok": False, "error": "El nombre del ingrediente es obligatorio."}), 400
    if unidad not in ("g", "ml", "pza"):
        return jsonify({"ok": False, "error": "Unidad no válida. Usa g, ml o pza."}), 400

    try:
        cantidad = float(body.get("cantidad"))
        minimo = float(body.get("minimo"))
        costo = float(body.get("costo"))
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "Cantidad, mínimo y costo deben ser numéricos."}), 400

    if cantidad < 0 or minimo < 0 or costo < 0:
        return jsonify({"ok": False, "error": "Los datos deben ser positivos."}), 400

    if unidad == "pza":
        cantidad = int(cantidad)
        minimo = int(minimo)

    costo_fmt = round(costo, 2)
    linea = f"{nombre},{cantidad}{unidad},{minimo}{unidad},${costo_fmt},{unidad}\n"

    # Evitar líneas pegadas si el archivo existente no terminaba en salto de línea
    necesita_salto = False
    if os.path.getsize(ARCHIVOS["ingredientes"]) > 0:
        with open(ARCHIVOS["ingredientes"], "rb") as f:
            f.seek(-1, os.SEEK_END)
            if f.read(1) != b"\n":
                necesita_salto = True
    with open(ARCHIVOS["ingredientes"], "r", encoding="utf-8") as archivo:
        for linea in archivo:
                datos = linea.strip().split(",")
                if datos[0] == nombre:
                    return jsonify({"ok": False, "error": "Ingrediente ya registrado, no puede registrarse nuevamente."}), 400

    with open(ARCHIVOS["ingredientes"], "a", encoding="utf-8") as archivo:
        if necesita_salto:
            archivo.write("\n")
        archivo.write(linea)

    return jsonify({"ok": True, "mensaje": "Ingrediente registrado correctamente."}), 201


@app.route("/api/alertas", methods=["GET"])
@requiere_sesion
def api_alertas():
    ingredientes = leer_ingredientes_archivo()
    alertas = [ing for ing in ingredientes if ing["cantidad"] <= ing["minimo"]]
    return jsonify({"ok": True, "alertas": alertas})


# ==========================================
#   ENDPOINTS DE CONSUMOS (gastos.txt)
# ==========================================
@app.route("/api/consumos", methods=["GET"])
@requiere_sesion
def api_obtener_consumos():
    inicializar_archivos()
    consumos = []
    with open(ARCHIVOS["gastos"], "r", encoding="utf-8") as archivo:
        for idx, linea in enumerate(archivo, start=1):
            linea = linea.strip()
            if not linea:
                continue
            datos = linea.split(",")
            if len(datos) < 3:
                continue
            cant_txt = datos[2].strip()
            consumos.append({
                "id": idx,
                "fecha": datos[0].strip(),
                "nombre": datos[1].strip(),
                "cantidadTexto": cant_txt,
                "cantidad": limpiar_numero(cant_txt),
                "unidad": extraer_unidad(cant_txt),
            })
    consumos.reverse()
    return jsonify({"ok": True, "consumos": consumos})


@app.route("/api/consumos", methods=["POST"])
@requiere_sesion
def api_registrar_consumo():
    inicializar_archivos()
    body = request.get_json(silent=True) or {}
    fecha = limpiar_campo(body.get("fecha", "")) or date.today().strftime("%d/%m/%Y")
    if not re.match(r"^\d{2}/\d{2}/\d{4}$", fecha):
        return jsonify({"ok": False, "error": "Formato de fecha inválido. Usa dd/mm/aaaa."}), 400

    nombre = limpiar_campo(body.get("nombre", "")).lower()
    if not nombre:
        return jsonify({"ok": False, "error": "Selecciona un ingrediente."}), 400

    try:
        cantidad = float(body.get("cantidad"))
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "Cantidad incorrecta. Debe ser un número válido."}), 400

    if cantidad <= 0:
        return jsonify({"ok": False, "error": "La cantidad utilizada debe ser mayor a cero."}), 400

    ingredientes_raw = []
    encontrado = False
    unidad_usada = "g"
    cantidad_descontada = cantidad

    with open(ARCHIVOS["ingredientes"], "r", encoding="utf-8") as archivo:
        for linea in archivo:
            linea = linea.strip()
            if not linea:
                continue
            datos = linea.split(",")
            if not encontrado and len(datos) >= 4 and datos[0].strip().lower() == nombre:
                unidad_usada = extraer_unidad(datos[1], datos[4].strip() if len(datos) > 4 else "")
                cant_actual = limpiar_numero(datos[1])
                descuento = int(cantidad) if unidad_usada == "pza" else cantidad

                if descuento <= 0:
                    return jsonify({"ok": False, "error": "Para piezas ingresa al menos 1 unidad."}), 400
                if cant_actual < descuento:
                    return jsonify({
                        "ok": False,
                        "error": f"No hay suficiente inventario de '{nombre}'. Disponible: {datos[1]}.",
                    }), 400

                nueva_cant = cant_actual - descuento
                datos[1] = formatear_cantidad(nueva_cant, unidad_usada)
                cantidad_descontada = descuento
                encontrado = True

            ingredientes_raw.append(",".join(datos))

    if not encontrado:
        return jsonify({"ok": False, "error": "Ingrediente no encontrado."}), 404

    with open(ARCHIVOS["ingredientes"], "w", encoding="utf-8") as archivo:
        for ing in ingredientes_raw:
            archivo.write(ing + "\n")

    with open(ARCHIVOS["gastos"], "a", encoding="utf-8") as archivo_gastos:
        archivo_gastos.write(f"{fecha},{nombre},{formatear_cantidad(cantidad_descontada, unidad_usada)}\n")

    return jsonify({"ok": True, "mensaje": "Consumo registrado correctamente."}), 201


# ==========================================
#   ENDPOINT DE RECETAS (recetas.txt)
# ==========================================
@app.route("/api/recetas", methods=["GET"])
@requiere_sesion
def api_recetas():
    inicializar_archivos()
    recetas = []
    bloque_actual = []

    with open(ARCHIVOS["recetas"], "r", encoding="utf-8") as archivo:
        for linea in archivo:
            texto = linea.strip()
            if texto == "":
                if bloque_actual:
                    recetas.append({
                        "id": len(recetas) + 1,
                        "titulo": bloque_actual[0],
                        "lineas": bloque_actual[1:],
                    })
                    bloque_actual = []
            else:
                bloque_actual.append(texto)

    if bloque_actual:
        recetas.append({
            "id": len(recetas) + 1,
            "titulo": bloque_actual[0],
            "lineas": bloque_actual[1:],
        })

    return jsonify({"ok": True, "recetas": recetas})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
