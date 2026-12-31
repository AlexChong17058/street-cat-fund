import torch,timm,onnx
from onnxruntime.quantization import quantize_dynamic,QuantType
class M(torch.nn.Module):
    def __init__(s):super().__init__();s.m=timm.create_model('vit_small_patch14_dinov2.lvd142m',pretrained=True,pretrained_cfg_overlay=dict(file='w/dinov2_vits14.pth'),img_size=224)
    def forward(s,x):f=s.m.forward_features(x);return torch.nn.functional.normalize(torch.cat([f[:,0],f[:,1:].mean(1)],1),dim=1)
torch.onnx.export(M().eval(),torch.randn(1,3,224,224),'backbone.onnx',input_names=['x'],output_names=['e'],opset_version=17,dynamo=False)
quantize_dynamic('backbone.onnx','backbone_q.onnx',weight_type=QuantType.QInt8,op_types_to_quantize=['MatMul','Gemm'],per_channel=True)
