import json,sys,time,urllib.request,urllib.error
sys.path.insert(0,'/root/street');import tree,re
CC=["Japan","Russia","India","Spain","Ukraine","Turkey","Greece","the United States","Israel","Italy","Poland","Portugal","Kuwait","Singapore","South Korea","Taiwan","Indonesia","Malaysia","Egypt","Thailand","Montenegro"]
used={x['page'] for x in json.load(open('pick.json'))};D={}
for k in range(5):
    r=tree.api(action="query",generator="search",gsrnamespace=6,gsrsearch='incategory:"%s" filemime:image/jpeg'%"|".join("Feral cats in "+c for c in CC),gsrlimit=50,gsroffset=k*50,gsrsort="create_timestamp_asc",prop="imageinfo",iiprop="url|size",iiurlwidth=960)
    for p in r.get("query",{}).get("pages",[]):
        i=p["imageinfo"][0]
        if i["descriptionurl"] not in used: D[p["title"]]=dict(title=p["title"],thumb=i["thumburl"],page=i["descriptionurl"])
    json.dump(list(D.values()),open('dev.json','w')); print(k,len(D),flush=True)
json.dump(list(D.values()),open('dev.json','w'))
s=open('dl.py').read().replace('/root/street/pick.json','/root/street/dev.json').replace('/root/street/p','/root/street/dev').replace('devick.json','pick.json')
s=s.replace("json.load(open('/root/street/dev.json'))","json.load(open('/root/street/dev.json'))[::1][:180]");open('dl3.py','w').write(s)
