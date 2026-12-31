"""Does AI-ranked 'same cat?' confirmation fix the count? Test cats never seen in training."""
import sys,warnings;warnings.filterwarnings('ignore');sys.argv=['x','.5'];sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from hard import *
Q=[0,3,5,10,15,20]
def episode(r,e,c,kmax,strict,acc,order):
    u=np.unique(c);k=r.integers(4,16);ix=[]
    for q in r.choice(u,k,replace=False):
        i=np.flatnonzero(c==q);ix.append(r.choice(i,min(len(i),r.integers(1,kmax+1)),replace=False))
    ix=np.concatenate(ix);S=e[ix]@e[ix].T;y=c[ix]
    L=AC(n_clusters=None,metric='precomputed',linkage='average',distance_threshold=strict).fit_predict(np.clip(1-S,0,2))
    no=set();res=[];asked=0
    for q in Q:
        while asked<q:
            ids=np.unique(L);cand=[(S[np.ix_(L==a,L==b)].max() if order=='ai' else r.random(),a,b) for x,a in enumerate(ids) for b in ids[x+1:] if (a,b) not in no]
            if not cand:break
            _,a,b=max(cand);asked+=1
            A,B=np.flatnonzero(L==a),np.flatnonzero(L==b);p=np.unravel_index(S[np.ix_(A,B)].argmax(),(len(A),len(B)))
            truth=y[A[p[0]]]==y[B[p[1]]];ans=truth if r.random()<acc else not truth
            if ans:
                L[L==b]=a;no={z for z in no if a not in z and b not in z}
            else:no.add((a,b))
        res.append((k,len(np.unique(L)),len(ix),adjusted_rand_score(y,L)))
    return res
def work(s):
    r=np.random.default_rng(s);ix=pick(r);c=C[ix];u=r.permutation(np.unique(c));h=len(u)//2;va=np.isin(c,u[:h]);te=~va
    # strict threshold: chosen on validation cats so <=1% of different-cat pairs merge
    f0=ok&~np.isin(C,u);f1=ok&~np.isin(C,u[h:]);mk=lambda f:LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][f],C[f])
    ev=l2(mk(f0).transform(E['crop'][ix]))[va];et=l2(mk(f1).transform(E['crop'][ix]))[te]
    sv=ev@ev.T;i,j=np.triu_indices(len(ev),1);strict=1-np.quantile(sv[i,j][c[va][i]!=c[va][j]],.995)
    ratio=np.mean([x[0]/x[2] for x in sim(ev,c[va],.5,5,200)]);out={}
    for nm,km,acc,od in [('ai perfect',4,1,'ai'),('ai 90% user',4,.9,'ai'),('random order',4,1,'rnd'),('ai, 1-2 photos',2,1,'ai')]:
        g=np.random.default_rng(1000+s);R=np.array([episode(g,et,c[te],km,strict,acc,od) for _ in range(120)])
        d=abs(R[:,:,1]-R[:,:,0]);out[nm]=np.concatenate([d.mean(0),(d<=1).mean(0),R[:,:,3].mean(0),[abs(np.round(R[:,0,2]*ratio)-R[:,0,0]).mean()]])
    return out
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:R=list(ex.map(work,range(8)))
    print('questions',Q)
    for k in R[0]:
        v=np.mean([r[k] for r in R],0);sd=np.std([r[k] for r in R],0);n=len(Q)
        print(k,'\n  MAE',v[:n].round(2),'sd',sd[:n].round(2),'\n  within1',v[n:2*n].round(2),'\n  ARI',v[2*n:3*n].round(2),' ratio-baseline MAE',v[-1].round(2))
