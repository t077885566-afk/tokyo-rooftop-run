"""Second half of runner.py: surface materials, light mesh, baking, skinning, export. Runs in the namespace of runner.py."""
# name: colour, darker colour in the creases, roughness, metalness, amount of woven detail
LOOK = dict(jacket=((.078, .108, .142), .5, .80, 0, 1), jacketdark=((.030, .038, .050), .6, .70, 0, .8), rib=((.034, .040, .050), .5, .92, 0, .6), trousers=((.250, .212, .150), .5, .86, 0, 1), pack=((.52, .205, .045), .45, .72, 0, 1), packdark=((.075, .058, .048), .5, .74, 0, 1), webbing=((.016, .016, .018), .7, .66, 0, .7), strap=((.026, .028, .032), .6, .82, 0, .9), cord=((.55, .50, .42), .5, .85, 0, .2),
 reflect=((.62, .64, .64), .8, .36, 0, 0), metal=((.42, .42, .43), .5, .34, 1, 0), plastic=((.020, .021, .023), .8, .42, 0, 0), skin=((.40, .215, .140), .55, .52, 0, 0), eye=((.70, .67, .63), 1, .10, 0, 0), hair=((.012, .009, .008), .5, .48, 0, 0), knit=((.070, .076, .086), .45, .94, 0, .9), glove=((.050, .053, .060), .5, .78, 0, .5), rubber=((.012, .012, .013), .8, .55, 0, 0), shoe=((.40, .385, .355), .5, .82, 0, .7), shoetrim=((.075, .080, .088), .6, .58, 0, .1), midsole=((.66, .64, .60), .6, .62, 0, 0), outsole=((.42, .075, .012), .6, .66, 0, 0))
