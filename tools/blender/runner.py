"""The runner. A detailed figure is built first: jacket and trousers are simulated as real cloth that is a little too long
for the body, so the creases gather where they do on a person. Then colour, relief, occlusion and surface response are
baked onto a light mesh for the game. Bones, proportions and names must not change: the animation depends on them.
usage: python runner.py [preview]"""
import bpy, bmesh, hashlib, math, os, sys, time, numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates, zoom
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); SIZE = 2048; T0 = time.time()
# x left, y back, z up (Blender); the figure faces -y, which becomes +z in the game.
A = math.radians(38); ad = np.array([math.sin(A), 0, -math.cos(A)])
sh = np.array([.185, .01, 1.425]); el = sh+ad*.285; wr = el+np.array([math.sin(A*.85), -.06, -math.cos(A*.85)])*.255; ha = wr+np.array([math.sin(A*.8), -.05, -math.cos(A*.8)])*.16
hp = np.array([.095, .0, .93]); kn = np.array([.105, -.012, .5]); an = np.array([.11, .02, .095]); to = np.array([.118, -.15, .03])
mir = lambda p: p*np.array([-1, 1, 1])
BONES = {'hips': ((0, .005, .95), (0, .005, 1.06), None), 'spine': ((0, .005, 1.06), (0, .01, 1.24), 'hips'), 'chest': ((0, .01, 1.24), (0, .015, 1.46), 'spine'), 'neck': ((0, .015, 1.46), (0, 0, 1.55), 'chest'), 'head': ((0, 0, 1.55), (0, -.01, 1.76), 'neck')}
for s, f in (('L', lambda p: p), ('R', mir)):
    BONES.update({f'upperarm{s}': (f(sh), f(el), 'chest'), f'forearm{s}': (f(el), f(wr), f'upperarm{s}'), f'hand{s}': (f(wr), f(ha), f'forearm{s}'), f'thigh{s}': (f(hp), f(kn), 'hips'), f'shin{s}': (f(kn), f(an), f'thigh{s}'), f'foot{s}': (f(an), f(to), f'shin{s}')})
# --- distance fields, evaluated on a grid that only covers the part ------------------------------------------------
class P:
    """The grid of one part."""
    def __init__(s, lo, hi, h):
        s.lo = np.array(lo, 'f8'); s.h = h; s.n = np.ceil((np.array(hi)-s.lo)/h).astype(int)+1
        s.x, s.y, s.z = (a.astype('f4') for a in np.meshgrid(*[s.lo[i]+np.arange(s.n[i])*h for i in range(3)], indexing='ij')); s.ax = np.abs(s.x)
    def cap(s, a, b, r0, r1, sq=1.0, m=False):
        a, b = np.asarray(a, 'f4'), np.asarray(b, 'f4'); d = b-a; x = s.ax if m else s.x; px, py, pz = x-a[0], (s.y-a[1])/sq, s.z-a[2]; dd = np.array([d[0], d[1]/sq, d[2]]); t = np.clip((px*dd[0]+py*dd[1]+pz*dd[2])/(dd@dd), 0, 1)
        return np.sqrt((px-dd[0]*t)**2+(py-dd[1]*t)**2+(pz-dd[2]*t)**2)-(r0+(r1-r0)*t)
    def ell(s, c, r, m=False): q = np.sqrt((((s.ax if m else s.x)-c[0])/r[0])**2+((s.y-c[1])/r[1])**2+((s.z-c[2])/r[2])**2); return (q-1)*min(r)
    def box(s, c, e, r, m=False):
        q = [np.abs((s.ax if m else s.x)-c[0])-e[0]+r, np.abs(s.y-c[1])-e[1]+r, np.abs(s.z-c[2])-e[2]+r]; return np.sqrt(sum(np.maximum(v, 0)**2 for v in q))+np.minimum(np.maximum(q[0], np.maximum(q[1], q[2])), 0)-r
    def noise(s, sx, sy, sz, seed):
        r = np.random.default_rng(seed); k = [max(4, int(s.n[i]*s.h/v)+3) for i, v in enumerate((sx, sy, sz))]; g = zoom(r.standard_normal(k), [s.n[i]/(k[i]-1)*1.02+.03 for i in range(3)], order=3); return g[:s.n[0], :s.n[1], :s.n[2]].astype('f4')
    def mesh(s, f, name, smooth=2):
        v, t, _, _ = marching_cubes(np.pad(f, 1, constant_values=1), 0, spacing=(s.h,)*3); o = new(name, (v+s.lo-s.h).tolist(), t.tolist())
        if smooth: m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth; apply(o)
        return o
def su(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def cut(a, b, k=.008): return -su(-a, b, k)
def new(name, v, f):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return o
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m; return o
def co(o): a = np.empty(len(o.data.vertices)*3, 'f4'); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def setco(o, a): o.data.vertices.foreach_set('co', np.asarray(a, 'f4').ravel()); o.data.update()
def normals(o): a = np.empty(len(o.data.vertices)*3, 'f4'); o.data.vertices.foreach_get('normal', a) if False else o.data.vertex_normals.foreach_get('vector', a); return a.reshape(-1, 3)
def keep(o, mask):
    """Removes the vertices outside the mask."""
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v, k in zip(b.verts, mask) if not k], context='VERTS'); b.to_mesh(o.data); b.free(); return o
def remesh(o, size): m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = size; m.use_smooth_shade = True; return apply(o)
def select(*obs):
    for o in bpy.context.scene.objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]
