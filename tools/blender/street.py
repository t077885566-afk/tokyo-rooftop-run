"""The street: invented shops, bus stop, machines, poles and wires."""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(__file__)); from kit import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); k = Kit(json.load(open(ROOT+'/tools/signs/signs.json'))); R = random.Random(11)
SOLIDS = []; LIGHTS = []
def block(c, size):
    """Collision box in the current frame."""
    p = k.M @ Vector(c); x = k.M.to_3x3() @ Vector((1,0,0)); SOLIDS.append(dict(pos=[round(p.x,3), round(p.z,3), round(-p.y,3)], size=[size[0], size[2], size[1]], yaw=round(math.atan2(x.y, x.x), 4)))
def light(c, color, power, r=6): p = k.M @ Vector(c); LIGHTS.append(dict(pos=[round(p.x,2), round(p.z,2), round(-p.y,2)], color=color, power=power, r=r))
WARM = [1, .62, .3]; COOL = [.86, .95, 1]
def wall(x, z, nx, nz, y): k.frame((x, y, z), (nz, 0, -nx), (nx, 0, nz))   # x runs along the wall, y out of it
def glass(c, w, h, frame='Alu', mull=1, t=.05):
    x, y, z = c; k.box((x, y, z), (w-.02, .012, h-.02), 'Glass', 0)
    for i in range(mull+1): k.box((x-w/2+i*w/mull, y, z), (t, .06, h), frame, .004)
    for q in (z-h/2, z+h/2): k.box((x, y, q), (w+t, .06, t), frame, .004)
def lantern(x, y, z, name, s=1.0):
    p = [(math.sin(t/12*math.pi)**.55*.17*s+.075*s*(1 if 0 < t < 12 else 1), (-math.cos(t/12*math.pi))*.27*s) for t in range(13)]
    k.lathe((x, y, z), p, 'Sign', 24, uvrect=k.signs[name])
    for q in (-1, 1): k.lathe((x, y, z+q*.285*s), [(.0, -.03*s), (.1*s, -.03*s), (.1*s, .03*s), (.0, .03*s)], 'Black', 16)
    k.tube([(x, y, z+.3*s), (x, y, z+.5*s)], .006, 'Black', 6)
def crate(x, y, z, yaw, mat):
    M = k.M.copy(); k.M = M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z')
    for a in (-.22, .22): k.box((a, 0, .16), (.018, .33, .31), mat); k.box((a*.0, a*.72, .16), (.44, .018, .31), mat)
    k.box((0, 0, .02), (.44, .33, .02), mat)
    for i in range(4):
        for j in range(3): k.lathe((-.15+i*.1, -.1+j*.1, .03), [(.034, 0), (.034, .19), (.013, .27), (.013, .31), (0, .31)], 'Bottle', 10)
    k.M = M
def aboard(x, y, name, yaw=0):
    M = k.M.copy(); k.M = M @ Matrix.Translation((x, y, 0)) @ Matrix.Rotation(yaw, 4, 'Z')
    for q in (0, 1):
        k.M = M @ Matrix.Translation((x, y, 0)) @ Matrix.Rotation(yaw+q*math.pi, 4, 'Z'); T = .16; k.box((0, .17, .5), (.62, .03, 1.02), 'DarkWood', .006, Matrix.Rotation(T, 3, 'X')); k.sign(name, (0, .189, .52), .54, .86, 'SignSoft', tilt=T)
    k.M = M
def vending(x, y, name):
    block((x, y, .93), (1.05, .74, 1.86)); light((x, y+.8, 1.1), [.8, .92, 1], 4, 4)
    k.box((x, y, .95), (1.05, .72, 1.86), 'White' if name == 'a' else 'Red', .02); k.sign('vend_'+name, (x, y+.363, .98), 1.0, 1.72, 'Sign'); k.box((x, y+.37, .3), (.72, .02, .2), 'Black'); k.box((x, y, .03), (.98, .62, .06), 'Black')
    k.box((x-.4, y+.375, .95), (.09, .02, .3), 'Alu')
