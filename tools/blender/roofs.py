"""What stands on Tokyo roofs: water tanks, outdoor units, laundry, aerials, solar panels."""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(__file__)); from kit import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); k = Kit(json.load(open(ROOT+'/tools/signs/signs.json'))); R = random.Random(5)
def ac(z=0):
    k.box((0, 0, z+.5), (.86, .32, .76), 'White', .018); k.lathe((-.13, .165, z+.5), [(.0, .012), (.05, .012), (.055, .0)], 'Black', 14, 'y'); k.lathe((-.13, .162, z+.5), [(.3, 0), (.3, .012), (.27, .014)], 'White', 28, 'y'); k.lathe((-.13, .161, z+.5), [(0, .001), (.27, .001)], 'Black', 28, 'y')
    for r in (.09, .14, .19, .24): k.tube([(-.13+math.cos(a)*r, .178, z+.5+math.sin(a)*r) for a in [i/24*math.tau for i in range(24)]], .0035, 'White', 4, True)
    for i in range(12): a = i/12*math.tau; k.tube([(-.13, .178, z+.5), (-.13+math.cos(a)*.28, .178, z+.5+math.sin(a)*.28)], .003, 'White', 3)
    for x in (-.32, .32): k.box((x, 0, z+.06), (.09, .42, .12), 'Concrete', .01)
    k.box((.34, .165, z+.62), (.1, .012, .3), 'Alu', .003); k.tube([(.44, -.05, z+.3), (.52, -.05, z+.28), (.54, -.12, z+.04), (.54, -.9, z+.03)], .024, 'White', 8)
def stand(h):
    for x in (-.44, .44):
        for y in (-.18, .18): k.box((x, y, h/2), (.035, .035, h), 'Galv', .003)
    for y in (-.18, .18): k.box((0, y, h), (.92, .035, .035), 'Galv', .003)
def tank():
    for x in (-.65, .65):
        for y in (-.65, .65): k.box((x, y, .3), (.09, .09, .6), 'SteelDark', .004); k.box((x, y, .02), (.22, .22, .04), 'Concrete')
        k.tube([(x, -.65, .05), (x, .65, .55)], .018, 'SteelDark', 6)
    for q in (-.65, 0, .65): k.box((0, q, .62), (1.55, .09, .08), 'SteelDark', .004); k.box((q, 0, .62), (.08, 1.5, .07), 'SteelDark', .004)
    k.lathe((0, 0, .67), [(0, 0), (.8, 0), (.83, .03), (.83, .4), (.845, .42), (.845, .46), (.83, .48), (.83, .95), (.845, .97), (.845, 1.01), (.83, 1.03), (.83, 1.4), (.78, 1.5), (.5, 1.64), (.2, 1.69), (0, 1.7)], 'Lemon' if R.random() < .0 else 'White', 36); k.lathe((.25, 0, 2.28), [(.0, .1), (.19, .1), (.2, .02), (.2, -.03)], 'White', 18)
    for x in (-.17, .17): k.tube([(x, .92, .1), (x, .92, 2.3), (x, .7, 2.5)], .014, 'Steel', 6)
    for i in range(7): k.tube([(-.17, .92, .35+i*.3), (.17, .92, .35+i*.3)], .01, 'Steel', 6)
    k.tube([(-.5, -.4, .67), (-.5, -.4, .12), (-.5, -1.5, .06)], .035, 'Galv', 10); k.tube([(.5, -.4, .67), (.5, -.4, .12), (1.5, -.4, .06)], .028, 'Galv', 10)
def antenna(h=3.1):
    k.tube([(0, 0, 0), (0, 0, h)], .018, 'Steel', 8); k.tube([(-.7, 0, h-.25), (.7, 0, h-.25)], .012, 'Alu', 6)
    for i in range(11): x = -.65+i*.125; k.tube([(x, -.12-.02*i, h-.25), (x, .12+.02*i, h-.25)], .005, 'Alu', 5)
    k.tube([(0, -.4, h-.8), (0, .4, h-.8)], .01, 'Alu', 6)
    for i in range(6): y = -.35+i*.14; k.tube([(-.32, y, h-.8), (.32, y, h-.8)], .005, 'Alu', 5)
    for a in (0, 2.1, 4.2): k.tube([(0, 0, h*.62), (math.cos(a)*1.1, math.sin(a)*1.1, .02)], .004, 'Cable', 4)
def laundry():
    for x in (-1.25, 1.25):
        k.box((x, 0, .07), (.34, .8, .12), 'Concrete', .02); k.tube([(x, 0, .1), (x, 0, 1.75)], .022, 'Steel', 8); k.tube([(x, -.34, 1.62), (x, .34, 1.62)], .014, 'Steel', 6)
    for y in (-.3, .3): k.tube([(-1.5, y, 1.65), (1.5, y, 1.65)], .015, 'Alu', 8)
    for y in (-.3, .3):
        x = -1.1
        while x < .9:
            w = R.choice((.5, .62, .8)); h = R.uniform(.55, 1.05); N = 8; b, L = k.bm(R.choice(('Sheet', 'SheetB', 'SheetC', 'Sheet'))); g = []; ph = R.random()*6
            if R.random() < .3: x += w; continue
            for i in range(N+1):
                for j in range(6): u, t = i/N, j/5; q = Vector((x+u*w, y+math.sin(u*7+ph)*.035*t+.03*math.sin(t*3+ph), 1.65-t*h)); g.append((b.verts.new(k.M @ q), (u*w, t*h)))
            for i in range(N):
                for j in range(5):
                    f = [g[i*6+j], g[i*6+j+1], g[(i+1)*6+j+1], g[(i+1)*6+j]]; fc = b.faces.new([v[0] for v in f]); fc.smooth = True
                    for lo, v in zip(fc.loops, f): lo[L].uv = v[1]
            x += w+.08
