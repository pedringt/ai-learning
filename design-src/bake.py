# Bakes ambient occlusion for each building in buildings.blend into one greyscale texture per building, and exports the
# models with a second UV set for it. Run inside Blender with buildings.blend open:
#   g = {}; exec(open('bake.py').read(), g); g['bake_all'](OUT)       # OUT = a folder for the raw files
# Then, for each building (gltfpack 1.3.0, cwebp):
#   gltfpack -i <id>_raw.glb -o assets/models/<id>.glb -c -kn -km -kv -vp 14 -vn 10 -vtf
#   cwebp -q 60 -m 6 <id>_ao.png -o assets/models/<id>_ao.webp
# The texture holds only how much open sky each point sees (corners, recesses, under canopies and ledges). Sun and
# shadows stay live in the page, because the town switches between day and night.
import bpy, math

NAMES = ['State', 'taste', 'health', 'post', 'arcade', 'hall', 'library', 'cases']
SIZE = 1024
DIST = 1.6      # how far a surface looks for something blocking the sky, metres
SAMPLES = 96

def parts(coll):
    return [o for o in bpy.data.collections[coll].objects if o.type == 'MESH']

def unwrap(objs):
    """A second UV set, 'AO', shared by the building's four parts: every face gets its own place in one square."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        me = o.data
        if 'AO' in me.uv_layers: me.uv_layers.remove(me.uv_layers['AO'])
        me.uv_layers.new(name='AO'); me.uv_layers['UVMap'].active_render = True; me.uv_layers.active = me.uv_layers['AO']
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')

def target(img):
    """Point every material at the image to bake into."""
    for m in bpy.data.materials:
        if not m.use_nodes: m.use_nodes = True
        nt = m.node_tree; n = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = img
        for x in nt.nodes: x.select = False
        n.select = True; nt.nodes.active = n

def untarget():
    for m in bpy.data.materials:
        if m.node_tree and m.node_tree.nodes.get('BAKE'): m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])

def bake(coll, out):
    sc = bpy.context.scene; objs = parts(coll); nm = coll.lower()
    unwrap(objs)
    img = bpy.data.images.get(nm + '_ao') or bpy.data.images.new(nm + '_ao', SIZE, SIZE, alpha=False)
    img.generated_color = (1, 1, 1, 1); target(img)
    # only this building and a ground plane are seen by the bake
    for o in sc.objects: o.hide_render = o not in objs
    bpy.ops.mesh.primitive_plane_add(size=80, location=(objs[0].matrix_world.translation.x, objs[0].matrix_world.translation.y, 0)); gp = bpy.context.active_object; gp.hide_render = False
    sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False
    sc.world.light_settings.distance = DIST
    sc.render.bake.margin = 6; sc.render.bake.use_clear = False
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='AO')
    bpy.data.objects.remove(gp)
    img.filepath_raw = out + nm + '_ao.png'; img.file_format = 'PNG'; img.save()
    for o in objs: o.data.uv_layers.active = o.data.uv_layers['UVMap']
    untarget()
    bpy.ops.export_scene.gltf(filepath=out + nm + '_raw.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_materials='EXPORT',
                              export_texcoords=True, export_normals=True, export_extras=False, export_cameras=False, export_lights=False)
    return sum(len(o.data.polygons) for o in objs)

def bake_all(out, only=None):
    r = {n: bake(n, out) for n in NAMES if not only or n in only}
    for o in bpy.context.scene.objects: o.hide_render = False
    return r
