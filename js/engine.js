'use strict';
/* =========================================================
   ALMENA — engine: paleta, sprites, fuente bitmap, audio
   ========================================================= */
const PAL = {
  '0':'#14101e','1':'#2b2236','2':'#4a3241','3':'#7a4c3d','4':'#a8704e','5':'#d9a066','6':'#f2d3ab','7':'#ffffff',
  '8':'#c7cfdd','9':'#94a1b8','a':'#5d6a86','b':'#333c57','c':'#e8b796','d':'#ef7d57','e':'#ffcd75','f':'#a7f070',
  'g':'#38b764','h':'#257179','i':'#29366f','j':'#3b5dc9','k':'#41a6f6','l':'#73eff7','m':'#5d275d','n':'#b13e53',
  'o':'#6e2234','p':'#e43b44','q':'#feae34','r':'#f77622','s':'#1e5c3a','t':'#4b692f','u':'#8f974a','v':'#c28569',
  'w':'#9e7a5a','x':'#8e478c','y':'#cd6093','z':'#fff3b0',
  'A':'#3e2a1f','B':'#8f5a36','C':'#c28a56','D':'#5a5f73','E':'#8a8fa3','F':'#b8bccb','G':'#3d4152'
};
const OUT = '#14101e';

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cx2 = c => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return g; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

function autoOutline(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height;
  const d = g.getImageData(0, 0, w, h), p = d.data, mark = [];
  const isOut = j => p[j] === 20 && p[j + 1] === 16 && p[j + 2] === 30;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (p[i + 3] > 0) continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of nb) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = (ny * w + nx) * 4; if (p[j + 3] > 0 && !isOut(j)) { mark.push(i); break; }
    }
  }
  for (const i of mark) { p[i] = 20; p[i + 1] = 16; p[i + 2] = 30; p[i + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
}
function rowsToCanvas(rows, pad) {
  pad = pad == null ? 1 : pad;
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = mk(w + pad * 2, h + pad * 2), g = c.getContext('2d');
  for (let y = 0; y < h; y++) { const r = rows[y]; for (let x = 0; x < r.length; x++) {
    const ch = r[x]; if (ch === '.' || ch === ' ') continue; const col = PAL[ch]; if (!col) continue;
    g.fillStyle = col; g.fillRect(x + pad, y + pad, 1, 1);
  } }
  return c;
}
function tintOf(c, col) { const f = mk(c.width, c.height), g = f.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, f.width, f.height); return f; }
function flipC(c) { const f = mk(c.width, c.height), g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f; }
function S(c) { const f = tintOf(c, '#ffffff'); return { c, f, fl: flipC(c), ffl: flipC(f), w: c.width, h: c.height }; }
function sprS(rows) { return S(autoOutline(rowsToCanvas(rows))); }
function canv(w, h, fn) { const c = mk(w, h), g = cx2(c); fn(g, w, h); return c; }
function blit(g, s, x, y, o) {
  o = o || {}; const img = o.flash ? (o.flip ? s.ffl : s.f) : (o.flip ? s.fl : s.c);
  const ax = o.ax == null ? 0.5 : o.ax, ay = o.ay == null ? 1 : o.ay;
  g.drawImage(img, Math.round(x - s.w * ax), Math.round(y - s.h * ay));
}
function blitRot(g, img, x, y, ang, px, py) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang); g.drawImage(img, -px, -py); g.restore(); }
function R_(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function pxLine(g, x0, y0, x1, y1, c) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  g.fillStyle = c; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
  while (n++ < 400) { g.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
// crisp pixel disc / ring cached
const CIRC = new Map();
function circImg(r, col, mode) { // mode: 'ring' | 'fill' | 'dither'
  r = Math.max(1, Math.round(r)); const k = r + col + mode; let c = CIRC.get(k); if (c) return c;
  c = mk(r * 2 + 1, r * 2 + 1); const g = c.getContext('2d'); g.fillStyle = col;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.sqrt(x * x + y * y);
    if (mode === 'ring') { if (d <= r + 0.5 && d > r - 0.6) g.fillRect(x + r, y + r, 1, 1); }
    else if (mode === 'fill') { if (d <= r + 0.3) g.fillRect(x + r, y + r, 1, 1); }
    else { if (d <= r && ((x + y) & 1) === 0 && (y & 1) === 0) g.fillRect(x + r, y + r, 1, 1); }
  }
  if (CIRC.size > 300) CIRC.clear(); CIRC.set(k, c); return c;
}
function disc(g, x, y, r, col, mode) { const c = circImg(r, col, mode || 'fill'); g.drawImage(c, Math.round(x) - Math.round(r), Math.round(y) - Math.round(r)); }
function pxArc(g, cx, cy, r0, r1, a0, a1, col) {
  cx = Math.round(cx); cy = Math.round(cy); g.fillStyle = col; const R = Math.ceil(r1);
  const mid = (a0 + a1) / 2, half = Math.abs(a1 - a0) / 2;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.sqrt(x * x + y * y); if (d < r0 || d > r1) continue;
    if (half < Math.PI && Math.abs(angDiff(Math.atan2(y, x), mid)) > half) continue;
    g.fillRect(cx + x, cy + y, 1, 1);
  }
}
function shadow(g, x, y, w) { const h = Math.max(2, Math.round(w / 3)); g.fillStyle = 'rgba(20,16,30,0.35)'; const ww = Math.round(w), x0 = Math.round(x - ww / 2), y0 = Math.round(y - h / 2);
  g.fillRect(x0 + 1, y0, ww - 2, h); g.fillRect(x0, y0 + 1, ww, h - 2); }

