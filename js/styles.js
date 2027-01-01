// Trois façons de ranger le même écran (chantier 19, essai du 1er janv. 2027), à choisir par l'adresse : ?style=a, b ou c.
// Aucun calcul ici : tout vient d'app.js par l'objet A (voir API dans app.js). Nico n'en gardera qu'un ; les deux autres seront retirés.
//  a « Carte marine »    : la mise en page de base (css/style.css), rien à ajouter.
//  b « Pas à pas »       : une question ou une réponse par écran (css/style_b.css).
//  c « La carte d'abord » : la carte en grand et un volet en bas (css/style_c.css).
(function () {
  const el = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; };
  const q = s => document.querySelector(s);
  const regler = (id, v) => { const i = q(id); i.value = v; i.dispatchEvent(new Event("input")); };

  // ---------- B : pas à pas ----------
  const TITRES = { accueil: "Où pêcher ?", liste: "Autres postes", quand: "Quand partir ?", carte: "La carte", meteo: "Mer et vent", ou: "Je choisis mon poste", jour: "Ma sortie", heure: "Ma sortie", temps: "Ma sortie", poisson: "Ma sortie", depart: "Ma sortie" };
  const SUITE = ["jour", "heure", "temps", "poisson", "depart"];
  const B = {
    prof: 0,
    poser(A, n) { // affiche l'écran n, sans toucher à l'historique
      document.body.dataset.ecran = n; q("header h1").textContent = TITRES[n]; q("#retourB").hidden = n === "accueil"; q("#refreshBtn").hidden = n !== "accueil";
      if (SUITE.includes(n)) B.question(A, n);
      if (n === "carte") { A.map.invalidateSize({ animate: false }); A.cadrerSiBesoin(); } window.scrollTo(0, 0);
    },
    aller(A, n) { if (document.body.dataset.ecran === n) return; const k = ++B.prof; A.quandPret(() => history.pushState({ ecran: n, prof: k }, "")); B.poser(A, n); q("header h1").focus({ preventScroll: true }); },
    accueil(A) { const k = B.prof; B.prof = 0; if (k) A.quandPret(() => history.go(-k)); B.poser(A, "accueil"); },
    retour(A) { const e = history.state || {}; B.prof = e.prof || 0; if (document.body.dataset.vue !== "sortie") return; B.poser(A, e.ecran || "accueil"); },
    installer(A) {
      const s = q("#sortie"), marque = (sel, e) => { q(sel).dataset.e = e; };
      q("header").prepend(el(`<button type="button" class="btn" id="retourB" hidden>‹ Retour</button>`)); q("header h1").tabIndex = -1;
      q("#retourB").onclick = () => history.back();
      q("#planBox").before(el(`<button type="button" class="planB" id="planB" data-e="accueil"><small>Ta sortie</small><b></b><span>Changer</span></button>`)); q("#planB").onclick = () => B.aller(A, "jour");
      q("#reco").after(el(`<div class="menuB" data-e="accueil"><button type="button" data-va="liste"></button><button type="button" data-va="quand">Quand partir ?</button><button type="button" data-va="carte">La carte</button><button type="button" data-va="meteo">Mer et vent</button><button type="button" data-va="ou">Je sais où je vais</button></div>`));
      document.querySelectorAll("[data-va]").forEach(b => b.onclick = () => B.aller(A, b.dataset.va));
      s.append(el(`<div id="questionB" data-e="${SUITE.join(" ")}"></div>`));
      marque("#prudence", "accueil"); marque("#reco", "accueil"); marque("#autres", "liste"); marque("#when", "quand"); marque("#carteMer", "carte"); marque("#alerts", "meteo"); marque("#condBox", "meteo"); marque("#fresh", "meteo"); marque("#goBox", "ou");
      q("#autres").hidden = false; q("#condBox").open = true; q("#goBox").open = true; q("#optCarte").open = true; document.body.dataset.ecran = "accueil";
    },
    rendre(A) {
      q("#planB b").textContent = q("#planTxt").textContent; q('[data-va="liste"]').textContent = `Tous les autres postes (${A.state.nAutres || 0})`;
      if (!q("#when").innerHTML) q("#when").innerHTML = "<p>Pas de départ à conseiller dans les 3 prochains jours.</p>";
    },
    carte(A, r, k) { // un poste = un seul gros bouton ; la suite (leurre, route, y aller) est sur sa fiche
      return `<button type="button" class="choix choixB" data-open="${r.spot.id}" data-poste="${r.spot.id}"><span class="num" aria-hidden="true">${k + 1}</span><span class="cb-t"><b>${A.esc(r.spot.name)}</b><span>À ${A.heure(r.best.t)} · ${A.duree(r.drive)} de route</span>${A.feuxCourts(r) || r.best.safety ? `<span class="feux">${r.best.safety ? `<span class="feu orange">⚠ Enrochements dangereux</span>` : ""}${A.feuxCourts(r)}</span>` : ""}</span><span class="note-bloc">${A.pill(r.score, true)}<small>sur 100</small></span></button>`;
    },
    question(A, n) {
      const p = A.state.plan, k = SUITE.indexOf(n), box = q("#questionB"), suite = () => k + 1 < SUITE.length ? B.aller(A, SUITE[k + 1]) : B.accueil(A);
      const choix = L => `<div class="repB">${L.map(([v, t, on]) => `<button type="button" class="btn large${on ? " on" : ""}" data-rep="${v}">${t}</button>`).join("")}</div>`, [h, m] = p.depart.split(":").map(Number);
      const pas = (v, x) => `<p class="valB" aria-live="polite"><b>${v}</b></p><div class="pasB"><button type="button" class="btn" data-pas="-1">− 30 min</button><button type="button" class="btn" data-pas="1">+ 30 min</button></div>${x}<button type="button" class="btn primary large" data-ok>C'est bon</button>`;
      const gps = A.state.origin.name !== window.HOME.name;
      const E = {
        jour: ["Tu pars quel jour ?", () => choix([0, 1, 2, 3, 4, 5].map(d => [d, A.jourTxt(d).replace(/^./, x => x.toUpperCase()), +p.day === d]))],
        heure: ["À quelle heure pars-tu ?", () => pas(`${h} h${m ? " " + String(m).padStart(2, "0") : ""}`, `<button type="button" class="btn large" data-now>Je pars maintenant</button>`)],
        temps: ["Combien de temps as-tu, route comprise ?", () => pas(A.duree(p.hours * 60), "")],
        poisson: ["Quel poisson ?", () => choix([["loup", "Loup, au leurre", p.species === "loup"], ["dorade", "Dorade, à la calée", p.species === "dorade"], ["les deux", "Les deux", p.species === "les deux"]])],
        depart: ["Tu pars d'où ?", () => choix([["home", "De Poulx", !gps], ["gps", "De là où je suis", gps]])]
      };
      box.innerHTML = `<p class="etape">Question ${k + 1} sur ${SUITE.length}</p><h2>${E[n][0]}</h2>${E[n][1]()}`;
      box.querySelectorAll("[data-rep]").forEach(b => b.onclick = () => { const v = b.dataset.rep; if (n === "jour") regler("#pDay", v); else if (n === "poisson") regler("#pSpecies", v); else q(v === "gps" ? "#gpsBtn" : "#homeBtn").click(); suite(); });
      box.querySelectorAll("[data-pas]").forEach(b => b.onclick = () => {
        if (n === "heure") { const t = (Math.round((h * 60 + m) / 30) * 30 + 30 * b.dataset.pas + 1440) % 1440; regler("#pDepart", `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`); }
        else regler("#pHours", Math.max(2, Math.min(10, p.hours + 0.5 * b.dataset.pas)));
        B.question(A, n); box.querySelector(`[data-pas="${b.dataset.pas}"]`).focus({ preventScroll: true });
      });
      const ok = box.querySelector("[data-ok]"), now = box.querySelector("[data-now]"); if (ok) ok.onclick = suite; if (now) now.onclick = () => { q("#nowBtn").click(); suite(); };
    },
    montrerCarte(A) { A.garderVue(); if (document.body.dataset.ecran !== "carte") B.aller(A, "carte"); },
    alerte(A) { B.aller(A, "meteo"); },
    vue(A, v) { if (v === "sortie") B.poser(A, B.prof ? document.body.dataset.ecran : "accueil"); else { q("header h1").textContent = "Où pêcher ?"; q("#retourB").hidden = true; q("#refreshBtn").hidden = false; } }
  };

  // ---------- C : la carte d'abord ----------
  const C = {
    hauteur(e) { // hauteur du volet pour chaque position
      const libre = innerHeight - q("header").offsetHeight - q("nav.bottom").offsetHeight, t = q("#poignee").offsetHeight;
      if (e === "bas") return t; if (e === "haut") return libre - 6;
      const f = q("#voletIn .choix-liste") || q("#voletIn #reco"); return Math.min(libre * 0.7, libre - q("#carteMer .vues").offsetHeight - 30, t + (f ? f.getBoundingClientRect().bottom - q("#voletIn").getBoundingClientRect().top + q("#voletIn").scrollTop + 12 : 200));
    },
    poser(e, doux = true) {
      const v = q("#voletC"); v.dataset.pos = e; v.style.transition = doux ? "" : "none"; v.style.height = C.hauteur(e) + "px"; if (e !== "haut") q("#voletIn").scrollTop = 0;
      q("#vcCarte").hidden = e === "bas"; q("#vcTout").hidden = e === "haut"; q("#vcTout").textContent = e === "bas" ? "Les postes" : "Tout voir"; q("#voletIn").inert = e === "bas";
    },
    installer(A) {
      const v = el(`<section id="voletC" aria-label="Postes conseillés"><div id="poignee"><span class="grip" aria-hidden="true"></span><h2 id="vcTitre">Chargement…</h2><button type="button" class="btn" id="vcCarte">Carte</button><button type="button" class="btn" id="vcTout">Tout voir</button></div><div id="voletIn"></div></section>`);
      q("#sortie").append(v); const dans = q("#voletIn");
      ["#prudence", "#reco", "#autresBtn", "#autres", "#when"].forEach(s => dans.append(q(s)));
      const c = el(`<div class="card"><h2>Lire la carte</h2></div>`); c.append(q(".sous-carte")); dans.append(c); ["#alerts", "#goBox", "#condBox", "#fresh"].forEach(s => dans.append(q(s)));
      q("header").insertBefore(q("#planBox"), q("#refreshBtn")); q("#fresh").after(q("#refreshBtn")); q("#refreshBtn").classList.add("large");
      A.map.attributionControl.setPosition("topright"); A.map.zoomControl.setPosition("topright");
      q("#vcCarte").onclick = () => C.poser(v.dataset.pos === "haut" ? "milieu" : "bas"); q("#vcTout").onclick = () => C.poser(v.dataset.pos === "bas" ? "milieu" : "haut");
      // Tirer la poignée (les deux boutons font la même chose, sans glisser)
      let y0 = null, h0 = 0; const P = q("#poignee");
      P.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; y0 = e.clientY; h0 = v.offsetHeight; v.style.transition = "none"; P.setPointerCapture(e.pointerId); });
      P.addEventListener("pointermove", e => { if (y0 != null) v.style.height = Math.max(C.hauteur("bas"), Math.min(C.hauteur("haut"), h0 + y0 - e.clientY)) + "px"; });
      const fin = e => { if (y0 == null) return; const d = y0 - e.clientY, h = v.offsetHeight; y0 = null; if (Math.abs(d) < 8) return C.poser(v.dataset.pos === "haut" ? "milieu" : v.dataset.pos === "bas" ? "milieu" : "haut");
        const n = ["bas", "milieu", "haut"], i = n.indexOf(v.dataset.pos); C.poser(Math.abs(d) < 60 ? v.dataset.pos : n.sort((a, b) => Math.abs(C.hauteur(a) - h) - Math.abs(C.hauteur(b) - h))[0] || n[i]); };
      P.addEventListener("pointerup", fin); P.addEventListener("pointercancel", fin);
      addEventListener("resize", () => { C.haut(); C.poser(v.dataset.pos, false); }); q("#planOk").addEventListener("click", () => C.poser("milieu"));
      new ResizeObserver(() => { C.haut(); if (v.dataset.pos) C.poser(v.dataset.pos, false); }).observe(q("header")); // police agrandie : tout se recale C.A = A;
    },
    haut() { document.documentElement.style.setProperty("--hautC", q("header").offsetHeight + "px"); document.documentElement.style.setProperty("--basC", q("nav.bottom").offsetHeight + "px"); if (C.A) C.A.map.invalidateSize({ animate: false }); },
    rendre(A) { const t = q("#reco h2"); q("#vcTitre").textContent = t ? t.textContent : "Où pêcher ?"; C.haut(); C.poser(q("#voletC").dataset.pos || "milieu", false); },
    marge() { return { paddingTopLeft: [26, q("#carteMer .vues").offsetHeight + 24], paddingBottomRight: [72, q("#voletC").offsetHeight + 24] }; },
    carte(A, r, k) {
      const b = r.best, l = A.leurreCourt(r.spot, b), g = r.spot.parking || r.spot;
      return `<article class="choix choixC" data-poste="${r.spot.id}"><button type="button" class="cc-main" data-open="${r.spot.id}"><span class="num" aria-hidden="true">${k + 1}</span><span class="cb-t"><b>${A.esc(r.spot.name)}</b><span><b>${A.heure(b.t)}</b> · ${A.duree(r.drive)} de route</span><span>${A.esc(l.nom.replace(/ \(\d+ g\)/, ""))}, ${A.esc(l.ou)}</span>${b.safety || A.feuxCourts(r) || A.reglesALire(r.spot) ? `<span class="feux">${b.safety ? `<span class="feu orange">⚠ Enrochements dangereux</span>` : ""}${A.feuxCourts(r)}${A.reglesALire(r.spot) ? `<span class="feu regle">Règles à lire</span>` : ""}</span>` : ""}</span></button>
        <span class="cc-d">${A.pill(r.score, true)}<a class="btn primary" href="https://www.google.com/maps/dir/?api=1&destination=${g.lat},${g.lon}&travelmode=driving" target="_blank" rel="noopener" aria-label="Y aller avec Maps : ${A.esc(r.spot.name)}">Y aller</a></span></article>`;
    },
    accueil() { C.poser("milieu"); }, montrerCarte() { C.poser("bas"); },
    alerte(A) { C.poser("haut"); q("#voletIn").scrollTop = q("#alerts").offsetTop - q("#voletIn").offsetTop - 8; },
    vue(A, v) { q("#planBox").hidden = v !== "sortie"; if (v === "sortie") setTimeout(C.haut, 60); }
  };
  window.STYLES = { a: {}, b: B, c: C };
})();
