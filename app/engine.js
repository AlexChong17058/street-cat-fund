/* Groups cat entries from several feeders. Works on pairwise log-odds, not hard yes/no answers,
   so one wrong answer cannot wreck the count. Constants come from section 4 of notebook/street-cat-fund.ipynb;
   the wide low end comes from street-photo-test, where outdoor photos of one cat often look like two. */
(function (root) {
  const CAL = { a: 12.89, b: -7.55, answer: 2.2, point: 2.5, low: 8, high: 0, never: -60, stop: 6, odd: -6, gap: 1 };

  // Average-link merging on log-odds: join the best pair while its mean log-odds (plus shift) is above 0.
  function cluster(W, shift = 0) {
    const n = W.length, M = W.map(r => r.map(v => v + shift)), size = Array(n).fill(1);
    const G = W.map((_, i) => [i]), live = Array(n).fill(true);
    for (;;) {
      let best = 0, a = -1, b = -1;
      for (let i = 0; i < n; i++) if (live[i]) for (let j = i + 1; j < n; j++)
        if (live[j] && M[i][j] > best) { best = M[i][j]; a = i; b = j; }
      if (a < 0) break;
      for (let k = 0; k < n; k++) if (live[k] && k !== a && k !== b)
        M[a][k] = M[k][a] = (size[a] * M[a][k] + size[b] * M[b][k]) / (size[a] + size[b]);
      size[a] += size[b]; G[a].push(...G[b]); G[b] = []; live[b] = false;
    }
    return G.filter(g => g.length);
  }

  // items: [{emb: number[], feeder: string}]. Cats on one feeder's list are all different.
  function logOdds(items) {
    return items.map((x, i) => items.map((y, j) => {
      if (i === j) return 0;
      if (x.feeder === y.feeder) return CAL.never;
      let s = 0; for (let k = 0; k < x.emb.length; k++) s += x.emb[k] * y.emb[k];
      return CAL.a * s + CAL.b;
    }));
  }

  // How alike two photos are, whoever listed them. Used to question an after-surgery photo.
  const alike = (a, b) => CAL.a * a.reduce((s, v, k) => s + v * b[k], 0) + CAL.b;

  const key = (i, j) => Math.min(i, j) + "-" + Math.max(i, j);
  const mean = (W, A, B) => { let s = 0; for (const i of A) for (const j of B) s += W[i][j]; return s / (A.length * B.length); };

  // The most useful question is the one the model is least sure about.
  function next(W, asked) {
    const G = cluster(W); let best = null;
    for (let x = 0; x < G.length; x++) for (let z = x + 1; z < G.length; z++) {
      const v = mean(W, G[x], G[z]);
      if (v < -20 || (best && Math.abs(v) >= best.u)) continue;
      const p = []; for (const i of G[x]) for (const j of G[z]) p.push([W[i][j], i, j]);
      p.sort((q, r) => r[0] - q[0]);
      const hit = p.find(q => !asked.has(key(q[1], q[2])));
      if (hit) best = { u: Math.abs(v), i: hit[1], j: hit[2], A: G[x], B: G[z] };
    }
    for (const g of G) if (g.length > 1) for (const i of g) {
      const o = g.filter(j => j !== i), v = mean(W, [i], o);
      const j = o.reduce((m, k) => (W[i][k] < W[i][m] ? k : m), o[0]);
      if (!asked.has(key(i, j)) && (!best || Math.abs(v) < best.u)) best = { u: Math.abs(v), i, j, A: [i], B: o };
    }
    return best && best.u <= CAL.stop ? best : null;
  }

  // ans: true = same cat, false = different, null = not sure (changes nothing).
  function answer(W, asked, q, ans) {
    asked.add(key(q.i, q.j));
    if (ans === null) return;
    const d = ans ? CAL.answer : -CAL.answer;
    for (const i of q.A) for (const j of q.B) { W[i][j] += d; W[j][i] += d; }
  }

  // said: [[i, j, same]] in the order people answered. In the list itself a person's answer always beats the model.
  function estimate(W, said = []) {
    const H = said.length ? W.map(r => [...r]) : W;
    for (const [i, j, same] of said) H[i][j] = H[j][i] = same ? -CAL.never : CAL.never;
    const groups = cluster(H, CAL.point);
    const low = cluster(W, CAL.low).length, high = cluster(W, CAL.high).length;
    return { groups, count: groups.length, low: Math.min(low, groups.length), high: Math.max(high, groups.length) };
  }

  const api = { CAL, alike, cluster, logOdds, next, answer, estimate };
  if (typeof module !== "undefined") module.exports = api; else root.Engine = api;
})(typeof self !== "undefined" ? self : this);
