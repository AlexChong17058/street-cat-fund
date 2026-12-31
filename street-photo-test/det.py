"""Ways to find the cat, all with the shipped YOLOX-nano. Writes every box above .05 for: whole photo, 2x2 and 3x3 overlapping crops."""
import sys,os,glob,numpy as np,onnxruntime as ort,pickle
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
N=416;g=[];s=[]
for st in (8,16,32):
    n=N//st;y,x=np.mgrid[:n,:n];g.append(np.stack([x,y],-1).reshape(-1,2));s.append(np.full((n*n,1),st))
g=np.concatenate(g);s=np.concatenate(s);D=None
def run(im,ox=0,oy=0):
    global D
    if D is None: o=ort.SessionOptions();o.intra_op_num_threads=1;D=ort.InferenceSession('/root/reid/app/models/cat-detect.onnx',o)
    r=min(N/im.width,N/im.height);a=np.full((N,N,3),114,np.float32);q=np.asarray(im.resize((round(im.width*r),round(im.height*r))))[:,:,::-1];a[:q.shape[0],:q.shape[1]]=q
    p=D.run(None,{D.get_inputs()[0].name:a.transpose(2,0,1)[None]})[0][0];sc=p[:,4]*p[:,20];k=sc>.05;c=(p[k,:2]+g[k])*s[k];w=np.exp(p[k,2:4])*s[k]
    b=np.concatenate([c-w/2,c+w/2],1)/r;b[:,[0,2]]=np.clip(b[:,[0,2]],0,im.width)+ox;b[:,[1,3]]=np.clip(b[:,[1,3]],0,im.height)+oy
    return np.concatenate([sc[k][:,None],b],1)
def tiles(im,n,f):
    w,h=int(im.width*f),int(im.height*f);out=[]
    for i in range(n):
        for j in range(n):
            x,y=round((im.width-w)*i/(n-1)),round((im.height-h)*j/(n-1));out.append(run(im.crop((x,y,x+w,y+h)),x,y))
    return np.concatenate(out)
def nms(b,t):
    b=b[b[:,0]>=t];b=b[b[:,0].argsort()[::-1]];keep=[]
    for q in b:
        ok=True
        for k in keep:
            i=max(0,min(q[3],k[3])-max(q[1],k[1]))*max(0,min(q[4],k[4])-max(q[2],k[2]));A=lambda z:(z[3]-z[1])*(z[4]-z[2])
            if i/(A(q)+A(k)-i+1e-9)>=.5: ok=False;break
        if ok: keep.append(q)
    return np.array(keep).reshape(-1,5)
def one(f):
    im=Image.open(f).convert('RGB');return f,(im.size,run(im),tiles(im,2,.6),tiles(im,3,.45))
if __name__=='__main__':
    fs=sorted(glob.glob(sys.argv[1]))
    with ProcessPoolExecutor(4) as ex:R=dict(ex.map(one,fs,chunksize=8))
    pickle.dump(R,open(sys.argv[2],'wb'));print(len(R))
