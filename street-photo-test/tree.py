import json,sys,time,urllib.request,urllib.parse
UA={"User-Agent":"street-cat-photo-test/0.1 (one-off research script)"}
def api(**k):
    k.update(format="json",formatversion=2,maxlag=5)
    for t in range(6):
        try:
            time.sleep(1); r=json.load(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(k),headers=UA),timeout=30))
            if "error" in r: raise RuntimeError(r["error"].get("code"))
            return r
        except urllib.error.HTTPError as e: err=e; w=int(e.headers.get("retry-after") or 10); print("wait",e.code,w,file=sys.stderr); time.sleep(min(w,60)+1)
        except Exception as e: err=e; time.sleep(5)
    raise err
def subs(c):
    out=[];cont={}
    while True:
        r=api(action="query",generator="categorymembers",gcmtitle=c,gcmtype="subcat",gcmlimit=500,prop="categoryinfo",**cont)
        out+=[(p["title"],p.get("categoryinfo",{}).get("files",0),p.get("categoryinfo",{}).get("subcats",0)) for p in r.get("query",{}).get("pages",[])]
        if "continue" not in r: return out
        cont=r["continue"]
if __name__=="__main__":
    for root in sys.argv[1:]:
        print("##",root)
        for t,f,s in sorted(subs(root),key=lambda x:-x[1]): print(f"{f:4} {s:3} {t}")
