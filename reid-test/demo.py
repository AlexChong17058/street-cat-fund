"""Demo alley: 9 cats, 3 feeders, 15 entries. These cats are kept out of the shipped model's training."""
import sys,json;sys.argv=['x','.5'];sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from hard import *
from PIL import Image
r=np.random.default_rng(4);ix=pick(r);c=C[ix]
PLAN={'A':[(308,1),(369,0),(382,0),(390,1),(423,1)],'B':[(308,2),(382,2),(338,0),(429,1),(357,1)],'C':[(369,1),(338,2),(390,0),(429,2),(432,1)]}
DEMO=sorted({q for v in PLAN.values() for q,_ in v})
if __name__=='__main__':
    o=[]
    for f,v in PLAN.items():
        for q,k in v:
            i=ix[c==q][k];n=f'{f}{len([x for x in o if x["feeder"]==f])+1}.jpg';im=Image.open(F[i]);im.save(f'app/sample/{n}',quality=88);o.append(dict(feeder=f,file=n,truth=int(q),src=str(F[i])))
    json.dump([{k:x[k] for k in('feeder','file')} for x in o],open('app/sample/sample.json','w'));json.dump(o,open('demo_truth.json','w'))
