"""Modular building kit: one wall cell (a bay, one storey high) per module, in a near and a far version.
Modules are drawn 3 x 3 m. Every vertex also stores what it is attached to: (ax, ay) in -1..1 says how it moves
when a cell is stretched to the bay width and storey height of a real wall, so frames keep their thickness."""
import bpy, os, math
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); H = 1.5
WALL, FRAME, GLASS, RAIL, CONC, SHUT, DOOR, PIPE, FROST, UNIT, DARK, LAMP, LOGGIA, CANOPY = range(14)
E = (-1, 0); W = (1, 0)
class Cell:
    def __init__(s): s.v = []; s.f = []
    def quad(s, pts, part):
        """pts: ((ax, ox), (ay, oy), z), counter-clockwise seen from the front."""
        i = len(s.v)
        for x, y, z in pts: s.v.append(((x[0]*H+x[1], y[0]*H+y[1], z), (x[0], y[0], part)))
        s.f.append(tuple(range(i, i+len(pts))))
    def rect(s, x0, x1, y0, y1, z, part): s.quad([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], part)
    def box(s, x0, x1, y0, y1, z0, z1, part, sides='lrtb'):
        s.rect(x0, x1, y0, y1, z1, part)
        if 'l' in sides: s.quad([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], part)
        if 'r' in sides: s.quad([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], part)
        if 't' in sides: s.quad([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], part)
        if 'b' in sides: s.quad([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], part)
    def hole(s, x0, x1, y0, y1, d, part=WALL, reveal=None):
        """The wall around an opening and the four sides of the recess."""
        r = WALL if reveal is None else reveal
        s.rect(E, W, E, y0, 0, part); s.rect(E, W, y1, W, 0, part); s.rect(E, x0, y0, y1, 0, part); s.rect(x1, W, y0, y1, 0, part)
        s.quad([(x0, y0, 0), (x0, y0, -d), (x0, y1, -d), (x0, y1, 0)], r)
        s.quad([(x1, y0, -d), (x1, y0, 0), (x1, y1, 0), (x1, y1, -d)], r); s.quad([(x0, y0, 0), (x1, y0, 0), (x1, y0, -d), (x0, y0, -d)], r); s.quad([(x0, y1, -d), (x1, y1, -d), (x1, y1, 0), (x0, y1, 0)], r)
    def tube(s, x, y0, y1, z, r, part, n=6):
        for i in range(n):
            a, b = i/n*math.tau, (i+1)/n*math.tau; p = lambda t, y: ((x[0], x[1]+math.cos(t)*r), y, z+math.sin(t)*r); s.quad([p(b, y0), p(a, y0), p(a, y1), p(b, y1)], part)
    def bar(s, x0, x1, y, z, r, part): s.box(x0, x1, (y[0], y[1]-r), (y[0], y[1]+r), z-r, z+r, part, 'tb')