def planter(x, y):
    k.lathe((x, y, 0), [(.0, 0), (.15, 0), (.2, .32), (.17, .32), (.16, .26), (0, .26)], 'Clay', 16)
    for i in range(26):
        a = i*2.4; r = .1+.16*R.random(); h = .45+.5*R.random(); p = Vector((x+math.cos(a)*r, y+math.sin(a)*r, h)); d = Vector((math.cos(a), math.sin(a), .4))*.13; q = Vector((-math.sin(a), math.cos(a), 0))*.05
        k.quad([p-q, p+d*.5-q*.2, p+d, p+d*.5+q*1.4], 'Leaf')
    for i in range(5): a = i*1.3; k.tube([(x, y, .25), (x+math.cos(a)*.1, y+math.sin(a)*.1, .75)], .008, 'DarkWood', 5)
def bicycle(x, y, yaw, mat):
    M = k.M.copy(); k.M = M @ Matrix.Translation((x, y, 0)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(.1, 4, 'X'); r = .32
    for cx in (-.52, .52):
        k.tube([(cx+math.cos(a)*r, 0, r+.02+math.sin(a)*r) for a in [i/28*math.tau for i in range(28)]], .019, 'Rubber', 8, True); k.tube([(cx+math.cos(a)*(r-.025), 0, r+.02+math.sin(a)*(r-.025)) for a in [i/28*math.tau for i in range(28)]], .008, 'Steel', 6, True)
        for i in range(14): a = i/14*math.tau; k.tube([(cx, 0, r+.02), (cx+math.cos(a)*(r-.03), 0, r+.02+math.sin(a)*(r-.03))], .0018, 'Steel', 3, caps=False)
        k.tube([(cx, -.05, r+.02), (cx, .05, r+.02)], .018, 'Steel', 8)
    hub = r+.02; k.tube([(-.52, 0, hub), (-.08, 0, .28), (.36, 0, .72), (.52, 0, hub)], .016, mat, 8); k.tube([(-.08, 0, .28), (-.2, 0, .8)], .015, mat, 8); k.tube([(-.52, 0, hub), (-.18, 0, .7)], .01, mat, 6); k.tube([(-.16, 0, .62), (.35, 0, .8)], .014, mat, 8); k.tube([(.36, 0, .72), (.31, 0, .98)], .014, 'Steel', 8); k.tube([(.12, -.27, .98), (.3, -.2, 1.0), (.31, 0, .98), (.3, .2, 1.0), (.12, .27, .98)], .011, 'Steel', 8)
    k.blob((-.21, 0, .85), (.14, .08, .04), 'Black', 3, 2, .1); k.box((.55, 0, .8), (.3, .34, .22), 'Steel', .01); k.box((-.52, 0, .72), (.36, .13, .015), 'Steel', .003)
    for q in (-.055, .055): k.tube([(-.08, 0, .28), (-.08, q*1.6, .28)], .01, 'Steel', 6); k.tube([(-.52, q, hub+.36), (-.5-.3, q, hub+.1)], .006, 'Black', 5)
    k.M = M
SC = dict(izakaya=[1,.2,.12], karaoke=[1,.2,.6], hotel=[.35,.5,1], dental=[.7,.9,1], juku=[1,.8,.2], ramen=[1,.85,.65], yakitori=[1,.62,.15], cafe=[1,.65,.4], mahjong=[.2,1,.6], seitai=[.8,1,.75], bar=[1,.42,.2], park=[.3,.55,1])
def vsign(x, z, name, out=.95, thick=.2, h=3.2):
    light((x, out, z), SC[name], 9, 7)
    w = h/640*164; y = out; k.box((x, y, z), (thick, w+.06, h+.06), 'Alu', .01)
    k.sign('v_'+name, (x+thick/2+.004, y, z), w, h, axis='x'); k.sign('v_'+name, (x-thick/2-.004, y, z), w, h, axis='x', flip=True)
    for q in (-h*.32, h*.32): k.box((x, (y-w/2)/2, z+q), (.05, y-w/2+.05, .05), 'SteelDark', .004)
def unit(x, z, w, d, h, mat, sh=2.55):  # shop front body: piers, slab, ceiling
    block((x, d/2, h/2), (w, d, h)); light((x, d+1.0, 1.9), COOL if mat == 'White' else WARM, 26 if mat == 'White' else 20, 9)
    for q in (-1, 1): k.box((x+q*(w/2-.12), d/2, h/2), (.24, d, h), mat, .012)
    k.box((x, d/2, sh+(h-sh)/2), (w, d, h-sh), mat, .012); k.box((x, d/2+.04, .06), (w, d+.08, .12), 'Tile', .01)

def inside(name, w, h, y=.12, z0=.12): b = bmesh.new(); f = b.faces.new([b.verts.new(p) for p in ((w/2, y, z0), (-w/2, y, z0), (-w/2, y, z0+h), (w/2, y, z0+h))]); f.normal_update(); b.verts.index_update(); L = b.loops.layers.uv.new('u'); [setattr(l[L], 'uv', (l.vert.co.x, l.vert.co.z-z0)) for l in f.loops]; k.merge(b, name, keep_uv=L)
def goods(c, w, row, h=.3, flip=False, axis='y'):
    """A facing of invented goods, standing upright; rows of tools/signs/goods.mjs."""
    b = bmesh.new(); L = b.loops.layers.uv.new('u'); q = -1 if flip else 1; co = [(w/2*q, 0, 0), (-w/2*q, 0, 0), (-w/2*q, 0, h), (w/2*q, 0, h)]
    if axis == 'x': co = [(0, -p[0], p[2]) for p in co]
    f = b.faces.new([b.verts.new(p) for p in co]); f.normal_update(); u0 = R.random()
    for lo, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): lo[L].uv = (u0+(1-u)*w/2.56 if False else u0-u*w/2.56+w, 1-((row+1-v*h/.32*.97)/8-.002))
    b.verts.index_update(); k.merge(b, 'Goods', Matrix.Translation(c), keep_uv=L)
