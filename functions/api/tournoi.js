// Smash Badminton : synchro d'un tournoi entre appareils (fonction Cloudflare Pages, base D1 liée sous le nom DB).
// Un tournoi est un document JSON rangé sous l'empreinte SHA-256 de son code ; le code circule dans l'en-tête
// Authorization (« Bearer K7QX-M2PA-9TRD »), jamais dans l'adresse.
//   POST /api/tournoi  { "action": "lire", "rev": 12 }  → 200 { rev, data } · 200 { rev, inchange: true } · 404
//   PUT  /api/tournoi  { "data": { …état du tournoi… } } → 200 { rev }
// Le dernier qui écrit gagne, comme la base des artefacts claude.ai. Les lectures passent par POST : les anciens
// service workers de l'appli n'interceptent que les GET.

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_RE = new RegExp("^[" + ALPHABET + "]{12}$");
const MAX_BODY = 512 * 1024;
const ORIGINS = [
  /^https:\/\/dragmo74\.github\.io$/,
  /^https:\/\/([a-z0-9-]+\.)?smash-badminton\.pages\.dev$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
];
const SCHEMA = "CREATE TABLE IF NOT EXISTS tournois (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL)";
let schemaReady = null;

function cors(request) {
  const origin = request.headers.get("Origin") || "";
  const h = { "Vary": "Origin" };
  if (ORIGINS.some(r => r.test(origin))) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "POST, PUT, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}

function json(request, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, cors(request))
  });
}

/* Code saisi à la main : majuscules, sans tirets ni espaces (l'alphabet n'a ni 0, ni O, ni 1, ni I, ni L) */
function normalizeCode(raw) {
  const c = String(raw || "").toUpperCase().replace(/[\s-]/g, "");
  return CODE_RE.test(c) ? c : null;
}

async function idOf(code) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("smash-badminton:" + code)));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request) });
  if (request.method !== "POST" && request.method !== "PUT") return json(request, 405, { code: "invalid_argument", message: "Méthode non prise en charge." });
  const db = env && env.DB;
  if (!db) return json(request, 503, { code: "unavailable", message: "La base de synchro n’est pas reliée au projet." });

  const auth = request.headers.get("Authorization") || "";
  const code = normalizeCode(auth.replace(/^Bearer\s+/i, ""));
  if (!code) return json(request, 401, { code: "not_granted", message: "Code de tournoi invalide." });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(request, 413, { code: "quota_exceeded", message: "Tournoi trop volumineux." });
  let body;
  try { body = raw ? JSON.parse(raw) : {}; } catch (e) { return json(request, 400, { code: "invalid_argument", message: "Requête illisible." }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json(request, 400, { code: "invalid_argument", message: "Requête illisible." });

  if (!schemaReady) schemaReady = db.prepare(SCHEMA).run().catch(e => { schemaReady = null; throw e; });
  await schemaReady;
  const id = await idOf(code);

  if (request.method === "POST") {
    if (body.action !== "lire") return json(request, 400, { code: "invalid_argument", message: "Action inconnue." });
    const row = await db.prepare("SELECT rev, data FROM tournois WHERE id = ?").bind(id).first();
    if (!row) return json(request, 404, { code: "not_found", message: "Aucun tournoi avec ce code." });
    if (Number(body.rev) === Number(row.rev)) return json(request, 200, { rev: row.rev, inchange: true });
    return new Response(`{"rev":${Number(row.rev)},"data":${row.data}}`, {
      status: 200,
      headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, cors(request))
    });
  }

  if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) return json(request, 400, { code: "invalid_argument", message: "Tournoi manquant." });
  const row = await db.prepare(
    "INSERT INTO tournois (id, rev, data, updated) VALUES (?, 1, ?, ?) " +
    "ON CONFLICT(id) DO UPDATE SET rev = tournois.rev + 1, data = excluded.data, updated = excluded.updated RETURNING rev"
  ).bind(id, JSON.stringify(body.data), Date.now()).first();
  return json(request, 200, { rev: row ? row.rev : null });
}
