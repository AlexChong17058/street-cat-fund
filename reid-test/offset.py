import sys,os,warnings;warnings.filterwarnings('ignore');sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import feeders;from feeders import *
P=[0,1,2,2.5,3,4];RG=[(4,0),(5,0),(5,1),(6,0),(6,1)]
def fin(r,e,c,A,B):
    kp={};o=feeders.cluster
    def spy(W):kp['W']=W.copy();return o(W)
    feeders.cluster=spy;R=ep(r,e,c,A,B,.9,2.2,.4,.8);feeders.cluster=o;W=kp['W'];return R[-1][0],[len(o(W+d)) for d in P],[(len(o(W+a)),len(o(W+b))) for a,b in RG]
def w4(s):
    r=np.random.default_rng(s);ix=pick(r);c=C[ix];u=r.permutation(np.unique(c));h=len(u)//2;va=np.isin(c,u[:h]);te=~va
    f0=ok&~np.isin(C,u);f1=ok&~np.isin(C,u[h:]);mk=lambda f:LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][f],C[f])
    ev=l2(mk(f0).transform(E['crop'][ix]))[va];et=l2(mk(f1).transform(E['crop'][ix]))[te];A,B,_=calib(ev,c[va],.4,.8);o=[]
    for e,cc in((ev,c[va]),(et,c[te])):
        g=np.random.default_rng(s+50);R=[fin(g,e,cc,A,B) for _ in range(60)]
        d=np.array([[a-k for a in p] for k,p,_ in R]);o.append(np.r_[abs(d).mean(0),d.mean(0),(abs(d)<=1).mean(0),[np.mean([x[j][0]<=k<=x[j][1] for k,_,x in R]) for j in range(len(RG))],[np.mean([x[j][1]-x[j][0] for k,_,x in R]) for j in range(len(RG))]])
    return o
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:R=np.array(list(ex.map(w4,range(8)))).mean(0).round(2)
    for n,v in zip(('val','test'),R):print(n,'offset',P,'\n MAE',v[:6],'\n bias',v[6:12],'\n within1',v[12:18],'\n range',RG,'cover',v[18:23],'width',v[23:])
