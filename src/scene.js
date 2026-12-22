const $ = s => document.querySelector(s), T = window.tinsel, stage = $('#stage'), fx = $('#fx'), back = $('#back'), gf = fx.getContext('2d'), gb = back.getContext('2d');
let g = gb;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HUES = [[255, 190, 70], [255, 84, 98], [70, 224, 176], [112, 184, 255], [240, 134, 220]], GLOW = HUES.map(h => glowSprite(h)), WARM = glowSprite([255, 206, 130], 20);
let base = 0, stand = false, W = 0, H = 0, bar = 48, E = 150, ground = 0, hasEdge = true, dpr = 1, snowOn = true, running = false, phase = 0, dir = 1, t = 0, last = 0;
let cur = null, vx = 0, vy = 0, prev = null, ropes = [], posts = [], flakes = [], puffs = [], cap, trees = [], C = {}, man, mp = { x: 0, y: 0 }, wave = 0, blink = 2, snowA = 1, look = [0, 0];

const dot = (() => { const c = mk(32, 32), q = c.getContext('2d'), f = q.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(.45, 'rgba(255,255,255,.92)'); f.addColorStop(.75, 'rgba(190,216,238,.35)'); f.addColorStop(1, 'rgba(170,200,230,0)'); q.fillStyle = f; q.fillRect(0, 0, 32, 32); return c; })();
const crystal = (() => { const c = mk(64, 64), q = c.getContext('2d'); q.translate(32, 32); q.lineCap = 'round'; flakePath(q, 27); q.strokeStyle = 'rgba(120,165,205,.55)'; q.lineWidth = 8; q.stroke(); q.strokeStyle = '#fff'; q.lineWidth = 5; q.stroke(); return c; })();
(() => { let d = ''; const f = { beginPath() {}, moveTo(x, y) { d += `M${(24 + x).toFixed(1)} ${(24 + y).toFixed(1)}`; }, lineTo(x, y) { d += `L${(24 + x).toFixed(1)} ${(24 + y).toFixed(1)}`; } }; flakePath(f, 12); $('#arms').setAttribute('d', d); })();

function mound(w, h) { // one smooth drift with a cool underside
  const c = mk(w * 3, h * 3), q = c.getContext('2d'); q.scale(3, 3);
  const hill = (y, a, b) => { q.beginPath(); q.moveTo(0, h + 1); q.bezierCurveTo(w * a, h, w * (a + .08), y, w * b, y); q.bezierCurveTo(w * (b + .24), y, w * .84, h, w, h + 1); q.closePath(); };
  hill(4, .3, .66); q.fillStyle = '#b9d2f4'; q.fill(); hill(1.5, .1, .4); const f = q.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff'); f.addColorStop(.55, '#eaf3ff'); f.addColorStop(1, '#b4cdf2'); q.fillStyle = f; q.fill();
  c.style.width = w + 'px'; c.style.height = h + 'px'; return c;
}
function place(el, c, x, w, h, b = 0) { c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.left = x - w / 2 + 'px'; c.style.bottom = b + 'px'; el.append(c); }

