"""Street and roof equipment, one instanced model per kind in a near (_0) and a far (_1) version.
x runs along the front, +y is the front, z up; the back of wall-hung parts lies on y = 0."""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(__file__)); from kit import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); PARTS = [n for n in json.load(open(ROOT+'/src/parts.json')) if n != '_']; pi = math.pi; T = {}
def kind(f): T[f.__name__] = f; return f
def ring(k, c, r, w, mat, seg=20, ax='z'): k.tube([((c[0]+math.cos(a)*r, c[1]+math.sin(a)*r, c[2]) if ax == 'z' else (c[0]+math.cos(a)*r, c[1], c[2]+math.sin(a)*r) if ax == 'y' else (c[0], c[1]+math.cos(a)*r, c[2]+math.sin(a)*r)) for a in [i/seg*math.tau for i in range(seg)]], w, mat, 4 if w < .008 else 6, True)
def leaves(k, x, y, z, R, n, s=.1, up=.35):
    for j in range(n):
        a = j*2.4; r = .03+up*.4*R.random(); h = z+up*(.25+R.random()); q = Vector((x+math.cos(a)*r, y+math.sin(a)*r, h)); d = Vector((math.cos(a), math.sin(a), .5))*s; t = Vector((-math.sin(a), math.cos(a), 0))*s*.33; k.quad([q-t, q+d*.5-t*.3, q+d, q+d*.5+t*1.3], 'Leaf')
def fan(k, c, r, ax='y'):
    k.lathe(c, [(r, 0), (r, .012), (r*.9, .014)], 'White', 24, ax); k.lathe(c, [(0, .001), (r*.9, .001)], 'Black', 24, ax); q = .017
    for f in (.3, .5, .7): ring(k, (c[0], c[1]+q, c[2]) if ax == 'y' else (c[0], c[1], c[2]+q), r*f, .0035, 'White', 18, ax)
    for i in range(8): a = i/8*math.tau; e = (math.cos(a)*r*.93, math.sin(a)*r*.93); k.tube([(c[0], c[1]+q, c[2]), (c[0]+e[0], c[1]+q, c[2]+e[1])] if ax == 'y' else [(c[0], c[1], c[2]+q), (c[0]+e[0], c[1]+e[1], c[2]+q)], .003, 'White', 3, caps=False)
@kind
def ac(k, hi, R, z=0):
    k.box((0, 0, z+.5), (.86, .32, .76), 'White', .018 if hi else 0)
    if not hi: k.lathe((-.13, .162, z+.5), [(0, .001), (.27, .001)], 'Black', 10, 'y'); return
    fan(k, (-.13, .162, z+.5), .3)
    for x in (-.32, .32): k.box((x, 0, z+.06), (.09, .42, .12), 'Concrete', .01)
    k.box((.34, .165, z+.62), (.1, .012, .3), 'Alu', .003); k.tube([(.44, -.05, z+.3), (.52, -.05, z+.28), (.54, -.12, z+.04), (.54, -.9, z+.03)], .024, 'White', 8)
@kind
def ac2(k, hi, R):
    ac(k, hi, R); ac(k, hi, R, 1.0)
    if hi:
        for x in (-.44, .44):
            for y in (-.18, .18): k.box((x, y, .5), (.035, .035, 1.0), 'Galv', .003)
        for y in (-.18, .18): k.box((0, y, 1.0), (.92, .035, .035), 'Galv', .003)
@kind
def tank(k, hi, R):
    if not hi: k.lathe((0, 0, .67), [(.83, 0), (.83, 1.4), (.5, 1.64), (0, 1.7)], 'White', 14); [k.box((x, y, .32), (.09, .09, .66), 'SteelDark', 0) for x in (-.65, .65) for y in (-.65, .65)]; return
    for x in (-.65, .65):
        for y in (-.65, .65): k.box((x, y, .3), (.09, .09, .6), 'SteelDark', .004); k.box((x, y, .02), (.22, .22, .04), 'Concrete')
        k.tube([(x, -.65, .05), (x, .65, .55)], .018, 'SteelDark', 6)
    for q in (-.65, 0, .65): k.box((0, q, .62), (1.55, .09, .08), 'SteelDark', .004); k.box((q, 0, .62), (.08, 1.5, .07), 'SteelDark', .004)
    k.lathe((0, 0, .67), [(0, 0), (.8, 0), (.83, .03), (.83, .4), (.845, .42), (.845, .46), (.83, .48), (.83, .95), (.845, .97), (.845, 1.01), (.83, 1.03), (.83, 1.4), (.78, 1.5), (.5, 1.64), (.2, 1.69), (0, 1.7)], 'White', 30); k.lathe((.25, 0, 2.28), [(0, .1), (.19, .1), (.2, .02), (.2, -.03)], 'White', 16)
    for x in (-.17, .17): k.tube([(x, .92, .1), (x, .92, 2.3), (x, .7, 2.5)], .014, 'Steel', 6)
    for i in range(7): k.tube([(-.17, .92, .35+i*.3), (.17, .92, .35+i*.3)], .01, 'Steel', 5)
    k.tube([(-.5, -.4, .67), (-.5, -.4, .12), (-.5, -1.3, .06)], .035, 'Galv', 8); k.tube([(.5, -.4, .67), (.5, -.4, .12), (1.3, -.4, .06)], .028, 'Galv', 8)