import addon_utils; addon_utils.enable('cycles'); sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
def nodes(name, mode):
    """Material of the detailed figure that shines with the value to be baked."""
    c, crease, rough, metal, weave = LOOK[name]; m = bpy.data.materials.new(name+mode); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = lambda k, **v: (lambda n: ([setattr(n, a, b) for a, b in v.items()], n)[1])(t.nodes.new('ShaderNode'+k)); out = N('OutputMaterial'); em = N('Emission'); t.links.new(em.outputs[0], out.inputs[0])
    geo = N('NewGeometry'); noise = N('TexNoise'); noise.inputs['Scale'].default_value = 34; noise.inputs['Detail'].default_value = 6; t.links.new(geo.outputs['Position'], noise.inputs['Vector']); fine = N('TexNoise'); fine.inputs['Scale'].default_value = 7; fine.inputs['Detail'].default_value = 4; t.links.new(geo.outputs['Position'], fine.inputs['Vector'])
    def math_(op, a, b, clamp=False):
        n = N('Math', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: t.links.new(v, n.inputs[i])
        return n.outputs[0]
    ao = N('AmbientOcclusion'); ao.inputs['Distance'].default_value = .035; ao.samples = 12; edge = math_('SUBTRACT', geo.outputs['Pointiness'], .5); cavity = math_('ADD', .5, math_('MULTIPLY', edge, 7), True)
    if mode == 'col':
        # paler where the cloth rubs on ridges, darker and duller where dirt and shade gather
        k = math_('ADD', math_('MULTIPLY', math_('POWER', ao.outputs['AO'], 1.1), .62), math_('MULTIPLY', cavity, .55)); k = math_('MULTIPLY', k, math_('ADD', .72, math_('MULTIPLY', noise.outputs['Fac' if 'Fac' in noise.outputs else 0], .52))); k = math_('MULTIPLY', k, math_('ADD', .80, math_('MULTIPLY', fine.outputs[0], .40)))
        if name in ('eye', 'reflect', 'metal', 'cord'): k = math_('ADD', .85, math_('MULTIPLY', ao.outputs['AO'], .15))
        em.inputs['Color'].default_value = (*c, 1); 
        if name in ('trousers', 'shoe', 'midsole'):  # dust and splashes near the ground
            sep = N('SeparateXYZ'); t.links.new(geo.outputs['Position'], sep.inputs[0]); mr = N('MapRange'); mr.inputs[1].default_value = .02; mr.inputs[2].default_value = .42 if name == 'trousers' else .07; mr.inputs[3].default_value = .62; mr.inputs[4].default_value = 1; t.links.new(sep.outputs[2], mr.inputs[0]); k = math_('MULTIPLY', k, mr.outputs[0])
        if name == 'skin':  # warmer on cheeks and nose
            mix = N('MixRGB'); mix.inputs[1].default_value = (*c, 1); mix.inputs[2].default_value = (.47, .19, .125, 1); t.links.new(fine.outputs[0], mix.inputs[0]); t.links.new(mix.outputs[0], em.inputs['Color'])
        if name == 'eye':  # iris and pupil face forward
            sep = N('SeparateXYZ'); t.links.new(geo.outputs['Position'], sep.inputs[0]); ax = math_('SUBTRACT', math_('ABSOLUTE', sep.outputs[0], 0), .0315); dz = math_('SUBTRACT', sep.outputs[2], 1.6680); r = math_('SQRT', math_('ADD', math_('MULTIPLY', ax, ax), math_('MULTIPLY', dz, dz)), 0); ramp = N('ValToRGB'); e = ramp.color_ramp.elements; e[0].position = .17; e[0].color = (.004, .003, .003, 1); e[1].position = .50; e[1].color = (*c, 1); q = e.new(.20); q.color = (.085, .040, .018, 1); q = e.new(.42); q.color = (.045, .020, .009, 1); t.links.new(math_('MULTIPLY', r, 64), ramp.inputs[0]); t.links.new(ramp.outputs[0], em.inputs['Color'])
        t.links.new(k, em.inputs['Strength'])
        if name in ('jacket', 'trousers'):
            on_, src_ = N('MixRGB'), N('Attribute', attribute_name='band'); on_.inputs[1].default_value = (*c, 1); on_.inputs[2].default_value = (*[v/.9 for v in LOOK['reflect'][0]], 1); hit = math_('MULTIPLY', math_('SUBTRACT', src_.outputs['Fac'], .4), 1.2, True); t.links.new(hit, on_.inputs[0]); t.links.new(on_.outputs[0], em.inputs['Color'])
    elif mode == 'orm':  # occlusion, roughness, metalness
        cb = N('CombineColor'); big = N('AmbientOcclusion'); big.inputs['Distance'].default_value = .14; big.samples = 12; t.links.new(big.outputs['AO'], cb.inputs[0]); t.links.new(math_('ADD', rough-.09, math_('MULTIPLY', noise.outputs[0], .18), True), cb.inputs[1]); cb.inputs[2].default_value = metal; t.links.new(cb.outputs[0], em.inputs['Color'])
    elif mode == 'mask':  # woven detail, metal, reflective tape
        cb = N('CombineColor'); at = N('Attribute', attribute_name='band'); hit = math_('MULTIPLY', math_('SUBTRACT', at.outputs['Fac'], .4), 1.2, True) if name in ('jacket', 'trousers') else None; cb.inputs[0].default_value = weave; cb.inputs[1].default_value = metal; cb.inputs[2].default_value = 1 if name == 'reflect' else 0
        if hit: t.links.new(hit, cb.inputs[2])
        t.links.new(cb.outputs[0], em.inputs['Color'])
    return m
# light mesh: every part reduced to what its size on screen deserves
BUDGET = dict(jacket=7600, hood=2300, trousers=4600, packmain=1100, packpocket=420, packlid=620, packside=420, cargo=130, head=1300, eye=150, mask=700, hair=420, brow=70, glove=1150, pads=110, strapg=110, upper=640, overlay=520, soleb=260, midsole=520, hem=520, cuff=230, ankle=230, straps=420, strapweb=240, strapbuckle=60, ziptape=150, teeth=0, rim=360, string=70, tip=20, lace=26, welt=34, weltzip=0, chestzip=34, pull=20, piping=300, zipA=60, zipB=16, lidstrap=60, plastic=60, handle=60, sternum=60, button=24)
low = []
for o, mat in HI:
    key = o.name.split('.')[0]; want = BUDGET.get(key, 60); o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new('x')); o['look'] = mat
    if not want: continue
    q = o.copy(); q.data = o.data.copy(); q.name = 'low_'+o.name; sc.collection.objects.link(q); q.data.validate(); tri = sum(len(p.vertices)-2 for p in q.data.polygons); m = q.modifiers.new('t', 'TRIANGULATE'); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, want/tri); apply(q); q['key'] = key; low.append(q)
    for p in q.data.polygons: p.use_smooth = True
    q.data.materials.clear(); q.data.materials.append(bpy.data.materials.get('Runner') or bpy.data.materials.new('Runner'))