function build(L) {
  W = L.w; H = L.h; bar = L.bar; hasEdge = L.edge; ground = H; E = H - Math.min(bar, 72);
  dpr = Math.min(2, devicePixelRatio || 1); stage.style.width = W + 'px'; stage.style.height = H + 'px';
  for (const c of [fx, back]) { c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; }
  const s = Math.max(.82, Math.min(1.12, W / 1800)), up0 = H - E; // scene scale, bar height used
  stand = L.docked && W < (L.mac ? 1300 : 1500); hasEdge = L.edge || stand; base = stand ? E + 2 : H; const up = stand ? 34 : up0; // small screens: stand on the taskbar so no app icon is covered
  for (const id of ['#left', '#right']) $(id).style.bottom = H - base + 'px';
  const lx = L.mac ? 62 * s : Math.min(205, W * .125), rx = L.mac ? W - 112 * s : W - Math.max(404, W * .212);
  const left = $('#left'), right = $('#right'); left.innerHTML = right.innerHTML = ''; trees = [];
  const plant = (el, name, x, w, h, o) => { const tr = makeTree(w, h, { ...o, scale: 2 * dpr }); place(el, tr.c, x, w, h, 5); trees.push({ ...tr, x, name, o }); };
  const tall = up + 84 * s;
  plant(left, 'left', lx, 84 * s, tall * .86, { kind: 'ice' });
  plant(right, 'right', rx + 52 * s, 82 * s, tall * .84, { kind: 'ice' });
  plant(right, 'right', rx - 14 * s, 104 * s, tall, { kind: 'pine', balls: 1, lights: 1, glow: 1, star: 1 });
  const mh = (up + 68 * s), mw = mh * 220 / 270, mx = lx + 66 * s; man = $('#man').content.cloneNode(true).firstElementChild; place(left, man, mx, mw, mh, 3);
  place(left, mound(190 * s, 15, 3), lx + 34 * s, 190 * s, 15); place(right, mound(196 * s, 15, 8), rx + 12 * s, 196 * s, 15);
  C = { left: { el: left, x0: lx - 46 * s, x1: mx + 44 * s, a: 1, s: 0 }, right: { el: right, x0: rx - 70 * s, x1: rx + 96 * s, a: 1, s: 0 } }; mp = { x: mx, y: base - mh * .56 };

  // buttons at the foot of the decorated tree; lifted clear of the taskbar on narrow screens
  const tight = L.docked && (L.mac || W < 1700), by = tight ? E - 40 : H - up0 / 2 - 19, bx = rx - 82 * s;
  Object.assign($('#snow').style, { left: bx - 19 + 'px', top: by + 'px' }); Object.assign($('#shut').style, { left: bx - 48 + 'px', top: by + 8 + 'px' });
  T && T.send('hits', [$('#snow'), $('#shut')].map(b => ({ x: b.offsetLeft - 4, y: b.offsetTop - 4, w: b.offsetWidth + 8, h: b.offsetHeight + 8 })));

  posts = [{ x: Math.max(mx + 84 * s, Math.min(W * .29, W * .5 - 330)) }, { x: Math.min(bx - 72, Math.max(W * .705, W * .5 + 330)) }].map(p => ({ x: p.x, y: E - 54 * s, a: 1 }));
  const Py = posts[0].y + 5; ropes = [rope(-14, E - 34 * s, posts[0].x, Py, 24), rope(posts[0].x, Py, posts[1].x, Py, 40 * s), rope(posts[1].x, Py, W + 14, E - 34 * s, 24)];
  cap = new Float32Array(Math.ceil(W / 4) + 1); const R = rng(9); for (let i = 0; i < cap.length; i++) cap[i] = 3.4 + Math.sin(i * .05) * 1.2 + Math.sin(i * .017 + 2) * 1.6 + R() * .5;
  flakes = []; const n = Math.round(W / 11); for (let i = 0; i < n; i++) flakes.push(spawn({}, true));
}
function rope(x0, y0, x1, y1, sag) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(6, Math.round(len / 17)), P = [];
  for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + sag * 4 * u * (1 - u); P.push({ x, y, px: x, py: y, fix: i === 0 || i === n, hx: x, hy: y, a: 0, va: 0 }); }
  const bulbs = []; for (let i = 2, k = 0; i < n - 1; i += 3, k++) bulbs.push({ i, k, flake: k % 4 === 2, h: [0, 1, 3, 2, 4, 0, 1, 3][k % 8], tw: Math.random() * 9 });
  return { P, bulbs };
}
function spawn(f, any) {
  const z = Math.random(); f.z = z; f.x = Math.random() * W; f.y = any ? Math.random() * E : -8 - Math.random() * 30; f.r = 1 + z * z * 2.5; f.vx = 0; f.vy = 14 + z * 26; f.w = Math.random() * 6; f.big = z > .86; f.rot = Math.random() * 6; f.live = any || snowOn; f.a = .45 + z * .55; return f;
}
const puff = (x, y, vx, vy, r) => puffs.length < 260 && puffs.push({ x, y, vx, vy, r, l: 1 });

