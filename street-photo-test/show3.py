import json
from collections import Counter,defaultdict
s=open('/root/street/meta2.py').read();s=s[s.index('C="""'):s.index("os.makedirs")];exec(s)
d=json.load(open('/root/street/meta3.json'));g=defaultdict(list)
for x in d:
    c=[k for k in x['cats'] if k in C]
    if len(c)==1: g[c[0]].append(x)
if __name__=='__main__':
  for c,v in sorted(g.items(),key=lambda z:-len(z[1])):
    print(f"\n## {c} n={len(v)} dates={len({x['date'][:10] for x in v})} {Counter(x['lic'] for x in v).most_common(3)}")
    for x in v[::max(1,len(v)//2)][:2]: print('  ',x['date'][:10],'|',x['title'][:60],'|',x['desc'][:130],'|',[k for k in x['cats'] if k!=c][:4])
