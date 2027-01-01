// Mesures de lecture faites DANS la page (injectées telles quelles) : mots, tailles, contrastes, boutons, débordements.
// « Visible » = affiché (pas dans un volet fermé), hors carte et images. Un texte de moins de 2 lettres (signes, flèches) n'est pas un mot.
module.exports = function (racineSel) {
  const nu = s => s.replace(/[^a-zA-ZÀ-ÿœŒ0-9]+/g, " ").trim();
  const racine = document.querySelector(racineSel || "body"), H = innerHeight, W = innerWidth;
  const montre = e => { if (e.closest("[hidden], .sr, .leaflet-container, script, style, option, .toast")) return false; const s = getComputedStyle(e); if (s.visibility === "hidden" || +s.opacity === 0) return false; const d = e.closest("details:not([open])"); return !(d && !e.closest("summary")); };
  const rgb = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return [0, 0, 0, 0]; const v = m[1].split(/[ ,/]+/).map(Number); return [v[0], v[1], v[2], v[3] == null ? 1 : v[3]]; };
  const sur = (a, b) => [0, 1, 2].map(k => a[k] * a[3] + b[k] * (1 - a[3])).concat(1);
  const fond = e => { const pile = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x), c = rgb(s.backgroundColor); if (c[3] > 0) { pile.push(c); if (c[3] === 1) break; } } let b = [255, 255, 255, 1]; while (pile.length) b = sur(pile.pop(), b); return b; };
  const lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const nav = document.querySelector("nav.bottom"), bas = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect().top : H;
  const tailles = {}, petits = [], faibles = []; let mots = 0, ecran = 0, min = 99;
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = nu(n.textContent), e = n.parentElement; if (!t || !e || !montre(e)) continue;
    const r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect(); if (!q.width || !q.height) continue;
    const l = t.split(" ").filter(m => m.length > 1 || /\d/.test(m)); mots += l.length;
    { // mots dont le rectangle est à l'écran, au-dessus de la barre du bas
      const re = /[a-zA-ZÀ-ÿœŒ0-9]+/g; let m; while ((m = re.exec(n.textContent))) { if (m[0].length < 2 && !/\d/.test(m[0])) continue; r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const c = r.getBoundingClientRect(); if (c.top >= 0 && c.bottom <= bas + 1 && c.left < W) ecran++; } }
    const s = getComputedStyle(e), px = parseFloat(s.fontSize), k = Math.round(px * 10) / 10; tailles[k] = (tailles[k] || 0) + l.length; if (l.length) min = Math.min(min, px);
    if (px < 14 && l.length) petits.push(`${k}px « ${n.textContent.trim().slice(0, 40)} »`);
    const c = rgb(s.color), f = fond(e), x = ratio(sur(c, f), f), grand = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    if (x < (grand ? 3 : 4.5) && !e.closest("[disabled]")) faibles.push(`${x.toFixed(2)} « ${n.textContent.trim().slice(0, 40)} » ${e.className || e.tagName}`);
  }
  const cibles = [...racine.querySelectorAll("button, a[href], input, select, textarea, summary, [role=button]")].filter(e => montre(e) && e.getBoundingClientRect().height).map(e => { const q = e.getBoundingClientRect(); return { n: (e.textContent || e.id || e.tagName).trim().replace(/\s+/g, " ").slice(0, 30) || e.id, h: Math.round(q.height * 10) / 10, w: Math.round(q.width * 10) / 10, lien: e.tagName === "A" && !e.classList.contains("btn") }; });
  const coupe = [...racine.querySelectorAll("*")].filter(e => montre(e) && !e.closest("svg") && e.getBoundingClientRect().width && !e.closest("select")).filter(e => { const q = e.getBoundingClientRect(), defile = e.parentElement && e.parentElement.closest("[data-defile]"); return q.right > W + 1.5 && !defile; }).map(e => `${e.tagName}.${e.className} +${Math.round(e.getBoundingClientRect().right - W)} px`);
  return { hauteur: document.documentElement.scrollHeight, ecrans: +(document.documentElement.scrollHeight / H).toFixed(1), mots, motsEcran: ecran, min, tailles,
    petits: petits.length, petitsEx: petits.slice(0, 6), faibles: [...new Set(faibles)], cibles: cibles.length, moins48: cibles.filter(c => !c.lien && (c.h < 47.5 || c.w < 47.5)).map(c => `${c.n} ${c.w}×${c.h}`), moins44: cibles.filter(c => !c.lien && (c.h < 43.5 || c.w < 43.5)).length, liensPetits: cibles.filter(c => c.lien && c.h < 24).map(c => c.n), coupe: coupe.slice(0, 8), defileCote: document.documentElement.scrollWidth - W };
};
