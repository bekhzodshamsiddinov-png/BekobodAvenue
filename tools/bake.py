"""Bekobod Avenue — xonadon yorug'ligini oldindan hisoblash (lightmap bake), Blender/Cycles.
Foydalanish: python3 bake.py apt.glb out_dir size samples
Kirish: three.js'dan eksport qilingan xonadon (apartment-local koordinatalar, Y yuqoriga).
Chiqish: out_dir/apt_baked.glb (UV0 = teksturalar, UV1 = lightmap) va out_dir/lightmap.exr
"""
import sys, math, time
import bpy, mathutils

src, out, SIZE, SAMPLES = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
H = 2.8
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)

# chiroqlar/kameralarni olib tashlaymiz, shisha va pardalarni ham (yorug'lik o'tishi uchun)
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA'):
        bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
skip = [o for o in meshes if any(k in o.name for k in ('_glass', '_curtain'))]
for o in skip:
    bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
print('meshes', len(meshes), 'removed', len(skip))

# bitta obyektga birlashtirish
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.join()
apt = bpy.context.view_layer.objects.active
apt.name = 'APT'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.data.objects):
    if o != apt and o.type == 'EMPTY':
        bpy.data.objects.remove(o, do_unlink=True)

# ko'rinmaydigan yuzalarni olib tashlash (pol ostidagi plitalar, mebel tagi, shift usti)
import bmesh
me = apt.data
bm = bmesh.new(); bm.from_mesh(me)
dead = [f for f in bm.faces if (f.calc_center_median().z < -0.02) or (f.normal.z < -0.9 and f.calc_center_median().z < 0.03) or (f.normal.z > 0.9 and f.calc_center_median().z > H + 0.05)]
bmesh.ops.delete(bm, geom=dead, context='FACES'); bm.to_mesh(me); bm.free()
print('removed faces', len(dead))
# lightmap UV
lm = me.uv_layers.new(name='lm')
me.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
t = time.time()
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0035, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.pack_islands(margin=0.0025)
bpy.ops.object.mode_set(mode='OBJECT')
print('uv', round(time.time() - t, 1), 's, polys', len(me.polygons))

# bake rasmi + har material ichida faol tasvir tuguni
img = bpy.data.images.new('lightmap', SIZE, SIZE, float_buffer=True, alpha=False)
for slot in apt.material_slots:
    m = slot.material
    if not m:
        continue
    m.use_nodes = True
    nt = m.node_tree
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; n.name = 'LM_BAKE'
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'lm'
    nt.links.new(uvn.outputs['UV'], n.inputs['Vector'])
    for x in nt.nodes:
        x.select = False
    n.select = True; nt.nodes.active = n
    # emissiv materiallarni kuchaytirish (ship chiroqlari)
    bsdf = next((x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if bsdf and 'Emission Strength' in bsdf.inputs:
        col = bsdf.inputs['Emission Color'].default_value
        if (col[0] + col[1] + col[2]) > 0.3 and bsdf.inputs['Emission Strength'].default_value > 0:
            bsdf.inputs['Emission Strength'].default_value = 25.0

# yorug'lik: osmon + quyosh + ichki chiroqlar
scn = bpy.context.scene
world = bpy.data.worlds.new('sky'); scn.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.62, 0.74, 0.92, 1); bg.inputs[1].default_value = 1.6

def three2b(x, y, z):  # three (Y yuqoriga) -> Blender (Z yuqoriga)
    return mathutils.Vector((x, -z, y))

sun_dir = three2b(-0.76, 0.55, -0.35).normalized()  # xonadon koordinatasida quyosh tomoni
sd = bpy.data.lights.new('sun', 'SUN'); sd.energy = 4.5; sd.angle = math.radians(1.2); sd.color = (1.0, 0.94, 0.84)
so = bpy.data.objects.new('sun', sd); scn.collection.objects.link(so)
so.rotation_euler = sun_dir.to_track_quat('Z', 'Y').to_euler()

for (x, z) in [(1.45, 2.5), (4.55, 3.0), (7.65, 3.2), (5.0, 7.2), (2.4, 7.25), (0.8, 6.3)]:
    ld = bpy.data.lights.new('pt', 'POINT'); ld.energy = 55; ld.color = (1.0, 0.86, 0.68); ld.shadow_soft_size = 0.25
    lo = bpy.data.objects.new('pt', ld); scn.collection.objects.link(lo); lo.location = three2b(x, H - 0.3, z)

scn.render.engine = 'CYCLES'
scn.cycles.device = 'CPU'
scn.cycles.samples = SAMPLES
scn.cycles.max_bounces = 5; scn.cycles.diffuse_bounces = 4; scn.cycles.glossy_bounces = 1; scn.cycles.transmission_bounces = 2
scn.cycles.use_denoising = False
scn.render.bake.margin = 6
scn.render.bake.use_clear = True

bpy.ops.object.select_all(action='DESELECT'); apt.select_set(True); bpy.context.view_layer.objects.active = apt
t = time.time()
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
print('bake', round(time.time() - t, 1), 's')
img.filepath_raw = out + '/lightmap.exr'; img.file_format = 'OPEN_EXR'; img.save()

# bake tugunlarini olib tashlab, GLB eksport (ikkala UV bilan)
for slot in apt.material_slots:
    m = slot.material
    if m and m.node_tree:
        for x in [x for x in m.node_tree.nodes if x.name == 'LM_BAKE' or x.type == 'UVMAP']:
            m.node_tree.nodes.remove(x)
me.uv_layers.active = me.uv_layers[0]
for o in list(bpy.data.objects):
    if o.type == 'LIGHT':
        bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT'); apt.select_set(True)
bpy.ops.export_scene.gltf(filepath=out + '/apt_baked.glb', export_format='GLB', use_selection=True, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_lights=False, export_cameras=False)
print('done')
