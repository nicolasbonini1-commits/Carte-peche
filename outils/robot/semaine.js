// Robot vidéos pêche — récapitulatif de la semaine dans etat.json (étape 2, essai du 6 déc. 2026, pas encore sur main).
// Pourquoi : analyse.js réécrit « erreurs » (nombre du dernier passage) à chaque passage du soir ; les erreurs du samedi
// étaient donc effacées avant le récapitulatif du dimanche (audit du 3 déc.). On garde « erreurs » tel quel (lu par
// Home Assistant) et on AJOUTE deux clés qui s'accumulent :
//   - « semaine » : fiches et erreurs depuis le dernier passage de la semaine (samedi 18 h 20), remise à zéro à ce passage ;
//   - « semaine_precedente » : la semaine d'avant, gardée telle quelle au moment de la remise à zéro (sinon les erreurs
//     d'un soir de semaine disparaîtraient le samedi, juste avant le récapitulatif du dimanche).
// Les clés lues par Home Assistant (le, a_valider, a_prevalider, nouvelles_fiches, erreurs) ne changent ni de nom ni de type.
// Fonction pure (aucun appel réseau) : rejouée hors ligne par essai_2_3/rejouer_semaine.js.
const MAX_LIGNES = 30; // au plus 30 fiches et 30 erreurs gardées (les plus récentes) ; nb_erreurs reste exact, lignes_coupees compte les fiches retirées
const coupe = (s, n) => (s || "").length > n ? s.slice(0, n - 1) + "…" : (s || "");

// precedent : etat.json du passage d'avant (ou null) ; sortie : analyses.json de ce passage ;
// nouvelleSemaine : vrai pour le passage de la semaine (a_analyser.json : mode « passage de la semaine ») ; le : date ISO du passage.
function cumuler(precedent, sortie, { nouvelleSemaine, le }) {
  const vide = () => ({ depuis: le, passages: 0, nb_fiches: 0, nb_ecartees: 0, nb_erreurs: 0, fiches: [], erreurs: [] });
  const avant = precedent && precedent.semaine && typeof precedent.semaine === "object" ? precedent.semaine : null;
  const res = {};
  let s;
  if (nouvelleSemaine || !avant) {
    s = vide();
    if (nouvelleSemaine && avant) res.semaine_precedente = { ...avant, jusqu_au: le };
    else if (precedent && precedent.semaine_precedente) res.semaine_precedente = precedent.semaine_precedente;
  } else {
    s = JSON.parse(JSON.stringify(avant));
    if (precedent.semaine_precedente) res.semaine_precedente = precedent.semaine_precedente;
  }
  s.passages += 1;
  const lienVideo = id => `https://www.youtube.com/watch?v=${id}`;
  const ajouter = f => { s.fiches = s.fiches.filter(x => x.video !== f.video); s.fiches.push(f); }; // une ligne par vidéo : la plus récente gagne
  for (const a of sortie.analysees || []) ajouter({ le, video: a.id, titre: coupe(a.titre || "", 120), lien_video: lienVideo(a.id),
    notion: a.page || null, confiance: a.confiance || null, lieu: coupe(a.lieu || "", 160) || null, ecartee: false, pourquoi: null });
  for (const e of sortie.ecartees || []) ajouter({ le, video: e.id, titre: coupe(e.titre || "", 120), lien_video: lienVideo(e.id),
    notion: e.page || null, confiance: null, lieu: null, ecartee: true, pourquoi: coupe(e.raison || "", 200) }); // page = fiche déjà faite, s'il y en a une
  for (const t of sortie.erreurs || []) s.erreurs.push({ le, texte: coupe(t, 250) });
  s.nb_erreurs += (sortie.erreurs || []).length; // compteur exact, même si la liste est coupée
  if (s.fiches.length > MAX_LIGNES) { s.lignes_coupees = (s.lignes_coupees || 0) + s.fiches.length - MAX_LIGNES; s.fiches = s.fiches.slice(-MAX_LIGNES); }
  if (s.erreurs.length > MAX_LIGNES) s.erreurs = s.erreurs.slice(-MAX_LIGNES);
  s.nb_fiches = s.fiches.filter(f => !f.ecartee).length;   // fiches Notion écrites ou complétées cette semaine
  s.nb_ecartees = s.fiches.filter(f => f.ecartee).length;  // vidéos retenues par le tri mais sans fiche (et pourquoi)
  res.semaine = s;
  return res;
}

module.exports = { cumuler };
