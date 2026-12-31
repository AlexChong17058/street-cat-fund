{
  const $ = i => document.getElementById(i), KEY = "street-cat-fund-1", MAXQ = 7, EYE = 2; // EYE goes up when photos are described in a new way, so saved ones are read again
  const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) n.startsWith("on") ? e.addEventListener(n.slice(2), v) : n in e && n !== "list" ? e[n] = v : e.setAttribute(n, v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
  const fresh = () => ({ lang: "en", alley: "", area: "", page: "home", last: "", feeders: [{ id: "f1", name: "" }], cats: [], answers: [], price: 50, neutered: [], edits: [], open: null, pledges: [], done: [], skips: [], monthly: [], after: {}, clinic: "", seq: 3, eye: EYE });
  let S = fresh(), busy = false, armed = false, shared = !!Net.id, amtV = "", tipV = 0, monV = 0, monT = 0, clinicV = "", whoV = "", nameV = "", gaveV = 0, lost = "";
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.cats && !shared) { S = { ...S, ...s, eye: s.eye }; if (S.answers.some(a => typeof a !== "object" || !a) || !("open" in s)) Object.assign(S, { answers: [], neutered: [], open: null, pledges: [], done: [] }); } else if (s && s.lang) S.lang = s.lang; else { const l = navigator.language || ""; S.lang = l.startsWith("zh") ? "zh" : l.startsWith("ms") ? "ms" : "en"; } } catch {}
  const opened = new Set(), fold = (id, title, ...kids) => el("details", { id, open: opened.has(id), ontoggle: e => e.target.open ? opened.add(id) : opened.delete(id) }, el("summary", {}, title), el("div", { className: "stackv" }, kids.flat(3)));
  const place = document.querySelector("#place"); place.remove(); place.hidden = false;
  // Taking a photo off the list can be taken back until the next change.
  // Undo puts back the photo and what hung on it, and leaves anything typed or added since then alone.
  function putBack(old, id) {
    const both = (a, b, k) => [...a, ...b.filter(x => !a.some(y => k(y) === k(x)))], same = old.cats.filter(c => c.id !== id).map(c => c.id).join() === S.cats.map(c => c.id).join();
    if (!S.feeders.some(f => f.id === old.cats.find(c => c.id === id).feeder)) return;
    S.cats.splice(old.cats.findIndex(c => c.id === id), 0, old.cats.find(c => c.id === id));
    S.answers = both(old.answers, S.answers, a => a.i + "-" + a.j); S.edits = both(old.edits, S.edits, e => e.id); S.neutered = both(old.neutered, S.neutered, k => k);
    const has = new Set(S.cats.map(c => c.id)), ok = e => has.has(e.i) && has.has(e.j); S.answers = S.answers.filter(ok); S.edits = S.edits.filter(ok); S.neutered = S.neutered.filter(k => has.has(k));
    if (same && !S.open) for (const k of ["open", "pledges", "done", "skips", "after"]) S[k] = old[k];
  }
  async function remove(c) {
    const jpg = shared ? await (await fetch(c.src)).blob().then(b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(",")[1]); f.readAsDataURL(b); })) : "", was = shared ? null : JSON.stringify(S);
    await drop("cat", c.id);
    $("say").replaceChildren(el("span", {}, T().gone1), el("button", { type: "button", id: "undel", onclick: act(async () => { if (was) { putBack(JSON.parse(was), c.id); save(); } else await put("cat", Net.newId(), { feeder: c.feeder, emb: c.emb, found: c.found }, jpg); }) }, T().undel));
  }
  const next = (...k) => el("div", { className: "next" }, k), picture = src => { $("zoomed").src = src; $("zoom").showModal(); };
  const spot = { alley: place.querySelector("#alley"), area: place.querySelector("#area") };
  const CAMERA = '<svg class="cam" viewBox="0 0 48 40" aria-hidden="true"><path d="M6 9h9l4-6h10l4 6h9a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4Z" fill="currentColor"/><circle cx="24" cy="22" r="9" fill="#fff"/><circle cx="24" cy="22" r="5" fill="currentColor"/></svg>';
  const PAGES = ["cats", "match", "budget", "fund"], svg = h => { const d = document.createElement("template"); d.innerHTML = h; return d.content; };
  const guide = (k, mood, more) => el("div", { className: "guide" }, svg(Art.cat({ coat: 0, scarf: "#0c5a63", mood, cls: "pop" })), el("div", { className: "bubble", id: "bubble" }, el("b", {}, T().g[k][0]), ...[more || T().g[k][1]].flat()));
  const save = () => { if (!shared) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { setTimeout(() => say(T().noRoom)); } }; // full or blocked storage must not lose work silently
  const book = f => { try { const b = JSON.parse(localStorage.getItem("street-cat-alleys") || "[]"); if (f) localStorage.setItem("street-cat-alleys", JSON.stringify(f(b).slice(0, 12))); return b; } catch { return []; } };
  const T = () => TXT[S.lang], say = m => $("say").textContent = m || "";
  const fname = id => { const i = S.feeders.findIndex(f => f.id === id); return S.feeders[i]?.name || `${T().feeder} ${i + 1}`; };

  // Every change is one row {kind, key, body}. Alone, the page applies it at once; in a shared alley the server
  // checks it first and every phone applies the same rows in the same order.
  const pair = (i, j) => i < j ? [i, j] : [j, i];
  function apply({ kind, key, body: b = {}, n, mine = true }) {
    if (kind === "info") Object.assign(S, b);
    if (kind === "feeder") { const f = S.feeders.find(x => x.id === key); if (f) f.name = b.name; else { S.feeders.push({ id: key, name: b.name, mine }); if (shared) S.feeders.sort((x, y) => x.id < y.id ? -1 : 1); } }
    if (kind === "cat") S.cats.push({ id: key, feeder: b.feeder, emb: b.emb, found: b.found, box: b.box, src: b.src || Net.photo(key), mine });
    // The first answer to a pair stands, but "not sure" gives way to a neighbour who does know.
    if (kind === "ans") S.answers = S.answers.filter(a => a.i !== b.i || a.j !== b.j || a.v !== null);
    if (kind === "ans" && !S.answers.some(a => a.i === b.i && a.j === b.j)) S.answers.push({ ...b, mine, at: S.cats.length });
    if (kind === "tick" && !S.neutered.includes(key)) S.neutered.push(key);
    if (kind === "edit") S.edits.push({ id: key, op: b.op, i: b.i, j: b.j, mine });
    if (kind === "skip" && !S.skips.includes(+key)) S.skips.push(+key);
    if (kind === "open") S.open = { groups: b.groups, price: b.price };
    if (kind === "pledge") S.pledges.push({ who: b.who, amt: n, tip: b.tip || 0, mine });
    if (kind === "monthly") S.monthly.push({ id: key, who: b.who, amt: b.amt, tip: b.tip || 0, mine });
    if (kind === "clinic") S.clinic = b.name;
    if (kind === "done" && !S.done.includes(+key)) { S.done.push(+key); S.after[+key] = { at: b.at, src: shared ? Net.photo("done-" + key) : b.src || "" }; }
    if (kind === "del") {
      if (b.kind === "feeder") { S.feeders = S.feeders.filter(f => f.id !== b.key); S.cats = S.cats.filter(c => c.feeder !== b.key); }
      if (b.kind === "cat") S.cats = S.cats.filter(c => c.id !== b.key);
      if (b.kind === "ans") S.answers = S.answers.filter(a => a.i + "-" + a.j !== b.key);
      if (b.kind === "tick") S.neutered = S.neutered.filter(k => k !== b.key);
      if (b.kind === "edit") S.edits = S.edits.filter(e => e.id !== b.key);
      if (b.kind === "skip") S.skips = S.skips.filter(k => k !== +b.key);
      if (b.kind === "monthly") S.monthly = S.monthly.filter(x => x.id !== b.key);
      if (b.kind === "open") { S.open = null; S.pledges = []; S.done = []; S.skips = []; S.after = {}; }
      const has = new Set(S.cats.map(c => c.id)); S.answers = S.answers.filter(a => has.has(a.i) && has.has(a.j)); S.neutered = S.neutered.filter(k => has.has(k)); S.edits = S.edits.filter(e => has.has(e.i) && has.has(e.j));
    }
  }
  let closed = null, reset = false;
  async function put(kind, key, body, photo) {
    if (shared) { await Net.send(kind, key, body, photo); await Net.pull(apply); }
    else {
      // Alone, changing the list simply closes the simulated fund. A shared fund stays closed to changes.
      // If the list ends up the same, or a change is undone, the fund and its gifts come back.
      const was = S.open && { open: S.open, pledges: S.pledges, done: S.done, skips: S.skips, after: S.after }; if (was) closed = was;
      if (S.open && ["cat", "ans", "edit", "tick", "info"].includes(kind) || kind === "del" && S.open && !["open", "skip", "monthly"].includes(body.kind)) if (kind !== "info" || body.price !== S.price) apply({ kind: "del", body: { kind: "open" } });
      apply({ kind, key, body: photo ? { ...body, src: "data:image/jpeg;base64," + photo } : body, n: body.amt });
      if (closed && !S.open && kind !== "open") {
        const b = budget(), flat = g => g.map(x => [...x].sort().join()).sort().join("|");
        if (S.price === closed.open.price && flat(b.todo.map(x => x.ids)) === flat(closed.open.groups)) { Object.assign(S, closed); closed = null; }
        else { gaveV = 0; if (was && closed.pledges.length) reset = true; }
      }
      save();
    }
  }
  const drop = (kind, key) => put("del", shared ? key : "", { kind, key });
  const oops = e => { if (!T().e[e.message]) console.error(e); if (e.message === "gone") { lost = "gone"; draw(); } say(T().e[e.message] || T().e.server); if (shared && e.message !== "gone") Net.pull(apply).then(draw, () => {}); };
  // Buttons that write: no double taps, then redraw.
  let sending = false;
  const act = f => async () => { if (sending || busy) return; sending = true; say(""); try { reset = false; await f(); draw(); if (reset && !$("say").textContent) say(T().refund); } catch (e) { oops(e); } sending = false; };

  const ready = () => S.cats.length > 0, lists = () => new Set(S.cats.map(c => c.feeder)).size;
  function state() {
    const W = Engine.logOdds(S.cats), asked = new Set(), at = new Map(S.cats.map((c, i) => [c.id, i])); let n = 0;
    // Same groups as the question had when it was asked, found again from the pair of photos. a.a is the photo the question was about.
    for (const a of S.answers) {
      if (shared && a.v === null && !a.mine && !passed.has(a.i + "-" + a.j)) continue; // someone else was not sure, so ask this person too
      const one = a.a === a.j, i = at.get(one ? a.j : a.i), j = at.get(one ? a.i : a.j), G = Engine.cluster(W), A = G.find(g => g.includes(i)), B = G.find(g => g.includes(j));
      Engine.answer(W, asked, A === B ? { i, j, A: [i], B: A.filter(k => k !== i) } : { i, j, A, B }, a.v);
      if (a.at === S.cats.length) n++; // cats added later bring their own ten questions
    }
    return { W, q: n < MAXQ ? Engine.next(W, asked) : null, n };
  }
  const passed = new Set(); // pairs this person was not sure about either
  const gid = g => g.map(i => S.cats[i].id).sort();
  // The model groups the photos first; then what people changed by hand is applied on top, in order, and always wins.
  function budget() {
    const { W } = state(), at = new Map(S.cats.map((c, i) => [c.id, i])), e = Engine.estimate(W, S.answers.filter(a => a.v !== null).map(a => [at.get(a.i), at.get(a.j), a.v])); let G = e.groups.map(g => [...g]);
    for (const { op, i, j } of S.edits) {
      const x = at.get(i), y = at.get(j), A = G.find(g => g.includes(x)), B = G.find(g => g.includes(y));
      if (op === "join" && A !== B) { A.push(...B); G = G.filter(g => g !== B); }
      if (op === "apart" && A === B) { A.splice(A.indexOf(x), 1); G.push([x]); }
    }
    const like = (g, h) => { let v = 0; for (const i of g) for (const j of h) v += W[i][j]; return v / g.length / h.length; };
    const gs = G.map(g => ({ ids: gid(g), g })), off = x => x.ids.some(k => S.neutered.includes(k)), todo = gs.filter(x => !off(x));
    return { count: gs.length, low: Math.min(e.low, gs.length), high: Math.max(e.high, gs.length), gs, off, todo, like, goal: todo.length * S.price };
  }

  async function photo(blob, known) {
    let im; try { im = await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch { throw Error("bad"); }
    const r = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = im.width * r; c.height = im.height * r; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    const jpg = c.toDataURL("image/jpeg", .8).split(",")[1]; if (known) return { ...known, jpg };
    const v = await Vision.read(im); return { emb: v.emb, found: Math.min(2, v.found), box: v.box, jpg };
  }
  const OWN = -2, files = new Map(); // full-size photos of this visit, so a second cat can be cut out sharply
  // The person has looked at what the model said about this photo, so stop saying it.
  const kept = "street-cat-checked", checked = new Set((() => { try { return JSON.parse(localStorage.getItem(kept)) || []; } catch { return []; } })()), several = c => c.found > 1 && !checked.has(c.id), blank = () => S.cats.filter(c => !c.found && !checked.has(c.id) && (!shared || c.mine || Net.keeper)), settle = c => { checked.add(c.id); if (shared) try { localStorage.setItem(kept, JSON.stringify([...checked].slice(-200))); } catch {} if (!shared) c.found = 1; save(); draw(); say(""); };
  function showBlank() { if (S.page !== "cats") go("cats"); document.querySelector(".keep")?.closest(".cat").scrollIntoView({ block: "center" }); say(T().g.nocat[1]); }
  function another(c) {
    const t = T(), d = $("pick"), img = el("img", { id: "tapme", src: c.src, alt: t.cat }), dot = el("i", { className: "spot", hidden: true }), note = el("p", { id: "tapnote", role: "status" }, t.tapP), foot = el("div", { className: "choices" });
    const close = el("button", { type: "button", id: "unpick", onclick: () => d.close() }, t.cancel); let turn = 0;
    img.addEventListener("click", async e => {
      const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, my = ++turn; dot.hidden = false; dot.style.left = x * 100 + "%"; dot.style.top = y * 100 + "%"; note.textContent = t.looking; foot.replaceChildren(close);
      try {
        await Vision.load(p => { if (my === turn) note.textContent = t.loading(p); }); const im = await createImageBitmap(files.get(c.id) || await (await fetch(c.src)).blob(), { imageOrientation: "from-image" });
        const v = await Vision.at(im, x, y); if (my !== turn || !d.open) return;
        note.textContent = t.thisOne; foot.replaceChildren(el("img", { id: "cut", src: "data:image/jpeg;base64," + v.jpg, alt: t.cat }), el("button", { type: "button", id: "addcut", className: "go", onclick: () => { d.close(); act(async () => { if (S.cats.length > 39) return say(t.capped); await put("cat", Net.newId(), { feeder: c.feeder, emb: v.emb, found: 1 }, v.jpg); settle(c); say(t.added); })(); } }, t.addThis), close);
      } catch (e) { console.error(e); note.textContent = t.fail; }
    });
    if (several(c)) foot.append(el("button", { type: "button", id: "single", onclick: () => { d.close(); settle(c); } }, t.single));
    foot.append(close); d.replaceChildren(el("h3", {}, t.tapH), note, el("div", { className: "tapbox" }, img, dot), foot); d.showModal();
  }
  async function add(list) {
    if (busy || !list.length) return;
    let note = ""; if (S.cats.length + list.length > 40) { list = list.slice(0, Math.max(0, 40 - S.cats.length)); note = T().capped; }
    busy = true; draw(); let k = 0;
    try {
      if (list.some(x => !x.known)) await Vision.load(p => say(T().loading(p)));
      for (const { feeder, blob, known } of list) {
        say(T().reading(++k, list.length)); await new Promise(r => setTimeout(r, 15));
        let ph; try { ph = await photo(blob, known); } catch (e) { if (e.message !== "bad") throw e; note = T().bad; continue; }
        const id = Net.newId(); if (!known) files.set(id, blob); await put("cat", id, { feeder, emb: ph.emb, found: ph.found, ...(ph.box && { box: ph.box }) }, ph.jpg);
      }
    } catch (e) { console.error(e); note = T().e[e.message] || T().fail; }
    busy = false; save(); draw(); say(note);
  }
  const forget = () => { gaveV = tipV = monV = monT = 0; amtV = ""; closed = null; };
  const SAMPLE = { en: ["Kopitiam back lane", "Aunty Lim"], ms: ["Lorong belakang kopitiam", "Mak Cik Lim"], zh: ["茶室后巷", "林阿姨"] };
  async function sample() {
    const l = await (await fetch("sample/sample.json")).json(), id = { A: "f1", B: "f2", C: "f3" };
    const names = [SAMPLE[S.lang][1], "Farid", "Priya"];
    busy = false; forget(); S = { ...fresh(), page: "cats", lang: S.lang, seq: 4, alley: SAMPLE[S.lang][0], area: "Shah Alam", feeders: names.map((name, i) => ({ id: "f" + (i + 1), name })) };
    fields(); await add(await Promise.all(l.map(async x => ({ feeder: id[x.feeder], known: { emb: x.emb, found: x.found, box: x.box }, blob: await (await fetch("sample/" + x.file)).blob() }))));
  }
  const go = v => { S.page = v; S.last = ""; save(); draw(); say(""); scrollTo(0, 0); };

  function invite() {
    const t = T(), url = Net.link(), msg = t.inviteMsg(S.alley || "—", url);
    return el("section", { className: "invite", id: "invite" }, el("h3", {}, t.inviteH), el("p", {}, S.open ? t.inviteFund : t.inviteP),
      el("input", { id: "link", readOnly: true, value: url, "aria-label": t.linkL, onclick: e => e.target.select() }),
      el("div", { className: "row" }, el("button", { id: "copylink", className: "go", onclick: async () => { try { await navigator.clipboard.writeText(url); say(t.copied); } catch { $("link").select(); say(t.copyFail); } } }, t.copyLink),
        el("a", { className: "btn", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(msg) }, "WhatsApp")));
  }
  async function share() {
    busy = true; draw(); say(T().sharing);
    const old = S, keep = old.feeders.filter((f, i) => f.name || i === 0 || old.cats.some(c => c.feeder === f.id)), ids = new Map();
    try {
      await Net.create();
      await Net.send("info", "info", { alley: old.alley, area: old.area, price: old.price });
      for (const f of keep) { ids.set(f.id, Net.newId()); await Net.send("feeder", ids.get(f.id), { name: f.name }); await new Promise(r => setTimeout(r, 2)); }
      for (const [k, c] of old.cats.entries()) { say(T().sending(k + 1, old.cats.length)); ids.set(c.id, Net.newId()); await Net.send("cat", ids.get(c.id), { feeder: ids.get(c.feeder), emb: c.emb, found: Math.min(2, c.found), ...(c.box && { box: c.box }) }, c.src.split(",")[1]); await new Promise(r => setTimeout(r, 2)); }
      for (const a of old.answers) { const [i, j] = pair(ids.get(a.i), ids.get(a.j)); await Net.send("ans", i + "-" + j, { i, j, v: a.v, a: ids.get(a.a) }); }
      for (const x of old.edits) { await Net.send("edit", Net.newId(), { op: x.op, i: ids.get(x.i), j: ids.get(x.j) }); await new Promise(r => setTimeout(r, 2)); }
      for (const k of old.neutered) await Net.send("tick", ids.get(k), {});
      S = { ...fresh(), lang: old.lang }; save(); // the shared copy is now the only one
      history.replaceState(null, "", "#a=" + Net.id); shared = true; S = { ...fresh(), feeders: [], page: "cats", lang: old.lang };
      book(b => [{ id: Net.id, name: old.alley }, ...b]); await Net.pull(apply); busy = false; fields(); draw(); say(""); watch(); $("invite").scrollIntoView({ block: "center" });
    } catch (e) { if (Net.id && !shared) { Net.wipe().catch(() => {}); Net.id = ""; } busy = false; draw(); say(T().e[e.message] || T().e.server); }
  }
  const joined = () => Net.keeper || S.feeders.some(f => f.mine);
  const leave = () => { location.href = location.href.split("#")[0]; };
  const twice = (id, label, sure, f, cls = "sure") => el("button", { id, className: cls, disabled: busy, onclick: () => { if (armed !== id) { armed = id; $(id).textContent = sure; return; } armed = false; f(); } }, armed === id ? sure : label);
  const views = [
    () => {
      const t = T(), who = new Set(S.cats.map(c => c.feeder)).size, shut = shared && !!S.open;
      const some = S.cats.length > 0, mayAdd = !shut && (!shared || joined()), solo = !shared && S.feeders.length === 1;
      const box = el("div", { className: "stackv" }, guide(busy ? "busy" : !shut && blank().length ? "nocat" : shared && !shut && joined() && !S.cats.some(c => c.mine) ? "empty" : who > 1 ? "ready" : who ? "one" : "empty", who && !busy && !blank().length ? "happy" : "look"));
      if (shut) box.append(el("p", { id: "shut" }, el("b", {}, t.shut)));
      if (shared && !joined() && !shut) box.append(el("form", { className: "invite", onsubmit: e => { e.preventDefault(); if (nameV.trim()) act(() => put("feeder", Net.newId(), { name: nameV }))(); else say(t.nameFirst); } }, el("label", { className: "field" }, t.yourName, el("input", { id: "me", maxLength: 30, value: nameV, oninput: e => nameV = e.target.value })), el("button", { id: "join", className: "go" }, t.join)));
      for (const f of shared ? [...S.feeders].sort((x, y) => y.mine - x.mine) : S.feeders) {
        const mine = S.cats.filter(c => c.feeder === f.id), edit = !shared || (!shut && (f.mine || Net.keeper));
        box.append(el("section", { className: "feeder" },
          !solo && el("div", { className: "head" }, edit ? el("input", { id: "n-" + f.id, value: f.name, placeholder: fname(f.id), maxLength: 30, "aria-label": t.feeder, ...(shared ? { onchange: e => act(() => put("feeder", f.id, { name: e.target.value }))() } : { oninput: e => { f.name = e.target.value; save(); } }) }) : el("h3", { className: "who" }, fname(f.id)),
            edit && S.feeders.length > 1 && twice("d-" + f.id, t.delF, t.delFSure, act(() => drop("feeder", f.id)))),
          !busy && edit && el("label", { className: "add" + (mine.length ? "" : " first") }, svg(CAMERA), mine.length ? t.addMore : t.addCat, el("input", { id: "p-" + f.id, type: "file", accept: "image/*", multiple: true, onclick: () => { picking = Date.now(); Vision.load().catch(() => {}); }, oncancel: () => picking = 0, onchange: e => { picking = 0; add([...e.target.files].map(blob => ({ feeder: f.id, blob }))); } })),
          el("div", { className: "cats" }, mine.map(c => el("div", { className: "cat" }, el("img", { src: c.src, alt: t.cat, loading: "lazy" }), edit && el("button", { className: "x", disabled: busy, "aria-label": t.del, title: t.del, onclick: act(() => remove(c)) }, "×"),
            !c.found && !checked.has(c.id) && el("div", { className: "n warn" }, t.noCat, edit && !busy && el("button", { type: "button", className: "keep", onclick: () => settle(c) }, t.isCat)), edit && !busy && el("button", { type: "button", className: "two" + (several(c) ? " many" : ""), onclick: () => another(c) }, several(c) ? t.many : t.two))))));
      }
      if (some || shared) box.append(next(el("button", { id: "find", className: "go", disabled: busy, onclick: () => S.open && shared ? go("fund") : !ready() ? say(t.need) : blank().length ? showBlank() : go(who > 1 ? "match" : "budget") }, shut ? t.seeFund : t.nextB)));
      if (mayAdd && some && !busy) box.append(el("button", { id: "addf", disabled: S.feeders.length > 5, onclick: act(() => put("feeder", shared ? Net.newId() : "f" + S.seq++, { name: "" })) }, shared ? t.addOther : t.addFeeder));
      if (shared) box.append(shut || !Net.keeper ? fold("fi", t.inviteH, invite()) : invite());
      if (!shared && Net.on && !busy && some) { box.append(fold("fs", t.shareH, el("p", {}, t.shareP), place, el("label", { className: "field" }, t.yourName, el("input", { id: "myname", maxLength: 30, value: S.feeders[0].name, oninput: e => { S.feeders[0].name = e.target.value; save(); } })), el("button", { id: "share", className: "go", onclick: share }, t.shareB))); }
      if (!shut) box.append(fold("ft", t.tipsH, el("ul", { className: "tips" }, t.tips.map(x => el("li", {}, svg(Art.paw()), x)))));
      if (!busy && (some || shared)) box.append(fold("fm", t.more, el("div", { className: "row" }, !shared && twice("sample", t.sample, t.sampleSure, start), !shared && twice("clear", t.clear, t.clearSure, () => { forget(); S = { ...fresh(), page: "cats", lang: S.lang }; save(); fields(); draw(); }),
        shared && el("button", { id: "leave", onclick: leave }, t.leave), shared && Net.keeper && twice("wipe", t.wipe, t.wipeSure, async () => { try { await Net.wipe(); book(b => b.filter(x => x.id !== Net.id)); leave(); } catch (e) { oops(e); } }))));
      return box;
    },
    () => {
      const t = T(), { q, n } = state(), last = S.answers.at(-1), shut = shared && S.open;
      const ans = v => act(async () => { const [i, j] = pair(S.cats[q.i].id, S.cats[q.j].id); if (v === null) passed.add(i + "-" + j); await put("ans", i + "-" + j, { i, j, v, a: S.cats[q.i].id }); S.last = v ? "yes" : v === false ? "no" : "idk"; });
      const undo = !shut && last && last.mine && el("button", { id: "undo", onclick: act(async () => { await drop("ans", last.i + "-" + last.j); S.last = ""; }) }, t.undo);
      if (shut || !q) return el("div", { className: "stackv" }, guide(lists() > 1 ? "done" : "solo", "happy"), next(el("button", { id: "budget", className: "go", onclick: () => go("budget") }, t.toBudget)), undo && el("div", { className: "row" }, undo));
      // Zoomed in on the cat, so its markings are easy to compare. A tap still opens the whole photo.
      const near = ({ src, box: b }) => el("span", { className: "near" }, el("img", { src, alt: t.cat, ...(b && { className: "cutout", style: `width:${100 / b[2]}%;height:${100 / b[3]}%;left:${-b[0] / b[2] * 100}%;top:${-b[1] / b[3] * 100}%` }) }));
      const pic = i => el("figure", {}, el("button", { type: "button", "aria-label": t.enlarge, onclick: () => { $("zoomed").src = S.cats[i].src; $("zoom").showModal(); } }, near(S.cats[i])), el("figcaption", {}, t.listed(fname(S.cats[i].feeder))));
      return el("div", { className: "stackv" }, guide(S.last || "ask", S.last === "yes" ? "happy" : "look", [t.qn(n + 1, MAXQ), el("br"), t.spot]), el("div", { className: "pair" }, pic(q.i), pic(q.j)),
        el("div", { className: "choose" }, el("button", { id: "yes", className: "go", onclick: ans(true) }, t.yes), el("button", { id: "no", className: "go no", onclick: ans(false) }, t.no), el("button", { id: "idk", onclick: ans(null) }, t.idk), undo),
        el("div", { className: "row" }, el("button", { id: "budget", className: "plain", onclick: () => go("budget") }, t.skip)));
    },
    () => {
      const t = T(), b = budget();
      const shut = shared && !!S.open, tick = x => async () => { const on = x.ids.filter(k => S.neutered.includes(k)); if (on.length) for (const k of on) await drop("tick", k); else await put("tick", x.ids[0], {}); };
      const openFund = act(async () => { if (!S.open && b.todo.length) await put("open", "open", { groups: b.todo.map(x => x.ids), price: S.price, seq: Net.after }); go("fund"); });
      const toFund = !b.todo.length && !S.open ? el("p", {}, el("b", {}, t.allDone)) : !shared || Net.keeper || S.open ? el("button", { id: "fund", className: "go", onclick: openFund }, S.open ? t.seeFund : t.toFund(b.todo.length)) : el("p", { id: "waitk" }, el("b", {}, t.waitKeeper));
      const edit = (op, i, j) => put("edit", Net.newId(), { op, i, j }), last = S.edits.at(-1), name = k => `${t.cat} ${k + 1}`;
      // Every other cat, most alike first.
      const near = x => b.gs.map((y, k) => ({ y, k, v: y === x ? -Infinity : b.like(x.g, y.g) })).filter(o => o.y !== x).sort((p, q) => q.v - p.v);
      const thumbs = g => el("div", { className: "ph" }, g.map(i => el("img", { src: S.cats[i].src, alt: "" }))), shutP = () => $("pick").close(), once = f => () => { shutP(); act(f)(); };
      const back = () => el("button", { type: "button", id: "unpick", onclick: shutP }, t.cancel);
      const pick = (x, k) => $("pick").replaceChildren(el("h3", {}, t.pickH(k + 1)), thumbs(x.g), el("div", { className: "picks" }, near(x).map(o => el("button", { type: "button", className: "pickme", onclick: once(() => edit("join", x.ids[0], o.y.ids[0])) }, thumbs(o.y.g.slice(0, 3)), el("b", {}, name(o.k))))), back());
      const odd = (x, k) => $("pick").replaceChildren(el("h3", {}, t.apartH), el("div", { className: "picks" }, x.g.map(i => el("button", { type: "button", className: "pickme apart", onclick: once(() => edit("apart", S.cats[i].id, x.ids.find(q => q !== S.cats[i].id))) }, thumbs([i])))), back());
      // One cat, a few plain choices.
      const change = (x, k) => { $("pick").replaceChildren(el("h3", {}, name(k)), el("div", { className: "ph" }, x.g.map(i => el("button", { type: "button", className: "bare", "aria-label": t.enlarge, onclick: () => picture(S.cats[i].src) }, el("img", { src: S.cats[i].src, alt: t.cat })))), el("p", { className: "soft" }, t.from(x.g.map(i => fname(S.cats[i].feeder)))),
        el("div", { className: "choices" }, el("button", { type: "button", className: "ck", onclick: once(tick(x)) }, b.off(x) ? t.notNeutered : t.neutered), b.gs.length > 1 && el("button", { type: "button", className: "join", onclick: () => pick(x, k) }, t.join2), x.g.length > 1 && el("button", { type: "button", className: "odd", onclick: () => odd(x, k) }, t.apart), back())); $("pick").showModal(); };
      const boss = !shared || Net.keeper;
      // Marked "please look": closer than 5 to being grouped the other way, and nobody has said yet. The rest stay in view as small cards.
      // An answer that surprised the model gets one second look here, because a slip of the finger is the most common mistake:
      // in simulations that is under one extra tap a list, and it finds half of the wrong answers. What people say here is final.
      const cat = id => S.cats.find(c => c.id === id), odds = a => Engine.alike(cat(a.i).emb, cat(a.j).emb), slip = a => a.v ? odds(a) < -1 : odds(a) > 1;
      const said = new Set([...S.answers.filter(a => a.v !== null && !slip(a)), ...S.edits].map(a => [a.i, a.j].sort().join())), told = (A, B) => A.some(i => B.some(j => said.has([S.cats[i].id, S.cats[j].id].sort().join())));
      // Photos on one person's list are taken as different cats, but if two look very much alike it is worth asking.
      const own = (g, h) => { let v = 0; for (const i of g) for (const j of h) v += Engine.alike(S.cats[i].emb, S.cats[j].emb); return v / g.length / h.length; };
      const twin = x => near(x).find(o => o.v > -5 && !told(x.g, o.y.g)) || b.gs.map((y, k) => ({ y, k, v: y === x ? -Infinity : own(x.g, y.g) })).filter(o => o.v > OWN && !told(x.g, o.y.g)).sort((p, q) => q.v - p.v)[0], mixed = x => x.g.length > 1 && x.g.some(i => { const o = x.g.filter(j => j !== i); return !told([i], o) && b.like([i], o) < 5; });
      // "Same" on a card that already holds these photos, or "different" on two cards already apart, changes no group. It only settles the question.
      const sure = async x => { for (const i of x.g) { const o = x.g.filter(j => j !== i); if (!told([i], o)) await edit("join", S.cats[i].id, S.cats[o[0]].id); } say(t.isSame); };
      const cards = b.gs.map((x, k) => ({ x, k, tw: twin(x), mix: mixed(x) })), look = shut ? [] : cards.filter(c => !b.off(c.x) && (c.mix || c.tw && c.tw.k < c.k)), rest = cards.filter(c => !look.includes(c));
      return el("div", { className: "stackv" }, guide("budget", "happy"), el("p", { className: "total" }, el("span", { className: "big", id: "count" }, String(b.count)), " ", t.cats),
        shut && el("p", {}, el("b", {}, t.shut)), !shut && last && last.mine && el("div", { className: "row" }, el("button", { id: "unedit", onclick: act(() => drop("edit", last.id)) }, t.unedit)),
        look.length > 0 && el("h2", { id: "lookh" }, t.lookH(look.length)),
        look.length > 0 && el("div", { className: "groups", id: "looks" }, look.map(({ x, k, tw, mix }) => el("div", { className: "grp" }, thumbs(x.g), el("div", { className: "line" }, el("b", {}, name(k)), el("button", { type: "button", className: "change", "aria-label": `${t.change}: ${name(k)}`, onclick: () => change(x, k) }, t.change)),
          el("div", { className: "hint" }, el("span", {}, mix ? t.mixed : t.looks(tw.k + 1)), !mix && el("div", { className: "vs" }, thumbs(tw.y.g.slice(0, 3))), el("div", { className: "yn" }, el("button", { type: "button", className: "same", onclick: act(() => mix ? sure(x) : edit("join", x.ids[0], tw.y.ids[0])) }, t.yes), el("button", { type: "button", className: "diff", onclick: mix && x.g.length > 2 ? () => { odd(x, k); $("pick").showModal(); } : act(async () => { await edit("apart", ...(mix ? x.ids : [x.ids[0], tw.y.ids[0]])); say(t.notSame); }) }, t.no)))))),
        rest.length > 0 && look.length > 0 && el("h2", {}, t.restH(rest.length)),
        el("div", { className: "tiles", id: "rest" }, rest.map(({ x, k }) => el(shut ? "div" : "button", { ...(shut ? {} : { type: "button", onclick: () => change(x, k), "aria-label": `${t.change}: ${name(k)}` }), className: "tile" + (shut ? "" : " change") + (b.off(x) ? " gone" : "") }, thumbs(x.g.slice(0, 3)), el("b", {}, name(k)), b.off(x) && el("span", { className: "tag" }, t.neutered)))),
        el("p", { id: "goal" }, el("b", {}, `${t.goal}: RM${b.goal}`), " · ", t.sum(b.todo.length, S.price)),
        (d => { if (look.length) d.classList.add("flat"); return d; })(next(toFund)), boss && !shut && fold("fp", t.setup, place, el("label", { className: "field" }, t.price, el("input", { id: "price", type: "number", inputMode: "numeric", min: 1, max: 1000, value: S.price, onchange: e => { const price = Math.min(1000, Math.max(1, Math.round(+e.target.value) || 50)); act(() => put("info", "info", { alley: S.alley, area: S.area, price }))(); } })), el("p", { className: "soft" }, t.priceNote)),
        lists() > 1 && fold("fw", t.whyH, el("p", { id: "range" }, t.range(b.low, b.high)), el("p", {}, t.why(S.cats.length))),
        shut && Net.keeper && !S.pledges.length && el("button", { id: "reopen", onclick: act(() => drop("open", "open")) }, t.reopen));
    },
    () => {
      const t = T(); if (!S.open) return shared && !Net.keeper ? el("p", { id: "waitk" }, t.waitKeeper) : el("div", { className: "stackv" }, el("p", {}, S.cats.length && budget().goal ? t.openFirst : t.allDone), el("div", { className: "row" }, el("button", { className: "go", onclick: () => go("budget") }, t.toBudget)));
      const src = new Map(S.cats.map(c => [c.id, c.src])), all = S.open.groups.map((g, id) => ({ id, g })), todo = all.filter(x => !S.skips.includes(x.id)), price = S.open.price, b = { todo, goal: todo.length * price }, clinic = !shared || Net.clinic, runs = clinic || Net.keeper;
      const sum = S.pledges.reduce((a, p) => a + p.amt, 0), funded = Math.min(b.todo.length, Math.floor(sum / price)), paid = S.done.length * price, left = b.goal - sum;
      const pledge = v => { v = Math.round(+v); if (!(v >= Math.min(5, left) && v <= 500)) return say(t.badAmt); act(async () => { await put("pledge", Net.newId(), { who: whoV.trim(), amt: Math.min(v, left), tip: tipV }); amtV = ""; tipV = 0; gaveV = Math.min(v, left); })(); };
      // Costs a giver sees before giving. Rates: Billplz Basic plan, read 2026-12-30.
      const rm = v => "RM" + (Math.round(v * 100) % 100 ? v.toFixed(2) : Math.round(v)), fee = (v, monthly) => 1.25 + (monthly ? .023 * v : 0);
      const total = () => { const v = Math.max(0, Math.min(left, Math.round(+amt.value) || 0)); $("sum").textContent = t.pay(rm(v + tipV + fee(v + tipV))); $("parts").textContent = t.sumPay(rm(v), rm(fee(v + tipV)), tipV && rm(tipV)); $("means").textContent = v >= price ? t.pays(Math.floor(v / price)) : v ? t.share1(Math.ceil(price / v), v) : ""; for (const c of document.querySelectorAll("#sums button")) c.setAttribute("aria-pressed", String(+c.dataset.v === v)); };
      total0 = total;
      const chips = (list, on, name, pick) => el("div", { className: "row chips", role: "group", "aria-label": name }, list.map(v => el("button", { type: "button", className: "chip", "aria-pressed": String(v === on), onclick: e => { pick(v); for (const c of e.target.parentNode.children) c.setAttribute("aria-pressed", String(c === e.target)); } }, v ? "RM" + v : t.noTip)));
      const amt = el("input", { id: "amt", type: "number", inputMode: "numeric", min: 1, max: 500, value: amtV || Math.min(20, Math.max(1, left)), oninput: e => { amtV = e.target.value; total(); } });
      const wait = b.todo.filter(x => !S.done.includes(x.id)).length, allOver = b.todo.length > 0 && !wait;
      const words = (allOver ? t.shareDone(S.alley || t.someAlley, b.todo.length) : left <= 0 ? t.shareFull(S.alley || t.someAlley, wait) : t.share(S.alley || t.someAlley, S.area, wait, left)) + (shared ? " " + Net.link() : ""), msg = el("textarea", { id: "msg", readOnly: true, value: words, "aria-label": t.msg });
      const list = budget().gs, no = g => list.findIndex(x => x.ids.includes(g[0])) + 1;
      const HEART = '<svg class="heart" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C-6 9 4 -3 12 5C20 -3 30 9 12 21Z"/></svg>';
      // Cats light up in list order as their bills are covered; the clinic can confirm any funded one.
      const lit = new Set(S.done); for (const x of b.todo) if (!lit.has(x.id) && lit.size < funded) lit.add(x.id);
      const wall = el("div", { className: "wall", id: "wall", role: "group", "aria-label": t.cat, tabIndex: 0 }, b.todo.map(({ id, g }) => { const d = S.done.includes(id), on = lit.has(id), pic = src.get(g[0]); return el("figure", { className: on ? "lit" : "wait", title: d ? t.paid : on ? t.ready : t.wait }, el("button", { type: "button", "aria-label": `${t.enlarge}: ${t.cat} ${no(g)}, ${d ? t.paid : on ? t.ready : t.wait}`, onclick: () => picture(pic) }, el("img", { src: pic, alt: "" })), d && svg(HEART)); }));
      const can = S.open.groups.map((g, id) => ({ id, g })).filter(({ id }) => lit.has(id) && !S.done.includes(id) && !S.skips.includes(id));
      const desk = el("div", { className: "groups" }, all.map(({ id, g }) => {
        const gone = S.skips.includes(id), done = S.done.includes(id), ready = can.some(x => x.id === id);
        return el("div", { className: "grp" + (done ? " done" : gone ? " gone" : "") }, el("div", { className: "ph" }, g.map(i => el("img", { src: src.get(i), alt: "" }))), el("b", {}, `${t.cat} ${no(g)}`), el("div", {}, done ? t.paid : gone ? t.skipped : ready ? t.ready : t.wait), ready && clinic && el("label", { className: "btn after" }, t.addAfter, el("input", { type: "file", accept: "image/*", onclick: () => picking = Date.now(), oncancel: () => picking = 0, onchange: e => { picking = 0; if (e.target.files[0]) prove(id, g, no, e.target.files[0]); } })), ready && !shared && twice("ok-" + id, t.confirm, t.confirmSure, act(() => put("done", String(id), { at: Date.now() })), "confirm"), runs && !done && el("button", { className: "skip", onclick: act(() => gone ? drop("skip", String(id)) : put("skip", String(id), {})) }, gone ? t.unskip : t.skipCat));
      }));
      const clinicPart = [el("p", {}, !shared ? t.clinicHelp : S.clinic ? t.clinicBy(S.clinic) : t.clinicWait), shared && Net.keeper && clinicPanel(), desk];
      const wa = (c = "") => el("a", { className: "btn " + c, id: "wa", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(words) }, t.tell);
      return el("div", { className: "stackv" }, guide(!b.todo.length ? "none" : allOver ? "over" : left > 0 ? "fund" : "full", b.todo.length ? "happy" : "look"),
        shared && Net.clinic && el("section", {}, el("h2", {}, t.clinic), clinicPart),
        el("div", { className: "fund stackv" }, el("h2", { id: "raised" }, t.raised(sum, b.goal)), el("div", { className: "bar" }, el("i", { style: `width:${b.goal ? Math.min(100, sum / b.goal * 100) : 100}%` })), wall, el("p", { id: "funded" }, t.funded(funded, b.todo.length)), sum > b.goal && el("p", { id: "spare" }, el("b", {}, t.spare(sum - b.goal))),
          left > 0 && (gaveV ? [el("p", { id: "thanks", role: "status" }, t.thanks(gaveV)), wa("go"), el("button", { id: "again", onclick: () => { gaveV = 0; draw(); } }, t.again)] : [
            el("div", { className: "sums", id: "sums", role: "group", "aria-label": t.give }, [10, 20, 50].map(v => Math.min(v, left)).filter((v, i, l) => l.indexOf(v) === i).map(v => el("button", { type: "button", className: "chip", "data-v": v, onclick: () => { amt.value = amtV = String(v); total(); } }, "RM" + v))), el("p", { id: "means" }),
            el("label", { className: "field" }, t.other, amt), el("label", { className: "ck" }, el("input", { id: "tip", type: "checkbox", checked: tipV > 0, onchange: e => { tipV = e.target.checked ? 2 : 0; total(); } }), t.tipOne),
            el("p", { id: "sum" }), el("p", { id: "parts", className: "small" }), el("button", { id: "pledge", className: "go", onclick: () => pledge(amt.value) }, t.pledge),
            fold("fn", t.name, el("input", { id: "who", maxLength: 30, value: whoV, "aria-label": t.name, oninput: e => whoV = e.target.value }))])),
        !(gaveV && left > 0) && wa(), results(src, no),
        fold("mo", t.monH, monthly(rm, fee, chips)),
        fold("fl", t.ledger, el("p", {}, t.toClinic), el("p", { id: "bal" }, `${t.held}: RM${sum - paid} · ${t.paidOut}: RM${paid}`), el("p", { id: "side" }, t.side(rm(S.pledges.reduce((a, p) => a + p.tip, 0)), rm(S.pledges.length * 1.25))), S.pledges.length ? el("ul", { className: "led" }, S.pledges.slice(-8).reverse().map(p => el("li", {}, el("span", {}, p.who || t.someone), el("b", {}, "RM" + p.amt)))) : el("p", {}, t.empty)),
        fold("fg", t.msg, msg, el("button", { id: "copy", onclick: async () => { try { await navigator.clipboard.writeText(msg.value); say(t.copied); } catch { msg.select(); say(t.copyFail); } } }, t.copy)),
        !(shared && Net.clinic) && fold("fc", t.clinic, clinicPart));
    }
  ];
  // What the money did: the cats before and after, for everyone who gave.
  function results(src, no) {
    const t = T(), gave = S.pledges.filter(p => p.mine).reduce((a, p) => a + p.amt, 0); if (!S.done.length && !gave) return null;
    return el("section", { id: "results" }, el("h2", {}, t.resH), el("p", {}, (gave ? t.gave(gave) + " " : "") + t.resP(S.done.length)),
      el("div", { className: "groups" }, S.done.map(id => { const a = S.after[id] || {}; return el("div", { className: "grp" }, el("div", { className: "ph" }, el("img", { src: src.get(S.open.groups[id][0]), alt: t.before }), a.src && el("img", { src: a.src, alt: t.after })), el("b", {}, `${t.cat} ${no(S.open.groups[id])}`), el("div", {}, a.at ? t.on(new Date(a.at).toLocaleDateString(S.lang === "zh" ? "zh-CN" : S.lang + "-MY", { day: "numeric", month: "short", year: "numeric" })) : t.paid), !a.src && el("div", { className: "soft" }, t.noAfter)); })));
  }
  function monthly(rm, fee, chips) {
    const t = T(), all = S.monthly.reduce((a, x) => a + x.amt, 0), mine = S.monthly.filter(x => x.mine), price = S.open.price;
    const line = el("p", { id: "msum" }), show = () => line.textContent = monV ? t.sumMonth(rm(monV + monT + fee(monV + monT, true)), rm(monV), rm(fee(monV + monT, true)), monT && rm(monT)) : "";
    show();
    return el("section", { className: "invite", id: "monthly" }, el("p", {}, t.monP), all > 0 && el("p", { id: "mall" }, el("b", {}, t.monAll(S.monthly.length, all, all / price))),
      chips([10, 20, 50], monV, t.monH, v => { monV = v; show(); }), el("label", { className: "ck" }, el("input", { id: "mtip", type: "checkbox", checked: monT > 0, onchange: e => { monT = e.target.checked ? 2 : 0; show(); } }), t.tipOne), line,
      el("div", { className: "row" }, el("button", { id: "give", className: "go", onclick: () => monV ? act(async () => { await put("monthly", Net.newId(), { who: whoV.trim(), amt: monV, tip: monT }); monV = monT = 0; })() : say(t.monPick) }, t.monGo), mine.length > 0 && el("button", { id: "stop", onclick: act(() => drop("monthly", mine.at(-1).id)) }, t.monStop(mine.at(-1).amt))));
  }
  function clinicPanel() {
    const t = T();
    return el("div", { className: "invite" }, el("p", {}, S.clinic ? t.clinicSwap : t.clinicAsk), el("div", { className: "row" }, el("button", { id: "cliniclink", onclick: act(async () => { const k = Net.token32(); await Net.send("cliniclink", k); clinicV = Net.clinicLink(k); }) }, t.clinicMake)),
      clinicV && el("input", { id: "clink", readOnly: true, value: clinicV, "aria-label": t.clinicMake, onclick: e => e.target.select() }), clinicV && el("div", { className: "row" }, el("button", { id: "copyclinic", className: "go", onclick: async () => { try { await navigator.clipboard.writeText(clinicV); say(t.copied); } catch { $("clink").select(); say(t.copyFail); } } }, t.copyLink)));
  }
  // The clinic sees before and after side by side, and Oyen speaks up if they look like different cats.
  async function prove(id, g, no, file) {
    if (busy || sending) return; const t = T(), k = no(g); busy = true; draw(); let ph = null, odd = false;
    try {
      let known; try { await Vision.load(p => say(T().loading(p))); } catch { known = { emb: null, found: 1 }; } // no model, no opinion
      ph = await photo(file, known);
      if (ph.emb) {
        // Unlike this cat, or clearly more like another cat on the list.
        const sim = q => Math.max(-99, ...q.map(c => S.cats.find(x => x.id === c)).filter(Boolean).map(c => Engine.alike(c.emb, ph.emb))), here = sim(g);
        const other = budget().gs.filter(x => !x.ids.some(i => g.includes(i))).map(x => ({ n: no(x.ids), v: sim(x.ids) })).sort((p, q) => q.v - p.v)[0];
        if (!ph.found) odd = t.odd; else if (other && other.v > here + Engine.CAL.gap) odd = t.oddAs(other.n); else if (here < Engine.CAL.odd) odd = t.odd;
      }
    } catch (e) { busy = false; draw(); return say(e.message === "bad" ? t.bad : t.fail); }
    busy = false; draw(); say(""); const src = "data:image/jpeg;base64," + ph.jpg, first = S.cats.find(c => c.id === g[0]);
    $("proof").replaceChildren(el("h3", {}, t.proofH(k)), el("div", { className: "ph" }, first && el("img", { src: first.src, alt: t.before }), el("img", { src, alt: t.after })), ...(odd ? [el("p", { id: "odd" }, el("b", {}, odd))] : []), el("p", { className: "soft" }, t.proofP),
      el("div", { className: "row" }, el("button", { type: "button", id: "prove", className: "go", onclick: () => { $("proof").close(); act(() => put("done", String(id), shared ? {} : { at: Date.now() }, ph.jpg))(); } }, t.proofGo), el("button", { type: "button", id: "unprove", onclick: () => $("proof").close() }, t.cancel)));
    $("proof").showModal();
  }
  const enlist = act(async () => { if (!nameV.trim()) return say(T().clinicName); await Net.send("clinic", Net.token, { name: nameV }); Net.token = ""; nameV = ""; history.replaceState(null, "", "#a=" + Net.id); await Net.pull(apply); S.page = "fund"; });
  function home() {
    const t = T(), c = o => svg(Art.cat(o));
    return [el("div", { className: "in" }, el("select", { className: "lang", style: "justify-self:end", "aria-label": "Language", onchange: flip }, tongues()), el("h1", {}, shared ? (S.open ? t.invFundH : t.invH)(S.alley || t.someAlley) : t.hero), el("p", {}, shared ? S.open ? t.invFundP(S.open.groups.length) : t.invP(S.feeders.map(f => f.name).filter(Boolean)) : t.heroP),
      el("div", { className: "row", style: "justify-content:center" }, shared ? [el("button", { id: "enter", className: "go", onclick: () => go(S.open ? "fund" : "cats") }, S.open ? t.seeFund : joined() ? t.resume : t.enter)] : S.cats.length ? [el("button", { id: "resume", className: "go", onclick: () => go("cats") }, t.resume)] : [el("button", { id: "own", className: "go", onclick: () => go("cats") }, t.own), el("button", { id: "try", onclick: () => { go("cats"); start(); } }, t.try)]),
      !shared && Net.on && book().length > 0 && el("div", { className: "row", style: "justify-content:center" }, el("b", {}, t.mineH), book().map(a => el("a", { className: "btn", href: "#a=" + a.id, onclick: () => setTimeout(() => location.reload()) }, a.name || t.someAlley)))),
      el("div", { className: "scene" }, svg(Art.street()), el("div", { className: "gang" }, c({ coat: 1, cls: "opt" }), c({ coat: 2 }), c({ coat: 0, scarf: "#0c5a63", mood: "happy" }), c({ coat: 5, mood: "happy" }), c({ coat: 3 }), c({ coat: 4, tip: true, mood: "happy", cls: "opt" }), c({ coat: 6, cls: "opt" })))];
  }
  function how() {
    const t = T(), pic = [Art.cat({ coat: 2 }), Art.cat({ coat: 0, scarf: "#0c5a63" }), Art.cat({ coat: 3, tip: true, mood: "happy" })];
    return el("div", { className: "stackv", style: "gap:24px" }, el("h2", {}, t.how), el("div", { className: "steps" }, t.steps.map(([h, p], i) => el("div", {}, svg(pic[i]), el("h3", {}, h), el("p", {}, p)))));
  }
  const start = () => sample().catch(() => { busy = false; draw(); say(T().fail); });
  // Look for other people's changes while the page is visible. Never swap a question or a field under someone's finger.
  function watch() {
    setInterval(async () => {
      if (document.hidden || busy || sending || lost) return;
      try { await Net.pull(apply); if ($("say").textContent === T().e.offline) say(""); } catch (e) { return e.message === "gone" ? oops(e) : say(T().e[e.message] || T().e.server); }
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) && document.activeElement.type !== "checkbox";
      if (seen !== Net.after && !typing && Date.now() - picking > 180000 && !armed && !sending && !busy && !(S.page === "match" && $("yes") && !S.open) && !$("zoom").open && !$("pick").open && !$("proof").open) { if (document.activeElement?.id !== "alley") fields(); draw(); }
    }, 4000);
  }
  let seen = 0, picking = 0; // a redraw while the photo picker is open could lose the chosen photos
  // The sample alley's made-up names follow the language; names that people typed are left alone.
  function localise() {
    if (shared) return; const to = SAMPLE[S.lang], swap = (v, k) => Object.values(SAMPLE).some(x => x[k] === v) ? to[k] : v;
    S.alley = swap(S.alley, 0); for (const f of S.feeders) f.name = swap(f.name, 1); spot.alley.value = S.alley;
  }
  const flip = e => { S.lang = e.target.value; localise(); save(); draw(); say(""); };
  const tongues = short => [["en", short ? "EN" : "English"], ["ms", short ? "BM" : "Bahasa Melayu"], ["zh", "中文"]].map(([value, n]) => el("option", { value, selected: value === S.lang }, n));
  function draw() {
    place.querySelectorAll("[data-t]").forEach(e => e.textContent = T()[e.dataset.t]); paint(); if ($("sum") && total0) total0();
  }
  let total0 = null;
  function paint() {
    total0 = null;
    seen = Net.after;
    const t = T(), at = PAGES.indexOf(S.page); if (at > 0 && !ready() && !S.open) S.page = "cats";
    const i = PAGES.indexOf(S.page), atHome = i < 0;
    document.documentElement.lang = S.lang === "zh" ? "zh-Hans" : S.lang; document.body.classList.toggle("busy", busy);
    for (const k of ["alley", "area"]) spot[k].disabled = shared && !Net.keeper;
    document.querySelectorAll("[data-t]").forEach(e => e.textContent = t[e.dataset.t]); if (shared) document.querySelector("[data-t=private]").textContent = t.privateShared; document.querySelector("#bar .lang").value = S.lang; $("unzoom").textContent = t.close;
    $("bar").classList.toggle("first", i === 0); $("home").hidden = !atHome; $("bar").hidden = atHome; $("home").replaceChildren(...(atHome ? home() : []));
    if (lost) { $("home").hidden = $("bar").hidden = true; return $("view").replaceChildren(el("div", { className: "stackv", id: "gone" }, el("h2", {}, t.e[lost]), el("div", { className: "row" }, el("button", { className: "go", onclick: leave }, t.home)))); }
    if (shared && Net.token) { $("home").hidden = $("bar").hidden = true; return $("view").replaceChildren(el("form", { className: "invite", id: "enlist", onsubmit: e => { e.preventDefault(); enlist(); } }, el("h2", {}, t.enlistH(S.alley || t.someAlley)), el("p", {}, t.enlistP), el("label", { className: "field" }, t.clinicName, el("input", { id: "cname", maxLength: 40, value: nameV, oninput: e => nameV = e.target.value })), el("div", { className: "row" }, el("button", { id: "enlistgo", className: "go" }, t.enlistGo)))); }
    if (atHome) return $("view").replaceChildren(how());
    $("title").textContent = t.head[i]; $("where").textContent = i === 3 ? S.alley : "";
    $("nav").replaceChildren(el("button", { type: "button", id: "back", disabled: busy, onclick: () => go(i ? PAGES[i === 2 && lists() < 2 ? 0 : i - 1] : "home") }, "‹ " + t.back), ...t.nav.map((n, k) => el("button", { type: "button", className: "dot" + (k < i ? " past" : ""), disabled: busy, title: n, "aria-label": n, "aria-current": k === i ? "page" : "false", onclick: () => k && !ready() && !S.open ? say(t.first) : k && !S.open && blank().length ? showBlank() : go(PAGES[k]) }, k === i ? t.step(k + 1) : String(k + 1))));
    $("view").replaceChildren(views[i]());
  }
  const fields = () => { spot.alley.value = S.alley; spot.area.value = S.area; };
  for (const k of ["alley", "area"]) {
    spot[k].addEventListener("input", e => { if (shared) return; S[k] = e.target.value; save(); });
    spot[k].addEventListener("change", e => { if (shared && Net.keeper) act(async () => { await put("info", "info", { alley: S.alley, area: S.area, price: S.price, [k]: e.target.value }); if (k === "alley") book(b => b.map(x => x.id === Net.id ? { ...x, name: S.alley } : x)); })(); });
  }
  document.querySelector("#bar .lang").append(...tongues(true)); document.querySelector("#bar .lang").addEventListener("change", flip); $("unzoom").addEventListener("click", () => $("zoom").close());
  document.addEventListener("click", e => { if (armed && e.target.id !== armed) { armed = false; draw(); } });
  addEventListener("hashchange", () => location.reload());
  // Photos saved by an older version were described differently and cannot be compared with new ones.
  async function renew() {
    busy = true; draw(); let k = 0; const out = [];
    try {
      await Vision.load(p => say(T().loading(p)));
      for (const c of S.cats) { say(T().reading(++k, S.cats.length)); const v = await Vision.read(await createImageBitmap(await (await fetch(c.src)).blob())); out.push({ emb: v.emb, box: v.box }); }
      S.cats.forEach((c, i) => Object.assign(c, out[i])); S.eye = EYE; busy = false; save(); draw(); say("");
    } catch (e) { console.error(e); busy = false; draw(); say(T().fail); }
  }
  async function boot() {
    if (!shared) { localise(); fields(); if (S.cats.length && S.eye !== EYE) renew(); else S.eye = EYE; draw(); if (await Net.ping() && !busy) { const a = document.activeElement; if (!a || a === document.body) draw(); } return; }
    S.feeders = []; $("view").replaceChildren(el("p", {}, T().opening)); $("bar").hidden = true;
    try { await Net.pull(apply); Net.on = true; } catch (e) { lost = T().e[e.message] ? e.message : "server"; return draw(); }
    if (joined() || Net.clinic) S.page = S.open ? "fund" : Net.clinic ? "home" : "cats"; fields(); draw(); watch();
  }
  boot();
}
