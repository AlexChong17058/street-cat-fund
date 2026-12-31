"""Re-embed only photos whose crop changes under the second look. Usage: glob, old features, out."""
import sys,glob,os,pickle,numpy as np,onnxruntime as ort
from concurrent.futures import ProcessPoolExecutor
import det2
from det2 import *
S=None;mu=np.array([.485,.456,.406]);sd=np.array([.229,.224,.225])
def job(f):
    global S
    _,(k,b,n)=det2.one2(f)
    im=Image.open(f).convert('RGB')
    if k=='first' and b[0]>=.35 and n>=1: return f,k,n,None
    if S is None: o=ort.SessionOptions();o.intra_op_num_threads=1;S=ort.InferenceSession('/root/reid/backbone_q.onnx',o)
    c=im.crop([int(v) for v in b[1:5]]) if b is not None and b[3]-b[1]>=2 and b[4]-b[2]>=2 else im
    q=Image.new('RGB',(max(c.size),)*2,(124,116,104));q.paste(c,((q.width-c.width)//2,(q.height-c.height)//2))
    return f,k,n,S.run(None,{'x':((np.asarray(q.resize((224,224),3))/255-mu)/sd).transpose(2,0,1).astype('f4')[None]})[0][0]
if __name__=='__main__':
    fs=sorted(sum([glob.glob(g) for g in sys.argv[2:]],[]))
    with ProcessPoolExecutor(4) as ex:R=list(ex.map(job,fs,chunksize=8))
    pickle.dump(R,open(sys.argv[1],'wb'));from collections import Counter;print(len(R),Counter(r[1] for r in R),'re-embedded',sum(r[3] is not None for r in R))
