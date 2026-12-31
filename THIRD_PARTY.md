# Third-party parts

| Part | Where | Licence |
| --- | --- | --- |
| DINOv2 ViT-S/14 (Meta) | `app/models/cat-embed.gz.bin`, converted to ONNX and 8-bit weights | Apache 2.0 |
| YOLOX-nano (Megvii) | `app/models/cat-detect.gz.bin`, unchanged except compression | Apache 2.0 |
| ONNX Runtime Web (Microsoft) | `app/ort/`, `app/models/runtime.gz.bin` | MIT |
| Cat Individual Images, Tzu-Yuan Lin | used to train `projection.bin`; photos are not included | CC BY 4.0 |
| Sample photos, by a friend of the maker | `app/sample/*.jpg`, cropped and resized | CC BY 4.0, not covered by the MIT licence |
| Screenshots that show those photos | `docs/images/` | Photos in them CC BY 4.0, as above |
| Baloo 2, Nunito Sans, ZCOOL KuaiLe | loaded from Google Fonts | SIL OFL 1.1 |
| iNaturalist open data photos | used for testing only, listed one by one in `street-photo-test/malaysia/photos.csv`; photos are not included | CC0, CC BY or CC BY-SA, see each row |
| Wikimedia Commons photos | listed one by one in `street-photo-test/photos.csv`; photos are not included | see each row |

`projection.bin`, the drawings in `app/art.js` and all other code are our own work, under the MIT licence.
