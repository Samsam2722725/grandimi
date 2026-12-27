# lit les poids sans torch, mélange débruitage 50/50, écrit un ONNX
import zipfile,pickle,numpy as np,onnx
from onnx import helper as h,numpy_helper as nh,TensorProto as T
def lire(f):
    z=zipfile.ZipFile(f);rac=[n for n in z.namelist() if n.endswith('data.pkl')][0][:-8]
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n=='_rebuild_tensor_v2':return lambda st,off,size,stride,*a:np.frombuffer(z.read(rac+'data/'+st),np.float32)[off:off+int(np.prod(size))].reshape(size)
            if n=='OrderedDict':import collections;return collections.OrderedDict
            if n=='FloatStorage':return 'f'
            if n=='_rebuild_parameter':return lambda d,*a:d
            raise Exception(m+n)
        def persistent_load(s,p):return p[2]
    d=U(z.open(rac+'data.pkl')).load();return d.get('params',d)
A,B=lire('realesr-general-x4v3.pth'),lire('realesr-general-wdn-x4v3.pth');K=.5
W={k:(A[k]*K+B[k]*(1-K)).astype(np.float32) for k in A};ks=sorted({int(k.split('.')[1]) for k in W});print(len(ks),W['body.0.weight'].shape)
nd=[];ini=[];x='x'
for k in ks:
    w=W[f'body.{k}.weight'];y=f'y{k}'
    if w.ndim==4:
        ini+=[nh.from_array(w,f'w{k}'),nh.from_array(W[f'body.{k}.bias'],f'b{k}')];nd.append(h.make_node('Conv',[x,f'w{k}',f'b{k}'],[y],pads=[1]*4,kernel_shape=[3,3]))
    else:ini.append(nh.from_array(w.reshape(-1,1,1),f'w{k}'));nd.append(h.make_node('PRelu',[x,f'w{k}'],[y]))
    x=y
ini.append(nh.from_array(np.float32([1,1,4,4]),'sc'))
nd+=[h.make_node('DepthToSpace',[x],['ps'],blocksize=4,mode='CRD'),h.make_node('Resize',['x','','sc'],['up'],mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor'),h.make_node('Add',['ps','up'],['o'])]
g=h.make_graph(nd,'g',[h.make_tensor_value_info('x',T.FLOAT,[1,3,'h','w'])],[h.make_tensor_value_info('o',T.FLOAT,None)],ini);m=h.make_model(g,opset_imports=[h.make_opsetid('',13)]);m.ir_version=8;onnx.save(m,'sr.onnx')
