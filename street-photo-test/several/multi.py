import sys,os,glob,pickle,numpy as np
sys.path.insert(0,'/root/nb'); import catlib
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageOps
g,s,N=catlib.g,catlib.s,416
def boxes(im,X,Y,W,H,t=.08):
    c=im.crop((X,Y,X+W,Y+H)); r=min(N/W,N/H); a=np.full((N,N,3),114,np.float32); q=np.asarray(c.resize((max(1,int(W*r)),max(1,int(H*r)))))[:,:,::-1]; a[:q.shape[0],:q.shape[1]]=q
    p=catlib.DET.run(None,{catlib.DET.get_inputs()[0].name:a.transpose(2,0,1)[None]})[0][0]; sc=p[:,4]*p[:,20]; an=p[:,4]*p[:,20:29].max(1); k=an>t
    ce,w=(p[k,:2]+g[k])*s[k],np.exp(p[k,2:4])*s[k]; b=np.concatenate([ce-w/2,ce+w/2],1)/r; b=np.clip(b,0,[W,H]*2)+[X,Y,X,Y]
    return np.concatenate([sc[k][:,None],an[k][:,None],b],1)
def one(f):
    im=ImageOps.exif_transpose(Image.open(f)).convert('RGB'); im.thumbnail((1280,1280)); W,H=im.size; out=[('whole',(0,0,W,H),boxes(im,0,0,W,H))]
    for z in (.6,.45):
        w,h=int(W*z),int(H*z); n=2 if z==.6 else 3
        for i in range(n):
            for j in range(n):
                x,y=round((W-w)*i/(n-1)),round((H-h)*j/(n-1)); out.append((z,(x,y,w,h),boxes(im,x,y,w,h)))
    return f,(W,H),out
if __name__=='__main__':
    fs=sorted(glob.glob('/root/my/[pu]*.jpg'))+sorted(glob.glob('/root/street/dev/*.jpg'))
    with ProcessPoolExecutor(4,initializer=catlib.init,initargs=('work',)) as ex: pickle.dump(list(ex.map(one,fs,chunksize=8)),open('/tmp/multi.pkl','wb'))
