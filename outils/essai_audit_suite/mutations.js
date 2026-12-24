// Le banc sait-il voir une erreur ? Chaque ligne abîme UN endroit de l'appli (au moment de l'essai seulement), puis relance les cas
// d'égalité et les scénarios indiqués, jusqu'à ce que l'un d'eux la voie. Mode à part, long :
//   … node outils/essai_audit_suite/banc.js mutations          (SEUL="mot|autre" : seulement les lignes qui contiennent ces mots)
// eg : cas d'egalite.js (CAS) ; nr : scénarios de nonregression.js (NR) ; equiv : pourquoi l'erreur ne peut RIEN changer (doit rester « pas vue »).
const { chromium, serveur, instrumenter, RACINE, fs, path } = require("./outil.js");
const eg = require("./egalite.js"), nr = require("./nonregression.js");
const M = [
  // --- les 17 passées inaperçues au 1er contrôle, d'abord
  { n: "fenêtre : milieu d'heure 30 → 29 min", a: "t.getTime() + 30 * 60000; if (mid", b: "t.getTime() + 29 * 60000; if (mid", eg: ["normal"], dix7: 1 },
  { n: "durée mini 45 → 50 min", a: "reste >= 45", b: "reste >= 50", eg: ["normal"], dix7: 1 },
  { n: "durée mini 45 → 40 min", a: "reste >= 45", b: "reste >= 40", eg: ["normal"], dix7: 1 },
  { n: "durée mini : > 45 au lieu de ≥ 45", a: "reste >= 45", b: "reste > 45", eg: ["normal"], dix7: 1 },
  { n: "vent du poste périmé accepté (6 → 600 h)", a: "VENT_MAX_RETARD = 6 *", b: "VENT_MAX_RETARD = 600 *", eg: ["ventVieux"], dix7: 1 },
  { n: "vent du poste : poste déplacé en latitude non vu", a: "Math.abs(V.pos[n][0] - spot.lat) > 1e-4", b: "false", eg: ["posteDeplace"], dix7: 1 },
  { n: "vent du poste : poste déplacé en longitude non vu", a: "Math.abs(V.pos[n][1] - spot.lon) > 1e-4", b: "false", eg: ["posteDeplace"] },
  { n: "débits : station de moins de 6 mesures acceptée", a: "if (pts.length >= 6) recus", b: "if (true) recus", eg: ["stationPauvre"], dix7: 1 },
  { n: "débits : 3 jours demandés au lieu de 16", a: "Date.now() - 16 * 86400000).toISOString()", b: "Date.now() - 3 * 86400000).toISOString()", eg: ["normal"], dix7: 1 },
  { n: "débits gardés perdus sans réponse", a: "[avant[k], (state.flows || {})[k], recus[k]]", b: "[recus[k]]", eg: ["debitsGardes"], dix7: 1 },
  { n: "carnet : sortie d'exactement 1 h écartée", a: "e.dur < M.CARNET_DUR_MIN", b: "e.dur <= M.CARNET_DUR_MIN", eg: ["carnet10h"], dix7: 1 },
  { n: "carnet : dorade jugée avec la note loup", a: 'species === "loup" ? s.scoreLoup : s.scoreDorade', b: "s.scoreLoup", eg: ["carnet10h"], dix7: 1 },
  { n: "carnet : note inconnue 0,5 → 0,9", a: "moy ?? 0.5", b: "moy ?? 0.9", eg: ["carnetSansNotes", "carnet10h"], dix7: 1 }, // effet minuscule : la même valeur partout se simplifie dans « observé / attendu » (M.learnCarnet)
  { n: "routes : estimation × 3 si OSRM muet", a: "* 1.35; mins", b: "* 4; mins", eg: ["osrm"], dix7: 1 },
  { n: "GPS vers le poste et pas le parking", a: "const g = s.parking || s;", b: "const g = s;", eg: ["normal"], dix7: 1 },
  { n: "météo de secours demandée à une mauvaise adresse", a: "f = await getMeteo(base,", b: "f = await getMeteo('https://x.invalid/',", eg: ["meteoSecours"], dix7: 1 },
  { n: "prévisions « neuves » 45 min → 12 h", a: "NEUF = 45 *", b: "NEUF = 720 *", eg: ["previsions1h"], dix7: 1 },
  { n: "meilleur choix : fin de pêche fausse", a: "en pêche de ${hm(r.start)} à ${hm(r.end)}</p>", b: "en pêche de ${hm(r.start)} à ${hm(r.start)}</p>", eg: ["normal"], dix7: 1 },
  { n: "meilleur choix : mauvaise meilleure heure", a: "<b>Meilleure heure :</b> ${hm(b.t)}", b: "<b>Meilleure heure :</b> ${hm(r.end)}", eg: ["normal"], dix7: 1 },
  { n: "meilleur choix : avertissement de danger supprimé", a: '${b.safety ? `<p class="warn">Prudence : mer ou rafales dangereuses sur les enrochements à ce moment.</p>` : ""}', b: "", eg: ["grosTemps"], dix7: 1 },
  { n: "fiche : seuil des créneaux de la journée", a: "Math.max(max - 8, 35)", b: "Math.max(max - 40, 0)", eg: ["normal"], dix7: 1 },
  { n: "ex aequo 3 → 12 points", a: "const EX_AEQUO = 3;", b: "const EX_AEQUO = 12;", eg: ["normal"], dix7: 1 },
  { n: "vieille réponse écrase la neuve", a: "if (n < (rang[service] || 0)) return;", b: "", nr: ["V1"], dix7: 1 },
  // --- classement et notes
  { n: "tri : ex aequo départagés par la route", a: "(b.score - a.score));", b: "(b.score - a.score) || (a.drive - b.drive));", eg: ["normal"] },
  { n: "tri : ordre inversé à égalité", a: "res.sort((a, b) => (b.feasible", b: "res.reverse().sort((a, b) => (b.feasible", eg: ["normal"] },
  { n: "fenêtre : fin 5 min plus tard", a: "(total - drive) * 60000", b: "(total - drive + 5) * 60000", eg: ["normal"] },
  { n: "fenêtre vide : heure d'avant", a: "D.times.findIndex(t => t >= start); if", b: "D.times.findIndex(t => t >= start) - 1; if", eg: ["normal"] },
  { n: "« les deux » : dorade à égalité", a: "return a.score >= b.score ?", b: "return a.score > b.score ?", eg: ["normal"] },
  { n: "points hors classement classés", a: "=== true && !s.horsClassement)", b: "=== true)", eg: ["normal"] },
  { n: "vent du poste : rafale de la zone", a: "(VP.gust[i] ?? F.gust[i] ?? 0)", b: "(F.gust[i] ?? 0)", eg: ["normal"] },
  { n: "vent moyen 24 h → 23 h (couleur de l'eau)", a: "Math.max(0, i - 24); k <= i", b: "Math.max(0, i - 23); k <= i", eg: ["normal", "grosTemps"] },
  { n: "houle max 48 h → 47 h", a: "i - 48); k < i", b: "i - 47); k < i", eg: ["normal"] },
  { n: "mer qui retombe : 0,65 → 0,66", a: "0.65 * maxPast", b: "0.66 * maxPast", eg: ["normal"] },
  { n: "houle : mesure des bouées ignorée", a: "M.offshoreWave(b, t.getTime()", b: "M.offshoreWave(null, t.getTime()", eg: ["normal"] },
  { n: "débits : diviseur × 1,01", a: "o.resultat_obs / rv.div", b: "o.resultat_obs / rv.div * 1.01", eg: ["normal"] },
  { n: "mémoire des crues : 15 → 14 jours", a: "lag < 15;", b: "lag < 14;", eg: ["crueAncienne"] },
  { n: "carnet : « pêchable : non » ignoré", a: 'r.vu.pechable === "non" ? "eau"', b: 'r.vu.pechable === "NON" ? "eau"', eg: ["carnet10h"] },
  { n: "routes : + 10 min oubliées", a: "/ 60) + apres(s); }); // +10", b: "/ 60) + 0; }); // +10", eg: ["normal"] },
  { n: "routes demandées jusqu'au poste, pas au parking", a: "const dest = s => s.parking || s", b: "const dest = s => s", eg: ["normal"] },
  // --- affichage
  { n: "ex aequo 3 → 2 points", a: "const EX_AEQUO = 3;", b: "const EX_AEQUO = 2;", eg: ["normal", "carnet10h", "grosTemps"] },
  { n: "meilleur choix : GPS du 2e poste", a: '<div class="row">${goButtons(r.spot)}<button', b: '<div class="row">${goButtons(state.results[1].spot)}<button', eg: ["normal"] },
  { n: "fiche : heure de départ conseillée fausse", a: "a.getTime() - drive * 60000", b: "a.getTime() + drive * 60000", eg: ["normal"] },
  { n: "bande des 48 h → 47 h", a: "now + 48 * 3600000", b: "now + 47 * 3600000", eg: ["normal"] },
  { n: "« Quand partir ? » : soir + 90 → + 60 min", a: "+ typical + 90", b: "+ typical + 60", eg: ["normal"] },
  // --- nouveautés de la branche
  { n: "bandeau provisoire jamais montré", a: "el.hidden = !l.length;", b: "el.hidden = true;", nr: ["B4"] },
  { n: "mer vide acceptée comme bonne", a: "const merUtile = s =>", b: "const merUtile = s => Array.isArray(s) || ", nr: ["B1"] },
  { n: "affichage : attente 1,5 s → 60 s", a: "ATTENTE_AVANT_AFFICHAGE = 1500", b: "ATTENTE_AVANT_AFFICHAGE = 60000", nr: ["A1"] },
  { n: "débits manquants jamais redemandés", a: "if (debitN < RETRY_S.length && ", b: "if (false && ", nr: ["B4"] },
  { n: "« Pas de réseau » jamais effacé", a: "lastOk = navigator.onLine !== false; if (lastOk) banner(\"\");", b: "lastOk = true;", nr: ["A3"] },
  { n: "départ changé : ancienne réponse gardée", a: "if (state.origin !== o) return;", b: "", nr: ["B7"] },
  { n: "mémoire pleine : non dit", a: "if (ok) vide(k); else pasGarde.add(k);", b: "ok = true;", nr: ["B5"] },
  { n: "ticket : notes des points hors classement", a: "appli: sansNotes(r),", b: "", nr: ["B2"] },
  { n: "interdictions : minutes non retirées", a: "retirees = x.minutes;", b: "retirees = 0;", nr: ["B8"] },
  { n: "règles non rappelées sous le meilleur choix", a: "${regleReco(r.spot)}", b: "", nr: ["RR"] },
  { n: "mise à jour incomplète : recharge en boucle", a: "deja = !!sessionStorage.getItem(TEMOIN);", b: "deja = false;", nr: ["A2"] },
  { n: "bouées pas reçues : non dit", a: "houleRatee = true;", b: "", nr: ["B6"] },
  { n: "sw.js : page d'erreur servie au lieu de la copie", f: "/sw.js", a: 'r.ok || r.type === "opaque" ? r : hit, () => hit', b: "r, () => hit", nr: ["F404"] },
  { n: "carnet : fausse note (mer absente) prise au sérieux", a: "const v = s && !fausse(e) ?", b: "const v = s ?", nr: ["C1"] },
  { n: "carnet : note jamais recalculée quand la mer arrive", a: "renduT = null; rattraperNotes();", b: "renduT = null;", nr: ["C1"] },
  { n: "appli restée ouverte : météo jamais redemandée", a: "else if (rafraichirSiVieille()) return;", b: "", nr: ["C2"] },
  { n: "extrait de la règle : début du texte", a: "const mots = /interdi|", b: "const mots = /zzz|", nr: ["C3"] },
  { n: "ex aequo : règles non signalées", a: '${aRegles(x.spot) ? ", ⚠ règles à lire" : ""}', b: "", nr: ["C4"] },
  { n: "débits : pas de pause après 3 essais ratés", a: "if (Date.now() - debitRate > pause) debitN = 0;", b: "debitN = 0;", nr: ["C6"] },
  { n: "prévisions trop anciennes : non dit", a: "if (tropVieilles()) {", b: "if (false) {", nr: ["C8"] },
  { n: "deux fenêtres : carnet réécrit sans relire (note recalculée)", a: 'const refaites = []; state.carnet = relire("cp_carnet", state.carnet);', b: "const refaites = [];", nr: ["D1"] },
  { n: "deux fenêtres : carnet réécrit sans relire (sortie notée)", a: 'state.carnet = relire("cp_carnet", state.carnet); state.carnet.unshift(entry);', b: "state.carnet.unshift(entry);", nr: ["D1"] },
  { n: "deux fenêtres : carnet réécrit sans relire (suppression)", a: 'state.carnet = relire("cp_carnet", state.carnet).filter(', b: "state.carnet = state.carnet.filter(", nr: ["D1"] },
  { n: "deux fenêtres : relevés réécrits sans relire", a: 'state.releves = relire("cp_releves", state.releves); state.releves.unshift(rel);', b: "state.releves.unshift(rel);", nr: ["D1"] },
  { n: "deux fenêtres : l'autre fenêtre n'est pas prévenue", a: 'if (!["cp_carnet", "cp_releves", "cp_export"].includes(e.key)) return;', b: "return;", nr: ["D1"] },
  { n: "mer abîmée prise pour bonne", a: "s.length === window.DATA.ZS.length && merUtile(s) ? { s } :", b: "s ? { s } :", nr: ["D2"] },
  { n: "écran allumé : plus d'essai après 3 ratés", a: "if (retryT == null) refresh(false, true); return;", b: "return;", nr: ["D3"] },
  { n: "fleuve en panne : jamais redemandé écran allumé", a: "|| refMissing().length)) relancerDebits();", b: "|| refMissing().length)) {}", nr: ["D3"] },
  { n: "bouée vide : non filtrée", a: "bouees: objets(d.bouees).map(b =>", b: "bouees: d.bouees.map(b =>", nr: ["D4"] },
  { n: "mémoire pleine : suppression oubliée", a: "moins.forEach(id => { A.moins.add(id);", b: "moins.forEach(id => {", nr: ["D6"] },
  { n: "« C'est envoyé » effacé par l'autre fenêtre", a: "if (!c || c.hidden) renderReleves();", b: "renderReleves();", nr: ["D7"] },
  { n: "météo sans valeurs prise pour bonne", a: "if (!meteoUtile(f)) throw", b: "if (!lisible({ at: 0, f })) throw", nr: ["D2"] },
  { n: "écran allumé : débits en panne redemandés sans pause", a: "doux && !debitsEnRoute && Date.now() - debitRate < 600000 ?", b: "false ?", nr: ["D3"] },
  { n: "relevé marqué envoyé alors que la pêche n'est pas partie", a: "if (JSON.stringify(pecheOf(r)) === envoyee.get(r.id)) r.envoye = at;", b: "if (true) r.envoye = at;", nr: ["D7"] },
  { n: "mémoire pleine : note refaite ressuscite une sortie supprimée ailleurs", a: "(modif.has(x.id) && la.has(x.id))", b: "modif.has(x.id)", nr: ["D8"] },
  { n: "météo vide pour aujourd'hui prise pour bonne", a: "[now - 3600000, now + 3 * 3600000]", b: "[now - 3600000, Infinity]", nr: ["D2"] },
  { n: "regles.js : passage de minuit oublié", f: "/js/regles.js", a: "fin < de ? fin + 1440 : fin", b: "fin", nr: ["B8"] },
];
module.exports = async function mutations({ nav, MAIN, REP, OUT, ok, info }) {
  const P = "mutations", src = {}; for (const m of M) { m.f = m.f || "/js/app.js"; src[m.f] = src[m.f] || fs.readFileSync(path.join(RACINE, m.f), "utf8"); }
  const l = M.filter(m => !process.env.SEUL || new RegExp(process.env.SEUL, "i").test(m.n)), absents = l.filter(m => src[m.f].split(m.a).length !== 2);
  ok(P, `chaque motif existe une seule fois dans la branche (${l.length} mutations)`, !absents.length, absents.map(m => `${m.n} : ${src[m.f].split(m.a).length - 1} fois`));
  const SM = await serveur(MAIN); SM.remplace["/js/app.js"] = instrumenter; const ref = {}, reference = cle => ref[cle] = ref[cle] || (async () => { const { o, c } = await eg.lancerCas(nav, SM, REP, cle); return { o, m: await eg.mesurer(o, !!c.s) }; })();
  // Sans mutation, chaque cas et chaque scénario utilisés doivent passer (sinon « vue » ne voudrait rien dire).
  const x0 = await nr.contexte({ nav, MAIN, REP }), sains = {};
  const essayer = async (type, cle, mut) => { // → null si tout passe, sinon ce qui a été vu
    if (type === "eg") {
      const { o: oa, m: a } = await reference(cle), S = await serveur(RACINE), g = f => t => mut[f] ? mut[f](t) : t; Object.keys(mut).forEach(f => { S.remplace[f] = g(f); }); S.remplace["/js/app.js"] = t => instrumenter(g("/js/app.js")(t));
      const { o, c } = await eg.lancerCas(nav, S, REP, cle); try { const r = await eg.comparer(a, await eg.mesurer(o, !!c.s), oa, o); return r.egal ? null : ["plans", "notes", "lecture", "ecran", "paquets", "demandes", "refusees"].filter(k => r[k].length).map(k => `${k} ${r[k].length}`).join(", "); } catch (e) { return "les données n'arrivent jamais toutes"; } finally { await o.ctx.close(); await S.fermer(); }
    }
    const x = await nr.contexte({ nav, MAIN, REP, REF: x0.REF, mut }); try { const r = (await nr.lancer(cle, x)).filter(z => !z[1]); return r.length ? r[0][0].slice(0, 130) : null; } finally { await x.srv.fermer(); }
  };
  for (const [type, k] of [["eg", "eg"], ["nr", "nr"]]) for (const cle of [...new Set(l.flatMap(m => m[k] || []))]) { sains[cle] = await essayer(type, cle, {}); ok(P, `sans mutation, « ${cle} » passe`, sains[cle] == null, sains[cle]); }
  const lignes = [];
  for (const m of l.filter(m => !absents.includes(m))) {
    let vu = null, par = null; const mut = { [m.f]: t => t.replace(m.a, () => m.b) };
    for (const [type, cle] of [...(m.eg || []).map(c => ["eg", c]), ...(m.nr || []).map(c => ["nr", c])]) { vu = await essayer(type, cle, mut); if (vu) { par = cle; break; } }
    lignes.push({ n: m.n, vue: !!vu, par, detail: vu, equiv: m.equiv || null, dix7: !!m.dix7 });
    ok(P, `${m.n}${m.equiv ? " (sans effet possible)" : ""}`, m.equiv ? !vu : !!vu, vu ? `vue par « ${par} » : ${vu}` : m.equiv ? `pas vue, justifié : ${m.equiv}` : "PASSE INAPERÇUE");
  }
  info.mutations = lignes;
  fs.writeFileSync(path.join(OUT, "MUTATIONS.md"), ["| Mutation | Vue | Par |", "|---|---|---|", ...lignes.map(z => `| ${z.n} | ${z.vue ? "oui" : z.equiv ? "non (sans effet possible)" : "NON"} | ${z.par ? `${z.par} : ${z.detail}` : z.equiv || ""} |`)].join("\n").replace(/\n\n/g, "\n") + "\n");
  for (const z of Object.values(ref)) await (await z).o.ctx.close(); await SM.fermer(); await x0.srv.fermer();
};
Object.assign(module.exports, { M });
