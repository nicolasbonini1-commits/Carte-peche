# fonds/mer.png : 1 = mer ouverte à plus de ≈ 130 m du bord (0 = terre, étang, port). Sert à ne pas dessiner de flèche de mer sur la terre.
import numpy as np; from PIL import Image; from roaring_landmask import RoaringLandmask; from scipy import ndimage as nd
W, S, E, N, P = 3.15, 43.12, 5.01, 43.6, .0012
m = RoaringLandmask.new(); xs = np.arange(W + P/2, E, P); ys = np.arange(N - P/2, S, -P); X, Y = np.meshgrid(xs, ys)
sea = ~m.contains_many(X.ravel(), Y.ravel()).reshape(X.shape); sea = nd.binary_erosion(sea, iterations=1, border_value=1)
lab, n = nd.label(sea); sea = lab == lab[-1, len(xs)//2]; Image.fromarray((sea*255).astype(np.uint8)).convert("1").save("fonds/mer.png", optimize=True); print(sea.shape, sea.mean())
