import bpy,sys,os,glob,math,pickle,random
from mathutils import Vector as V,Matrix as M,Quaternion as Q,Euler as E
R=os.path.dirname(os.path.abspath(__file__));ar=sys.argv[1:]
OUT=ar[0];TS=[float(x) for x in ar[1].split(',') if x] if ',' in ar[1] or '.' in ar[1] else None
PART=[int(x) for x in ar[1].split('/')] if '/' in ar[1] else None
LARG=int(ar[2]) if len(ar)>2 else 1080;SPP=int(ar[3]) if len(ar)>3 else 24
cl=lambda x:max(0,min(1,x));mix=lambda a,b,k:a+(b-a)*k;io=lambda x:(lambda x:x*x*(3-2*x))(cl(x));p=lambda t,a,d:cl((t-a)/d)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
# ---------- matières ----------
def mat(n,c,r=.6,img=None,rep=None,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    return m
def boite(n,dim,pos,m,b=.006,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos,rotation=(0,0,rot));o=bpy.context.object;o.scale=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if b:
        q=o.modifiers.new('b','BEVEL');q.width=b;q.segments=3
        for f in o.data.polygons:f.use_smooth=True
    return o
def bruit(m,s,f,b=.15):
    N=m.node_tree;n=N.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=s;n.inputs['Detail'].default_value=8;u=N.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=f;u.inputs['Distance'].default_value=.002;N.links.new(n.outputs[0],u.inputs['Height']);N.links.new(u.outputs[0],N.nodes['Principled BSDF'].inputs['Normal'])
XG,XD,YF,HT=-1.75,1.45,4.1,2.75
mur=mat('mur',(.80,.74,.65),.9);bruit(mur,180,.25);blanc=mat('blanc',(.86,.84,.80),.45);bruit(blanc,90,.05);plaf=mat('plaf',(.88,.86,.83),.95);bruit(plaf,220,.2)
boite('fond',(4,.1,HT),(-.15,YF+.05,HT/2),mur,0);boite('d',(.1,9,HT),(XD+.05,.5,HT/2),mur,0);boite('pl',(4,9,.1),(-.15,.5,HT+.05),plaf,0)
# mur gauche avec fenêtre
for a,b,z0,z1 in[(-4,-1.0,0,HT),(.9,YF,0,HT),(-1.0,.9,0,.75),(-1.0,.9,2.35,HT)]:boite('g',(.1,b-a,z1-z0),(XG-.05,(a+b)/2,(z0+z1)/2),mur,0)
for y in(-1,-.05,.9):boite('mont',(.06,.06,1.6),(XG-.03,y,1.55),blanc)
for z in(.75,1.6,2.35):boite('tr',(.06,1.95,.06),(XG-.03,-.05,z),blanc)
# parquet
fl=mat('sol',(1,1,1),.35);N=fl.node_tree;b=N.nodes['Principled BSDF'];tc=N.nodes.new('ShaderNodeTexCoord');mp=N.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.75,.75,1);mp.inputs['Rotation'].default_value=(0,0,math.pi/2);N.links.new(tc.outputs['Object'],mp.inputs[0])
for k,i in(('diffuse','Base Color'),('roughness','Roughness'),('bump',None)):
    t=N.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(R+f'/tj/examples/textures/hardwood2_{k}.jpg');N.links.new(mp.outputs[0],t.inputs[0])
    if k!='diffuse':t.image.colorspace_settings.name='Non-Color'
    if i:N.links.new(t.outputs[0],b.inputs[i])
    else:
        u=N.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.25;u.inputs['Distance'].default_value=.003;N.links.new(t.outputs[0],u.inputs['Height']);N.links.new(u.outputs[0],b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=1,location=(-.15,.5,0));o=bpy.context.object;o.scale=(4,9,1);bpy.ops.object.transform_apply(scale=True);o.data.materials.append(fl)
