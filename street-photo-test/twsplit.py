import os,sys,json,pickle;os.environ['SHIP']='1';os.chdir('/root/reid');sys.path.insert(0,'scripts')
import offset;from offset import *
new=len(OUTARG:=[a for a in ['new']])
raw=np.concatenate([np.load(f'n{i}.npz')['crop'] for i in range(4)]);ix={f:i for i,f in enumerate(F)};n=0
for f,k,m,x in pickle.load(open('/root/street/tw_new.pkl','rb')):
    if x is not None: raw[ix[f[f.index('img/'):]]]=x;n+=1
E['crop']=l2(raw)
def go(s):
    r=np.random.default_rng(s);ix=pick(r);c=C[ix];u=r.permutation(np.unique(c));h=len(u)//2;va=np.isin(c,u[:h]);te=~va
    f0=ok&~np.isin(C,u);f1=ok&~np.isin(C,u[h:]);mk=lambda f:LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][f],C[f])
    ev=l2(mk(f0).transform(E['crop'][ix]))[va];et=l2(mk(f1).transform(E['crop'][ix]))[te];A,B,_=calib(ev,c[va],.4,.8)
    j=lambda e,c:[dict(cat=str(a),emb=np.round(v,5).tolist()) for a,v in zip(c,e)]
    return dict(a=float(A),b=float(B),val=j(ev,c[va]),test=j(et,c[te]))
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: json.dump(list(ex.map(go,range(8))),open('/root/street/tw_splits.json','w'));print('ok',n)
