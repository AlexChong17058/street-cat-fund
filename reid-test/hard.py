"""Cross-scene test: one photo per scene per cat, so burst shots and shared backgrounds cannot help."""
import sys,json,numpy as np
from concurrent.futures import ProcessPoolExecutor
from sklearn.cluster import AgglomerativeClustering as AC
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
from sklearn.metrics import roc_auc_score,adjusted_rand_score
l2=lambda x:x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
Z=[np.load(f'e{i}.npz') for i in range(4)]
F=np.concatenate([z['f'] for z in Z]);N=np.concatenate([z['n'] for z in Z])
E={k:l2(np.concatenate([z[k] for z in Z])) for k in('crop','bg','full')}
import os as _o
if _o.environ.get('SHIP'):E['crop']=l2(np.concatenate([np.load(f'n{i}.npz')['crop'] for i in range(4)]));assert (np.concatenate([np.load(f'n{i}.npz')['f'] for i in range(4)])==F).all()
C=np.array([int(f.split('/')[1]) for f in F])
SCENE=float(sys.argv[1]) if len(sys.argv)>1 else .5
ok=N==1                                   # exactly one detected cat: label is unambiguous
sc=np.full(len(F),-1)
for c in np.unique(C[ok]):
    i=np.flatnonzero(ok&(C==c))
    sc[i]=0 if len(i)<2 else AC(n_clusters=None,metric='precomputed',linkage='single',distance_threshold=1-SCENE).fit_predict(np.clip(1-E['bg'][i]@E['bg'][i].T,0,2))
def pick(rng):                            # one photo per scene
    k=[]
    for c in np.unique(C[ok]):
        i=np.flatnonzero(ok&(C==c)); u=np.unique(sc[i])
        if len(u)>=2: k+=[rng.choice(i[sc[i]==s]) for s in u]
    return np.array(k)
def pairs(e,c):
    s=e@e.T;i,j=np.triu_indices(len(c),1);y=c[i]==c[j];v=s[i,j]
    t=np.quantile(v[~y],.99);np.fill_diagonal(s,-9)
    return roc_auc_score(y,v),(v[y]>t).mean(),(c[s.argmax(1)]==c).mean()
def sim(e,c,t,seed,n,kmax=4):
    r=np.random.default_rng(seed);u,m=np.unique(c,return_counts=True);out=[]
    for _ in range(n):
        k=r.integers(4,min(15,len(u)-1)+1);ix=[]
        for q in r.choice(u,k,replace=False):
            i=np.flatnonzero(c==q);ix.append(r.choice(i,min(len(i),r.integers(1,kmax+1)),replace=False))
        ix=np.concatenate(ix);L=AC(n_clusters=None,metric='precomputed',linkage='average',distance_threshold=t).fit_predict(np.clip(1-e[ix]@e[ix].T,0,2))
        out.append((k,L.max()+1,len(ix),adjusted_rand_score(c[ix],L)))
    return np.array(out)
def one(s):
    r=np.random.default_rng(s);ix=pick(r);c=C[ix];u=r.permutation(np.unique(c));h=len(u)//2
    va=np.isin(c,u[:h]);te=~va
    trn=ok&~np.isin(C,u)                  # LDA fitted on cats outside this whole subset, plus val cats
    trn2=ok&~np.isin(C,u[h:]);out={}
    P=LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][trn2],C[trn2])
    P1=LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][trn],C[trn])
    for nm,ev,et in [(k,E[k][ix],E[k][ix]) for k in E]+[('crop_lda',l2(P1.transform(E['crop'][ix])),l2(P.transform(E['crop'][ix])))]:
        a,t1,r1=pairs(et[te],c[te])
        g=np.linspace(.05,1.1,30);t=min(g,key=lambda t:abs((lambda x:x[:,1]-x[:,0])(sim(ev[va],c[va],t,5,40))).mean())
        q=sim(et[te],c[te],t,99,200);z=sim(ev[va],c[va],t,5,200);ratio=(z[:,0]/z[:,2]).mean();d=q[:,1]-q[:,0]
        out[nm]=[a,t1,r1,abs(d).mean(),(abs(d)<=1).mean(),d.mean(),q[:,3].mean(),abs(np.round(q[:,2]*ratio)-q[:,0]).mean(),abs(q[:,2]-q[:,0]).mean()]
    return len(u),len(ix),out
if __name__=='__main__':
    print('single-cat photos',ok.sum(),'none',(N==0).sum(),'multi',(N>1).sum())
    with ProcessPoolExecutor(4) as ex:R=list(ex.map(one,range(8)))
    print('cats with >=2 scenes',R[0][0],'photos',R[0][1])
    print('columns: auc tpr@1%fpr rank1 | count_MAE within1 bias ARI | MAE_ratio_baseline MAE_count_photos')
    for k in R[0][2]:
        v=np.array([r[2][k] for r in R]);print(f'{k:9}',np.round(v.mean(0),3),'sd',np.round(v.std(0),3)[[0,2,3]])