def o(p, d): return (p[0], p[1]+d)
def mid(p, q, t): return (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
def frame(c, x0, x1, y0, y1, d, hi, panes=2, w=.045, transom=None, slide=True, glass=GLASS):
    """Aluminium window set at depth d: outer frame, sashes on two tracks, glass behind them."""
    z = -d
    if not hi:
        c.rect(x0, x1, y0, y1, z, glass)
        for i in range(1, panes): m = mid(x0, x1, i/panes); c.rect(o(m, -.03), o(m, .03), y0, y1, z+.03, FRAME)
        if transom: t = mid(y0, y1, transom); c.rect(x0, x1, o(t, -.02), o(t, .02), z+.03, FRAME)
        return
    c.box(x0, o(x0, w), y0, y1, z-.02, z+.05, FRAME, 'r'); c.box(o(x1, -w), x1, y0, y1, z-.02, z+.05, FRAME, 'l'); c.box(o(x0, w), o(x1, -w), y0, o(y0, w), z-.02, z+.05, FRAME, 't'); c.box(o(x0, w), o(x1, -w), o(y1, -w), y1, z-.02, z+.05, FRAME, 'b')
    a, b, lo, up = o(x0, w), o(x1, -w), o(y0, w), o(y1, -w)
    for i in range(panes):
        p, q = mid(a, b, i/panes), mid(a, b, (i+1)/panes); k = (.018 if i % 2 else 0) if slide else 0; s = .032
        if slide and i: p = o(p, -.03)
        c.rect(o(p, s), o(q, -s), o(lo, s), o(up, -s), z-.012-k, glass)
        for x in ((p, o(p, s)), (o(q, -s), q)): c.box(x[0], x[1], lo, up, z-.02-k, z+.018-k, FRAME, 'lr')
        c.box(o(p, s), o(q, -s), lo, o(lo, s+.02), z-.02-k, z+.018-k, FRAME, 't'); c.box(o(p, s), o(q, -s), o(up, -s), up, z-.02-k, z+.018-k, FRAME, 'b')
    if transom: t = mid(lo, up, transom); c.box(a, b, o(t, -.018), o(t, .018), z-.01, z+.022, FRAME, 'tb')
def sill(c, x0, x1, y0, part=FRAME): c.box(o(x0, -.03), o(x1, .03), o(y0, -.035), y0, -.1, .045, part)
def grille(c, x0, x1, y0, y1, n, z=.06):
    c.bar(o(x0, -.02), o(x1, .02), o(y0, .04), z, .012, RAIL); c.bar(o(x0, -.02), o(x1, .02), o(y1, -.04), z, .012, RAIL)
    for i in range(n+1): x = mid(o(x0, .01), o(x1, -.01), i/n); c.box(o(x, -.008), o(x, .008), y0, y1, z-.012, z+.012, RAIL, 'lr')
def hood(c, x, y):  # vent cap
    n = 8; r = .085
    for i in range(n): a, b = i/n*math.tau, (i+1)/n*math.tau; P = lambda t, z: ((x[0], x[1]+math.cos(t)*r), (y[0], y[1]+math.sin(t)*r), z); c.quad([P(a, 0), P(a, .07), P(b, .07), P(b, 0)][::-1], UNIT); c.quad([(x, y, .09), P(a, .07), P(b, .07)], UNIT)
def outdoor(c, x, y, z0=.02, stand=True):  # air conditioner on wall brackets with its pipe duct
    c.box(o(x, -.4), o(x, .4), y, o(y, .56), z0+.04, z0+.32, UNIT, 'lrtb'); n = 14; R = .21; X = o(x, -.1); Y = o(y, .28)
    for i in range(n): a, b = i/n*math.tau, (i+1)/n*math.tau; P = lambda t, r: ((X[0], X[1]+math.cos(t)*r), (Y[0], Y[1]+math.sin(t)*r), z0+.324); c.quad([(X, Y, z0+.323), P(a, R), P(b, R)], DARK)
    for i in range(5): h = o(y, .1+i*.09); c.box(o(X, -.21), o(X, .21), o(h, -.005), o(h, .005), z0+.32, z0+.335, UNIT, 'tb')
    if stand:
        for q in (-.3, .3): c.box(o(x, q-.02), o(x, q+.02), o(y, -.04), y, 0, z0+.33, RAIL, 'lrb'); c.box(o(x, q-.02), o(x, q+.02), o(y, -.3), y, 0, .03, RAIL, 'lrb')
    c.box(o(x, .46), o(x, .53), o(y, .1), o(y, 1.0), 0, .06, UNIT, 'lrt'); c.box(o(x, .4), o(x, .53), o(y, .08), o(y, .15), 0, .06, UNIT, 'lrtb')
M = {}
def module(f): M[f.__name__] = f; return f
@module
def blank(c, hi): c.rect(E, W, E, W, 0, WALL)
@module
def blank_unit(c, hi):
    c.rect(E, W, E, W, 0, WALL); outdoor(c, (.1, 0), (-1, .75)) if hi else c.box((.1, -.4), (.1, .4), (-1, .75), (-1, 1.3), 0, .34, UNIT)
    if hi: hood(c, (-.45, 0), (1, -.5))
@module
def pipe(c, hi):  # rain pipe along the left edge of a wall, one per storey
    c.rect(E, W, E, W, 0, WALL); x = (-1, .16)
    if hi:
        c.tube(x, E, W, .065, .038, PIPE)
        for y in ((-1, .5), (1, -.6)): c.box(o(x, -.05), o(x, .05), o(y, -.015), o(y, .015), 0, .11, RAIL, 'lrtb')
        hood(c, (.35, 0), (1, -.55))
    else: c.box(o(x, -.035), o(x, .035), E, W, 0, .1, PIPE, 'lr')
@module
def slide(c, hi):  # the usual two-leaf window with a roller shutter box above
    x0, x1, y0, y1 = (-.56, 0), (.56, 0), (-.30, 0), (.52, 0); c.hole(x0, x1, y0, y1, .11); frame(c, x0, x1, y0, y1, .09, hi)
    if hi: sill(c, x0, x1, y0); c.box(o(x0, -.05), o(x1, .05), y1, o(y1, .2), 0, .13, SHUT); c.box(o(x0, -.05), x0, y0, y1, 0, .05, FRAME, 'lr'); c.box(x1, o(x1, .05), y0, y1, 0, .05, FRAME, 'lr')
    else: c.box(o(x0, -.05), o(x1, .05), y1, o(y1, .2), 0, .13, SHUT, 'b')
@module
def closed(c, hi):  # the same window with its shutter down
    x0, x1, y0, y1 = (-.56, 0), (.56, 0), (-.30, 0), (.52, 0); c.hole(x0, x1, y0, y1, .05); c.rect(x0, x1, y0, y1, -.04, SHUT); c.box(o(x0, -.05), o(x1, .05), y1, o(y1, .2), 0, .13, SHUT, 'lrtb' if hi else 'b')
    if hi: sill(c, x0, x1, y0); c.box(o(x0, -.05), x0, y0, y1, -.04, .05, FRAME, 'lr'); c.box(x1, o(x1, .05), y0, y1, -.04, .05, FRAME, 'lr')
@module
def small(c, hi):  # bathroom window: frosted, barred, with a vent beside it
    x0, x1, y0, y1 = (-.05, -.36), (-.05, .36), (.1, -.25), (.1, .42); c.hole(x0, x1, y0, y1, .1); frame(c, x0, x1, y0, y1, .08, hi, glass=FROST)
    if hi: sill(c, x0, x1, y0); grille(c, x0, x1, y0, y1, 7); hood(c, (.55, 0), (.1, .3))
@module
def tall(c, hi):  # floor-length window behind a steel guard rail
    x0, x1, y0, y1 = (-.54, 0), (.54, 0), (-.82, 0), (.5, 0); c.hole(x0, x1, y0, y1, .12); frame(c, x0, x1, y0, y1, .1, hi)
    if hi:
        z = .26; a, b = o(x0, -.08), o(x1, .08); lo, up = o(y0, -.02), o(y0, 1.05); c.box(a, b, o(lo, -.05), lo, 0, z+.03, CONC); c.bar(a, b, up, z, .02, RAIL); c.bar(a, b, o(lo, .1), z, .014, RAIL)
        for i in range(12): x = mid(a, b, i/11); c.box(o(x, -.009), o(x, .009), lo, up, z-.009, z+.009, RAIL, 'lr')
        for x in (a, b): c.box(o(x, -.015), o(x, .015), o(up, -.02), o(up, .02), 0, z, RAIL, 'lrtb')
    else:
        c.box(o(x0, -.08), o(x1, .08), o(y0, -.07), o(y0, -.02), 0, .29, CONC); c.bar(o(x0, -.08), o(x1, .08), o(y0, 1.05), .26, .02, RAIL)
@module
def patio(c, hi):  # floor-length sliding window behind a balcony that is already there
    x0, x1, y0, y1 = (-.6, 0), (.6, 0), (-1, .1), (.5, 0); c.hole(x0, x1, y0, y1, .11); frame(c, x0, x1, y0, y1, .09, hi)
@module
def strip(c, hi):  # office band window
    x0, x1, y0, y1 = (-1, .06), (1, -.06), (-.42, 0), (.6, 0); c.hole(x0, x1, y0, y1, .14); frame(c, x0, x1, y0, y1, .11, hi, panes=2, w=.05, slide=False)
    if hi: sill(c, x0, x1, y0)
@module
def punch(c, hi):  # fixed window with a vent light, hotels and offices
    x0, x1, y0, y1 = (-.6, 0), (.6, 0), (-.5, 0), (.58, 0); c.hole(x0, x1, y0, y1, .2); frame(c, x0, x1, y0, y1, .17, hi, panes=2, slide=False, transom=.27)
    if hi: sill(c, x0, x1, y0, CONC)
@module
def curtain(c, hi):  # curtain wall
    z = -.03; c.rect(E, W, (-.46, 0), W, z, GLASS); c.rect(E, W, E, (-.46, 0), z, FROST)
    for x in ((-1, .03), (0, 0), (1, -.03)): c.box(o(x, -.03), o(x, .03), E, W, z, .07 if hi else .05, FRAME, 'lr')
    for y in ((-1, .03), (-.46, 0)): c.box(E, W, o(y, -.03), o(y, .03), z, .04, FRAME, 'tb' if hi else '')
@module
def loggia(c, hi):  # apartment balcony set into the building
    d = 1.15; a, b = (-1, .07), (1, -.07); y0, y1 = (-1, 1.08), (1, -.22); fl = (-1, .06)
    c.rect(E, W, E, y0, 0, WALL); c.rect(E, W, y1, W, 0, WALL); c.rect(E, a, y0, y1, 0, WALL); c.rect(b, W, y0, y1, 0, WALL)
    c.quad([(a, y1, -d), (b, y1, -d), (b, y1, 0), (a, y1, 0)], LOGGIA); c.quad([(a, fl, -.12), (b, fl, -.12), (b, fl, -d), (a, fl, -d)], CONC); c.quad([(a, fl, -d), (a, y1, -d), (a, y1, 0), (a, fl, 0)][::-1], LOGGIA); c.quad([(b, fl, 0), (b, y1, 0), (b, y1, -d), (b, fl, -d)][::-1], LOGGIA)
    c.quad([(a, y0, 0), (b, y0, 0), (b, y0, -.12), (a, y0, -.12)], CONC); c.quad([(b, fl, -.12), (a, fl, -.12), (a, y0, -.12), (b, y0, -.12)], LOGGIA)
    wx0, wx1, wy1 = (-.72, 0), (.42, 0), (1, -.62); z = -d; c.rect(a, wx0, fl, y1, z, LOGGIA); c.rect(wx1, b, fl, y1, z, LOGGIA); c.rect(wx0, wx1, wy1, y1, z, LOGGIA); frame(c, wx0, wx1, fl, wy1, d+.02, hi)
    if hi:
        c.bar(a, b, o(y0, .16), -.06, .022, RAIL)
        for t in (.06, .5, .94): x = mid(a, b, t); c.box(o(x, -.012), o(x, .012), y0, o(y0, .16), -.072, -.048, RAIL, 'lr')
        outdoor(c, (.7, -.05), (-1, .1), z0=-.62, stand=False); c.bar(a, b, o(y1, -.32), -.45, .014, FRAME)
@module
def shutter(c, hi):  # closed shop: roller shutter with its box and a letter slot
    x0, x1, y0, y1 = (-1, .16), (1, -.16), E, (1, -.62); c.rect(E, W, y1, W, 0, WALL); c.rect(E, x0, E, y1, 0, WALL); c.rect(x1, W, E, y1, 0, WALL); d = .1
    c.quad([(x0, y0, -d), (x0, y1, -d), (x0, y1, 0), (x0, y0, 0)], WALL); c.quad([(x1, y0, 0), (x1, y1, 0), (x1, y1, -d), (x1, y0, -d)], WALL); c.quad([(x0, y1, -d), (x1, y1, -d), (x1, y1, 0), (x0, y1, 0)], WALL); c.rect(x0, x1, y0, y1, -d, SHUT)
    if hi: c.box(x0, x1, y0, o(y0, .09), -d, -d+.05, FRAME, 't'); c.box(x0, o(x0, .05), y0, y1, -d, -.02, FRAME, 'r'); c.box(o(x1, -.05), x1, y0, y1, -d, -.02, FRAME, 'l'); c.box(o(x0, -.05), o(x1, .05), y1, o(y1, .3), 0, .16, SHUT); c.box((0, -.14), (0, .14), (-.1, -.03), (-.1, .03), -d, -d+.02, DARK, '')
@module
def shop(c, hi):  # glazed shop front, sliding door on the right, awning above
    x0, x1, y0, y1 = (-1, .14), (1, -.14), (-1, .1), (1, -.72); c.hole(x0, x1, y0, y1, .16, reveal=FRAME); m = (.2, 0)
    if hi:
        frame(c, x0, m, o(y0, .32), y1, .13, True, panes=1, slide=False); c.box(x0, m, y0, o(y0, .32), -.16, -.08, FRAME, 't'); frame(c, m, x1, y0, y1, .13, True, panes=1, slide=False, w=.055); c.box(o(m, .12), o(m, .15), (-.35, 0), (-.05, 0), -.13, -.07, RAIL)
        a, b = o(x0, -.06), o(x1, .06); y = o(y1, .34); c.quad([(a, o(y, -.3), .62), (b, o(y, -.3), .62), (b, y, .02), (a, y, .02)], CANOPY); c.quad([(b, o(y, -.3), .62), (a, o(y, -.3), .62), (a, o(y, -.44), .62), (b, o(y, -.44), .62)][::-1], CANOPY); c.quad([(a, y, .0), (b, y, .0), (b, o(y, -.31), .6), (a, o(y, -.31), .6)], CANOPY)
    else: c.rect(x0, x1, y0, y1, -.13, GLASS); c.rect(o(m, -.03), o(m, .03), y0, y1, -.1, FRAME); y = o(y1, .34); c.quad([(x0, o(y, -.3), .62), (x1, o(y, -.3), .62), (x1, y, .02), (x0, y, .02)], CANOPY)
@module
def door(c, hi):  # house entrance: door, side light, canopy, lamp, letter box, step
    x0, x1, y0, y1 = (-.1, -.56), (-.1, .56), E, (-1, 2.2); d = .16; c.rect(E, W, y1, W, 0, WALL); c.rect(E, x0, E, y1, 0, WALL); c.rect(x1, W, E, y1, 0, WALL)
    c.quad([(x0, y0, -d), (x0, y1, -d), (x0, y1, 0), (x0, y0, 0)], WALL); c.quad([(x1, y0, 0), (x1, y1, 0), (x1, y1, -d), (x1, y0, -d)], WALL); c.quad([(x0, y1, -d), (x1, y1, -d), (x1, y1, 0), (x0, y1, 0)], WALL)
    s = o(x1, -.26); c.rect(x0, s, y0, y1, -d+.02, DOOR); c.rect(s, x1, y0, y1, -d+.01, FROST)
    if hi:
        c.box(o(s, -.025), o(s, .025), y0, y1, -d, -d+.06, FRAME, 'lr'); c.box(x0, o(x0, .04), y0, y1, -d, -d+.06, FRAME, 'r'); c.box(o(s, -.12), o(s, -.09), (-1, .85), (-1, 1.35), -d, -d+.07, RAIL); c.box(o(x0, .14), o(x0, .2), (-1, .35), (-1, 1.95), -d, -d+.025, FROST, '')
        c.box(o(x0, -.15), o(x1, .15), o(y1, .1), o(y1, .17), 0, .7, CONC); c.box(o(x0, -.15), o(x1, .15), E, (-1, .0), 0, .01, CONC, ''); c.box(o(x1, .16), o(x1, .27), (-1, 1.72), (-1, 1.9), 0, .1, LAMP); c.box(o(x1, .14), o(x1, .44), (-1, 1.02), (-1, 1.3), 0, .13, UNIT); c.box(o(x1, .18), o(x1, .27), (-1, 1.42), (-1, 1.54), 0, .03, DARK)
    else: c.box(o(x0, -.15), o(x1, .15), o(y1, .1), o(y1, .17), 0, .7, CONC)
@module
def lobby(c, hi):  # office entrance
    x0, x1, y0, y1 = (-1, .1), (1, -.1), (-1, .04), (1, -.45); c.hole(x0, x1, y0, y1, .3, reveal=CONC); frame(c, x0, x1, y0, y1, .26, hi, panes=2, slide=False, w=.06, transom=.72)
@module
def factory(c, hi):  # profiled steel sheet with a high window
    x0, x1, y0, y1 = (-.8, 0), (.8, 0), (.1, 0), (.55, 0); c.hole(x0, x1, y0, y1, .08); frame(c, x0, x1, y0, y1, .06, hi, panes=4 if hi else 2, slide=False)
bpy.ops.wm.read_factory_settings(use_empty=True); total = [0, 0]
for name, fn in M.items():
    for lod in (0, 1):
        c = Cell(); fn(c, lod == 0); me = bpy.data.meshes.new(f'{name}_{lod}'); me.from_pydata([p for p, _ in c.v], [], c.f); at = me.attributes.new('_CELL', 'FLOAT_VECTOR', 'POINT')
        for i, (_, q) in enumerate(c.v): at.data[i].vector = q
        me.update(); ob = bpy.data.objects.new(f'{name}_{lod}', me); bpy.context.scene.collection.objects.link(ob); n = sum(len(f)-2 for f in c.f); total[lod] += n; print(name, lod, n)
bpy.ops.export_scene.gltf(filepath=ROOT+'/work/walls_raw.glb', export_format='GLB', export_yup=False, export_animations=False, export_attributes=True, export_materials='NONE'); print('near', total[0], 'far', total[1])
