"""Several feeders each list the cats they know. AI finds the same cat across lists.
Within one feeder's list every cat is different (cannot-link). Test cats are unseen in training."""
import sys,os,warnings;warnings.filterwarnings('ignore');sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bayes import *
Q=[0,3,5,8,10]
def scenario(r,c,lo,hi):
    u,m=np.unique(c,return_counts=True)
    while True:
        k=r.integers(5,16);F_=r.integers(2,5);see=r.uniform(lo,hi);ix=[];fd=[]
        for q in r.choice(u,k,replace=False):
            i=r.permutation(np.flatnonzero(c==q));w=np.flatnonzero(r.random(F_)<see)[:len(i)]
            if len(w)==0:w=[r.integers(F_)]
            for a,b in zip(i,w):ix.append(a);fd.append(b)
        return k,np.array(ix),np.array(fd)
def ep(r,e,c,A,B,acc,llr,lo,hi):
    k,ix,fd=scenario(r,c,lo,hi);n=len(ix);W=A*(e[ix]@e[ix].T)+B;W[fd[:,None]==fd[None]]=-60;y=c[ix];done=set();asked=0;res=[];G=cluster(W)
    for q in Q:
        while asked<q:
            best=None
            for x in range(len(G)):
                for z in range(x+1,len(G)):
                    w=W[np.ix_(G[x],G[z])];v=w.mean()
                    if v<-20:continue
                    if best is None or abs(v)<best[0]:
                        for o in np.argsort(-w.ravel()):
                            p=(G[x][o//w.shape[1]],G[z][o%w.shape[1]])
                            if (min(p),max(p)) not in done:best=(abs(v),p,G[x],G[z]);break
            for g in G:
                if len(g)>1:
                    for i in g:
                        o=[j for j in g if j!=i];v=W[i,o].mean();j=o[int(np.argmin(W[i,o]))]
                        if (min(i,j),max(i,j)) not in done and (best is None or abs(v)<best[0]):best=(abs(v),(i,j),[i],o)
            if best is None or best[0]>4:break        # model already sure: stop asking
            _,(i,j),ga,gb=best;done.add((min(i,j),max(i,j)));asked+=1;t=y[i]==y[j];d=llr if (t if r.random()<acc else not t) else -llr
            W[np.ix_(ga,gb)]+=d;W[np.ix_(gb,ga)]+=d;G=cluster(W)
        res.append((k,len(G),n,adjusted_rand_score(y,lab(G,n)),asked))
    return res
def calib(ev,cv,lo,hi):
    X=[];Y=[];R=[];g=np.random.default_rng(5)
    for _ in range(300):
        k,q,f=scenario(g,cv,lo,hi);i,j=np.triu_indices(len(q),1);d=f[i]!=f[j];X.append((ev[q]@ev[q].T)[i,j][d]);Y.append((cv[q][i]==cv[q][j])[d]);R.append(k/len(q))
    m=LR(C=1e3).fit(np.concatenate(X)[:,None],np.concatenate(Y));return m.coef_[0,0],m.intercept_[0],np.mean(R)
def work2(s):
    r=np.random.default_rng(s);ix=pick(r);c=C[ix];u=r.permutation(np.unique(c));h=len(u)//2;va=np.isin(c,u[:h]);te=~va
    f0=ok&~np.isin(C,u);f1=ok&~np.isin(C,u[h:]);mk=lambda f:LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][f],C[f])
    ev=l2(mk(f0).transform(E['crop'][ix]))[va];et=l2(mk(f1).transform(E['crop'][ix]))[te];A,B,ratio=calib(ev,c[va],.4,.8);out={'A B ratio':np.array([A,B,ratio])}
    for nm,lo,hi in(('same overlap',.4,.8),('low overlap',.15,.35),('high overlap',.8,1.)):
        for acc in(1,.9,.8):
            g=np.random.default_rng(1000+s);R=np.array([ep(g,et,c[te],A,B,acc,2.2,lo,hi) for _ in range(80)]);d=abs(R[:,:,1]-R[:,:,0])
            out[f'{nm} user{acc}']=np.stack([d.mean(0),(d<=1).mean(0),R[:,:,3].mean(0),R[:,:,4].mean(0)])
        x=R[:,0];out[f'{nm} BASE sum/ratio']=np.array([abs(x[:,2]-x[:,0]).mean(),abs(np.round(x[:,2]*ratio)-x[:,0]).mean(),(abs(np.round(x[:,2]*ratio)-x[:,0])<=1).mean()])
    return out
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:R=list(ex.map(work2,range(8)))
    print('questions',Q,'rows: MAE, within1, ARI, asked')
    for k in R[0]:print(k,np.mean([r[k] for r in R],0).round(2).tolist(),'sd',np.std([r[k] for r in R],0).round(2).ravel()[0])
