"""Pipes, ladders, climbing walls, decks and beams, built exactly where src/course.json puts them."""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(__file__)); from kit import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); C = json.load(open(ROOT+'/src/course.json')); k = Kit(json.load(open(ROOT+'/tools/signs/signs.json'))); R = random.Random(3)
def solid_frame(s): c, n = math.cos(s['yaw']), math.sin(s['yaw']); k.frame(s['pos'], (c, 0, -n)); return s['size']  # x = local x, y = -local z
for s in C['solids']:
    X, H, Z = solid_frame(s); st = s['style']; top = H/2
    if st == 'deck':
        n = max(1, round(Z/.5))
        for i in range(n): k.box((0, -Z/2+(i+.5)*Z/n, top-.02), (X-.06, Z/n-.012, .035), 'Tread', .004)
        for x in (-X/2+.03, X/2-.03): k.box((x, 0, top-.09), (.06, Z, .14), 'SteelDark')
        for y in (-Z/2+.03, Z/2-.03): k.box((0, y, top-.09), (X, .06, .14), 'SteelDark')
        for y in (-Z/2+.3, Z/2-.3): k.tube([(X/2-.1, y, top-.15), (-X/2+.05, y, top-1.5)], .035, 'SteelDark'); k.box((-X/2+.02, y, top-1.5), (.03, .2, .3), 'SteelDark')
        k.box((X/2+.004, 0, top-.09), (.012, Z, .13), 'Hazard', 0)
    elif st == 'rail':
        low = -H/2+(H-2.2 if H > 2.2 else 0); z0 = -1.1
        for z in (.55, 1.03): k.tube([(0, -Z/2, z0+z), (0, Z/2, z0+z)], .021, 'Orange')
        m = max(2, round(Z/1.1)+1)
        for i in range(m): y = -Z/2+i*Z/(m-1); k.tube([(0, y, z0-.05), (0, y, z0+1.03)], .021, 'Orange')
        k.box((0, 0, z0+.09), (.02, Z, .16), 'Steel', .003)
    elif st == 'beam':
        a = X >= Z; L = max(X, Z); w = min(X, Z)
        def bx(c, q): k.box(c if a else (c[1], c[0], c[2]), q if a else (q[1], q[0], q[2]), 'Orange', .004)
        bx((0, 0, top-.011), (L, w, .022)); bx((0, 0, -top+.011), (L, w, .022)); bx((0, 0, 0), (L, .016, H-.04))
        for i in range(int(L/.9)+1):
            t = -L/2+.1+i*(L-.2)/max(1, int(L/.9)); bx((t, 0, 0), (.014, w*.92, H-.05))
            for q in (-w*.36, w*.36): k.lathe((t+.06, q, top) if a else (q, t+.06, top), [(.017, -.001), (.017, .007), (.0, .007)], 'Steel', 6)
    elif st == 'duct':
        k.box((0, 0, 0), (X, Z, H), 'Galv', .012); n = round(X/1.4)
        for i in range(n+1): k.box((-X/2+i*X/n, 0, 0), (.035, Z+.07, H+.07), 'Galv', .005)
        for x in (-X/2+.3, X/2-.3):
            for y in (-Z/2, Z/2): k.box((x, y, -H/2-.52), (.06, .06, 1.05), 'SteelDark', .004)
            k.box((x, 0, -H/2-.02), (.07, Z+.1, .05), 'SteelDark')
        k.box((0, Z/2+.002, -H/2+.05), (X, .012, .1), 'Hazard', 0); k.box((0, -Z/2-.002, -H/2+.05), (X, .012, .1), 'Hazard', 0)
    elif st == 'plank':
        for i in range(4): k.box((R.uniform(-.05, .05), -Z/2+(i+.5)*Z/4, 0), (X, Z/4-.012, H), 'Wood', .006)
        for x in (-X/2+.25, X/2-.4): k.box((x, 0, -H/2-.02), (.09, Z+.1, .05), 'SteelDark')
    elif st == 'podium':
        k.box((0, 0, -.02), (X-.04, Z-.04, H-.04), 'Concrete', .02); k.box((0, 0, top-.015), (X, Z, .03), 'Tread', .004)
        for y in (-Z/2, Z/2): k.box((0, y, top-.05), (X, .014, .08), 'Hazard', 0)
