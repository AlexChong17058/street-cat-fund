/* Shared alleys. Whoever has the link can take part; the phone that made the alley is its keeper.
   A phone proves who it is with a random key it made itself. Only the key's hash is stored. */
const LIMIT = { feeders: 6, cats: 40, perDay: 300, photo: 200000, keepDays: 120 };
const JPG = /^\/9j\/[A-Za-z0-9+/]+=*$/, ID = /^[a-z0-9]{8,24}$/, ALLEY = /^[A-Za-z0-9_-]{22}$/;
class Refuse extends Error { constructor(code, status = 409) { super(code); this.status = status; } }
const json = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const text = (s, max) => String(s ?? "").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, max);
const whole = (v, lo, hi) => { v = Math.round(+v); if (!(v >= lo && v <= hi)) throw new Refuse("bad", 400); return v; };
const need = (ok, code = "bad", status = 400) => { if (!ok) throw new Refuse(code, status); };
const b64url = b => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hash = req => digest(req.headers.get("x-key") || "");
async function digest(k) {
  need(/^[a-f0-9]{32}$/.test(k), "key", 401);
  return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(k))));
}
async function body(req) {
  need(+(req.headers.get("content-length") || 0) < LIMIT.photo + 20000, "big", 413);
  const s = await req.text(); need(s.length < LIMIT.photo + 20000, "big", 413);
  try { const o = JSON.parse(s); need(o && typeof o === "object"); return o; } catch { throw new Refuse("bad", 400); }
}

const CLOSED = "NOT EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND kind = 'open')";
const count = kind => `(SELECT COUNT(*) FROM items WHERE alley = ?1 AND kind = '${kind}')`;