def rack(x, y, w, rows, z0=.12, d=.36, gap=.32):
    """Free-standing shelf seen from the street: boards, uprights, goods in two layers so that they have depth."""
    k.box((x, y-d/2, z0+len(rows)*gap/2), (w, .02, len(rows)*gap+.1), 'White', 0)
    for i in range(len(rows)+1): k.box((x, y, z0+i*gap), (w, d, .018), 'White', .002); k.box((x, y+d/2+.004, z0+i*gap), (w, .008, .036), 'Lemon' if i % 3 == 1 else 'White', 0) if i < len(rows) else None
    for q in (-w/2, w/2): k.box((x+q, y, z0+len(rows)*gap/2), (.024, d, len(rows)*gap), 'White', .002)
    for i, a in enumerate(rows): goods((x, y+d/2-.04, z0+i*gap+.012), w-.04, a, .29); goods((x, y+.02, z0+i*gap+.012), w-.04, a, .29)
# --- ヨリミチ, convenience store -------------------------------------------------
wall(28.44, -61.0, .998, .068, 5.06); W = 9.0; D = 1.7; unit(0, 0, W, D, 3.7, 'White', 2.72)
k.sign('konbini', (0, D+.13, 3.18), 8.8, .99); k.box((0, D+.06, 3.18), (8.9, .13, 1.05), 'White', .02); k.box((0, D/2, 2.68), (W-.5, D-.1, .05), 'White')
inside('InsideShop', 8.6, 2.5)
for x in (-3.2, -1.1, 1.1, 3.2): k.box((x, D/2+.1, 2.63), (1.7, .16, .04), 'LampCool', 0)
rack(-3.1, 1.12, 2.1, (5, 5, 5)); rack(3.1, 1.12, 2.1, (3, 2, 1)); rack(-.95, .62, .9, (2, 4, 0, 1)); k.box((1.35, .70, .62), (1.3, .5, 1.0), 'White', .02); k.box((1.35, .70, 1.14), (1.36, .56, .04), 'Alu', .006); k.box((1.1, .74, 1.30), (.34, .26, .28), 'Black', .02); k.box((1.1, .885, 1.33), (.26, .01, .17), 'LampCool', 0); goods((1.72, .82, 1.16), .42, 4, .16)
glass((-2.95, D-.05, 1.37), 2.7, 2.5, mull=2); glass((2.95, D-.05, 1.37), 2.7, 2.5, mull=2); glass((0, D-.12, 1.37), 3.0, 2.5, mull=3); k.box((0, D-.1, 2.66), (3.1, .12, .1), 'Alu')
for x in (-2.95, 2.95): k.box((x, D-.015, .62), (2.6, .006, .1), 'Plum', 0); k.box((x, D-.015, .74), (2.6, .006, .05), 'Lemon', 0)
k.sign('poster_b', (-3.6, D+.0, 1.75), .55, .56, 'SignSoft'); k.sign('poster_a', (3.7, D+.0, 1.75), .55, .56, 'SignSoft')
for x in (-1.75, 1.8): k.lathe((x, D+.35, .0), [(0, 0), (.17, 0), (.19, .05), (.19, .72), (.17, .78), (0, .8)], 'Steel', 18)
k.tube([(4.1, D+1.0, 0), (4.1, D+1.0, 5.2)], .07, 'White', 14)
for f in (False, True): k.sign('konbini_pole', (4.1+(-.09 if f else .09), D+1.0, 5.0), 1.5, 1.5, axis='x', flip=f)
k.box((4.1, D+1.0, 5.0), (.17, 1.54, 1.54), 'White', .02)
bicycle(-3.0, D+.75, .15, 'Red'); bicycle(-3.75, D+.75, .1, 'White')
# --- 月あかり, izakaya -----------------------------------------------------------
wall(28.27, -70.0, .994, .106, 5.12); W = 6.7; D = 1.1; unit(0, 0, W, D, 3.55, 'DarkWood', 2.45)
k.sign('izakaya', (0, D+.11, 3.02), 5.9, .84); k.box((0, D+.05, 3.02), (6.1, .1, .98), 'DarkWood')
inside('InsideBar', 6.2, 2.36)
for i in range(27):  # lattice
    x = -3.05+i*.075*1.0
    if x < -.95: k.box((x, D-.04, 1.28), (.028, .04, 2.2), 'DarkWood', .003)
    k.box((-x, D-.04, 1.28), (.028, .04, 2.2), 'DarkWood', .003) if -x > .95 else None
