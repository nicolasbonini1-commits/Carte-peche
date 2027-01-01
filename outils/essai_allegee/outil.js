// Repris de outils/essai_audit_suite/outil.js (24 déc. 2026). Ajouts : fonds de carte et polices vus par Chrome au 1er passage, rejoués ensuite.
// Outils communs du banc : serveur de fichiers, Chrome sans écran, faux réseau qui rejoue les réponses enregistrées.
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const { chromium } = require("playwright");
const RACINE = process.env.BR || path.join(__dirname, "..", ".."); // la branche essayée (BR : autre copie, pour essayer un lot pas encore fusionné)
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".json": "application/json" };

// Serveur local ; srv.racine peut être changé en route (montée de version), srv.remplace[chemin] = fonction(texte) → texte.
function serveur(racine) {
  return new Promise(res => {
    // retard[chemin] = ms avant de répondre, ou fonction(demande) → ms ; code[chemin] = erreur HTTP renvoyée à la place du fichier.
    const srv = { racine, remplace: {}, demandes: [], retard: {}, code: {} };
    const s = http.createServer(async (q, r) => {
      let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
      const f = path.join(srv.racine, p);
      srv.demandes.push(p);
      const ms = typeof srv.retard[p] === "function" ? srv.retard[p](q) : srv.retard[p]; if (ms) await new Promise(z => setTimeout(z, ms));
      if (srv.code[p]) { r.writeHead(srv.code[p]); return r.end("erreur simulée"); }
      if (!f.startsWith(srv.racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      let b = fs.readFileSync(f);
      if (srv.remplace[p]) b = Buffer.from(srv.remplace[p](b.toString("utf8")));
      r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" }); r.end(b);
    });
    s.listen(0, "127.0.0.1", () => { srv.url = `http://localhost:${s.address().port}/`; srv.fermer = () => new Promise(z => { s.closeAllConnections(); s.close(z); }); res(srv); });
  });
}

// Quel service une adresse demande-t-elle ? (nom = fichier de réponse enregistrée)
global.window = global.window || {};
if (!global.window.SPOTS) require(path.join(RACINE, "js/spots.js"));
const RIV = global.window.RIVERS;
function service(u) {
  const x = new URL(u), h = x.hostname, q = x.searchParams;
  if (h === "api.open-meteo.com") return (q.get("latitude") || "").split(",").length > 12 ? "vent_postes" : q.get("models") ? "meteo_modeles" : "meteo_defaut";
  if (h === "marine-api.open-meteo.com") return "mer";
  if (h === "hubeau.eaufrance.fr" && q.get("code_entite") === "Y354000101") return "niveau_mer"; // Port-Camargue (v37)
  if (h === "services.data.shom.fr" || h.endsWith("shom.fr")) return "shom"; // courant (v37)
  if (h === "hubeau.eaufrance.fr") { const k = Object.keys(RIV).find(k => RIV[k].station === q.get("code_entite")); return (x.pathname.includes("obs_elab") ? "habituel_" : "debit_") + k; }
  if (h === "router.project-osrm.org") return "routes";
  if (h === "raw.githubusercontent.com") return x.pathname.endsWith("/houle.json") ? "houle" : x.pathname.endsWith("/photos.json") ? "photos" : "photo_image";
  if (h === "unpkg.com") return "unpkg";
  if (h.endsWith("googleapis.com") || h.endsWith("gstatic.com")) return "google";
  if (/tile\.openstreetmap|arcgisonline|emodnet/.test(h)) return "tuile";
  return "autre";
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4XmNgYGBgAAAABQABGWkDzwAAAABJRU5ErkJggg==", "base64");
const npmLeaflet = f => { for (const d of [process.env.LEAFLET, ...(process.env.NODE_PATH || "").split(":").map(p => p && path.join(p, "leaflet"))]) { if (d && fs.existsSync(path.join(d, "dist", f))) return path.join(d, "dist", f); } throw new Error("Leaflet npm introuvable (LEAFLET ou NODE_PATH)"); };

// Fichier gardé pour une adresse vue au 1er passage (vues/index.json : { adresse sans sous-domaine : { f, type } })
const sansSous = u => u.replace(/^https:\/\/[abc]\.tile/, "https://tile"); const VUES = {};
function fichierVu(rep, u) { const d = path.join(rep, "vues"); if (!(d in VUES)) VUES[d] = fs.existsSync(path.join(d, "index.json")) ? JSON.parse(fs.readFileSync(path.join(d, "index.json"), "utf8")) : {}; const e = VUES[d][sansSous(u)]; return e ? { f: path.join(d, e.f), type: e.type } : null; }
// Adresse sans ce qui dépend de l'heure : la date de début des débits (16 jours avant maintenant), contrôlée à part.
const sansDate = u => { const x = new URL(u); x.searchParams.delete("date_debut_obs"); return x.toString(); };
// Faux réseau d'un contexte. regles[service ou préfixe] : "ok" (défaut), "muet" (ni oui ni non), "echec" (HTTP 500), "coupe" (aucune
// réponse), nombre = retard en ms, ou fonction(n° d'appel, adresse) → l'une de ces valeurs, ou { attendre: ms, modif: texte → texte }.
// CONTRÔLE DES DEMANDES : chaque adresse rejouée doit être celle qui a été enregistrée (postes, modèles, stations, séries, jours) et la
// date de début des débits doit être « 16 jours avant l'horloge de la page ». Sinon : HTTP 400, et l'écart est gardé dans « differentes ».
// libre = [services] dont l'adresse a le droit de changer dans ce scénario (poste déplacé, autre départ).
class Reseau {
  constructor(rep, regles = {}, { horloge = null, libre = [] } = {}) {
    this.rep = rep; this.regles = regles; this.journal = []; this.t0 = Date.now(); this.modif = {}; this.horloge = horloge; this.libre = libre; this.differentes = []; this.appels = {};
    const f = path.join(rep, "index.json"); this.attendues = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).reponses : null;
  }
  regle(s, u) { const r = this.regles, v = this.toutCoupe ? "coupe" : r[s] ?? r[s.split("_")[0]] ?? r["*"] ?? "ok"; const n = this.appels[s] = (this.appels[s] || 0) + 1; return typeof v === "function" ? v(n, u) : v; }
  controler(s, u) { // null si l'adresse est la bonne
    if (this.libre.includes(s) || !this.attendues || !this.attendues[s]) return null;
    if (sansDate(u) !== sansDate(this.attendues[s].url)) return `${s} : adresse différente de celle enregistrée`;
    const d = new URL(u).searchParams.get("date_debut_obs");
    if (d && s !== "niveau_mer" && this.horloge != null && Math.abs(Date.parse(d + "Z") - (this.horloge - 16 * 86400000)) > 120000) return `${s} : date de début ${d}, attendu 16 jours avant ${new Date(this.horloge).toISOString()}`;
    return null;
  }
  async brancher(ctx) {
    await ctx.route(u => !["localhost", "127.0.0.1"].includes(u.hostname) && /^https?:$/.test(u.protocol), async route => {
      const u = route.request().url(), s = service(u), e = { s, u, t: Date.now() - this.t0 }; this.journal.push(e);
      const fin = async f => { e.fin = Date.now() - this.t0; try { await f(); } catch (x) { } };
      const garde = this.toutCoupe ? null : fichierVu(this.rep, u); if (garde && (s === "google" || s === "tuile")) return fin(() => route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: garde.type, body: fs.readFileSync(garde.f) }));
      if (s === "google") return fin(() => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
      if (s === "unpkg") { if (this.toutCoupe) return fin(() => route.abort("internetdisconnected")); const f = npmLeaflet(u.split("/dist/")[1]); return fin(() => route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: TYPES[path.extname(f)], body: fs.readFileSync(f) })); }
      if (s === "shom") { const g = this.toutCoupe ? null : fichierVu(this.rep, u); return fin(() => g ? route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: g.type, body: fs.readFileSync(g.f) }) : route.abort("internetdisconnected")); }
      if (s === "niveau_mer" && !fs.existsSync(path.join(this.rep, s + ".json"))) return fin(() => route.abort("internetdisconnected"));
      if (s === "tuile" || s === "photo_image" || s === "autre") return fin(() => this.toutCoupe ? route.abort("internetdisconnected") : route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "image/png", body: PNG }));
      const faux = this.controler(s, u);
      if (faux) { this.differentes.push(faux + " : " + u.slice(0, 200)); e.regle = "refusée"; return fin(() => route.fulfill({ status: 400, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: '{"error":true,"reason":"demande différente de celle enregistrée"}' })); }
      let r = this.regle(s, u), modif = null; if (r && typeof r === "object") { modif = r.modif; r = r.attendre || "ok"; } e.regle = r;
      if (r === "muet") return; // jamais de réponse
      if (typeof r === "number") await new Promise(z => setTimeout(z, r));
      if (r === "coupe") return fin(() => route.abort("internetdisconnected"));
      if (r === "echec") return fin(() => route.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: '{"error":true,"reason":"panne simulée"}' }));
      let b = fs.readFileSync(path.join(this.rep, s + ".json"), "utf8"); if (this.modif[s]) b = this.modif[s](b); if (modif) b = modif(b);
      return fin(() => route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: b }));
    });
  }
}

