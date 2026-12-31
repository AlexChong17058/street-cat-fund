"""Ship the trained projection: 768 means then 768x100 weights, float32. Demo cats are excluded."""
import os;os.environ['SHIP']='1'
from demo import *
k=ok&~np.isin(C,DEMO);P=LDA(solver='eigen',shrinkage=.3,n_components=100).fit(E['crop'][k],C[k])
np.concatenate([E['crop'][k].mean(0),P.scalings_[:,:100].ravel()]).astype('f4').tofile('app/models/projection.bin')
t=json.load(open('demo_truth.json'));idx=[int(np.flatnonzero(F==x['src'])[0]) for x in t];np.save('demo_py.npy',l2((E['crop'][idx]-E['crop'][k].mean(0))@P.scalings_[:,:100]))
