#!/usr/bin/env python3
"""Calage de la couleur de l'eau des postes de l'ouest (21 déc. 2026). Même chaîne que le poste 17 : coefficients communs de M.TURB
FIXÉS (houle, vent, pluie), seuls la base du poste et le coefficient du fleuve k (Hérault pour 23 à 26, Orb pour 27) sont calés
sur 2020-2024 et testés sur 2025-2026. Usage : python3 eau_analyse.py DOSSIER (débits, météo, houle, turbidité)"""
import json, sys, numpy as np, pandas as pd
from scipy.stats import spearmanr
R = sys.argv[1]; P = json.load(open(__file__.rsplit("/", 1)[0]+"/postes_eau.json"))
FIX = dict(hsmax48=.3653, hs=.1732, ws24=.1049, api=.0431); RIV = {23: "herault", 24: "herault", 25: "herault", 26: "herault", 27: "orb"}
TYPE = {23: "grau", 16: "grau"}
cls = lambda v: np.digitize(np.asarray(v, float), [4, 10, 30])
adf = lambda a, b: abs(((a-b+180) % 360)-180)
deb = json.load(open(R+"/debits_ouest.json"))
def ratio(n):
    d = deb[n]; q = pd.Series({pd.Timestamp(t): v/1000 for t, v in d["QmnJ"] if v is not None}).sort_index().asfreq("D").interpolate(limit=3)
    m = pd.DataFrame([(pd.Timestamp(t).month, v/1000) for t, v in d["QmM"] if v is not None], columns=["m", "q"]).groupby("m").q.median()
    return q/q.index.month.map(m).values, m
RAT = {"herault": ratio("herault")[0], "orb": ratio("orb_thezan")[0], "orb_beziers": ratio("orb_beziers")[0]}
print("médianes déc.", {n: round(float(ratio(k)[1][12]), 1) for n, k in {"herault": "herault", "orb_thezan": "orb_thezan", "orb_beziers": "orb_beziers"}.items()})
m = json.load(open(R+"/meteo_ouest.json")); h = json.load(open(R+"/houle_ouest.json"))
def cond(z, sw, grau):
    i = m["zones"].index(z); w = pd.DataFrame(m["data"][i]["hourly"]).set_index("time").join(pd.DataFrame(h["data"][i]["hourly"]).set_index("time")); w.index = pd.to_datetime(w.index); w = w[~w.index.duplicated()]
    w["l"] = w.wave_height*(.35+.65*np.maximum(0, np.cos(np.radians(adf(w.wave_direction.fillna(sw), sw)))))*(.8 if grau else 1)
    a = np.zeros(len(w)); s = 0; k = .85**(1/24)
    for j, x in enumerate(w.precipitation.fillna(0).values): s = s*k+x; a[j] = s
    w["api"] = a; d = pd.DataFrame(index=pd.date_range("2020-01-03", w.index[-1].normalize())); at = d.index+pd.Timedelta(hours=11)
    d["hs"] = w.l.reindex(at).values; d["hsmax48"] = w.l.rolling(48, min_periods=12).max().reindex(at).values
    d["ws24"] = w.wind_speed_10m.rolling(24, min_periods=12).mean().reindex(at).values; d["api"] = w.api.reindex(at).values; return d
def mem(r, idx, tau):
    v = np.full(len(idx), np.nan)
    for l in range(15): v = np.fmax(v, RAT[r].reindex(idx-pd.Timedelta(days=1+l)).values*np.exp(-l/tau))
    return v
T = json.load(open(R+"/turbidite_ouest.json"))["dates"]; out = {}
S = pd.DataFrame([(pd.Timestamp(d), k, v) for d, o in T.items() for k, v in o.items()], columns=["date", "pt", "tur"]); S = S[(S.tur > 0) & (S.tur < 500)]
for s in P:
    for dist in s["m"]:
        pt = f"{s['id']}_{dist}"; d = cond(s["zone"], s["seaward"], TYPE.get(s["id"]) == "grau"); X = S[S.pt == pt].set_index("date").join(d, how="inner")
        r = RIV.get(s["id"]); best = None
        for tau in ([1, 2, 3, 5, 8] if r else [1]):
            Y = X.copy(); Y["lm"] = np.log10(np.maximum(mem(r, Y.index, tau), 1)) if r else 0.
            Y = Y.dropna(subset=["hs", "hsmax48", "ws24", "lm"]); l = np.log10(Y.tur); f = FIX["hsmax48"]*Y.hsmax48+FIX["hs"]*Y.hs+FIX["ws24"]*Y.ws24/10+FIX["api"]*np.log1p(Y.api)
            tr = Y.index < "2025-01-01"; te = ~tr; yr = (l-f).values
            if r:
                A = np.c_[np.ones(len(Y)), Y.lm]; c = np.linalg.lstsq(A[tr], yr[tr], rcond=None)[0]; res = yr[tr]-A[tr]@c; se = float(np.sqrt(res.var()*np.linalg.inv(A[tr].T@A[tr])[1, 1]))
                if c[1] < 0: c = np.array([yr[tr].mean(), 0.])
            else: c = np.array([yr[tr].mean(), 0.]); se = 0; res = yr[tr]-c[0]
            p = c[0]+c[1]*Y.lm.values+f.values; sse = float((res**2).sum())
            if best is None or sse < best["sse"]:
                R2 = lambda q: round(float(1-((l.values[q]-p[q])**2).sum()/((l.values[q]-l.values[q].mean())**2).sum()), 3)
                best = dict(sse=sse, tau=tau, n_cal=int(tr.sum()), n_test=int(te.sum()), base=round(float(c[0]), 4), k=round(float(c[1]), 4), k_err=round(se, 3), R2_cal=R2(tr), R2_test=R2(te),
                            rang_test=round(float(spearmanr(p[te], l.values[te]).correlation), 3), classe_test=round(float((cls(Y.tur[te]) == cls(10**p[te])).mean()), 3),
                            classe1_test=round(float((abs(cls(Y.tur[te])-cls(10**p[te])) <= 1).mean()), 3), mediane=round(float(Y.tur.median()), 1))
        if r:
            q = X.join(RAT[r].rename("rt").shift(1, freq="D")).dropna(subset=["rt"]); g = pd.cut(q.rt, [0, 1, 2, 3, 5, 99])
            best["mediane_par_debit_veille"] = {str(a): [round(float(b.tur.median()), 1), len(b)] for a, b in q.groupby(g, observed=True)}
            pic = RAT[r]; aft = {}
            for lag in range(0, 9):
                ds = [t for t in X.index if (pic.reindex([t-pd.Timedelta(days=lag+1)]).values[0] or 0) >= 4 and not (pic.reindex([t-pd.Timedelta(days=j+1) for j in range(lag)]) >= 4).any()]
                if ds: v = X.tur.loc[ds]; aft[lag] = [round(float(v.median()), 1), round(float(v.max()), 1), len(v)]
            best["apres_crue_4x_jours"] = aft
        out[pt] = best; print(pt, s["nom"], {k: v for k, v in best.items() if k != "sse"})
for t in sorted(T)[-9:]: print(t, T[t])
if len(sys.argv) > 2: json.dump(out, open(sys.argv[2], "w"), indent=1, ensure_ascii=False)
