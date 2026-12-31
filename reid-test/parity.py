"""Python and JavaScript grouping must agree on random alleys."""
import sys,os,json,subprocess,warnings;warnings.filterwarnings('ignore');sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from feeders import *
r=np.random.default_rng(0);ix=pick(r);c=C[ix];X=E['crop'][ix];P=LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][ok&~np.isin(C,np.unique(c))],C[ok&~np.isin(C,np.unique(c))]);e=l2(P.transform(X));T=[]
for _ in range(100):
    k,q,f=scenario(r,c,.4,.8);W=16.73*(e[q]@e[q].T)-12.04;W[f[:,None]==f[None]]=-60
    T.append(dict(items=[dict(emb=e[i].tolist(),feeder=int(g)) for i,g in zip(q,f)],want=[sorted(sorted(int(z) for z in g) for g in cluster(W+s)) for s in(0,2,4)]))
json.dump(T,open('/tmp/par.json','w'))
js="const E=require('/root/reid/app/engine.js'),T=JSON.parse(require('fs').readFileSync('/tmp/par.json'));let bad=0;for(const t of T){const W=E.logOdds(t.items);[0,2,4].forEach((s,k)=>{const g=E.cluster(W,s).map(x=>x.sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);if(JSON.stringify(g)!==JSON.stringify(t.want[k].sort((a,b)=>a[0]-b[0])))bad++})}console.log('mismatches',bad,'of',T.length*3)"
print(subprocess.run(['node','-e',js],capture_output=True,text=True))
