// Servidor local para el sitio estático (sin dependencias).
// Uso: npm run dev  →  http://localhost:8000
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PUERTO = Number(process.env.PORT) || 8000;

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const servidor = createServer(async (req, res) => {
  try {
    const ruta = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let archivo = normalize(join(RAIZ, ruta));
    if (!archivo.startsWith(RAIZ)) {
      res.writeHead(403).end("Prohibido");
      return;
    }
    if ((await stat(archivo)).isDirectory()) archivo = join(archivo, "index.html");

    const contenido = await readFile(archivo);
    res.writeHead(200, { "Content-Type": TIPOS[extname(archivo)] ?? "application/octet-stream" });
    res.end(contenido);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("No encontrado");
  }
});

servidor.listen(PUERTO, () => {
  console.log(`Sitio disponible en http://localhost:${PUERTO}`);
  console.log("Detener con Ctrl+C");
});
