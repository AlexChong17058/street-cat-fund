import sys;sys.path.insert(0,'/tmp')
from meval import *
import itertools
def cnt(o,TW,TZ,m,zs,col,mn):
    W0,H0=o[0][1][2:]; l=[b for b in o[0][2] if b[col]>=TW]; big=None
    for z,(x,y,w,h),bs in o[1:]:
        if z not in zs: continue
        for b in bs:
            if b[col]<TZ: continue
            cut=(b[2]<x+w*.02 and x>0) or (b[3]<y+h*.02 and y>0) or (b[4]>x+w*.98 and x+w<W0-2) or (b[5]>y+h*.98 and y+h<H0-2)
            if not cut: l.append(b)
    k=uniq(l,m,True); k=[b for b in k if ar(b)>mn*max(map(ar,k))] if k else k
    return max(len(k),len(uniq([b for b in o[0][2] if b[0]>=.3],.5,False)))