for z in (.25, .95, 1.65, 2.35):
    for s in (-1, 1): k.box((s*2.0, D-.04, z), (2.1, .05, .05), 'DarkWood', .004)
for x in (-.95, .95): k.box((x, D-.03, 1.25), (.1, .12, 2.45), 'DarkWood')
k.tube([(-1.0, D+.1, 2.36), (1.0, D+.1, 2.36)], .016, 'DarkWood', 8); X, Y, AW, AH = k.signs['noren']
for i in range(4):  # split curtain with soft folds, lettered
    b, Lq = k.bm('Cloth'); x0 = .93-i*.465; N = 6; g = []
    for q in range(N+1):
        for j in range(5): u = q/N; t = j/4; g.append((b.verts.new(k.M @ Vector((x0-u*.455, D+.1+.028*math.sin(u*9+i)*t+.02*t, 2.35-t*.62))), (X+AW*(i*.25+.004+u*.242), 1-(Y+AH*t))))
    for q in range(N):
        for j in range(4):
            f = [g[q*5+j], g[q*5+j+1], g[(q+1)*5+j+1], g[(q+1)*5+j]]; fc = b.faces.new([v[0] for v in f]); fc.smooth = True
            for lo, v in zip(fc.loops, f): lo[Lq].uv = v[1]
for i in range(14):  # pent roof of tiles
    x = -W/2+.24+i*(W-.48)/13; k.tube([(x, D-.1, 2.86-.02), (x, D+.0, 2.84)], .02, 'RoofTile', 6) if False else None
