// Interdictions dans l'appli : règles FABRIQUÉES pour l'essai, ajoutées à js/spots.js au passage par le serveur du banc.
const { RACINE, serveur, instrumenter, dormir } = require("./outil.js");
const { pret } = require("./egalite.js");
const P = "interdit";
const B = { quoi: "EXEMPLE FABRIQUÉ, pas une vraie règle", source: "https://exemple.test/arrete", verifie: "2026-12-24" };
module.exports = async function ({ ok, page, cas, js0, REF, ECRAN, VUE }) {
  const avec = async (regles, f, opt) => { // regles : { idPoste: [règles] }
    const srv = await serveur(RACINE); srv.remplace["/js/app.js"] = instrumenter;
    srv.remplace["/js/spots.js"] = t => t + `\n;Object.entries(${JSON.stringify(regles)}).forEach(([k, v]) => { const s = window.SPOTS.find(x => x.id === +k); s.interdit = v; });\n`;
    const o = await page(srv, opt); await pret(o.page); await dormir(700); try { await f(o); js0(o, "interdit"); } finally { await o.ctx.close(); await srv.fermer(); }
  };
  const prem = REF.classes[0].id, autres = REF.classes.slice(1).map(x => [x.id, x.note]);
  const fiche = (o, id) => o.page.evaluate(id => { window.__T.openSpot(id); const r = document.querySelector("#sheetBody").innerText, h = [...document.querySelectorAll("#sheetBody a")].map(a => a.href), im = document.querySelectorAll("#sheetBody img[src='x']").length; document.querySelector("#sheetClose").click(); return { txt: r, liens: h, im }; }, id);
  await cas("interdit toute la journée", () => avec({ [prem]: [{ ...B, du: "12-15", au: "01-10" }] }, async o => {
    const e = await o.page.evaluate(ECRAN), v = await o.page.evaluate(VUE), x = e.classes.find(c => c.id === prem);
    ok(P, `1er du classement (poste ${prem}) interdit (15 déc. → 10 janv.) : plus conseillé, sans note, « interdit » écrit`, e.classes[0].id !== prem && x.note == null && v.reco !== REF.reco.nom && await o.page.evaluate(id => !!document.querySelector(`#list [data-id="${id}"] .interdit`), prem), { nouveau_1er: v.reco });
    ok(P, "les autres postes gardent exactement leur ordre et leur note", JSON.stringify(e.classes.filter(c => c.id !== prem).map(c => [c.id, c.note])) === JSON.stringify(autres), null);
    ok(P, "« Quand partir ? » ne propose pas le poste interdit", !(e.quand || "").includes(REF.classes[0].nom), null);
    const f = await fiche(o, prem); ok(P, "fiche : règle, période, source cliquable et date de lecture", /EXEMPLE FABRIQUÉ/.test(f.txt) && /15 décembre au 10 janvier/.test(f.txt) && f.liens.includes(B.source) && /24 décembre 2026/.test(f.txt), f.txt.slice(0, 500));
  }));
  await cas("interdit à certaines heures", () => avec({ [prem]: [{ ...B, du: "12-01", au: "12-31", de: "09:00", a: "19:00" }] }, async o => {
    const r = await o.page.evaluate(id => { const T = window.__T; Object.assign(T.state.plan, { depart: "06:00", hours: 8, day: 0 }); const x = T.planFor(T.departDate()).find(r => r.spot.id === id); return { h: x.hours.map(h => h.t.getHours()), feasible: x.feasible, best: x.best.t.getHours(), fishMin: x.fishMin, drive: x.drive }; }, prem);
    const attendu = 9 * 60 - (6 * 60 + r.drive); // de l'arrivée à 9 h
    ok(P, "fenêtre de 6 h à 14 h, interdit de 9 h à 19 h : seules les heures permises comptent, durée réduite", r.feasible && r.h.length > 0 && r.h.every(h => h < 9) && Math.abs(r.fishMin - attendu) < 1, { ...r, attendu });
  }));
  await cas("règle hors période", () => avec({ [prem]: [{ ...B, du: "06-15", au: "09-15" }] }, async o => {
    const e = await o.page.evaluate(ECRAN), f = await fiche(o, prem);
    ok(P, "règle hors période : classement inchangé, règle rappelée dans la fiche", JSON.stringify(e.classes) === JSON.stringify(REF.classes) && /15 juin au 15 septembre/.test(f.txt), null);
  }));
  await cas("règle sans source", () => avec({ [prem]: [{ ...B, source: "", du: "01-01", au: "12-31" }], 5: "n'importe quoi", 6: [null, 3] }, async o => {
    const e = await o.page.evaluate(ECRAN); ok(P, "règle sans source ou illisible : ignorée, classement identique à main", JSON.stringify(e.classes) === JSON.stringify(REF.classes), null);
  }));
  await cas("règle piégée", () => avec({ [prem]: [{ ...B, quoi: "<img src=x onerror=window.__pirate=1>", source: "javascript:window.__pirate=2", du: "01-01", au: "12-31" }] }, async o => {
    const f = await fiche(o, prem); await dormir(300); ok(P, "texte d'une règle affiché tel quel, jamais exécuté", !f.im && !f.liens.some(l => /^javascript/i.test(l)) && !(await o.page.evaluate(() => window.__pirate)), null);
  }));
  await cas("tous interdits", () => avec(Object.fromEntries(REF.classes.map(c => [c.id, [{ ...B, du: "01-01", au: "12-31" }]])), async o => {
    const v = await o.page.evaluate(VUE); ok(P, "tous les postes interdits : aucun conseillé, l'appli dit pourquoi", /interdit/i.test(v.reco) && v.note == null, v.reco);
  }));
};
