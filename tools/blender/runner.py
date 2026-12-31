"""The runner: clothes modelled as distance fields, meshed, reduced and skinned in Blender."""
import bpy, bmesh, math, os, sys, numpy as np
from skimage.measure import marching_cubes
from mathutils import Vector
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
# x left, y back, z up (Blender); the figure faces -y, which becomes +z in the game.
A = math.radians(38); ad = np.array([math.sin(A), 0, -math.cos(A)])
sh = np.array([.185, .01, 1.425]); el = sh+ad*.285; wr = el+np.array([math.sin(A*.85), -.06, -math.cos(A*.85)])*.255; ha = wr+np.array([math.sin(A*.8), -.05, -math.cos(A*.8)])*.16
hp = np.array([.095, .0, .93]); kn = np.array([.105, -.012, .5]); an = np.array([.11, .02, .095]); to = np.array([.118, -.15, .03])
mir = lambda p: p*np.array([-1, 1, 1])
BONES = {'hips': ((0, .005, .95), (0, .005, 1.06), None), 'spine': ((0, .005, 1.06), (0, .01, 1.24), 'hips'), 'chest': ((0, .01, 1.24), (0, .015, 1.46), 'spine'), 'neck': ((0, .015, 1.46), (0, 0, 1.55), 'chest'), 'head': ((0, 0, 1.55), (0, -.01, 1.76), 'neck')}
for s, f in (('L', lambda p: p), ('R', mir)):
    BONES.update({f'upperarm{s}': (f(sh), f(el), 'chest'), f'forearm{s}': (f(el), f(wr), f'upperarm{s}'), f'hand{s}': (f(wr), f(ha), f'forearm{s}'), f'thigh{s}': (f(hp), f(kn), 'hips'), f'shin{s}': (f(kn), f(an), f'thigh{s}'), f'foot{s}': (f(an), f(to), f'shin{s}')})
H = .0065; lo = np.array([-.62, -.36, -.01]); hi = np.array([.62, .36, 1.84]); n = ((hi-lo)/H).astype(int)
X, Y, Z = np.meshgrid(*[lo[i]+np.arange(n[i])*H for i in range(3)], indexing='ij', sparse=False); X = X.astype('f4'); Y = Y.astype('f4'); Z = Z.astype('f4'); AX = np.abs(X)
def cap(a, b, r0, r1, sq=1.0, x=AX):
    """Tapered capsule; sq squashes it front to back."""
    a, b = np.asarray(a, 'f4'), np.asarray(b, 'f4'); d = b-a; px, py, pz = x-a[0], (Y-a[1])/sq, Z-a[2]; dd = np.array([d[0], d[1]/sq, d[2]]); t = np.clip((px*dd[0]+py*dd[1]+pz*dd[2])/(dd@dd), 0, 1)
    return np.sqrt((px-dd[0]*t)**2+(py-dd[1]*t)**2+(pz-dd[2]*t)**2)-(r0+(r1-r0)*t)
