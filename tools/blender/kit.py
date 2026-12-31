"""Small modelling kit on top of bmesh: everything is built in local metres and gathered per material."""
import bpy, bmesh, math, json, random
from mathutils import Matrix, Vector, noise
G = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))  # game (x, y up, z south) -> Blender
class Kit:
    def __init__(s, signs=None):
        s.parts = {}; s.M = Matrix.Identity(4); s.signs = signs or {}; s.rnd = random.Random(7)
    def frame(s, origin, x_dir, y_dir=None):
        """Local frame given in game axes: x along x_dir, z up, y = outwards."""
        X = (G.to_3x3() @ Vector(x_dir)).normalized(); Z = Vector((0,0,1)); Y = Z.cross(X)
        if y_dir is not None and (G.to_3x3() @ Vector(y_dir)).dot(Y) < 0: X = -X; Y = -Y
        R = Matrix((X, Y, Z)).transposed().to_4x4(); R.translation = G @ Vector(origin); s.M = R; return s
    def bm(s, mat):
        if mat not in s.parts:
            b = bmesh.new(); s.parts[mat] = (b, b.loops.layers.uv.new('UVMap'))
        return s.parts[mat]
    def merge(s, src, mat, M=None, uv=1.0, smooth=False, keep_uv=None):
        b, L = s.bm(mat); M = s.M @ (M or Matrix.Identity(4)); src.normal_update(); vs = {}
        for v in src.verts: vs[v.index] = b.verts.new(M @ v.co)
        for f in src.faces:
            try: g = b.faces.new([vs[v.index] for v in f.verts])
            except ValueError: continue
            g.smooth = smooth; n = f.normal; a = max(range(3), key=lambda i: abs(n[i]))
            for lf, lo in zip(f.loops, g.loops):
                if keep_uv: lo[L].uv = lf[keep_uv].uv
                else:
                    c = lf.vert.co; lo[L].uv = ((c.y, c.z) if a == 0 else (c.x, c.z) if a == 1 else (c.x, c.y)); lo[L].uv *= uv
        src.free()
    def box(s, c, size, mat, bevel=.008, rot=None):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=size, verts=b.verts)
        if bevel and min(size) > bevel*2.5: bmesh.ops.bevel(b, geom=b.edges[:], offset=bevel, segments=1, affect='EDGES', profile=.5)
        b.verts.index_update(); M = Matrix.Translation(c) @ (rot.to_4x4() if rot else Matrix.Identity(4)); s.merge(b, mat, M)
    def tube(s, pts, r, mat, seg=10, close=False, caps=True):
        """Pipe along a polyline."""
        P = [Vector(p) for p in pts]; b = bmesh.new(); L = b.loops.layers.uv.new('u'); rings = []; n = len(P); dist = 0; ds = []
        side = None
        for i, p in enumerate(P):
            t = ((P[(i+1) % n] - P[i-1]) if close else (P[min(i+1, n-1)] - P[max(i-1, 0)])).normalized()
            if side is None: side = t.cross(Vector((0,0,1)) if abs(t.z) < .9 else Vector((1,0,0))).normalized()
            side = (side - t*side.dot(t)).normalized(); up = t.cross(side)
            if i: dist += (P[i]-P[i-1]).length
            ds.append(dist); rr = r[i] if isinstance(r, (list, tuple)) else r
            rings.append([b.verts.new(p + (side*math.cos(a) + up*math.sin(a))*rr) for a in [k/seg*math.tau for k in range(seg)]])
        R = r[0] if isinstance(r, (list, tuple)) else r
        for i in range(n if close else n-1):
            for k in range(seg):
                f = b.faces.new((rings[i][k], rings[i][(k+1) % seg], rings[(i+1) % n][(k+1) % seg], rings[(i+1) % n][k])); f.smooth = True
                d1 = ds[(i+1) % n] if i+1 < n else dist + (P[0]-P[-1]).length
                for lo, (u, v) in zip(f.loops, ((k, ds[i]), (k+1, ds[i]), (k+1, d1), (k, d1))): lo[L].uv = (u/seg*math.tau*R, v)
        if caps and not close:
            for q, flip in ((rings[0], True), (rings[-1], False)):
                f = b.faces.new(list(reversed(q)) if flip else q)
                for lo in f.loops: lo[L].uv = (lo.vert.co.x, lo.vert.co.y)
        b.verts.index_update(); bb, LL = s.bm(mat); vs = [bb.verts.new(s.M @ v.co) for v in b.verts]
        for f in b.faces:
            g = bb.faces.new([vs[v.index] for v in f.verts]); g.smooth = len(f.verts) == 4
            for lf, lo in zip(f.loops, g.loops): lo[LL].uv = lf[L].uv
        b.free()
    def lathe(s, c, prof, mat, seg=20, axis='z', uvrect=None):
        """Revolves (radius, height) pairs."""
        b = bmesh.new(); L = b.loops.layers.uv.new('u'); rows = []
        for r, h in prof: rows.append([b.verts.new((math.cos(k/seg*math.tau)*r, math.sin(k/seg*math.tau)*r, h)) for k in range(seg+1)])
        h0 = prof[0][1]; H = (prof[-1][1]-h0) or 1
        for i in range(len(prof)-1):
            for k in range(seg):
                f = b.faces.new((rows[i][k], rows[i][k+1], rows[i+1][k+1], rows[i+1][k])); f.smooth = True
                for lo, (a, j) in zip(f.loops, ((k, i), (k+1, i), (k+1, i+1), (k, i+1))):
                    u, v = a/seg, (prof[j][1]-h0)/H
                    if uvrect: x, y, w, q = uvrect; lo[L].uv = (x+w*u, 1-(y+q*(1-v)))
                    else: lo[L].uv = (u*math.tau*max(p[0] for p in prof), prof[j][1])
        bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-6)
        b.verts.index_update(); R = {'z': Matrix.Identity(4), 'y': Matrix.Rotation(-math.pi/2, 4, 'X'), 'x': Matrix.Rotation(math.pi/2, 4, 'Y')}[axis]; s.merge(b, mat, Matrix.Translation(c) @ R, smooth=True, keep_uv=L)
    def sign(s, name, c, w, h, mat='Sign', flip=False, tilt=0, back=None, axis='y'):
        """Upright picture from the sign atlas facing +y (or -y with flip; +-x with axis x)."""
        x, y, a, q = s.signs[name]; b = bmesh.new(); L = b.loops.layers.uv.new('u'); k = -1 if flip else 1
        co = [(-w/2*-k, 0, -h/2), (w/2*-k, 0, -h/2), (w/2*-k, 0, h/2), (-w/2*-k, 0, h/2)]
        if axis == 'x': co = [(-0.0, -p[0], p[2]) for p in co]
        f = b.faces.new([b.verts.new(p) for p in co]); f.normal_update()
        for lo, (u, v) in zip(f.loops, ((0,0),(1,0),(1,1),(0,1))): lo[L].uv = (x+a*u, 1-(y+q*(1-v)))
        b.verts.index_update(); s.merge(b, mat, Matrix.Translation(c) @ Matrix.Rotation(tilt, 4, 'X'), keep_uv=L)
    def quad(s, pts, mat, uv=1.0):
        b = bmesh.new(); f = b.faces.new([b.verts.new(p) for p in pts]); f.normal_update(); b.verts.index_update(); s.merge(b, mat, uv=uv)
    def blob(s, c, size, mat, seed=0, sub=2, rough=.35):
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1)
        for v in b.verts: v.co *= 1 + rough*noise.noise(v.co*1.3 + Vector((seed*3.1, seed*1.7, 0)))*1.4
        bmesh.ops.scale(b, vec=size, verts=b.verts); b.verts.index_update(); s.merge(b, mat, Matrix.Translation(c), smooth=True)
    def export(s, path):
        bpy.ops.wm.read_factory_settings(use_empty=True); tris = 0
        for name, (b, L) in s.parts.items():
            me = bpy.data.meshes.new(name); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(me); tris += len(me.polygons); mat = bpy.data.materials.new(name); me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT'); print(path, tris, 'triangles', len(s.parts), 'materials')