/* ---------------- Fuente bitmap 5x7 ---------------- */
const F5src = {
  'A':'01110,10001,10001,11111,10001,10001,10001','B':'11110,10001,10001,11110,10001,10001,11110','C':'01110,10001,10000,10000,10000,10001,01110',
  'D':'11110,10001,10001,10001,10001,10001,11110','E':'11111,10000,10000,11110,10000,10000,11111','F':'11111,10000,10000,11110,10000,10000,10000',
  'G':'01110,10001,10000,10111,10001,10001,01111','H':'10001,10001,10001,11111,10001,10001,10001','I':'111,010,010,010,010,010,111',
  'J':'00111,00010,00010,00010,00010,10010,01100','K':'10001,10010,10100,11000,10100,10010,10001','L':'10000,10000,10000,10000,10000,10000,11111',
  'M':'10001,11011,10101,10101,10001,10001,10001','N':'10001,10001,11001,10101,10011,10001,10001','O':'01110,10001,10001,10001,10001,10001,01110',
  'P':'11110,10001,10001,11110,10000,10000,10000','Q':'01110,10001,10001,10001,10101,10010,01101','R':'11110,10001,10001,11110,10100,10010,10001',
  'S':'01111,10000,10000,01110,00001,00001,11110','T':'11111,00100,00100,00100,00100,00100,00100','U':'10001,10001,10001,10001,10001,10001,01110',
  'V':'10001,10001,10001,10001,10001,01010,00100','W':'10001,10001,10001,10101,10101,10101,01010','X':'10001,10001,01010,00100,01010,10001,10001',
  'Y':'10001,10001,10001,01010,00100,00100,00100','Z':'11111,00001,00010,00100,01000,10000,11111',
  'Á':'00010,01110,10001,10001,11111,10001,10001','É':'00010,11111,10000,11110,10000,10000,11111','Í':'010,111,010,010,010,010,111',
  'Ó':'00010,01110,10001,10001,10001,10001,01110','Ú':'00010,10001,10001,10001,10001,10001,01110','Ñ':'01110,00000,10001,11001,10101,10011,10001',
  '0':'01110,10001,10011,10101,11001,10001,01110','1':'010,110,010,010,010,010,111','2':'01110,10001,00001,00010,00100,01000,11111',
  '3':'11111,00010,00100,00010,00001,10001,01110','4':'00010,00110,01010,10010,11111,00010,00010','5':'11111,10000,11110,00001,00001,10001,01110',
  '6':'00110,01000,10000,11110,10001,10001,01110','7':'11111,00001,00010,00100,01000,01000,01000','8':'01110,10001,10001,01110,10001,10001,01110',
  '9':'01110,10001,10001,01111,00001,00010,01100',
  '.':'0,0,0,0,0,1,1',',':'00,00,00,00,01,01,10','!':'1,1,1,1,1,0,1','¡':'1,0,1,1,1,1,1','?':'01110,10001,00001,00010,00100,00000,00100',
  '¿':'00100,00000,00100,01000,10000,10001,01110',':':'0,1,1,0,1,1,0','-':'000,000,000,111,000,000,000','+':'000,010,010,111,010,010,000',
  '/':'001,001,010,010,010,100,100','%':'11001,11010,00010,00100,01000,01011,10011','(':'01,10,10,10,10,10,01',')':'10,01,01,01,01,01,10',
  "'":'1,1,0,0,0,0,0','·':'0,0,0,1,0,0,0','>':'100,010,001,001,001,010,100','<':'001,010,100,100,100,010,001','=':'000,000,111,000,111,000,000',
  '*':'00100,10101,01110,11111,01110,10101,00100','→':'00000,00100,00010,11111,00010,00100,00000','×':'000,000,101,010,101,000,000',
  '"':'101,101,0,0,0,0,0'
};
const F5 = {};
for (const k in F5src) { const rows = F5src[k].split(','); const w = Math.max(...rows.map(r => r.length)); F5[k] = { w, rows: rows.map(r => r.padStart(w, '0')) }; }
function normTxt(s) { return String(s).toUpperCase().replace(/[ÀÄÂ]/g, 'A').replace(/[ÈËÊ]/g, 'E').replace(/[ÌÏÎ]/g, 'I').replace(/[ÒÖÔ]/g, 'O').replace(/[ÙÜÛ]/g, 'U'); }
function textW(s, sc) { s = normTxt(s); let w = 0; for (const ch of s) { if (ch === ' ') { w += 3; continue; } const gl = F5[ch]; w += (gl ? gl.w : 3) + 1; } return Math.max(0, w - 1) * (sc || 1); }
const TC = new Map();
function textImg(s, col, sh, m) { // m: 0 none, 1 drop, 2 outline
  const key = s + '|' + col + '|' + sh + '|' + m; let c = TC.get(key); if (c) return c;
  const ns = normTxt(s), w = textW(ns, 1), pad = m === 2 ? 1 : 0;
  c = mk(w + pad * 2 + (m === 1 ? 1 : 0) + 1, 7 + pad * 2 + (m ? 1 : 0)); const g = c.getContext('2d');
  const plot = (ox, oy, color) => { g.fillStyle = color; let x = ox; for (const ch of ns) { if (ch === ' ') { x += 3; continue; } const gl = F5[ch]; if (!gl) { x += 4; continue; }
    for (let r = 0; r < 7; r++) for (let q = 0; q < gl.w; q++) if (gl.rows[r][q] === '1') g.fillRect(x + q, oy + r, 1, 1); x += gl.w + 1; } };
  if (m === 2) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2], [1, 2], [-1, 2]]) plot(pad + dx, pad + dy, sh); }
  else if (m === 1) { plot(0, 1, sh); plot(1, 1, sh); }
  plot(pad, pad, col);
  if (TC.size > 600) TC.clear(); TC.set(key, c); return c;
}
// txt(g, str, x, y, color, {a:'l'|'c'|'r', sh:color, m:0|1|2, sc})
function txt(g, s, x, y, col, o) {
  o = o || {}; const m = o.m == null ? (o.sh ? 1 : 0) : o.m, sc = o.sc || 1, sh = o.sh || OUT;
  const im = textImg(String(s), col, sh, m); const pad = m === 2 ? 1 : 0;
  const tw = textW(String(s), sc); let xx = x - pad * sc; if (o.a === 'c') xx = x - Math.round(tw / 2) - pad * sc; else if (o.a === 'r') xx = x - tw - pad * sc;
  g.drawImage(im, Math.round(xx), Math.round(y - pad * sc), im.width * sc, im.height * sc);
}
function wrapTxt(s, maxW) { const words = String(s).split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (textW(t) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
// gran titular con degradado por fila
function bigText(g, s, x, y, sc, cols, a) {
  s = normTxt(s); const w = textW(s, sc); let xx = a === 'c' ? Math.round(x - w / 2) : x;
  const draw = (ox, oy, colFn) => { let px = xx + ox; for (const ch of s) { if (ch === ' ') { px += 3 * sc; continue; } const gl = F5[ch]; if (!gl) { px += 4 * sc; continue; }
    for (let r = 0; r < 7; r++) { g.fillStyle = colFn(r); for (let q = 0; q < gl.w; q++) if (gl.rows[r][q] === '1') g.fillRect(px + q * sc, y + oy + r * sc, sc, sc); } px += (gl.w + 1) * sc; } };
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) draw(dx, dy, () => OUT);
  draw(0, sc, () => cols[cols.length - 1]); draw(-1, sc + 1, () => OUT); draw(0, sc, () => '#2b1a10');
  draw(0, 0, r => cols[Math.min(cols.length - 1, Math.floor(r * cols.length / 7))]);
  return w;
}
// 3x5 dígitos (números de daño)
const D3src = { '0':'111,101,101,101,111','1':'010,110,010,010,111','2':'111,001,111,100,111','3':'111,001,011,001,111','4':'101,101,111,001,001',
  '5':'111,100,111,001,111','6':'111,100,111,101,111','7':'111,001,010,010,010','8':'111,101,111,101,111','9':'111,101,111,001,111','+':'000,010,111,010,000','-':'000,000,111,000,000','!':'010,010,010,000,010' };
const D3 = {}; for (const k in D3src) D3[k] = D3src[k].split(',');
const DC = new Map();
function numImg(s, col) { const key = s + col; let c = DC.get(key); if (c) return c; s = String(s);
  c = mk(s.length * 4 + 2, 7); const g = c.getContext('2d');
  const plot = (ox, oy, color) => { g.fillStyle = color; let x = ox; for (const ch of s) { const gl = D3[ch]; if (gl) for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (gl[r][q] === '1') g.fillRect(x + q, oy + r, 1, 1); x += 4; } };
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) plot(1 + dx, 1 + dy, OUT); plot(1, 1, col);
  if (DC.size > 400) DC.clear(); DC.set(key, c); return c; }

