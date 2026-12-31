import sys,os,pickle,numpy as np,warnings; warnings.filterwarnings("ignore"); sys.path.insert(0,'/root/nb'); os.environ["OMP_NUM_THREADS"]="1"
from sklearn.cluster import AgglomerativeClustering
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
import engine
unit=lambda x:x/(np.linalg.norm(x,axis=-1,keepdims=True)+1e-9)
def load(*ps):
    F,X=[],[]
    for p in ps:
        fs,R=pickle.load(open(p,'rb'))
        for f,r in zip(fs,R):
            if r[0]==1: F.append(f); X.append(r[1])
    return F,np.stack(X)
def scenes(C,B,t=.5):
    s=np.zeros(len(C),int)
    for q in np.unique(C):
        i=np.flatnonzero(C==q)
        if len(i)>1: s[i]=AgglomerativeClustering(n_clusters=None,metric="precomputed",linkage="single",distance_threshold=t).fit_predict(np.clip(1-B[i]@B[i].T,0,2))
    return s
def lda(X,C,sh=.3,n=100): return Fast(X,C,sh,n)
def score(e,c):
    s=e@e.T;i,j=np.triu_indices(len(c),1);np.fill_diagonal(s,-9);return roc_auc_score(c[i]==c[j],s[i,j]),(c[s.argmax(1)]==c).mean()
def calib(e,c):
    r=np.random.default_rng(5);X,Y=[],[]
    for _ in range(300):
        k,ix,fd=engine.alley(r,c);i,j=np.triu_indices(len(ix),1);d=fd[i]!=fd[j];X.append((e[ix]@e[ix].T)[i,j][d]);Y.append((c[ix][i]==c[ix][j])[d])
    m=LogisticRegression(C=1e3).fit(np.concatenate(X)[:,None],np.concatenate(Y));return m.coef_[0,0],m.intercept_[0]
from scipy.linalg import eigh
class Fast:  # same maths as sklearn's eigen solver, without its slow loop over cats
    def __init__(s,X,C,sh=.3,n=100,center=True):
        X=X.astype('f8'); _,c=np.unique(C,return_inverse=True); k=np.bincount(c); m=np.zeros((len(k),X.shape[1])); np.add.at(m,c,X); m/=k[:,None]
        s.mu=X.mean(0); W=X-m[c]; Sw=W.T@W/len(X); T=X-s.mu; St=T.T@T/len(X); p=len(Sw)
        sk=lambda A:(1-sh)*A+sh*np.trace(A)/p*np.eye(p); Sw,St=sk(Sw),sk(St)
        v,V=eigh(St-Sw,Sw); s.scalings_=V[:,::-1][:,:n]; s.center=center
    def transform(s,X): return (X-(s.mu if s.center else 0))@s.scalings_
