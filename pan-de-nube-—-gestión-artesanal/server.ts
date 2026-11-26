import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, { NextFunction, Request, Response } from "express";
import { createServer as createViteServer } from "vite";

const PORT = Number(process.env.PORT) || 3000;
const BASE_DIR = process.cwd();
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString("hex");

function resolveDataFile(filename: string): string {
  const resolved = path.resolve(BASE_DIR, filename);
  if (!resolved.startsWith(BASE_DIR + path.sep)) {
    throw new Error("Ruta de archivo no permitida");
  }
  return resolved;
}

const FILES = {
  usuarios: resolveDataFile("usuarios.txt"),
  ingredientes: resolveDataFile("ingredientes.txt"),
  recetas: resolveDataFile("recetas.txt"),
  gastos: resolveDataFile("gastos.txt"),
};

function ensureFilesExist(): void {
  for (const filePath of Object.values(FILES)) {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, "", "utf8");
    }
  }
}

ensureFilesExist();

type Unidad = "g" | "ml" | "pza";

interface Ingrediente {
  nombre: string;
  cantidadTexto: string;
  minimoTexto: string;
  costoTexto: string;
  unidad: Unidad;
  cantidad: number;
  minimo: number;
  costo: number;
  bajoStock: boolean;
}

interface Consumo {
  id: number;
  fecha: string;
  nombre: string;
  cantidadTexto: string;
  cantidad: number;
  unidad: string;
}

interface Receta {
  id: number;
  titulo: string;
  lineas: string[];
}

interface AuthenticatedRequest extends Request {
  usuario?: string;
}

function sanitizeLineField(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n,]/g, "").trim();
}

function createToken(usuario: string): string {
  const payload = Buffer.from(
    JSON.stringify({ usuario, exp: Date.now() + 1000 * 60 * 60 * 12 }),
    "utf8"
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      usuario?: string;
      exp?: number;
    };
    if (!parsed.usuario || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed.usuario;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ ok: false, error: "Sesión no autorizada. Inicia sesión." });
    return;
  }
  const token = authHeader.slice(7).trim();
  const usuario = verifyToken(token);
  if (!usuario) {
    res.status(401).json({ ok: false, error: "Tu sesión expiró. Inicia sesión nuevamente." });
    return;
  }
  req.usuario = usuario;
  next();
}

function extractUnit(text: string, fallbackUnit?: string): Unidad {
  if (fallbackUnit === "g" || fallbackUnit === "ml" || fallbackUnit === "pza") {
    return fallbackUnit;
  }
  for (const unit of ["ml", "pza", "g"] as const) {
    if (text.includes(unit)) return unit;
  }
  return "g";
}

