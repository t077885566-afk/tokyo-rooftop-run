"""Makes the asphalt set from scratch: stones set in bitumen, then wear over a larger area."""
import numpy as np, sys
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as G, zoom
from PIL import Image
O = 'public/assets/tex/'; N = 1024; r = np.random.default_rng(41)
def tiled(n, seed, power=1.0):
    """Tileable fractal noise."""
    q = np.random.default_rng(seed); f = np.fft.fftfreq(n)[:, None]**2+np.fft.fftfreq(n)[None]**2; f[0, 0] = 1; s = np.fft.ifft2(np.fft.fft2(q.standard_normal((n, n)))/f**(power/2+.5)).real; s -= s.mean(); return s/s.std()
# 2 m tile: stones of 5-13 mm
def stones(count, seed):
    q = np.random.default_rng(seed); p = q.random((count, 2))*N; t = np.concatenate([p+[a*N, b*N] for a in (-1, 0, 1) for b in (-1, 0, 1)]); idm = np.tile(np.arange(count), 9); keep = ((t > -40) & (t < N+40)).all(1); t, idm = t[keep], idm[keep]
    y, x = np.mgrid[0:N, 0:N]+.5; w = tiled(N, seed+1, .6)*.7; d, i = cKDTree(t).query(np.stack([x+w, y+np.roll(w, 311, 0)], -1).reshape(-1, 2), k=2); d = d.reshape(N, N, 2); return d[..., 1]-d[..., 0], idm[i[:, 0]].reshape(N, N), d[..., 0]
e1, i1, c1 = stones(21000, 3); tone = r.random(21000); lift = r.random(21000); big = np.clip((e1-.55)/2.2, 0, 1)
h = big**.6*(.45+.55*lift[i1])*(1-.012*c1**2/2); sunk = lift[i1] < .22; h[sunk] *= .25; bit = tiled(N, 9, .3); h = G(h, .55)+.05*bit
al = np.where((big > .25) & ~sunk, .085+.17*tone[i1]**2.0, .036)+.008*tiled(N, 17, .1); al = G(al, .45)*(1+.10*tiled(N, 23, 1.2)); al = np.clip(al, .018, .5); warm = 1+.05*(tone[i1]-.5)*(big > .3)
srgb = lambda v: (np.clip(np.where(v < .0031308, v*12.92, 1.055*np.clip(v, 1e-6, None)**(1/2.4)-.055), 0, 1)*255).astype('u1')
Image.fromarray(np.stack([srgb(al*warm), srgb(al), srgb(al*(2-warm)*1.02)], -1)).save(O+'asphalt_col.webp', quality=88)
gx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*1.5; gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*1.5; n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); hn = np.clip((h-h.min())/(np.percentile(h, 99.7)-h.min()), 0, 1)
Image.fromarray(((n*.5+.5)*255).astype('u1')).save(O+'asphalt_nor.webp', quality=90)
# 8 m tile: r cracks, g stains, b where water stands, for the shader to threshold
def ridge(seed, p): return np.abs(tiled(N, seed, p))
path = ridge(51, 1.55); lines = np.exp(-(path/.020)**2)*(tiled(N, 52, 1.4) > .35); fine = np.exp(-(ridge(53, 1.3)/.022)**2)*(tiled(N, 54, 1.5) > .75); crack = np.clip(G(lines+fine*.8, .5)*1.15, 0, 1)
st = np.clip(.5+.16*tiled(N, 61, 1.1)+.10*tiled(N, 62, .6), 0, 1); y, x = np.mgrid[0:N, 0:N]
for _ in range(16):
    cx, cy, R = r.random()*N, r.random()*N, 3+r.random()*13; dx = (x-cx+N/2) % N-N/2; dy = (y-cy+N/2) % N-N/2; st -= .35*np.exp(-((dx**2+dy**2)/R**2)**1.5)*(.6+.4*r.random())
low = np.clip(.5+.17*tiled(N, 71, 1.7)+.05*tiled(N, 72, .9), 0, 1)
Image.fromarray((np.stack([crack, np.clip(st, 0, 1), low], -1)*255).astype('u1')).save(O+'asphalt_wear.webp', quality=92)
Image.fromarray((np.stack([np.full_like(hn, 1), np.clip(.98-.16*big*(tone[i1] > .5), 0, 1), hn], -1)*255).astype('u1')).save(O+'asphalt_orm.webp', quality=88)
print('mean albedo', al.mean().round(3))