@kind
def antenna(k, hi, R):
    h = 3.1; k.tube([(0, 0, 0), (0, 0, h)], .018, 'Steel', 8 if hi else 3); k.tube([(-.7, 0, h-.25), (.7, 0, h-.25)], .012, 'Alu', 6 if hi else 3); k.tube([(0, -.4, h-.8), (0, .4, h-.8)], .01, 'Alu', 6 if hi else 3)
    for i in range(11) if hi else (0, 5, 10): x = -.65+i*.125; k.tube([(x, -.12-.02*i, h-.25), (x, .12+.02*i, h-.25)], .005 if hi else .009, 'Alu', 4 if hi else 3)
    if not hi: return
    for i in range(6): y = -.35+i*.14; k.tube([(-.32, y, h-.8), (.32, y, h-.8)], .005, 'Alu', 4)
    for a in (0, 2.1, 4.2): k.tube([(0, 0, h*.62), (math.cos(a)*1.1, math.sin(a)*1.1, .02)], .004, 'Cable', 3)
@kind
def laundry(k, hi, R):
    for x in (-1.25, 1.25):
        k.box((x, 0, .07), (.34, .8, .12), 'Concrete', .02 if hi else 0); k.tube([(x, 0, .1), (x, 0, 1.75)], .022, 'Steel', 8 if hi else 3)
        if hi: k.tube([(x, -.34, 1.62), (x, .34, 1.62)], .014, 'Steel', 6)
    for y in (-.3, .3):
        k.tube([(-1.5, y, 1.65), (1.5, y, 1.65)], .015, 'Alu', 8 if hi else 3); x = -1.1; n = 0
        while x < .9:
            w = R.choice((.5, .62, .8)); h = R.uniform(.55, 1.05); N = 8 if hi else 2; J = 5 if hi else 1; ph = R.random()*6; b, L = k.bm(('Sheet', 'SheetB', 'SheetC', 'Sheet')[(n+(y > 0))%4]); n += 1; g = []
            for i in range(N+1):
                for j in range(J+1): u, t = i/N, j/J; g.append(b.verts.new(k.M @ Vector((x+u*w, y+math.sin(u*7+ph)*.035*t+.03*math.sin(t*3+ph), 1.65-t*h))))
            for i in range(N):
                for j in range(J): b.faces.new([g[i*(J+1)+j], g[i*(J+1)+j+1], g[(i+1)*(J+1)+j+1], g[(i+1)*(J+1)+j]]).smooth = True
            x += w+.08
@kind
def solar(k, hi, R):
    M = Matrix.Rotation(.32, 3, 'X')
    for i in range(3):
        c = Vector((-1.08+i*1.08, 0, .52)); k.box(c, (1.04, 1.62, .035), 'Alu', .004 if hi else 0, M); k.box(c+M @ Vector((0, 0, .02)), (1.0, 1.58, .004), 'Cell', 0, M)
    if hi:
        for x in (-1.5, 0, 1.5): k.box((x, -.7, .14), (.05, .05, .28), 'Galv'); k.box((x, .7, .38), (.05, .05, .76), 'Galv')
@kind
def vent(k, hi, R): k.lathe((0, 0, 0), [(.11, 0), (.11, .5), (.1, .52), (.2, .56), (.25, .68), (.2, .8), (.08, .88), (0, .89)], 'Galv', 18 if hi else 7)
@kind
def dish(k, hi, R):
    n = 24 if hi else 9; k.box((0, 0, .06), (.4, .4, .12), 'Concrete', .01 if hi else 0); k.tube([(0, 0, .1), (0, 0, .8)], .024, 'Steel', 8 if hi else 4); k.M = k.M @ Matrix.Translation((0, .08, .82)) @ Matrix.Rotation(-1.0, 4, 'X'); k.lathe((0, 0, 0), [(0, 0), (.12, .012), (.24, .05), (.32, .1), (.325, .1), (.24, .04), (.12, 0), (0, -.012)], 'White', n)
    if hi: k.tube([(0, -.3, .08), (0, 0, .34)], .008, 'Steel', 6); k.box((0, 0, .34), (.05, .05, .08), 'White', .01)
@kind
def hut(k, hi, R):
    e = .02 if hi else 0; k.box((0, 0, 1.2), (2.4, 2.2, 2.4), 'Concrete', e); k.box((0, 0, 2.45), (2.6, 2.4, .1), 'Concrete', e); k.box((0, 1.11, 1.02), (.92, .05, 2.02), 'Galv', e/2); k.box((0, 1.14, 1.0), (.84, .03, 1.9), 'Paint', e/2); k.box((0, 1.2, 2.2), (.34, .12, .1), 'LampWarm', 0)
    if hi: k.lathe((.33, 1.17, 1.0), [(0, .04), (.025, .04), (.025, 0)], 'Steel', 10, 'y'); k.tube([(-1.1, 1.13, 0), (-1.1, 1.13, 2.4)], .03, 'Ivory', 8)