# plinthes, corniche, porte
boite('pf',(4,.025,.13),(-.15,YF-.012,.065),blanc);boite('pd',(.025,9,.13),(XD-.012,.5,.065),blanc);boite('pg',(.025,9,.13),(XG+.012,.5,.065),blanc)
for s,(a,d) in enumerate([(.09,.05),(.05,.10)]):boite('cf',(4,d,a),(-.15,YF-d/2,HT-a/2),blanc,.015);boite('cd',(d,9,a),(XD-d/2,.5,HT-a/2),blanc,.015);boite('cg',(d,9,a),(XG+d/2,.5,HT-a/2),blanc,.015)
px=.86;boite('porte',(.80,.045,2.08),(px,YF-.03,1.04),blanc)
for w in(-.44,.44):boite('ch',(.09,.05,2.17),(px+w,YF-.025,1.085),blanc)
boite('ch',(.99,.056,.09),(px,YF-.028,2.215),blanc)
for z,h in((.55,.72),(1.5,.92)):
    for w in(-.19,.19):boite('mo',(.28,.02,h),(px+w,YF-.055,z),blanc,.008)
lai=mat('laiton',(.75,.52,.22),.25,Metallic=1.);boite('poi',(.11,.018,.018),(px-.30,YF-.1,1.02),lai,.006);boite('poi',(.018,.05,.018),(px-.34,YF-.075,1.02),lai,.006)
# cadres
noir=mat('cadre',(.05,.045,.04),.4);pap=mat('papier',(.85,.82,.76),.8)
def cadre(x,z,w,h,f):
    boite('c',(w,.03,h),(x,YF-.016,z),noir,.004);boite('c',(w-.05,.03,h-.05),(x,YF-.02,z),pap,.002)
    for c,(a,b,l,g) in f:boite('c',(l*w,.03,g*h),(x+a*w,YF-.0215,z+b*h),mat('t',c,.8),.02)
cadre(-1.12,1.72,.5,.7,[((.72,.25,.10),(-.05,.1,.42,.34)),((.10,.22,.28),(.08,-.16,.45,.24))]);cadre(-.52,1.80,.4,.54,[((.15,.25,.18),(0,.05,.5,.5)),((.80,.55,.25),(.1,-.2,.3,.18))])
# buffet
bois=mat('bois',(.30,.17,.09),.45);N=bois.node_tree;t=N.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(R+'/tj/examples/textures/hardwood2_diffuse.jpg');tc=N.nodes.new('ShaderNodeTexCoord');mp=N.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.4,.4,.4);t.projection='BOX';N.links.new(tc.outputs['Object'],mp.inputs[0]);N.links.new(mp.outputs[0],t.inputs[0]);N.links.new(t.outputs[0],N.nodes['Principled BSDF'].inputs['Base Color'])
boite('buf',(1.35,.42,.55),(-.88,YF-.24,.45),bois,.01)
for i in range(3):boite('bp',(.43,.02,.49),(-1.33+i*.45,YF-.455,.45),bois,.006);boite('bq',(.012,.02,.12),(-1.17+i*.45,YF-.475,.5),lai,.004)
for x in(-1.48,-.28):
    for y in(-.4,-.08):boite('bpi',(.035,.035,.18),(x,YF+y,.09),noir,.006)
for i,(h,c) in enumerate([(.24,(.6,.18,.07)),(.21,(.1,.15,.25)),(.26,(.75,.68,.55)),(.2,(.2,.32,.28)),(.23,(.55,.5,.42)),(.22,(.08,.08,.09))]):boite('li',(.032,.16,h),(-1.42+i*.036,YF-.22,.725+h/2),mat('l',c,.7),.003)
def glb(f,pos,ech,rot=0,h=None):
    av=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=R+f'/kh/Models/{f}/glTF-Binary/{f}.glb');n=[o for o in bpy.data.objects if o not in av];e=bpy.data.objects.new('e',None);S.collection.objects.link(e)
    for o in n:
        if o.type in('CAMERA','LIGHT'):o.hide_render=True
        if o.parent is None:o.parent=e
    bpy.context.view_layer.update();P=[o.matrix_world@V(c) for o in n if o.type=='MESH' for c in o.bound_box];z=min(q.z for q in P);H=max(q.z for q in P)-z;k=h/H if h else ech;print('GLB',f,H)
    e.scale=(k,)*3;e.rotation_euler=(0,0,rot);e.location=(pos[0],pos[1],pos[2]-z*k)
