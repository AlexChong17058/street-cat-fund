import sys; sys.path.insert(0,'/tmp'); from lab import *
import json
from concurrent.futures import ProcessPoolExecutor
R=json.load(open('/tmp/raw.json')); S=json.load(open('/root/street/sets_new.json'))
pr=np.fromfile('/root/share/app/models/projection.bin','f4') if not os.path.exists('/tmp/projection.old') else np.fromfile('/tmp/projection.old','f4')
class Old: mu=pr[:768]; scalings_=pr[768:].reshape(768,100); transform=lambda s,X:(X-s.mu)@s.scalings_
F,X=load('/root/inat/f_img.pkl','/root/inat/f_new.pkl'); C=np.array([int(f.split('/')[-2]) for f in F]); Q=unit(X[:,0]+X[:,1]+X[:,2]); New=Fast(Q,C)
raw=lambda p:np.array(R[p]['raw'],'f8')
def get(ps): r=np.stack([raw(p) for p in ps]); return {'old':unit(Old().transform(r[:,0])),'old proj, 3 looks':unit(Old().transform(unit(r.sum(1)))),'new':unit(New.transform(unit(r.sum(1))))}
D={}
o=S['outdoor']; D['outdoor 20 cats']=([f"/root/street/p/{x['id']:03d}.jpg" for x in o],[x['cat'] for x in o])
o=S['all']; D['outdoor+home']=([f"/root/street/p/{x['id']:03d}.jpg" for x in o],[x['cat'] for x in o])
m=json.load(open('/root/inat/my_multi.json')); my=[0,1,4,9,11,14,15,16,19,22,24,26,34,35,42,43,45]; nb=[5,7,12,13,18,20,29,21,23,27,28,30,31,32,33,38,46]
def pick(ids):
    P,L=[],[]
    for i in ids:
        fs=sorted([p for p in R if m[i] in p],key=lambda p:int(p.split('/')[-1][:-4]))
        if i==21: fs=fs[1:]
        P+=fs;L+=[20 if i==29 else i]*len(fs)
    return P,L
D['Malaysia 17 cats']=pick(my); D['Malaysia+neighbours 33']=pick(my+nb)
SET=[('live site','old',16.73,-12.04),('old proj, new numbers','old',13.4,-7.235),('new','new',12.89,-7.55)]
def job(a):
    d,(n,k,A,B),seed=a; P,L=D[d]; c=np.unique(L,return_inverse=True)[1]; e=E[d][k]; return d,n,engine.play((e,c,A,B,seed,.9,90))
E={d:get(P) for d,(P,L) in D.items()}
if __name__=="__main__":
    for d,(P,L) in D.items():
        c=np.unique(L,return_inverse=True)[1]; print(d,len(P),'photos, no cat',np.mean([R[p]['found']==0 for p in P]).round(3)); mult=np.array([(c==x).sum()>1 for x in c])
        for k in E[d]:
            s=E[d][k]@E[d][k].T;i,j=np.triu_indices(len(c),1);y=c[i]==c[j];t=s.copy();np.fill_diagonal(t,-9);M=LogisticRegression(C=1e3).fit(s[i,j][:,None],y); print('   ',k.ljust(18),'auc',round(float(roc_auc_score(y,s[i,j])),3),'nearest',(c[t.argmax(1)]==c)[mult].mean().round(3),'same/diff cos',s[i,j][y].mean().round(2),s[i,j][~y].mean().round(2))
    with ProcessPoolExecutor(4) as ex: out=list(ex.map(job,[(d,s,z) for d in D for s in SET for z in range(4)]))
    for d in D:
        for s in SET:
            o=np.concatenate([x[2] for x in out if x[0]==d and x[1]==s[0]]); h=abs(o[:,3]-o[:,0]); a=abs(o[:,2]-o[:,0]); print(d.ljust(24),s[0].ljust(22),'alone',a.mean().round(2),'| err',h.mean().round(2),'w1',(h<=1).mean().round(2),'exact',o[:,8].mean().round(2),'bias',(o[:,3]-o[:,0]).mean().round(2),'range',((o[:,4]<=o[:,0])&(o[:,0]<=o[:,5])).mean().round(2),'width',(o[:,5]-o[:,4]).mean().round(1),'q',o[:,6].mean().round(1))
    T=json.load(open('/root/share/test/sample-truth.json')); tr={t['file']:t['truth'] for t in T}; js=json.load(open('/root/share/app/sample/sample.json')); fs=[x['file'] for x in js]; y=np.array([tr[f] for f in fs]); fd=np.array([ord(x['feeder']) for x in js]); e=get(['/root/share/app/sample/'+f for f in fs])
    for n,k,A,B in SET:
        W=engine.log_odds(e[k],fd,A,B); au=len(engine.cluster(W,2.5)); asked,said=set(),[]
        while len(asked)<7 and (q:=engine.question(W,asked)): t=bool(y[q[1][0]]==y[q[1][1]]);engine.answer(W,asked,q,t);said.append((*q[1],t))
        print('sample',n,'alone',au,'after',len(said),'questions',len(engine.final(W,said)),'truth',len(set(y)))