for i in range(23): x = -W/2+.05+i*(W-.1)/22; k.tube([(x, D+.02, 2.56), (x, D+.62, 2.36)], .05, 'RoofTile', 8)
k.quad([(-W/2, D, 2.55), (-W/2, D+.62, 2.34), (W/2, D+.62, 2.34), (W/2, D, 2.55)], 'RoofTile'); k.quad([(-W/2, D, 2.5), (W/2, D, 2.5), (W/2, D+.62, 2.3), (-W/2, D+.62, 2.3)], 'DarkWood'); k.box((0, D+.62, 2.33), (W, .04, .08), 'DarkWood')
for i, x in enumerate((-2.9, -2.1, -1.35, 1.35, 2.1, 2.9)): lantern(x, D+.42, 1.92, 'l_izakaya', 1.0)
lantern(3.55, D+.5, 1.75, 'l_yakitori', 1.7); k.tube([(3.55, D-.1, 2.62), (3.55, D+.5, 2.62)], .02, 'Black', 6)
crate(-2.7, D+.3, .12, .1, 'Lemon'); crate(-2.68, D+.3, .44, -.08, 'Lemon'); crate(-2.15, D+.33, .12, .3, 'Red'); aboard(1.7, D+.8, 'm_today', .25); planter(2.6, D+.4); planter(-1.35, D+.35)
# --- 麺処 ひのや, noodles ---------------------------------------------------------
wall(28.14, -48.0, .997, .072, 5.18); W = 6.9; D = .9; unit(0, 0, W, D, 3.5, 'Brick', 2.45)
k.sign('ramen', (0, D+.1, 2.98), 6.4, .9); k.box((0, D+.05, 2.98), (6.5, .09, .98), 'Red'); inside('InsideNoodle', 6.4, 2.36)
for s in (-1, 1): glass((s*2.15, D-.05, 1.5), 2.1, 1.7, 'DarkWood', 4); k.box((s*2.15, D-.05, .33), (2.2, .1, .5), 'DarkWood')
glass((0, D-.1, 1.25), 1.9, 2.3, 'DarkWood', 4)
b = [(-W/2, D+.05, 2.52), (-W/2, D+1.0, 2.2), (W/2, D+1.0, 2.2), (W/2, D+.05, 2.52)]; k.quad(b, 'Red'); k.quad([(p[0], p[1], p[2]-.02) for p in reversed(b)], 'Red')
for i in range(12): x = -W/2+(i+.5)*W/12; k.quad([(x-W/25, D+1.0, 2.2), (x-W/25, D+1.01, 2.0), (x+W/25, D+1.01, 2.0), (x+W/25, D+1.0, 2.2)], 'Lemon' if i % 2 else 'Red')
for x in (-1.2, 1.2): lantern(x, D+.55, 1.85, 'l_yakitori', 1.15)
aboard(-2.3, D+.75, 'm_ramen', -.2); bicycle(2.3, D+.7, .1, 'Plum'); crate(3.0, D+.3, .0, .2, 'Red')
# --- あおばと薬局 -----------------------------------------------------------------
wall(27.85, -38.2, .995, .102, 5.2); W = 7.4; D = .9; unit(0, 0, W, D, 3.55, 'White', 2.6); k.sign('drug', (0, D+.1, 3.08), 6.6, .93); k.box((0, D+.05, 3.08), (6.8, .09, 1.0), 'White')
inside('InsideDrug', 6.9, 2.45); rack(-2.2, .52, 2.2, (7, 7, 3), d=.3); rack(2.2, .52, 2.2, (3, 7, 7), d=.3); glass((-2.2, D-.05, 1.3), 2.5, 2.5, mull=2); glass((2.2, D-.05, 1.3), 2.5, 2.5, mull=2); glass((0, D-.12, 1.3), 1.9, 2.5, mull=2)
for x in (-2, 0, 2): k.box((x, D/2, 2.56), (1.6, .14, .04), 'LampCool', 0)
for i in range(4):  # sale wagons in front of the window
    x = -2.9+i*.64; k.box((x, D+.4, .74), (.56, .42, .22), ('Lemon', 'White', 'Red', 'White')[i], .012); k.box((x, D+.4, .845), (.5, .36, .02), 'Black', 0)
    for a in (-.24, .24):
        for q in (-.17, .17): k.tube([(x+a, D+.4+q, .06), (x+a, D+.4+q, .64)], .013, 'Steel', 6); k.lathe((x+a, D+.4+q, .0), [(.0, 0), (.03, 0), (.03, .05), (0, .06)], 'Rubber', 8)
    for q in range(3): goods((x, D+.29+q*.10, .80), .49, (3, 7, 2, 7)[i], .25); goods((x, D+.28+q*.10, .80), .49, (3, 7, 2, 7)[i], .25, True)
    k.box((x, D+.62, 1.02), (.3, .008, .16), 'Lemon' if i % 2 else 'White', 0)
