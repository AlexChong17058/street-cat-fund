import glob,os,sys,numpy as np,onnxruntime as ort,torch,timm
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
part,parts=int(sys.argv[1]),int(sys.argv[2]); torch.set_num_threads(1)
o=ort.SessionOptions(); o.intra_op_num_threads=1
det=ort.InferenceSession('w/yolox_s.onnx',o); inp=det.get_inputs()[0].name
g=[];s=[]
for st in (8,16,32):
    n=640//st; y,x=np.mgrid[:n,:n]; g.append(np.stack([x,y],-1).reshape(-1,2)); s.append(np.full((n*n,1),st))
g=np.concatenate(g); s=np.concatenate(s)
def cats(im):
    r=min(640/im.width,640/im.height); a=np.full((640,640,3),114,np.float32)
    q=np.asarray(im.resize((int(im.width*r),int(im.height*r))))[:,:,::-1]; a[:q.shape[0],:q.shape[1]]=q
    p=det.run(None,{inp:a.transpose(2,0,1)[None]})[0][0]
    c=(p[:,:2]+g)*s; w=np.exp(p[:,2:4])*s; sc=p[:,4]*p[:,5+15]; k=sc>.35
    b=np.concatenate([c-w/2,c+w/2],1)[k]/r; sc=sc[k]; keep=[]
    for i in sc.argsort()[::-1]:
        ok=True
        for j in keep:
            iw=np.clip(min(b[i,2],b[j,2])-max(b[i,0],b[j,0]),0,None);ih=np.clip(min(b[i,3],b[j,3])-max(b[i,1],b[j,1]),0,None)
            A=lambda z:(z[2]-z[0])*(z[3]-z[1])
            if iw*ih/(A(b[i])+A(b[j])-iw*ih)>.5: ok=False
        if ok: keep.append(i)
    return b[keep]
m=timm.create_model('vit_small_patch14_dinov2.lvd142m',pretrained=True,pretrained_cfg_overlay=dict(file='w/dinov2_vits14.pth'),img_size=224).eval()
mu=torch.tensor([.485,.456,.406])[:,None,None]; sd=torch.tensor([.229,.224,.225])[:,None,None]
def T(im,pad=False):
    if pad:
        q=Image.new('RGB',(max(im.size),)*2,(124,116,104)); q.paste(im,((q.width-im.width)//2,(q.height-im.height)//2)); im=q
    return (torch.from_numpy(np.asarray(im.resize((224,224),3)).copy()).permute(2,0,1)/255.-mu)/sd
fs=sorted(glob.glob('img/*/*'))[part::parts]; R=[];buf=[]
def flush():
    if not buf:return
    with torch.inference_mode():
        f=m.forward_features(torch.stack([t for b in buf for t in b[2]])); e=torch.cat([f[:,0],f[:,1:].mean(1)],1).numpy()
    for i,b in enumerate(buf): R.append((b[0],b[1],*e[3*i:3*i+3]))
    buf.clear()
for f in fs:
    im=Image.open(f).convert('RGB'); b=cats(im); n=len(b)
    if n:
        b=np.clip(b,0,[im.width,im.height]*2).astype(int); x=max(b.tolist(),key=lambda z:(z[2]-z[0])*(z[3]-z[1])); crop=im.crop(x)
        bg=im.copy()
        for z in b.tolist(): bg.paste((124,116,104),tuple(z))
    else: crop=bg=im
    buf.append((f,n,[T(crop,True),T(bg),T(im)]))
    if len(buf)==16: flush()
flush()
np.savez(f'e{part}.npz',f=[r[0] for r in R],n=[r[1] for r in R],crop=np.stack([r[2] for r in R]),bg=np.stack([r[3] for r in R]),full=np.stack([r[4] for r in R]))
