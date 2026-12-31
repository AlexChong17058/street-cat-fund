"""Second look when the shipped detector sees no cat. People upload cats, so any four-legged animal it names counts as one."""
import sys,glob,pickle,numpy as np
import det
from det import *
def run2(im,ox=0,oy=0):
    det.run(Image.new('RGB',(8,8))) if det.D is None else 0
    D=det.D;r=min(N/im.width,N/im.height);a=np.full((N,N,3),114,np.float32);q=np.asarray(im.resize((max(1,round(im.width*r)),max(1,round(im.height*r)))))[:,:,::-1];a[:q.shape[0],:q.shape[1]]=q
    p=D.run(None,{D.get_inputs()[0].name:a.transpose(2,0,1)[None]})[0][0];cat=p[:,4]*p[:,20];an=p[:,4]*p[:,20:29].max(1);k=an>.05;c=(p[k,:2]+g[k])*s[k];w=np.exp(p[k,2:4])*s[k]
    b=np.concatenate([c-w/2,c+w/2],1)/r;b[:,[0,2]]=np.clip(b[:,[0,2]],0,im.width)+ox;b[:,[1,3]]=np.clip(b[:,[1,3]],0,im.height)+oy
    return np.concatenate([cat[k][:,None],b,an[k][:,None]],1)
def top(b,t):
    b=b[b[:,5]>=t]; return b[b[:,5].argmax()] if len(b) else None
def second(im,B,n=3,f=.45,t=.35):
    b=top(B,.3)
    if b is not None: return 'whole',b
    w,h=int(im.width*f),int(im.height*f)
    T=np.concatenate([run2(im.crop((x,y,x+w,y+h)),x,y) for i in range(n) for j in range(n) for x,y in [(round((im.width-w)*i/(n-1)),round((im.height-h)*j/(n-1)))]])
    b=top(T,t)
    if b is not None:   # look again at the area around it, so a cat cut by a crop edge comes back whole
        S=max(b[3]-b[1],b[4]-b[2])*2.2;cx,cy=(b[1]+b[3])/2,(b[2]+b[4])/2;x0,y0,x1,y1=[int(v) for v in(max(0,cx-S/2),max(0,cy-S/2),min(im.width,cx+S/2),min(im.height,cy+S/2))]
        z=run2(im.crop((x0,y0,x1,y1)),x0,y0);z=z[[ (max(q[1],b[1])<min(q[3],b[3])) and (max(q[2],b[2])<min(q[4],b[4])) for q in z]] if len(z) else z
        c=top(z,.3);c=c if c is not None else b;w=top(B,.1)
        # A weak box from the whole photo that holds the zoomed one is a big cat the zoom cut into pieces.
        if w is not None and max(0,min(w[3],c[3])-max(w[1],c[1]))*max(0,min(w[4],c[4])-max(w[2],c[2]))>=.8*(c[3]-c[1])*(c[4]-c[2]): return 'faint',w
        return 'zoom',c
    b=top(B,.1)
    return ('faint',b) if b is not None else (None,None)
def one2(f):
    im=Image.open(f).convert('RGB');B=run2(im);c=nms(B[:,:5],.3)
    if len(c): return f,('first',max(c,key=lambda q:(q[3]-q[1])*(q[4]-q[2])),len(c))
    k,b=second(im,B);return f,(k,b,int(b is not None))
if __name__=='__main__':
    fs=sorted(glob.glob(sys.argv[1]))
    with ProcessPoolExecutor(4) as ex:R=dict(ex.map(one2,fs,chunksize=4))
    pickle.dump(R,open(sys.argv[2],'wb'));from collections import Counter;print(Counter(v[0] for v in R.values()))
    if len(sys.argv)>3:
        from PIL import ImageDraw
        ms=[f for f in fs if R[f][0]!='first'];W=Image.new('RGB',(8*240,-(-len(ms)//8)*200),'white');d=ImageDraw.Draw(W)
        for n,f in enumerate(ms):
            im=Image.open(f).convert('RGB');w0=im.width;im.thumbnail((236,180));r=im.width/w0;x,y=n%8*240,n//8*200;W.paste(im,(x,y+16));k,b,_=R[f];t=f[-7:-4]
            if b is not None: d.rectangle([x+b[1]*r,y+16+b[2]*r,x+b[3]*r,y+16+b[4]*r],outline={'whole':'yellow','zoom':'cyan','faint':'red'}[k],width=3);t+=f' {k} {b[5]:.2f}'
            d.text((x+2,y+2),t,fill='black')
        W.save(sys.argv[3])
