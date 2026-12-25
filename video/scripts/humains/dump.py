import bpy,sys,numpy as np,pickle,os
f=sys.argv[-1];bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f,use_anim=True)
S=bpy.context.scene;a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];ac=a.animation_data.action if a.animation_data else None
r=ac.frame_range if ac else (0,0);F=range(int(r[0]),int(r[1])+1);B=[b.name for b in a.pose.bones];par={b.name:b.parent.name if b.parent else None for b in a.data.bones}
out=[];ob=[]
for k in F:
    S.frame_set(k);out.append({b.name:((b.parent.matrix.inverted()@b.matrix) if b.parent else b.matrix).copy() for b in a.pose.bones});ob.append(a.matrix_world.copy())
pickle.dump(dict(fps=S.render.fps,par=par,ordre=B,loc=[{k:[list(r) for r in m] for k,m in x.items()} for x in out],obj=[[list(r) for r in m] for m in ob]),open('an/'+os.path.basename(f).split('.')[0]+'.pkl','wb'))
print('RES',os.path.basename(f),S.render.fps,r[:],len(B),[round(x,3) for x in ob[0].to_translation()],[round(x,3) for x in ob[-1].to_translation()],[round(x,2) for x in ob[0].to_euler()],B[0])