glb('SheenChair',(1.0,2.55,0),1,-.75,h=.80);glb('DiffuseTransmissionPlant',(-.45,YF-.24,.725),1,.4,h=.42);glb('DiffuseTransmissionPlant',(1.17,1.35,0),1,2,h=.95)
tap=mat('tapis',(.62,.55,.46),1);bruit(tap,900,1);boite('tapis',(2.0,2.4,.015),(-.35,1.7,.008),tap,.006)
rid=mat('rideau',(.85,.80,.72),.9)
def rideau(y0,y1):
    n=120;v=[];f=[]
    for i in range(n+1):
        y=mix(y0,y1,i/n);x=XG+.10+.035*math.sin(i*.75)+.012*math.sin(i*1.9)
        v+=[(x,y,.03),(x*1.0,y,2.5)]
    for i in range(n):f.append((2*i,2*i+2,2*i+3,2*i+1))
    m=bpy.data.meshes.new('r');m.from_pydata(v,[],f);o=bpy.data.objects.new('r',m);S.collection.objects.link(o);m.materials.append(rid);m.polygons.foreach_set('use_smooth',[True]*len(f))
rideau(1.0,1.75)
# ---------- lumière ----------
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.75,.85,1,1);bg.inputs[1].default_value=1.2
def aire(pos,vers,e,t,c,ty=None):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=c;l.size=t;
    if ty:l.shape='RECTANGLE';l.size_y=ty
    o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=pos;o.rotation_euler=(V(vers)-V(pos)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
aire((XG-.25,-.05,1.6),(1,.2,1.1),165,1.9,(1,.95,.88),1.6);aire((.3,-3.3,2.3),(0,.4,1.2),26,2.2,(1,.96,.9));aire((-.2,2.3,HT-.06),(-.2,2.3,0),26,1.6,(1,.9,.78))
# ---------- personnages ----------
CL={}
def clip(n):
    if n not in CL:
        d=pickle.load(open(R+f'/an/m_{n}.pkl','rb'));L=[{k:(M(m).to_quaternion(),M(m).to_translation()) for k,m in f.items()} for f in d['loc']];O=[M(m) for m in d['obj']];CL[n]=(L,O)
    return CL[n]
def ech(n,f,boucle=False):
    L,O=clip(n);N=len(L);f=f%(N-1) if boucle else max(0,min(N-1.001,f));i=int(f);k=f-i;a,b=L[i],L[i+1];q={}
    for j in a:
        qa,qb=a[j][0].copy(),b[j][0]
        q[j]=qa.slerp(qb if qa.dot(qb)>=0 else -qb,k)
    ta,tb=O[i].to_translation(),O[i+1].to_translation();ra,rb=O[i].to_quaternion(),O[i+1].to_quaternion();return q,ta.lerp(tb,k),ra.slerp(rb if ra.dot(rb)>=0 else -rb,k)
def fond(a,b,k):
    if k<=0:return a
    if k>=1:return b
    f=lambda x,y:x.copy().slerp(y if x.dot(y)>=0 else -y,k);return {j:f(a[0][j],b[0][j]) for j in a[0]},a[1].lerp(b[1],k),f(a[2],b[2])
class Perso:
    def __init__(s,n,pre,e):
        av=set(bpy.data.objects);d=R+f'/rb/Assets/Avatars/Adults/Male_Adult_{n}/';bpy.ops.import_scene.fbx(filepath=d+f'Export/Male_Adult_{n}_facial.fbx');new=[o for o in bpy.data.objects if o not in av]
        s.a=[o for o in new if o.type=='ARMATURE'][0];s.m=[o for o in new if o.type=='MESH'][0];s.e=e;s.a.animation_data_clear();tex=glob.glob(d+'Textures/*.tga');T=lambda k:next((t for t in tex if k in t),None)
        s.off=s.a.matrix_world.inverted()@s.m.matrix_world;print('PARENT',s.m.parent,s.a.matrix_world.to_euler(),s.a.matrix_world.to_scale())
        for sl in s.m.material_slots:
            m=sl.material;k='head' if 'head' in m.name else 'opacity' if 'opac' in m.name else 'body';m.use_nodes=True;N=m.node_tree;N.nodes.clear();ou=N.nodes.new('ShaderNodeOutputMaterial');pr=N.nodes.new('ShaderNodeBsdfPrincipled');N.links.new(pr.outputs[0],ou.inputs[0]);i=N.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(T(k+'_color'));N.links.new(i.outputs[0],pr.inputs['Base Color'])
            if k=='opacity':N.links.new(i.outputs[1],pr.inputs['Alpha'])
            if T(k+'_normal'):
                q=N.nodes.new('ShaderNodeTexImage');q.image=bpy.data.images.load(T(k+'_normal'));q.image.colorspace_settings.name='Non-Color';u=N.nodes.new('ShaderNodeNormalMap');N.links.new(q.outputs[0],u.inputs[1]);N.links.new(u.outputs[0],pr.inputs['Normal'])
            pr.inputs['Roughness'].default_value=.46 if k=='head' else .82
            if k=='opacity':pr.inputs['Roughness'].default_value=1;pr.inputs['Specular IOR Level'].default_value=0
            if k=='head':pr.inputs['Subsurface Weight'].default_value=.12;pr.inputs['Subsurface Scale'].default_value=.008;pr.inputs['Subsurface Radius'].default_value=(1,.35,.2);bw=N.nodes.new('ShaderNodeRGBToBW');N.links.new(i.outputs[0],bw.inputs[0])
            if k=='head':
                for nom,v0,v1 in(('Subsurface Weight',0,.12),('Specular IOR Level',.04,.5),('Roughness',.9,.46)):
                    mr=N.nodes.new('ShaderNodeMapRange');mr.interpolation_type='SMOOTHSTEP';mr.inputs[1].default_value=.09;mr.inputs[2].default_value=.24;mr.inputs[3].default_value=v0;mr.inputs[4].default_value=v1;N.links.new(bw.outputs[0],mr.inputs[0]);N.links.new(mr.outputs[0],pr.inputs[nom])
        for f in s.m.data.polygons:f.use_smooth=True
        s.K=s.m.data.shape_keys.key_blocks;s.B=s.a.pose.bones;s.R={b.name:((b.parent.matrix_local.inverted()@b.matrix_local) if b.parent else b.matrix_local).to_quaternion().inverted() for b in s.a.data.bones};
        for b in s.B:b.rotation_mode='QUATERNION'
        s.maj();s.haut=s.monde('Bip01 Head').to_3x3().inverted()@V((0,0,1));s.sg=1;s.rl=1;s.sg=-1 if s.avant()[1].y>0 else 1;q=s.monde('Bip01 Head').to_translation();o,f=s.avant();print('FACE',f[:],o[:],q[:])
    def pose(s,P,pos,rz):
        q,t,r=P
        for b in s.B:
            b.location=(0,0,0);b.scale=(1,1,1)
            if b.name in q:b.rotation_quaternion=s.R[b.name]@q[b.name]
        s.a.matrix_world=M.Translation(pos)@M.Rotation(rz,4,'Z')@M.Scale(s.e,4)@M.LocRotScale(t,r,V((.01,)*3));s.maj()
    def maj(s):bpy.context.view_layer.update()
    def monde(s,n):return s.a.matrix_world@s.B[n].matrix
    def tourne(s,n,ax,an): # rotation dans le monde, autour de l'articulation
        W=s.a.matrix_world;b=s.B[n];m=W@b.matrix;c=m.to_translation();b.matrix=W.inverted()@(M.Translation(c)@M.Rotation(an,4,ax)@M.Translation(-c)@m);s.maj()
    def avant(s): # direction du visage
        g=lambda n:s.monde(n).to_translation();o=(g('Bip01 LEye')+g('Bip01 REye'))/2;d=g('Bip01 LEye')-g('Bip01 REye');h=g('Bip01 Head');u=(s.monde('Bip01 Head').to_3x3()@s.haut).normalized();return o,d.cross(u).normalized()*s.sg
    def fixe(s,cible,k,tors=.0,pen=0):
        for _ in range(3):
            for n,w in(('Bip01 Spine2',tors),('Bip01 Neck',.35),('Bip01 Head',.75)):
                o,f=s.avant();q=f.rotation_difference((cible-o).normalized());a,an=q.to_axis_angle();
                if w:s.tourne(n,a,an*w*k)
        # tête droite
        o,f=s.avant();u=(s.monde('Bip01 Head').to_3x3()@s.haut).normalized();c=f.cross(V((0,0,1))).normalized();an=math.asin(max(-1,min(1,u.dot(c))));s.tourne('Bip01 Head',f,(-an*s.rl+pen)*k)
    def aim(s,n,v0,v1,k=1):
        q=v0.normalized().rotation_difference(v1.normalized());q=Q().slerp(q,k);a,an=q.to_axis_angle();s.tourne(n,a,an)
    def bras(s,c,cib,coude,doigts,paume,k):
        if k<=0:return
        g=lambda n:s.monde(f'Bip01 {c} {n}').to_translation();S0,E0,H0=g('UpperArm'),g('Forearm'),g('Hand');l1,l2=(E0-S0).length,(H0-E0).length;C=H0.lerp(cib,k);d=C-S0;L=min(d.length,(l1+l2)*.998);d.normalize();x=(l1*l1-l2*l2+L*L)/(2*L);h=math.sqrt(max(0,l1*l1-x*x));n0=(E0-S0)-d*(E0-S0).dot(d);n1=coude-d*coude.dot(d);n=(n0.normalized().lerp(n1.normalized(),k)).normalized();El=S0+d*x+n*h
        s.aim(f'Bip01 {c} UpperArm',E0-S0,El-S0);E1,H1=g('Forearm'),g('Hand');s.aim(f'Bip01 {c} Forearm',H1-E1,S0+d*L-E1)
        h0=g('Hand');f=(g('Finger2')-h0).normalized();i=(g('Finger1')-g('Finger4')).normalized();pn=f.cross(i)*(1 if c=='R' else -1);pn.normalize()
        A=M((f,pn,f.cross(pn))).transposed();dd=doigts.normalized();pp=(paume-dd*paume.dot(dd)).normalized();Bm=M((dd,pp,dd.cross(pp))).transposed();q=Q().slerp((Bm@A.transposed()).to_quaternion(),k);a,an=q.to_axis_angle();s.tourne(f'Bip01 {c} Hand',a,an)
    def doigts(s,c,src,k):
        for b in s.B:
            if f'{c} Finger' in b.name and b.name in src:q=s.R[b.name]@src[b.name];b.rotation_quaternion=b.rotation_quaternion.copy().slerp(q if b.rotation_quaternion.dot(q)>=0 else -q,k)
        s.maj()
    def visage(s,**k):
        for b in s.K[1:]:b.value=0
        for n,v in k.items():
            for b in s.K:
                if b.name==n or b.name.startswith('AK_') and b.name[6:] in(n,n+'Left',n+'Right'):b.value=cl(v)
A=Perso('06','m',.915);B=Perso('01','m',1.035)
# ---------- téléphone ----------
bpy.ops.mesh.primitive_cube_add(size=1);tel=bpy.context.object;tel.scale=(.0775,.0082,.160);bpy.ops.object.transform_apply(scale=True)
import bmesh
bm=bmesh.new();bm.from_mesh(tel.data);ed=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).normalized().y)>.9];bmesh.ops.bevel(bm,geom=ed,offset=.0125,segments=10,affect='EDGES',profile=.5);bm.to_mesh(tel.data);bm.free();q=tel.modifiers.new('b','BEVEL');q.width=.0014;q.segments=3;q.limit_method='ANGLE';tel.data.materials.append(mat('alu',(.22,.21,.20),.3,Metallic=1.))
sc=mat('ecran',(0,0,0),.12);N=sc.node_tree;pr=N.nodes['Principled BSDF'];t=N.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(R+'/ecran.png');N.links.new(t.outputs[0],pr.inputs['Emission Color']);pr.inputs['Emission Strength'].default_value=1.28;pr.inputs['Specular IOR Level'].default_value=.03
sw,sh=.0728,.0728*3776/1840;r=.0105;P=[]
for cx,cz,a0 in((sw/2-r,sh/2-r,0),(-sw/2+r,sh/2-r,90),(-sw/2+r,-sh/2+r,180),(sw/2-r,-sh/2+r,270)):
    for i in range(11):a=math.radians(a0+9*i);P.append((cx+r*math.cos(a),-.00425,cz+r*math.sin(a)))
