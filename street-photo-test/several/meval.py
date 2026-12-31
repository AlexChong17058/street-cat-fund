import pickle,os,numpy as np
D=pickle.load(open('/tmp/multi.pkl','rb'))
M=set('006 016 018 019 021 047 048 057 059 060 070 078 080 082 084 085 087 097 100 111 112 113 149 158 160 177 178'.split());X=set('056 007 011 102 116 131 132 152 135 103 117 179 001 003 004 028 098 008 107 p04'.split());MY={'p01','u04','u09','u10','u11'}
ar=lambda b:(b[4]-b[2])*(b[5]-b[3]);ov=lambda b,c:max(0,min(b[4],c[4])-max(b[2],c[2]))*max(0,min(b[5],c[5])-max(b[3],c[3]))
def uniq(l,m,nest):  # keep strongest boxes that are not mostly inside, or around, one already kept
    k=[]
    for b in sorted(l,key=lambda b:-b[0]):
        if all((ov(b,c)/min(ar(b),ar(c)) if nest else ov(b,c)/(ar(b)+ar(c)-ov(b,c)))<m for c in k): k.append(b)
    return k
def count(out,TW,TZ,m,zooms,edge=.02):
    W=[b for b in out[0][2] if b[0]>=TW]; l=list(W)
    for z,(x,y,w,h),bs in out[1:]:
        if z not in zooms: continue
        w0,h0=out[0][1][2:]
        for b in bs:
            if b[0]<TZ: continue
            cut=(b[2]<x+w*edge and x>0) or (b[3]<y+h*edge and y>0) or (b[4]>x+w*(1-edge) and x+w<w0-2) or (b[5]>y+h*(1-edge) and y+h<h0-2)
            if not cut: l.append(b)
    return len(uniq(l,m,True)),len(uniq(W,.5,False))
name=lambda f:os.path.basename(f)[:3]
def ev(f,show=False):
    hit=[];fa=[];my=[];mfa=[];ns=0
    for p,_,out in D:
        n=name(p); y=f(out)>1
        if '/my/' in p:
            (my if n in MY else mfa).append((n,y)) if n not in X else None
        elif n in M: hit.append((n,y))
        elif n not in X: ns+=1; fa.append((n,y))
    s=lambda l:f"{sum(y for _,y in l)}/{len(l)}"
    return f"web: several {s(hit)}, one-cat flagged {s(fa)} | hers: several {s(my)}, one-cat flagged {s(mfa)}",[n for n,y in fa+mfa if y],[n for n,y in hit+my if not y]
if __name__=='__main__':
    print('now',*ev(lambda o:count(o,.3,9,.5,())[1]))
    for TW in (.3,.2,.12): print('whole',TW,*ev(lambda o:count(o,TW,9,.5,())[0]))
    for zs in ((.6,),(.45,),(.6,.45)):
        for TZ in (.7,.6,.5,.4): print(zs,TZ,*ev(lambda o:count(o,.3,TZ,.4,zs)[0]))