# --- しゃぼん, laundry -------------------------------------------------------------
wall(27.06, -26.0, .995, .100, 5.22); W = 8.0; D = 1.4; unit(0, 0, W, D, 3.4, 'White', 2.5); k.sign('laundry2', (0, D+.1, 2.93), 4.4, .82); k.box((0, D+.05, 2.93), (7.8, .09, .9), 'Blue')
k.quad([(3.8, .08, .1), (-3.8, .08, .1), (-3.8, .08, 2.5), (3.8, .08, 2.5)], 'White')
for i in range(8):
    x = -3.3+i*.94
    for z in (.62, 1.72): k.box((x, .42, z), (.84, .66, 1.04), 'White', .015); k.lathe((x, .755, z), [(.0, .03), (.2, .02), (.24, .0), (.3, .035), (.32, .0)], 'Steel', 24, 'y'); k.lathe((x, .76, z), [(.21, .012), (0, .015)], 'Black', 20, 'y'); k.box((x, .757, z+.42), (.6, .01, .1), 'Black', 0)
for x in (-2, 0, 2): k.box((x, D/2+.2, 2.46), (1.5, .14, .04), 'LampCool', 0)
glass((-2.4, D-.05, 1.27), 2.9, 2.4, mull=2); glass((2.4, D-.05, 1.27), 2.9, 2.4, mull=2); vending(-4.75, .75, 'a') if False else None
# --- machines and a stand-up bar by the last house ----------------------------------
wall(22.4, -16.6, .994, .106, 5.24); 
for i, n in enumerate(('a', 'b', 'a')): vending(2.6-i*1.12, 2.4, n)
block((-1.9, 1.5, 1.2), (3.4, .9, 2.4)); light((-1.9, 2.4, 1.9), WARM, 14, 7); k.box((-1.9, 1.35, 1.5), (3.4, .12, 3.0), 'DarkWood'); k.box((-1.9, 1.44, 1.72), (2.9, .04, 1.0), 'Black', 0); [(k.box((-1.9, 1.52, z), (2.8, .16, .025), 'Wood', .003), goods((-1.9, 1.56, z+.015), 2.7, 6, .31)) for z in (1.28, 1.70)]; [k.box((-3.0+i*.31, 1.475, 2.22), (.13, .006, .26), 'SheetPaper', 0) for i in range(8)]; [k.lathe((-2.9+i*.62, 1.78, 1.03), [(.028, 0), (.036, .11), (.034, .11), (.0, .02)], 'Bottle', 10) for i in range(4)]; k.box((-1.9, 1.75, 1.0), (3.2, .6, .06), 'Wood')
for x in (-3.0, -1.9, -.8): lantern(x, 1.75, 2.3, 'l_izakaya', .95); k.lathe((x, 2.35, 0), [(.16, 0), (.16, .02), (.02, .03), (.02, .66), (.15, .68), (.15, .73), (0, .74)], 'Steel', 14)
# --- projecting signs -------------------------------------------------------------
for x, z, nx, nz, y, name, out in ((28.33, -73.6, .994, .106, 9.8, 'izakaya', 1.75), (28.62, -66.3, .998, .068, 10.6, 'karaoke', 1.35), (28.62, -66.3, .998, .068, 14.2, 'hotel', 1.35), (28.2, -56.2, .998, .068, 9.7, 'dental', .75), (28.2, -56.2, .998, .068, 13.2, 'juku', .75), (28.42, -51.7, .997, .072, 9.6, 'ramen', 1.7), (27.95, -44.0, .997, .072, 9.6, 'yakitori', 1.75), (27.6, -34.3, .995, .102, 9.7, 'cafe', 1.6), (27.4, -30.9, .995, .1, 11.4, 'mahjong', 1.7), (26.4, -21.4, .995, .1, 10.2, 'seitai', 1.7), (22.9, -21.2, .994, .106, 11.2, 'bar', 1.9), (22.0, -11.9, .994, .106, 9.6, 'park', 1.7)):
    wall(x, z, nx, nz, y); vsign(0, 0, name, out)
