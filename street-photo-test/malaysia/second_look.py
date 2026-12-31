# Which cards on the check page should say "please look"? Share of cards marked, and share of the list's mistakes a mark points at.
import sys; sys.path.insert(0,'/tmp'); from lab import *
from concurrent.futures import ProcessPoolExecutor
F,X=load('/root/inat/f_img.pkl','/root/inat/f_new.pkl');C=np.array([int(f.split('/')[-2]) for f in F]);Q=unit(X[:,0]+X[:,1]+X[:,2]);sc=np.load('/tmp/sc_all.npy');multi=np.array([q for q in np.unique(C) if len(np.unique(sc[C==q]))>1]);TH=[0,1,2,3,4]
def one(seed):
    r=np.random.default_rng(seed);u=r.permutation(multi);test=u[len(u)//2:];t=np.array([r.choice(np.flatnonzero((C==q)&(sc==k))) for q in np.sort(test) for k in np.unique(sc[C==q])]);e=unit(Fast(Q[~np.isin(C,test)],C[~np.isin(C,test)]).transform(Q[t]));c=C[t];o=np.zeros((len(TH),6))
    for _ in range(60):
        k,ix,fd=engine.alley(r,c);W=engine.log_odds(e[ix],fd,13.04,-7.67);y=c[ix];asked,said=set(),[]
        while len(asked)<7 and (q:=engine.question(W,asked)):
            a=bool(y[q[1][0]]==y[q[1][1]]);a=a if r.random()<.9 else not a;engine.answer(W,asked,q,a);said.append((*q[1],a))
        W0=engine.log_odds(e[ix],fd,13.04,-7.67)
        for h,th in enumerate(TH):
            odd=[(z,i,j,a) for z,(i,j,a) in enumerate(said) if (W0[i,j]<-th if a else W0[i,j]>th)]
            wrong=[z for z,(i,j,a) in enumerate(said) if a!=(y[i]==y[j])]; s2=list(said)
            for z,i,j,a in odd:
                tr=bool(y[i]==y[j]); s2[z]=(i,j,tr if r.random()<.9 else not tr)
            G1,G2=len(engine.final(W,said)),len(engine.final(W,s2)); o[h]+=[1,len(odd),len(wrong),sum(z in [q[0] for q in odd] for z in wrong),abs(G1-k),abs(G2-k)]
    return o
if __name__=="__main__":
    with ProcessPoolExecutor(4) as ex: o=sum(ex.map(one,range(8)))
    for h,x in zip(TH,o): print('model disagrees by more than',h,'| second looks per alley',round(x[1]/x[0],2),'| wrong answers per alley',round(x[2]/x[0],2),'caught',round(x[3]/x[2],2),'| error',round(x[4]/x[0],3),'->',round(x[5]/x[0],3))
