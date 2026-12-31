# Ways to combine several photos of a listing: mean of pairs, best pair, averaged description. Same cats and same first photo.
import sys; sys.argv=['x','/root/inat/f_img.pkl','/root/inat/f_new.pkl']; src=open('/tmp/x2b.py').read().split('def one(seed)')[0].replace("if __name__==\"__main__\": np.save","if 0: np.save"); exec(src)
def one(seed):
    r=np.random.default_rng(seed);u=r.permutation(multi);val,test=u[:len(u)//2],u[len(u)//2:];out={}
    ev,et=[unit(lda(Q[~np.isin(C,s)],C[~np.isin(C,s)]).transform(Q)) for s in (multi,test)]
    for mode,m,agg in [('visit',1,'mean')]+[(a,b,c) for a in('visit','day') for b in(2,3) for c in('mean','max','avg')]:
        ab=None;g=[]
        for part,e,cats,N in (('v',ev,val,150),('t',et,test,250)):
            rr=np.random.default_rng(77+seed);by={q:[np.flatnonzero((C==q)&(sc==k)) for k in np.unique(sc[C==q])] for q in cats};by={q:s for q,s in by.items() if len(s)>3};X_,Y=[],[]
            for _ in range(N):
                k,L=alley(rr,by);G=[(list(s[:m]) if mode=='visit' else [s[0]]+sp[:m-1]) for q,f,s,sp in L];n=len(G)
                if agg=='avg': z=unit(np.stack([e[i].mean(0) for i in G]));A=z@z.T
                else:
                    A=np.eye(n)
                    for i in range(n):
                        for j in range(i): p=e[G[i]]@e[G[j]].T;A[i,j]=A[j,i]=p.max() if agg=='max' else p.mean()
                y=np.array([l[0] for l in L]);fd=np.array([l[1] for l in L]);d=fd[:,None]!=fd[None];i,j=np.triu_indices(n,1);z=d[i,j];X_.append(A[i,j][z]);Y.append((y[i]==y[j])[z])
                if part=='t':
                    W=ab[0]*A+ab[1];W[~d]=engine.NEVER;c=len(engine.cluster(W,engine.POINT));g.append((abs(c-k),abs(c-k)<=1))
            if part=='v': M=LogisticRegression(C=1e3).fit(np.concatenate(X_)[:,None],np.concatenate(Y));ab=M.coef_[0,0],M.intercept_[0]
            else: out[mode,m,agg]=[roc_auc_score(np.concatenate(Y),np.concatenate(X_)),*np.mean(np.array(g,float),0)]
    return out
if __name__=="__main__":
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(one,range(8)))
    b=np.array([r['visit',1,'mean'] for r in R])
    for k in R[0]: a=np.array([r[k] for r in R]);print(k,a.mean(0).round(3),'better in',(a[:,1]<b[:,1]).sum(),'of 8')
