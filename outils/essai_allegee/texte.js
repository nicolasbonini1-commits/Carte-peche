// Fonctions lues DANS la page : tout le texte d'une zone (volets compris), et le nombre de touchers pour y arriver depuis l'accueil.
const LIRE = z => { const e = document.querySelector(z), sep = e.cloneNode(true); sep.querySelectorAll("option").forEach(o => o.remove()); sep.querySelectorAll("p,div,li,td,th,h1,h2,h3,button,summary,label,span,dt,dd,small,b,br,figcaption,a").forEach(x => x.append(" ")); return sep.textContent.replace(/[\u00a0\u202f\s]+/g, " ").replace(/ ([.,)])/g, "$1"); };
// Plus petit élément qui contient le motif, puis volets fermés au-dessus de lui
const TOUCHERS = ([z, src]) => {
  const re = new RegExp(src), net = e => { const c = e.cloneNode(true); c.querySelectorAll("option").forEach(o => o.remove()); c.querySelectorAll("p,div,li,td,th,h1,h2,h3,button,summary,label,span,dt,dd,small,b,br,figcaption,a").forEach(x => x.append(" ")); return c.textContent.replace(/[\u00a0\u202f\s]+/g, " ").replace(/ ([.,)])/g, "$1"); };
  let e = document.querySelector(z); if (!e || !re.test(net(e))) return null; for (let b = true; b;) { b = false; for (const c of e.children) if (re.test(net(c))) { e = c; b = true; break; } }
  let n = e.closest("#sheet, #carnet, #infos") ? 1 : 0, ferme = [...[e].flatMap(x => { const l = []; for (let y = x; y; y = y.parentElement) l.push(y); return l; })];
  ferme.forEach(y => { if (y.tagName === "DETAILS" && !y.open && !(e.closest("summary") && e.closest("summary").parentElement === y)) n++; if (y.id === "autres" && y.hidden) n++; });
  const d = e.closest("[data-e]"); if (document.documentElement.dataset.style === "b" && d && !d.dataset.e.includes("accueil")) n++;
  return n;
};
// Bouts de texte tels qu'ils sont écrits dans la page (un par morceau de texte), 2 mots ou plus
const BOUTS = z => { const l = new Set(), w = document.createTreeWalker(document.querySelector(z), NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (!n.parentElement.closest("option, script, style, .leaflet-container")) l.add(n.textContent); return [...l]; };
module.exports = { BOUTS, LIRE, TOUCHERS };
