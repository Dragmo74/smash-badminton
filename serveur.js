// Petit serveur local pour Smash Badminton, sans dépendance.
// Usage : node serveur.js [port] [--reseau]
//   port      : 4173 par défaut (ou la variable d'environnement PORT)
//   --reseau  : écoute aussi sur le réseau local, pour ouvrir l'appli depuis un téléphone branché sur le même Wi-Fi.
//               En http hors localhost, le navigateur refuse le mode hors ligne et l'installation : il faut un hébergement https pour ça.
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const ROOT = __dirname;
const args = process.argv.slice(2);
const lan = args.includes("--reseau");
const port = Number(args.find(a => /^\d+$/.test(a))) || Number(process.env.PORT) || 4173;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg"
};
/* Seuls les fichiers de l'appli sont servis (pas les tests, le récap ni les outils) */
const PUBLIC = [/^\/index\.html$/, /^\/manifest\.webmanifest$/, /^\/sw\.js$/, /^\/sync\.js$/, /^\/thumb\.(png|jpg)$/, /^\/icons\/[a-z0-9][a-z0-9.-]*\.(png|svg)$/];

function notFound(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Introuvable");
}

/* Service de synchro en local : la même fonction que sur Cloudflare (functions/api/tournoi.js), avec une base
   SQLite en mémoire à la place de D1. Les tournois synchronisés en local disparaissent à l'arrêt du serveur. */
let api = null;
function localApi() {
  if (api) return api;
  api = (async () => {
    process.removeAllListeners("warning");
    const { DatabaseSync } = require("node:sqlite");
    const sqlite = new DatabaseSync(":memory:");
    const DB = {
      prepare(sql) {
        const st = sqlite.prepare(sql);
        let args = [];
        const q = {
          bind(...a) { args = a; return q; },
          async first() { return st.get(...args) || null; },
          async run() { st.run(...args); return { success: true }; },
          async all() { return { results: st.all(...args) }; }
        };
        return q;
      }
    };
    const src = fs.readFileSync(path.join(ROOT, "functions", "api", "tournoi.js"), "utf8");
    const mod = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(src));
    return { onRequest: mod.onRequest, env: { DB } };
  })();
  return api;
}
function serveApi(req, res) {
  const chunks = [];
  req.on("data", c => chunks.push(c));
  req.on("end", async () => {
    try {
      const { onRequest, env } = await localApi();
      const body = req.method === "POST" || req.method === "PUT" ? Buffer.concat(chunks) : undefined;
      const request = new Request("http://localhost" + req.url, { method: req.method, headers: req.headers, body });
      const r = await onRequest({ request, env });
      const out = Buffer.from(await r.arrayBuffer());
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(out);
    } catch (e) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Erreur du service de synchro local : " + e.message);
    }
  });
}

const server = http.createServer((req, res) => {
  let p = "";
  try { p = decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch (e) { p = ""; }
  if (p === "/api/tournoi") { serveApi(req, res); return; }
  if (p === "/") p = "/index.html";
  if ((req.method !== "GET" && req.method !== "HEAD") || !PUBLIC.some(r => r.test(p))) { notFound(res); return; }
  fs.readFile(path.join(ROOT, p), (err, data) => {
    if (err) { notFound(res); return; }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(p)] || "application/octet-stream",
      "Content-Length": data.length,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff"
    });
    res.end(req.method === "HEAD" ? undefined : data);
  });
});

server.on("error", e => {
  console.error(e.code === "EADDRINUSE" ? `Le port ${port} est déjà pris : essayez « node serveur.js ${port + 1} ».` : e.message);
  process.exit(1);
});

server.listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(`Smash Badminton : http://localhost:${port}`);
  if (lan) {
    Object.values(os.networkInterfaces()).forEach(list => (list || []).forEach(i => {
      if (i.family === "IPv4" && !i.internal) console.log(`Sur le réseau local : http://${i.address}:${port}`);
    }));
  }
  console.log("Ctrl+C pour arrêter.");
});
