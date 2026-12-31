import sys,json,os,glob,numpy as np
os.chdir('/root/reid');sys.path.insert(0,'/root/reid/scripts');part=int(sys.argv[1]);sys.argv=['x',str(part)]
src=open('scripts/ship_embed.py').read();exec(src[:src.index("if __name__")])
fs=sorted(glob.glob('/root/street/p/*.jpg'))[part::4];X=[];N=[];B=[]
for f in fs:
    im=Image.open(f).convert('RGB');im.thumbnail((1600,1600));b=cats(im);N.append(len(b));B.append(b[int(np.argmax([(z[2]-z[0])*(z[3]-z[1]) for z in b]))].tolist() if len(b) else [0]*4);X.append(feat(im))
np.savez(f'/root/street/f{part}.npz',x=np.stack(X),n=N,b=B,id=[int(os.path.basename(f)[:3]) for f in fs])