print('light mesh', sum(len(o.data.polygons) for o in low), 'triangles', flush=True)
# unwrap: more room for what is looked at closely
for o in low:
    select(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.002, area_weight=.2); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
seg = [(k, np.array(v[0]), np.array(v[1])) for k, v in BONES.items()]
def weights(P_):
    D = []
    for name, a, b in seg:
        d = b-a; t = np.clip(((P_-a)@d)/(d@d), 0, 1); q = np.linalg.norm(P_-a-t[:, None]*d, axis=1); side_ = name[-1]
        if side_ in 'LR' and name not in ('hips', 'spine', 'chest', 'neck', 'head'): q = q+np.maximum(0, (-P_[:, 0] if side_ == 'L' else P_[:, 0]))*3
        if name.startswith('thigh'): q = q+np.maximum(0, P_[:, 2]-.93)*1.3
        if name.startswith('upperarm'): q = q+np.maximum(0, .17-np.abs(P_[:, 0]))*1.2+.012
        if name in ('chest', 'spine', 'hips'): q = np.maximum(0, q-(.09 if name != 'hips' else .07))+np.maximum(0, np.abs(P_[:, 0])-.19)*1.5
        D.append(q)
    D = np.array(D).T; w = np.exp(-(D-D.min(1, keepdims=True))/.021); idx = np.argsort(-w, 1)[:, 4:]; np.put_along_axis(w, idx, 0, 1); return w/w.sum(1, keepdims=True)
RIGID = dict(head='head', eye='head', mask='head', hair='head', brow='head', packmain='chest', packpocket='chest', packlid='chest', packside='chest', piping='chest', zipA='chest', zipB='chest', lidstrap='chest', handle='chest', sternum='chest')
for o in low:
    P_ = co(o).astype('f8'); key = o['key']; rigid = RIGID.get(key) or ('chest' if key.startswith('Cube') else None); W = None if rigid else weights(P_)
    if key == 'hood' or key == 'rim':  # turns with the head, its collar stays with the jacket
        h = smoothstep(1.50, 1.585, P_[:, 2]); W = np.zeros((len(P_), len(seg))); names = [s_[0] for s_ in seg]; W[:, names.index('head')] = h; W[:, names.index('chest')] = (1-h)*(1-smoothstep(1.47, 1.53, P_[:, 2])*.6); W[:, names.index('neck')] = 1-W.sum(1); rigid = None
    if key == 'mask': h = smoothstep(1.51, 1.57, P_[:, 2]); W = np.zeros((len(P_), len(seg))); names = [s_[0] for s_ in seg]; W[:, names.index('head')] = h; W[:, names.index('neck')] = 1-h; rigid = None
    for i, (b, _, _) in enumerate(seg):
        g_ = o.vertex_groups.new(name=b)
        if rigid: (g_.add(list(range(len(P_))), 1.0, 'REPLACE') if b == rigid else None); continue
        for j in np.nonzero(W[:, i] > .004)[0]: g_.add([int(j)], float(W[j, i]), 'REPLACE')
