import json,sys,re,time
sys.path.insert(0,'/root/street')
import tree
src=open('/root/street/meta2.py').read();exec(src[src.index("import tree"):src.index("os.makedirs")])
NAMED=[c for c in C if not c.startswith("Feral") and c!="Gillie (cat)"];NAMED=list(dict.fromkeys(NAMED))
BIG=NAMED[:9];SMALL=NAMED[9:]
D={}
def grab(group,n,seed=0):
    cont={}
    for k in range(n):
        r=tree.api(action="query",generator="search",gsrnamespace=6,gsrsearch='incategory:"%s" filemime:image/jpeg'%"|".join(group),gsrlimit=50,gsrsort="create_timestamp_asc",prop="imageinfo|categories",cllimit=500,clshow="!hidden",iiprop="url|extmetadata",iiurlwidth=960,iiextmetadatafilter="DateTimeOriginal|LicenseShortName|Artist|ImageDescription",**cont)
        for p in r.get("query",{}).get("pages",[]):
            i=p["imageinfo"][0];m=i.get("extmetadata",{});g=lambda k:cl(m.get(k,{}).get("value"));cs=[c["title"][9:] for c in p.get("categories",[])]
            D[p["title"]]=dict(title=p["title"][5:],cats=cs,date=g("DateTimeOriginal"),lic=g("LicenseShortName"),by=g("Artist")[:80],desc=g("ImageDescription")[:400],thumb=i.get("thumburl"),page=i["descriptionurl"])
        json.dump(list(D.values()),open("/root/street/meta3.json","w"));print(k,len(D),flush=True)
        c=r.get("continue",{});
        if "gsroffset" not in c: break
        cont={"gsroffset":c["gsroffset"],"continue":c.get("continue","")}
for i in range(0,len(SMALL),12): grab(SMALL[i:i+12],5)
for b in BIG: grab([b],1)
print("DONE")