def solar():
    T = Matrix.Rotation(.32, 3, 'X')
    for i in range(3):
        c = Vector((-1.08+i*1.08, 0, .52)); k.box(c, (1.04, 1.62, .035), 'Alu', .004, T); k.box(c+T @ Vector((0, 0, .02)), (1.0, 1.58, .004), 'Cell', 0, T)
        for a in range(1, 6): k.box(c+T @ Vector((-.5+a/6, 0, .0225)), (.004, 1.58, .002), 'Alu', 0, T)
        for a in range(1, 10): k.box(c+T @ Vector((0, -.79+a*.158, .0225)), (1.0, .004, .002), 'Alu', 0, T)
    for x in (-1.5, 0, 1.5): k.box((x, -.7, .14), (.05, .05, .28), 'Galv'); k.box((x, .7, .38), (.05, .05, .76), 'Galv')
for p in json.load(open(ROOT+'/src/roofs.json')):
    y = p['yaw']; k.frame((p['pos'][0], p['base'], p['pos'][2]), (math.cos(y), 0, -math.sin(y))); t = p['type']
    if t == 'ac': ac()
    elif t == 'ac2': ac(); M = k.M.copy(); stand(1.0); ac(1.0)
    elif t == 'tank': tank()
    elif t == 'antenna': antenna()
    elif t == 'laundry': laundry()
    elif t == 'solar': solar()
    elif t == 'vent': k.lathe((0, 0, 0), [(.11, 0), (.11, .5), (.1, .52), (.2, .56), (.25, .68), (.2, .8), (.08, .88), (0, .89)], 'Galv', 20)
    elif t == 'dish':
        k.box((0, 0, .06), (.4, .4, .12), 'Concrete'); k.tube([(0, 0, .1), (0, 0, .8)], .024, 'Steel', 8); M = k.M.copy(); k.M = M @ Matrix.Translation((0, .08, .82)) @ Matrix.Rotation(-1.0, 4, 'X'); k.lathe((0, 0, 0), [(0, 0), (.12, .012), (.24, .05), (.32, .1), (.325, .1), (.24, .04), (.12, .0), (0, -.012)], 'White', 26); k.tube([(0, -.3, .08), (0, 0, .34)], .008, 'Steel', 6); k.box((0, 0, .34), (.05, .05, .08), 'White', .01); k.M = M
    elif t == 'hut':
        k.box((0, 0, 1.2), (2.4, 2.2, 2.4), 'Concrete', .02); k.box((0, 0, 2.45), (2.6, 2.4, .1), 'Concrete', .02); k.box((0, 1.11, 1.02), (.92, .05, 2.02), 'Galv', .01); k.box((0, 1.14, 1.0), (.84, .03, 1.9), 'White', .01); k.lathe((.33, 1.17, 1.0), [(0, .04), (.025, .04), (.025, 0)], 'Steel', 10, 'y'); k.box((0, 1.2, 2.2), (.34, .12, .1), 'LampWarm', 0)
    elif t == 'mast':
        for i in range(3): a = i/3*math.tau; k.tube([(math.cos(a)*.24, math.sin(a)*.24, 0), (math.cos(a)*.1, math.sin(a)*.1, 7)], .022, 'Red', 8)
        for j in range(14): z = j*.5; r = .24-.02*j/2; q = [(math.cos(i/3*math.tau+(j % 2)*0)*r, math.sin(i/3*math.tau)*r, z) for i in range(3)]; k.tube([*q, q[0]], .009, 'White', 5); k.tube([q[j % 3], (q[(j+1) % 3][0]*.95, q[(j+1) % 3][1]*.95, z+.5)], .008, 'White', 5)
        k.lathe((0, 0, 7.02), [(0, 0), (.08, 0), (.08, .14), (0, .18)], 'LampRed', 14)
    elif t == 'crates':
        for i in range(3): k.box((-.36+i*.0+(i % 2)*.55, 0, .16+(i//2)*.32), (.5, .36, .3), ('Lemon', 'Red', 'Blue')[i], .012)
    elif t == 'plants':
        for i in range(5):
            x = -.9+i*.45; k.lathe((x, 0, 0), [(0, 0), (.11, 0), (.15, .24), (.12, .24), (0, .2)], 'Clay', 14)
            for j in range(22): a = j*2.4; r = .05+.14*R.random(); h = .28+.4*R.random(); q = Vector((x+math.cos(a)*r, math.sin(a)*r, h)); d = Vector((math.cos(a), math.sin(a), .5))*.11; s = Vector((-math.sin(a), math.cos(a), 0))*.035; k.quad([q-s, q+d*.5-s*.3, q+d, q+d*.5+s*1.3], 'Leaf')
k.export(ROOT+'/work/roofs_raw.glb')