m=bpy.data.meshes.new('e');m.from_pydata(P,[],[tuple(range(len(P)))]);uv=m.uv_layers.new()
for l in m.loops:v=m.vertices[l.vertex_index].co;uv.data[l.index].uv=(v.x/sw+.5,v.z/sh+.5)
e=bpy.data.objects.new('ecran',m);S.collection.objects.link(e);m.materials.append(sc);e.parent=tel
# ---------- caméra ----------
c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam;c.sensor_fit='VERTICAL';c.sensor_height=24;c.clip_start=.01;c.dof.use_dof=True;c.dof.aperture_fstop=2.4
VH=1.92;DC=3.0;c.lens=24*DC/VH
S.render.engine='CYCLES';C=S.cycles;C.samples=SPP;C.use_adaptive_sampling=True;C.adaptive_threshold=.03;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=6;C.diffuse_bounces=3;C.glossy_bounces=2;C.transmission_bounces=3;C.transparent_max_bounces=24;C.caustics_reflective=C.caustics_refractive=False;C.sample_clamp_indirect=4;S.render.use_persistent_data=True;S.render.resolution_x=LARG;S.render.resolution_y=LARG*16//9;S.render.use_motion_blur=False;S.view_settings.view_transform='Khronos PBR Neutral';S.view_settings.exposure=-.35;S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=96
FIN=8.4;T0,T1=1.45,3.35;DIST=2.55
nz=lambda t,f,s:math.sin(t*f+s)*.6+math.sin(t*f*1.73+2.1*s)*.4
cli=lambda t,L:max([0]+[1-abs(t-x)/.09 for x in L])
def trajet(t): # vitesse en trapèze -> distance parcourue
    d=T1-T0;r=.35;v=DIST/(d-r);x=max(0,min(d,t-T0));return (v*x*x/(2*r) if x<r else v*(x-r/2) if x<d-r else DIST-v*(d-x)**2/(2*r)),(cl(x/r)*cl((d-x)/r) if 0<x<d else 0)
