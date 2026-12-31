"""Street surface parts from src/road.json: kerbs, L-gutters, covers, drains, markings, patches, tactile paving."""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(__file__)); from kit import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); D = json.load(open(ROOT+'/src/road.json')); k = Kit(); R = random.Random(9); V = Vector
g = lambda p, up=0: V((p[0], -p[2], p[1]+up))
def sweep(pts, prof, mat, side=1):
    """Profile of (offset to the carriageway, height), swept along a line; u runs along it in metres."""
    b, L = k.bm(mat); P = [g(p) for p in pts]; rows = []; d = 0
    for i, p in enumerate(P):
        t = P[min(i+1, len(P)-1)]-P[max(i-1, 0)]; t.z = 0; t.normalize(); n = V((-t.y, t.x, 0))*side; d += (p-P[i-1]).length if i else 0; rows.append(([b.verts.new(p+n*o+V((0, 0, h))) for o, h in prof], d))
    w = [0]
    for a, c in zip(prof, prof[1:]): w.append(w[-1]+math.hypot(c[0]-a[0], c[1]-a[1]))
    for (r0, d0), (r1, d1) in zip(rows, rows[1:]):
        for j in range(len(prof)-1):
            q = [(r0[j], d0, w[j]), (r1[j], d1, w[j]), (r1[j+1], d1, w[j+1]), (r0[j+1], d0, w[j+1])]
            if side > 0: q.reverse()
            f = b.faces.new([v[0] for v in q])
            for lo, v in zip(f.loops, q): lo[L].uv = (v[1], v[2])
def strip(pts, w, mat, up=.007):
    b, L = k.bm(mat); P = [g(p, up) for p in pts]; prev = None; d = 0
    for i, p in enumerate(P):
        t = P[min(i+1, len(P)-1)]-P[max(i-1, 0)]; t.z = 0; t.normalize(); n = V((-t.y, t.x, 0))*w/2; d += (p-P[i-1]).length if i else 0; c = (b.verts.new(p-n), b.verts.new(p+n), d)
        if prev:
            f = b.faces.new((prev[0], c[0], c[1], prev[1]))
            for lo, uv in zip(f.loops, ((0, prev[2]), (0, c[2]), (w, c[2]), (w, prev[2]))): lo[L].uv = uv
        prev = c
for pts in D['kerbs']:
    n = len(pts); sweep(pts, [(-.10, .0), (-.095, .085), (-.08, .1), (.045, .1), (.066, .082), (.08, -.02)], 'Kerb', 1); sweep(pts, [(.08, .012), (.46, .004), (.47, -.02)], 'Gutter', 1)
    for p, q in ((pts[0], pts[1]), (pts[-1], pts[-2])): t = (g(p)-g(q)).normalized(); k.M = Matrix.Identity(4); a = math.atan2(t.y, t.x); k.box(g(p, .045)-t*.05, (.12, .17, .1), 'Kerb', .02, Matrix.Rotation(a, 3, 'Z'))
k.M = Matrix.Identity(4)
for q in D['gutters']: sweep(q['pts'], [(-.17, -.02), (-.16, .035), (-.145, .045), (-.05, .045), (-.03, .034), (.02, .012), (.27, .006), (.28, -.02)], 'Gutter', q['side'])
for l in D['lines']: strip(l['pts'], l['w'], 'RoadPaint', .012)
for z in D['zebra']: strip(z['pts'], z['w'], 'RoadPaint', .012)
for p in D['patches']:
    b, L = k.bm('Patch' if p['tone'] < 1 else 'PatchOld'); Q = [g(v, .006) for v in p['pts']]; vs = [b.verts.new(v) for v in Q]; n = len(Q)//2
    for i in range(n-1):
        f = b.faces.new((vs[i*2], vs[i*2+2], vs[i*2+3], vs[i*2+1])); f.normal_update()
        if f.normal.z < 0: f.normal_flip()
        for lo in f.loops: lo[L].uv = (lo.vert.co.x, lo.vert.co.y)
    un = lambda v: [v.x, v.z, -v.y]
    for e in ([Q[i*2] for i in range(n)], [Q[i*2+1] for i in range(n)], [Q[0], Q[1]], [Q[-2], Q[-1]]): strip([un(v) for v in e], .028, 'Seal', .003)
for m in D['marks']:
    c = g(m['at'], .012); a = m['yaw']; f = V((math.sin(a), -math.cos(a), 0)); s = V((math.cos(a), math.sin(a), 0)); u0, u1 = (0, 480/1024) if m['name'] == 'tomare' else (510/1024, 1010/1024)
    # Read by whoever travels along f: letter tops point away from the reader, their right is f x up.
    right = V((f.y, -f.x, 0)); b, L = k.bm('RoadMark'); N = 6; pv = None
    for i in range(N+1):
        t = i/N; q = c+f*(t-.5)*m['l']; v = [(b.verts.new(q-right*m['w']/2), (u0, t)), (b.verts.new(q+right*m['w']/2), (u1, t))]
        if pv:
            F = [pv[0], pv[1], v[1], v[0]]; fc = b.faces.new([x[0] for x in F])
            for lo, x in zip(fc.loops, F): lo[L].uv = x[1]
        pv = v
