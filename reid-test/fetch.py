"""Fetch a per-cat sample from the remote zip with range reads; store 640px JPEGs only."""
import io, os, re, sys, random, threading, collections
from concurrent.futures import ThreadPoolExecutor
import requests
from PIL import Image, ImageOps
from remotezip import RemoteZip

URL = "https://www.kaggle.com/api/v1/datasets/download/timost1234/cat-individuals"
OUT, PER = sys.argv[1], int(sys.argv[2])


def signed():
    return requests.get(URL, allow_redirects=False, timeout=30).headers["location"]


with RemoteZip(signed()) as z:
    names = [i for i in z.infolist() if i.filename.lower().endswith((".jpg", ".jpeg", ".png"))]
by = collections.defaultdict(list)
for i in names:
    m = re.search(r"/(\d{4})/", "/" + i.filename)
    if m:
        by[m.group(1)].append(i)
print("images", len(names), "cats", len(by), "examples", [i.filename for i in names[:3]], flush=True)
random.seed(0)
todo = []
for k, v in sorted(by.items()):
    todo += [(k, i) for i in random.sample(sorted(v, key=lambda x: x.filename), min(PER, len(v)))]
print("fetching", len(todo), "MB", sum(i.compress_size for _, i in todo) / 1e6, flush=True)
loc = threading.local()


def one(t):
    k, i = t
    dst = f"{OUT}/{k}/{os.path.basename(i.filename)}.jpg"
    if os.path.exists(dst):
        return 1
    for a in range(3):
        try:
            if not hasattr(loc, "z") or a:
                loc.z = RemoteZip(signed())
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(loc.z.read(i)))).convert("RGB")
            im.thumbnail((640, 640))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            im.save(dst, quality=92)
            return 1
        except Exception as e:
            err = e
    print("fail", i.filename, repr(err)[:120], flush=True)
    return 0


with ThreadPoolExecutor(12) as ex:
    print("ok", sum(ex.map(one, todo)), "of", len(todo))
