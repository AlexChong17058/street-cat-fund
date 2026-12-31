import re
s=open('/root/street/evals.py').read()
s=s.replace("e=(X-mu)@W","import pickle\nfor f,k,n,x in pickle.load(open('/root/street/p_new.pkl','rb')):\n    j=np.flatnonzero(ID==int(f[-7:-4]))[0];NB[j]=n\n    if x is not None: X[j]=x\ne=(X-mu)@W").replace("k!='all'","False").replace('sets.json','sets_new.json')
exec(s)
