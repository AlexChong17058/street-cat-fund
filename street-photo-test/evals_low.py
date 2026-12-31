import json,numpy as np
from sklearn.metrics import roc_auc_score
P=json.load(open('/root/street/pick.json'))
Z=[np.load(f'/root/street/f{i}.npz') for i in range(4)];ID=np.concatenate([z['id'] for z in Z]);X=np.concatenate([z['x'] for z in Z]);NB=np.concatenate([z['n'] for z in Z])
pr=np.fromfile('/root/reid/app/models/projection.bin','f4');mu,W=pr[:768],pr[768:].reshape(768,100)
L=np.load('/root/street/low.npz')
for i,v in zip(L['id'],L['x']): X[np.flatnonzero(ID==i)[0]]=v
e=(X-mu)@W;e/=np.linalg.norm(e,axis=1,keepdims=True);E={i:v for i,v in zip(ID,e)};NBX=dict(zip(ID,NB))
# Chosen by eye before any score was computed: adult cat, clearly visible, one usable photo per date, no collage, frame or extreme close-up.
public=[102,104,105,106,107,95,96,98,108,109,110,111,112,113,91,92,93,94,118,120,115,99]
yard=[13,14,21,22,23,26,28,32,85,87,49,50,140,179,188,191,193,194,0,3,6,224,218,89,248,249,252,253,254,256,257,258,259]
home=[4,5,7,10,11,12,18,19,20,24,25,27,29,30,31,33,35,36,37,38,40,42,43,44,45,47,53,54,55,56,57,60,61,62,63,65,66,75,76,78,79,82,83,90,124,130,134,135,137,139,142,143,144,146,147,149,152,153,155,156,157,158,159,160,162,163,164,166,169,170,173,177,187,197,198,205,206,207,209,210,211,212,213,222,223,227,230,231,235,236,239,241,242,243,244,245,246,255,260]
S={'public':public,'outdoor':public+yard,'all':public+yard+home};out={}
for k,ix in S.items():
    c=np.array([P[i]['cat'] for i in ix]);V=np.stack([E[i] for i in ix]);s=V@V.T;i,j=np.triu_indices(len(ix),1);y=c[i]==c[j]
    multi=[q for q in range(len(ix)) if (c==c[q]).sum()>1];np.fill_diagonal(s,-9);r=np.mean([c[s[q].argmax()]==c[q] for q in multi])
    ch=np.mean([((c==c[q]).sum()-1)/(len(ix)-1) for q in multi]);u,n=np.unique(c,return_counts=True)
    rng=np.random.default_rng(0);bs=[]
    for _ in range(500):
        t=rng.choice(u,len(u));qs=[np.flatnonzero(c==a) for a in t];lab=np.concatenate([[m]*len(q) for m,q in enumerate(qs)]);qq=np.concatenate(qs);src=np.concatenate([[a]*len(q) for a,q in zip(t,qs)]);a,b=np.triu_indices(len(qq),1);yy=lab[a]==lab[b];ok=yy|(src[a]!=src[b])
        if yy.sum() and (~yy[ok]).sum(): bs.append(roc_auc_score(yy[ok],s[qq[a],qq[b]][ok]))
    print(f"{k:8} photos {len(ix)} cats {len(u)} (2+ dates: {(n>1).sum()}) AUC {roc_auc_score(y,s[i,j]):.3f} [{np.percentile(bs,2.5):.2f}-{np.percentile(bs,97.5):.2f}] rank-1 {r:.2f} (chance {ch:.2f}) no cat found {np.mean([NBX[q]==0 for q in ix]):.2f}  same mean {s[i,j][y].mean():.2f} diff mean {s[i,j][~y].mean():.2f}")
    if False:
        for a in u:
            q=np.flatnonzero(c==a)
            if len(q)>1:
                w=s[np.ix_(q,q)][np.triu_indices(len(q),1)];hit=[c[s[t].argmax()] for t in q];print('    ',a[:22],len(q),'same-cat sims',np.round(sorted(w),2).tolist()[:10],'nearest right',sum(h==a for h in hit),'/',len(q),[str(h)[:10] for h in hit if h!=a])
    out[k]=[dict(id=int(a),cat=str(b),emb=[round(float(t),5) for t in v]) for a,b,v in zip(ix,c,V)]
json.dump(out,open('/root/street/sets_low.json','w'))
