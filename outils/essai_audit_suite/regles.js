// Essai unitaire de js/regles.js (interdictions par période), hors navigateur. Heure de Paris.
process.env.TZ = "Europe/Paris";
const { RACINE, fs, path } = require("./outil.js");
module.exports = async function ({ ok }) {
  const P = "règles", f = path.join(RACINE, "js/regles.js");
  if (!fs.existsSync(f)) return ok(P, "js/regles.js présent", false);
  const R = require(f), d = (a, m, j, h = 12, mi = 0) => new Date(a, m - 1, j, h, mi);
  const base = { quoi: "exemple fabriqué", source: "https://exemple.test/arrete", verifie: "2026-12-24" }, r = x => ({ ...base, ...x }), s = (...l) => ({ id: 99, name: "essai", interdit: l });
  const t = (nom, regle, cas) => { const rates = cas.filter(([q, v]) => !!R.interditA(s(regle), q) !== v).map(([q, v]) => `${q.toLocaleString("fr-FR")} attendu ${v ? "interdit" : "permis"}`); ok(P, nom, !rates.length && !R.erreur(regle), rates.length ? rates : `${cas.length} instants`); };
  t("période simple 15 juin → 15 septembre, bornes comprises", r({ du: "06-15", au: "09-15" }), [[d(2027, 6, 14, 23), false], [d(2027, 6, 15, 0), true], [d(2027, 7, 14), true], [d(2027, 9, 15, 23), true], [d(2027, 9, 16, 0), false], [d(2026, 12, 24), false], [d(2030, 8, 1), true]]);
  t("période à cheval sur le Nouvel An 15 nov. → 15 févr.", r({ du: "11-15", au: "02-15" }), [[d(2026, 11, 14), false], [d(2026, 11, 15, 0), true], [d(2026, 12, 31, 23), true], [d(2027, 1, 1, 0), true], [d(2027, 2, 15, 23), true], [d(2027, 2, 16, 0), false]]);
  t("heures 9 h → 19 h : une heure touchée est interdite, 19 h permise", r({ du: "06-15", au: "09-15", de: "09:00", a: "19:00" }), [[d(2027, 7, 1, 7), false], [d(2027, 7, 1, 8), false], [d(2027, 7, 1, 9), true], [d(2027, 7, 1, 18), true], [d(2027, 7, 1, 19), false], [d(2027, 5, 1, 12), false]]);
  t("heures 9 h 30 → 18 h 30 : 9 h et 18 h touchées", r({ du: "06-15", au: "09-15", de: "09:30", a: "18:30" }), [[d(2027, 7, 1, 8), false], [d(2027, 7, 1, 9), true], [d(2027, 7, 1, 18), true], [d(2027, 7, 1, 19), false]]);
  t("passage de minuit 22 h → 6 h, premier et dernier jour", r({ du: "07-01", au: "07-31", de: "22:00", a: "06:00" }), [[d(2027, 7, 1, 3), false], [d(2027, 7, 1, 21), false], [d(2027, 7, 1, 22), true], [d(2027, 7, 2, 5), true], [d(2027, 7, 2, 6), false], [d(2027, 7, 31, 23), true], [d(2027, 8, 1, 5), true], [d(2027, 8, 1, 22), false]]);
  t("minuit ET Nouvel An", r({ du: "12-31", au: "01-01", de: "22:00", a: "02:00" }), [[d(2026, 12, 31, 1), false], [d(2026, 12, 31, 23), true], [d(2027, 1, 1, 1), true], [d(2027, 1, 2, 1), true], [d(2027, 1, 2, 2), false]]);
  t("date complète : une seule année", r({ du: "2027-05-01", au: "2027-05-03" }), [[d(2027, 5, 1, 0), true], [d(2027, 5, 3, 23), true], [d(2027, 5, 4, 0), false], [d(2028, 5, 2), false]]);
  t("29 février", r({ du: "02-29", au: "03-01" }), [[d(2028, 2, 28), false], [d(2028, 2, 29), true], [d(2027, 3, 1), true], [d(2027, 2, 28), false]]);
  t("changement d'heure du 28 mars 2027 (2 h → 3 h)", r({ du: "03-28", au: "03-28", de: "09:00", a: "19:00" }), [[d(2027, 3, 28, 8), false], [d(2027, 3, 28, 9), true], [d(2027, 3, 28, 18), true], [d(2027, 3, 28, 19), false]]);
  t("changement d'heure du 31 oct. 2027 (3 h → 2 h)", r({ du: "10-31", au: "10-31", de: "09:00", a: "19:00" }), [[d(2027, 10, 31, 8), false], [d(2027, 10, 31, 9), true], [d(2027, 10, 31, 18), true], [d(2027, 10, 31, 19), false]]);
  t("jusqu'à 24:00", r({ du: "07-01", au: "07-01", de: "20:00", a: "24:00" }), [[d(2027, 7, 1, 19), false], [d(2027, 7, 1, 23), true], [d(2027, 7, 2, 0), false]]);
  const mauvaises = { "sans source": { source: "" }, "source absente": { source: undefined }, "sans date de vérification": { verifie: undefined }, "date impossible": { du: "02-30" }, "jour/mois inversés": { du: "15-06" }, "formats mélangés": { du: "2027-06-15" }, "heure seule": { de: "09:00" }, "heure impossible": { de: "25:00", a: "26:00" }, "sans texte": { quoi: " " } };
  const passe = Object.entries(mauvaises).filter(([, x]) => { const g = r({ du: "01-01", au: "12-31", ...x }); return !R.erreur(g) || R.interditA(s(g), d(2027, 7, 1)); }).map(([k]) => k);
  ok(P, `règles incomplètes ou mal écrites : jamais appliquées (${Object.keys(mauvaises).length} cas)`, !passe.length, passe.length ? passe : null);
  ok(P, "formes imprévues sans plantage (null, texte, nombre)", [null, "x", 3, {}, [null], [3], ["x"]].every(x => { try { return !R.interditA({ interdit: x }, new Date()); } catch (e) { return false; } }), null);
  const spots = (() => { const w = global.window; return w.SPOTS; })();
  ok(P, "js/spots.js : aucune règle remplie (rien n'a été lu à sa source)", spots.every(x => !("interdit" in x)), spots.filter(x => "interdit" in x).map(x => x.id));
};