function stripUnit(text: string): number {
  const cleaned = text.replace(/ml|pza|g/g, "").trim();
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function readIngredientes(): Ingrediente[] {
  ensureFilesExist();
  const content = fs.readFileSync(FILES.ingredientes, "utf8");
  const lines = content.split(/\r?\n/);
  const result: Ingrediente[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const datos = line.split(",");
    if (datos.length < 4) continue;

    const nombre = datos[0].trim();
    const cantidadTexto = datos[1].trim();
    const minimoTexto = datos[2].trim();
    const costoTexto = datos[3].trim();
    const unidad = extractUnit(cantidadTexto, datos[4]?.trim());
    const cantidad = stripUnit(cantidadTexto);
    const minimo = stripUnit(minimoTexto);
    const costo = Number.parseFloat(costoTexto.replace("$", "").trim()) || 0;

    result.push({
      nombre,
      cantidadTexto,
      minimoTexto,
      costoTexto,
      unidad,
      cantidad,
      minimo,
      costo,
      bajoStock: cantidad <= minimo,
    });
  }

  return result;
}

function todayDDMMYYYY(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatQty(value: number, unidad: Unidad): string {
  if (unidad === "pza") {
    return `${Math.trunc(value)}${unidad}`;
  }
  const rounded = Math.round(value * 100) / 100;
  return `${rounded}${unidad}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  // POST /api/registrar
  app.post("/api/registrar", (req: Request, res: Response) => {
    ensureFilesExist();
    const usuario = sanitizeLineField(req.body?.usuario);
    const password = sanitizeLineField(req.body?.contraseña ?? req.body?.password);

    if (!usuario || !password) {
      res.status(400).json({ ok: false, error: "Ingresa un usuario y una contraseña válidos." });
      return;
    }
    if (usuario.length < 2 || password.length < 3) {
      res.status(400).json({
        ok: false,
        error: "El usuario debe tener al menos 2 caracteres y la contraseña al menos 3.",
      });
      return;
    }

    const content = fs.readFileSync(FILES.usuarios, "utf8");
    const existing = content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .some((l) => l.split(",")[0] === usuario);

    if (existing) {
      res.status(409).json({ ok: false, error: "Este nombre de usuario ya está registrado." });
      return;
    }

    fs.appendFileSync(FILES.usuarios, `${usuario},${password}\n`, "utf8");
    res.status(201).json({ ok: true, mensaje: "Usuario registrado correctamente." });
  });

  // POST /api/login
  app.post("/api/login", (req: Request, res: Response) => {
    ensureFilesExist();
    const usuario = sanitizeLineField(req.body?.usuario);
    const password = sanitizeLineField(req.body?.contraseña ?? req.body?.password);

    if (!usuario || !password) {
      res.status(400).json({ ok: false, error: "Debes ingresar usuario y contraseña." });
      return;
    }

    const content = fs.readFileSync(FILES.usuarios, "utf8");
    const lines = content.split(/\r?\n/);
    let encontrado = false;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const datos = line.split(",");
      if (datos.length >= 2 && datos[0] === usuario && datos[1] === password) {
        encontrado = true;
        break;
      }
    }

    if (!encontrado) {
      res.status(401).json({ ok: false, error: "Usuario o contraseña incorrectos." });
      return;
    }

    const token = createToken(usuario);
    res.json({ ok: true, mensaje: "Inicio de sesión exitoso.", usuario, token });
  });

  // GET /api/me
  app.get("/api/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ ok: true, usuario: req.usuario });
  });

  // GET /api/ingredientes
  app.get("/api/ingredientes", requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    const ingredientes = readIngredientes();
    res.json({ ok: true, ingredientes });
  });

  // POST /api/ingredientes
  app.post("/api/ingredientes", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    ensureFilesExist();
    const nombre = sanitizeLineField(req.body?.nombre).toLowerCase();
    const unidadRaw = sanitizeLineField(req.body?.unidad);
    const cantidad = Number(req.body?.cantidad);
    const minimo = Number(req.body?.minimo);
    const costo = Number(req.body?.costo);

    if (!nombre) {
      res.status(400).json({ ok: false, error: "El nombre del ingrediente es obligatorio." });
      return;
    }
    if (unidadRaw !== "g" && unidadRaw !== "ml" && unidadRaw !== "pza") {
      res.status(400).json({ ok: false, error: "Unidad no válida. Usa g, ml o pza." });
      return;
    }
    if (
      !Number.isFinite(cantidad) ||
      !Number.isFinite(minimo) ||
      !Number.isFinite(costo) ||
      cantidad < 0 ||
      minimo < 0 ||
      costo < 0
    ) {
      res.status(400).json({ ok: false, error: "Los valores numéricos deben ser positivos." });
      return;
    }

    const cantVal = unidadRaw === "pza" ? Math.trunc(cantidad) : Math.round(cantidad * 100) / 100;
    const minVal = unidadRaw === "pza" ? Math.trunc(minimo) : Math.round(minimo * 100) / 100;
    const costoVal = Math.round(costo * 100) / 100;

    const line = `${nombre},${cantVal}${unidadRaw},${minVal}${unidadRaw},$${costoVal},${unidadRaw}\n`;
    const current = fs.readFileSync(FILES.ingredientes, "utf8");
    const prefix = current.length > 0 && !current.endsWith("\n") ? "\n" : "";
    fs.appendFileSync(FILES.ingredientes, `${prefix}${line}`, "utf8");

    res.status(201).json({
      ok: true,
      mensaje: "Ingrediente registrado correctamente.",
      ingrediente: {
        nombre,
        cantidadTexto: `${cantVal}${unidadRaw}`,
        minimoTexto: `${minVal}${unidadRaw}`,
        costoTexto: `$${costoVal}`,
        unidad: unidadRaw,
        cantidad: cantVal,
        minimo: minVal,
        costo: costoVal,
        bajoStock: cantVal <= minVal,
      },
    });
  });

  // GET /api/alertas
  app.get("/api/alertas", requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    const ingredientes = readIngredientes();
    const alertas = ingredientes.filter((item) => item.cantidad <= item.minimo);
    res.json({ ok: true, alertas });
  });

  // GET /api/consumos
  app.get("/api/consumos", requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    ensureFilesExist();
    const content = fs.readFileSync(FILES.gastos, "utf8");
    const lines = content.split(/\r?\n/);
    const consumos: Consumo[] = [];

    lines.forEach((rawLine, index) => {
      const line = rawLine.trim();
      if (!line) return;
      const datos = line.split(",");
      if (datos.length < 3) return;
      const cantidadTexto = datos[2].trim();
      consumos.push({
        id: index + 1,
        fecha: datos[0].trim(),
        nombre: datos[1].trim(),
        cantidadTexto,
        cantidad: stripUnit(cantidadTexto),
        unidad: extractUnit(cantidadTexto),
      });
    });

    res.json({ ok: true, consumos: consumos.reverse() });
  });

  // POST /api/consumos
  app.post("/api/consumos", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    ensureFilesExist();
    const fechaInput = sanitizeLineField(req.body?.fecha);
    const fecha = fechaInput || todayDDMMYYYY();
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(fecha)) {
      res.status(400).json({ ok: false, error: "Formato de fecha inválido. Usa dd/mm/aaaa." });
      return;
    }

    const nombre = sanitizeLineField(req.body?.nombre).toLowerCase();
    const cantidad = Number(req.body?.cantidad);

    if (!nombre) {
      res.status(400).json({ ok: false, error: "Selecciona o escribe un ingrediente." });
      return;
    }
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      res.status(400).json({ ok: false, error: "La cantidad utilizada debe ser mayor a cero." });
      return;
    }

    const content = fs.readFileSync(FILES.ingredientes, "utf8");
    const lines = content.split(/\r?\n/);
    const updatedLines: string[] = [];
    let encontrado = false;
    let unidadEncontrada: Unidad = "g";
    let cantidadDescontada = cantidad;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const datos = line.split(",");

      if (!encontrado && datos[0].trim().toLowerCase() === nombre && datos.length >= 4) {
        const unidad = extractUnit(datos[1], datos[4]?.trim());
        const cantActual = stripUnit(datos[1]);
        const qtyToDeduct = unidad === "pza" ? Math.trunc(cantidad) : cantidad;

        if (qtyToDeduct <= 0) {
          res.status(400).json({ ok: false, error: "Para piezas ingresa al menos 1 unidad." });
          return;
        }
        if (cantActual < qtyToDeduct) {
          res.status(400).json({
            ok: false,
            error: `No hay suficiente inventario de "${nombre}". Disponible: ${datos[1]}.`,
          });
          return;
        }

        const nuevaCant = cantActual - qtyToDeduct;
        datos[1] = formatQty(nuevaCant, unidad);
        unidadEncontrada = unidad;
        cantidadDescontada = qtyToDeduct;
        encontrado = true;
      }

      updatedLines.push(datos.join(","));
    }

    if (!encontrado) {
      res.status(404).json({ ok: false, error: "Ingrediente no encontrado en el inventario." });
      return;
    }

    fs.writeFileSync(
      FILES.ingredientes,
      updatedLines.length > 0 ? updatedLines.join("\n") + "\n" : "",
      "utf8"
    );

    const gastoLine = `${fecha},${nombre},${formatQty(cantidadDescontada, unidadEncontrada)}\n`;
    const gastosCurrent = fs.readFileSync(FILES.gastos, "utf8");
    const prefix = gastosCurrent.length > 0 && !gastosCurrent.endsWith("\n") ? "\n" : "";
    fs.appendFileSync(FILES.gastos, `${prefix}${gastoLine}`, "utf8");

    res.status(201).json({
      ok: true,
      mensaje: "Consumo registrado correctamente.",
    });
  });

  // GET /api/recetas
  app.get("/api/recetas", requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    ensureFilesExist();
    const content = fs.readFileSync(FILES.recetas, "utf8");
    const blocks = content
      .split(/\r?\n\s*\r?\n/)
      .map((block) =>
        block
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
      )
      .filter((lines) => lines.length > 0);

    const recetas: Receta[] = blocks.map((lines, idx) => ({
      id: idx + 1,
      titulo: lines[0],
      lineas: lines.slice(1),
    }));

    res.json({ ok: true, recetas });
  });

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(BASE_DIR, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Pan de Nube servidor activo en http://0.0.0.0:${PORT}`);
  });
}

startServer();
