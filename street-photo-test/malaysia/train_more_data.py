# What to train on: 8 photos a cat, all photos, plus open sightings. Same unseen cats, same test photos.
import sys; sys.path.insert(0,'/tmp'); from lab import *
from concurrent.futures import ProcessPoolExecutor
F,X=load('/root/inat/f_img.pkl','/root/inat/f_new.pkl'); old=np.array(['/img/' in f for f in F]); C=np.array([int(f.split('/')[-2]) for f in F]); B=X[:,3]
Q=unit(X[:,0]+X[:,1]+X[:,2]); P0=X[:,0]
XI=CI=None
if os.path.exists('/root/inat/f_inat.pkl') and '+' in sys.argv:
    FI,Y_=load('/root/inat/f_inat.pkl'); g=np.array([f.split('/')[-2] for f in FI]); u,CI=np.unique(g,return_inverse=True); my=np.array(['/my/' in f for f in FI]); n=np.bincount(CI); k=(n[CI]>1)&~my; XI=unit(Y_[k,0]+Y_[k,1]+Y_[k,2]); CI=CI[k]+10000
if __name__=="__main__": np.save('/tmp/sc_all.npy',scenes(C,B))
sc=np.load('/tmp/sc_all.npy'); multi=np.array([q for q in np.unique(C) if len(np.unique(sc[C==q]))>1])
def one(seed):
    r=np.random.default_rng(seed);u=r.permutation(multi);val,test=u[:len(u)//2],u[len(u)//2:]
    ix=np.array([r.choice(np.flatnonzero((C==q)&(sc==k))) for q in np.sort(multi) for k in np.unique(sc[C==q])]);v,t=ix[np.isin(C[ix],val)],ix[np.isin(C[ix],test)];out={}
    A=old|True
    V={'now (1 look, 8 photos)':(P0,old,0,.3,100),'3 looks, all photos':(Q,A,0,.3,100),'3 looks, all + open':(Q,A,1,.3,100),'3 looks, all + open, shrink .1':(Q,A,1,.1,100),'3 looks, all + open, 200 dims':(Q,A,1,.3,200)}
    for n,(Z,k,ex,sh,d) in V.items():
        E=[]
        for s in (multi,test):
            m=k&~np.isin(C,s);a,c=Z[m],C[m]
            if ex: a,c=np.concatenate([a,XI]),np.concatenate([c,CI])
            E.append(lda(a,c,sh,d))
        ev,et=unit(E[0].transform(Z[v])),unit(E[1].transform(Z[t]));a,b=calib(ev,C[v]);o=engine.play((et,C[t],a,b,1000+seed,.9,90));d_=abs(o[:,3]-o[:,0]);m=abs(o[:,2]-o[:,0])
        out[n]=[*score(et,C[t]),a,b,m.mean(),(m<=1).mean(),d_.mean(),(d_<=1).mean(),o[:,8].mean()]
    return out
if __name__=="__main__":
    print(len(F),'photos',len(multi),'cats with 2+ scenes, scenes per cat',np.mean([len(np.unique(sc[C==q])) for q in multi]).round(1),'auc nearest | alone err w1 | 7q err w1 exact')
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(one,range(8)))
    for n in R[0]: print(n.ljust(30),np.mean([r[n] for r in R],0).round(3))
