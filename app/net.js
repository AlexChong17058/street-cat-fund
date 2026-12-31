/* Talks to the shared-alley server (worker.js). Without that server the page still works on one device. */
const Net = (() => {
  const hex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
  let me = ""; try { me = localStorage.getItem("street-cat-me") || ""; if (!/^[a-f0-9]{32}$/.test(me)) localStorage.setItem("street-cat-me", me = hex()); } catch { me = me || hex(); }
  const hit = /^#a=([A-Za-z0-9_-]{22})(?:&c=([a-f0-9]{32}))?$/.exec(location.hash);
  const N = { on: false, id: hit ? hit[1] : "", keeper: false, clinic: false, token: hit && hit[2] || "", after: 0 };
  async function call(path, method = "GET", data) {
    let r; try { r = await fetch("api/" + path, { method, headers: { "x-key": me, ...(data && { "content-type": "application/json" }) }, body: data && JSON.stringify(data) }); } catch { throw Error("offline"); }
    let o; try { o = await r.json(); } catch { throw Error("offline"); }
    if (!r.ok) throw Error(o.error || "server"); return o;
  }
  // Time first, so everyone sorts lists the same way.
  N.newId = () => Date.now().toString(36).padStart(9, "0") + hex().slice(0, 9);
  N.ping = async () => { try { N.on = (await call("ping")).ok === 1; } catch { N.on = false; } return N.on; };
  N.create = async () => { N.id = (await call("alleys", "POST", {})).id; N.keeper = true; N.after = 0; return N.id; };
  N.send = (kind, key, body, photo) => call("a/" + N.id, "POST", { kind, key, body, photo });
  N.token32 = hex;
  N.clinicLink = token => N.link() + "&c=" + token;
  N.photo = key => `api/a/${N.id}/p/${key}`;
  N.link = () => location.href.split("#")[0] + "#a=" + N.id;
  N.wipe = () => call("a/" + N.id, "DELETE");
  let turn = Promise.resolve();
  // One update at a time, so no row is applied twice.
  N.pull = use => turn = turn.catch(() => {}).then(async () => { const r = await call(`a/${N.id}?after=${N.after}`); N.keeper = r.keeper; N.clinic = r.clinic; for (const x of r.rows) { use(x); N.after = x.seq; } return r.rows.length; });
  return N;
})();
