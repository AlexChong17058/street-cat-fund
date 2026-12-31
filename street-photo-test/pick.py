import json,re,sys
sys.path.insert(0,'/root/street')
from show3 import g
g["Gillie (cat)"]=json.load(open('m/Gillie_cat_.json'))
SKIP={"Jule (female tuxedo patterned red bloched tabby and white cat)","Xénophon","Combat (cat)","Poseidon (cat)","Alpha (cat)","Romeo (male tuxedo patterned red blotched tabby and white cat)","Şero","Tombili","George de Jolival"}
bad=re.compile(r"kitten|statue|head close|2 cats|3 cats|trams|weeks old|illustrat|plush|sculpt|Cats in art",re.I)
out=[]
for c,v in g.items():
    if c in SKIP: continue
    seen={}
    for x in v:
        if bad.search(x['title']+x['desc'][:200]+' '.join(x.get('cats',[]))) or not x.get('thumb'): continue
        k=x['date'][:10]
        if re.match(r"\d{4}-\d\d-\d\d",k): seen.setdefault(k,x)
        elif c in("Knäcken","Nora (Oshinkoshin Falls cat)","Gli (cat)"): seen.setdefault(x['date'],x)
    vs=sorted(seen.items());hint=lambda x:bool(re.search(r"outdoor|garden|walk|tree|street|grass|green|yard|step|roof|fence|snow|jardin|sun|wall|stone",(x['title']+x['desc']+' '.join(x.get('cats',[]))),re.I))
    vs.sort(key=lambda z:not hint(z[1]));vs=vs[:14]
    for k,x in vs: out.append({**x,'cat':c})
json.dump(out,open('pick.json','w'));from collections import Counter;print(len(out),Counter(x['cat'] for x in out))