SCALE = dict(head=1.9, straps=.9, eye=2.4, mask=1.5, hair=1.1, brow=2, hood=1.25, glove=1.25, packmain=1.15, packpocket=1.3, packlid=1.2, upper=1.3, overlay=1.2, cuff=.7, hem=.7, ankle=.6, soleb=.7, midsole=.9)
for o in low:  # scale the islands of the part before they are packed together
    k_ = SCALE.get(o['key'], 1.0); area = sum(p.area for p in o.data.polygons); uv = o.data.uv_layers[0]; a = np.empty(len(uv.data)*2, 'f4'); uv.data.foreach_get('uv', a); a = a.reshape(-1, 2); tri = a.reshape(-1, 3, 2); ua_ = np.abs(np.cross(np.pad(tri[:, 1]-tri[:, 0], ((0, 0), (0, 1))), np.pad(tri[:, 2]-tri[:, 0], ((0, 0), (0, 1))))[:, 2]).sum()/2; a *= math.sqrt(area/max(ua_, 1e-9))*k_; uv.data.foreach_set('uv', a.ravel())
# every garment is baked on its own, so that a pocket does not print itself onto the cloth behind it
imgs = {}
def image(n): i = bpy.data.images.new(n, SIZE, SIZE, alpha=False, float_buffer=False); i.colorspace_settings.name = 'sRGB' if n == 'col' else 'Non-Color'; imgs[n] = i; return i
select(*low); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT') if False else None; bpy.ops.uv.pack_islands(rotate=True, margin=.0036, margin_method='ADD', shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
RM = bpy.data.materials['Runner']; RM.use_nodes = True; tn = RM.node_tree.nodes.new('ShaderNodeTexImage'); RM.node_tree.nodes.active = tn; bk = sc.render.bake; bk.use_selected_to_active = True; bk.margin = 3; bk.use_clear = False; pairs = {o.name[4:]: o for o in low}; TH = dict(teeth='ziptape', weltzip='welt')
print('unwrapped', round(time.time()-T0), 's', flush=True)
for mode, kind in (('col', 'EMIT'), ('orm', 'EMIT'), ('mask', 'EMIT'), ('nor', 'NORMAL')):
    im = image(mode); tn.image = im
    if mode == 'nor': im.generated_color = (.5, .5, 1, 1)
    if mode != 'nor': mats = {n: nodes(n, mode) for n in LOOK}; [setattr(o.data, 'dummy', 0) if False else o.data.materials.__setitem__(0, mats[o['look']]) for o, _ in HI]
    sc.cycles.samples = 6 if mode in ('col', 'orm') else 1
    for name, lo_ in pairs.items():
        src = [bpy.data.objects[name]]
        for o, _ in HI:
            k_ = o.name.split('.')[0]
            if TH.get(k_) == lo_['key']: src.append(o)
        for o in sc.objects: o.hide_render = not (o in src or o == lo_)
        if mode in ('col', 'orm'):  # neighbours still cast their shade
            for o, _ in HI: o.hide_render = False
        select(*src, lo_); size = max(lo_.dimensions); bk.cage_extrusion = .004 if size < .1 else .010; bk.max_ray_distance = .010 if size < .1 else .024; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=bk.cage_extrusion, max_ray_distance=bk.max_ray_distance, margin=3, use_clear=False)
    im.filepath_raw = f'{ROOT}/work/runner_{mode}.png'; im.file_format = 'PNG'; im.save(); print('baked', mode, round(time.time()-T0), 's', flush=True)
for o, _ in HI: bpy.data.objects.remove(o)
for o in low: o.hide_render = False
select(*low); bpy.ops.object.join(); fig = bpy.context.object; fig.name = 'Runner_mesh'; tn.image = None
ar = bpy.data.armatures.new('rig'); ao_ = bpy.data.objects.new('Runner', ar); sc.collection.objects.link(ao_); bpy.context.view_layer.objects.active = ao_; bpy.ops.object.mode_set(mode='EDIT')
for name, (a, b, p) in BONES.items():
    e = ar.edit_bones.new(name); e.head = a; e.tail = b
    if p: e.parent = ar.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT'); fig.parent = ao_; m = fig.modifiers.new('a', 'ARMATURE'); m.object = ao_
RM.node_tree.nodes.remove(tn); print('triangles', len(fig.data.polygons), 'vertices', len(fig.data.vertices))
bpy.ops.export_scene.gltf(filepath=ROOT+'/work/runner_raw.glb', export_format='GLB', export_yup=True, export_animations=False, export_skins=True, export_all_influences=False, export_materials='EXPORT', export_image_format='NONE'); print('done', round(time.time()-T0), 's')