async function write(db, alley, me, keeper, clinic, m) {
  const { kind, key } = m, b = m.body || {};
  need(typeof kind === "string" && typeof key === "string");
  // Each rule sits inside the INSERT itself, so two phones writing at once cannot both slip past it.
  const insert = (row, where, extra = []) => db.prepare(
    `INSERT INTO items (alley, kind, key, ref, n, owner, body) SELECT ?1, ?2, ?3, ?4, ${row.nSql || "?5"}, ?6, ?7 WHERE ${where}`)
    .bind(alley, kind, key, row.ref ?? null, row.n ?? null, me, JSON.stringify(row.body ?? {}), ...extra);
  const run = async (list, code) => {
    let r; try { r = await db.batch(list); } catch (e) { if (/UNIQUE/.test(e.message) && ["ans", "tick", "done", "skip"].includes(kind)) return; throw e; } // someone else just wrote the same thing
    need(r[kind === "done" ? 0 : r.length - 1].meta.changes > 0, code, 409); };
  const old = kind === "del" ? null : await db.prepare("SELECT owner FROM items WHERE alley = ? AND kind = ? AND key = ?").bind(alley, kind, key).first();
  const drop = db.prepare("DELETE FROM items WHERE alley = ? AND kind = ? AND key = ?").bind(alley, kind, key);

  if (kind === "info") {
    need(keeper, "keeper", 403); need(key === "info");
    const row = { body: { alley: text(b.alley, 60), area: text(b.area, 60), price: whole(b.price, 1, 1000) } };
    return run([drop, insert(row, "1")], "bad"); // the fund keeps the price it was opened with
  }
  // The keeper hands out one clinic link at a time. The first other phone to open it becomes the clinic, and the link is used up.
  if (kind === "cliniclink") { need(keeper, "keeper", 403); return db.prepare("UPDATE alleys SET clinic = ?, clinicby = NULL WHERE id = ?").bind(await digest(key), alley).run(); }
  if (kind === "clinic") {
    need(!keeper, "selfclinic", 403); const name = text(b.name, 40); need(name);
    const r = await db.prepare("UPDATE alleys SET clinicby = ?1, clinic = NULL WHERE id = ?2 AND clinic = ?3").bind(me, alley, await digest(key)).run(); need(r.meta.changes > 0, "used", 409);
    m = { ...m, key: "clinic" }; return db.batch([db.prepare("DELETE FROM items WHERE alley = ? AND kind = 'clinic'").bind(alley), db.prepare("INSERT INTO items (alley, kind, key, owner, body) VALUES (?, 'clinic', 'clinic', ?, ?)").bind(alley, me, JSON.stringify({ name }))]);
  }
  if (kind === "feeder") {
    need(ID.test(key)); const row = { body: { name: text(b.name, 30) } };
    if (old) { need(old.owner === me || keeper, "mine", 403); return db.prepare("UPDATE items SET body = ?, seq = (SELECT MAX(seq) + 1 FROM items) WHERE alley = ? AND kind = 'feeder' AND key = ?").bind(JSON.stringify(row.body), alley, key).run(); }
    return run([insert(row, `${CLOSED} AND ${count("feeder")} < ${LIMIT.feeders}`)], "full");
  }
  if (kind === "cat") {
    need(!old && ID.test(key) && ID.test(b.feeder || "") && [0, 1, 2].includes(b.found));
    need(b.box == null || Array.isArray(b.box) && b.box.length === 4 && b.box.every(v => typeof v === "number" && Math.abs(v) <= 20)); // where the cat is in the photo
    need(Array.isArray(b.emb) && b.emb.length === 100 && b.emb.every(v => typeof v === "number" && Math.abs(v) <= 1.001));
    need(typeof m.photo === "string" && m.photo.length <= LIMIT.photo && JPG.test(m.photo), "photo");
    const may = keeper ? "" : " AND owner = ?6";
    return run([
      db.prepare("DELETE FROM photos WHERE alley = ?1 AND key = ?2 AND NOT EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND kind = 'cat' AND key = ?2)").bind(alley, key),
      insert({ ref: b.feeder, body: { feeder: b.feeder, found: b.found, emb: b.emb, ...(b.box && { box: b.box }) } }, `${CLOSED} AND ${count("cat")} < ${LIMIT.cats} AND EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND kind = 'feeder' AND key = ?4${may})`),
      db.prepare("INSERT INTO photos (alley, key, data) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND kind = 'cat' AND key = ?2)").bind(alley, key, m.photo)], "full");
  }
  const catExists = p => `EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND kind = 'cat' AND key = ${p})`;
  if (kind === "ans") {
    need(ID.test(b.i || "") && ID.test(b.j || "") && b.i < b.j && key === b.i + "-" + b.j && [true, false, null].includes(b.v) && [b.i, b.j].includes(b.a));
    // The first answer to a pair stands, but "not sure" gives way to somebody who knows.
    if (old && b.v === null) return;
    return run([db.prepare(`DELETE FROM items WHERE alley = ?1 AND kind = 'ans' AND key = ?2 AND json_extract(body, '$.v') IS NULL AND ${CLOSED}`).bind(alley, key), insert({ body: { i: b.i, j: b.j, v: b.v, a: b.a } }, `${CLOSED} AND ${catExists("?8")} AND ${catExists("?9")}`, [b.i, b.j])], "locked");
  }
  if (kind === "edit") {
    need(!old && ID.test(key) && ["join", "apart"].includes(b.op) && ID.test(b.i || "") && ID.test(b.j || "") && b.i !== b.j);
    return run([insert({ body: { op: b.op, i: b.i, j: b.j } }, `${CLOSED} AND ${count("edit")} < 200 AND ${catExists("?8")} AND ${catExists("?9")}`, [b.i, b.j])], "locked");
  }
  if (kind === "tick") { need(ID.test(key)); if (old) return; return run([insert({}, `${CLOSED} AND ${catExists("?3")}`)], "locked"); }
  if (kind === "open") {
    need(keeper, "keeper", 403); need(key === "open" && !old, "locked", 409);
    need(Array.isArray(b.groups) && b.groups.length > 0 && b.groups.length <= LIMIT.cats && b.groups.every(g => Array.isArray(g) && g.length && g.every(c => ID.test(c))));
    const price = whole(b.price, 1, 1000), all = b.groups.flat(); need(new Set(all).size === all.length && all.length <= LIMIT.cats);
    const { results } = await db.prepare("SELECT key FROM items WHERE alley = ? AND kind = 'cat'").bind(alley).all();
    const have = new Set(results.map(r => r.key)); need(all.every(c => have.has(c)), "stale", 409);
    // The keeper vouches for the list they saw. If anyone changed it since, they must look again.
    return run([insert({ n: price * b.groups.length, body: { groups: b.groups, price } }, "NOT EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND seq > ?8 AND kind IN ('cat', 'ans', 'edit', 'tick', 'info', 'del'))", [whole(b.seq, 0, 1e15)])], "stale");
  }
  const goal = "((SELECT n FROM items WHERE alley = ?1 AND kind = 'open') - (SELECT COALESCE(SUM(n), 0) FROM items WHERE alley = ?1 AND kind = 'skip'))", raised = "(SELECT COALESCE(SUM(n), 0) FROM items WHERE alley = ?1 AND kind = 'pledge')";
  if (kind === "pledge") {
    need(!old && ID.test(key));
    return run([insert({ n: whole(b.amt, 1, 500), nSql: `MIN(?5, ${goal} - ${raised})`, body: { who: text(b.who, 30), tip: whole(b.tip ?? 0, 0, 100) } }, `${goal} > ${raised}`)], "reached");
  }
  if (kind === "monthly") {
    need(!old && ID.test(key));
    return run([insert({ body: { who: text(b.who, 30), amt: whole(b.amt, 5, 500), tip: whole(b.tip ?? 0, 0, 100) } }, `NOT ${CLOSED} AND ${count("monthly")} < 200`)], "locked");
  }
  if (kind === "done" || kind === "skip") {
    if (kind === "done") need(clinic, "clinic", 403); else need(keeper || clinic, "keeper", 403);
    need(/^\d{1,2}$/.test(key)); if (old) return;
    const o = await db.prepare("SELECT body FROM items WHERE alley = ? AND kind = 'open'").bind(alley).first(); need(o, "locked", 409);
    const { groups, price } = JSON.parse(o.body); need(+key < groups.length);
    const free = k => `NOT EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND kind = '${k}' AND key = ?3)`;
    if (kind === "skip") return run([insert({ n: price }, free("done"))], "locked"); // a repeat, already neutered or can't be caught: its share moves on
    need(typeof m.photo === "string" && m.photo.length <= LIMIT.photo && JPG.test(m.photo), "photo");
    return run([
      insert({ body: { at: Date.now() } }, `${raised} >= (${count("done")} + 1) * ?8 AND ${free("skip")}`, [price]),
      db.prepare("INSERT OR IGNORE INTO photos (alley, key, data) SELECT ?1, 'done-' || ?2, ?3 WHERE EXISTS (SELECT 1 FROM items WHERE alley = ?1 AND kind = 'done' AND key = ?2 AND owner = ?4)").bind(alley, key, m.photo, me)], "unfunded");
  }
  if (kind === "del") {
    const what = b.kind; need(["cat", "feeder", "ans", "edit", "tick", "open", "skip", "monthly"].includes(what) && key.length <= 60);
    const t = await db.prepare("SELECT owner FROM items WHERE alley = ? AND kind = ? AND key = ?").bind(alley, what, key).first(); if (!t) return;
    need(what === "open" ? keeper : what === "skip" ? keeper || clinic : what === "monthly" ? t.owner === me : what === "tick" || keeper || t.owner === me, "mine", 403);
    const guard = what === "open" ? `${count("pledge")} = 0` : what === "skip" || what === "monthly" ? "1" : CLOSED;
    const stone = db.prepare(`INSERT INTO items (alley, kind, key, owner, body) SELECT ?1, 'del', ?2, ?3, ?4 WHERE ${guard}`).bind(alley, what + ":" + key + ":" + crypto.randomUUID(), me, JSON.stringify({ kind: what, key }));
    const list = [stone];
    if (what === "cat" || what === "feeder") {
      const mine = what === "cat" ? "kind = 'cat' AND key = ?2" : "kind = 'cat' AND ref = ?2";
      list.push(db.prepare(`DELETE FROM photos WHERE alley = ?1 AND ${CLOSED} AND key IN (SELECT key FROM items WHERE alley = ?1 AND ${mine})`).bind(alley, key));
      if (what === "feeder") list.push(db.prepare(`DELETE FROM items WHERE alley = ?1 AND ${CLOSED} AND kind = 'cat' AND ref = ?2`).bind(alley, key));
    }
    if (what === "open") list.push(db.prepare(`DELETE FROM items WHERE alley = ?1 AND kind = 'skip' AND ${guard}`).bind(alley));
    list.push(db.prepare(`DELETE FROM items WHERE alley = ?1 AND kind = ?3 AND key = ?2 AND ${guard}`).bind(alley, key, what));
    return run(list, what === "open" ? "pledged" : "locked");
  }
  throw new Refuse("bad", 400);
}