def tube(name, pts, r, n=8, close=False):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = max(1, n//4); sp = c.splines.new('POLY'); sp.points.add(len(pts)-1); sp.use_cyclic_u = close
    for q, p in zip(sp.points, pts): q.co = (*p, 1)
    c.use_fill_caps = True; o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); q = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(q)
    for p in m.polygons: p.use_smooth = True
    return q
def smoothstep(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def along(p, a, b): d = b-a; return ((p-a)@d)/(d@d)
def mirrored(p): q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return q
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
# --- cloth ----------------------------------------------------------------------------------------------------------
def simulate(o, body, pin, rest, frames, gravity=.6, thick=.003):
    """Result is kept in work/ and reused as long as nothing that goes in has changed.
    pin: 0..1 per vertex; rest: where the vertices would lie if the garment were spread out, longer than the limb."""
    key = hashlib.md5(co(o).tobytes()+co(body).tobytes()+np.round(pin, 3).tobytes()+np.round(rest, 4).tobytes()+repr((frames, gravity, thick, 2)).encode()).hexdigest()[:12]; keep_ = f'{ROOT}/work/cloth_{o.name}_{key}.npy'
    if os.path.exists(keep_): setco(o, np.load(keep_)); return o
    for n, w in (('pin', pin),):
        g = o.vertex_groups.new(name=n)
        for lv in np.unique(np.round(w, 2)):
            if lv > 0: g.add(np.nonzero(np.round(w, 2) == lv)[0].tolist(), float(lv), 'REPLACE')
    o.shape_key_add(name='Basis'); rk = o.shape_key_add(name='rest'); rk.value = 0; rk.data.foreach_set('co', np.asarray(rest, 'f4').ravel())
    c = body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = thick; body.collision.cloth_friction = 12
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = .25; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = .35; s.tension_damping = s.compression_damping = 8; s.air_damping = 2.5
    s.vertex_group_mass = 'pin'; s.pin_stiffness = 1; s.rest_shape_key = o.data.shape_keys.key_blocks['rest']; s.effector_weights.gravity = gravity
    q = m.collision_settings; q.distance_min = thick; q.collision_quality = 3; q.use_self_collision = True; q.self_distance_min = .003
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_end = frames
    for f in range(1, frames+1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.vertex_groups.clear(); o.data = me; sc.frame_set(1); body.modifiers.clear(); np.save(keep_, co(o)); print(o.name, 'cloth', len(me.vertices), round(time.time()-T0), 's', flush=True); return o
# the body under the clothes, only for the cloth to lie on
g = P((-.6, -.24, .02), (.6, .24, 1.56), .009)
torso = su(g.cap((0, .012, 1.29), (0, .012, 1.41), .147, .136, .73), g.cap((0, .008, .93), (0, .01, 1.22), .143, .145, .78), .07); torso = su(torso, g.cap((.036, .006, .92), (.022, .01, 1.12), .134, .128, .84, True), .05); torso = su(torso, g.cap((.05, .012, 1.43), sh, .058, .062, .95, True), .06)
arms = su(g.cap(sh, el, .062, .050, 1, True), g.cap(el, wr, .050, .038, 1, True), .02); legs = su(g.cap(hp, kn, .088, .064, 1, True), g.cap(kn, an, .064, .049, 1, True), .03); body = g.mesh(su(su(torso, arms, .03), su(legs, g.cap((0, .01, .92), (0, .01, .95), .130, .12, .82), .05), .03), 'body')
# jacket: a boxy shell with set-in sleeves, bloused over an elastic hem and cuffs
g = P((-.56, -.22, .86), (.56, .24, 1.56), .006)
bod = su(g.cap((0, .012, 1.30), (0, .012, 1.405), .157, .147, .74), g.cap((0, .006, 1.0), (0, .01, 1.25), .158, .157, .80), .08); bod = su(bod, g.cap((.036, .006, .92), (.022, .01, 1.12), .146, .138, .84, True), .05); bod = su(bod, g.cap((.06, .012, 1.43), sh, .073, .073, .95, True), .07)
arm = su(g.cap(sh, el, .072, .061, 1, True), g.cap(el, wr, .062, .051, 1, True), .03); neck = g.cap((0, .02, 1.46), (0, .012, 1.56), .083, .083, .95); jacket = remesh(g.mesh(su(su(bod, arm, .03), neck, .03), 'jacket'), .0085)
p = mirrored(co(jacket)); keep(jacket, (p[:, 2] > .915) & (along(p, el, wr) < .965) & (p[:, 2] < 1.525)); p = mirrored(co(jacket)); fa = along(p, el, wr); ua = along(p, sh, el); sleeve = p[:, 0] > .2
pin = np.maximum.reduce([1-smoothstep(.925, .95, p[:, 2]), np.where(sleeve, smoothstep(.90, .95, fa), 0), smoothstep(1.495, 1.515, p[:, 2])]); rest = co(jacket).copy(); sx = np.sign(rest[:, 0]); la = np.linalg.norm(el-sh); lb = np.linalg.norm(wr-el); d2 = (wr-el)/lb; w_ = smoothstep(.17, .24, p[:, 0]); ex = w_*(.10*la*np.clip(ua, 0, 1)+.22*lb*np.clip(fa, 0, 1)); mv = ad[None]*np.minimum(ex, .10*la)[:, None]+d2[None]*np.maximum(ex-.10*la, 0)[:, None]; mv[:, 0] *= sx; rest += mv
rest[:, 2] -= (1-w_)*.13*np.maximum(0, 1.36-p[:, 2]); rest[:, :2] = np.where((w_ < .5)[:, None], rest[:, :2]*1.02, rest[:, :2]); simulate(jacket, body, pin, rest, 34)
# trousers
g = P((-.24, -.17, .11), (.24, .19, 1.06), .006); leg = su(g.cap(hp+np.array([0, .004, 0]), kn, .098, .076, 1, True), g.cap(kn, an+np.array([0, 0, .055]), .077, .062, 1, True), .04); trousers = remesh(g.mesh(su(leg, g.cap((0, .01, .95), (0, .01, 1.04), .135, .13, .84), .05), 'trousers'), .0085)
p = mirrored(co(trousers)); keep(trousers, (p[:, 2] > .135) & (p[:, 2] < .95)); p = mirrored(co(trousers)); pin = np.maximum(1-smoothstep(.15, .175, p[:, 2]), smoothstep(.91, .93, p[:, 2]))
z_ = np.linspace(.1, 1.0, 400); f_ = .07+.16*np.exp(-((z_-.47)/.09)**2)+.24*np.exp(-((z_-.22)/.08)**2)+.08*np.exp(-((z_-.84)/.05)**2); acc = np.cumsum(f_)*(z_[1]-z_[0]); rest = co(trousers).copy(); rest[:, 2] -= acc[-1]-np.interp(p[:, 2], z_, acc)
simulate(trousers, body, pin, rest, 34)
for o, lv in ((jacket, 1), (trousers, 1)):
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 5; m = o.modifiers.new('u', 'SUBSURF'); m.levels = m.render_levels = lv; apply(o)
HI = []  # (object, material) of the detailed figure
def part(o, mat): HI.append((o, mat)); return o
def shell(src, mask, off, name, mat, thick=.0):
    """A strip lying on a garment: the faces inside the mask, lifted off it, with an edge."""
    o = src.copy(); o.data = src.data.copy(); o.name = name; sc.collection.objects.link(o); n = normals(o); setco(o, co(o)+n*off); keep(o, mask)
    if thick: m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = thick; m.offset = -1; apply(o)
    return part(o, mat)
def groove(o, d, width, depth):
    """Seams: pressed in along |d| = 0 with a raised welt beside it."""
    n = normals(o); a = np.abs(d); setco(o, co(o)+n*(-depth*np.exp(-(a/width)**2)+depth*.45*np.exp(-((a-width*2.2)/width)**2))[:, None])
p = co(jacket); q = mirrored(p); front = p[:, 1] < 0
def creases(o, t, ang, amp, freq, seed):
    """Cloth pushed together along a limb: sharp ridges that run round it, slanted and broken up."""
    r_ = np.random.default_rng(seed); a, b, c = r_.uniform(0, math.tau, 3); w = t*freq+.62*np.sin(ang+a)+.30*np.sin(2*ang+b+t*9)+.22*np.sin(t*23+c); v = 1-np.abs(np.sin(w*math.pi)); v = v**1.7-.32; gate = .55+.45*np.sin(ang*1.0+t*31+b); setco(o, co(o)+normals(o)*(amp*v*gate)[:, None])
for side_ in (-1, 1):
    m_ = (p[:, 0]*side_ > .2); t = np.where(ua < .97, ua*.285, .285+np.clip(0, 0, 1)) if False else np.where(along(q, sh, el) < 1, along(q, sh, el)*.285, .285+along(q, el, wr)*.255); c0 = np.where((t < .285)[:, None], sh+(el-sh)*np.clip(t/.285, 0, 1)[:, None], el+(wr-el)*np.clip((t-.285)/.255, 0, 1)[:, None]); d = q-c0; ang = np.arctan2(d[:, 1], d[:, 0]*.79+d[:, 2]*.61)
    creases(jacket, t, ang, np.where(m_, .0042*np.exp(-((t-.29)/.07)**2)+.0044*smoothstep(.33, .47, t)*(1-smoothstep(.505, .525, t))+.0016*smoothstep(.04, .10, t)*(1-smoothstep(.505, .525, t)), 0), 34, 3+side_)
creases(jacket, p[:, 2], np.arctan2(p[:, 1], p[:, 0]), np.where(q[:, 0] < .19, .0038*(1-smoothstep(.98, 1.14, p[:, 2]))*smoothstep(.945, .965, p[:, 2])+.0010, 0), 24, 9)
tq = mirrored(co(trousers))
for side_ in (-1, 1):
    m_ = co(trousers)[:, 0]*side_ > 0; z_ = tq[:, 2]; ang = np.arctan2(tq[:, 1], tq[:, 0]-.105); creases(trousers, z_, ang, np.where(m_, (.0046*np.exp(-((z_-.47)/.07)**2)*(.6+.4*np.sin(ang))+.0050*np.exp(-((z_-.215)/.075)**2)+.0030*np.exp(-((z_-.86)/.05)**2)+.0012)*smoothstep(.150, .175, z_), 0), 25, 14+side_)
a = co(trousers); w_ = smoothstep(.85, .92, a[:, 2]); a[:, 0] *= 1-.13*w_; a[:, 1] = .008+(a[:, 1]-.008)*(1-.16*w_); setco(trousers, a)
p = co(jacket); q = mirrored(p)
# seams: shoulder yoke, arm hole, sleeve and side panels
groove(jacket, np.where(q[:, 0] < .2, (q[:, 2]-1.375-.10*q[:, 0]), 1), .0032, .0035); groove(jacket, along(q, sh, el)*.285-.012+.25*np.abs(q[:, 2]-1.43)*(q[:, 2] < 1.43), .0032, .0035); groove(jacket, np.where((q[:, 2] < 1.33), q[:, 0]-.125, 1), .003, .003)
part(jacket, 'jacket'); part(trousers, 'trousers')
tp = co(trousers); tq = mirrored(tp); groove(trousers, np.where(tq[:, 2] < .92, (tq[:, 0]-.105-.06*(tq[:, 2]-.5)*(tq[:, 2] > .5))+np.where(tq[:, 0] < .1, 1, 0)+np.where(np.abs(tq[:, 1]) > .1, 1, 0), 1), .003, .003); groove(trousers, np.where(tq[:, 1] < .01, tq[:, 2]-.60-.02*np.cos((tq[:, 0]-.1)*30), 1), .003, .003); groove(trousers, np.where(tq[:, 1] < .01, tq[:, 2]-.41, 1), .003, .003); groove(trousers, np.where((tp[:, 1] < 0) & (tp[:, 2] > .84), tp[:, 0], 1), .003, .003)
# elastic: ribbed cuffs and hem
def ribbed(name, ring, h0, h1, axis0, axis1, r, sq=1.0, mat='rib', count=44, bulge=.004):
    """Tube between two points with ribs along it."""
    a, b = np.array(axis0, 'f8'), np.array(axis1, 'f8'); d = (b-a)/np.linalg.norm(b-a); u = np.cross(d, [0, 1, 0]); u /= np.linalg.norm(u); w = np.cross(d, u); V = []; F = []; N = count*6; K = 12
    for j in range(K+1):
        t = j/K
        for i in range(N): an_ = i/N*math.tau; rr = r[0]+(r[1]-r[0])*t+bulge*math.sin(t*math.pi)+.0016*math.cos(i/6*math.tau); rr -= .006*(max(0, .12-t)+max(0, t-.88))/.12; V.append(tuple(a+(b-a)*t+(u*math.cos(an_)+w*math.sin(an_)*sq)*rr))
    for j in range(K):
        for i in range(N): F.append((j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i))
    o = new(name, V, F); b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.recalc_face_normals(b_, faces=b_.faces); b_.to_mesh(o.data); b_.free(); return part(o, mat)
ribbed('hem', None, 0, 0, (0, .008, .893), (0, .008, .950), (.180, .197), .715, count=72, bulge=.004)
for m_ in (lambda v: v, mir): ribbed('cuff', None, 0, 0, m_(wr-(wr-el)*.135), m_(wr+(wr-el)*.05), (.0545, .037), bulge=.002); ribbed('ankle', None, 0, 0, m_(an+np.array([0, .0, .035])), m_(an+np.array([-.001, -.004, .095])), (.046, .060), count=40, bulge=.002)
# zip: tape, teeth and slider; chest and hand pockets with zips; drawstrings
tree = lambda o: BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
J = tree(jacket); TR = tree(trousers)
def on(t, p, d, off):
    h = t.ray_cast(Vector(p), Vector(d)); return None if h[0] is None else np.array(h[0]+h[1]*off if h[1].dot(Vector(d)) < 0 else h[0]-h[1]*off)
line = [on(J, (0, -.4, z), (0, 1, 0), .001) for z in np.linspace(.95, 1.47, 60)]; line = [v for v in line if v is not None]
P0 = np.array(line); P0[:, 0] = 0; k_ = np.ones(9)/9; P0[4:-4, 1] = np.convolve(P0[:, 1], k_, 'valid')
part(tube('ziptape', [tuple(v+np.array([sx, .0015, 0])) for sx in (0,) for v in P0], .007), 'rib')
V, F = [], []
for i, z in enumerate(np.arange(P0[0, 2], P0[-1, 2]-.005, .0042)):
    y = np.interp(z, P0[:, 2], P0[:, 1])-.0068; s_ = .0022 if i % 2 else -.0022; b0 = len(V); V += [(s_*.8+dx*.0029, y+dy*.0016, z+dz*.0013) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]; F += [tuple(b0+q for q in f) for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
part(new('teeth', V, F), 'metal'); y = np.interp(1.43, P0[:, 2], P0[:, 1]); part(tube('pull', [(0, y-.013, 1.432), (0, y-.016, 1.415), (0, y-.014, 1.396)], .0032), 'metal')
for sx in (-1, 1):  # slanted hand pockets with a welt, chest pocket on one side
    L_ = [on(J, (sx*(.085+.045*t), -.4, 1.135-.115*t), (0, 1, 0), .0015) for t in np.linspace(0, 1, 16)]; part(tube('welt', [tuple(v) for v in L_ if v is not None], .0052), 'jacketdark'); part(tube('weltzip', [tuple(v+np.array([-sx*.005, -.003, 0])) for v in L_ if v is not None], .0022), 'metal')
    L_ = [on(J, (sx*(.034+.004*math.sin(t*5)), -.4, 1.475-.17*t), (0, 1, 0), .004) for t in np.linspace(0, 1, 18)]; L_ = [tuple(v) for v in L_ if v is not None]; part(tube('string', L_, .0032), 'cord'); part(tube('tip', L_[-3:], .0046), 'metal')
L_ = [on(J, (x, -.4, 1.315), (0, 1, 0), .0015) for x in np.linspace(.065, .145, 12)]; part(tube('chestzip', [tuple(v) for v in L_ if v is not None], .0045), 'jacketdark')
# reflective bands: distance to the middle of the band, painted while baking
def band(o, d, half): at = o.data.attributes.new('band', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.asarray(half-np.abs(d), 'f4')*1000)
p = co(jacket); q = mirrored(p); arm_ = q[:, 0] > .2; band(jacket, np.where(arm_, along(q, sh, el)*.285-.165, np.where(np.abs(q[:, 0]) > .1, q[:, 2]-1.02, 1)), .009); band(trousers, co(trousers)[:, 2]-.335, .009)
# cargo pockets with flap and button, belt
for sx in (-1, 1):
    g = P((-.03, -.1, -.12), (.05, .1, .12), .0032); f = g.box((0, 0, 0), (.02, .062, .083), .012)+g.noise(.05, .04, .035, 3+sx)*.0016; f = np.where(np.abs(np.abs(g.y)-.022) < .0025, f+.0022, f); f = su(f, g.box((.006, 0, .068), (.02, .067, .026), .008), .003); o = g.mesh(f, 'cargo', 1); a = co(o); a[:, 0] *= sx; c_ = np.array([sx*.172, .004, .70]); h = on(TR, (sx*.4, .004, .70), (-sx, 0, 0), .004); c_[0] = h[0]; lean = (h[0]-on(TR, (sx*.4, .004, .63), (-sx, 0, 0), .004)[0])/.07; a[:, 0] += a[:, 2]*lean; setco(o, a+c_)
    if sx < 0: b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.reverse_faces(b_, faces=b_.faces); b_.to_mesh(o.data); b_.free()
    part(o, 'trousers'); part(tube('button', [(c_[0]+sx*.022, .004, .752), (c_[0]+sx*.029, .004, .752)], .006, 12), 'metal')
# hood: worn up over a cap of dark hair, deep opening with a stitched rim
g = P((-.19, -.19, 1.42), (.19, .22, 1.84), .0042)
outer = su(g.ell((0, .006, 1.668), (.113, .126, .140)), g.ell((0, .035, 1.60), (.106, .100, .13)), .05); outer = su(outer, g.ell((0, .035, 1.485), (.128, .112, .058)), .055); outer = su(outer, g.cap((0, .080, 1.70), (0, .110, 1.59), .045, .05), .06)
hole = su(g.ell((0, -.140, 1.640), (.079, .125, .112)), g.ell((0, -.10, 1.52), (.05, .09, .07)), .03); inner = g.ell((0, -.004, 1.655), (.096, .112, .125)); inner = su(inner, g.cap((0, .0, 1.46), (0, .0, 1.6), .078, .085), .03)
crease = g.noise(.13, .10, .028, 5); fold = (np.abs(crease)-.5)*.0065*(smoothstep(-.06, .08, g.y))*(1-.45*smoothstep(1.66, 1.78, g.z)); fold += g.noise(.05, .05, .05, 8)*.0014
f = cut(cut(outer+fold, inner, .006), hole, .010); d = np.abs(np.abs(g.x)-.036-.02*(1.8-g.z)); f = f-.0016*np.exp(-((d-.006)/.003)**2)*(g.z > 1.56)+.0026*np.exp(-(d/.0028)**2)*(g.z > 1.56); hood = part(g.mesh(f, 'hood', 1), 'jacket')
# rim: a corded tunnel around the opening
g2 = np.array([v for v in co(hood)]); rim = []
for a_ in np.linspace(-.42*math.pi, 1.42*math.pi, 64):
    dirx, dirz = math.cos(a_), math.sin(a_); cx, cz = dirx*.078, 1.642+dirz*.108*(1 if dirz > 0 else 1.15); m_ = (np.abs(g2[:, 0]-cx) < .012) & (np.abs(g2[:, 2]-cz) < .012) & (g2[:, 1] < .04)
    if m_.any(): rim.append((cx, float(np.percentile(g2[m_][:, 1], 3))+.002, cz))
R_ = np.array(rim); 
for i in range(3): R_[1:-1, 1] = (R_[:-2, 1]+R_[1:-1, 1]*2+R_[2:, 1])/4
part(tube('rim', [tuple(v) for v in R_], .0056, 10), 'jacketdark')
# --- head: skull, brow, nose, eyes; a knitted gaiter pulled up over the nose ------------------------------------------
g = P((-.1, -.13, 1.46), (.1, .11, 1.79), .0026)
head = su(g.ell((0, .012, 1.688), (.0745, .092, .092)), g.ell((0, -.028, 1.625), (.056, .066, .078)), .04); head = su(head, g.ell((.034, -.062, 1.640), (.022, .020, .018), True), .022); head = su(head, g.ell((0, -.074, 1.692), (.054, .024, .016)), .020)
head = cut(head, g.ell((.0315, -.101, 1.670), (.0195, .020, .0125), True), .012); head = su(head, g.cap((0, -.088, 1.676), (0, -.109, 1.642), .0068, .0105), .010); head = su(head, g.cap((0, .014, 1.47), (0, .004, 1.6), .054, .053), .03)
for a_, b_, c_, r_ in (((.0195, -.0800, 1.6665), (.0315, -.0835, 1.6752), (.0440, -.0745, 1.6680), .0042), ((.0195, -.0800, 1.6660), (.0315, -.0830, 1.6618), (.0440, -.0745, 1.6672), .0034)): head = su(head, np.minimum(g.cap(a_, b_, r_, r_, 1, True), g.cap(b_, c_, r_, r_*.8, 1, True)), .003)  # lids
head_ = g.mesh(head, 'head', 1); hp_ = co(head_); keep(head_, (hp_[:, 2] > 1.630+.010*np.exp(-(hp_[:, 0]/.018)**2)) & (hp_[:, 1] < .030) & (hp_[:, 2] < 1.745)); part(head_, 'skin')
for sx in (-1, 1): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=.0122, location=(sx*.0315, -.0742, 1.6680)); o = bpy.context.object; bpy.ops.object.transform_apply(location=True); part(o, 'eye'); [setattr(f_, 'use_smooth', True) for f_ in o.data.polygons]
fold = np.sin((g.z+g.y*.25+.010*np.abs(g.noise(.06, .06, .05, 12)))*190)*.0022*smoothstep(1.62, 1.53, g.z)+g.noise(.03, .03, .012, 14)*.0008; mask = np.maximum(head-.0052+fold, np.maximum(g.z-1.6485-.010*np.exp(-(g.x/.018)**2)+(g.y+.08)*.10, 1.475-g.z)); mask = np.maximum(mask, -(head-.0015)); mk = g.mesh(mask, 'mask', 1); from_head = map_coordinates(head, ((co(mk)-g.lo)/g.h).T, order=1); keep(mk, from_head > .0030); part(mk, 'knit')  # only the outside: a thin double skin would not survive the reduction
g = P((-.1, -.13, 1.60), (.1, .12, 1.80), .0032); hair = g.ell((0, .010, 1.700), (.0815, .0985, .0905)); strands = np.sin(g.x*330+np.sin(g.z*40)*2.2+g.noise(.03, .03, .03, 4)*2)*.0016+g.noise(.012, .05, .05, 6)*.0014; fringe = g.z-(1.704+.010*np.sin(g.x*90+1)+.014*np.abs(g.x)/.07); hair = np.maximum(hair+strands, np.where(g.y < -.02, -fringe, -1)); part(g.mesh(hair, 'hair', 1), 'hair')
for sx in (-1, 1): g = P((min(sx*.012, sx*.052), -.108, 1.676), (max(sx*.012, sx*.052), -.06, 1.70), .0013); o = part(g.mesh(np.maximum(g.cap((sx*.0165, -.0965, 1.6855), (sx*.046, -.0815, 1.6875), .0040, .0022), -1)+np.sin(g.x*sx*2600+g.z*1500)*.0004, 'brow', 1), 'hair')
# --- gloves ------------------------------------------------------------------------------------------------------------
fd = (ha-wr)/np.linalg.norm(ha-wr); c_ = wr+fd*.07; g = P(c_-np.array([.085, .1, .105]), c_+np.array([.075, .075, .085]), .0021)
back = np.cross(fd, [0, 1, 0]); back /= np.linalg.norm(back); back = back if back[0] > 0 else -back; W_ = np.cross(back, fd)
q_ = [(g.x-wr[0])*v[0]+(g.y-wr[1])*v[1]+(g.z-wr[2])*v[2] for v in (fd, back, W_)]  # along the hand, out of its back, across it
palm = np.sqrt(((q_[0]-.052)/.046)**2+(q_[1]/.0165)**2+((q_[2])/.040)**2); palm = (palm-1)*.0165; glove = su(g.cap(wr-fd*.035, wr+fd*.015, .031, .030), palm, .02); joints = []
for i, L_ in enumerate((.056, .064, .061, .048)):
    o_ = W_*(.030-i*.020); p0 = wr+fd*.078+o_; curl = -back*(.012+i*.004); p1 = p0+fd*L_*.45+curl*.35; p2 = p0+fd*L_*.80+curl*1.3; p3 = p0+fd*L_*1.02+curl*2.3; r_ = .0100-(i == 3)*.0012
    glove = su(glove, np.minimum(np.minimum(g.cap(p0-fd*.02, p1, r_*1.05, r_), g.cap(p1, p2, r_, r_*.95)), g.cap(p2, p3, r_*.95, r_*.85)), .005); joints += [(p0+back*.0025, .0088), (p1+back*.0025, .0066)]
sg = np.sign(W_[1])*-1; t0 = wr+fd*.022+W_*sg*.026; t1 = wr+fd*.055+W_*sg*.048-back*.008; t2 = wr+fd*.085+W_*sg*.056-back*.016; glove = su(glove, np.minimum(g.cap(t0, t1, .0145, .0115), g.cap(t1, t2, .0115, .0092)), .010)
glove += g.noise(.02, .02, .009, 31)*.0007; glove = np.where((np.abs(q_[0]-.006) < .0022), glove+.002, glove); pads = np.full_like(g.x, 1)
for c0, r_ in joints: pads = np.minimum(pads, g.ell(c0, (r_, r_*1.15, r_)))
for m_ in (False, True):
    for f_, n_, mat in ((glove, 'glove', 'glove'), (np.maximum(pads, glove-.0032), 'pads', 'rubber'), (np.maximum(np.abs(glove-.002)-.0026, np.abs(q_[0]+.010)-.0085), 'strapg', 'webbing')):
        o = g.mesh(f_, n_, 1)
        if m_: a = co(o); a[:, 0] *= -1; setco(o, a); b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.reverse_faces(b_, faces=b_.faces); b_.to_mesh(o.data); b_.free()
        part(o, mat)
# --- shoes: knit upper, overlays, laces, tongue, moulded sole with tread -------------------------------------------------
g = P((.045, -.215, -.004), (.185, .115, .165), .0023); cx = .116-(g.y+.05)*.05; X_ = g.x-cx; toe = smoothstep(-.02, -.18, g.y); 
upper = su(np.maximum(np.sqrt((X_/(.0455-.006*toe))**2+((g.y+.048)/.135)**2+((g.z-.030)/(.074-.026*toe))**2)-1, -1)*.045, g.cap((.111, .032, .06), (.111, .026, .138), .0465, .0475), .035); upper = np.maximum(upper, .024-g.z); upper = np.maximum(upper, g.z-.148+.12*(g.y-.03)); upper = np.maximum(upper, -(g.cap((.111, .028, .10), (.111, .026, .2), .038, .040)))
upper += g.noise(.03, .02, .02, 41)*.0010; over = np.minimum(np.abs(((g.y+.02)*.8+g.z*.6)*1.0-.052)-.010, np.abs(((g.y+.06)*.8+g.z*.6)-.040)-.007); lay = np.minimum(np.minimum(over, -.155-g.y+.0), g.z-.044); lay = np.minimum(lay, .070-g.y); overlay = np.maximum(upper-.0021, np.maximum(lay, g.z-.112)); overlay = np.maximum(overlay, -(upper+.002))
sole = np.maximum(np.maximum(np.sqrt((X_/(.0535-.007*toe))**2+((g.y+.048)/.1465)**2)-1, -1)*.053, np.maximum(g.z-(.034+.012*smoothstep(.02, .09, g.y)-.004*toe+.010*smoothstep(-.14, -.19, g.y)), .001-g.z+.010*smoothstep(-.13, -.2, g.y))); sole = np.where((np.abs(g.z-.021) < .0016), sole+.0018, sole); tread = (np.sin(g.y*190+np.abs(X_)*90) > .35) & (g.z < .0065); sole = np.where(tread, sole+.004, sole); wave = g.z-.021-.0035*np.sin(g.y*70)
for m_ in (False, True):
    for f_, n_, mat in ((upper, 'upper', 'shoe'), (overlay, 'overlay', 'shoetrim'), (np.maximum(sole, wave), 'soleb', 'outsole'), (np.maximum(sole, -wave), 'midsole', 'midsole')):
        o = g.mesh(f_, n_, 1)
        if m_: a = co(o); a[:, 0] *= -1; setco(o, a); b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.reverse_faces(b_, faces=b_.faces); b_.to_mesh(o.data); b_.free()
        part(o, mat)
U = tree(HI[-8][0])
for i in range(6):  # laces
    y0 = -.105+i*.017; L_ = [on(U, (.119-(y0+.05)*.05+x, y0-.1*0+(.008 if x*(1 if i % 2 else -1) > 0 else 0), .3), (0, 0, -1), .0022) for x in np.linspace(-.021, .021, 10)]; L_ = [tuple(v) for v in L_ if v is not None and v[2] > .04]
    if len(L_) > 4: part(tube('lace', L_, .0026), 'cord'); part(tube('lace', [tuple(mir(np.array(v))) for v in L_], .0026), 'cord')
# --- backpack ---------------------------------------------------------------------------------------------------------
g = P((-.16, .08, 1.03), (.16, .32, 1.46), .0036); puff = lambda c, e, r: g.box(c, e, r)
main = puff((0, .183+0, 1.255), (.124, .056, .170), .045); main -= .010*np.exp(-((g.x/.09)**2+((g.z-1.25)/.12)**2))*(g.y > .18); main += g.noise(.09, .09, .045, 21)*.0032+(np.abs(g.noise(.10, .08, .03, 23))-.5)*.0030
pock = puff((0, .243, 1.195), (.098, .024, .088), .022)+g.noise(.05, .05, .035, 25)*.0022; pock -= .006*np.exp(-((g.x/.07)**2+((g.z-1.18)/.06)**2))*(g.y > .24); lid = puff((0, .195, 1.402), (.118, .068, .030), .026)+g.noise(.06, .06, .04, 27)*.0018
side = puff((.127, .185, 1.155), (.014, .040, .070), .013) if False else g.box((.127, .185, 1.155), (.014, .040, .070), .013, True)+g.noise(.04, .03, .03, 29)*.0018
part(g.mesh(np.maximum(main, -(jz := g.box((0, .10, 1.25), (.10, .035, .15), .02))), 'packmain', 1), 'pack'); part(g.mesh(pock, 'packpocket', 1), 'pack'); part(g.mesh(lid, 'packlid', 1), 'packdark'); part(g.mesh(side, 'packside', 1), 'packdark')
loop = lambda w, h, z, y, r=.03: [(sx*(w-r+r*math.cos(a_)), y, z+sz*(h-r)+r*math.sin(a_)*sz) for sx, sz, rng in ((1, 1, (0, 90)), (-1, 1, (90, 0)), (-1, -1, (0, 90)), (1, -1, (90, 0))) for a_ in np.radians(np.linspace(*rng, 7))]
part(tube('piping', loop(.120, .150, 1.24, .236, .04), .0036, close=True), 'webbing'); part(tube('piping', loop(.094, .084, 1.195, .262, .025), .0030, close=True), 'webbing'); part(tube('zipA', [(x, .2675-abs(x)*.03, 1.255) for x in np.linspace(-.082, .082, 14)], .0042), 'webbing'); part(tube('zipB', [(-.070, .270, 1.252), (-.070, .274, 1.235), (-.069, .273, 1.222)], .0030), 'cord')
for sx in (-1, 1):  # compression straps, buckles
    V_ = [(sx*.062, y_, z_) for y_, z_ in ((.262, 1.408), (.270, 1.385), (.262, 1.335), (.258, 1.292), (.266, 1.27))]
    o = tube('lidstrap', V_, .0055); a = co(o); a[:, 0] = sx*.062+(a[:, 0]-sx*.062)*2.0; setco(o, a); part(o, 'webbing'); bpy.ops.mesh.primitive_cube_add(size=1, location=(sx*.062, .270, 1.325)); o = bpy.context.object; o.scale = (.031, .012, .036); bpy.ops.object.transform_apply(); m = o.modifiers.new('b', 'BEVEL'); m.width = .004; m.segments = 3; apply(o); part(o, 'plastic')
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .2685, 1.175)); o = bpy.context.object; o.scale = (.052, .004, .020); bpy.ops.object.transform_apply(); part(o, 'reflect')
part(tube('handle', [(-.04, .165, 1.425), (-.035, .160, 1.448), (0, .158, 1.455), (.035, .160, 1.448), (.04, .165, 1.425)], .006), 'webbing')
# shoulder straps: padded, lying on the jacket from the top of the pack round the front to its foot
def ribbon(name, pts, nrm, w, t, mat):
    """Padded strap: flat rounded section swept along points that lie on the jacket."""
    Q = np.array(pts); N_ = np.array(nrm); K = 20; V = []; F = []
    for i in range(len(Q)):
        d = Q[min(i+1, len(Q)-1)]-Q[max(i-1, 0)]; d /= np.linalg.norm(d); n = N_[i]-d*(N_[i]@d); n /= np.linalg.norm(n); u = np.cross(d, n); taper = min(1, .35+.65*min(i, len(Q)-1-i)/3)
        for k in range(K): c, s_ = math.cos(k/K*math.tau), math.sin(k/K*math.tau); V.append(tuple(Q[i]+u*w*np.sign(c)*abs(c)**.45*(.8+.2*taper)+n*t*np.sign(s_)*abs(s_)**.7*taper))
    for i in range(len(Q)-1):
        for k in range(K): F.append((i*K+k, i*K+(k+1) % K, (i+1)*K+(k+1) % K, (i+1)*K+k))
    F += [tuple(range(K)), tuple((len(Q)-1)*K+k for k in range(K))[::-1]]; o = new(name, V, F); b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.recalc_face_normals(b_, faces=b_.faces); b_.to_mesh(o.data); b_.free(); return part(o, mat)