REL=[None]
def pose(t):
    # grand frère
    parle=io(p(t,4.05,.4))*(1-io(p(t,5.75,.5)));P=fond(ech('idle_neutral_02',40+t*30),ech('gestic_talk_excited_01',60+(t-4)*30),parle*.8);A.rz=mix(0,-.32,io(p(t,3.6,.5)));A.pose(P,V((.23,0,0)),A.rz)
    ph=io(p(t,5.75,.35))
    ch=io(p(t,3.3,.3));bou=parle*(.35+.35*math.sin(t*17)+.2*math.sin(t*27)) if 4.15<t<5.3 else 0
    A.visage(AU_12_LipCornerPuller=1-ch,AU_06_CheekRaiser=.65*(1-ch),HB_07_MouthSmile=.35*(1-ch),AU_05_UpperLidRaiser=.8*ch,EyeBlink=cli(t,[.9,2.6,4.6,6.4]),AU_02_OuterBrowRaiser=ch,JawOpen=.28*ch*(1-parle)+.45*max(0,bou)+.22*ph,MouthFrown=.35*ch*(1-ph))
    # petit frère
    d,v=trajet(t);P=fond(ech('idle_neutral_01',20+t*30),ech('walk_neutral',4+d/(1.496*B.e)*32,True),v);P=(P[0],V((0,0,P[1].z)),P[2]);B.rz=0;x=mix(-.42,-.235,io(p(t,T0+.4,1.4)));B.pose(P,V((x,DIST-d+.04,0)),0)
    rb=io(p(t,3.25,.35))*(1-io(p(t,5.6,.35)));CAM=V((.0,-DC,1.35));ya=A.avant()[0].copy();yb=B.avant()[0].copy();A.fixe(CAM.lerp(yb,io(p(t,3.0,.45))).lerp(V((-.30,-.45,1.3)),ph) if t<6.05 else V((-.30,-.45,1.3)),.92,.10);B.fixe(CAM.lerp(ya,rb),.92,.08,.05*rb);te=io(p(t,5.35,.6));rit=p(t,4.0,.4)*(1-p(t,5.6,.4))
    B.visage(AU_12_LipCornerPuller=mix(.35,1,p(t,3.0,.5)),AU_06_CheekRaiser=.6*p(t,3.0,.5),HB_07_MouthSmile=.45*p(t,3.0,.5),EyeBlink=cli(t,[1.2,3.1,5.45,7.2]),JawOpen=.14*rit,BrowOuterUp=.25*rit)
    # il montre le téléphone
    tel.hide_render=e.hide_render=te<.22;hp=B.monde('Bip01 R Hand').to_translation();ct=V((-.33+.002*nz(t,1.3,1),-.45,1.36+.002*nz(t,1.6,3)));cible=ct+V((.040,.030,-.075))
    B.bras('R',cible,V((-.45,.1,-1)),V((-.75,-.10,1)),V((.10,-1,-.08)),te);B.doigts('R',ech('cell_phone_textmessage',500)[0],te*.4)
    H=B.monde('Bip01 R Hand')
    if te>=.999:tel.matrix_world=M.Translation(ct);REL[0]=H.inverted()@M.Translation(ct)
    else:
        T=H@REL[0] if REL[0] else M.Translation(ct);tel.matrix_world=M.LocRotScale(T.to_translation(),T.to_quaternion(),V((1,1,1)))
    bpy.context.view_layer.update()
    # caméra
    z=io(p(t,6.05,.95));f0=V((0,-DC,1.15));dz=.0835*16/9*DC/VH/1.0;tc=tel.location;lz=.0835*16/9 # hauteur vue au téléphone
    v=.0835*16/9;f1=V((tc.x,tc.y-.0043-v*DC/VH,tc.z));cam.location=f0.lerp(f1,z);
    # même loi de zoom : on garde le regard droit et on décale l'objectif
    c.shift_y=mix((1.60-1.15)/VH,(tc.z+.0645-(.5-.475)*v*-1*-1-f1.z)/v*1.0,z);cam.rotation_euler=(math.pi/2,0,0);c.dof.focus_distance=max(.05,mix(-cam.location.y,(tc-cam.location).length,io(p(t,6.05,.5))));c.dof.aperture_fstop=mix(2.4,9,z)
MODE=ar[4] if len(ar)>4 else 'plein'
gens={A.m,B.m,tel,e}
if MODE=='fond':
    pass
if MODE=='gens':
    S.render.film_transparent=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.image_settings.compression=15
    for o in bpy.data.objects:
        if o not in gens:o.visible_camera=False
def rendu(t,f):
    import time;z0=time.time();pose(t)
    if MODE=='fond':A.m.hide_render=B.m.hide_render=tel.hide_render=e.hide_render=True
    S.render.filepath=f;bpy.ops.render.render(write_still=True);print('TEMPS',t,round(time.time()-z0,2),flush=True)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);X='.png' if MODE=='gens' else '.jpg'
    pose(6.1)
    if TS:
        for t in TS:rendu(t,os.path.abspath(f'{OUT}/{t:05.2f}{X}'))
    else: # a/pas/debut/fin
        for i in range(PART[2]+PART[0],PART[3],PART[1]):
            f=os.path.abspath(f'{OUT}/{i+1:04d}{X}')
            if not os.path.exists(f):rendu(i/24,f)
