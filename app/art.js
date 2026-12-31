/* All drawings are made here as SVG, so there are no image licences to track. */
const Art = (() => {
  const INK = "#2b211c";
  const COATS = [
    { c: "#f2963a", b: "#fff3e2", k: "#c96a17", p: "tabby" }, { c: "#4a4543", b: "#ffffff", k: "#2e2a29", p: "tux" },
    { c: "#fffaf2", b: "#ffffff", k: "#f2963a", p: "calico" }, { c: "#a9a39b", b: "#f4f1ec", k: "#6f6962", p: "tabby" },
    { c: "#f4dcb6", b: "#fffaf0", k: "#7a5236", p: "point" }, { c: "#8a6446", b: "#f3e2cd", k: "#553a26", p: "tabby" },
    { c: "#fffaf2", b: "#ffffff", k: "#4a4543", p: "calico" }, { c: "#5b6670", b: "#dfe5ea", k: "#3f484f", p: "plain" }
  ];
  const eye = (x, y, mood) => mood === "happy" ? `<path d="M${x - 6} ${y + 2}q6 -8 12 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
    : `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="5.4" ry="6.8" fill="${INK}"/><circle cx="${x + 2}" cy="${y - 2.6}" r="2" fill="#fff"/></g>`;
  function cat({ coat = 0, mood = "look", tip = false, scarf = "", cls = "" } = {}) {
    const { c, b, k, p } = COATS[coat % COATS.length], dark = p === "point" ? k : c;
    const right = tip ? "M66 25L80 12L87 15L92 44Z" : "M64 26L83 9Q88 5 90 11L92 44Z";
    const marks = p === "tabby" ? `<path d="M60 19v12M50 21l2 10M70 21l-2 10M27 47l9 2M28 56l8 0M93 47l-9 2M92 56l-8 0M36 100l10 3M35 112l10 2M84 100l-10 3M85 112l-10 2" stroke="${k}" stroke-width="4" stroke-linecap="round" fill="none"/>`
      : p === "calico" ? `<path d="M60 18C80 17 95 30 95 48C84 50 68 44 60 18Z" fill="${k}"/><path d="M30 34C36 24 46 18 54 18C54 30 44 40 28 42Z" fill="${k === "#f2963a" ? "#4a4543" : k}"/><path d="M80 90C90 100 89 116 86 124C76 118 74 100 80 90Z" fill="${k}"/>`
      : p === "point" ? `<ellipse cx="60" cy="56" rx="19" ry="17" fill="${k}" opacity=".55"/>` : "";
    return `<svg class="cat-art ${cls}" viewBox="0 0 124 142" aria-hidden="true"><path class="tail" d="M84 126C116 128 118 98 107 86" fill="none" stroke="${dark}" stroke-width="12" stroke-linecap="round"/>
<path d="M32 134C24 100 38 76 60 76C82 76 96 100 88 134Q60 142 32 134Z" fill="${c}"/><path d="M28 44L30 11Q32 5 37 9L56 26Z" fill="${dark}"/><path d="${right}" fill="${dark}"/><path d="M34 33L36 18L46 27Z" fill="#f4a9a0"/>${tip ? "" : '<path d="M86 33L84 18L74 27Z" fill="#f4a9a0"/>'}
<ellipse cx="60" cy="48" rx="37" ry="31" fill="${c}"/>${marks}<ellipse cx="60" cy="112" rx="15" ry="20" fill="${b}"/><ellipse cx="47" cy="133" rx="11" ry="7" fill="${b}"/><ellipse cx="73" cy="133" rx="11" ry="7" fill="${b}"/>
<ellipse cx="53" cy="61" rx="10" ry="8" fill="${b}"/><ellipse cx="67" cy="61" rx="10" ry="8" fill="${b}"/>${p === "tux" || p === "plain" ? "" : ""}
${eye(44, 47, mood)}${eye(76, 47, mood)}<circle cx="33" cy="60" r="5" fill="#f58f86" opacity=".55"/><circle cx="87" cy="60" r="5" fill="#f58f86" opacity=".55"/>
<path d="M56 54h8l-4 5Z" fill="#e0706a"/><path d="M60 59v3M60 62q-4 5 -8 1M60 62q4 5 8 1" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M36 58l-17 -3M36 63l-16 3M84 58l17 -3M84 63l16 3" stroke="${INK}" stroke-width="1.4" opacity=".5"/>
${scarf ? `<path d="M34 77Q60 92 86 77L85 86Q60 101 35 86Z" fill="${scarf}"/><path d="M72 88l12 18l-14 -2Z" fill="${scarf}"/>` : ""}</svg>`;
  }
  const paw = (cls = "") => `<svg class="paw ${cls}" viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="10" ry="8.5"/><ellipse cx="7.5" cy="18" rx="4" ry="5.4"/><ellipse cx="15.5" cy="10" rx="4" ry="5.6"/><ellipse cx="24.5" cy="10" rx="4" ry="5.6"/><ellipse cx="32.5" cy="18" rx="4" ry="5.4"/></svg>`;
  function street() {
    const H = [["#e9756b", "#fff1dc"], ["#2f8f93", "#ffe9b8"], ["#fbd27a", "#8c4a2a"], ["#8fbfd6", "#fff6e6"], ["#f0a9a2", "#7a3f38"], ["#5aa58a", "#fff1d0"]];
    const shop = ([w, t], i) => { const x = i * 200, win = a => `<path d="M${x + a} 128v-34q16 -22 32 0v34Z" fill="#23474a"/><path d="M${x + a + 16} 84v44M${x + a} 108h32" stroke="${t}" stroke-width="3"/>`;
      return `<rect x="${x}" y="52" width="200" height="240" fill="${w}"/><path d="M${x + 60} 52q40 -38 80 0Z" fill="${w}"/><rect x="${x}" y="48" width="200" height="10" fill="${t}"/>${win(24)}${win(84)}${win(144)}<rect x="${x}" y="146" width="200" height="8" fill="${t}"/><path d="M${x + 6} 164h188l10 24h-208Z" fill="${i % 2 ? "#e9756b" : "#0c5a63"}"/><path d="M${x + 38} 164h32l2 24h-36ZM${x + 102} 164h32l6 24h-36Z" fill="#fff3e2"/><rect x="${x + 22}" y="188" width="156" height="104" fill="#3b2a22" opacity=".82"/><rect x="${x + 8}" y="188" width="14" height="104" fill="${t}"/><rect x="${x + 178}" y="188" width="14" height="104" fill="${t}"/><circle cx="${x + 60}" cy="206" r="9" fill="#ffd25e"/><circle cx="${x + 140}" cy="206" r="9" fill="#ffd25e"/>`; };
    return `<svg class="street" viewBox="0 0 1200 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="980" cy="42" r="34" fill="#fff0c2"/>${H.map(shop).join("")}<rect y="288" width="1200" height="42" fill="#7b6558"/><rect y="288" width="1200" height="8" fill="#a28a7a"/></svg>`;
  }
  return { cat, paw, street, coats: COATS.length };
})();