for sx in (-1, 1):
    way = [((sx*.108, y_, 1.6), (0, 0, -1)) for y_ in np.linspace(.115, -.03, 9)]+[((sx*(.106+.07*max(0, 1.40-z_)*(.6+1.2*max(0, 1.40-z_))), -.5, z_), (0, 1, 0)) for z_ in np.linspace(1.395, 1.115, 18)]+[((sx*.5, y_, z_), (-sx, 0, 0)) for y_, z_ in zip(np.linspace(-.055, .125, 9), np.linspace(1.095, 1.075, 9))]
    pts = []; nr = []
    for a_, d_ in way:
        h = J.ray_cast(Vector(a_), Vector(d_))
        if h[0] is None or (abs(d_[0]) > 0 and abs(h[0].x) > .2): continue
        n_ = np.array(h[1]); n_ = n_ if n_@np.array(d_) < 0 else -n_; pts.append(np.array(h[0])); nr.append(n_)
    pts = np.array(pts); nr = np.array(nr)
    for _ in range(6): pts[1:-1] = (pts[:-2]+pts[1:-1]*2+pts[2:])/4; nr[1:-1] = (nr[:-2]+nr[1:-1]*2+nr[2:])/4
    nr /= np.linalg.norm(nr, axis=1)[:, None]; t_ = np.linspace(0, 1, 70); idx = t_*(len(pts)-1); it = lambda a_: np.stack([np.interp(idx, np.arange(len(a_)), a_[:, i]) for i in range(3)], 1); pts = it(pts); nr = it(nr); pts += nr*.0095
    for _ in range(4):  # never inside the jacket, and still smooth
        for i in range(len(pts)):
            h = J.find_nearest(Vector(pts[i])); d = (pts[i]-np.array(h[0]))@np.array(h[1])
            if d < .0115: pts[i] += np.array(h[1])*(.0115-d)
        pts[1:-1] = (pts[:-2]+pts[1:-1]*2+pts[2:])/4
    ribbon('straps', pts[:46], nr[:46], .0245, .0075, 'strap'); ribbon('strapweb', (pts+nr*.0042)[10:], nr[10:], .0105, .0042, 'webbing'); z0 = pts[44]+nr[44]*.004
    ribbon('strapbuckle', [z0+(pts[46]-pts[42])*k_ for k_ in np.linspace(-.6, .6, 6)], [nr[44]]*6, .0165, .0065, 'plastic')
L_ = [on(J, (x, -.4, 1.302), (0, 1, 0), .013) for x in np.linspace(-.098, .098, 20)]; part(tube('sternum', [tuple(v) for v in L_ if v is not None], .0052), 'webbing'); y = on(J, (0, -.4, 1.302), (0, 1, 0), .016)[1]; bpy.ops.mesh.primitive_cube_add(size=1, location=(0, y, 1.302)); o = bpy.context.object; o.scale = (.040, .011, .021); bpy.ops.object.transform_apply(); m = o.modifiers.new('b', 'BEVEL'); m.width = .003; m.segments = 2; apply(o); part(o, 'plastic')
bpy.data.objects.remove(body); print('detailed parts', len(HI), sum(len(o.data.polygons) for o, _ in HI), 'faces', round(time.time()-T0), 's', flush=True)
if 'preview' in sys.argv: exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'work', 'runner_view.py')).read()); sys.exit()
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'runner_bake.py')).read())