function step(d) {
  t += d;
  phase = Math.max(0, Math.min(1.6, phase + dir * d * (dir > 0 ? 1 : 2.4)));
  if (dir < 0 && phase === 0) { running = false; T && T.send('closed'); return; }
  if (cur && prev) { vx += ((cur.x - prev.x) / d - vx) * .35; vy += ((cur.y - prev.y) / d - vy) * .35; } else vx = vy = 0; prev = cur && { ...cur };
  const sp = Math.min(1400, Math.hypot(vx, vy)), wind = Math.sin(t * .23) * 9 + Math.sin(t * .61) * 5, live = snowOn && cur;
  // lights sway in the breeze and swing when brushed
  for (const r of ropes) {
    for (const p of r.P) { if (p.fix) continue; let ax = (p.hx - p.x) * 34 + wind * .5, ay = (p.hy - p.y) * 34 + Math.sin(t * 1.3 + p.hx * .012) * 5;
      if (cur) { const q = Math.hypot(p.x - cur.x, p.y - cur.y); if (q < 46) { const f = (1 - q / 46); ax += vx * f * 3; ay += vy * f * 3; } }
      const ux = (p.x - p.px) / d * .965, uy = (p.y - p.py) / d * .965; p.px = p.x; p.py = p.y; p.x += (Math.max(-500, Math.min(500, ux + ax * d))) * d; p.y += (Math.max(-500, Math.min(500, uy + ay * d))) * d; }
    for (let i = 1; i < r.P.length - 1; i++) { const p = r.P[i]; p.va += (-p.a * 60 - p.va * 2.6 + (p.x - p.px) / d * -.9 + wind * .1) * d; p.a = Math.max(-1.1, Math.min(1.1, p.a + p.va * d)); }
  }
  // snow
  snowA = Math.max(0, Math.min(1, snowA + (snowOn ? d : -d / 1.1)));
  for (const f of flakes) { if (!snowA) f.live = false; if (!f.live) { if (snowOn) spawn(f, true); continue; }
    if (live) { const dx = f.x - cur.x, dy = f.y - cur.y, q = Math.hypot(dx, dy) || 1; if (q < 105) { const k = (1 - q / 105) ** 2; f.vx += (dx / q * 520 + vx * 1.9 - dy / q * sp * .5) * k * d; f.vy += (dy / q * 420 + vy * 1.5 + dx / q * sp * .5) * k * d; } }
    const tx = wind * (.5 + f.z) + Math.sin(t * 1.1 + f.w) * 9, ty = 14 + f.z * 26, dr = 1 - Math.exp(-1.7 * d); f.vx += (tx - f.vx) * dr; f.vy += (ty - f.vy) * dr;
    f.x += f.vx * d; f.y += f.vy * d; f.rot += d * (.4 + f.z) + f.vx * d * .02; if (f.x < -10) f.x = W + 8; if (f.x > W + 10) f.x = -8;
    const fl = hasEdge ? E - cap[Math.max(0, Math.min(cap.length - 1, f.x / 4 | 0))] : H;
    if (f.y > fl) { if (hasEdge) { const i = f.x / 4 | 0; for (let j = -3; j <= 3; j++) if (cap[i + j] !== undefined) cap[i + j] = Math.min(8.5, cap[i + j] + f.r * .05 * (1 - Math.abs(j) / 4)); } if (snowOn) spawn(f); else f.live = false; } }
  if (live && hasEdge) { const dy = Math.abs(cur.y - E + 4); if (dy < 16 && sp > 40) { const i0 = cur.x / 4 | 0; for (let j = -5; j <= 5; j++) { const i = i0 + j; if (cap[i] > .8) { const cut = Math.min(cap[i] - .6, cap[i] * (1 - Math.abs(j) / 6) * .5); cap[i] -= cut; if (cut > .7) puff(i * 4, E - 4, vx * (.15 + Math.random() * .25) + (Math.random() - .5) * 60, -40 - Math.random() * 90, 1 + Math.random() * 1.8); } } } }
  if (live && sp > 260 && Math.random() < .5) puff(cur.x + (Math.random() - .5) * 14, cur.y + (Math.random() - .5) * 14, vx * .12, vy * .1 - 10, .8 + Math.random() * 1.6);
  puffs = puffs.filter(p => { p.vy += 150 * d; p.vx *= 1 - d; p.x += p.vx * d; p.y += p.vy * d; p.l -= d * 1.15; return p.l > 0 && p.y < H; });
  // characters step aside for whatever is under the cursor on the taskbar
  for (const k in C) { const c = C[k], over = cur && !stand && cur.y > E - 4 && cur.x > c.x0 && cur.x < c.x1; c.a += ((over ? .16 : 1) - c.a) * Math.min(1, d * 9); const p = Math.max(0, Math.min(1, (phase - (k === 'left' ? 0 : .12)) / .75)); c.p = p; const e = p === 1 ? 1 : 1 - Math.pow(1 - p, 3) * Math.cos(p * 5); c.el.style.opacity = c.a; c.el.style.transform = `translateY(${((1 - e) * (H + 10)).toFixed(2)}px)`; }
  for (const p of posts) p.a += ((cur && !stand && cur.y > E && Math.abs(cur.x - p.x) < 22 ? .16 : 1) - p.a) * Math.min(1, d * 9);
  if (!calm) trees.forEach((r, i) => { const push = cur && Math.abs(cur.x - r.x) < 60 && cur.y > E - 90 ? vx * .004 : 0; r.v = (r.v || 0) + (-(r.k2 || 0) * 40 - (r.v || 0) * 3 + push * 26 + wind * .06) * d; r.k2 = Math.max(-5, Math.min(5, (r.k2 || 0) + r.v * d)); r.c.style.transform = `skewX(${(-r.k2 - Math.sin(t * .9 + i) * .35).toFixed(2)}deg)`; });
  // snowman
  const near = cur && Math.hypot(cur.x - mp.x, cur.y - mp.y) < 120; wave += ((near ? 1 : 0) - wave) * Math.min(1, d * 6); blink -= d; if (blink < -.16) blink = 2 + Math.random() * 4;
  const lx = cur ? Math.max(-1, Math.min(1, (cur.x - mp.x) / 260)) : Math.sin(t * .3) * .4, ly = cur ? Math.max(-1, Math.min(1, (cur.y - mp.y) / 120)) : 0; look[0] += (lx - look[0]) * Math.min(1, d * 5); look[1] += (ly - look[1]) * Math.min(1, d * 5);
  const q = s => man.querySelector(s), b = Math.sin(t * 1.7), set = (s, v) => q(s).setAttribute('transform', v);
  man.style.transform = `scale(${1 - b * .006},${1 + b * .01})`;
  set('#head', `rotate(${(look[0] * 5 + b * .8 + Math.sin(t * 9) * wave * 1.4).toFixed(2)} 112 156)`); set('#face', `translate(${(look[0] * 8).toFixed(2)} ${(look[1] * 4).toFixed(2)})`);
  set('#eyes', `translate(0 113) scale(1 ${blink < 0 ? .12 : 1}) translate(0 -113)`); set('#tail', `rotate(${(Math.sin(t * 1.7 - .8) * 1.6 - look[0] * 4 + Math.sin(t * 9 - 1) * wave * 3).toFixed(2)} 130 40)`);
  set('#armR', `rotate(${(b * 2 - wave * 10 + Math.sin(t * 11) * 15 * wave).toFixed(2)} 168 190)`); set('#armL', `rotate(${(-b * 2).toFixed(2)} 56 190)`); set('#scarf', `rotate(${(-wind * .35 + b).toFixed(2)} 146 166)`);
  const ui = Math.max(0, Math.min(1, (phase - .7) / .4)), hot = cur && Math.abs(cur.x - $('#snow').offsetLeft) < 260; $('#snow').style.opacity = ui; $('#shut').style.opacity = ui * (hot ? 1 : .72);
}
function draw() {
  for (const c of [gf, gb]) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); } g = gb; const vis = Math.min(1, phase / .5);
  // snow resting on the taskbar edge
  if (hasEdge) { g.globalAlpha = vis; g.beginPath(); g.moveTo(0, E + 1.6); for (let i = 0; i < cap.length; i++) g.lineTo(i * 4, E - (cap[i] + (cap[i - 1] ?? cap[i]) + (cap[i + 1] ?? cap[i])) / 3 * vis); g.lineTo(W, E + 1.6);
    for (let x = W; x > 0; x -= 6) { const i = x / 4 | 0; g.lineTo(x, E + 1 + Math.max(0, Math.sin(x * .045) + Math.sin(x * .019 + 1)) * Math.min(1, cap[i] / 5) * 2.6); } g.closePath();
    const f = g.createLinearGradient(0, E - 8, 0, E + 6); f.addColorStop(0, '#fff'); f.addColorStop(.5, '#edf4ff'); f.addColorStop(1, '#a9c4ee'); g.fillStyle = f; g.fill(); }
  // posts
  for (const p of posts) { const e = 1 - Math.pow(1 - Math.min(1, phase / .6), 3), y = p.y + (1 - e) * (H - p.y + 20), w = 3; g.globalAlpha = p.a;
    let s = g.createLinearGradient(p.x - w, 0, p.x + w, 0); s.addColorStop(0, '#ffffff'); s.addColorStop(.35, '#dbe8fb'); s.addColorStop(.8, '#8fb0e2'); s.addColorStop(1, '#c9dcf8'); g.fillStyle = s; g.beginPath(); g.roundRect(p.x - w, y, w * 2, Math.max(0, base - y + (stand ? 0 : 6)), 3); g.fill();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.a * .55 * Math.min(1, phase); g.drawImage(WARM, p.x - 19, y - 24, 38, 38); g.globalCompositeOperation = 'source-over'; g.globalAlpha = p.a;
    orb(g, p.x, y - 5, 7, [[255, 250, 220], [255, 205, 96], [246, 140, 40]]);
    s = g.createLinearGradient(0, base - 6, 0, base); s.addColorStop(0, '#fff'); s.addColorStop(1, '#bcd3f4'); g.fillStyle = s; g.beginPath(); g.ellipse(p.x, base + 1, 18, 6.5, 0, Math.PI, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  // string lights
  g.globalAlpha = Math.min(1, phase / .4); const lift = (1 - Math.min(1, phase / .5)) ** 2 * 60;
  g.save(); g.translate(0, lift);
  const line = (P, c, w, o) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(P[0].x, P[0].y + o); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i].x, P[i].y + o, (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2 + o); const z = P[P.length - 1]; g.lineTo(z.x, z.y + o); g.stroke(); };
  g.lineCap = 'round';
  for (const r of ropes) { line(r.P, '#33486f', 1.9, 0); line(r.P, 'rgba(214,230,255,.75)', .7, -.5);
    for (const b of r.bulbs) { const p = r.P[b.i], near = cur ? Math.max(0, 1 - Math.hypot(p.x - cur.x, p.y + 10 - cur.y) / 130) : 0, on = phase > .55 + (p.hx / W) * .75, l = on ? Math.min(1, .78 + .22 * Math.sin(t * 1.4 + b.tw) + near * .5) : .06;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a);
      if (b.flake) { g.strokeStyle = '#a9c0e6'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 7); g.stroke(); g.translate(0, 14); g.rotate(Math.sin(t * .7 + b.tw) * .4); g.drawImage(crystal, -8.5, -8.5, 17, 17); }
      else { const c = HUES[b.h]; g.globalCompositeOperation = 'lighter'; const a = g.globalAlpha; g.globalAlpha = a * l * .85; const R = 23 + near * 10; g.drawImage(GLOW[b.h], -R, 12 - R, R * 2, R * 2); g.globalAlpha = a; g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#d9e4f5'; g.beginPath(); g.roundRect(-2.1, -.8, 4.2, 5, 1.6); g.fill(); g.fillStyle = 'rgba(60,84,130,.45)'; g.fillRect(.5, 0, 1.4, 4);
        orb(g, 0, 10.4, 7, [mix(c, [255, 255, 255], .35 + l * .5), mix(mix(c, [70, 60, 150], .14), c, l), mix(c, [60, 10, 90], .42 - l * .2)], l); }
      g.restore(); } }
  g.restore();
  g = gf;
  // tree lights and star
  for (const r of trees) { const c = C[r.name], up = (c.p === 1 ? 1 : 0) * c.a; if (!up) continue; const bx = r.x - r.w / 2, by = base - 5 - r.h, k = Math.tan((r.k2 || 0) * Math.PI / 180);
    r.lights.forEach((l, i) => { const on = phase > 1 + i * .015 ? .55 + .45 * Math.sin(t * (1.1 + i % 5 * .23) + i * 2.1) : 0; if (on <= 0) return; const x = bx + l[0] + (r.h - l[1]) * k, y = by + l[1]; g.globalCompositeOperation = 'lighter'; g.globalAlpha = on * up; g.drawImage(WARM, x - 9, y - 9, 18, 18); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(x, y, 1.35, 0, 7); g.fill(); });
    if (r.o.star) { g.globalAlpha = up; star(g, bx + r.top[0] + (r.h - r.top[1]) * k, by + r.top[1], 9 * r.k, phase > 1.2 ? .8 + .2 * Math.sin(t * 2) : .1); } }
  for (const f of flakes) if (f.live) { g.globalAlpha = f.a * snowA * vis * Math.min(1, (f.y + 8) / 26); if (f.big) { const r = f.r * 1.75; g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.drawImage(crystal, -r, -r, r * 2, r * 2); g.restore(); } else g.drawImage(dot, f.x - f.r * 1.3, f.y - f.r * 1.3, f.r * 2.6, f.r * 2.6); }
  for (const p of puffs) { g.globalAlpha = Math.min(1, p.l * 1.4); g.drawImage(dot, p.x - p.r * 1.3, p.y - p.r * 1.3, p.r * 2.6, p.r * 2.6); }
  g.globalAlpha = 1;
}
function loop(n) {
  if (!running) return; requestAnimationFrame(loop);
  const gap = cur || phase < 1.6 ? 15 : 30; if (n - last < gap) return; // half speed when nobody is near, to save battery
  const d = Math.min(.04, (n - last) / 1000); last = n; step(d); if (running) draw();
}
function start() { dir = 1; phase = 0; if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
function setSnow(v) { snowOn = v; $('#snow').setAttribute('aria-pressed', v); }
const tip = $('#tip'), say = (b, m) => { b.onmouseenter = () => { tip.textContent = m(); tip.style.left = b.offsetLeft + b.offsetWidth / 2 + 'px'; tip.style.top = b.offsetTop - 30 + 'px'; tip.classList.add('show'); }; b.onmouseleave = () => tip.classList.remove('show'); };
say($('#snow'), () => snowOn ? 'Turn snow off' : 'Turn snow on'); say($('#shut'), () => 'Hide decorations');
$('#snow').onclick = () => { setSnow(!snowOn); tip.textContent = snowOn ? 'Turn snow off' : 'Turn snow on'; if (snowOn) for (let i = 0; i < 26; i++) puff($('#snow').offsetLeft + 19, $('#snow').offsetTop + 10, (Math.random() - .5) * 220, -60 - Math.random() * 130, 1 + Math.random() * 2); T && T.send('snow', snowOn); };
$('#shut').onclick = () => { tip.classList.remove('show'); dir = -1; phase = Math.min(phase, 1.3); };
if (T) { let key = ''; T.on('layout', L => { setSnow(L.snow); const k = JSON.stringify([L.w, L.h, L.bar, L.edge, L.docked, devicePixelRatio]); if (k !== key) { key = k; build(L); } }); T.on('cursor', c => cur = c); T.on('open', start); T.on('close', () => { dir = -1; phase = Math.min(phase, 1.3); }); T.on('snow', setSnow); }
