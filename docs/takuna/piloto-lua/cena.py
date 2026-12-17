"""Etapa 1. Executar no Blender em segundo plano a partir da pasta do piloto."""
import bpy as b, math as m, random, os
from mathutils import Vector
random.seed(11)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=5
s.cycles.use_denoising=True
s.cycles.transparent_max_bounces=20
s.cycles.max_bounces=2
s.render.resolution_x=1600
s.render.resolution_y=900
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.use_persistent_data=True
s.view_settings.view_transform='Standard'
s.world=b.data.worlds.new('Ambiente')
s.world.color=(.28,.33,.43)
def group(n):
    global col
    col=b.data.collections.new(n)
    s.collection.children.link(col)
def move(o,n):
    o.name=n
    for g in list(o.users_collection): g.objects.unlink(o)
    col.objects.link(o)
    return o
def clay(name,rgb):
    a=b.data.materials.new(name)
    a.use_nodes=True
    a.node_tree.nodes.get("Principled BSDF").inputs[0].default_value=(*rgb,1)
    a.diffuse_color=(*rgb,1)
    return a
stone=clay('Pedra',(.54,.56,.59))
leaf=clay('Vegetação',(.20,.29,.29))
sea=clay('Água',(.21,.33,.42))
sand=clay('Areia',(.71,.63,.49))
roof=clay('Coberturas',(.36,.32,.31))
cream=clay('Marfim',(.84,.79,.68))
dark=clay('Recuos',(.14,.15,.17))
def obj(n,material):
    o=move(b.context.object,n)
    o.data.materials.append(material)
    return o
def shape(n,p,size,mat=stone,kind='box',bevel=.05):
    if kind=='box': b.ops.mesh.primitive_cube_add(size=1,location=p)
    elif kind=='round': b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,radius=.5,location=p)
    else: b.ops.mesh.primitive_cylinder_add(vertices=64,radius=.5,depth=1,location=p)
    o=obj(n,mat)
    o.data.transform(__import__('mathutils').Matrix.Diagonal((*size,1)))
    if kind=='round':
        for f in o.data.polygons:f.use_smooth=True
    elif bevel:
        mod=o.modifiers.new('Arestas','BEVEL')
        mod.width=bevel
        mod.segments=3
        o.modifiers.new('Normais','WEIGHTED_NORMAL')
    return o
group('01 • Praça e baía')
shape('Baía',(0,10,-.41),(60,60,.3),sea)
shape('Praça',(0,-4,-.26),(20,24,.52),stone,'disc')
for r in (5,5.25,8.4):
    b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.032,major_segments=96,location=(0,1,0))
    obj('Anel',cream)
shape('Praia',(10.1,10,-.24),(6.2,12,.45),sand,'disc')
for i in range(8):shape('Prancha',(8.28-i*.26,13,.04),(.25,1.1,.13),roof)
for y in (12.5,13.5):
    for x in (6.5,8.1):shape('Pilar',(x,y,-.07),(.16,.16,.9),roof,'disc')
group('02 • Vila')
shape('Encosta',(-2,21,.34),(18,9,1.23),stone,'disc',.28)
shape('Relva',(-2,21,.99),(18.2,9.1,.23),leaf,'disc',.11)
for x,y,k in [(-3.1,18.7,.82),(-.75,19.7,1.05),(2.05,18.6,.86)]:
    def house(n,u,v,z,w,d,h,mat):
        return shape(n,(x+u*k,y+v*k,1.09+z*k),(w*k,d*k,h*k),mat)
    house('Casa',0,0,.48,1.85,1.35,.96,cream)
    for j in (-1,1):
        house('Janela',.57*j,-.69,.54,.33,.08,.36,dark)
        house('Telhado',0,.42*j,1.18,2.2,1.08,.18,roof).rotation_euler.x=-j*.57
    house('Porta',0,-.69,.35,.46,.12,.72,roof)
    house('Chaminé',.64,0,1.54,.28,.32,.62,stone)
for x in (-4.7,1,3.8,5.1):
    shape('Queda',(x,16.51,.36),(.65,.28,1.52),sea)
    shape('Espuma',(x,16.2,-.22),(1.15,.84,.21),cream,'round')
def tree(x,y,z,k):
    shape('Tronco',(x,y,z+.68*k),(.37*k,.37*k,1.38*k),roof,'disc')
    for a,h,r in [(0,1.95,1.55),(-.49,1.54,1.18),(.5,1.46,1.23)]:
        shape('Copa',(x+a*k,y,z+h*k),(r*k,r*k,r*k),leaf,'round')
