# Only for photos where the shipped detector found nothing: use its best cat box down to score .1 instead of the whole photo.
import sys,os,json,numpy as np
os.chdir('/root/reid');sys.path.insert(0,'/root/reid/scripts');sys.argv=['x','0']
src=open('scripts/ship_embed.py').read();exec(src[:src.index("if __name__")].replace(".replace('640','416')",".replace('640','416').replace('sc>.35','sc>.1')"))
Z=[np.load(f'/root/street/f{i}.npz') for i in range(4)];miss=[int(i) for z in Z for i,n in zip(z['id'],z['n']) if n==0];R={}
for i in miss:
    im=Image.open(f'/root/street/p/{i:03}.jpg').convert('RGB');b=cats(im)
    if len(b): R[i]=feat(im)
print('missed',len(miss),'recovered at .1',len(R));np.savez('/root/street/low.npz',id=list(R),x=np.stack(list(R.values())))
