"""Features from the exact models the web page ships (YOLOX-nano + per-channel int8 DINOv2-S)."""
import sys,glob,numpy as np,onnxruntime as ort
from PIL import Image
part=int(sys.argv[1]);o=ort.SessionOptions();o.intra_op_num_threads=1
src=open('scripts/embed.py').read();pre=src[src.index("g=[];s=[]"):src.index("m=timm")].replace('640','416')
det=ort.InferenceSession('w/yolox_nano.onnx',o);inp=det.get_inputs()[0].name;exec(pre)
S=ort.InferenceSession('backbone_q.onnx',o);mu=np.array([.485,.456,.406]);sd=np.array([.229,.224,.225])
def feat(im):
    b=cats(im);c=im
    if len(b):
        b=np.clip(b,0,[im.width,im.height]*2).astype(int);c=im.crop(max(b.tolist(),key=lambda z:(z[2]-z[0])*(z[3]-z[1])))
    q=Image.new('RGB',(max(c.size),)*2,(124,116,104));q.paste(c,((q.width-c.width)//2,(q.height-c.height)//2))
    return S.run(None,{'x':((np.asarray(q.resize((224,224),3))/255-mu)/sd).transpose(2,0,1).astype('f4')[None]})[0][0]
if __name__=='__main__':
    fs=sorted(glob.glob('img/*/*'))[part::4];np.savez(f'n{part}.npz',crop=np.stack([feat(Image.open(f).convert('RGB')) for f in fs]),f=fs)
