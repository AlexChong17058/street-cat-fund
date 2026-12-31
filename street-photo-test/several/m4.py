import sys;sys.path.insert(0,'/tmp')
import meval; from meval import *; from m2 import cnt
import itertools
ALL=meval.D
G=list(itertools.product((.15,.2,.3),(.25,.3,.35,.4,.5),(.3,.5),(0,1),(0,.05)))
def rates(D,f):
    h=[f(o)>1 for p,_,o in D if name(p) in M|MY]; q=[f(o)>1 for p,_,o in D if name(p) not in M|MY|X]; return np.array([sum(h),len(h),sum(q),len(q)])
for zs in ((.6,),(.45,),(.6,.45)):
    tab={g:[rates([d for i,d in enumerate(ALL) if i%2==k],lambda o:cnt(o,g[0],g[1],g[2],zs,g[3],g[4])) for k in (0,1)] for g in G}
    tot=np.zeros(4,int)
    for k in (0,1):  # choose on one half, score on the other: most found with at most 5% false
        ok=[g for g in G if tab[g][k][2]/tab[g][k][3]<=.05]; g=max(ok,key=lambda g:(tab[g][k][0],-tab[g][k][2])); tot+=tab[g][1-k]; print(zs,'half',k,'chose',g)
    print(zs,'other half, together: several',tot[0],'/',tot[1],' one-cat flagged',tot[2],'/',tot[3])
    ok=[g for g in G if sum(tab[g][k][2] for k in (0,1))<=8]; g=max(ok,key=lambda g:sum(tab[g][k][0] for k in (0,1))); print('   all photos',g,sum(tab[g]))
