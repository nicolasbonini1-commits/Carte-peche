// Outils communs du banc : serveur de fichiers, Chrome sans écran, faux réseau qui rejoue les réponses enregistrées.
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const { chromium } = require("playwright");
const RACINE = process.env.BR || path.join(__dirname, "..", ".."); // la branche essayée (BR : autre copie, pour essayer un lot pas encore fusionné)
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".json": "application/json" };

// Serveur local ; srv.racine peut être changé en route (montée de version), srv.remplace[chemin] = fonction(texte) → texte.
function serveur(racine) {
  return new Promise(res => {
    const srv = { racine, remplace: {}, demandes: [] };
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
      const f = path.join(srv.racine, p);
      srv.demandes.push(p);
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
  if (h === "hubeau.eaufrance.fr") { const k = Object.keys(RIV).find(k => RIV[k].station === q.get("code_entite")); return (x.pathname.includes("obs_elab") ? "habituel_" : "debit_") + k; }
  if (h === "router.project-osrm.org") return "routes";
  if (h === "raw.githubusercontent.com") return x.pathname.endsWith("/houle.json") ? "houle" : x.pathname.endsWith("/photos.json") ? "photos" : "photo_image";
  if (h === "unpkg.com") return "unpkg";
  if (h.endsWith("googleapis.com") || h.endsWith("gstatic.com")) return "google";
  if (/tile\.openstreetmap|arcgisonline|emodnet/.test(h)) return "tuile";
  return "autre";
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaGj4DwAEhAGAh0hu1gAAAABJRU5ErkJggg==", "base64");
const npmLeaflet = f => { for (const d of [process.env.LEAFLET, ...(process.env.NODE_PATH || "").split(":").map(p => p && path.join(p, "leaflet"))]) { if (d && fs.existsSync(path.join(d, "dist", f))) return path.join(d, "dist", f); } throw new Error("Leaflet npm introuvable (LEAFLET ou NODE_PATH)"); };

// Faux réseau d'un contexte. regles[service ou préfixe] : "ok" (défaut), "muet" (ni oui ni non), "echec" (HTTP 500), "coupe" (aucune réponse), nombre = retard en ms.
class Reseau {
  constructor(rep, regles = {}) { this.rep = rep; this.regles = regles; this.journal = []; this.t0 = Date.now(); this.modif = {}; }
  regle(s) { const r = this.regles; return this.toutCoupe ? "coupe" : r[s] ?? r[s.split("_")[0]] ?? r["*"] ?? "ok"; }
  async brancher(ctx) {
    await ctx.route(u => !["localhost", "127.0.0.1"].includes(u.hostname) && /^https?:$/.test(u.protocol), async route => {
      const u = route.request().url(), s = service(u), e = { s, u: u.slice(0, 160), t: Date.now() - this.t0 }; this.journal.push(e);
      const fin = async f => { e.fin = Date.now() - this.t0; try { await f(); } catch (x) { } };
      if (s === "google") return fin(() => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
      if (s === "unpkg") { if (this.toutCoupe) return fin(() => route.abort("internetdisconnected")); const f = npmLeaflet(u.split("/dist/")[1]); return fin(() => route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: TYPES[path.extname(f)], body: fs.readFileSync(f) })); }
      if (s === "tuile" || s === "photo_image" || s === "autre") return fin(() => this.toutCoupe ? route.abort("internetdisconnected") : route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "image/png", body: PNG }));
      let r = this.regle(s); e.regle = r;
      if (r === "muet") return; // jamais de réponse
      if (typeof r === "number") await new Promise(z => setTimeout(z, r));
      if (r === "coupe") return fin(() => route.abort("internetdisconnected"));
      if (r === "echec") return fin(() => route.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: '{"error":true,"reason":"panne simulée"}' }));
      let b = fs.readFileSync(path.join(this.rep, s + ".json"), "utf8"); if (this.modif[s]) b = this.modif[s](b);
      return fin(() => route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: b }));
    });
  }
}

// Accès aux fonctions internes d'app.js, ajouté juste avant start() dans les DEUX versions, au moment de l'essai seulement.
const NOMS = ["state", "conditions", "planFor", "scoreAt", "SPOTS", "departDate", "computePlan", "render", "learnFor", "LS", "openSpot", "showView"];
const instrumenter = t => {
  const n = t.replace(/\n  start\(\);\n\}\)\(\);\s*$/, `\n  window.__T = {}; ${NOMS.map(x => `try { window.__T.${x} = ${x}; } catch (e) { }`).join(" ")}\n  start();\n})();\n`);
  if (n === t) throw new Error("fin d'app.js inattendue : instrumentation impossible");
  return n;
};
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const TEL = { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: "fr-FR", timezoneId: "Europe/Paris" };
const dormir = ms => new Promise(r => setTimeout(r, ms));
module.exports = { RACINE, serveur, Reseau, service, instrumenter, sha, TEL, chromium, dormir, fs, path };
