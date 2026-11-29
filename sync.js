/* Smash Badminton : synchro entre appareils pour l'appli autonome (hors claude.ai).
   - window.smashSync joue le rôle de la base des artefacts claude.ai : use("db") donne un document avec
     onSnapshot() et set(), use("user") dit que l'on peut écrire. L'appli s'en sert sans autre changement.
   - Le service est la fonction Cloudflare functions/api/tournoi.js ; le code du tournoi est la seule clé.
     Ce navigateur le garde dans localStorage["smash/synchro"].
   - panel() donne le bloc « Synchroniser » des réglages ; ses boutons portent data-sync et sont gérés ici.
   Chargé avant le script de l'appli. Sur claude.ai, ce fichier n'est pas publié. */
(function () {
  "use strict";
  if (window.claude && window.claude.use) return;

  const KEY = "smash/synchro";
  const LS_STATE = "melee-badminton/v1";
  const LS_BACKUP = "melee-badminton/v1/avant-synchro";
  const SHOW_AFTER_RELOAD = "smash/synchro/afficher";
  const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const CODE_RE = new RegExp("^[" + ALPHABET + "]{12}$");
  /* GitHub Pages n'a que des fichiers : on passe par le service de Cloudflare Pages */
  const API = /(^|\.)github\.io$/.test(location.hostname) ? "https://smash-badminton.pages.dev/api/tournoi" : "/api/tournoi";
  const POLL_MS = 3000;
  const QR_SRC = "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js";
  const QR_SRI = "sha384-mZT2gIty7ZDdOGkxfP6joZcYdMW1Jvj9dRlfpTmaJAKKXTqzygtB22k7FLe+KZC1";

  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const remove = k => { try { localStorage.removeItem(k); } catch (e) { /* rien */ } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const normalize = raw => { const c = String(raw || "").toUpperCase().replace(/[\s-]/g, ""); return CODE_RE.test(c) ? c : null; };
  const pretty = c => c.replace(/(.{4})(?=.)/g, "$1-");
  const shareLink = c => location.origin + location.pathname + "#synchro=" + pretty(c);
  function randomCode() {
    const v = new Uint32Array(12);
    crypto.getRandomValues(v);
    return Array.from(v, x => ALPHABET[x % ALPHABET.length]).join("");
  }

  const conf = read(KEY);
  const code = conf ? normalize(conf.code) : null;

  /* ---------- Échanges avec le service ---------- */
  async function call(method, body, c) {
    let res;
    try {
      res = await fetch(API, {
        method,
        headers: { "Authorization": "Bearer " + (c || code), "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store"
      });
    } catch (e) { throw { code: "unavailable" }; }
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (res.ok) return data || {};
    const s = res.status;
    throw {
      code: s === 404 ? "not_found" : s === 401 || s === 403 ? "not_granted" : s === 413 ? "quota_exceeded"
        : s === 429 || s >= 500 ? "unavailable" : (data && data.code) || "invalid_argument",
      status: s
    };
  }

  /* ---------- Le document partagé, avec la même forme que la base des artefacts ---------- */
  let rev = null;                      // dernière révision connue du tournoi sur le serveur
  const snapshot = (exists, data) => ({ exists, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
  const docRef = {
    /* Relevé toutes les 3 secondes quand la page est visible, et tout de suite quand on y revient */
    onSnapshot(next, fail) {
      let stopped = false, timer = null, busy = false;
      const schedule = ms => { clearTimeout(timer); timer = setTimeout(tick, ms); };
      async function tick() {
        timer = null;
        if (stopped || busy) return;
        if (document.visibilityState === "hidden") return;
        busy = true;
        try {
          const r = await call("POST", { action: "lire", rev });
          if (stopped) return;
          if (!r.inchange && !(rev != null && r.rev < rev)) { rev = r.rev; next(snapshot(true, r.data)); }
          schedule(POLL_MS);
        } catch (e) {
          if (stopped) return;
          if (e.code === "not_found") { rev = null; next(snapshot(false, null)); schedule(POLL_MS); return; }
          stopped = true;
          fail({ code: e.code });
        } finally {
          busy = false;
        }
      }
      const wake = () => { if (!stopped && !timer && !busy && document.visibilityState === "visible") tick(); };
      document.addEventListener("visibilitychange", wake);
      window.addEventListener("online", wake);
      tick();
      return () => {
        stopped = true;
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", wake);
        window.removeEventListener("online", wake);
      };
    },
    async set(body) {
      const r = await call("PUT", { data: body });
      if (r && r.rev != null) rev = r.rev;
    }
  };
  const db = { doc: () => docRef };
  const user = { can: async () => true };

  /* ---------- Bloc « Synchroniser » des réglages ---------- */
  let step = "idle";                   // idle | join | busy | leave
  let msg = "", typed = "", qrSvg = "";
  function panelInner() {
    if (step === "busy") return `<p class="hint">${esc(msg || "Un instant…")}</p>`;
    if (code) {
      const link = shareLink(code);
      if (step === "leave") {
        return `<p>Cet appareil garde une copie du tournoi, mais ne reçoit plus les scores des autres appareils.</p>
          <div class="actions"><button type="button" class="btn btn-danger" data-sync="leave-ok">Arrêter la synchro</button><button type="button" class="btn" data-sync="cancel">Annuler</button></div>`;
      }
      return `<p class="sync-state"><strong>Synchronisé</strong> · code <strong class="sync-code">${esc(pretty(code))}</strong></p>
        <p class="hint">Sur l’autre appareil, scannez ce QR code, ouvrez le lien, ou touchez Réglages › « J’ai déjà un code ».</p>
        <div class="sync-qr" id="smash-sync-qr">${qrSvg}</div>
        <p class="sync-link" id="smash-sync-link">${esc(link)}</p>
        <div class="actions"><button type="button" class="btn" data-sync="copy">Copier le lien</button>${navigator.share ? '<button type="button" class="btn" data-sync="share">Envoyer le lien</button>' : ""}</div>
        ${msg ? `<p class="sync-msg">${esc(msg)}</p>` : ""}
        <button type="button" class="btn-link danger" data-sync="leave">Arrêter la synchro sur cet appareil</button>`;
    }
    if (step === "join") {
      return `<label class="label" for="smash-sync-code">Code du tournoi</label>
        <div class="addbar"><input id="smash-sync-code" class="field" value="${esc(typed)}" placeholder="K7QX-M2PA-9TRD" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button type="button" class="btn btn-court" data-sync="join">Rejoindre</button></div>
        ${msg ? `<p class="sync-msg">${esc(msg)}</p>` : ""}
        <p class="hint">Le tournoi de cet appareil est remplacé par le tournoi synchronisé ; une copie reste dans ce navigateur.</p>
        <button type="button" class="btn-link" data-sync="cancel">Annuler</button>`;
    }
    return `<p class="hint">Pour suivre ce tournoi sur votre téléphone et votre ordinateur, synchronisez-le : il est enregistré en ligne, et chaque appareil qui a son code le voit et le modifie.</p>
      <div class="actions"><button type="button" class="btn btn-court" data-sync="create">Synchroniser ce tournoi</button><button type="button" class="btn" data-sync="join-open">J’ai déjà un code</button></div>
      ${msg ? `<p class="sync-msg">${esc(msg)}</p>` : ""}`;
  }
  function panel() {
    if (code && !qrSvg) setTimeout(fillQr, 0);
    return `<div class="sync-box" id="smash-sync">${panelInner()}</div>`;
  }
  function refresh(focusInput) {
    const el = document.getElementById("smash-sync");
    if (el) el.innerHTML = panelInner();
    const box = document.getElementById("smash-sync-ask-body");
    if (box) box.innerHTML = askInner();
    if (code && !qrSvg) fillQr();
    if (focusInput) { const i = document.getElementById("smash-sync-code"); if (i) i.focus(); }
  }
  const setStep = (s, m) => { step = s; msg = m || ""; refresh(s === "join"); };

  /* QR code du lien : dessiné en SVG, noir sur blanc pour que les téléphones le lisent */
  let qrLoading = null;
  function loadQr() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (!qrLoading) {
      qrLoading = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = QR_SRC;
        s.integrity = QR_SRI;
        s.crossOrigin = "anonymous";
        s.onload = () => (window.qrcode ? resolve(window.qrcode) : reject());
        s.onerror = () => { qrLoading = null; reject(); };
        document.head.appendChild(s);
      });
    }
    return qrLoading;
  }
  function fillQr() {
    if (!code) return;
    loadQr().then(qrcode => {
      const qr = qrcode(0, "M");
      qr.addData(shareLink(code));
      qr.make();
      const n = qr.getModuleCount();
      let d = "";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      qrSvg = `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="QR code du lien de synchro" shape-rendering="crispEdges"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
      document.querySelectorAll("#smash-sync-qr").forEach(el => { el.innerHTML = qrSvg; });
    }).catch(() => { /* hors ligne : le lien et le code suffisent */ });
  }

  function reloadClean() {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* rien */ }
    location.reload();
  }
  const errText = e => e.code === "unavailable" ? "Pas de connexion au service de synchro : réessayez quand le réseau revient."
    : e.code === "not_found" ? "Aucun tournoi avec ce code. Vérifiez-le sur l’autre appareil."
    : e.code === "quota_exceeded" ? "Ce tournoi est trop volumineux pour être synchronisé."
    : "La synchro a échoué. Réessayez.";

  /* Synchroniser le tournoi de cet appareil : un nouveau code, puis l'envoi du tournoi */
  async function create() {
    setStep("busy", "Création du code…");
    try {
      let c = null;
      for (let i = 0; i < 5 && !c; i++) {
        const tryCode = randomCode();
        try { await call("POST", { action: "lire" }, tryCode); } catch (e) { if (e.code === "not_found") c = tryCode; else throw e; }
      }
      if (!c) throw { code: "invalid_argument" };
      const saved = read(LS_STATE) || {};
      await call("PUT", { data: saved.state || {} }, c);
      if (saved.state) { saved.pending = false; write(LS_STATE, saved); }
      write(KEY, { code: c });
      try { sessionStorage.setItem(SHOW_AFTER_RELOAD, "1"); } catch (e) { /* rien */ }
      reloadClean();
    } catch (e) {
      setStep("idle", errText(e));
    }
  }

  /* Rejoindre un tournoi synchronisé : il remplace celui de cet appareil, gardé en copie */
  async function join(raw) {
    const c = normalize(raw);
    if (!c) { setStep("join", "Le code a 12 caractères, par exemple K7QX-M2PA-9TRD."); return; }
    if (c === code) { setStep("idle"); return; }
    setStep("busy", "Connexion au tournoi…");
    try {
      const r = await call("POST", { action: "lire" }, c);
      const saved = read(LS_STATE);
      if (saved && saved.state) write(LS_BACKUP, { savedAt: Date.now(), state: saved.state });
      write(LS_STATE, { state: r.data, pending: false, ui: saved && saved.ui ? saved.ui : {} });
      write(KEY, { code: c });
      reloadClean();
    } catch (e) {
      setStep(askCode ? "ask" : "join", errText(e));
    }
  }

  function leave() {
    remove(KEY);
    const saved = read(LS_STATE);
    if (saved) { saved.pending = true; write(LS_STATE, saved); }
    reloadClean();
  }

  async function copyLink() {
    const link = shareLink(code);
    try { await navigator.clipboard.writeText(link); setStep("idle", "Lien copié : collez-le dans un message à vous-même."); }
    catch (e) {
      const el = document.getElementById("smash-sync-link");
      if (el) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      setStep("idle", "Le lien est sélectionné : copiez-le.");
    }
  }

  /* ---------- Fenêtre « Rejoindre ? » ouverte par un lien #synchro=…, et « Tournoi synchronisé » après création ---------- */
  let askCode = null, askMode = null;  // askMode : "join" | "done"
  function askInner() {
    if (askMode === "done") return panelInner();
    if (step === "busy") return `<p class="hint">${esc(msg)}</p>`;
    const saved = read(LS_STATE), st = saved && saved.state;
    const hasLocal = !!(st && ((st.players && st.players.length) || (st.rounds && st.rounds.length)));
    const other = code ? ` Cet appareil est déjà synchronisé avec le code ${pretty(code)} : il passera à ce nouveau tournoi.` : "";
    return `<p>Cet appareil va afficher le tournoi du code <strong>${esc(pretty(askCode))}</strong>, et ses scores se mettront à jour tout seuls.${esc(other)}${hasLocal ? " Le tournoi déjà sur cet appareil est remplacé ; une copie reste dans ce navigateur." : ""}</p>
      ${msg ? `<p class="sync-msg">${esc(msg)}</p>` : ""}
      <div class="sheet-actions"><button type="button" class="btn" data-sync="ask-close">Pas maintenant</button><button type="button" class="btn btn-primary" data-sync="ask-join">Rejoindre</button></div>`;
  }
  function openAsk(mode, c) {
    askMode = mode;
    askCode = c || null;
    step = "idle";
    msg = "";
    const title = mode === "done" ? "Tournoi synchronisé" : "Rejoindre le tournoi synchronisé ?";
    const wrap = document.createElement("div");
    wrap.className = "sheet";
    wrap.id = "smash-sync-ask";
    wrap.innerHTML = `<div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="smash-sync-ask-title">
      <header class="sheet-head"><h2 class="h-section" id="smash-sync-ask-title">${title}</h2>${mode === "done" ? '<button type="button" class="btn" data-sync="ask-close">Fermer</button>' : ""}</header>
      <div class="sync-box" id="smash-sync-ask-body">${askInner()}</div></div>`;
    document.body.appendChild(wrap);
    if (mode === "done" && !qrSvg) fillQr();
    const first = wrap.querySelector("button");
    if (first) first.focus({ preventScroll: true });
  }
  function closeAsk() {
    const el = document.getElementById("smash-sync-ask");
    if (el) el.remove();
    askCode = null;
    askMode = null;
    step = "idle";
    msg = "";
  }

  document.addEventListener("click", e => {
    if (e.target && e.target.id === "smash-sync-ask") { closeAsk(); return; }
    const t = e.target.closest && e.target.closest("[data-sync]");
    if (!t) return;
    switch (t.dataset.sync) {
      case "create": create(); break;
      case "join-open": typed = ""; setStep("join"); break;
      case "join": { const i = document.getElementById("smash-sync-code"); join(i ? i.value : typed); break; }
      case "cancel": setStep("idle"); break;
      case "copy": copyLink(); break;
      case "share": navigator.share({ title: "Smash Badminton", text: "Tournoi synchronisé, code " + pretty(code), url: shareLink(code) }).catch(() => { /* annulé */ }); break;
      case "leave": setStep("leave"); break;
      case "leave-ok": leave(); break;
      case "ask-join": join(askCode); break;
      case "ask-close": closeAsk(); break;
      default: break;
    }
  });
  document.addEventListener("input", e => { if (e.target && e.target.id === "smash-sync-code") { typed = e.target.value; if (msg) { msg = ""; const m = e.target.closest(".sync-box").querySelector(".sync-msg"); if (m) m.remove(); } } });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target && e.target.id === "smash-sync-code") { e.preventDefault(); join(e.target.value); }
    else if (e.key === "Escape" && document.getElementById("smash-sync-ask")) closeAsk();
  });

  /* Lien d'invitation : #synchro=K7QX-M2PA-9TRD. Le code est retiré de l'adresse aussitôt lu */
  const m = /[#&]synchro=([A-Za-z0-9-]{12,20})/.exec(location.hash);
  const invited = m ? normalize(m[1]) : null;
  if (m) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* rien */ } }
  let showDone = false;
  try { showDone = sessionStorage.getItem(SHOW_AFTER_RELOAD) === "1"; sessionStorage.removeItem(SHOW_AFTER_RELOAD); } catch (e) { /* rien */ }
  const onReady = fn => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn) : fn());
  if (invited && invited !== code) onReady(() => openAsk("join", invited));
  else if (showDone && code) onReady(() => openAsk("done"));

  const style = document.createElement("style");
  style.textContent = `
.sync-box { display: grid; gap: 10px; margin-top: 8px; }
.sync-box .actions { margin: 0; }
.sync-code { font-family: var(--font-display, sans-serif); font-size: 19px; letter-spacing: .06em; font-variant-numeric: tabular-nums; }
.sync-qr:empty { display: none; }
.sync-qr svg { display: block; width: 168px; max-width: 100%; height: auto; border-radius: 8px; border: 1px solid var(--rule, #ccc); }
.sync-link { font-size: 13px; color: var(--muted, #555); overflow-wrap: anywhere; user-select: all; -webkit-user-select: all; }
.sync-msg { font-size: 13.5px; font-weight: 700; color: var(--warn, #9a5410); }
.sync-box .btn-link { justify-self: start; }
#smash-sync-ask .sheet-panel { gap: 12px; }`;
  document.head.appendChild(style);

  window.smashSync = {
    active: !!code,
    code: code ? pretty(code) : null,
    use: async name => (name === "db" ? db : name === "user" ? user : null),
    panel
  };
})();
