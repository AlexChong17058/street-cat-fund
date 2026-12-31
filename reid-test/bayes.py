"""Confirmation that tolerates wrong answers: combine model log-odds with the answer instead of obeying it."""
import sys,warnings;warnings.filterwarnings('ignore');sys.argv=['x','.5'];sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from hard import *
from sklearn.linear_model import LogisticRegression as LR
Q=[0,5,8,10,12,15]
def draw(r,c,km=4):
    u=np.unique(c);k=r.integers(4,16)
    return k,np.concatenate([r.choice(i,min(len(i),r.integers(1,km+1)),replace=False) for i in [np.flatnonzero(c==q) for q in r.choice(u,k,replace=False)]])
def cluster(W):
    G=[[i] for i in range(len(W))];M=W.copy().astype(float);np.fill_diagonal(M,-1e9);n=np.ones(len(W));al=np.ones(len(W),bool)
    while True:
        a,b=np.unravel_index(M.argmax(),M.shape)
        if M[a,b]<=0:break
        M[a]=(n[a]*M[a]+n[b]*M[b])/(n[a]+n[b]);M[:,a]=M[a];M[a,a]=-1e9;M[b]=-1e9;M[:,b]=-1e9
        n[a]+=n[b];G[a]+=G[b];G[b]=[]
    return [g for g in G if g]
def lab(G,n):
    L=np.zeros(n,int)
    for k,g in enumerate(G):L[g]=k
    return L
def episode(r,e,c,A,B,acc,llr,km=4):
    k,ix=draw(r,c,km);S=e[ix]@e[ix].T;y=c[ix];W=A*S+B;done=set();asked=0;res=[];n=len(ix)
    G=cluster(W)
    for q in Q:
        while asked<q:
            best=None
            for x in range(len(G)):
                for z in range(x+1,len(G)):
                    w=W[np.ix_(G[x],G[z])];v=w.mean()
                    if best is None or abs(v)<best[0]:
                        for o in np.argsort(-w.ravel()):
                            p=(G[x][o//w.shape[1]],G[z][o%w.shape[1]])
                            if (min(p),max(p)) not in done:best=(abs(v),p,G[x],G[z]);break
            # weakest existing group: try to split it
            for g in G:
                if len(g)>1:
                    for i in g:
                        o=[j for j in g if j!=i];v=W[i,o].mean();j=o[int(np.argmin(W[i,o]))]
                        if (min(i,j),max(i,j)) not in done and (best is None or abs(v)<best[0]):best=(abs(v),(i,j),[i],o)
            if best is None:break
            _,(i,j),ga,gb=best;done.add((min(i,j),max(i,j)));asked+=1
            t=y[i]==y[j];ans=t if r.random()<acc else not t;d=llr if ans else -llr
            W[np.ix_(ga,gb)]+=d;W[np.ix_(gb,ga)]+=d;G=cluster(W)
        res.append((k,len(G),n,adjusted_rand_score(y,lab(G,n))))
    return res
def prep(s):
    r=np.random.default_rng(s);ix=pick(r);c=C[ix];u=r.permutation(np.unique(c));h=len(u)//2;va=np.isin(c,u[:h]);te=~va
    f0=ok&~np.isin(C,u);f1=ok&~np.isin(C,u[h:]);mk=lambda f:LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][f],C[f])
    ev=l2(mk(f0).transform(E['crop'][ix]))[va];et=l2(mk(f1).transform(E['crop'][ix]))[te];cv=c[va]
    X=[];Y=[];g=np.random.default_rng(5)
    for _ in range(300):
        _,q=draw(g,cv);i,j=np.triu_indices(len(q),1);X.append((ev[q]@ev[q].T)[i,j]);Y.append(cv[q][i]==cv[q][j])
    m=LR(C=1e3).fit(np.concatenate(X)[:,None],np.concatenate(Y));return et,c[te],m.coef_[0,0],m.intercept_[0]
def work(s):
    et,ct,A,B=prep(s);out={'AB':np.array([A,B])}
    for acc in(1,.9,.8):
        for llr in(2.2,6):
            g=np.random.default_rng(1000+s);R=np.array([episode(g,et,ct,A,B,acc,llr) for _ in range(60)]);d=abs(R[:,:,1]-R[:,:,0])
            out[f'user {acc} llr {llr}']=np.stack([d.mean(0),(d<=1).mean(0),R[:,:,3].mean(0)])
    return out
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:R=list(ex.map(work,range(8)))
    print('questions',Q)
    for k in R[0]:print(k,np.mean([r[k] for r in R],0).round(2).tolist(),'sdMAE' if k!='AB' else '',np.std([r[k] for r in R],0).round(2)[0])
