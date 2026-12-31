/* Runs both models in the browser: YOLOX-nano finds the cat, DINOv2-S plus our trained layer describes it. */
const Vision = (() => {
  let det, emb, proj, loading;
  const base = new URL(".", document.baseURI).href;
  async function bytes(url, tick) {
    const r = await fetch(url); if (!r.ok) throw Error(url + " " + r.status);
    const rd = r.body.getReader(), out = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); n += value.length; tick(n); }
    // Files ending in .gz.bin are packed, so every host sends them small.
    const z = new Blob(out); return new Uint8Array(await (url.endsWith(".gz.bin") ? new Response(z.stream().pipeThrough(new DecompressionStream("gzip"))) : z).arrayBuffer());
  }
  let tell = () => {};
  function load(progress) {
    if (progress) tell = progress; // loading may have started quietly before anyone watched
    return loading ||= (async () => {
      ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = base + "ort/";
      const TOTAL = 27190199, got = [0, 0, 0], t = i => n => { got[i] = n; tell(Math.min(99, Math.round((got[0] + got[1] + got[2]) / TOTAL * 100))); };
      const [a, b, w] = await Promise.all([bytes("models/cat-detect.gz.bin", t(0)), bytes("models/cat-embed.gz.bin", t(1)), bytes("models/runtime.gz.bin", t(2))]); ort.env.wasm.wasmBinary = w.buffer;
      det = await ort.InferenceSession.create(a); emb = await ort.InferenceSession.create(b);
      proj = new Float32Array((await bytes("models/projection.bin", () => {})).buffer);
    })().catch(e => { loading = null; throw e; });
  }
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  // Halve repeatedly before the last step: canvas has no antialiased downscale of its own.
  function resize(src, sx, sy, sw, sh, w, h) {
    let c = canvas(Math.max(1, Math.round(sw)), Math.max(1, Math.round(sh)));
    c.getContext("2d").drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
    while (c.width > 2 * w && c.height > 2 * h) { const d = canvas(c.width >> 1, c.height >> 1), g = d.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, d.width, d.height); c = d; }
    const d = canvas(w, h), g = d.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, w, h); return d;
  }
  // Boxes are [animal score, x0, y0, x1, y1, cat score] for one part of the picture.
  async function look(im, X, Y, W, H) {
    const N = 416, r = Math.min(N / W, N / H), w = Math.max(1, Math.round(W * r)), h = Math.max(1, Math.round(H * r));
    const c = canvas(N, N), g = c.getContext("2d"); g.fillStyle = "rgb(114,114,114)"; g.fillRect(0, 0, N, N); g.drawImage(resize(im, X, Y, W, H, w, h), 0, 0);
    const p = g.getImageData(0, 0, N, N).data, x = new Float32Array(3 * N * N);
    for (let i = 0; i < N * N; i++) { x[i] = p[4 * i + 2]; x[i + N * N] = p[4 * i + 1]; x[i + 2 * N * N] = p[4 * i]; }
    const o = (await det.run({ [det.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, N, N]) }))[det.outputNames[0]].data;
    const boxes = []; let k = 0;
    for (const s of [8, 16, 32]) for (let gy = 0; gy < N / s; gy++) for (let gx = 0; gx < N / s; gx++, k++) {
      const q = k * 85; let any = 0; for (let j = 20; j < 29; j++) any = Math.max(any, o[q + j]); // cat, dog and the other four-legged classes
      if (o[q + 4] * any < .1) continue;
      const cx = (o[q] + gx) * s, cy = (o[q + 1] + gy) * s, bw = Math.exp(o[q + 2]) * s, bh = Math.exp(o[q + 3]) * s, cl = (v, m) => Math.max(0, Math.min(m, v / r));
      boxes.push([o[q + 4] * any, X + cl(cx - bw / 2, W), Y + cl(cy - bh / 2, H), X + cl(cx + bw / 2, W), Y + cl(cy + bh / 2, H), o[q + 4] * o[q + 20]]);
    }
    return boxes;
  }
  const area = b => (b[3] - b[1]) * (b[4] - b[2]), over = (b, c) => Math.max(0, Math.min(b[3], c[3]) - Math.max(b[1], c[1])) * Math.max(0, Math.min(b[4], c[4]) - Math.max(b[2], c[2]));
  const best = (l, t) => l.reduce((m, b) => b[0] >= t && (!m || b[0] > m[0]) ? b : m, null);
  async function detect(im) {
    const all = await look(im, 0, 0, im.width, im.height), keep = [];
    for (const b of all.filter(b => b[5] >= .3).sort((a, b) => b[5] - a[5])) if (keep.every(c => over(b, c) / (area(b) + area(c) - over(b, c)) < .5)) keep.push(b);
    if (keep.length) return keep.sort((a, b) => area(b) - area(a));
    // No clear cat. People upload cats, so an animal the detector calls a dog will do; if there is none, zoom in.
    const whole = best(all, .3); if (whole) return [whole];
    const faint = best(all, .1), w = Math.floor(im.width * .45), h = Math.floor(im.height * .45); let hit = null;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const b = best(await look(im, Math.round((im.width - w) * i / 2), Math.round((im.height - h) * j / 2), w, h), .35); if (b && (!hit || b[0] > hit[0])) hit = b; }
    if (!hit) return faint ? [faint] : [];
    // Look again around it, so a cat cut by the edge of a zoomed part comes back whole.
    const S = Math.max(hit[3] - hit[1], hit[4] - hit[2]) * 1.1, cx = (hit[1] + hit[3]) / 2, cy = (hit[2] + hit[4]) / 2, x0 = Math.floor(Math.max(0, cx - S)), y0 = Math.floor(Math.max(0, cy - S));
    const again = await look(im, x0, y0, Math.floor(Math.min(im.width, cx + S)) - x0, Math.floor(Math.min(im.height, cy + S)) - y0);
    hit = best(again.filter(b => over(b, hit) > 0), .3) || hit;
    return [faint && over(faint, hit) >= .8 * area(hit) ? faint : hit];
  }
  // The cat somebody pointed at: look around the finger at two sizes; with nothing found, take the part around it.
  async function at(im, px, py) {
    const X = px * im.width, Y = py * im.height, L = Math.max(im.width, im.height), hits = [];
    for (const k of [.3, .55, 1]) { const x0 = Math.round(Math.max(0, X - L * k / 2)), y0 = Math.round(Math.max(0, Y - L * k / 2)), x1 = Math.round(Math.min(im.width, X + L * k / 2)), y1 = Math.round(Math.min(im.height, Y + L * k / 2));
      for (const b of await look(im, x0, y0, x1 - x0, y1 - y0)) if (b[0] >= .15 && b[1] <= X && X <= b[3] && b[2] <= Y && Y <= b[4]) hits.push(b); }
    const m = L * .17, b = best(hits, .15) || [0, Math.max(0, X - m), Math.max(0, Y - m), Math.min(im.width, X + m), Math.min(im.height, Y + m)];
    const g = Math.max(b[3] - b[1], b[4] - b[2]) * .08, x = Math.max(0, b[1] - g), y = Math.max(0, b[2] - g), w = Math.min(im.width, b[3] + g) - x, h = Math.min(im.height, b[4] + g) - y, r = Math.min(1, 480 / Math.max(w, h));
    return { emb: await describe(im, b), jpg: resize(im, x, y, w, h, Math.round(w * r), Math.round(h * r)).toDataURL("image/jpeg", .8).split(",")[1] };
  }
  // Is there more than one cat? Look again at four overlapping parts, where cats are bigger, and count animals that do not overlap.
  // Only raises a question for the person; the cat that gets described is still the one detect() chose.
  async function crowd(im) {
    const boxes = (await look(im, 0, 0, im.width, im.height)).filter(b => b[0] >= .15), w = Math.floor(im.width * .6), h = Math.floor(im.height * .6), keep = [];
    for (const x of [0, im.width - w]) for (const y of [0, im.height - h]) for (const b of await look(im, x, y, w, h)) {
      const cut = x > 0 && b[1] < x + w * .02 || y > 0 && b[2] < y + h * .02 || x === 0 && b[3] > w * .98 || y === 0 && b[4] > h * .98; // half a cat at the inner edge
      if (b[0] >= .25 && !cut) boxes.push(b);
    }
    for (const b of boxes.sort((a, b) => b[0] - a[0])) if (keep.every(c => over(b, c) < .3 * Math.min(area(b), area(c)))) keep.push(b);
    return keep.length;
  }
  async function read(im) { const bs = await detect(im); return { emb: await describe(im, bs[0] || [0, 0, 0, im.width, im.height]), found: bs.length && Math.min(2, Math.max(bs.length, bs.length > 1 ? 2 : await crowd(im))), box: bs[0] ? square(im, bs[0]) : null }; }
  // The part of the photo to show when people compare two cats: a square around the cat, as shares of the photo's width and height.
  function square(im, b) {
    const L = Math.max(im.width, im.height), s = Math.min(L, Math.max(b[3] - b[1], b[4] - b[2], L * .3) * 1.15);
    const put = (lo, hi, all) => s >= all ? (all - s) / 2 : Math.max(0, Math.min(all - s, (lo + hi - s) / 2));
    return [put(b[1], b[3], im.width) / im.width, put(b[2], b[4], im.height) / im.height, s / im.width, s / im.height].map(v => +v.toFixed(4));
  }
  // Look at the cat three times: as it is, mirrored (its other side), and closer up. The mean of the three is steadier than one look.
  async function describe(im, b) {
    const w = b[3] - b[1], h = b[4] - b[2], close = [0, b[1] + w * .12, b[2] + h * .12, b[3] - w * .12, b[4] - h * .12], e = new Float32Array(768);
    for (const [box, flip] of [[b, 0], [b, 1], [close, 0]]) (await glance(im, box, flip)).forEach((v, i) => e[i] += v);
    let n = 0; for (const t of e) n += t * t; n = Math.sqrt(n);
    // projection.bin = 768 means, then a 768 x 100 matrix that pulls photos of one cat together.
    const v = new Float32Array(100); let len = 0;
    for (let i = 0; i < 768; i++) { const d = e[i] / n - proj[i]; for (let k = 0; k < 100; k++) v[k] += d * proj[768 + i * 100 + k]; }
    for (const t of v) len += t * t; len = Math.sqrt(len);
    return Array.from(v, t => +(t / len).toFixed(5));
  }
  async function glance(im, b, flip) {
    const w = b[3] - b[1], h = b[4] - b[2], S = Math.max(w, h), N = 224;
    const c = canvas(N, N), g = c.getContext("2d"), tw = Math.max(1, Math.round(w / S * N)), th = Math.max(1, Math.round(h / S * N));
    g.fillStyle = "rgb(124,116,104)"; g.fillRect(0, 0, N, N); if (flip) { g.translate(N, 0); g.scale(-1, 1); } g.drawImage(resize(im, b[1], b[2], w, h, tw, th), (N - tw) >> 1, (N - th) >> 1);
    const p = g.getImageData(0, 0, N, N).data, x = new Float32Array(3 * N * N), m = [.485, .456, .406], s = [.229, .224, .225];
    for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) x[i + k * N * N] = (p[4 * i + k] / 255 - m[k]) / s[k];
    return (await emb.run({ x: new ort.Tensor("float32", x, [1, 3, N, N]) })).e.data;
  }
  return { load, read, at };
})();