# --- bus stop ---------------------------------------------------------------------
wall(37.35, -31.5, -.995, -.1, 5.2); k.lathe((0, 0, 0), [(0, 0), (.24, 0), (.22, .1), (.05, .14), (.035, .16)], 'Concrete', 20); k.tube([(0, 0, .1), (0, 0, 2.75)], .032, 'Steel', 12)
for s in (1, -1):
    f = s < 0; X, Y, AW, AH = k.signs['bus_disc']; b, Lq = k.bm('Sign'); c = Vector((s*.03, 0, 2.5)); ring = []
    for i in range(33): a = i/32*math.tau; ring.append((k.M @ (c+Vector((0, math.cos(a)*.33*s, math.sin(a)*.33))), (X+AW*(.5+math.cos(a)*.475), 1-(Y+AH*(.5-math.sin(a)*.475)))))
    ce = (b.verts.new(k.M @ c), (X+AW*.5, 1-(Y+AH*.5))); vs = [(b.verts.new(p), uv) for p, uv in ring[:-1]]
    for i in range(32):
        q = [ce, vs[i], vs[(i+1) % 32]]; fc = b.faces.new([v[0] for v in q])
        for lo, v in zip(fc.loops, q): lo[Lq].uv = v[1]
k.tube([(-.025, 0, 2.5), (.025, 0, 2.5)], .345, 'Steel', 32)
for f in (False, True): k.sign('timetable', ((-.05 if f else .05), 0, 1.45), .5, .84, 'SignSoft', axis='x', flip=f)
k.box((0, 0, 1.45), (.085, .56, .9), 'Alu')
M0 = k.M.copy(); k.M = M0 @ Matrix.Translation((2.6, -.9, 0))  # shelter and bench
light((0, .7, 2.3), COOL, 8, 6); block((0, .5, .24), (2.2, .5, .48))
for x in (-1.6, 1.6): k.tube([(x, 0, 0), (x, 0, 2.45), (x, .25, 2.55), (x, 1.3, 2.62)], .04, 'SteelDark', 12)
k.box((0, .62, 2.64), (3.6, 1.5, .05), 'Glass', .01); k.box((0, .62, 2.6), (3.5, .1, .05), 'LampCool', 0); k.box((0, -.0, 1.3), (3.1, .012, 1.7), 'Glass', 0)
for y in (.35, .5, .65): k.box((0, y, .46), (2.2, .12, .035), 'Wood')
for x in (-.9, .9): k.box((x, .5, .23), (.06, .4, .44), 'SteelDark')
k.M = M0
# --- poles, transformers, wires ------------------------------------------------------
poles = [(28.2, 5.0, -77.4), (29.3, 5.1, -51.0), (28.6, 5.2, -36.1), (27.4, 5.3, -15.0), (27.6, 5.2, -92.0)]; tips = {}
for i, (x, y, z) in enumerate(poles):
    k.frame((x, y, z), (0, 0, 1), (1, 0, 0)); k.tube([(0, 0, 0), (0, 0, 11.6)], [.215, .15], 'Concrete', 18); t = []; block((0, 0, 3), (.4, .4, 6)); light((0, 1.5, 5.7), [1, .82, .6], 30, 14)
    for h, w in ((10.9, 1.1), (10.1, .9), (8.6, .55)):
        k.box((0, .14, h), (.09, .08, .09), 'SteelDark'); k.box((0, .22, h), (.085, w*2, .085), 'Galv', .004) if False else k.box((0, w*.35, h), (.08, w*2, .08), 'Galv', .004)
        for q in (-w*.62, w*.35, w*1.28): k.lathe((0, q, h+.04), [(.03, 0), (.05, .03), (.03, .06), (.055, .09), (.03, .13), (.05, .16), (0, .19)], 'White', 10); t.append((q, h+.22))
    tips[i] = [k.M @ Vector((0, q, h)) for q, h in t]
    if i in (0, 1, 3):
        for s in (-1, 1): k.lathe((s*.42, .1, 8.9), [(0, 0), (.25, 0), (.27, .05), (.27, .82), (.25, .88), (0, .92)], 'Galv', 18); k.box((s*.22, .1, 9.3), (.3, .08, .5), 'SteelDark')
    k.box((0, .27, 2.6), (.3, .16, .5), 'Galv'); k.tube([(.1, .2, 0), (.1, .2, 8.4)], .02, 'Rubber', 6)
    for h in range(5): k.tube([(-.3 if h % 2 else .3, 0, 2.2+h*.45), (0, 0, 2.2+h*.45)], .009, 'Steel', 5)
    k.box((0, .75, 6.05), (.1, 1.3, .06), 'Galv'); k.box((0, 1.5, 6.02), (.2, .52, .09), 'Alu', .02); k.box((0, 1.5, 5.965), (.15, .42, .02), 'LampStreet', 0)
    k.lathe((0, 0, .9), [(.212, 0), (.216, 0), (.214, .9), (.2, .9)], 'Hazard', 18)