/* ---------------- Audio (síntesis) ---------------- */
const AU = {
  ctx: null, on: true, mus: true, last: {}, bpm: 96, inten: 0, step: 0, title: true,
  init() {
    if (this.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.on ? 0.55 : 0; this.sfx.connect(this.master);
    this.musG = c.createGain(); this.musG.gain.value = this.mus ? 0.22 : 0; this.musG.connect(this.master);
    const nb = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nextT = c.currentTime + 0.1; setInterval(() => this.sched(), 25);
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  setOn(v) { this.on = v; if (this.sfx) this.sfx.gain.value = v ? 0.55 : 0; },
  setMus(v) { this.mus = v; if (this.musG) this.musG.gain.value = v ? 0.22 : 0; },
  env(gn, t, a, d, v) { gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + a); gn.gain.exponentialRampToValueAtTime(0.0001, t + a + d); },
  tone(f, d, type, v, f2, dl, out) { const c = this.ctx, t = c.currentTime + (dl || 0); const o = c.createOscillator(), gn = c.createGain(); o.type = type || 'square';
    o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); this.env(gn, t, 0.004, d, v); o.connect(gn); gn.connect(out || this.sfx); o.start(t); o.stop(t + d + 0.05); },
  noise(d, v, ff, ft, ff2, dl, out, q) { const c = this.ctx, t = c.currentTime + (dl || 0); const s = c.createBufferSource(); s.buffer = this.nb; const fl = c.createBiquadFilter(); fl.type = ft || 'lowpass';
    fl.frequency.setValueAtTime(ff, t); if (q) fl.Q.value = q; if (ff2) fl.frequency.exponentialRampToValueAtTime(ff2, t + d); const gn = c.createGain(); this.env(gn, t, 0.003, d, v);
    s.connect(fl); fl.connect(gn); gn.connect(out || this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05); },
  play(n) {
    if (!this.ctx || !this.on) return; const now = performance.now();
    const gap = { hit: 40, swish: 70, arrow: 60, cast: 70, coin: 45, boom: 70, kill: 40, frost: 120, fire: 120, bolt: 80, cannon: 70, hurt: 120, castle: 150 }[n] || 25;
    if (this.last[n] && now - this.last[n] < gap) return; this.last[n] = now;
    const T = this;
    switch (n) {
      case 'cast': T.tone(520, 0.14, 'triangle', 0.1, 1100); T.noise(0.1, 0.1, 5000, 'highpass'); break;
      case 'nova': T.tone(1500, 0.45, 'sine', 0.12, 300); T.noise(0.45, 0.3, 4000, 'bandpass', 700); break;
      case 'swish': T.noise(0.12, 0.35, 900, 'bandpass', 3800, 0, 0, 1.2); break;
      case 'hit': T.tone(220, 0.06, 'square', 0.12, 90); T.noise(0.05, 0.25, 2500, 'highpass'); break;
      case 'crit': T.tone(880, 0.08, 'square', 0.12, 440); T.noise(0.08, 0.3, 3000, 'highpass'); break;
      case 'kill': T.tone(160, 0.12, 'triangle', 0.25, 50); T.noise(0.1, 0.2, 1200, 'lowpass', 200); break;
      case 'coin': T.tone(1318, 0.05, 'square', 0.07); T.tone(1975, 0.12, 'square', 0.07, 0, 0.05); break;
      case 'arrow': T.noise(0.07, 0.18, 4000, 'bandpass', 1500, 0, 0, 2); break;
      case 'cannon': T.tone(120, 0.25, 'sine', 0.5, 40); T.noise(0.25, 0.4, 900, 'lowpass', 100); break;
      case 'mortar': T.tone(90, 0.2, 'sine', 0.4, 50); T.noise(0.15, 0.25, 600, 'lowpass', 100); T.tone(400, 0.6, 'sine', 0.04, 1200, 0.1); break;
      case 'boom': T.noise(0.45, 0.55, 1200, 'lowpass', 60); T.tone(80, 0.35, 'sine', 0.5, 30); break;
      case 'bolt': T.tone(300, 0.08, 'sawtooth', 0.1, 120); T.noise(0.15, 0.25, 2000, 'bandpass', 600, 0, 0, 1); break;
      case 'frost': T.tone(1600, 0.25, 'sine', 0.08, 2400); T.noise(0.3, 0.12, 6000, 'highpass'); break;
      case 'fire': T.noise(0.4, 0.2, 500, 'lowpass', 1500); break;
      case 'lvl': [523, 659, 784, 1046].forEach((f, i) => T.tone(f, 0.18, 'square', 0.1, 0, i * 0.07)); T.tone(1568, 0.4, 'triangle', 0.12, 0, 0.28); break;
      case 'card': T.tone(660, 0.06, 'square', 0.08); T.tone(990, 0.1, 'square', 0.08, 0, 0.05); break;
      case 'click': T.tone(700, 0.03, 'square', 0.06); break;
      case 'deny': T.tone(180, 0.12, 'square', 0.1, 120); T.tone(140, 0.15, 'square', 0.1, 100, 0.08); break;
      case 'build': T.noise(0.2, 0.3, 400, 'lowpass'); [392, 523, 659].forEach((f, i) => T.tone(f, 0.1, 'triangle', 0.15, 0, 0.08 + i * 0.06)); break;
      case 'upgrade': [523, 784, 1046, 1318].forEach((f, i) => T.tone(f, 0.12, 'square', 0.08, 0, i * 0.05)); break;
      case 'hurt': T.tone(300, 0.15, 'sawtooth', 0.15, 80); break;
      case 'castle': T.tone(100, 0.4, 'sawtooth', 0.2, 50); T.noise(0.3, 0.3, 500, 'lowpass'); break;
      case 'wave': T.tone(196, 0.5, 'sawtooth', 0.1, 0, 0); T.tone(294, 0.5, 'sawtooth', 0.08, 0, 0.12); T.tone(392, 0.7, 'sawtooth', 0.08, 0, 0.24); break;
      case 'boss': T.tone(70, 1.2, 'sawtooth', 0.3, 40); T.tone(105, 1.2, 'sawtooth', 0.2, 55); T.noise(1, 0.3, 300, 'lowpass'); break;
      case 'frenzy': [392, 494, 587, 784, 988].forEach((f, i) => T.tone(f, 0.12, 'sawtooth', 0.08, 0, i * 0.04)); break;
      case 'crank': for (let i = 0; i < 6; i++) T.noise(0.04, 0.25, 3000, 'bandpass', 0, i * 0.13, 0, 4); break;
      case 'charge': T.noise(0.3, 0.45, 500, 'bandpass', 3000, 0, 0, 1); T.tone(140, 0.25, 'sawtooth', 0.16, 420); break;
      case 'drop': T.tone(600, 0.3, 'triangle', 0.15, 200); break;
      case 'rev0': T.tone(523, 0.2, 'triangle', 0.15); T.tone(659, 0.3, 'triangle', 0.15, 0, 0.1); break;
      case 'rev1': [523, 659, 784].forEach((f, i) => T.tone(f, 0.25, 'square', 0.09, 0, i * 0.08)); break;
      case 'rev2': [523, 659, 784, 1046, 1318].forEach((f, i) => T.tone(f, 0.3, 'square', 0.09, 0, i * 0.07)); break;
      case 'rev3': [392, 523, 659, 784, 1046, 1318, 1568].forEach((f, i) => T.tone(f, 0.4, 'square', 0.08, 0, i * 0.07)); T.tone(2093, 0.9, 'triangle', 0.12, 0, 0.5); break;
      case 'vein': T.tone(1200, 0.05, 'square', 0.08, 800); T.noise(0.06, 0.2, 3000, 'highpass'); break;
      case 'gameover': [392, 349, 311, 262].forEach((f, i) => T.tone(f, 0.5, 'sawtooth', 0.1, 0, i * 0.3)); break;
      case 'victory': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => T.tone(f, 0.3, 'square', 0.09, 0, i * 0.12)); break;
    }
  },
  // Música procedural (modo dórico/andaluz, sube el tempo con el frenesí)
  sched() {
    const c = this.ctx; if (!c) return;
    while (this.nextT < c.currentTime + 0.12) { this.playStep(this.step, this.nextT); this.nextT += 60 / this.bpm / 4; this.step++; }
  },
  playStep(s, t) {
    if (!this.mus) return; const c = this.ctx, out = this.musG;
    const bar = Math.floor(s / 16) % 4, st = s % 16;
    const roots = [50, 48, 46, 45]; const chords = [[62, 65, 69], [60, 64, 67], [58, 62, 65], [57, 61, 64]];
    const mf = m => 440 * Math.pow(2, (m - 69) / 12);
    const note = (f, d, type, v, when) => { const o = c.createOscillator(), gn = c.createGain(); o.type = type; o.frequency.value = f; gn.gain.setValueAtTime(0.0001, when); gn.gain.exponentialRampToValueAtTime(v, when + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, when + d); o.connect(gn); gn.connect(out); o.start(when); o.stop(when + d + 0.02); };
    const I = this.title ? -1 : this.inten;
    if ([0, 6, 8, 14].includes(st) || (I >= 2 && st % 2 === 0)) note(mf(roots[bar] - (st === 8 ? -7 : 0)), 0.22, 'triangle', 0.5, t);
    if (st % 2 === 0) { const pat = [0, 1, 2, 1, 0, 2, 1, 2]; const ch = chords[bar]; let m = ch[pat[(st / 2) % 8]]; if (I >= 1 && st % 4 === 2) m += 12; note(mf(m), I < 0 ? 0.3 : 0.14, 'square', I < 0 ? 0.06 : 0.08, t); }
    if (I >= 0) {
      if (st === 0 || st === 8 || (I >= 1 && (st === 4 || st === 12)) || (I >= 2 && st === 10)) { const o = c.createOscillator(), gn = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.15); gn.gain.setValueAtTime(0.7, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(gn); gn.connect(out); o.start(t); o.stop(t + 0.2); }
      if (st === 4 || st === 12 || (I >= 1 && st % 2 === 1)) { const sN = c.createBufferSource(); sN.buffer = this.nb; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const gn = c.createGain(); gn.gain.setValueAtTime(st % 2 ? 0.08 : 0.2, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); sN.connect(f); f.connect(gn); gn.connect(out); sN.start(t, Math.random() * 0.5); sN.stop(t + 0.08); }
      if (I >= 1 && st % 16 === 0 && bar % 2 === 0) { const ch = chords[bar]; note(mf(ch[2] + 12), 0.9, 'sawtooth', 0.03, t); }
    }
  }
};
