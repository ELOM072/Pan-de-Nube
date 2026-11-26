# Pan de Nube — Versión Python + Flask

## Instalación y ejecución local

1. Crea y activa un entorno virtual (opcional pero recomendado):
   ```bash
   python3 -m venv venv
   source venv/bin/activate   # En Windows: venv\Scripts\activate
   ```

2. Instala las dependencias:
   ```bash
   pip install -r requirements.txt
   ```

3. Copia tus archivos `.txt` (`usuarios.txt`, `ingredientes.txt`, `recetas.txt`, `gastos.txt`) dentro de esta carpeta (si no existen, `app.py` los creará automáticamente).

4. Ejecuta el servidor Flask:
   ```bash
   python app.py
   ```

5. Abre `http://127.0.0.1:5000` en tu navegador.