for x in [-8,-6.5,-4.8,-2,1,3.5,4.6]:tree(x,20,1,.76+random.random()*.3)
group('03 • Monte da Lua')
for j in range(4):
    r=5.3-j*1.18
    shape('Escarpa',(6.53,17.2,.08+j*.59),(r,r,.76),stone,'disc',.19)
    shape('Patamar',(6.53,17.2,.45+j*.59),(r+.05,r+.05,.16),leaf,'disc')
for j in range(13):
    shape('Degrau',(6.53+.32*m.sin(.62*j),14.43+j*.18,-.10+j*.09),(.83,.65,.4+j*.18),sand)
shape('Altar',(6.53,17,2.42),(1.69,.93,.28),cream)
for x in (5.87,7.19):shape('Pedestal',(x,17,2.71),(.25,.5,.58),stone)
b.ops.mesh.primitive_cylinder_add(vertices=80,radius=.59,depth=.22,location=(6.53,17,3.13),rotation=(m.pi/2,0,0))
moon=obj('Crescente',roof)
b.ops.mesh.primitive_cylinder_add(vertices=80,radius=.52,depth=.9,location=(6.77,17,3.24),rotation=(m.pi/2,0,0))
cut=b.context.object
mod=moon.modifiers.new('Recorte','BOOLEAN')
mod.object=cut
mod.operation='DIFFERENCE'
b.context.view_layer.objects.active=moon
b.ops.object.modifier_apply(modifier=mod.name)
b.data.objects.remove(cut,do_unlink=True)
shape('Lua cheia',(6.54,23,1.04),(2.4,2.4,2.4),clay("Disco",(.99,.98,.96)),'round')
group('04 • Moldura verde')
tree(-8.12,6,-.31,2.58)
for side in (-1,1):
    for j in range(9):
        shape('Folhas',(side*random.uniform(6.1,9),random.uniform(-3,-1.6),.22),(1.48,1.6,1.37),leaf,'round')
for x,height in [(-6.36,1.55),(-5.83,1.18),(-5.35,.96),(6.59,1.18),(7.01,1.42),(7.45,1.34)]:
    shape('Arbusto frontal',(x,-1.85,height/2),(1.36,1.06,height),leaf,'round')
for x,y,w in [(-3.82,5.42,1.65),(-5.15,-.65,1.8),(4.25,4.31,1.55),(-4.12,-1.2,1.37),(-1.72,3.6,1.6),(1.11,-.5,4.2),(5.96,-.64,1.73)]:
    shape('Contato',(x,y,.012),(w,.78,.024),roof,'round')
group('05 • Elenco recortado')
angle=m.asin(.29)
for i,(name,foot) in enumerate(zip(['Cromos','Casco','Merlin','Flora','Bambu','Luna','Barnabé'],[706,695,725,765,898,879,881])):
    depth=(864-foot)/29
    b.ops.mesh.primitive_plane_add(size=2,location=(0,depth,(foot-470.5)/95.7),rotation=(m.pi/2,0,0))
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    o=obj(name,mat)
    o.scale=(8.36,4.705/.957,1)
    o.visible_shadow=False
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    im=nodes.new('ShaderNodeTexImage')
    im.image=b.data.images.load(os.path.abspath(f'ator{i}.png'))
    mix=nodes.new('ShaderNodeMixShader')
    em=nodes.new('ShaderNodeEmission')
    links.new(im.outputs[0],em.inputs[0])
    links.new(im.outputs[1],mix.inputs[0])
    links.new(nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[1])
    links.new(em.outputs[0],mix.inputs[2])
    links.new(mix.outputs[0],nodes.get('Material Output').inputs[0])
    for n in nodes:n.location.x=-500 if n==im else 0 if n==mix else 260 if n.type=='OUTPUT_MATERIAL' else -240
group('06 • Câmeras e luz de estudo')
b.ops.object.light_add(type='SUN',location=(0,0,11))
sun=move(b.context.object,'Luz de estudo')
sun.rotation_euler=(.48,-.5,-.25)
sun.data.energy=2
sun.data.angle=.23
for i,(width,yaw) in enumerate([(18,0),(17.15,.014)],1):
    b.ops.object.camera_add()
    cam=move(b.context.object,f'Plano {i}')
    cam.data.type='ORTHO'
    cam.data.ortho_scale=width
    cam.rotation_euler=(m.pi/2-angle,0,yaw)
    cam.location=Vector((0,0,4.25))+cam.rotation_euler.to_matrix()@Vector((0,0,36))
    s.camera=cam
    s.render.filepath=os.path.abspath(f'plano-{i}.png')
    b.ops.render.render(write_still=True)
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Ilha-da-Lua.blend'))
