# 1, 2 or 3 photos per listing. Extra photos: same visit (same scene) or another day (scene nobody else used).
import sys; sys.path.insert(0,'/tmp'); from lab import *
from concurrent.futures import ProcessPoolExecutor
P=sys.argv[1:] or ['/root/inat/f_img.pkl']
F,X=load(*P); C=np.array([int(f.split('/')[-2]) for f in F]); B=X[:,3]
Q=unit(X[:,0]+X[:,1]+X[:,2]); 
if __name__=="__main__": np.save('/tmp/sc2.npy',scenes(C,B))
sc=np.load('/tmp/sc2.npy')
multi=np.array([q for q in np.unique(C) if len(np.unique(sc[C==q]))>1])
def alley(r,by):
    u=list(by);k=min(len(u),r.integers(5,16));F_=r.integers(2,5);see=r.uniform(.4,.8);L=[]
    for q in r.permutation(u)[:k]:
        S=[r.permutation(s) for s in by[q]];S=[S[i] for i in r.permutation(len(S))];w=np.flatnonzero(r.random(F_)<see)[:len(S)];w=w if len(w) else [r.integers(F_)]
        for n,f in enumerate(w):
            spare=[S[i][0] for i in range(len(w)+n,len(S),len(w))]
            L.append((q,f,S[n],spare))
    return k,L
def table(e,L,mode,m):
    G=[(list(s[:m]) if mode=='visit' else [s[0]]+sp[:m-1]) for q,f,s,sp in L]
    n=len(G);A=np.zeros((n,n))
    for i in range(n):
        for j in range(i): A[i,j]=A[j,i]=(e[G[i]]@e[G[j]].T).mean()
    return A,np.mean([len(g) for g in G])
def one(seed):
    r=np.random.default_rng(seed);u=r.permutation(multi);val,test=u[:len(u)//2],u[len(u)//2:]
    out={}
    es={'v':unit(lda(Q[~np.isin(C,multi)],C[~np.isin(C,multi)]).transform(Q)),'t':unit(lda(Q[~np.isin(C,test)],C[~np.isin(C,test)]).transform(Q))}
    sets={'v':val,'t':test}
    for need in (1,): # 1: only cats with spare scenes
        for mode,m in (('visit',1),('visit',2),('visit',3),('day',2),('day',3)):
            res=[];ab=None
            for part,N in (('v',150),('t',200)):
                rr=np.random.default_rng(77+seed);by={q:[np.flatnonzero((C==q)&(sc==k)) for k in np.unique(sc[C==q])] for q in sets[part]}
                if need: by={q:s for q,s in by.items() if len(s)>3}
                X_,Y=[],[];g=[]
                for _ in range(N):
                    k,L=alley(rr,by);A,mm=table(es[part],L,mode,m);y=np.array([l[0] for l in L]);fd=np.array([l[1] for l in L]);d=fd[:,None]!=fd[None]
                    if part=='v': i,j=np.triu_indices(len(L),1);z=d[i,j];X_.append(A[i,j][z]);Y.append((y[i]==y[j])[z]);continue
                    W=ab[0]*A+ab[1];W[~d]=engine.NEVER;auto=len(engine.cluster(W,engine.POINT));asked,said=set(),[]
                    while len(asked)<7 and (q:=engine.question(W,asked)):
                        t=bool(y[q[1][0]]==y[q[1][1]]);t=t if rr.random()<.9 else not t;engine.answer(W,asked,q,t);said.append((*q[1],t))
                    G=engine.final(W,said);own=np.empty(len(L),int)
                    for a,zz in enumerate(G): own[zz]=a
                    g.append((abs(auto-k),abs(auto-k)<=1,abs(len(G)-k),abs(len(G)-k)<=1,((own[:,None]==own[None])==(y[:,None]==y[None])).all(),mm))
                if part=='v': M=LogisticRegression(C=1e3).fit(np.concatenate(X_)[:,None],np.concatenate(Y));ab=M.coef_[0,0],M.intercept_[0]
            out[need,mode,m]=np.mean(np.array(g,float),0)
    return out
if __name__=="__main__":
    print(len(multi),'cats; with >3 scenes',sum(len(np.unique(sc[C==q]))>3 for q in multi))
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(one,range(8)))
    print('only cats with spare days | mode m | alone err w1 | 7q err w1 exact | photos per listing')
    for k in R[0]: print(k,np.mean([r[k] for r in R],0).round(3))
