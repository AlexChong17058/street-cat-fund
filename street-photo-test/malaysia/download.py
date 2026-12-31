# Photos of one sighting = one cat (mostly). CC0, CC BY and CC BY-SA only. Everything from Malaysia, elsewhere only sightings with 2+ photos.
import csv,collections,os,sys,subprocess,random
from concurrent.futures import ThreadPoolExecutor
import requests
os.chdir('/root/inat'); my={l.split('\t')[0] for l in open('my.tsv')}
by=collections.defaultdict(list)
for l in open('ph_cat.tsv'):
    p=l.rstrip('\n').split('\t')
    if len(p)==9 and p[5] in('CC0','CC-BY','CC-BY-SA') and p[4].lower() in('jpg','jpeg','png'): by[p[2]].append(p)
keep=[o for o in by if o in my or len(by[o])>1]; T=[]
for o in keep: T+=[(('my' if o in my else 'w')+'/'+o,p[1],p[4]) for p in sorted(by[o],key=lambda p:int(p[8] or 0))[:6]]
print(len(by),'usable sightings;',len(keep),'kept;',len(T),'photos; Malaysia',sum(o in my for o in keep),'sightings,',sum(len(by[o])>1 for o in keep if o in my),'with 2+',flush=True)
json=__import__('json'); json.dump({o:[p for p in by[o]] for o in keep},open('meta.json','w'))
if len(sys.argv)<2: sys.exit()
S=requests.Session(); ad=requests.adapters.HTTPAdapter(pool_maxsize=24); S.mount('https://',ad)
def one(t):
    d,i,e=t; f=f'img/{d}/{i}.jpg'
    if os.path.exists(f): return 1
    for _ in range(3):
        try:
            r=S.get(f'https://inaturalist-open-data.s3.amazonaws.com/photos/{i}/large.{e}',timeout=30)
            if r.status_code==200: os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'wb').write(r.content); return 1
            if r.status_code in(403,404): return 0
        except Exception: pass
    return 0
with ThreadPoolExecutor(24) as ex: print('ok',sum(ex.map(one,T)),'of',len(T))