// Accès aux fonctions internes d'app.js, ajouté juste avant start() dans les DEUX versions, au moment de l'essai seulement.
const NOMS = ["markers", "state", "conditions", "planFor", "scoreAt", "SPOTS", "departDate", "computePlan", "render", "learnFor", "LS", "openSpot", "showView", "map", "feuxDe", "classe", "retenus", "choixDe", "pill", "M"];
const instrumenter = t => {
  const n = t.replace(/\n  start\(\);\n\}\)\(\);\s*$/, `\n  window.__T = {}; ${NOMS.map(x => `try { window.__T.${x} = ${x}; } catch (e) { }`).join(" ")}\n  start();\n})();\n`);
  if (n === t) throw new Error("fin d'app.js inattendue : instrumentation impossible");
  return n;
};
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const TEL = { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: "fr-FR", timezoneId: "Europe/Paris" };
const dormir = ms => new Promise(r => setTimeout(r, ms));
module.exports = { sansSous, sansDate, RACINE, serveur, Reseau, service, instrumenter, sha, TEL, chromium, dormir, fs, path };
// Ouvre l'appli d'une copie avec les réponses enregistrées, à l'heure de l'enregistrement. o = { theme, style, plan, taille, police (200 = texte doublé), regles, ls, echelle }
const PLAN = { day: 1, depart: "06:30", hours: 5, species: "loup", origin: "home" };
module.exports.PLAN = PLAN;
module.exports.ouvrir = async (nav, srv, REP, o = {}) => {
  const H = o.horloge || Date.parse(JSON.parse(fs.readFileSync(path.join(REP, "index.json"))).fin) + 60000;
  const ctx = await nav.newContext({ ...TEL, viewport: o.taille || TEL.viewport, deviceScaleFactor: o.echelle || 1, serviceWorkers: o.sw ? "allow" : "block" }), net = new Reseau(REP, o.regles || {}, { horloge: H, libre: o.libre || [] }); await net.brancher(ctx);
  const page = await ctx.newPage(), err = []; page.on("pageerror", e => err.push(e.message)); await page.clock.setFixedTime(new Date(H));
  await page.addInitScript(([t, p, ls]) => { if (sessionStorage.getItem("deja")) return; sessionStorage.setItem("deja", "1"); localStorage.setItem("cp_theme", JSON.stringify(t)); localStorage.setItem("cp_plan", JSON.stringify(p)); Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }, [o.theme || "jour", o.plan || PLAN, o.ls || {}]);
  await page.goto(srv.url + (o.style ? "?style=" + o.style : ""));
  await page.addStyleTag({ content: ".leaflet-tile{opacity:1!important}" + "" }); if (o.police) await page.evaluate(p => { const h = document.documentElement; h.style.setProperty("font-size", parseFloat(getComputedStyle(h).fontSize) * p / 100 + "px", "important"); }, o.police); // horloge fixe : le fondu des cartes ne finirait jamais
  if (!o.libreAttente) { await page.waitForSelector("#list .spot", { timeout: 70000, state: "attached" }); await dormir(o.attente || 1800); }
  return { ctx, net, page, err, H };
};