@kind
def mast(k, hi, R):
    for i in range(3): a = i/3*math.tau; k.tube([(math.cos(a)*.24, math.sin(a)*.24, 0), (math.cos(a)*.1, math.sin(a)*.1, 7)], .022, 'Red', 8 if hi else 3)
    for j in range(14):
        z = j*.5; r = .24-.02*j/2; q = [(math.cos(i/3*math.tau)*r, math.sin(i/3*math.tau)*r, z) for i in range(3)]
        if hi: k.tube([*q, q[0]], .009, 'White', 4)
        k.tube([q[j % 3], (q[(j+1) % 3][0]*.95, q[(j+1) % 3][1]*.95, z+.5)], .008, 'White', 4 if hi else 3)
    k.lathe((0, 0, 7.02), [(0, 0), (.08, 0), (.08, .14), (0, .18)], 'LampRed', 12 if hi else 6)
@kind
def crates(k, hi, R):
    for i in range(3): k.box((-.36+(i % 2)*.55, 0, .16+(i//2)*.32), (.5, .36, .3), ('Lemon', 'Red', 'Blue')[i], .012 if hi else 0)
@kind
def plants(k, hi, R):
    for i in range(5): x = -.9+i*.45; k.lathe((x, 0, 0), [(0, 0), (.11, 0), (.15, .24), (.12, .24), (0, .2)], 'Clay', 12 if hi else 6); leaves(k, x, 0, .2, R, 22 if hi else 7, .11 if hi else .17)
# --- new on the roofs -----------------------------------------------------------------------
@kind
def vrf(k, hi, R):  # multi-split outdoor unit, fan on top, coil on three sides
    if not hi: k.box((0, 0, .8), (.98, .82, 1.5), 'Ivory', 0); k.lathe((0, 0, 1.55), [(0, .002), (.33, .002)], 'Black', 10); return
    k.box((0, 0, .8), (.98, .82, 1.42), 'Ivory', .015); k.box((0, 0, .05), (1.0, .7, .1), 'Concrete'); k.lathe((0, 0, 1.51), [(.37, 0), (.37, .05), (.33, .06)], 'Ivory', 24); fan(k, (0, 0, 1.54), .34, 'z')
    for i in range(16):
        z = .3+i*.066
        for s in (-1, 1): k.box((s*.492, 0, z), (.006, .7, .02), 'Black', 0)
        k.box((0, -.412, z), (.86, .006, .02), 'Black', 0)
    k.box((-.24, .413, .85), (.006, .006, 1.25), 'Black', 0); k.box((.2, .415, .42), (.3, .01, .3), 'Alu', .003); k.tube([(.35, .41, .3), (.35, .55, .28), (.35, .58, .06)], .03, 'White', 8); k.tube([(.25, .41, .3), (.25, .52, .28), (.25, .55, .06)], .02, 'White', 8)
@kind
def cubicle(k, hi, R):  # high-voltage receiving cabinet
    e = .01 if hi else 0; k.box((0, 0, .1), (2.0, 1.0, .2), 'Concrete', e); k.box((0, 0, 1.1), (2.0, 1.0, 1.8), 'Paint', e); k.box((0, .02, 2.02), (2.1, 1.14, .06), 'Paint', e)
    if not hi: return
    for i in range(3):
        x = -.66+i*.66; k.box((x, .505, 1.1), (.62, .015, 1.68), 'Paint', .004); k.box((x+.24, .52, 1.1), (.03, .025, .16), 'Steel', .003)
        for j in range(6): k.box((x, .517, .42+j*.035), (.42, .014, .012), 'Black', 0)
    k.box((-.66, .516, 1.5), (.24, .006, .16), 'Lemon', 0); k.box((-.66, .52, 1.5), (.05, .004, .1), 'Black', 0, Matrix.Rotation(.4, 3, 'Y'))
@kind
def exhaust(k, hi, R):  # kitchen exhaust: fan box, bend, hood
    n = 16 if hi else 7; k.box((0, -.35, .5), (.8, .8, .7), 'Galv', .01 if hi else 0); P = [(0, .05, .5), (0, .3, .5), (0, .5, .6), (0, .58, .8), (0, .58, 1.2)] if hi else [(0, .05, .5), (0, .58, .6), (0, .58, 1.2)]; k.tube(P, .2, 'Galv', n)
    for x in (-.35, .35): k.box((x, -.35, .08), (.07, .9, .14), 'SteelDark', 0)
    if hi:
        for z in (.8, 1.0, 1.18): ring(k, (0, .58, z), .205, .012, 'Galv', 18)
        k.lathe((.42, -.35, .55), [(0, .22), (.1, .22), (.11, .2), (.11, 0)], 'Green', 14, 'x'); k.lathe((0, .58, 1.2), [(.2, 0), (.27, .03), (.27, .05), (0, .06)], 'Galv', 18)
        for i in range(5): k.box((0, -.752, .3+i*.1), (.6, .006, .03), 'Black', 0)
@kind
def pipes(k, hi, R):  # lagged pipes on low racks
    n = 10 if hi else 4
    for y, r, m in ((-.2, .07, 'Alu'), (0, .055, 'Ivory'), (.16, .035, 'Galv'), (.25, .02, 'Black')):
        k.tube([(-1.5, y, .32), (1.5, y, .32)], r, m, n)
        if hi and r > .05: [k.lathe((x, y, .32), [(r+.001, -.02), (r+.006, -.02), (r+.006, .02), (r+.001, .02)], 'Steel', 10, 'x') for x in (-1.1, -.3, .5, 1.3)]
    for x in (-1.1, 0, 1.1):
        k.box((x, 0, .22), (.05, .6, .05), 'Galv', 0)
        if hi: [k.box((x, y, .1), (.05, .05, .2), 'Galv', 0) for y in (-.26, .26)]; [k.box((x, y, .03), (.14, .14, .06), 'Rubber', 0) for y in (-.26, .26)]
@kind
def doghouse(k, hi, R):  # box where pipes pass through the roof
    e = .015 if hi else 0; k.box((0, 0, .4), (1.0, .7, .8), 'Concrete', e); k.box((0, 0, .85), (1.16, .86, .1), 'Concrete', e)
    for i, x in enumerate((-.3, -.1, .12, .3)): k.tube([(x, .3, .55-.05*(i % 2)), (x, .5, .55-.05*(i % 2)), (x, .56, .45), (x, .56, .02)] if hi else [(x, .45, .55), (x, .5, .02)], (.05, .04, .05, .03)[i], ('White', 'Black', 'Alu', 'White')[i], 8 if hi else 3)
@kind
def hatch(k, hi, R):
    e = .012 if hi else 0; k.box((0, 0, .2), (1.0, 1.0, .4), 'Concrete', e); k.box((0, 0, .45), (1.1, 1.1, .08), 'Paint', e)
    if hi: k.tube([(-.15, .5, .5), (-.15, .5, .56), (.15, .5, .56), (.15, .5, .5)], .012, 'Steel', 6); [k.box((x, -.56, .44), (.14, .04, .05), 'Steel', .003) for x in (-.3, .3)]
@kind
def shed(k, hi, R):  # steel storage locker
    e = .01 if hi else 0; k.box((0, 0, .93), (1.76, .9, 1.78), 'Paint', e); k.box((0, .02, 1.85), (1.84, 1.0, .07), 'SteelDark', e)
    if hi:
        for x in (-.42, .42): k.box((x, .455, .92), (.8, .02, 1.66), 'Paint', .004); [k.box((x-.32+i*.107, .467, .92), (.012, .008, 1.6), 'SteelDark', 0) for i in range(7)]
        k.box((.05, .475, .95), (.03, .02, .2), 'Steel', .003); [k.box((x, y, .02), (.2, .2, .04), 'Concrete', 0) for x in (-.7, .7) for y in (-.3, .3)]
@kind
def pump(k, hi, R):
    n = 14 if hi else 6; k.box((0, 0, .08), (1.3, .7, .16), 'Concrete', .01 if hi else 0)
    for x in (-.35, .1): k.lathe((x, 0, .16), [(.13, 0), (.13, .2), (.09, .22), (.09, .6), (0, .62)], 'Blue', n)
    k.lathe((.48, 0, .16), [(0, 0), (.12, .04), (.14, .3), (.12, .5), (0, .56)], 'Ivory', n); k.tube([(-.62, -.22, .3), (.6, -.22, .3)], .045, 'Steel', n//2+2)
    if hi: [k.tube([(x, -.22, .3), (x, 0, .3)], .035, 'Steel', 8) for x in (-.35, .1, .48)]; k.box((-.1, .26, .62), (.34, .14, .5), 'Ivory', .01); k.box((-.1, .334, .7), (.2, .006, .12), 'Black', 0)
@kind
def skylight(k, hi, R):
    k.box((0, 0, .15), (1.24, 1.24, .3), 'Concrete', .01 if hi else 0); a = .58
    for i in range(4): k.quad([(q[0]*a, q[1]*a, .3) for q in ((math.cos(i*pi/2+pi/4)*1.414, math.sin(i*pi/2+pi/4)*1.414), (math.cos(i*pi/2+3*pi/4)*1.414, math.sin(i*pi/2+3*pi/4)*1.414))]+[(0, 0, .52)], 'Glass')
    if hi: [k.tube([(x*a, y*a, .31), (0, 0, .53)], .016, 'Alu', 5) for x in (-1, 1) for y in (-1, 1)]; k.tube([(-a, -a, .31), (a, -a, .31), (a, a, .31), (-a, a, .31)], .018, 'Alu', 5, True)
# --- new in the street ------------------------------------------------------------------------
@kind
def bike(k, hi, R):
    r = .32; hub = r+.02; n = 24 if hi else 9; k.M = k.M @ Matrix.Rotation(.1, 4, 'X')
    for cx in (-.52, .52):
        ring(k, (cx, 0, hub), r, .019, 'Rubber', n, 'y')
        if hi: ring(k, (cx, 0, hub), r-.026, .009, 'Steel', n, 'y'); [k.tube([(cx, 0, hub), (cx+math.cos(a)*(r-.03), 0, hub+math.sin(a)*(r-.03))], .0018, 'Steel', 3, caps=False) for a in [i/12*math.tau for i in range(12)]]; ring(k, (cx, 0, hub), .03, .012, 'Steel', 8, 'y'); k.tube([(cx+math.cos(a)*(r+.05), 0, hub+math.sin(a)*(r+.05)) for a in [.5+i*.26 for i in range(9)]], .02, 'Steel', 4)
    s = 7 if hi else 3; k.tube([(-.52, 0, hub), (-.08, 0, .28), (.36, 0, .72), (.52, 0, hub)], .017, 'Paint', s); k.tube([(-.08, 0, .28), (-.2, 0, .8)], .016, 'Paint', s); k.tube([(-.16, 0, .55), (.35, 0, .75)], .015, 'Paint', s); k.tube([(.36, 0, .72), (.31, 0, .98)], .014, 'Steel', s); k.tube([(.12, -.27, .98), (.31, 0, .98), (.12, .27, .98)], .012, 'Steel', s); k.box((-.21, 0, .85), (.24, .14, .07), 'Black', .02 if hi else 0)
    if hi:
        k.tube([(-.52, 0, hub), (-.18, 0, .7)], .01, 'Paint', 6); k.box((-.52, 0, .74), (.36, .13, .015), 'Steel', .003); k.tube([(-.5, .06, hub), (-.62, .22, .02)], .009, 'Steel', 5); ring(k, (-.08, .04, .28), .09, .006, 'Black', 14, 'y')
        for z in (.7, .78, .86, .92): k.tube([(.4, -.16, z), (.7, -.16, z), (.7, .16, z), (.4, .16, z)], .004, 'Steel', 4, True)
        for i in range(5): [k.tube([(.4+i*.075, y, .7), (.4+i*.075, y, .92)], .003, 'Steel', 3) for y in (-.16, .16)]
    else: k.box((.55, 0, .8), (.3, .32, .2), 'SteelDark', 0)
@kind
def scooter(k, hi, R):
    n = 18 if hi else 7
    for x in (-.55, .6): k.lathe((x, -.05, .24), [(.1, 0), (.23, 0), (.24, .02), (.24, .08), (.23, .1), (.1, .1)], 'Rubber', n, 'y'); k.lathe((x, -.03, .24), [(0, 0), (.11, 0), (.11, .06), (0, .06)], 'Steel', n, 'y')
    e = .04 if hi else 0; k.box((-.42, 0, .55), (.72, .3, .34), 'Paint', e); k.box((-.35, 0, .77), (.7, .28, .1), 'Black', .03 if hi else 0); k.box((.12, 0, .3), (.5, .3, .08), 'Paint', .02 if hi else 0); k.box((.45, 0, .62), (.09, .36, .62), 'Paint', .03 if hi else 0, Matrix.Rotation(-.3, 3, 'Y')); k.box((.36, 0, 1.0), (.2, .26, .16), 'Paint', e); k.tube([(.32, -.33, 1.02), (.34, 0, 1.06), (.32, .33, 1.02)], .015, 'Black', 7 if hi else 3)
    if hi: k.lathe((.47, 0, 1.0), [(.0, .01), (.07, .0), (.075, -.02)], 'Mirror', 14, 'x'); k.tube([(.6, 0, .24), (.42, 0, .9)], .025, 'Steel', 8); k.box((-.85, 0, .62), (.2, .28, .24), 'Black', .02); k.box((-.96, 0, .5), (.01, .2, .1), 'White', 0); [k.tube([(.34, s*.26, 1.05), (.34, s*.3, 1.22)], .006, 'Black', 5) for s in (-1, 1)]; [k.lathe((.33, s*.3, 1.25), [(0, .01), (.05, 0), (.05, -.012)], 'Black', 12, 'x') for s in (-1, 1)]; k.tube([(-.6, .16, .26), (-1.0, .17, .32)], .035, 'Steel', 9)
@kind
def pots(k, hi, R):  # the row of flower pots that every lane has
    for i in range(5):
        x = -.68+i*.34; h = (.2, .28, .16, .24, .3)[i]; y = .02*(i % 2); m = ('Clay', 'White', 'Clay', 'Black', 'Blue')[i]
        if i == 1 or i == 4: k.box((x, y, h/2), (.27, .27, h), m, .015 if hi else 0)
        else: k.lathe((x, y, 0), [(0, 0), (.1, 0), (.14, h), (.115, h), (0, h-.03)], m, 12 if hi else 5)
        leaves(k, x, y, h-.04, R, 20 if hi else 6, .1 if hi else .16, (.35, .5, .22, .3, .42)[i])
        if hi and i in (0, 3): [k.lathe((x+math.cos(a)*.09, y+math.sin(a)*.09, h+.2+.05*(j % 2)), [(0, 0), (.022, .01), (.026, .02), (0, .026)], 'SheetC' if i else 'Red', 6) for j, a in enumerate([q*1.26 for q in range(5)])]
@kind
def bags(k, hi, R):  # rubbish under a crow net
    for i, (x, y, z, s) in enumerate(((-.45, 0, .2, 1), (-.02, .05, .2, 1.05), (.42, -.02, .2, .95), (.2, -.05, .42, .8), (-.25, .02, .43, .8))): k.blob((x, y, z), (.24*s, .22*s, .2*s), 'Bag', i, 2 if hi else 1, .22)
    N, J = (14, 8) if hi else (4, 3); b, L = k.bm('Net'); g = []
    for i in range(N+1):
        for j in range(J+1): u, v = i/N*2-1, j/J*2-1; h = .66*(1-abs(u)**3.2)*(1-abs(v)**3.2)+.015+(.03*math.sin(u*9+v*5) if hi else 0)*(1-abs(v)); g.append(b.verts.new(k.M @ Vector((u*.8, v*.42, max(.015, h)))))
    for i in range(N):
        for j in range(J): b.faces.new([g[i*(J+1)+j], g[(i+1)*(J+1)+j], g[(i+1)*(J+1)+j+1], g[i*(J+1)+j+1]]).smooth = True
@kind
def beer(k, hi, R):
    for q, x in enumerate((-.23, .23)):
        for i in range(3 if q else 2):
            z = i*.31; m = 'Lemon' if (i+q) % 2 else 'Red'
            if not hi: k.box((x, 0, z+.15), (.43, .34, .3), m, 0); continue
            [k.box((x+a, 0, z+.155), (.018, .33, .3), m) for a in (-.21, .21)]; [k.box((x, a, z+.09), (.42, .018, .17), m) for a in (-.16, .16)]; [k.box((x, a, z+.28), (.42, .018, .04), m) for a in (-.16, .16)]; k.box((x, 0, z+.015), (.42, .32, .02), m)
            if i == (2 if q else 1): [k.lathe((x-.15+a*.1, -.1+c*.1, z+.03), [(.034, 0), (.034, .19), (.013, .27), (.013, .31), (0, .31)], 'Bottle', 7) for a in range(4) for c in range(3)]
@kind
def cone(k, hi, R):
    n = 16 if hi else 7; k.box((0, 0, .02), (.38, .38, .04), 'Black', .005 if hi else 0); k.lathe((0, 0, .04), [(.14, 0), (.025, .66), (0, .66)], 'Orange', n); k.lathe((0, 0, .3), [(.0975, 0), (.071, .16)], 'White', n)
@kind
def postbox(k, hi, R):  # letter box, plain red, no emblem
    e = .03 if hi else 0; k.box((0, 0, .3), (.12, .12, .6), 'SteelDark', 0); k.box((0, 0, .95), (.42, .38, .78), 'Red', e)
    if hi: k.box((0, .192, 1.17), (.32, .012, .05), 'Black', .003); k.box((0, .2, 1.21), (.36, .03, .03), 'Red', .004); k.box((0, .192, .85), (.3, .006, .36), 'White', .002); k.box((0, 0, .03), (.36, .34, .06), 'Concrete')
@kind
def bin(k, hi, R):
    e = .02 if hi else 0; k.box((0, 0, .46), (.56, .5, .84), 'Paint', e); k.box((0, .02, .93), (.6, .56, .1), 'Black', e)
    if hi: k.lathe((0, .255, .7), [(0, .003), (.1, .003), (.115, .012), (.115, 0)], 'Black', 16, 'y'); k.box((0, .253, .4), (.36, .006, .2), 'White', 0)
@kind
def mirror(k, hi, R):  # convex mirror at a blind corner
    n = 24 if hi else 9; k.tube([(0, 0, 0), (0, 0, 3.25)], .038, 'Orange', 10 if hi else 4); k.M = k.M @ Matrix.Translation((0, .1, 2.75)) @ Matrix.Rotation(-.18, 4, 'X'); k.lathe((0, 0, 0), [(.36, -.04), (.4, -.02), (.4, .03), (.375, .04)], 'Orange', n, 'y'); k.lathe((0, 0, 0), [(.375, .03), (.28, .055), (.15, .072), (0, .078)], 'Mirror', n, 'y'); k.lathe((0, 0, 0), [(0, -.04), (.36, -.04)], 'SteelDark', n, 'y')
    if hi: k.tube([(math.cos(a)*.42, .08+.1*math.sin(a), math.sin(a)*.42) for a in [i/10*pi for i in range(11)]], .012, 'Orange', 5)
@kind
def barrier(k, hi, R):  # red and white: no way through
    e = .006 if hi else 0
    for x in (-.5, .5): [k.box((x, s*.13, .4), (.05, .04, .84), 'White', e, Matrix.Rotation(s*.3, 3, 'X')) for s in (-1, 1)]
    for z in (.72, .42): k.box((0, .04, z), (1.2, .03, .16), 'Stop', e); k.box((0, -.04, z), (1.2, .03, .16), 'Stop', e)
@kind
def guard(k, hi, R):  # white tubular guard rail
    n = 10 if hi else 4
    for x in (-.85, .85): k.tube([(x, 0, 0), (x, 0, .78)], .038, 'White', n)
    k.tube([(-1.0, 0, .74), (1.0, 0, .74)], .032, 'White', n); k.tube([(-1.0, 0, .46), (1.0, 0, .46)], .026, 'White', n)
@kind
def hydrant(k, hi, R):  # red post with lamp and plate
    n = 12 if hi else 5; k.tube([(0, 0, 0), (0, 0, 2.5)], .035, 'Red', n); k.lathe((0, 0, 2.5), [(.05, 0), (.075, .05), (.06, .13), (0, .15)], 'LampRed', n); k.lathe((0, .045, 2.1), [(0, .012), (.22, .012), (.22, 0)], 'Red', 24 if hi else 8, 'y')
    if hi: ring(k, (0, .058, 2.1), .2, .006, 'White', 24, 'y'); k.box((0, .07, 1.4), (.34, .03, .42), 'Red', .006)
@kind
def cabinet(k, hi, R):  # pad-mounted distribution box
    e = .012 if hi else 0; k.box((0, 0, .08), (1.1, .45, .16), 'Concrete', e); k.box((0, 0, .73), (1.04, .4, 1.14), 'Ivory', e); k.box((0, 0, 1.32), (1.1, .46, .05), 'Ivory', e)
    if hi: k.box((0, .203, .73), (.01, .006, 1.06), 'Black', 0); k.box((.06, .21, .75), (.03, .02, .14), 'Steel', .003); [k.box((x, .204, .28+i*.03), (.3, .006, .01), 'Black', 0) for x in (-.26, .26) for i in range(5)]
@kind
def pole(k, hi, R):  # slim lane pole with lamp, box and steps
    n = 14 if hi else 6; k.tube([(0, 0, 0), (0, 0, 8.6)], [.17, .12], 'Concrete', n); k.lathe((0, 0, .9), [(.166, 0), (.17, 0), (.165, .9), (.155, .9)], 'Hazard', n)
    for h, w in ((8.3, .7), (7.6, .5)): k.box((.05, 0, h), (.07, w*2, .07), 'Galv', 0)
    k.box((0, .55, 5.2), (.06, 1.0, .05), 'Galv', 0); k.box((0, 1.05, 5.17), (.17, .42, .08), 'Alu', .015 if hi else 0); k.box((0, 1.05, 5.12), (.13, .34, .02), 'LampWarm', 0)
    if hi:
        for h, w in ((8.3, .7), (7.6, .5)): [k.lathe((.05, q, h+.035), [(.03, 0), (.05, .03), (.03, .06), (.055, .09), (.03, .13), (0, .16)], 'White', 8) for q in (-w*.85, 0, w*.85)]
        k.box((.2, 0, 2.7), (.14, .28, .46), 'Galv'); k.tube([(.17, .06, 0), (.16, .06, 7.5)], .018, 'Rubber', 6); [k.tube([(-.28 if h % 2 else .28, 0, 2.2+h*.45), (0, 0, 2.2+h*.45)], .009, 'Steel', 5) for h in range(8)]
@kind
def gas(k, hi, R):  # wall-hung gas meter
    e = .02 if hi else 0; k.box((0, .13, .42), (.3, .19, .34), 'Ivory', e)
    if hi: k.box((0, .228, .5), (.2, .008, .09), 'Glass', 0); [k.tube([(x, .11, .58), (x, .11, .7), (x, .02, .72)], .016, 'White', 7) for x in (-.09, .09)]; k.tube([(-.09, .06, .72), (-.09, .06, 0)], .016, 'White', 7); k.box((.0, .23, .36), (.12, .004, .05), 'Red', 0)
@kind
def meter(k, hi, R):  # electricity meter and breaker box
    k.box((0, .06, .35), (.42, .12, .6), 'Ivory', .015 if hi else 0)
    if hi: k.lathe((0, .12, .47), [(.1, 0), (.105, .05), (.09, .075), (0, .08)], 'Glass', 18, 'y'); k.lathe((0, .121, .47), [(0, .01), (.09, .01)], 'White', 18, 'y'); k.box((0, .123, .2), (.24, .008, .16), 'SteelDark', .003); k.tube([(.12, .05, .65), (.12, .05, 2.2)], .013, 'Ivory', 6)
# --- trims: pipes and small parts that lie flat on walls and roofs (tools/map/trims.mjs). Never solid. --------------
@kind
def riser(k, hi, R):  # soil pipe with its branch, and two conduits beside it; 3.4 m, meant to be stacked
    k.tube([(0, .075, 0), (0, .075, 3.4)], .052, 'Ivory', 10 if hi else 4, caps=False)
    if not hi: return
    for x, r in ((.115, .014), (.155, .011)): k.tube([(x, .03, 0), (x, .03, 3.4)], r, 'Galv', 6, caps=False)
    for z in (.45, 1.95, 3.1): k.box((.05, .03, z), (.28, .06, .03), 'Galv', .003); k.lathe((0, .075, z-.02), [(.052, 0), (.058, .002), (.058, .038), (.052, .04)], 'Galv', 12)
    k.lathe((0, .075, 1.2), [(.052, 0), (.062, .004), (.062, .09), (.052, .094)], 'Ivory', 12); k.tube([(0, .075, 1.36), (-.07, .075, 1.44), (-.16, .06, 1.44)], .032, 'Ivory', 8)
@kind
def duct(k, hi, R):  # moulded cover over air-conditioner pipes, with a joint and an end cap
    k.box((0, .035, 1.35), (.075, .07, 2.6), 'White', .012 if hi else 0)
    if hi:
        for z in (.72, 2.0): k.box((0, .037, z), (.088, .076, .06), 'White', .008)
        k.box((.06, .035, 2.62), (.2, .07, .085), 'White', .014); k.tube([(-.012, .03, .06), (-.02, .06, -.05), (-.02, .16, -.12)], .017, 'White', 7); k.tube([(.018, .03, .06), (.02, .05, -.1), (.02, .08, -.3)], .010, 'Black', 6)
@kind
def pullbox(k, hi, R):  # steel junction box with conduits leaving upwards
    k.box((0, .055, .2), (.30, .11, .38), 'Ivory', .008 if hi else 0)
    if hi:
        k.box((0, .114, .2), (.27, .006, .35), 'Ivory', .002); k.box((.11, .12, .2), (.018, .008, .05), 'SteelDark', .001)
        for i, x in enumerate((-.09, -.03, .05)): k.tube([(x, .05, .38), (x, .05, .52), (x, .022, .6), (x, .022, 1.7+i*.35)], .012, 'Galv', 6); k.box((x, .02, 1.3+i*.1), (.05, .03, .016), 'Galv', 0)
        k.tube([(-.06, .05, .01), (-.06, .04, -.12), (-.04, .02, -.35)], .010, 'Black', 5)
@kind
def loom(k, hi, R):  # telephone and data lines looped along a wall between clips
    n = 12 if hi else 4
    for j, (z, s, r) in enumerate(((0, .10, .008), (.03, .16, .006), (-.02, .07, .010))):
        if j and not hi: break
        k.tube([(-1.1+2.2*i/n, .022+.012*j, z-math.sin(i/n*math.pi)*s) for i in range(n+1)], r, 'Black', 5 if hi else 3)
    if hi:
        for x in (-1.1, 1.1): k.box((x, .02, .01), (.03, .04, .09), 'SteelDark', .002)
        k.box((.35, .05, -.12), (.2, .08, .12), 'Black', .01)
@kind
def drain(k, hi, R):  # roof outlet: cast dome strainer in a dressed square
    k.box((0, 0, .004), (.46, .46, .012), 'SteelDark', .003 if hi else 0)
    if hi:
        k.lathe((0, 0, .008), [(.13, 0), (.13, .012), (.10, .02)], 'SteelDark', 20)
        for i in range(10): a = i/10*math.tau; k.tube([(math.cos(a)*.10, math.sin(a)*.10, .015), (math.cos(a)*.085, math.sin(a)*.085, .07), (math.cos(a)*.03, math.sin(a)*.03, .095)], .006, 'SteelDark', 4)
        k.lathe((0, 0, .088), [(.034, 0), (.03, .012), (0, .016)], 'SteelDark', 12)
@kind
def tray(k, hi, R):  # galvanised conduits on rubber blocks along a roof edge
    for y in ((-.04, 0, .04) if hi else (0,)): k.tube([(-1.5, y, .075), (1.5, y, .075)], .013 if hi else .03, 'Galv', 6 if hi else 3)
    for x in (-1.2, 0, 1.2): k.box((x, 0, .03), (.10, .2, .06), 'Rubber', .004 if hi else 0)
bpy.ops.wm.read_factory_settings(use_empty=True); total = [0, 0]; made = []
for name, fn in T.items():
    for lod in (0, 1):
        k = Kit(); fn(k, lod == 0, random.Random(5)); me = bpy.data.meshes.new(name); big = bmesh.new(); pa = big.verts.layers.float.new('_PART')
        for mat, (b, L) in k.parts.items():
            bmesh.ops.triangulate(b, faces=b.faces); b.verts.index_update(); vs = []
            for v in b.verts: w = big.verts.new(v.co); w[pa] = PARTS.index(mat); vs.append(w)
            for f in b.faces: g = big.faces.new([vs[v.index] for v in f.verts]); g.smooth = f.smooth
        big.to_mesh(me); made.append((f'{name}_{lod}', me)); total[lod] += len(me.polygons); print(f'{name}_{lod}', len(me.polygons), end='  ')
for n, me in made: bpy.context.scene.collection.objects.link(bpy.data.objects.new(n, me))
bpy.ops.export_scene.gltf(filepath=ROOT+'/work/equipment_raw.glb', export_format='GLB', export_yup=True, export_animations=False, export_attributes=True, export_materials='NONE'); print('\nnear', total[0], 'far', total[1])
