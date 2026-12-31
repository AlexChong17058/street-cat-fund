# After-surgery photo: warn if it looks unlike the listed cat, or more like another cat on the list?
import json,os,re,sys,numpy as np
os.chdir('/root/nb');sys.path.insert(0,'/root/nb');os.environ['WORK']='work';os.environ['CATS']='/root/reid/img'
nb=json.load(open('street-cat-fund.ipynb'));cells=[''.join(c['source']) for c in nb['cells'] if c['cell_type']=='code']
pick=[c for c in cells if c.startswith('import os, sys, glob') or 'features.pkl' in c or 'def split(seed)' in c]
for c in pick: exec(c.split('import pandas as pd')[0] if 'def split' in c else c)
import engine
cc=[x for x in cells if 'def calibrate' in x][0]; exec(cc.split('SEEDS, RIGHT')[0])
sets=[(x['test'][0]*1.0,x['test'][1],a,b) for x,(a,b,_) in zip(S,cal)]
o=json.load(open('/root/street/sets_new.json'))['outdoor'];oe=np.array([x['emb'] for x in o]);oc=np.array([x['cat'] for x in o]);oc=np.unique(oc,return_inverse=True)[1]
def trials(e,c,a,b,n,seed):
    r=np.random.default_rng(seed);u=np.unique(c);multi=[q for q in u if (c==q).sum()>1];out=[]
    for _ in range(n):
        k=min(len(u),r.integers(5,13));tgt=r.choice(multi);oth=[q for q in r.permutation(u) if q!=tgt][:k-1]
        pt=r.permutation(np.flatnonzero(c==tgt));listed={tgt:pt[:1+(len(pt)>2 and r.random()<.4)]}
        for q in oth: listed[q]=r.permutation(np.flatnonzero(c==q))[:1]
        for kind in ('right','mixup','outsider'):
            if kind=='right': ph=pt[-1]
            elif kind=='mixup':
                m=[q for q in oth if (c==q).sum()>1]
                if not m: continue
                q=r.choice(m); ph=r.choice([i for i in np.flatnonzero(c==q) if i not in listed[q]])
            else:
                m=[q for q in u if q not in listed]
                if not m: continue
                ph=r.choice(np.flatnonzero(np.isin(c,m)))
            sc={q:(a*(e[ix]@e[ph])+b).max() for q,ix in listed.items()}
            out.append((kind,sc[tgt],max(v for q,v in sc.items() if q!=tgt)))
    return out
data={'outdoor':trials(oe,oc,16.73,-12.04,1500,3)}
data['taiwan']=sum([trials(*x,250,k) for k,x in enumerate(sets)],[])
def show(nm,f):
    print(f'{nm:34s}',*[f"{d}: "+' '.join(f"{k} {np.mean([f(a,b) for q,a,b in v if q==k]):.2f}" for k in ('right','mixup','outsider')) for d,v in data.items()],sep=' | ')
for T in (-8,-7,-6,-5,-4,-3): show(f'below {T}',lambda a,b:a<T)
for T in (-6,-5):
    for G in (0,1,2,3): show(f'below {T} or other better by {G}',lambda a,b:a<T or b>a+G)
for G in (0,1,2): show(f'only other better by {G}',lambda a,b:b>a+G)
