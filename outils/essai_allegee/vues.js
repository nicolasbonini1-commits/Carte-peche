// 1er passage : ouvre la v43 avec le vrai réseau, comme un visiteur, garde les morceaux de carte et les polices que Chrome a demandés
// (rien n'est téléchargé d'avance : seulement ce qui s'affiche), et prend les captures « aujourd'hui ».
//   SITE=<copie de main> OUT=<dossier> node vues.js
const { serveur, instrumenter, sansSous, TEL, chromium, dormir, fs, path } = require("./outil.js");
(async () => {
  const OUT = process.env.OUT, V = path.join(OUT, "reponses", "vues"); fs.mkdirSync(V, { recursive: true });
  const index = {}, srv = await serveur(process.env.SITE); srv.remplace["/js/app.js"] = instrumenter; let n = 0;
  const nav = await chromium.launch();
  const voir = async (taille, theme, zooms, nom) => {
    const ctx = await nav.newContext({ ...TEL, viewport: taille, deviceScaleFactor: 1, serviceWorkers: "block" }), page = await ctx.newPage();
    await page.addInitScript(t => { localStorage.setItem("cp_theme", JSON.stringify(t)); localStorage.setItem("cp_plan", JSON.stringify({ day: 1, depart: "06:30", hours: 5, species: "loup", origin: "home" })); }, theme);
    page.on("response", async r => {
      const u = r.url(); if (!/tile\.openstreetmap\.fr|shom\.fr|emodnet-bathymetry|fonts\.(googleapis|gstatic)/.test(u) || !r.ok()) return; const k = sansSous(u); if (index[k]) return;
      index[k] = { f: "", type: r.headers()["content-type"] || "image/png" };
      try { const b = await r.body(), e = /css/.test(index[k].type) ? "css" : /woff/.test(u) ? "woff2" : "png"; index[k].f = `v${++n}.${e}`; fs.writeFileSync(path.join(V, index[k].f), b); } catch (x) { delete index[k]; }
    });
    page.on("pageerror", e => console.log("erreur JS", e.message));
    await page.goto(srv.url); await page.waitForSelector("#list .spot", { timeout: 240000 }); await dormir(9000);
    if (nom) { await page.screenshot({ path: path.join(OUT, nom + ".png") }); await page.screenshot({ path: path.join(OUT, nom + "_page.png"), fullPage: true }); }
    for (const [la, lo, z] of zooms) { await page.evaluate(([la, lo, z]) => { document.querySelector("#map").scrollIntoView(); window.__T.map.setView([la, lo], z, { animate: false }); }, [la, lo, z]); await dormir(4000); }
    await ctx.close();
  };
  await voir({ width: 412, height: 915 }, "jour", [], "v43_jour"); await voir({ width: 412, height: 915 }, "nuit", [], "v43_nuit");
  await voir({ width: 640, height: 1500 }, "jour", [[43.45, 4.05, 9], [43.3, 3.9, 9], [43.45, 4.05, 10], [43.5, 4.15, 11], [43.38, 3.6, 11], [43.45, 4.5, 11]]);
  fs.writeFileSync(path.join(V, "index.json"), JSON.stringify(index, null, 1));
  fs.writeFileSync(path.join(V, "LISEZMOI.md"), "Morceaux de carte © les contributeurs d'OpenStreetMap, rendu OpenStreetMap France ; profondeurs © EMODnet Bathymetry ; polices IBM Plex Sans et Space Grotesk (licence OFL).\nGardés tels que Chrome les a affichés au moment de l'essai, seulement pour rejouer les captures.\n");
  console.log(Object.keys(index).length, "fichiers gardés"); await nav.close(); await srv.fermer();
})().catch(e => { console.error(e); process.exit(1); });