def ell(c, r, x=X): q = np.sqrt(((x-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2); return (q-1)*min(r)
def rbox(c, s, r, x=X):
    q = [np.abs(x-c[0])-s[0]+r, np.abs(Y-c[1])-s[1]+r, np.abs(Z-c[2])-s[2]+r]; return np.sqrt(sum(np.maximum(v, 0)**2 for v in q))+np.minimum(np.maximum(q[0], np.maximum(q[1], q[2])), 0)-r
def su(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def cut(a, b, k=.01): return -su(-a, -b, k)
def noise3(sx, sy, sz, seed):
    from scipy.ndimage import zoom
    r = np.random.default_rng(seed); s = [max(4, int((hi[i]-lo[i])/v)+3) for i, v in enumerate((sx, sy, sz))]; g = zoom(r.standard_normal(s), [n[i]/(s[i]-1)*1.02+.02 for i in range(3)], order=3); return g[:n[0], :n[1], :n[2]].astype('f4')
def folds(f, centres, amp):
    """Creases gather where the cloth bends."""
    w = np.full_like(X, .28)
    for c, r in centres: w += np.exp(-((AX-c[0])**2+(Y-c[1])**2+(Z-c[2])**2)/(2*r*r))
    a = noise3(.10, .09, .032, 5); b = noise3(.06, .06, .05, 9); return f+(np.abs(a)-.55)*amp*w+b*amp*.3*w
# jacket
body = su(cap((0, .012, 1.30), (0, .012, 1.40), .155, .15, .74, X), cap((0, .008, 1.0), (0, .01, 1.25), .148, .152, .78, X), .08)
body = su(body, cap((.06, .012, 1.425), sh, .075, .075, .95), .07); arm = su(cap(sh, el, .073, .058), cap(el, wr, .06, .047), .03); jacket = su(body, arm, .035)
hem = rbox((0, .008, .925), (.182, .142, .045), .044); hem = su(hem, cap((0, .008, .95), (0, .01, 1.1), .165, .15, .8, X), .03); jacket = su(jacket, hem, .03); jacket = su(jacket, cap(wr-(wr-el)*.10, wr, .05, .049), .008)
hood = np.maximum(ell((0, .012, 1.655), (.122, .142, .158)), -ell((0, -.115, 1.632), (.082, .115, .108))); hood = np.maximum(hood, -ell((0, -.012, 1.64), (.1, .112, .13))); hood = su(hood, np.maximum(ell((0, .03, 1.485), (.135, .125, .075)), -ell((0, -.02, 1.56), (.075, .07, .1))), .05)
jacket = su(jacket, hood, .035); jacket = folds(jacket, [(el, .06), (sh-np.array([.02, 0, .09]), .06), ((.06, .0, 1.02), .11), (wr, .05), ((0, .1, 1.53), .07), ((.05, .07, 1.70), .10), ((.07, -.03, 1.60), .06)], .0105)
ridge = np.abs(X)-.0035; jacket = np.where((ridge < 0) & (Z > 1.57) & (Y > -.09), jacket-.0045, jacket)  # hood seam
zipf = np.maximum(np.abs(X)-.006, np.abs(Z-1.22)-.27); jacket = np.where((Y < -.05) & (zipf < 0), jacket+.004, jacket)
# trousers
leg = su(cap(hp+np.array([0, .004, .0]), kn, .094, .072), cap(kn, an+np.array([0, .0, .055]), .073, .058), .04); pel = cap((0, .01, .95), (0, .01, .99), .135, .13, .82, X); trousers = su(leg, pel, .05)
trousers = su(trousers, rbox((.172, .005, .66), (.022, .062, .085), .014, AX), .012); trousers = np.where(np.abs(Z-.725) < .004, trousers+.004, trousers)
trousers = folds(trousers, [(kn, .07), ((.07, -.04, .87), .07), (an+np.array([0, 0, .1]), .07)], .010); trousers = np.maximum(trousers, .125-Z)
# shoes, soles, gloves, head, pack
shoe = su(ell((.116, -.045, .062), (.05, .135, .052), AX), cap((.111, .03, .07), (.111, .025, .135), .049, .047), .035); shoe = np.maximum(shoe, .026-Z); shoe = np.where((Y < .0) & (Y > -.11) & (np.sin((Y+.02)*230) > .55) & (np.abs(AX-.116) < .028), shoe-.004, shoe)
sole = np.maximum(np.maximum(rbox((.117, -.05, .018), (.053, .145, .02), .019, AX), ell((.117, -.05, .02), (.058, .152, .3), AX)), -(Z-.001)); sole = np.where((Z < .008) & (np.sin(Y*210) > .4), sole+.005, sole)
fd = (ha-wr)/np.linalg.norm(ha-wr); glove = su(cap(wr-fd*.03, wr+fd*.02, .031, .032), ell(wr+fd*.055, (.03, .043, .045), AX), .02)
for i in range(4): o = np.array([0, -.033+i*.021, 0]); p = wr+fd*.085+o; glove = su(glove, cap(p, p+fd*(.052+(.012 if i in (1, 2) else 0))+np.array([-.022, 0, 0]), .0105, .0085), .008)
glove = su(glove, cap(wr+fd*.03+np.array([0, -.035, 0]), wr+fd*.075+np.array([-.02, -.065, 0]), .013, .010), .012)
head = su(ell((0, -.002, 1.665), (.076, .094, .105)), ell((0, -.04, 1.605), (.054, .056, .06)), .03); head = su(head, ell((0, -.098, 1.635), (.014, .02, .025)), .02); head = su(head, cap((0, .012, 1.5), (0, .0, 1.58), .055, .052, 1, X), .03)
mask = np.maximum(head-.006, np.maximum(Z-1.648+Y*.12, 1.5-Z)); mask = np.maximum(mask, Y-.03)
pack = rbox((0, .182, 1.255), (.118, .055, .165), .04); pack = su(pack, rbox((0, .235, 1.205), (.09, .02, .085), .018), .012); pack = np.where((np.abs(Z-1.335) < .003) & (Y > .15), pack+.005, pack); pack += noise3(.07, .07, .05, 21)*.0022
strap = np.maximum(np.abs(jacket-.007)-.005, np.abs(AX-.095-(1.42-Z)*.10)-.021); strap = np.maximum(strap, np.maximum(1.1-Z, Z-1.475)); strap = np.maximum(strap, -(.16-np.abs(Y)) if False else strap)
band = np.maximum(np.abs(jacket-.004)-.0062, np.minimum(np.maximum(np.abs(Z-1.13)-.016, AX-.165), np.abs((AX-el[0])*ad[0]+(Z-el[2])*ad[2]+.13)-.014+np.where(AX > .2, 0, 9))); bandp = np.maximum(np.abs(trousers-.004)-.0062, np.abs(Z-.33)-.015); band = np.minimum(band, bandp)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
seg = [(k, np.array(v[0]), np.array(v[1])) for k, v in BONES.items()]
def weights(P):
    D = []
    for name, a, b in seg:
        d = b-a; t = np.clip(((P-a)@d)/(d@d), 0, 1); q = np.linalg.norm(P-a-t[:, None]*d, axis=1); side = name[-1]
        if side in 'LR' and name not in ('hips', 'spine', 'chest', 'neck', 'head'): q = q+np.maximum(0, (-P[:, 0] if side == 'L' else P[:, 0]))*3
        if name.startswith('thigh'): q = q+np.maximum(0, P[:, 2]-.93)*1.3
        if name.startswith('upperarm'): q = q+np.maximum(0, .17-np.abs(P[:, 0]))*1.2+.012
        if name in ('chest', 'spine', 'hips'): q = np.maximum(0, q-(.09 if name != 'hips' else .07))+np.maximum(0, np.abs(P[:, 0])-.19)*1.5
        D.append(q)
    D = np.array(D).T; w = np.exp(-(D-D.min(1, keepdims=True))/.021); idx = np.argsort(-w, 1)[:, 4:]; np.put_along_axis(w, idx, 0, 1); return w/w.sum(1, keepdims=True)
objs = []
def mesh(name, f, target, rigid=None):
    v, t, _, _ = marching_cubes(f, 0, spacing=(H, H, H)); v = v+lo; me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], t[:, ::-1].tolist()); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = .45; m.iterations = 2; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, target/len(t)); d.use_symmetry = False
    dg = bpy.context.evaluated_depsgraph_get(); nm = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = nm
    for p in nm.polygons: p.use_smooth = True
    uv = nm.uv_layers.new(name='UVMap'); 
    for p in nm.polygons:
        a = max(range(3), key=lambda i: abs(p.normal[i]))
        for li in p.loop_indices: c = nm.vertices[nm.loops[li].vertex_index].co; uv.data[li].uv = (c.y, c.z) if a == 0 else (c.x, c.z) if a == 1 else (c.x, c.y)
    P = np.array([q.co for q in nm.vertices]); W = weights(P) if rigid is None else None
    for i, (b, _, _) in enumerate(seg):
        g = o.vertex_groups.new(name=b)
        if rigid: (g.add(list(range(len(P))), 1.0, 'REPLACE') if b == rigid else None); continue
        for j in np.nonzero(W[:, i] > .004)[0]: g.add([int(j)], float(W[j, i]), 'REPLACE')
    nm.validate(); nm.materials.clear(); nm.materials.append(bpy.data.materials.new(name)); objs.append(o); print(name, len(nm.polygons))
mesh('Jacket', jacket, 15000); mesh('Trousers', trousers, 9000); mesh('Shoe', shoe, 2600); mesh('Sole', sole, 2200); mesh('Glove', glove, 3600); mesh('Skin', head, 1500, 'head'); mesh('Mask', mask, 900, 'head'); mesh('Pack', pack, 3000, 'chest'); mesh('Strap', strap, 1500); mesh('Reflect', band, 1800)
ar = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('Runner', ar); sc.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
for name, (a, b, p) in BONES.items():
    e = ar.edit_bones.new(name); e.head = a; e.tail = b
    if p: e.parent = ar.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
for o in objs: o.parent = ao; m = o.modifiers.new('a', 'ARMATURE'); m.object = ao
bpy.ops.export_scene.gltf(filepath=ROOT+'/work/runner_raw.glb', export_format='GLB', export_yup=True, export_animations=False, export_skins=True, export_all_influences=False)