const wipe = (db, where, ...v) => db.batch([
  db.prepare(`DELETE FROM photos WHERE alley IN (SELECT id FROM alleys WHERE ${where})`).bind(...v),
  db.prepare(`DELETE FROM items WHERE alley IN (SELECT id FROM alleys WHERE ${where})`).bind(...v),
  db.prepare(`DELETE FROM alleys WHERE ${where}`).bind(...v)]);

async function route(req, env) {
  const db = env.DB, url = new URL(req.url), p = url.pathname.split("/").slice(2), now = Date.now();
  if (p[0] === "ping") return json({ ok: 1 });
  if (p[0] === "alleys" && req.method === "POST") {
    const me = await hash(req), id = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const r = await db.prepare(`INSERT INTO alleys (id, owner, created, touched) SELECT ?1, ?2, ?3, ?3 WHERE (SELECT COUNT(*) FROM alleys WHERE created > ?3 - 86400000) < ${LIMIT.perDay}`).bind(id, me, now).run();
    need(r.meta.changes > 0, "busy", 429); return json({ id });
  }
  need(p[0] === "a" && ALLEY.test(p[1] || ""), "gone", 404);
  if (p[2] === "p" && req.method === "GET") {
    const r = await db.prepare("SELECT data FROM photos WHERE alley = ? AND key = ?").bind(p[1], p[3] || "").first(); need(r, "gone", 404);
    return new Response(Uint8Array.from(atob(r.data), c => c.charCodeAt(0)), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=86400, immutable", "x-content-type-options": "nosniff" } });
  }
  const me = await hash(req), a = await db.prepare("SELECT owner, clinicby FROM alleys WHERE id = ?").bind(p[1]).first(); need(a, "gone", 404);
  const keeper = a.owner === me, clinic = a.clinicby === me;
  if (req.method === "POST") {
    await write(db, p[1], me, keeper, clinic, await body(req));
    await db.prepare("UPDATE alleys SET touched = ? WHERE id = ?").bind(now, p[1]).run(); return json({ ok: 1 });
  }
  if (req.method === "DELETE") { need(keeper, "keeper", 403); await wipe(db, "id = ?", p[1]); return json({ ok: 1 }); }
  need(req.method === "GET", "bad", 405);
  const { results } = await db.prepare("SELECT seq, kind, key, n, owner, body FROM items WHERE alley = ? AND seq > ? ORDER BY seq").bind(p[1], Math.max(0, parseInt(url.searchParams.get("after")) || 0)).all();
  return json({ keeper, clinic, rows: results.map(r => ({ seq: r.seq, kind: r.kind, key: r.key, n: r.n, mine: r.owner === me, body: JSON.parse(r.body) })) });
}

export default {
  async fetch(req, env) {
    try { return await route(req, env); }
    catch (e) { if (e instanceof Refuse) return json({ error: e.message }, e.status); console.error(e); return json({ error: "server" }, 500); }
  },
  scheduled: (_, env) => wipe(env.DB, "touched < ?", Date.now() - LIMIT.keepDays * 86400000)
};
