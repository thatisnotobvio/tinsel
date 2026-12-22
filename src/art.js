// Procedural illustration: every needle is a stroke, so trees stay crisp at any size.
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };


// Layered glass: a few simple rounded forms, each with a lit edge, a soft inner glow and a shadow on the layer below.
const TREES = {
  pine: { a: [150, 255, 206], b: [18, 196, 148], c: [0, 104, 122], rim: [225, 255, 244], trunk: ['#f0b27a', '#a85a35'] },
  ice: { a: [255, 255, 255], b: [196, 228, 255], c: [98, 142, 240], rim: [255, 255, 255], trunk: ['#cfe0f7', '#7f9fd0'] },
  mint: { a: [214, 255, 240], b: [92, 206, 190], c: [28, 122, 150], rim: [240, 255, 252], trunk: ['#f0b27a', '#a85a35'] }
};
function tierPath(g, cx, y0, y1, hw, k) { // soft-cornered cone with a gently bowed hem
  const r = Math.min(hw * .42, 13 * k), hem = hw * .1, H = y1 - y0, t = 5.5 * k, L = d => {
    g.quadraticCurveTo(cx + d * hw * .5, y0 + H * .52, cx + d * (hw - r * .55), y1 - r * 1.05); };
  g.beginPath(); g.moveTo(cx - t, y0 + t * .95); g.quadraticCurveTo(cx, y0 - t * .75, cx + t, y0 + t * .95); L(1);
  g.bezierCurveTo(cx + hw + r * .12, y1 - r * .25, cx + hw - r * .15, y1 + hem * .35, cx + hw - r * .95, y1 + hem * .5);
  g.quadraticCurveTo(cx, y1 + hem * 1.9, cx - hw + r * .95, y1 + hem * .5);
  g.bezierCurveTo(cx - hw + r * .15, y1 + hem * .35, cx - hw - r * .12, y1 - r * .25, cx - hw + r * .55, y1 - r * 1.05);
  g.quadraticCurveTo(cx - hw * .5, y0 + H * .52, cx - t, y0 + t * .95); g.closePath();
}
function makeTree(w, h, o = {}) {
  const S = o.scale || 3, c = mk(w * S, h * S), g = c.getContext('2d'), P = TREES[o.kind || 'pine'], k = h / 140, cx = w / 2, top = h * (o.star ? .075 : .03), foot = h * .1; g.scale(S, S);
  const tr = g.createLinearGradient(cx - 5 * k, 0, cx + 5 * k, 0); tr.addColorStop(0, P.trunk[0]); tr.addColorStop(1, P.trunk[1]); g.fillStyle = tr; g.beginPath(); g.roundRect(cx - 5 * k, h - foot - 8 * k, 10 * k, foot + 14 * k, 4 * k); g.fill();
  const n = o.tiers || 3, H = h - foot - top, T = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), y0 = top + H * (u * .46), y1 = top + H * (.38 + u * .57); T.push({ y0, y1, hw: w * (.25 + u * .215) }); }
  for (let i = n - 1; i >= 0; i--) { const { y0, y1, hw } = T[i], u = i / (n - 1), path = (d = 0) => tierPath(g, cx, y0 + d, y1 + d, hw, k);
    // shadow on the layer underneath
    if (i < n - 1) { g.save(); tierPath(g, cx, T[i + 1].y0, T[i + 1].y1, T[i + 1].hw, k); g.clip(); g.filter = `blur(${3.4 * k * S}px)`; g.fillStyle = css(mix(P.c, [0, 20, 90], .3), .6); path(4.5 * k); g.fill(); g.restore(); }
    g.save(); path(); g.clip();
    let f = g.createLinearGradient(cx - hw * .5, y0, cx + hw * .45, y1 + 4 * k); f.addColorStop(0, css(P.a, .97)); f.addColorStop(.42, css(P.b, .95)); f.addColorStop(1, css(P.c, .95)); g.fillStyle = f; g.fillRect(0, 0, w, h);
    // light gathering inside the glass, low and to the right
    f = g.createRadialGradient(cx + hw * .3, y1 + 1 * k, 0, cx + hw * .3, y1, hw * .95); f.addColorStop(0, css(mix(P.a, P.b, .25), .75)); f.addColorStop(1, css(P.b, 0)); g.fillStyle = f; g.fillRect(0, 0, w, h);
    if (o.glow) { f = g.createRadialGradient(cx, y1 - (y1 - y0) * .2, 0, cx, y1 - (y1 - y0) * .2, hw * .8); f.addColorStop(0, 'rgba(236,255,190,.3)'); f.addColorStop(1, 'rgba(200,255,190,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); }
    // broad soft sheen down the left face
    g.filter = `blur(${2.2 * k * S}px)`; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4.4 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 2 * k, y0 + 9 * k); g.quadraticCurveTo(cx - hw * .36, y0 + (y1 - y0) * .66, cx - hw * .68, y1 - 4 * k); g.stroke(); g.filter = 'none';
    // crisp lit edge
    f = g.createLinearGradient(cx - hw, y0, cx + hw, y1); f.addColorStop(0, css(P.rim, 1)); f.addColorStop(.45, css(P.rim, .35)); f.addColorStop(.62, css(P.rim, .12)); f.addColorStop(1, css(P.rim, .85)); g.strokeStyle = f; g.lineWidth = 2.3 * k; path(); g.stroke();
    g.restore(); }
  const spot = (i, u, v) => { const t = T[i], hem = t.hw * .13; return [cx + u * t.hw, t.y1 - (t.y1 - t.y0) * v + (1 - u * u) * hem * .7]; };
  const tone = { r: [[255, 176, 168], [250, 66, 84], [160, 12, 60]], y: [[255, 246, 200], [255, 190, 62], [222, 110, 20]], b: [[235, 250, 255], [120, 196, 255], [50, 104, 220]], p: [[255, 226, 246], [246, 138, 206], [164, 58, 170]] };
  if (o.balls) for (const [i, u, v, q, r] of [[2, -.6, .12, 'r', 6], [2, -.02, .13, 'y', 6.4], [2, .55, .2, 'b', 5.6], [1, -.38, .16, 'p', 5.4], [1, .36, .12, 'r', 5.6], [0, -.3, .14, 'b', 4.6], [0, .26, .3, 'y', 4.4]]) { const [x, y] = spot(i, u, v); orb(g, x, y, r * k, tone[q]); }
  const lights = o.lights ? [[2, -.84, .07], [2, -.32, .06], [2, .27, .05], [2, .82, .08], [2, -.3, .32], [2, .22, .33], [1, -.74, .08], [1, -.02, .06], [1, .68, .08], [1, .02, .34], [0, -.7, .09], [0, .05, .08], [0, .62, .1], [0, -.05, .5]].map(a => [...spot(...a), 0]) : [];
  return { c, w, h, lights, top: [cx, top + 1 * k], k };
}
function orb(g, x, y, r, [a, b, d], lit = 1) { // glass bead
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  let f = g.createLinearGradient(x - r * .5, y - r, x + r * .4, y + r); f.addColorStop(0, css(mix(b, a, .35))); f.addColorStop(.5, css(b)); f.addColorStop(1, css(d)); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  f = g.createRadialGradient(x + r * .25, y + r * .62, 0, x + r * .25, y + r * .6, r * 1.05); f.addColorStop(0, css(a, .95 * lit)); f.addColorStop(1, css(b, 0)); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r * .16; g.beginPath(); g.arc(x, y, r * .95, 0, 7); g.stroke(); g.restore();
  g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.ellipse(x - r * .28, y - r * .5, r * .36, r * .19, -.45, 0, 7); g.fill();
}
function star(g, x, y, r, glow) {
  g.save(); g.translate(x, y);
  const h = g.createRadialGradient(0, 0, 0, 0, 0, r * 3.2); h.addColorStop(0, `rgba(255,216,120,${.6 * glow})`); h.addColorStop(1, 'rgba(255,196,80,0)'); g.fillStyle = h; g.fillRect(-r * 4, -r * 4, r * 8, r * 8);
  const p = q => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = (i % 2 ? .56 : 1) * r * q; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); };
  g.lineJoin = 'round'; let f = g.createLinearGradient(-r * .5, -r, r * .5, r); f.addColorStop(0, '#fff3b8'); f.addColorStop(.5, '#ffc83d'); f.addColorStop(1, '#ff9420'); g.fillStyle = g.strokeStyle = f; g.lineWidth = r * .5; p(.82); g.fill(); g.stroke();
  f = g.createLinearGradient(0, -r, 0, r * .5); f.addColorStop(0, 'rgba(255,255,255,.95)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = g.strokeStyle = f; g.lineWidth = r * .16; p(.5); g.fill(); g.stroke(); g.restore();
}
function flakePath(g, r) { // six-arm crystal, stroked by the caller
  g.beginPath();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); g.moveTo(0, 0); g.lineTo(c * r, s * r);
    for (const [q, l] of [[.5, .3], [.76, .2]]) for (const d of [-1, 1]) { g.moveTo(c * r * q, s * r * q); g.lineTo(c * r * q + Math.cos(a + d * .95) * r * l, s * r * q + Math.sin(a + d * .95) * r * l); } }
}
function glowSprite(rgb, r = 32) { const c = mk(r * 2, r * 2), g = c.getContext('2d'), f = g.createRadialGradient(r, r, 0, r, r, r); f.addColorStop(0, css(rgb, .95)); f.addColorStop(.18, css(rgb, .5)); f.addColorStop(.5, css(rgb, .13)); f.addColorStop(1, css(rgb, 0)); g.fillStyle = f; g.fillRect(0, 0, r * 2, r * 2); return c; }