def cover(at, d, kind):
    k.M = Matrix.Translation(g(at, .004)); r = d/2; S = 40 if d > .4 else 22
    k.lathe((0, 0, 0), [(r+.075, -.01), (r+.07, .008), (r+.006, .008), (r+.004, -.004)], 'Concrete' if kind != 'valve' else 'Iron', S); k.lathe((0, 0, 0), [(r+.03, .0085), (r+.028, .011), (r+.005, .011), (r+.004, .0)], 'Iron', S); k.lathe((0, 0, 0), [(r, .001), (r-.003, .008), (0, .008)], 'IronB' if kind == 'hydrant' else 'Iron', S)
    if kind in ('valve',): k.box((0, 0, .010), (d*.5, .02, .006), 'Iron', 0); return
    for ring, (q, m) in enumerate(((.86, 24), (.66, 18), (.46, 12), (.25, 6)) if kind in ('sewer', 'cable') else ((.82, 18), (.55, 11), (.28, 5))):
        for i in range(m): a = (i+(ring % 2)*.5)/m*math.tau; k.box((math.cos(a)*r*q, math.sin(a)*r*q, .0105), (r*.115, r*.17 if ring % 2 else r*.13, .006), 'IronB' if kind == 'hydrant' else 'Iron', 0, Matrix.Rotation(a, 3, 'Z'))
    for a in (0, math.pi): k.box((math.cos(a)*r*.93, math.sin(a)*r*.93, .009), (.02, .05, .004), 'Black', 0)
for c in D['covers']: cover(c['at'], c['d'], c['type'])
for d in D['drains']:
    a = d['yaw']; k.M = Matrix.Translation(g(d['at'], .018)) @ Matrix.Rotation(a, 4, 'Z'); w, l = d['w'], d['l']; k.box((0, 0, -.035), (w-.03, l-.03, .02), 'Black', 0)
    for s in (-1, 1): k.box((s*(w/2-.012), 0, -.008), (.024, l, .03), 'Iron', .002); k.box((0, s*(l/2-.012), -.008), (w, .024, .03), 'Iron', .002)
    for i in range(int(l/.033)): k.box((0, -l/2+.03+i*.033, -.006), (w-.04, .007, .024), 'Iron', 0)
for t in D['tactile']:
    k.M = Matrix.Translation(g(t['at'], .0)); nx, ny = round(t['w']/.3), round(t['l']/.3)
    for i in range(nx):
        for j in range(ny):
            cx, cy = (i-(nx-1)/2)*.3, (j-(ny-1)/2)*.3; k.box((cx, cy, .004), (.296, .296, .022), 'Tactile', .002)
            for u in range(5):
                for v in range(5): k.lathe((cx-.12+u*.06, cy-.12+v*.06, .015), [(.0145, 0), (.010, .005), (0, .005)], 'Tactile', 5)
# Concrete bases of the houses, and the paved strip along their walls that drains the eaves.
for e in json.load(open(ROOT+'/src/foundations.json')):
    A, B, n = V((e['a'][0], -e['a'][1], 0)), V((e['b'][0], -e['b'][1], 0)), V((e['n'][0], -e['n'][1], 0)); n.normalize(); m = len(e['y'])-1; F = e['floor']; L = (B-A).length; ext = (B-A).normalized()*.04; flip = (B-A).cross(V((0, 0, 1))).dot(n) < 0
    def face(mat, q):
        b, uvl = k.bm(mat); q = list(reversed(q)) if flip else q; f = b.faces.new([b.verts.new(p) for p, _ in q])
        for lo, (_, uv) in zip(f.loops, q): lo[uvl].uv = uv
    for i in range(m):
        s0, s1 = i/m, (i+1)/m; p0 = A.lerp(B, s0)-(ext if i == 0 else V((0, 0, 0))); p1 = A.lerp(B, s1)+(ext if i == m-1 else V((0, 0, 0))); g0, g1 = e['y'][i], e['y'][i+1]; z = lambda p, h, o: p+n*o+V((0, 0, h)); u0, u1 = s0*L, s1*L
        face('Base', [(z(p0, g0-.12, .04), (u0, -.12)), (z(p1, g1-.12, .04), (u1, -.12)), (z(p1, F-.015, .04), (u1, F-g1)), (z(p0, F-.015, .04), (u0, F-g0))]); face('Base', [(z(p0, F-.015, .04), (u0, F-g0)), (z(p1, F-.015, .04), (u1, F-g1)), (z(p1, F, -.01), (u1, F-g1+.05)), (z(p0, F, -.01), (u0, F-g0+.05))])
        if e.get('strip'):
            face('Apron', [(z(p0, g0+.055, .04), (u0, 0)), (z(p0, g0+.045, .38), (u0, .34)), (z(p1, g1+.045, .38), (u1, .34)), (z(p1, g1+.055, .04), (u1, 0))][::-1]); face('Apron', [(z(p0, g0-.08, .385), (u0, .4)), (z(p1, g1-.08, .385), (u1, .4)), (z(p1, g1+.045, .38), (u1, .34)), (z(p0, g0+.045, .38), (u0, .34))])
k.export(ROOT+'/work/road_raw.glb')
