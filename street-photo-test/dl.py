import json,os,time,urllib.request,urllib.error
def std(u):
    u=u.split('?')[0]
    if '/commons/thumb/' in u: return u
    a,b=u.split('/commons/',1); return f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{b}/500px-{b.split('/')[-1]}"  # small originals: use a listed thumbnail size
os.makedirs('/root/street/p',exist_ok=True);P=json.load(open('/root/street/pick.json'));n=0
for i,x in enumerate(P):
    f=f'/root/street/p/{i:03}.jpg'
    if os.path.exists(f): continue
    for t in range(4):
        try:
            b=urllib.request.urlopen(urllib.request.Request(std(x['thumb']),headers={"User-Agent":"street-cat-photo-test/0.1 (one-off research script)"}),timeout=30).read();open(f,'wb').write(b);fails=0;break
        except urllib.error.HTTPError as e:
            print(i,e.code,e.headers.get('retry-after'),flush=True)
            if e.code!=429: break
            w=int(e.headers.get('retry-after') or 30); fails=globals().get('fails',0)+1
            if w>120 or fails>8: print('stopping',flush=True); raise SystemExit
            time.sleep(w+2)
        except Exception as e: print(i,e,flush=True); time.sleep(3)
    time.sleep(.6)
print('DONE',flush=True)
