<p align="center"><img src="docs/images/banner-zh.png" alt="街猫绝育众筹：七只卡通猫坐在一排店屋前" width="100%"></p>

# 街猫绝育众筹（AI Fur Good 参赛项目）

[English](README.md)

**🐈 [马上试：street-cat-fund.pages.dev](https://street-cat-fund.pages.dev/)**　点“先看例子”就能玩，不用注册，加的照片只留在你的设备里。

<p align="center"><img src="docs/images/zh-walkthrough.gif" alt="从首页走到凑齐费用" width="300"></p>

<table>
  <tr>
    <th width="25%">1. 加猫</th>
    <th width="25%">2. 同一只吗</th>
    <th width="25%">3. 核对名单</th>
    <th width="25%">4. 一起分担</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/zh-1-home.png" alt="首页" width="100%"></td>
    <td align="center" valign="top"><img src="docs/images/zh-2-question.png" alt="两张猫照片，下面是同一只、不同的猫、不确定" width="100%"></td>
    <td align="center" valign="top"><img src="docs/images/zh-3-check.png" alt="猫的名单，不确定的排在前面" width="100%"></td>
    <td align="center" valign="top"><img src="docs/images/zh-4-fund.png" alt="众筹页，凑齐费用的猫变成彩色" width="100%"></td>
  </tr>
</table>

邻居给常喂的街猫拍照，AI 提示哪些照片可能是同一只猫，由人确认，得出猫的数量和绝育预算，再一起众筹。

`app/` 是可以点击的网页原型，认猫模型在浏览器里运行。付款和诊所都是模拟的。只用 `app/` 时，数据只存在使用者自己的浏览器里；多人用各自手机的版本在 `shared/`，只在开发环境跑过，还没有放上网。

## 打开原型

在 `app` 文件夹里运行 `python3 -m http.server 8000`，再打开 http://localhost:8000 。直接双击 `index.html` 不能载入模型。

首页和每一步都由橘猫 Oyen 带路。画面里的猫和店屋都在 `app/art.js` 里用代码画，没有用外来图片。

## 现在的做法

每位喂猫人先为自己认识的每只猫放一张照片。同一份名单里的猫都不同，所以 AI 只需要找出不同名单之间重复的猫，最多问 7 题“是不是同一只”。在名单里，人的回答一定算数；答错了，下一页可以改。

AI 只负责先分组。众筹之前有一步“核对名单”：把同一只猫合并，把放错的照片拿出来，也可以撤回上一次修改。人的修改永远盖过 AI，众筹按核对后的名单算钱。只有一位喂猫人时，跳过比对，直接核对。

众筹开始后，诊所那边可以把重复、已经绝育或抓不到的猫拿掉，目标跟着变小，多出的钱留给这条巷子的下一只猫。

## 钱怎么走（模拟）

- 捐款全数算进猫的费用，诊所确认一只才付一只。
- 银行手续费和给网站的小费另外列出，付款前就看得到总数。小费预设是“不给”。手续费按 Billplz 基本方案（2026-12-30 查）：网上银行每笔 RM1.25，每月自动扣款 2.3% + RM1.25。
- 每月支持用在这条巷子的下一只猫，随时可以停。
- 诊所用自己的链接加入，一定要附术后照片才能确认。照片和名单里的猫不像，或明显更像名单上另一只猫时，AI 会提醒再看一次。用模型没见过的猫测试：和名单上另一只猫弄错，97% 会被提醒；不在名单上的猫，85% 会被提醒；对的猫有 3% 会被误报。
- 建立巷子的手机不能同时当诊所。但诊所名称是自己填的，正式上线需要由 PetFinder.my 审核诊所。

## 下载量

首页约 0.2 MB，示范巷子再加约 1 MB（示范照片的辨认结果已先算好）。加自己的照片时才下载 27 MB 的认猫模型。

用网页实际使用的模型测试（模型没见过这些猫，参数只用另一批验证猫来选，并假设人每 10 次答错 1 次）：

| 做法 | 平均数错几只 | 误差不超过 1 只 |
| --- | --- | --- |
| 最多 7 题，人的回答一定算数 | 0.56 | 90% |
| 同上，再加核对名单时的“再看一眼” | 0.43 | 94% |
| 只靠模型，不问人 | 0.66 | 87% |
| 2026-12-31 以前网页用的标准（没调好） | 1.29 | 64% |
| 按平均重复比例推算（基线） | 2.02 | 43% |
| 不去重，直接相加 | 7.43 | 6% |

“再看一眼”：回答和模型的判断差很多时，核对名单那页会再问一次，平均每份名单多 0.8 次。这里假设第二次看也是 10 次答对 9 次；同一个人可能会犯同样的错，所以这是最好的情况。

在模型没训练过的其他照片上：户外 20 只猫误差 0.87 只（80% 在 1 只以内），马来西亚和邻国 33 只猫 0.64 只（90%）。后者同一只猫的照片多半是同一次拍的，比真实情况容易。见 `street-photo-test/malaysia/README.md`。

页面显示的数量范围，在测试里有 95% 包含真实数量。人每 10 次答错 2 次时，误差升到 0.88（79%）；全部答对时是 0.28（96%）。完整过程见 `notebook/street-cat-fund.ipynb`。

一张照片里不止一只猫时，网页会问。用 186 张自己标注的街猫照片测试，32 张有几只猫的照片认出 26 张，154 张只有一只猫的照片误问 6 张。门槛是用同一批照片调的；一半用来调、另一半用来测时，32 张认出 25 张。

后来用网上的户外照片再测，找猫和数量范围都改进过，见 `street-photo-test/README.md`。

## 最早的可行性测试（2026-12-30，单一名单）

- 完全自动数猫不可靠；AI 挑出最像的照片让人确认，才够准。
- 数据：Cat Individual Images（CC BY 4.0，作者 Tzu-Yuan Lin）。压缩包里实际有 509 只猫、13,106 张照片，每只最多抽 8 张，共 4,058 张。
- 连拍照片会让成绩虚高，所以主要测试只用 109 只有不同场景照片的猫，每个场景取一张，测试用的猫不参与训练。

| 不同场景下认猫 | AUC | 最像的一张就是同一只 |
| --- | --- | --- |
| 只看背景（对照） | 0.52 | 1% |
| DINOv2 原模型 | 0.94 | 58% |
| 加上本项目训练的一层 | 0.97 | 70% |

模拟有 4 至 15 只猫的巷子，每只 1 至 4 张照片：

| 做法 | 平均数错几只 | 误差不超过 1 只 |
| --- | --- | --- |
| 完全自动 | 1.33 | 64% |
| 只按照片张数推算（基线） | 0.94 | 未统计 |
| AI 挑 10 组让人确认，全部答对 | 1.11 | 73% |
| AI 挑 15 组让人确认，全部答对 | 0.69 | 83% |
| AI 挑 15 组，人每 10 次答错 1 次 | 1.34 | 63% |
| 随机挑 15 组让人确认，全部答对 | 3.30 | 30% |

基线在模拟里占了便宜，因为它事先知道每只猫平均有几张照片。如果每只猫只拍 1 至 2 张，基线的误差升到 2.36，AI 加 15 次确认是 0.45。

## 限制

- 不是真正的街拍照片，也没有单独测纯黑猫等难认的猫。
- 「背景对照」接近随机，部分原因是测试本来就挑了背景不同的照片。
- 用户确认是模拟的，没有真人测试。

## 重跑

在 `reid-test` 里安装 `requirements.txt`，然后：

1. `python fetch.py img 8`：下载约 2.6 GB，缩小后保存约 280 MB
2. 把 [DINOv2 ViT-S/14 权重](https://dl.fbaipublicfiles.com/dinov2/dinov2_vits14/dinov2_vits14_pretrain.pth) 存为 `w/dinov2_vits14.pth`，把 [YOLOX-S 模型](https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_s.onnx) 存为 `w/yolox_s.onnx`
3. 分别运行 `python embed.py 0 4`、`1 4`、`2 4`、`3 4`
4. `python hard.py .5` 和 `python human.py`

网页版模型：运行 `python backbone.py`，把 [YOLOX-nano](https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_nano.onnx) 存为 `w/yolox_nano.onnx`，分别运行 `python ship_embed.py 0` 到 `3`，再用 `SHIP=1 python offset.py` 和 `SHIP=1 python feeders.py` 重跑上面的测试。`ship_embed.py`、`parity.py` 和 `e2e.cjs` 里的路径是开发环境的，在别处运行前要改。

## 第三方组件

- DINOv2 ViT-S/14：Apache 2.0
- YOLOX-nano：Apache 2.0
- ONNX Runtime Web：MIT
- 示范照片：作者的朋友拍的街猫和社区猫，CC BY 4.0，裁切并缩小过，不包括在 MIT 授权里
- 训练数据：Cat Individual Images，Tzu-Yuan Lin，CC BY 4.0
- 字体：Baloo 2、Nunito Sans、站酷快乐体（ZCOOL KuaiLe），经 Google Fonts 载入，SIL OFL 1.1