def clamp_ring(z, r, mat='SteelDark'): k.lathe((0, .16, z-.03), [(r+.002, 0), (r+.016, 0), (r+.016, .06), (r+.002, .06)], mat, 12)
for c in C['climbs']:
    n = c['n']; k.frame(c['base'], (n[1], 0, -n[0]), (n[0], 0, n[1])); H = c['height']; W = c['width']
    if c['type'] == 'pipe':
        k.tube([(0, .16, .0), (0, .16, H+.1), (0, .1, H+.35), (0, -.25, H+.45)], .057, 'Galv', 16); k.tube([(.17, .07, .3), (.17, .07, H+.1)], .021, 'Galv', 8)
        z = .5
        while z < H: clamp_ring(z, .057); k.box((0, .07, z), (.05, .16, .035), 'SteelDark', .003); k.box((0, .008, z), (.24, .014, .1), 'SteelDark', .003); z += 1.05
        for z in (.35, 1.0, 1.65): k.lathe((0, .16, z), [(.0585, 0), (.0605, 0), (.0605, .22), (.0585, .22)], 'Orange', 16)
        k.box((0, .16, .06), (.2, .2, .12), 'Concrete')
    elif c['type'] == 'ladder':
        w = .23
        for x in (-w, w): k.tube([(x, .2, .02), (x, .2, H+.95), (x, .05, H+1.15), (x, -.55, H+1.15), (x, -.62, H+1.05), (x, -.62, H+.05)], .021, 'Orange', 10)
        for i in range(int((H+.1)/.3)): k.tube([(-w, .2, .3+i*.3), (w, .2, .3+i*.3)], .014, 'Steel', 8)
        z = .5
        while z < H:
            for x in (-w, w): k.tube([(x, .2, z), (x, 0, z)], .014, 'SteelDark', 6); k.box((x, .006, z), (.07, .012, .1), 'SteelDark', .002)
            z += 1.6
        if H > 5:
            hoops = [2.6+i*1.1 for i in range(int((H+.6-2.6)/1.1)+1)]; arc = lambda z: [(math.cos(a)*.44, .2+math.sin(a)*.72, z) for a in [i/10*math.pi for i in range(11)]]
            for z in hoops: k.tube(arc(z), .012, 'Orange', 6)
            for i in (2, 5, 8): x, y, _ = arc(0)[i]; k.tube([(x, y, hoops[0]), (x, y, hoops[-1])], .009, 'Orange', 6)
    else:
        P = 1.2; rows = math.ceil(H/P); cols = round(W/P); pw = W/cols; ph = H/rows
        for i in range(cols):
            for j in range(rows):
                k.box((-W/2+(i+.5)*pw, .05, (j+.5)*ph), (pw-.012, .05, ph-.012), 'Panel' if (i+j) % 2 else 'PanelB', .006)
                for x in (-.4, 0, .4):
                    for z in (-.4, 0, .4): k.lathe((-W/2+(i+.5)*pw+x*pw/P, .0755, (j+.5)*ph+z*ph/P), [(.013, 0), (.006, .001)], 'Rubber', 8, 'y')
        for x in (-W/2, W/2): k.box((x, .05, H/2), (.05, .09, H+.06), 'SteelDark')
        k.box((0, .05, H+.02), (W+.05, .09, .05), 'SteelDark'); z = .35; i = 0
        while z < H-.1:
            for q in range(4):
                x = -W/2+(q+.5)*W/4+R.uniform(-.28, .28); s = R.uniform(.05, .1); big = R.random() < .22
                k.blob((x, .09+s*.35, z+R.uniform(-.14, .14)), (s*(2.0 if big else 1.25), s*.8, s*(1.1 if big else .85)), ('HoldA', 'HoldB', 'HoldC')[(i+q*2) % 3], i*7+q, 2)
                i += 1
            z += .36
        for x in (-W/2-.05, W/2+.05): k.box((x, .1, H/2), (.018, .018, H*.96), 'LampWarm', 0)
for b in C['bars']:
    A, B = Vector(b['a']), Vector(b['b']); d = B-A; L = d.length; u = d/L; k.frame(b['a'], (u.x, 0, u.z)); k.tube([(-.35, 0, 0), (L+.35, 0, 0)], .036, 'Galv', 14)
    for t in (.5, L-.5): k.lathe((t, 0, 0), [(.037, -.35), (.0385, -.35), (.0385, .35), (.037, .35)], 'Orange', 14, 'x')
    if b.get('wall'):  # brackets back to the wall of the tower
        out = Vector((-.968, 0, -.25)); s = (G.to_3x3() @ out).dot(k.M.to_3x3() @ Vector((0,1,0))); sg = -1 if s > 0 else 1; m = 5
        for i in range(m): x = i*L/(m-1); k.tube([(x, 0, .03), (x, 0, .26), (x, .95*sg, .55)], .024, 'SteelDark', 8); k.tube([(x, .1*sg, .27), (x, .95*sg, -.1)], .016, 'SteelDark', 6); k.box((x, .94*sg, .25), (.14, .02, .95), 'SteelDark', .004)
    else:
        for e, x in enumerate((-.3, L+.3)):
            h = A.y-b['floor'][e]
            for y in (-.75, .75): k.tube([(x, y, -h), (x, y, .12)], .038, 'SteelDark', 10); k.box((x, y, -h+.012), (.24, .24, .024), 'SteelDark', .003); k.tube([(x, y, -.55), (x+(1 if e else -1)*.0, y*.35, .02)], .02, 'SteelDark', 6)
            k.tube([(x, -.85, .075), (x, .85, .075)], .038, 'SteelDark', 10); k.box((x, 0, .04), (.1, .1, .1), 'SteelDark')
            for y in (-.75, .75): k.lathe((x, y, .13), [(0, 0), (.05, .0), (.05, .09), (0, .1)], 'LampWarm', 10)
for z in C['zips']:
    A, B = Vector(z['a']), Vector(z['b']); N = 40; k.frame((0,0,0), (1,0,0)); g = lambda p: G.to_3x3() @ p
    k.tube([g(A.lerp(B, i/N)-Vector((0, math.sin(i/N*math.pi)*.0, 0))) for i in range(N+1)], .013, 'Cable', 6)
    for P, h, sg in ((A, 2.75, 1), (B, 3.1, -1)):
        k.frame((P.x, P.y, P.z), (1,0,0)); o = .6*sg
        for x in (-1.0, 1.0): k.tube([(x, -o, -h), (x*.12, -o, .25)], .05, 'Orange', 12); k.box((x, -o, -h+.015), (.3, .3, .03), 'SteelDark')
        k.tube([(-.75, -o, -h*.6), (.75, -o, -h*.6)], .03, 'Orange', 8); k.lathe((0, -o, .0), [(.0, -.03), (.11, -.03), (.09, 0), (.11, .03), (0, .03)], 'Steel', 18, 'x'); k.tube([(0, 0, 0), (0, -o, .11)], .013, 'Cable', 6); k.tube([(0, -o, .2), (0, -o-2.2*sg, -h)], .013, 'Cable', 6)
k.export(ROOT+'/work/course_raw.glb')