k.frame((0,0,0), (1,0,0)); inv = k.M.inverted()
for a, b in ((4, 0), (0, 1), (1, 2), (2, 3)):
    for j in range(9):
        A, B = inv @ tips[a][j], inv @ tips[b][j]; s = .012*(B-A).length+.1*(j % 3)*.5; k.tube([A.lerp(B, t/14)-Vector((0, 0, math.sin(t/14*math.pi)*s*(1 if j < 6 else 2)))for t in range(15)], .011 if j < 6 else .017, 'Cable', 5)
g = lambda *p: G.to_3x3() @ Vector(p)
for i, z in ((0, -80), (1, -53), (2, -38), (3, -18)):  # service drops to the houses
    A = inv @ tips[i][7]
    for dx, dz, dy in ((-3, 2.5, 3.2), (-4, -4, 2.6)): B = g(poles[i][0]+dx, poles[i][1]+dy+4, poles[i][2]+dz); k.tube([A.lerp(B, t/8)-Vector((0, 0, math.sin(t/8*math.pi)*.3)) for t in range(9)], .009, 'Cable', 5)
# --- the arch at start and finish -----------------------------------------------------
k.frame((36, 5.0, -75.2), (1, 0, 0))
for x in (-3.4, 3.4):
    for y in (-.25, .25): k.tube([(x, y, 0), (x, y, 4.6)], .045, 'SteelDark', 10)
    for h in range(6): k.tube([(x, -.25, .4+h*.75), (x, .25, .8+h*.75)], .02, 'SteelDark', 6)
    k.box((x, 0, .08), (.7, .9, .16), 'Concrete')
for y in (-.25, .25):
    for h in (4.05, 4.6): k.tube([(-3.4, y, h), (3.4, y, h)], .04, 'SteelDark', 10)
    for i in range(9): k.tube([(-3.4+i*.755, y, 4.05), (-3.02+i*.755, y, 4.6), (-2.645+i*.755, y, 4.05)], .018, 'SteelDark', 6)
for f in (False, True): k.sign('gate', (0, (-.32 if f else .32), 4.33), 1.5, .8, flip=f)
k.box((0, 0, 4.33), (1.54, .62, .84), 'Black'); light((0, 0, 3.5), WARM, 14, 8)
for i in range(8): x = -2.95+i*.843; lantern(x, 0, 3.5, 'l_izakaya' if i % 2 else 'l_yakitori', 1.0) if abs(x) > .3 else None
# --- cones and barriers beside the first pipe -------------------------------------------
for x, z in ((25.6, 1.9), (26.4, -4.6), (30.4, -9)):
    k.frame((x, 5.36, z), (1,0,0)); k.box((0, 0, .02), (.38, .38, .04), 'Black'); k.lathe((0, 0, .04), [(.14, 0), (.025, .66), (0, .66)], 'Orange', 18); k.lathe((0, 0, .3), [(.0975, 0), (.071, .16)], 'White', 18)
json.dump(dict(solids=SOLIDS, lights=LIGHTS), open(ROOT+'/src/street.json', 'w'), indent=0)
k.export(ROOT+'/work/street_raw.glb')
