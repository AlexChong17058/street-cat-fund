import json,os,sys,time
sys.path.insert(0,'/root/street')
import tree,re,html
cl=lambda s:re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>"," ",s or ""))).strip()
C="""Gillie (cat)|Miss Stevie Nicks (cat)|Rum Tum Tugger (red tabby cat)|Miyako (cat)|Peach (red tabby and white cat)|Miss Truffles (cat)|Miss Kitty (black silver cat)|Onapromise Pyanfar (cat)|Ms. Squeaky (cat)|Fiumi (cat)|Prickles (Asian cat)|Leerie (Asian cat)|Larry the cat|Poseidon (cat)|Ellie (cat)|Víkingur (NFO cat)|Bella (cat)|Cola (solid black cat)|Jule (female tuxedo patterned red bloched tabby and white cat)|Alpha (cat)|Samouraï (cat)|SuzieQ (cat)|Stephanie (cat)|Kater Stanislaus|Tomcat Matata (cat)|Nanouk (cat)|Loki (cat)|Doraemon (cat)|Romeo (male tuxedo patterned red blotched tabby and white cat)|George de Jolival|Combat (cat)|Erik the cat (Skælskør)|Caramel (red tabby cat)|Francine (cat)|Cream cat (Katta Xirmontepa street)|Eros (cat)|Mikan (cat)|Nora (Oshinkoshin Falls cat)|Gli (cat)|Tombili|Knäcken|Nitama (cat)|Şero|Gacek|Xénophon|Miss Stevie Nicks (cat)|Feral cats in Japan|Feral cats in India|Feral cats in Russia|Feral cats in Spain|Feral cats in Malaysia|Feral cats in Singapore|Feral cats in Taiwan|Feral cats in South Korea|Feral cats in Kuwait""".split("|")
os.makedirs("m",exist_ok=True)
for c in C:
    fn="m/"+re.sub(r"\W+","_",c)+".json"
    if os.path.exists(fn): continue
    out=[];cont={}
    for _ in range(3):
        try: r=tree.api(action="query",generator="categorymembers",gcmtitle="Category:"+c,gcmtype="file",gcmlimit=50,prop="imageinfo",iiprop="url|extmetadata|mime|size",iiurlwidth=960,iiextmetadatafilter="DateTimeOriginal|LicenseShortName|Artist|ImageDescription",**cont)
        except Exception as e: print("ERR",c,e,flush=True); break
        for p in r.get("query",{}).get("pages",[]):
            i=(p.get("imageinfo") or [{}])[0];m=i.get("extmetadata",{});g=lambda k:cl(m.get(k,{}).get("value"))
            if i.get("mime")=="image/jpeg": out.append(dict(cat=c,title=p["title"][5:],date=g("DateTimeOriginal"),lic=g("LicenseShortName"),by=g("Artist")[:80],desc=g("ImageDescription")[:400],thumb=i["thumburl"],page=i["descriptionurl"]))
        if "continue" not in r: break
        cont=r["continue"]
    else: pass
    if out: json.dump(out,open(fn,"w"))
    print(len(out),c,flush=True); time.sleep(4)
print("DONE")
