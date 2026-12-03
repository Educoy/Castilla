'use strict';
/* =========================================================
   ALMENA — render, interfaz, entrada y bucle
   ========================================================= */
const UI = { list: [], press: null };
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeBack = t => { t = clamp(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

/* ---------- Primitivas de UI ---------- */
const PANELS = {
  wood: ['#2a1c14', '#5e3a26', '#7a4c30', '#a8704e'], dark: ['#0f0b16', '#1d1628', '#271e36', '#3d3152'],
  parch: ['#5e3a26', '#d9b98a', '#ead2a6', '#f6e6c4'], stone: ['#1d1a26', '#4a4e60', '#5f6478', '#8a8fa3'],
};
function panel(x, y, w, h, st, rivets) {
  const P = PANELS[st || 'dark'];
  R_(g, x + 1, y, w - 2, h, OUT); R_(g, x, y + 1, w, h - 2, OUT);
  R_(g, x + 1, y + 1, w - 2, h - 2, P[0]); R_(g, x + 2, y + 2, w - 4, h - 4, P[2]);
  R_(g, x + 2, y + 2, w - 4, 1, P[3]); R_(g, x + 2, y + h - 3, w - 4, 1, P[1]); R_(g, x + 2, y + 3, 1, h - 6, P[3]);
  if (rivets) for (const [rx, ry] of [[x + 3, y + 3], [x + w - 5, y + 3], [x + 3, y + h - 5], [x + w - 5, y + h - 5]]) { R_(g, rx, ry, 2, 2, '#feae34'); R_(g, rx, ry, 1, 1, '#ffe478'); }
}
const BTN = { gold: ['#5a2a08', '#b8661a', '#feae34', '#ffe478', '#3a1a04'], red: ['#3a0f1a', '#8a2234', '#b13e53', '#ec7a88', '#2a0812'], wood: ['#2a1c14', '#6b4630', '#8f5a36', '#c28a56', '#1d130d'],
  blue: ['#101a3a', '#29366f', '#3b5dc9', '#7fa8ff', '#0a1028'], green: ['#0f2e1c', '#1e6b3a', '#38b764', '#a7f070', '#0a2014'], off: ['#1d1a26', '#3a3646', '#4a4658', '#5e5a6e', '#141018'] };
function btn(id, x, y, w, h, label, fn, o) {
  o = o || {}; x = Math.round(x); y = Math.round(y);
  const pressed = UI.press === id, P = BTN[o.dis ? 'off' : (o.st || 'wood')], yy = y + (pressed ? 1 : 0);
  if (!pressed) R_(g, x + 1, y + h, w - 2, 1, OUT);
  R_(g, x + 1, yy, w - 2, h, OUT); R_(g, x, yy + 1, w, h - 2, OUT);
  R_(g, x + 1, yy + 1, w - 2, h - 2, P[1]); R_(g, x + 1, yy + 1, w - 2, Math.floor((h - 2) * 0.55), P[2]);
  R_(g, x + 2, yy + 1, w - 4, 1, P[3]); R_(g, x + 1, yy + h - 2, w - 2, 1, P[0]);
  if (o.draw) o.draw(x, yy); else if (label) txt(g, label, x + w / 2, yy + Math.floor((h - 7) / 2), o.dis ? '#8a8698' : (o.tc || '#ffffff'), { a: 'c', sh: P[4], m: 1 });
  UI.list.push({ id, x, y, w, h, fn, dis: o.dis });
}
function hitBtn(x, y) { for (let i = UI.list.length - 1; i >= 0; i--) { const b = UI.list[i]; if (x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h + 1) return b; } return null; }
function dim(a) { g.fillStyle = 'rgba(8,6,14,' + a + ')'; g.fillRect(0, 0, W, H); }
function coinIcon(x, y) { blit(g, ART.icon.coin, x, y, { ax: 0, ay: 0 }); }

/* ---------- Mundo ---------- */
function drawWorld() {
  const sa = G.shake > 0.6 ? G.shake * G.shake / 4 : 0, sx = Math.round(sa * Math.sin(G.rt * 47)), sy = Math.round(sa * 0.7 * Math.cos(G.rt * 39));
  g.save(); g.beginPath(); g.rect(MX, MY, MW, MH); g.clip(); g.translate(MX + sx, MY + sy);
  g.drawImage(BG, 0, 0);
  // calcomanías
  for (const d of G.decals) {
    const a = 1 - d.t / d.dur; g.globalAlpha = a * 0.7;
    if (d.k === 'scorch') { disc(g, d.x, d.y, 5 * d.s + 2, '#1a1220', 'dither'); disc(g, d.x, d.y, 3 * d.s, '#2b2236', 'fill'); }
    else { g.fillStyle = d.col; for (let i = 0; i < 5 * d.s; i++) { const a2 = i * 2.4; g.fillRect(Math.round(d.x + Math.cos(a2) * (i % 3 + 1) * d.s), Math.round(d.y + Math.sin(a2) * (i % 2 + 1)), 1, 1); } }
  }
  g.globalAlpha = 1;
  for (const z of G.zones) { const a = Math.min(1, (z.dur - z.t) * 2); g.globalAlpha = 0.65 * a; disc(g, z.x, z.y, z.r, '#2a1410', 'fill'); g.globalAlpha = a; disc(g, z.x, z.y, z.r - 1, Math.floor(G.time * 10) % 2 ? '#f77622' : '#e43b44', 'dither'); g.globalAlpha = 1; }
  // rangos
  if (G.state === 'place') {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (validTile(x, y)) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x * T, y * T, 1, 1); g.fillRect(x * T + 15, y * T, 1, 1); g.fillRect(x * T, y * T + 15, 1, 1); g.fillRect(x * T + 15, y * T + 15, 1, 1); }
    for (const t of G.towers) { const st = tStats(t); if (st.range) { g.globalAlpha = 0.25; disc(g, t.x, t.y, st.range, '#ffffff', 'ring'); g.globalAlpha = 1; } }
    const it = G.tray[G.placeIdx], gh = G.ghost; if (it && gh) { const ok = validTile(gh.tx, gh.ty), st = tStats({ type: it.type, lvl: it.lvl, buff: 1 }); const gx = gh.tx * T + 8, gy = gh.ty * T + 8;
      if (st.range) { g.globalAlpha = 0.35; disc(g, gx, gy, st.range, ok ? '#ffffff' : '#e43b44', 'dither'); g.globalAlpha = 0.9; disc(g, gx, gy, st.range, ok ? '#ffffff' : '#e43b44', 'ring'); g.globalAlpha = 1; }
      if (it.type === 'mortar') { g.globalAlpha = 0.5; disc(g, gx, gy, TOWERS.mortar.min, '#e43b44', 'ring'); g.globalAlpha = 1; }
      const sp = ok ? synPreview(it.type, gh.tx, gh.ty) : []; G.placeSyn = [...new Set(sp.map(p => p.S.name))];
      for (const p of sp) { const o = p.other, n = Math.max(2, Math.round(Math.hypot(o.x - gx, o.y - gy) / 2)); for (let i = 0; i <= n; i++) if ((i + Math.floor(G.rt * 10)) % 2 === 0) R_(g, Math.round(lerp(gx, o.x, i / n)), Math.round(lerp(gy + 5, o.y + 5, i / n)), 1, 1, '#ffe478'); g.globalAlpha = 0.5 + 0.5 * Math.sin(G.rt * 8); disc(g, o.x, o.y, 9, '#ffe478', 'ring'); g.globalAlpha = 1; }
      const oc = ok ? '#a7f070' : '#e43b44'; R_(g, gh.tx * T, gh.ty * T, 16, 1, oc); R_(g, gh.tx * T, gh.ty * T + 15, 16, 1, oc); R_(g, gh.tx * T, gh.ty * T, 1, 16, oc); R_(g, gh.tx * T + 15, gh.ty * T, 1, 16, oc);
      g.globalAlpha = 0.75; blit(g, ART[TOWERS[it.type].spr], gx, gy + 9); g.globalAlpha = 1; }
  } else if (G.sel) { const st = tStats(G.sel); if (st.range) { g.globalAlpha = 0.3; disc(g, G.sel.x, G.sel.y, st.range, '#ffffff', 'dither'); g.globalAlpha = 0.85; disc(g, G.sel.x, G.sel.y, st.range, '#ffe478', 'ring'); g.globalAlpha = 1; } }
  if (G.links) for (const L of G.links) { const n = Math.max(2, Math.round(Math.hypot(L.b.x - L.a.x, L.b.y - L.a.y) / 2)); for (let i = 1; i < n; i++) if ((i + Math.floor(G.rt * 6)) % 3 === 0) R_(g, Math.round(lerp(L.a.x, L.b.x, i / n)), Math.round(lerp(L.a.y + 5, L.b.y + 5, i / n)), 1, 1, '#ffe478'); }
  // objetos ordenados por profundidad
  const objs = [];
  for (const b of MAP.bushes) objs.push({ y: b.y - 4, f: () => blit(g, TA.bush, b.x, b.y) });
  for (const p of MAP.props) objs.push({ y: p.y, f: () => blit(g, TA[p.kind], p.x, p.y + 2) });
  MAP.starts.forEach(s => objs.push({ y: s.y - 6, f: () => drawPortal(s) }));
  objs.push({ y: MH - 8, f: drawCastle });
  objs.push({ y: MAP.gacha.y, f: drawGacha });
  for (const t of G.towers) objs.push({ y: t.y + 6, f: () => drawTower(t) });
  for (const v of G.veins) objs.push({ y: v.y, f: () => { shadow(g, v.x, v.y, 12); blit(g, v.kind === 'chest' ? ART.chest : ART.vein, v.x, v.y + 1, { flash: v.flash > 0 }); if (Math.floor(v.t * 3 + v.x) % 5 === 0) R_(g, v.x - 3 + (Math.floor(v.t * 7) % 7), v.y - 6, 1, 1, '#ffffff'); } });
  for (const e of G.enemies) objs.push({ y: e.y + (e.fly ? 30 : 0), f: () => drawEnemy(e) });
  for (const c of G.comps) objs.push({ y: c.y + (c.d.fly ? 30 : 0), f: () => drawComp(c) });
  objs.push({ y: hero.y, f: drawHero });
  for (const c of G.coins) if (c.m !== 2) objs.push({ y: c.y, f: () => { if (c.z > 0.5) R_(g, Math.round(c.x) - 1, Math.round(c.y), 3, 1, 'rgba(20,16,30,0.4)'); const s = (Math.floor(c.t * 10 + c.x) % 4 === 1) ? ART.coinS : ART.coin; blit(g, s, c.x, c.y - c.z + 1); } });
  objs.sort((a, b) => a.y - b.y); for (const o of objs) o.f();
  // proyectiles
  for (const p of G.projs) drawProj(p);
  // partículas
  for (const p of G.parts) { const a = 1 - p.t / p.life; if (p.k === 'smoke') g.globalAlpha = a * 0.6; else if (p.k === 'fire' || p.k === 'spark') g.globalAlpha = Math.min(1, a * 1.6); R_(g, Math.round(p.x), Math.round(p.y), p.sz, p.sz, p.k === 'fire' && a < 0.35 ? '#5a5f73' : p.col); g.globalAlpha = 1; }
  for (const f of G.fx) { const k = f.t / f.T; if (k < 0) continue;
    if (f.k === 'ring') { g.globalAlpha = 1 - k; disc(g, f.x, f.y, Math.max(1, f.r * ease(k)), f.col, 'ring'); if (f.r > 20) disc(g, f.x, f.y, Math.max(1, f.r * ease(k) - 2), f.col, 'ring'); g.globalAlpha = 1; }
    else if (f.k === 'zap') { g.globalAlpha = 1 - k * 0.6; for (let i = 1; i < f.pts.length; i++) { const A = f.pts[i - 1], B = f.pts[i], mx = (A.x + B.x) / 2 + rf(-4, 4), my = (A.y + B.y) / 2 + rf(-4, 4); pxLine(g, A.x, A.y, mx, my, '#73eff7'); pxLine(g, mx, my, B.x, B.y, '#73eff7'); pxLine(g, A.x, A.y - 1, mx, my - 1, '#ffffff'); pxLine(g, mx, my - 1, B.x, B.y - 1, '#ffffff'); } g.globalAlpha = 1; }
    else if (f.k === 'boom') { if (k < 0.3) disc(g, f.x, f.y - 2, f.r * 0.55 * (1 - k), '#fff3b0', 'fill'); g.globalAlpha = 1 - k; disc(g, f.x, f.y - 2, f.r * ease(k), '#feae34', 'ring'); disc(g, f.x, f.y - 2, Math.max(1, f.r * ease(k) - 1), '#f77622', 'ring'); g.globalAlpha = 1; } }
  // ambiente
  for (const a of G.amb) { const k = TH.amb; if (k === 'snow') R_(g, Math.round(a.x), Math.round(a.y), a.s > 0.7 ? 2 : 1, a.s > 0.7 ? 2 : 1, '#e8f4ff'); else if (k === 'leaves') { R_(g, Math.round(a.x), Math.round(a.y), 2, 1, a.s > 0.5 ? '#dc6f28' : '#f6b24c'); } else { g.globalAlpha = 0.5 + 0.5 * Math.sin(G.time * 2 + a.p); R_(g, Math.round(a.x), Math.round(a.y), 1, 1, '#fff3b0'); g.globalAlpha = 1; } }
  drawLighting();
  // monedas volando al HUD van fuera; textos flotantes
  for (const t of G.texts) {
    const a = t.t / t.dur, pop = t.t < 0.08 ? 1 + (0.08 - t.t) * 6 : 1; if (a > 0.75 && Math.floor(t.t * 20) % 2) continue;
    if (t.num) { const im = numImg(t.s, t.col); const sc = t.big ? 2 : 1; g.drawImage(im, Math.round(t.x - im.width * sc / 2), Math.round(t.y), im.width * sc, im.height * sc); }
    else txt(g, t.s, t.x, t.y, t.col, { a: 'c', m: 2, sh: OUT });
    void pop;
  }
  // vida del héroe
  if (!hero.dead && hero.hp < hero.maxHp) { const w = 14, x0 = Math.round(hero.x - w / 2), y0 = Math.round(hero.y - 22); R_(g, x0 - 1, y0 - 1, w + 2, 4, OUT); R_(g, x0, y0, w, 2, '#3a1020'); R_(g, x0, y0, Math.max(1, Math.round(w * hero.hp / hero.maxHp)), 2, hero.hp / hero.maxHp < 0.3 ? '#e43b44' : '#38b764'); R_(g, x0, y0, Math.max(1, Math.round(w * hero.hp / hero.maxHp)), 1, hero.hp / hero.maxHp < 0.3 ? '#ff7a7a' : '#a7f070'); }
  if (hero.dead) { txt(g, Math.ceil(hero.resp) + '', MAP.spawn.x, MAP.spawn.y - 24, '#feae34', { a: 'c', m: 2, sh: OUT }); }
  // aviso del relicario
  const gd = MAP.gacha; const near = !hero.dead && dist2(hero.x, hero.y, gd.x, gd.y) < 30 * 30;
  G.nearGacha = near && G.state === 'play';
  g.restore();
  if (G.castleFlash > 0) { g.globalAlpha = G.castleFlash * 0.5; R_(g, 0, 0, W, H, '#e43b44'); g.globalAlpha = 1; }
  // monedas hacia el HUD
  for (const c of G.coins) if (c.m === 2) blit(g, ART.coin, c.sx, c.sy + 2);
  if (G.nearGacha) {
    const cost = gachaCost(), can = G.gold >= cost; const bx = MX + gd.x - 26, by = MY + gd.y - 52 + Math.round(Math.sin(G.rt * 4));
    btn('pull', bx, by, 52, 15, '', tryPull, { st: can ? 'gold' : 'off', draw: (x, y) => { txt(g, 'TIRAR', x + 4, y + 4, '#ffffff', { sh: '#3a1a04', m: 1 }); coinIcon(x + 33, y + 4); txt(g, cost + '', x + 49, y + 4, can ? '#ffe478' : '#8a8698', { a: 'r', sh: '#3a1a04', m: 1 }); } });
  }
}
function drawPortal(s) {
  const top = s.y <= 8; const x = s.x, y = top ? 12 : s.y + 7;
  blit(g, ART.portal, x, y);
  for (let k = 0; k < 7; k++) { const a = G.time * 3 + k * 0.9, r = 2 + (k % 3); R_(g, Math.round(x + Math.cos(a) * r), Math.round(y - 7 + Math.sin(a) * r * 1.2), 1, 1, k % 2 ? '#cd6093' : '#8e478c'); }
  if (R() < 0.15) G.parts.push({ x: x + rf(-4, 4), y: y - 6, vx: rf(-5, 5), vy: rf(-12, -4), g: 0, life: 0.6, t: 0, col: '#8e478c', sz: 1, k: 'spark' });
}
function drawCastle() {
  const c = MAP.castle; blit(g, ART.castle, c.x, MH + 1, { flash: G.castleFlash > 0.3 });
  const t = G.rt;
  for (const fx of [-15, 16]) { R_(g, Math.round(c.x + fx), MH - 42 + (Math.floor(t * 4) % 2), 3, 2, '#feae34'); }
  if (G.castleHp / G.castleMax < 0.5 && R() < 0.3) smoke(c.x + rf(-12, 12), MH - 30, 1);
  if (G.castleHp / G.castleMax < 0.25 && R() < 0.2) G.parts.push({ x: c.x + rf(-10, 10), y: MH - 26, vx: 0, vy: -20, g: 0, life: 0.4, t: 0, col: pick(['#feae34', '#f77622']), sz: 1, k: 'fire' });
}
function drawGacha() {
  const gd = MAP.gacha, s = ART.gacha, x0 = Math.round(gd.x - s.w / 2), y0 = Math.round(gd.y + 2 - s.h);
  shadow(g, gd.x, gd.y + 1, 22);
  const shake = G.state === 'gacha' && G.gacha && G.gacha.t < 1 ? Math.round(Math.sin(G.rt * 50)) : 0;
  g.drawImage(s.c, x0 + shake, y0);
  const cxp = x0 + 13 + shake, cyp = y0 + 9, sp = G.state === 'gacha' ? 8 : 0.7;
  const cols = ['#e43b44', '#41a6f6', '#feae34', '#cd6093', '#38b764', '#ffffff'];
  for (let k = 0; k < 7; k++) { const a = G.rt * sp + k * 0.9, r = 1.5 + (k % 3) * 1.4; R_(g, Math.round(cxp + Math.cos(a) * r) - 1, Math.round(cyp + 1 + Math.abs(Math.sin(a)) * r), 2, 2, cols[k % cols.length]); }
  const ca = G.state === 'gacha' ? G.rt * 10 : 0; const hx = x0 + 22 + shake, hy = y0 + 20;
  R_(g, hx, hy - 1, 2, 3, '#9c6a20'); R_(g, Math.round(hx + 1 + Math.cos(ca) * 3), Math.round(hy + Math.sin(ca) * 3), 2, 2, '#ffe478');
  if (Math.floor(G.rt * 2) % 3 === 0) R_(g, x0 + 7, y0 + 4, 1, 1, '#ffffff');
  if (G.state === 'play' && !G.nearGacha && G.gold >= gachaCost()) { const by = y0 - 8 + Math.round(Math.sin(G.rt * 5) * 2); txt(g, '!', gd.x, by, '#ffe478', { a: 'c', m: 2, sh: OUT }); }
}
function drawTower(t) {
  const d = TOWERS[t.type], base = ART[d.spr], bx = t.x, by = t.y + 9, tm = t.anim;
  shadow(g, bx, by - 1, 16);
  if (t.type === 'frost' || t.type === 'banner' || t.type === 'archer') {}
  blit(g, base, bx, by);
  const top = by - base.h;
  switch (t.type) {
    case 'archer': { const gy = top + 6; blit(g, ART.archerGuy, bx, gy, { flip: Math.cos(t.ang) < 0 }); const a = t.ang; pxLine(g, bx + Math.cos(a) * 2, gy - 4 + Math.sin(a) * 2, bx + Math.cos(a) * 5, gy - 4 + Math.sin(a) * 5, '#a8704e'); break; }
    case 'cannon': { const rc = t.recoil > 0 ? 2 : 0; blitRot(g, ART.barrel, bx, by - 9, t.ang, 3 + rc, 3); break; }
    case 'mortar': { const rc = t.recoil > 0 ? 2 : 0; const tilt = Math.round(Math.cos(t.ang) * 1.5); g.drawImage(ART.mortarBarrel, bx - 5 + tilt, by - 15 + rc); break; }
    case 'ballista': blitRot(g, ART.ballista, bx, by - 8, t.ang, 7, 7); break;
    case 'frost': { const fy = top + 2 + Math.round(Math.sin(tm * 2.5) * 1.5); g.globalAlpha = 0.35; disc(g, bx, fy - 3, 5, '#73eff7', 'dither'); g.globalAlpha = 1; blit(g, ART.crystal, bx, fy); if (R() < 0.05) G.parts.push({ x: bx + rf(-3, 3), y: fy - 4, vx: 0, vy: 8, g: 0, life: 0.6, t: 0, col: '#c7f6ff', sz: 1, k: 'spark' }); break; }
    case 'cauldron': { const pt = top + 5; for (let i = 0; i < 10; i++) R_(g, bx - 5 + i, pt, 1, 1, (i + Math.floor(tm * 6)) % 4 ? '#f77622' : '#feae34');
      if (Math.floor(tm * 3) % 2) R_(g, bx - 2 + (Math.floor(tm * 5) % 5), pt - 1, 1, 1, '#ffe478');
      R_(g, bx - 1, by - 5, 2, 2, Math.floor(tm * 12) % 2 ? '#feae34' : '#e43b44'); R_(g, bx, by - 6, 1, 1, '#ffe478');
      if (R() < 0.08) smoke(bx, pt - 2, 1, '#3d4152'); break; }
    case 'banner': { const cx0 = bx + 1, cy0 = top + 4; const L = t.lvl;
      for (let i = 0; i < 9; i++) { const yo = Math.round(Math.sin(tm * 4 - i * 0.7) * 1.2 * (i / 8)); const len = 10 - (i > 6 ? (i - 6) : 0);
        R_(g, cx0 + i, cy0 + yo, 1, len, i === 0 ? '#29366f' : '#3b5dc9'); R_(g, cx0 + i, cy0 + yo + len - 1, 1, 1, '#feae34'); R_(g, cx0 + i, cy0 + yo, 1, 1, '#7fa8ff');
        if (i >= 3 && i <= 5) R_(g, cx0 + i, cy0 + yo + 3, 1, i === 4 ? 3 : 2, '#feae34'); }
      R_(g, cx0 + 9, cy0 + Math.round(Math.sin(tm * 4 - 6.3) * 1.2), 1, 7, OUT); void L; break; }
    case 'mine': { if (Math.floor(tm * 4) % 6 === 0) R_(g, bx - 3 + (Math.floor(tm * 2) % 7), by - 9, 1, 1, '#ffffff');
      const cd = t.cd / tStats(t).rate; if (cd < 0.2) R_(g, bx - 1, top - 2, 2, 2, '#ffe478'); break; }
  }
  if (t.buff > 1 && Math.floor(G.rt * 3 + t.id) % 4 === 0) R_(g, bx + 6, top + 2, 1, 1, '#ffe478');
  if (t.br != null) { const col = t.br ? '#73eff7' : '#feae34', ex = bx - 3, ey = top - 9 + Math.round(Math.sin(G.rt * 3 + t.id)); R_(g, ex + 2, ey, 3, 7, OUT); R_(g, ex + 1, ey + 1, 5, 5, OUT); R_(g, ex, ey + 2, 7, 3, OUT); R_(g, ex + 3, ey + 1, 1, 5, col); R_(g, ex + 2, ey + 2, 3, 3, col); R_(g, ex + 1, ey + 3, 5, 1, col); R_(g, ex + 3, ey + 2, 1, 1, '#ffffff'); }
  else for (let i = 0; i < t.lvl - 1; i++) { const px = bx - (t.lvl - 2) * 2 + i * 4 - 1, py = top - 4; R_(g, px, py, 3, 3, OUT); R_(g, px + 1, py + 1, 1, 1, '#ffe478'); }
  if (G.sel === t) { g.globalAlpha = 0.6 + 0.4 * Math.sin(G.rt * 8); R_(g, t.tx * T, t.ty * T + 15, 16, 1, '#ffe478'); R_(g, t.tx * T, t.ty * T, 1, 16, '#ffe478'); R_(g, t.tx * T + 15, t.ty * T, 1, 16, '#ffe478'); g.globalAlpha = 1; }
}
function drawEnemy(e) {
  const key = e.d.spr === 'bat' ? (Math.floor(e.t * 8) % 2 ? 'bat' : 'bat2') : e.d.spr; const s = ART[key];
  const lift = e.fly ? (e.boss ? 16 : 12) : 0, bob = e.fly ? Math.round(Math.sin(e.t * 5) * 2) : (Math.floor(e.t * 7) % 2);
  shadow(g, e.x, e.y, e.fly ? s.w * 0.5 : s.w * 0.75);
  blit(g, s, e.x, e.y + 1 - lift - bob, { flip: e.face < 0, flash: e.flash > 0 });
  if (e.slowT > 0 && Math.floor(G.rt * 6 + e.id) % 3 === 0) R_(g, Math.round(e.x - 4 + (e.id % 8)), Math.round(e.y - lift - 4 - (e.id % 5)), 1, 1, '#c7f6ff');
  if (e.slowT > 0) { g.globalAlpha = 0.35; g.drawImage(e.face < 0 ? s.ffl : s.f, Math.round(e.x - s.w / 2), Math.round(e.y + 1 - lift - bob - s.h)); g.globalAlpha = 1; }
  if (e.stunT > 0) for (let k = 0; k < 2; k++) { const a = G.rt * 8 + k * Math.PI; R_(g, Math.round(e.x + Math.cos(a) * 4), Math.round(e.y - lift - s.h - 1 + Math.sin(a)), 1, 1, '#ffe478'); }
  if (e.burnT > 0) { e.burnT -= 1 / 60; if (R() < 0.3) G.parts.push({ x: e.x + rf(-3, 3), y: e.y - lift - rf(2, 8), vx: 0, vy: -18, g: 0, life: 0.3, t: 0, col: pick(['#feae34', '#f77622']), sz: 1, k: 'fire' }); }
  if (e.hp < e.maxHp && !e.boss) { const w = Math.max(8, s.w - 4), x0 = Math.round(e.x - w / 2), y0 = Math.round(e.y - lift - s.h - 1);
    R_(g, x0 - 1, y0 - 1, w + 2, 3, OUT); R_(g, x0, y0, w, 1, '#4a1424'); R_(g, x0, y0, Math.max(1, Math.round(w * e.hp / e.maxHp)), 1, '#e43b44'); }
  if (e.boss && Math.floor(G.rt * 4) % 2 === 0) { blit(g, ART.icon.crown, e.x, e.y - lift - s.h - 1); }
}
function drawComp(c) {
  const s = ART[c.id], lift = c.d.fly ? 12 + Math.round(Math.sin(c.t * 5) * 2) : 0, bob = c.d.fly ? 0 : (Math.abs(c.walk % 2) > 1 ? 1 : 0);
  shadow(g, c.x, c.y, 8);
  const lunge = c.atk > 0 ? c.face * 2 : 0;
  blit(g, s, c.x + lunge, c.y + 1 - lift - bob, { flip: c.face < 0 });
  if (c.stars > 1) for (let i = 0; i < c.stars - 1; i++) R_(g, Math.round(c.x - (c.stars - 2) * 1.5 + i * 3), Math.round(c.y - lift - s.h - 1), 1, 1, '#ffe478');
}
function drawHero() {
  if (hero.dead) { R_(g, Math.round(MAP.spawn.x) - 2, Math.round(MAP.spawn.y) - 8, 5, 8, '#5a5f73'); return; }
  const HS = ART.heroes[hero.cls] || ART.heroes.melee, s = hero.moving && Math.floor(hero.walk) % 2 ? HS.B : HS.A;
  const hx = hero.x, hy = hero.y - 6;
  shadow(g, hero.x, hero.y, 11);
  if (hero.dash > 0) { const c = Math.cos(hero.dashDir), sn = Math.sin(hero.dashDir); for (let k = 1; k <= 3; k++) { g.globalAlpha = 0.45 - k * 0.12; g.drawImage(HS.gold, Math.round(hero.x - c * k * 6 - s.w / 2), Math.round(hero.y + 1 - sn * k * 6 - s.h)); } g.globalAlpha = 1; }
  const blink = hero.inv > 0 && hero.inv < 1.9 && Math.floor(G.rt * 24) % 2 === 0;
  const SW = hero.evoSword ? ART.swordEvo[hero.evoSword] : ART.sword;
  const drawSword = () => {
    if (hero.swing > 0) {
      const p = 1 - hero.swing / hero.swingT, e = ease(p), side = hero.swingSide, dir = hero.swingDir, arc = hero.swingArc;
      let a0, a1;
      if (hero.whirlNow) { a0 = dir; a1 = dir + side * Math.PI * 2 * e; } else { a0 = dir - side * arc / 2; a1 = a0 + side * arc * e; }
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1), r = hero.swingReach;
      const ev = hero.evoSword ? EVOLUTIONS.find(v => v.id === hero.evoSword).col : null;
      g.globalAlpha = 0.9 * (1 - p * 0.7); pxArc(g, hx, hy, r - 4, r + 1, lo, hi, '#ffffff'); g.globalAlpha = 0.7 * (1 - p); pxArc(g, hx, hy, r - 8, r - 4, lo, hi, G.frenzyT > 0 ? '#feae34' : ev || '#73eff7'); g.globalAlpha = 1;
      blitRot(g, SW, hx, hy, a1, 2, 2);
    } else { blitRot(g, SW, hx + hero.face * 5, hy + 3, hero.face > 0 ? -1.15 : -1.99, 2, 2); if (hero.evoSword && Math.floor(G.rt * 5) % 4 === 0) R_(g, Math.round(hx + hero.face * (9 + (G.rt * 13 % 5))), Math.round(hy - 4 - (G.rt * 9 % 5)), 1, 1, '#ffffff'); }
  };
  const wk = hero.evoSword || 'base';
  const drawBow = () => { const a = hero.shotT > 0 ? hero.aim : (hero.face > 0 ? 0 : Math.PI), pull = hero.shotT > 0.1 ? 2 : 4;
    blitRot(g, ART.bows[wk], hx + Math.cos(a) * pull, hy + 3 + Math.sin(a) * pull, a, 3, 6); };
  const drawStaff = () => { const k = hero.shotT > 0 ? Math.sin(hero.shotT / 0.25 * Math.PI) : 0, a = -Math.PI / 2 + hero.face * (0.15 + k * 0.5), px = hx + hero.face * 6, py = hy + 9;
    blitRot(g, ART.staffs[wk], px, py, a, 1, 2);
    const gx = px + Math.cos(a) * 11, gy = py + Math.sin(a) * 11;
    if (k > 0.2) { g.globalAlpha = 0.6 * k; disc(g, gx, gy, 3, ART.gemCol[wk], 'fill'); g.globalAlpha = 1; }
    else if (Math.floor(G.rt * 5) % 4 === 0) R_(g, Math.round(gx + Math.sin(G.rt * 7) * 2), Math.round(gy - 2 - (G.rt * 9 % 4)), 1, 1, '#ffffff'); };
  if (hero.cls === 'magic' && hero.face < 0) drawStaff();
  if (hero.cls === 'melee' && hero.swing <= 0) drawSword();
  if (!blink) {
    if (G.frenzyT > 0) { const gx = Math.round(hx - s.w / 2), gy = Math.round(hero.y + 1 - s.h); g.globalAlpha = 0.8; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(HS.gold, gx + dx, gy + dy); g.globalAlpha = 1; }
    blit(g, s, hero.x, hero.y + 1, { flip: hero.face < 0, flash: hero.flash > 0 });
  }
  if (hero.cls === 'melee' && hero.swing > 0) drawSword();
  if (hero.cls === 'ranged') drawBow();
  if (hero.cls === 'magic' && hero.face >= 0) drawStaff();
  if (G.lvlFx > 0) { G.lvlFx -= 1 / 60; for (let i = 0; i < 2; i++) G.parts.push({ x: hero.x + rf(-6, 6), y: hero.y - rf(0, 14), vx: 0, vy: -30, g: 0, life: 0.5, t: 0, col: pick(['#73eff7', '#ffffff']), sz: 1, k: 'spark' }); }
}
function drawProj(p) {
  const x = Math.round(p.x), y = Math.round(p.y);
  switch (p.k) {
    case 'arrow': { const c = Math.cos(p.ang || 0), s = Math.sin(p.ang || 0); pxLine(g, x - c * 4, y - s * 4, x - c, y - s, '#8f5a36'); R_(g, x, y, 1, 1, '#ffffff'); R_(g, Math.round(x - c * 4), Math.round(y - s * 4), 1, 1, '#e43b44'); break; }
    case 'harrow': { const c = Math.cos(p.ang || 0), s = Math.sin(p.ang || 0); pxLine(g, x - c * 6, y - s * 6, x - c, y - s, '#c28a56'); R_(g, x, y, 1, 1, '#ffffff'); R_(g, Math.round(x - c), Math.round(y - s), 1, 1, '#c7cfdd');
      const fc = p.ice ? '#73eff7' : '#a7f070'; R_(g, Math.round(x - c * 6), Math.round(y - s * 6), 1, 1, fc); R_(g, Math.round(x - c * 5 - s), Math.round(y - s * 5 + c), 1, 1, fc); break; }
    case 'orb': { const c1 = p.ice ? '#41a6f6' : '#cd6093', c2 = p.ice ? '#73eff7' : '#ff9ad5'; disc(g, x, y, 4, OUT, 'fill'); disc(g, x, y, 3, c1, 'fill'); disc(g, x, y, 2, c2, 'fill'); R_(g, x - 1, y - 1, 1, 1, '#ffffff'); break; }
    case 'stone': R_(g, x - 1, y - 1, 2, 2, '#8a8fa3'); R_(g, x - 1, y - 1, 1, 1, '#c9ccd8'); break;
    case 'ball': R_(g, x - 1, y - 2, 3, 4, OUT); R_(g, x - 2, y - 1, 5, 2, OUT); R_(g, x - 1, y - 1, 2, 2, '#3d4152'); R_(g, x - 1, y - 1, 1, 1, '#8a8fa3'); break;
    case 'fireball': disc(g, x, y, 3, '#e43b44', 'fill'); disc(g, x, y, 2, '#feae34', 'fill'); R_(g, x, y, 1, 1, '#fff3b0'); break;
    case 'shell': case 'oil': { const z = Math.round(p.z || 0); R_(g, x - 1, y, 3, 1, 'rgba(20,16,30,0.45)');
      if (p.k === 'shell') { disc(g, x, y - z, 3, OUT, 'fill'); disc(g, x, y - z, 2, '#3d4152', 'fill'); R_(g, x - 1, y - z - 1, 1, 1, '#8a8fa3'); }
      else { disc(g, x, y - z, 2, '#2b1a10', 'fill'); R_(g, x, y - z, 1, 1, '#f77622'); } break; }
    case 'bolt': { const c = Math.cos(p.ang), s = Math.sin(p.ang); pxLine(g, x - c * 8, y - s * 8, x, y, '#c7cfdd'); pxLine(g, x - c * 8, y - s * 8, x - c * 6, y - s * 6, '#8f5a36'); R_(g, x, y, 1, 1, '#ffffff'); break; }
    case 'slash': { const a = 1 - p.d / p.max; g.globalAlpha = Math.max(0.2, a); pxArc(g, x - Math.cos(p.ang) * 4, y - Math.sin(p.ang) * 4, 5, 8, p.ang - 1, p.ang + 1, p.ice ? '#c7f6ff' : '#73eff7'); pxArc(g, x - Math.cos(p.ang) * 4, y - Math.sin(p.ang) * 4, 7, 8, p.ang - 0.8, p.ang + 0.8, '#ffffff'); if (p.ice && Math.floor(p.d) % 6 < 2) R_(g, Math.round(x - p.vx * 0.04), Math.round(y - p.vy * 0.04), 1, 1, '#ffffff'); g.globalAlpha = 1; break; }
  }
}
let LC = null;
const HOLES = new Map();
function holeImg(r) { r = Math.max(2, Math.round(r)); let c = HOLES.get(r); if (c) return c;
  c = mk(r * 2 + 1, r * 2 + 1); c.r = r; const h = c.getContext('2d');
  h.globalAlpha = 0.3; disc(h, r, r, r, '#fff', 'fill'); h.globalAlpha = 0.35; disc(h, r, r, r * 0.7, '#fff', 'fill'); h.globalAlpha = 0.5; disc(h, r, r, r * 0.42, '#fff', 'fill');
  HOLES.set(r, c); return c; }
function drawLighting() {
  const dk = TH.dark + (G.blood ? 0.12 : 0); if (dk <= 0) return;
  if (!LC || LC.width !== MW || LC.height !== MH) LC = mk(MW, MH);
  const l = LC.getContext('2d'); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, MW, MH);
  l.globalAlpha = dk; l.fillStyle = G.blood ? '#2a0410' : TH.darkCol; l.fillRect(0, 0, MW, MH); l.globalAlpha = 1;
  l.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { const h = holeImg(r); l.drawImage(h, Math.round(x) - h.r, Math.round(y) - h.r); };
  if (!hero.dead) hole(hero.x, hero.y - 6, 36 + (G.frenzyT > 0 ? 8 : 0));
  hole(MAP.castle.x, MH - 14, 34); hole(MAP.gacha.x, MAP.gacha.y - 14, 22);
  for (const t of G.towers) hole(t.x, t.y - 4, t.type === 'frost' || t.type === 'cauldron' ? 24 : 16);
  for (const s of MAP.starts) hole(s.x, s.y, 16);
  for (const z of G.zones) hole(z.x, z.y, z.r + 10);
  for (const f of G.fx) if (f.k === 'boom' && f.t >= 0) hole(f.x, f.y, f.r * 1.6);
  for (const p of G.projs) if (p.k === 'fireball' || p.k === 'oil') hole(p.x, p.y - (p.z || 0), 10);
  for (const c of G.comps) if (c.id === 'dragonling' || c.id === 'mage') hole(c.x, c.y - 8, 14);
  l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
  g.drawImage(LC, 0, 0);
  if (G.blood) { g.globalAlpha = 0.08; R_(g, 0, 0, MW, MH, '#e43b44'); g.globalAlpha = 1; }
}

/* ---------- HUD ---------- */
function drawFrame() {
  R_(g, 0, 0, W, H, '#100c18');
  for (let y = TOP; y < H - BOT; y += 4) for (let x = (y / 4) % 2 ? 0 : 2; x < W; x += 4) if (x < MX - 1 || x > MX + MW) R_(g, x, y, 1, 1, '#1a1426');
  R_(g, MX - 1, MY - 1, MW + 2, MH + 2, '#05040a');
}
function drawHUD() {
  // barra superior
  R_(g, 0, 0, W, TOP, '#1a1220'); R_(g, 0, TOP - 1, W, 1, OUT); R_(g, 0, TOP - 2, W, 1, '#3e2a1f');
  for (let x = 0; x < W; x += 6) R_(g, x, TOP - 2, 3, 1, '#5e3a26');
  const y = SAFE_T + 3;
  btn('pause', 2, y - 1, 13, 12, '', () => { if (G.state === 'play') { G.state = 'paused'; AU.play('click'); } }, { st: 'wood', draw: (x, yy) => { R_(g, x + 4, yy + 3, 2, 6, '#f6e6c4'); R_(g, x + 7, yy + 3, 2, 6, '#f6e6c4'); } });
  // vida del castillo
  const hpLow = G.castleHp / G.castleMax < 0.3 && Math.floor(G.rt * 4) % 2 === 0;
  blit(g, ART.icon.wall, 22, y + 9, { ax: 0.5 });
  txt(g, G.castleHp + '', 29, y + 1, hpLow ? '#e43b44' : '#f6e6c4', { sh: OUT, m: 1 });
  // nivel
  const lx = 29 + textW(G.castleHp + '') + 6;
  R_(g, lx, y - 1, 26, 11, OUT); R_(g, lx + 1, y, 24, 9, '#29366f'); R_(g, lx + 1, y, 24, 1, '#3b5dc9');
  txt(g, 'NV' + G.level, lx + 13, y + 1, '#73eff7', { a: 'c', sh: '#101a3a', m: 1 });
  // oleada
  const wv = G.wave === 0 ? 'PREPÁRATE' : 'OLEADA ' + G.wave + (G.endless ? '' : '/30');
  txt(g, wv, Math.max(lx + 30 + textW(wv) / 2, W / 2 + 8), y + 1, G.bossRef ? '#e43b44' : '#ffe478', { a: 'c', sh: OUT, m: 1 });
  // oro
  const gs = Math.floor(G.gold) + ''; const pulse = G.goldPulse > 0 ? -1 : 0;
  txt(g, gs, W - 4, y + 1 + pulse, G.goldPulse > 0 ? '#ffffff' : '#ffe478', { a: 'r', sh: OUT, m: 1 });
  const gx = W - 4 - textW(gs) - 8; coinIcon(gx, y + 1 + pulse); HUDGOLD.x = gx + 3; HUDGOLD.y = y + 3;
  // XP
  const bw = W - 8, bx = 4, byy = TOP - 7; R_(g, bx - 1, byy - 1, bw + 2, 5, OUT); R_(g, bx, byy, bw, 3, '#14204a');
  const xw = Math.round(bw * clamp(G.xp / G.xpNeed, 0, 1)); R_(g, bx, byy, xw, 3, '#41a6f6'); R_(g, bx, byy, xw, 1, '#73eff7');
  for (let i = 1; i < 10; i++) R_(g, bx + Math.round(bw * i / 10), byy, 1, 3, 'rgba(20,16,30,0.5)');
  // jefe
  if (G.bossRef && !G.bossRef.dead) { const b = G.bossRef, w = W - 40, x0 = 20, y0 = TOP + 3;
    txt(g, b.d.name, W / 2, y0, '#ffffff', { a: 'c', m: 2, sh: OUT });
    R_(g, x0 - 1, y0 + 10, w + 2, 6, OUT); R_(g, x0, y0 + 11, w, 4, '#3a0f1a'); const hw = Math.round(w * b.hp / b.maxHp); R_(g, x0, y0 + 11, hw, 4, '#b13e53'); R_(g, x0, y0 + 11, hw, 1, '#e43b44'); }
  // combo
  if (G.combo >= 3 && G.frenzyT <= 0) { const cy = MY + 6; txt(g, 'COMBO X' + G.combo, MX + 4, cy, G.combo > 15 ? '#feae34' : '#ffffff', { m: 2, sh: OUT });
    const w = 50; R_(g, MX + 4, cy + 10, w, 2, OUT); R_(g, MX + 4, cy + 10, Math.round(w * Math.min(1, G.combo / 25)), 2, '#feae34'); }
  if (G.frenzyT > 0) txt(g, '¡FRENESÍ! ' + Math.ceil(G.frenzyT), MX + 4, MY + 6, Math.floor(G.rt * 8) % 2 ? '#feae34' : '#ffffff', { m: 2, sh: OUT });
  // habilidad: Carga
  if (G.state === 'play' && !G.sel && hero) { const bs = 32, abx = W - bs - 6, aby = H - BOT - bs - 8, ready = hero.abCd <= 0 && !hero.dead;
    if (ready) { g.globalAlpha = 0.45 + 0.35 * Math.sin(G.rt * 6); R_(g, abx - 2, aby - 2, bs + 4, bs + 5, '#ffe478'); g.globalAlpha = 1; }
    btn('ab', abx, aby, bs, bs, '', useAbility, { st: ready ? 'gold' : 'off', draw: (x, y) => { const ic = ART.icon[{ melee: 'charge', ranged: 'volley', magic: 'nova' }[hero.cls]]; g.drawImage(ic.c, Math.round(x + bs / 2 - ic.w), y + 3, ic.w * 2, ic.h * 2);
      if (!ready) { g.globalAlpha = 0.65; R_(g, x + 1, y + 1, bs - 2, Math.round((bs - 2) * clamp(hero.abCd / hero.abMax, 0, 1)), '#0a0812'); g.globalAlpha = 1; if (!hero.dead) txt(g, Math.ceil(hero.abCd) + '', x + bs / 2, y + 8, '#ffffff', { a: 'c', m: 2, sh: OUT }); }
      txt(g, CLASSES[hero.cls].ab, x + bs / 2, y + bs - 10, ready ? '#ffffff' : '#8a8698', { a: 'c', m: 1, sh: OUT }); } }); }
  // barra inferior
  const by0 = H - BOT; R_(g, 0, by0, W, BOT, '#1a1220'); R_(g, 0, by0, W, 1, OUT); R_(g, 0, by0 + 1, W, 1, '#5e3a26'); R_(g, 0, by0 + 2, W, 1, '#3e2a1f');
  if (G.state === 'place') { drawPlaceBar(by0); return; }
  if (G.sel && G.state === 'play') drawTowerPanel(by0);
  // bandeja de estructuras
  const groups = []; G.tray.forEach((it, i) => { const k = it.type + it.lvl + '_' + it.br; let gr = groups.find(q => q.k === k); if (!gr) { gr = { k, type: it.type, lvl: it.lvl, br: it.br, idx: i, n: 0 }; groups.push(gr); } gr.n++; });
  const maxSlots = Math.floor((W - 76) / 25);
  if (!groups.length) txt(g, G.wave < 1 && G.level < 2 ? 'SUBE DE NIVEL: GANA TORRES' : 'SIN ESTRUCTURAS', 6, by0 + 10, '#5e586e', { m: 0 });
  groups.slice(0, maxSlots).forEach((gr, i) => {
    const sx = 4 + i * 25, sy = by0 + 6;
    btn('tray' + i, sx, sy, 23, 32, '', () => { if (G.state === 'play') { enterPlace(gr.idx); AU.play('click'); } }, { st: 'wood', draw: (x, yy) => {
      R_(g, x + 2, yy + 2, 19, 27, '#2a1c14');
      const s = ART[TOWERS[gr.type].spr]; g.save(); g.beginPath(); g.rect(x + 2, yy + 2, 19, 27); g.clip(); g.drawImage(s.c, Math.round(x + 11.5 - s.w / 2), Math.round(yy + 29 - s.h + (s.h > 27 ? 2 : 0))); g.restore();
      if (gr.br != null) txt(g, gr.br ? 'B' : 'A', x + 3, yy + 2, gr.br ? '#73eff7' : '#feae34', { m: 2, sh: OUT }); else if (gr.lvl > 1) txt(g, gr.lvl + '', x + 3, yy + 2, '#ffe478', { m: 2, sh: OUT });
      if (gr.n > 1) txt(g, 'X' + gr.n, x + 21, yy + 22, '#ffffff', { a: 'r', m: 2, sh: OUT });
      if (Math.floor(G.rt * 2) % 2 === 0) { R_(g, x + 1, yy + 1, 21, 1, '#ffe478'); }
    } });
  });
  if (groups.length > maxSlots) txt(g, '+' + (groups.length - maxSlots), 4 + maxSlots * 25, by0 + 18, '#ffe478', { m: 1, sh: OUT });
  // botón siguiente oleada
  const nx = W - 68, ny = by0 + 6, bonus = Math.max(1, Math.round(G.waveT * (1 + G.wave * 0.12)));
  btn('next', nx, ny, 64, 32, '', callNext, { st: G.hold ? 'off' : 'red', dis: G.hold, draw: (x, yy) => {
    if (G.hold) { txt(g, G.bossRef ? '¡JEFE!' : 'LIMPIA', x + 32, yy + 7, '#c7cfdd', { a: 'c', sh: OUT, m: 1 }); txt(g, 'EL REINO', x + 32, yy + 17, '#8a8698', { a: 'c', sh: OUT, m: 1 }); return; }
    txt(g, G.wave === 0 ? '¡A LUCHAR!' : 'LLAMAR', x + 32, yy + 4, '#ffffff', { a: 'c', sh: '#2a0812', m: 1 });
    coinIcon(x + 14, yy + 14); txt(g, '+' + bonus, x + 22, yy + 14, '#ffe478', { sh: '#2a0812', m: 1 });
    const w = 56, f = clamp(G.waveT / G.waveMax, 0, 1); R_(g, x + 4, yy + 25, w, 3, '#2a0812'); R_(g, x + 4, yy + 25, Math.round(w * f), 3, f < 0.25 ? '#ffe478' : '#f6e6c4');
  } });
}
function drawTowerPanel(by0) {
  const t = G.sel, d = TOWERS[t.type], st = tStats(t), B = t.br != null ? d.br[t.br] : null, choosing = t.lvl >= 3 && !B;
  const px = 3, pw = W - 6;
  const closeBtn = py => btn('cl', px + pw - 22, py, 16, 15, 'X', () => { G.sel = null; AU.play('click'); }, { st: 'red' });
  if (choosing) {
    const ph = 100, py = by0 - ph - 2; panel(px, py, pw, ph, 'dark', true);
    txt(g, d.short + ' NV3', px + 7, py + 6, '#ffe478', { sh: OUT, m: 1 });
    txt(g, 'ELIGE UNA RAMA', px + pw - 7, py + 6, '#c7cfdd', { a: 'r' });
    const bw = Math.floor((pw - 18) / 2), cost = brCost(t), can = G.gold >= cost;
    d.br.forEach((b, i) => {
      const bx = px + 6 + i * (bw + 6), by = py + 17, col = i ? '#73eff7' : '#ffe478';
      btn('br' + i, bx, by, bw, 60, '', () => chooseBranch(t, i), { st: can ? 'wood' : 'off', draw: (x, y) => {
        R_(g, x + 3, y + 2, bw - 6, 1, col);
        txt(g, b.name, x + Math.floor(bw / 2), y + 5, col, { a: 'c', sh: OUT, m: 1 });
        wrapTxt(b.desc, bw - 8).slice(0, 3).forEach((l, k) => txt(g, l, x + Math.floor(bw / 2), y + 16 + k * 9, '#f6e6c4', { a: 'c' }));
        const cw = textW(cost + '') + 9; coinIcon(x + Math.floor(bw / 2 - cw / 2), y + 49); txt(g, cost + '', x + Math.floor(bw / 2 - cw / 2) + 9, y + 49, can ? '#ffe478' : '#e86a7a', { sh: OUT, m: 1 });
      } });
    });
    btn('mv', px + 6, py + ph - 20, 50, 15, 'MOVER', () => moveTower(t), { st: 'wood' }); closeBtn(py + ph - 20);
    return;
  }
  const nt = t.lvl < 3 ? tStats({ type: t.type, lvl: t.lvl + 1, buff: t.buff, rateBuff: t.rateBuff, syn: t.syn }) : null;
  const lines = [];
  if (t.type === 'mine') lines.push(['ORO', st.gold + '/' + st.rate.toFixed(1) + 'S', nt && (nt.gold + '/' + nt.rate.toFixed(1) + 'S')]);
  else if (t.type === 'banner') { lines.push(['BONO', '+' + Math.round(st.buffAmt * 100) + '%', nt && ('+' + Math.round(nt.buffAmt * 100) + '%')]); lines.push(['ALCANCE', Math.round(st.range), nt && Math.round(nt.range)]); }
  else { lines.push(['DAÑO', Math.round(st.dmg) + (st.multi > 1 ? 'X' + st.multi : ''), nt && (Math.round(nt.dmg) + (nt.multi > 1 ? 'X' + nt.multi : ''))]); lines.push(['ALCANCE', Math.round(st.range), nt && Math.round(nt.range)]); lines.push(['CADENCIA', st.rate.toFixed(1) + 'S', nt && nt.rate.toFixed(1) + 'S']); }
  if (B) wrapTxt(B.desc, pw - 44).slice(0, 2).forEach(l => lines.push([null, l, null, '#a7f070']));
  else if (t.lvl === 2) lines.push([null, 'EN NV3 ELIGES UNA ESPECIALIZACIÓN', null, '#8a8fa3']);
  for (const S of SYNERGIES) if (t.syn && t.syn[S.id]) lines.push(['SINERGIA', S.fx, null, '#ffe478']);
  const ph = Math.max(64, 22 + lines.length * 9 + 20), py = by0 - ph - 2;
  panel(px, py, pw, ph, 'dark', true);
  R_(g, px + 6, py + 6, 24, 34, '#120c18'); const s = ART[d.spr]; g.drawImage(s.c, Math.round(px + 18 - s.w / 2), Math.round(py + 39 - s.h));
  txt(g, B ? B.name : d.short, px + 36, py + 6, B ? (t.br ? '#73eff7' : '#ffe478') : '#ffe478', { sh: OUT, m: 1 });
  for (let i = 0; i < 3; i++) { const qx = px + pw - 12 - (2 - i) * 6, qy = py + 7; R_(g, qx, qy, 5, 5, OUT); R_(g, qx + 1, qy + 1, 3, 3, i < t.lvl ? (B ? (t.br ? '#73eff7' : '#feae34') : '#feae34') : '#3d3152'); }
  lines.forEach((ln, i) => { const y = py + 17 + i * 9;
    if (ln[0] == null) { txt(g, ln[1], px + 36, y, ln[3] || '#c7cfdd'); return; }
    txt(g, ln[0], px + 36, y, '#8a8fa3'); txt(g, ln[1] + '', px + 86, y, ln[3] || '#f6e6c4');
    if (ln[2] != null) txt(g, '→ ' + ln[2], px + 86 + textW(ln[1] + '') + 4, y, '#a7f070'); });
  const by = py + ph - 20;
  if (t.lvl < 3) { const cost = upCost(t), can = G.gold >= cost;
    btn('up', px + 6, by, 84, 15, '', () => upgradeTower(t), { st: can ? 'gold' : 'off', draw: (x, yy) => {
      txt(g, 'MEJORAR', x + 5, yy + 4, '#ffffff', { sh: '#3a1a04', m: 1 }); coinIcon(x + 52, yy + 4); txt(g, cost + '', x + 80, yy + 4, can ? '#ffe478' : '#e86a7a', { a: 'r', sh: '#3a1a04', m: 1 }); } }); }
  else txt(g, 'ESPECIALIZADA', px + 8, by + 4, '#8a8fa3');
  btn('mv', px + 94, by, 44, 15, 'MOVER', () => moveTower(t), { st: 'wood' }); closeBtn(by);
}
function drawPlaceBar(by0) {
  const it = G.tray[G.placeIdx]; if (!it) { G.state = 'play'; return; }
  const ok = validTile(G.ghost.tx, G.ghost.ty);
  txt(g, it.br != null ? TOWERS[it.type].br[it.br].name : TOWERS[it.type].short + (it.lvl > 1 ? ' NV' + it.lvl : ''), 6, by0 + 6, '#ffe478', { sh: OUT, m: 1 });
  if (ok && G.placeSyn && G.placeSyn.length) txt(g, 'SINERGIA: ' + G.placeSyn.join(', '), 6, by0 + 16, Math.floor(G.rt * 4) % 2 ? '#ffe478' : '#feae34');
  else txt(g, ok ? 'TOCA EL MAPA PARA MOVER' : 'NO SE PUEDE CONSTRUIR AHÍ', 6, by0 + 16, ok ? '#8a8fa3' : '#e86a7a');
  btn('ok', W - 118, by0 + 26, 70, 15, 'CONSTRUIR', confirmPlace, { st: ok ? 'green' : 'off', dis: !ok });
  btn('ko', W - 44, by0 + 26, 40, 15, 'LUEGO', () => { G.state = 'play'; AU.play('click'); }, { st: 'wood' });
}

/* ---------- Superposiciones ---------- */
function drawAnnounce(rdt) {
  const a = G.ann[0]; if (!a) return; a.t += rdt; if (a.t > a.dur) { G.ann.shift(); return; }
  const k = a.t / a.dur, inK = ease(a.t / 0.25), out = a.t > a.dur - 0.3 ? 1 - (a.t - (a.dur - 0.3)) / 0.3 : 1;
  const y = Math.round(MY + MH * 0.3);
  g.globalAlpha = 0.75 * out; R_(g, 0, y - 6, W, a.sub ? 30 : 22, '#0a0812'); g.globalAlpha = out;
  R_(g, Math.round(W / 2 - W * 0.5 * inK), y - 6, Math.round(W * inK), 1, a.col); R_(g, Math.round(W / 2 - W * 0.5 * inK), y + (a.sub ? 23 : 15), Math.round(W * inK), 1, a.col);
  const sc = textW(a.title, 2) < W - 10 ? 2 : 1; const off = Math.round((1 - inK) * 30);
  txt(g, a.title, W / 2 + off, y - 1 + (sc === 1 ? 3 : 0), a.col, { a: 'c', sc, m: 1, sh: OUT });
  if (a.sub) txt(g, a.sub, W / 2 - off, y + 14, '#f6e6c4', { a: 'c', m: 1, sh: OUT });
  g.globalAlpha = 1; void k;
}
function drawToast(rdt) {
  const t = G.toast; if (!t) return; t.t += rdt; if (t.t > t.dur) { G.toast = null; return; }
  const a = Math.min(1, t.t * 5, (t.dur - t.t) * 4); const lines = wrapTxt(t.s, W - 24); const h = lines.length * 9 + 7; const y = MY + 22;
  g.globalAlpha = a; panel(6, y, W - 12, h, 'parch'); lines.forEach((l, i) => txt(g, l, W / 2, y + 4 + i * 9, '#3e2a1f', { a: 'c' })); g.globalAlpha = 1;
}
function drawLevelUp(rdt) {
  G.cardT += rdt; dim(0.72);
  const t = G.cardT;
  for (let i = 0; i < 14; i++) { const a = t * 0.6 + i * 0.45; R_(g, Math.round(W / 2 + Math.cos(a) * (60 + i * 4)), Math.round(TOP + 30 + Math.sin(a) * 20), 1, 1, i % 2 ? '#73eff7' : '#ffe478'); }
  const ty = TOP + 12; const s = easeBack(t / 0.4);
  txt(g, '¡NIVEL ' + G.level + '!', W / 2, ty + Math.round((1 - s) * -20), '#73eff7', { a: 'c', sc: 2, m: 1, sh: OUT });
  txt(g, 'ELIGE UNA MEJORA', W / 2, ty + 20, '#f6e6c4', { a: 'c', m: 1, sh: OUT });
  const top = ty + 34, avail = H - top - BOT * 0.4 - 30; const ch = Math.min(70, Math.floor(avail / 3) - 6);
  G.cards.forEach((c, i) => {
    const k = easeBack((t - 0.15 - i * 0.08) / 0.35); const x = 8 + Math.round((1 - k) * W), y = top + i * (ch + 6);
    drawCard(c, x, y, W - 16, ch, i);
  });
  const rr = G.rerolls || 0, ry = top + 3 * (ch + 6) + 2, rw = 112;
  if (t > 0.45) btn('reroll', Math.round(W / 2 - rw / 2), ry, rw, 17, '', rerollCards, { st: rr > 0 ? 'wood' : 'off', draw: (x, y) => {
    const ic = ART.icon.dice; if (ic) g.drawImage(ic.c, x + 5, y + 3); txt(g, rr > 0 ? 'NUEVA TIRADA' : 'SIN TIRADAS', x + 18, y + 5, rr > 0 ? '#ffffff' : '#8a8698', { sh: OUT, m: 1 });
    for (let i = 0; i < 2; i++) { const px = x + rw - 20 + i * 7, py = y + 6; R_(g, px, py, 5, 5, OUT); R_(g, px + 1, py + 1, 3, 3, i < rr ? '#ffe478' : '#3d3152'); } } });
}
function cardInfo(c) {
  if (c.kind === 'tower') { const d = TOWERS[c.id]; const owned = G.towers.some(t => t.type === c.id) || G.tray.some(t => t.type === c.id);
    const partners = [...new Set(SYNERGIES.flatMap(S => S.a === c.id ? S.b : S.b.includes(c.id) ? [S.a] : []))].map(k => TOWERS[k].short);
    return { title: d.name, desc: d.desc + (partners.length ? ' Se potencia junto a ' + partners.join(' o ').toLowerCase() + '.' : ''), tag: owned ? '+1 ESTRUCTURA' : 'NUEVA', col: '#feae34', dark: '#6b3a10', glow: '#ffe478' }; }
  if (c.kind === 'evo') { const v = EVOLUTIONS.find(x => x.id === c.id); const vv = evoOf(v); return { title: vv.name, desc: vv.desc, tag: 'EVOLUCIÓN', col: '#feae34', dark: '#9c4a10', glow: '#fff3b0', icon: v.icon, evo: v }; }
  const u = UPGRADES.find(x => x.id === c.id), r = RARITY[u.rar], lv = hero.lv[u.id] || 0, ev = EVOLUTIONS.find(v => v.up === u.id);
  const uo = upOf(u);
  return { title: uo.name, desc: upDesc(u) + (ev && !hero.evo[ev.id] ? ' Al máximo + ' + TOWERS[ev.tower].short.toLowerCase() + ': evoluciona.' : ''), tag: lv ? 'NV ' + (lv + 1) : r.name, col: r.col, dark: r.dark, glow: r.glow, icon: uo.icon };
}
function drawCard(c, x, y, w, h, i) {
  const info = cardInfo(c), id = 'card' + i, pressed = UI.press === id; const yy = y + (pressed ? 1 : 0);
  R_(g, x + 1, yy, w - 2, h, OUT); R_(g, x, yy + 1, w, h - 2, OUT);
  R_(g, x + 1, yy + 1, w - 2, h - 2, info.col); R_(g, x + 2, yy + 2, w - 4, h - 4, info.dark);
  R_(g, x + 3, yy + 3, w - 6, h - 6, '#1d1628'); R_(g, x + 3, yy + 3, w - 6, Math.floor((h - 6) / 2), '#241b32');
  if (info.evo) { R_(g, x + 3, yy + 3, w - 6, h - 6, '#2a1a10'); const n = 2 * (w + h), q = Math.floor(G.rt * 60); for (let k = 0; k < 6; k++) { let d = (q + k * Math.floor(n / 6)) % n, px, py; if (d < w) { px = x + d; py = yy; } else if ((d -= w) < h) { px = x + w - 1; py = yy + d; } else if ((d -= h) < w) { px = x + w - 1 - d; py = yy + h - 1; } else { d -= w; px = x; py = yy + h - 1 - d; } R_(g, px - 1, py - 1, 3, 3, '#fff3b0'); } }
  if (Math.floor((G.cardT * 1.5 + i * 0.3) * 10) % 20 < 2) R_(g, x + 3, yy + 3, w - 6, 1, info.glow);
  // icono
  const ix = x + 6, iy = yy + 6, iw = 30, ih = h - 12; R_(g, ix, iy, iw, ih, '#120c18'); R_(g, ix, iy, iw, 1, info.dark);
  if (c.kind === 'tower') { const s = ART[TOWERS[c.id].spr]; g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip(); g.drawImage(s.c, Math.round(ix + iw / 2 - s.w / 2), Math.round(iy + ih - 2 - s.h + (s.h > ih - 2 ? s.h - ih + 4 : 0))); g.restore(); }
  else { const s = ART.icon[info.icon]; g.drawImage(s.c, Math.round(ix + iw / 2 - s.w), Math.round(iy + ih / 2 - s.h), s.w * 2, s.h * 2); }
  const tx = ix + iw + 5;
  txt(g, info.title, tx, yy + 6, info.col, { sh: OUT, m: 1 });
  const tw = textW(info.tag) + 6; R_(g, x + w - tw - 5, yy + 5, tw, 9, info.dark); txt(g, info.tag, x + w - 8, yy + 6, info.glow, { a: 'r' });
  const lines = wrapTxt(info.desc, w - (tx - x) - 6);
  lines.slice(0, Math.floor((h - 18) / 9)).forEach((l, k) => txt(g, l, tx, yy + 18 + k * 9, '#c7cfdd'));
  UI.list.push({ id, x, y, w, h, fn: () => { if (G.cardT > 0.45) applyCard(c); } });
}
function drawGachaScene(rdt) {
  const gc = G.gacha; gc.t += rdt; const t = gc.t, r = RARITY[gc.rar];
  dim(Math.min(0.82, t * 2));
  const cx = W / 2, cy = Math.round(H * 0.42);
  if (t < 1.6) {
    const s = ART.gacha, sc = 3, shake = t < 1 ? Math.round(Math.sin(t * 60) * 2) : 0;
    g.drawImage(s.c, Math.round(cx - s.w * sc / 2) + shake, Math.round(cy - s.h * sc / 2), s.w * sc, s.h * sc);
    const cols = ['#e43b44', '#41a6f6', '#feae34', '#cd6093', '#38b764', '#ffffff'];
    const dcx = cx - s.w * sc / 2 + 13 * sc + shake, dcy = cy - s.h * sc / 2 + 9 * sc;
    for (let k = 0; k < 8; k++) { const a = t * 14 + k * 0.8, rr = 4 + (k % 3) * 4; R_(g, Math.round(dcx + Math.cos(a) * rr) - 3, Math.round(dcy + Math.sin(a) * rr * 0.8), 6, 6, cols[k % cols.length]); }
    if (t > 1.0) { const k = (t - 1.0) / 0.6; const oy = cy + s.h * sc / 2 - 30 + Math.round(ease(k) * 40) - Math.round(Math.abs(Math.sin(k * 9)) * 10 * (1 - k)); disc(g, cx, oy, 6, r.col, 'fill'); R_(g, cx - 2, oy - 3, 2, 2, '#ffffff'); if (!gc.dropSfx) { gc.dropSfx = 1; AU.play('drop'); } }
    txt(g, 'EL RELICARIO GIRA...', W / 2, Math.round(cy + s.h * sc / 2 + 18), '#f6e6c4', { a: 'c', m: 1, sh: OUT });
  } else {
    if (!gc.revSfx) { gc.revSfx = 1; AU.play('rev' + gc.rar); addShake(1.5 + gc.rar); }
    const k = t - 1.6;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + k * 0.5; const len = 60 + gc.rar * 20; g.globalAlpha = 0.25 + 0.1 * gc.rar; pxLine(g, cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len, i % 2 ? r.col : r.glow); }
    g.globalAlpha = 1;
    if (k < 0.15) { g.globalAlpha = 1 - k / 0.15; R_(g, 0, 0, W, H, '#ffffff'); g.globalAlpha = 1; }
    const s = ART[gc.id], sc = 4, bob = Math.round(Math.sin(k * 3) * 2);
    disc(g, cx, cy + 4, 26, r.dark, 'fill'); disc(g, cx, cy + 4, 26, r.col, 'ring'); disc(g, cx, cy + 4, 24, r.glow, 'dither');
    g.drawImage(s.c, Math.round(cx - s.w * sc / 2), Math.round(cy - s.h * sc / 2) + bob, s.w * sc, s.h * sc);
    for (let i = 0; i < 3 + gc.rar; i++) { const a = k * 2 + i * 2.1; R_(g, Math.round(cx + Math.cos(a) * 34), Math.round(cy + Math.sin(a) * 22), 2, 2, r.glow); }
    const d = COMPANIONS[gc.id]; const py = cy + 40;
    panel(10, py, W - 20, 64, 'dark', true);
    txt(g, r.name, W / 2, py + 6, r.col, { a: 'c', m: 1, sh: OUT });
    txt(g, d.name, W / 2, py + 17, '#ffffff', { a: 'c', sc: textW(d.name, 2) < W - 30 ? 2 : 1, m: 1, sh: OUT });
    const owned = G.comps.find(c => c.id === gc.id);
    txt(g, gc.isNew ? '¡NUEVO COMPAÑERO!' : 'REPETIDO · SUBE A ' + Math.min(5, (owned ? owned.stars : 1) + 1) + ' ESTRELLAS', W / 2, py + 35, gc.isNew ? '#a7f070' : '#ffe478', { a: 'c' });
    wrapTxt(d.desc, W - 36).slice(0, 2).forEach((l, i) => txt(g, l, W / 2, py + 45 + i * 9, '#c7cfdd', { a: 'c' }));
    if (k > 0.7 && Math.floor(G.rt * 2) % 2 === 0) txt(g, 'TOCA PARA CONTINUAR', W / 2, py + 72, '#f6e6c4', { a: 'c', m: 1, sh: OUT });
  }
  txt(g, 'SIGUIENTE TIRADA: ' + gachaCost(), W / 2, H - 14 - SAFE_B, '#8a8698', { a: 'c' });
  if (G.pity >= 7) txt(g, 'ÉPICO GARANTIZADO EN ' + (10 - G.pity), W / 2, H - 24 - SAFE_B, '#cd6093', { a: 'c' });
}
function overlayPanel(title, col, lines, buttons) {
  dim(0.75); const h = 50 + lines.length * 10 + buttons.length * 20; const y = Math.round(H / 2 - h / 2);
  panel(10, y, W - 20, h, 'dark', true);
  txt(g, title, W / 2, y + 9, col, { a: 'c', sc: textW(title, 2) < W - 30 ? 2 : 1, m: 1, sh: OUT });
  lines.forEach((l, i) => txt(g, l[0], W / 2, y + 32 + i * 10, l[1] || '#c7cfdd', { a: 'c' }));
  buttons.forEach((b, i) => btn(b.id, 24, y + 38 + lines.length * 10 + i * 20, W - 48, 16, b.label, b.fn, { st: b.st || 'wood' }));
}
function drawPause() {
  overlayPanel('PAUSA', '#ffe478', [['OLEADA ' + G.wave + ' · NIVEL ' + G.level], ['ENEMIGOS ABATIDOS: ' + G.kills], ['COMPAÑEROS: ' + G.comps.length]], [
    { id: 'res', label: 'CONTINUAR', st: 'gold', fn: () => { G.state = 'play'; } },
    { id: 'snd', label: 'SONIDO: ' + (AU.on ? 'SÍ' : 'NO'), fn: () => { AU.setOn(!AU.on); SAVE.snd = AU.on; save(); } },
    { id: 'mus', label: 'MÚSICA: ' + (AU.mus ? 'SÍ' : 'NO'), fn: () => { AU.setMus(!AU.mus); SAVE.mus = AU.mus; save(); } },
    { id: 'shk', label: 'TEMBLOR: ' + (SAVE.shk === false ? 'NO' : 'SÍ'), fn: () => { SAVE.shk = SAVE.shk === false; G.shake = 0; save(); } },
    { id: 'quit', label: 'ABANDONAR', st: 'red', fn: () => { saveBest(); toTitle(); } }]);
}
function statLines() { return [['OLEADA ALCANZADA: ' + G.wave, '#ffe478'], ['NIVEL DEL HÉROE: ' + G.level], ['ENEMIGOS ABATIDOS: ' + G.kills], ['ORO REUNIDO: ' + G.goldTotal], ['MEJOR COMBO: ' + G.bestCombo], ['RÉCORD: OLEADA ' + (SAVE.best || 0), '#73eff7']]; }
function toTitle() { G.state = 'title'; layoutLocked = false; layout(); AU.title = true; }

/* ---------- Pantalla de título ---------- */
let TITLE_BG = null;
function buildTitleBG() {
  const c = mk(W, H), b = c.getContext('2d');
  const sky = ['#0b0918', '#120d24', '#1c1230', '#2a173a', '#3d1d44', '#572549', '#76304b', '#9a4049', '#c25a44'];
  const hz = Math.round(H * 0.62), bh = hz / sky.length;
  sky.forEach((col, i) => { R_(b, 0, Math.round(i * bh), W, Math.ceil(bh) + 1, col); if (i > 0) for (let x = 0; x < W; x += 2) R_(b, x + (i % 2), Math.round(i * bh), 1, 1, sky[i - 1]); });
  const rs = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < 70; i++) R_(b, Math.floor(rs(i) * W), Math.floor(rs(i + 100) * hz * 0.6), 1, 1, rs(i + 200) > 0.8 ? '#ffffff' : '#8a8fa3');
  const mx = Math.round(W * 0.8), my = Math.round(H * 0.33); disc(b, mx, my, 11, '#fff3b0'); disc(b, mx + 3, my - 3, 2, '#f2d3ab'); disc(b, mx - 4, my + 3, 2, '#f2d3ab');
  const ridge = (base, amp, col, seed, rough) => { for (let x = 0; x < W; x++) { const h = Math.sin(x * 0.03 + seed) * amp + Math.sin(x * 0.11 + seed * 2) * amp * 0.4 + (rough ? (rs(x + seed) * 3) : 0); R_(b, x, Math.round(base - h), 1, H, col); } };
  ridge(hz - 20, 18, '#3a1e3c', 1, true); ridge(hz - 4, 10, '#26142c', 4, false); ridge(hz + 14, 6, '#160d1c', 7, false);
  // castillo silueta
  const cxx = Math.round(W / 2), base = hz + 30, col = '#0c0812';
  R_(b, cxx - 40, base - 40, 80, 60, col);
  for (let x = cxx - 40; x < cxx + 40; x += 6) R_(b, x, base - 45, 4, 5, col);
  for (const tx of [cxx - 52, cxx + 34]) { R_(b, tx, base - 62, 18, 80, col); for (let x = tx; x < tx + 18; x += 5) R_(b, x, base - 66, 3, 4, col); for (let i = 0; i < 14; i++) R_(b, tx + 9 - Math.floor(i * 0.7), base - 80 + i, Math.floor(i * 1.4) + 1, 1, col); }
  R_(b, cxx - 12, base - 78, 24, 40, col); for (let i = 0; i < 18; i++) R_(b, cxx - Math.floor(i * 0.75), base - 96 + i, Math.floor(i * 1.5) + 1, 1, col);
  R_(b, cxx, base - 108, 1, 13, col); R_(b, 0, base + 10, W, H, '#08060c');
  R_(b, cxx - 9, base - 6, 18, 26, '#05040a');
  return { c, base, cxx };
}
function drawTitle(rdt) {
  if (!TITLE_BG || TITLE_BG.c.width !== W || TITLE_BG.c.height !== H) TITLE_BG = buildTitleBG();
  const t = G.rt, B = TITLE_BG; g.drawImage(B.c, 0, 0);
  const wins = [[-46, -50], [-46, -36], [40, -50], [40, -36], [-4, -66], [3, -66], [-22, -28], [18, -28]];
  wins.forEach(([dx, dy], i) => R_(g, B.cxx + dx, B.base + dy, 3, 4, (Math.sin(t * 3 + i * 1.7) > -0.6) ? '#ffcd75' : '#c97a1e'));
  for (let i = 0; i < 9; i++) { const yo = Math.round(Math.sin(t * 5 - i * 0.6) * 1.2 * i / 8); R_(g, B.cxx + 1 + i, B.base - 108 + yo, 1, 5, i % 3 === 0 ? '#feae34' : '#e43b44'); }
  if (!G.emb) G.emb = []; if (G.emb.length < 40 && R() < 0.5) G.emb.push({ x: rf(0, W), y: H, vx: rf(-6, 6), vy: rf(-30, -14), t: 0, l: rf(3, 7) });
  for (const e of G.emb) { e.t += rdt; e.x += (e.vx + Math.sin(e.t * 2) * 6) * rdt; e.y += e.vy * rdt; R_(g, Math.round(e.x), Math.round(e.y), 1, 1, e.t / e.l > 0.6 ? '#c97a1e' : '#ffcd75'); }
  G.emb = G.emb.filter(e => e.t < e.l);
  const ly = Math.round(H * 0.1) + SAFE_T; const s = easeBack(Math.min(1, t / 0.8));
  const sc = W >= 200 ? 4 : 3;
  bigText(g, 'ALMENA', W / 2, ly + Math.round((1 - s) * -40), sc, ['#fff3b0', '#ffe478', '#feae34', '#f77622', '#c25a24'], 'c');
  txt(g, 'ESPADA · ARCO · MAGIA', W / 2, ly + 7 * sc + 10, '#f6e6c4', { a: 'c', m: 1, sh: OUT });
  const by = Math.round(H * 0.7);
  btn('play', W / 2 - 55, by, 110, 22, '', openClassSel, { st: 'gold', draw: (x, y) => txt(g, 'JUGAR', x + 55, y + 4, '#ffffff', { a: 'c', sc: 2, m: 1, sh: '#5a2a08' }) });
  btn('tsnd', W / 2 - 55, by + 28, 53, 14, 'SONIDO ' + (AU.on ? 'SÍ' : 'NO'), () => { AU.setOn(!AU.on); SAVE.snd = AU.on; save(); AU.play('click'); }, { st: 'wood' });
  btn('tmus', W / 2 + 2, by + 28, 53, 14, 'MÚSICA ' + (AU.mus ? 'SÍ' : 'NO'), () => { AU.setMus(!AU.mus); SAVE.mus = AU.mus; save(); }, { st: 'wood' });
  if (SAVE.best) txt(g, 'RÉCORD: OLEADA ' + SAVE.best, W / 2, by + 50, '#73eff7', { a: 'c', m: 1, sh: OUT });
  txt(g, 'V1.0', W - 4, H - 10 - SAFE_B, '#3d3152', { a: 'r' });
}

/* ---------- Selector de clase ---------- */
function openClassSel() { G.state = 'class'; G.clsT = 0; layoutLocked = false; layout(); AU.title = true; }
function pickClass(id) { if (G.state !== 'class' || G.clsT < 0.4) return; SAVE.cls = id; save(); AU.title = false; AU.play('upgrade'); newRun(id); }
function drawClassSel(rdt) {
  if (!TITLE_BG || TITLE_BG.c.width !== W || TITLE_BG.c.height !== H) TITLE_BG = buildTitleBG();
  g.drawImage(TITLE_BG.c, 0, 0); g.globalAlpha = 0.6; R_(g, 0, 0, W, H, '#0a0810'); g.globalAlpha = 1;
  G.clsT = (G.clsT || 0) + rdt; const t = G.clsT;
  const top = SAFE_T + 12, foot = 30 + SAFE_B, gap = 7, ch = Math.min(92, Math.floor((H - top - 22 - foot - gap * 2) / 3));
  txt(g, 'ELIGE TU HÉROE', W / 2, top, '#ffe478', { a: 'c', sc: 2, m: 1, sh: OUT });
  CLASS_ORDER.forEach((id, i) => {
    const C = CLASSES[id], k = easeBack(clamp((t - 0.1 - i * 0.08) / 0.35, 0, 1)), w = W - 16, x = 8 + Math.round((1 - k) * W), y = top + 22 + i * (ch + gap);
    const bid = 'cls' + i, yy = y + (UI.press === bid ? 1 : 0), last = SAVE.cls === id;
    R_(g, x + 1, yy, w - 2, ch, OUT); R_(g, x, yy + 1, w, ch - 2, OUT);
    R_(g, x + 1, yy + 1, w - 2, ch - 2, C.col); R_(g, x + 2, yy + 2, w - 4, ch - 4, C.dark);
    R_(g, x + 3, yy + 3, w - 6, ch - 6, '#1d1628'); R_(g, x + 3, yy + 3, w - 6, Math.floor((ch - 6) / 2), '#241b32');
    if (Math.floor((t * 1.5 + i * 0.3) * 10) % 20 < 2) R_(g, x + 3, yy + 3, w - 6, 1, '#ffffff');
    // retrato animado
    const ix = x + 6, iy = yy + 6, iw = 38, ih = ch - 12; R_(g, ix, iy, iw, ih, '#120c18'); R_(g, ix, iy, iw, 1, C.dark); R_(g, ix, iy + ih - 7, iw, 7, '#1f1a2c');
    const HS = ART.heroes[id], sp = Math.floor(t * 4 + i) % 2 ? HS.B : HS.A, sw = sp.w * 2, sh = sp.h * 2, sx = Math.round(ix + iw / 2 - sw / 2), sy = Math.round(iy + ih / 2 - sh / 2) + 2; R_(g, ix + 4, sy + sh - 2, iw - 8, 2, '#2a2238');
    g.drawImage(sp.c, sx, sy, sw, sh);
    if (id === 'melee') { const sc = ART.sword; g.save(); g.translate(sx + sw - 4, sy + 22); g.rotate(-1.15); g.drawImage(sc, -4, -4, sc.width * 2, sc.height * 2); g.restore(); }
    if (id === 'ranged') { const b = ART.bows.base; g.drawImage(b, sx + sw - 6, sy + 10, b.width * 2, b.height * 2); }
    if (id === 'magic') { const s = ART.staffs.base; g.save(); g.translate(sx + sw - 2, sy + 30); g.rotate(-Math.PI / 2 + 0.15); g.drawImage(s, -2, -4, s.width * 2, s.height * 2); g.restore(); }
    // textos
    const tx = ix + iw + 6, tw = x + w - tx - 6;
    txt(g, C.name, tx, yy + 7, C.col, { sc: 2, sh: OUT, m: 1 });
    txt(g, C.tag, tx, yy + 24, '#f6e6c4', { sh: OUT, m: 1 });
    let ly = yy + 36; wrapTxt(C.desc, tw).forEach(l => { txt(g, l, tx, ly, '#c7cfdd'); ly += 9; }); ly += 4;
    wrapTxt(C.ab + ': ' + C.abDesc.toUpperCase(), tw).forEach(l => { txt(g, l, tx, ly, '#ffe478', { sh: OUT, m: 1 }); ly += 10; });
    if (last) { const lw = textW('ÚLTIMA') + 6; R_(g, x + w - lw - 5, yy + 5, lw, 9, C.dark); txt(g, 'ÚLTIMA', x + w - 8, yy + 6, '#ffffff', { a: 'r' }); }
    UI.list.push({ id: bid, x, y, w, h: ch, fn: () => pickClass(id) });
  });
  btn('back', W / 2 - 40, H - foot + 6, 80, 16, 'VOLVER', toTitle, { st: 'wood' });
}

/* ---------- Render principal ---------- */
function render(rdt) {
  UI.list = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (G.state === 'title') drawTitle(rdt);
  else if (G.state === 'class') drawClassSel(rdt);
  else {
    drawFrame(); drawWorld(); drawHUD(); drawAnnounce(rdt); if (G.state === 'play' || G.state === 'place') drawToast(rdt);
    if (G.state === 'place') { R_(g, 0, TOP, W, 12, 'rgba(10,8,16,0.8)'); txt(g, 'ELIGE DÓNDE CONSTRUIR', W / 2, TOP + 2, '#ffe478', { a: 'c', m: 1, sh: OUT }); }
    if (G.state === 'levelup') drawLevelUp(rdt);
    else if (G.state === 'gacha') drawGachaScene(rdt);
    else if (G.state === 'paused') drawPause();
    else if (G.state === 'realm') { G.overT += rdt; overlayPanel('¡REINO LIBERADO!', '#feae34', [['HAS VENCIDO AL JEFE DE ' + TH.name], ['OLEADA ' + G.wave + ' · NIVEL ' + G.level, '#ffe478'], ['TUS ESTRUCTURAS SE EMPACAN'], ['Y VIAJAN CONTIGO AL NUEVO REINO']],
      [{ id: 'nxt', label: 'SIGUIENTE REINO', st: 'gold', fn: () => { G.state = 'play'; startRealm(G.realm + 1); } }]); }
    else if (G.state === 'dying' || G.state === 'over') { if (G.state === 'over') overlayPanel('LA ALMENA HA CAÍDO', '#e43b44', statLines(), [{ id: 'again', label: 'REINTENTAR', st: 'gold', fn: openClassSel }, { id: 'menu', label: 'MENÚ', fn: toTitle }]); }
    else if (G.state === 'victory') overlayPanel('¡VICTORIA!', '#feae34', [['LOS TRES REINOS ESTÁN A SALVO', '#a7f070']].concat(statLines()), [
      { id: 'endl', label: 'MODO INFINITO', st: 'gold', fn: () => { G.endless = true; G.state = 'play'; startRealm(G.realm + 1); } }, { id: 'menu2', label: 'MENÚ', fn: toTitle }]);
    drawJoy();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0a0810'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, W, H, OX, OY, Math.round(W * SC), Math.round(H * SC));
}
function drawJoy() {
  const j = INPUT.joy; if (!j || G.state !== 'play') return;
  g.globalAlpha = 0.35; disc(g, j.ox, j.oy, 15, '#ffffff', 'ring'); disc(g, j.ox, j.oy, 14, '#ffffff', 'dither'); g.globalAlpha = 0.7;
  disc(g, j.ox + INPUT.jx * 12, j.oy + INPUT.jy * 12, 5, '#f6e6c4', 'fill'); disc(g, j.ox + INPUT.jx * 12, j.oy + INPUT.jy * 12, 5, OUT, 'ring'); g.globalAlpha = 1;
}

/* ---------- Entrada ---------- */
const INPUT = { jx: 0, jy: 0, joy: null, keys: {} };
const PTR = new Map();
function toL(e) { const r = cv.getBoundingClientRect(); const px = (e.clientX - r.left) * (cv.width / r.width), py = (e.clientY - r.top) * (cv.height / r.height); return { x: (px - OX) / SC, y: (py - OY) / SC }; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); AU.init(); AU.resume();
  try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  const p = toL(e); const b = hitBtn(p.x, p.y);
  if (b) { PTR.set(e.pointerId, { role: 'btn', id: b.id }); UI.press = b.id; return; }
  if (G.state === 'play') {
    if (p.y > H - BOT || p.y < TOP) { PTR.set(e.pointerId, { role: 'none' }); return; }
    if (!INPUT.joy) { INPUT.joy = { id: e.pointerId, ox: p.x, oy: p.y }; PTR.set(e.pointerId, { role: 'joy', sx: p.x, sy: p.y, t: performance.now(), moved: 0 }); }
    else PTR.set(e.pointerId, { role: 'tap', sx: p.x, sy: p.y, t: performance.now() });
  } else if (G.state === 'place') { PTR.set(e.pointerId, { role: 'drag' }); ghostTo(p); }
  else if (G.state === 'gacha') { if (G.gacha && G.gacha.t > 2.3) { finishGacha(); AU.play('click'); } PTR.set(e.pointerId, { role: 'none' }); }
  else PTR.set(e.pointerId, { role: 'none' });
}, { passive: false });
cv.addEventListener('pointermove', e => {
  const s = PTR.get(e.pointerId); if (!s) return; const p = toL(e);
  if (s.role === 'joy' && INPUT.joy) {
    const j = INPUT.joy; let dx = p.x - j.ox, dy = p.y - j.oy; const d = Math.hypot(dx, dy); s.moved = Math.max(s.moved, Math.hypot(p.x - s.sx, p.y - s.sy));
    if (d > 18) { j.ox = p.x - dx / d * 18; j.oy = p.y - dy / d * 18; dx = p.x - j.ox; dy = p.y - j.oy; }
    const m = Math.hypot(dx, dy) / 12; if (m < 0.15) { INPUT.jx = 0; INPUT.jy = 0; } else { const k = Math.min(1, m) / (m || 1); INPUT.jx = dx / 12 * k; INPUT.jy = dy / 12 * k; }
  } else if (s.role === 'drag') ghostTo(p);
});
function endPtr(e) {
  const s = PTR.get(e.pointerId); PTR.delete(e.pointerId); if (!s) return; const p = toL(e);
  if (s.role === 'btn') { const b = UI.list.find(q => q.id === s.id); if (b && UI.press === s.id && p.x >= b.x - 4 && p.y >= b.y - 4 && p.x < b.x + b.w + 4 && p.y < b.y + b.h + 4) { if (b.dis) AU.play('deny'); else { if (!/^card/.test(b.id)) AU.play('click'); b.fn(); } } UI.press = null; }
  else if (s.role === 'joy') { if (s.moved < 6 && performance.now() - s.t < 320) tapWorld(s.sx, s.sy); INPUT.joy = null; INPUT.jx = 0; INPUT.jy = 0; }
  else if (s.role === 'tap') { if (Math.hypot(p.x - s.sx, p.y - s.sy) < 8) tapWorld(s.sx, s.sy); }
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
function ghostTo(p) { const wx = p.x - MX, wy = p.y - MY - 10; if (p.y > H - BOT) return; G.ghost = { tx: clamp(Math.floor(wx / T), 0, COLS - 1), ty: clamp(Math.floor(wy / T), 0, ROWS - 1) }; }
function tapWorld(lx, ly) {
  if (G.state !== 'play') return;
  const wx = lx - MX, wy = ly - MY, gd = MAP.gacha;
  if (Math.abs(wx - gd.x) < 13 && wy < gd.y + 3 && wy > gd.y - 34) { if (G.nearGacha) tryPull(); else { toast('ACÉRCATE AL RELICARIO PARA TIRAR (' + gachaCost() + ' DE ORO)'); AU.play('click'); } return; }
  const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
  const t = G.towers.find(q => q.tx === tx && (q.ty === ty || q.ty === ty + 1 && wy % T > 4));
  if (t) { G.sel = G.sel === t ? null : t; AU.play('click'); return; }
  G.sel = null;
}
window.addEventListener('keydown', e => { INPUT.keys[e.code] = true; AU.init(); AU.resume();
  if (e.code === 'Space' && G.state === 'play') callNext();
  if ((e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'KeyJ') && G.state === 'play') useAbility();
  if (e.code === 'KeyP' || e.code === 'Escape') { if (G.state === 'play') G.state = 'paused'; else if (G.state === 'paused') G.state = 'play'; }
  if (G.state === 'levelup' && /Digit[123]/.test(e.code) && G.cardT > 0.45) applyCard(G.cards[+e.code.slice(5) - 1]);
  if (G.state === 'levelup' && e.code === 'KeyR') rerollCards();
  if (G.state === 'class' && /Digit[123]/.test(e.code)) pickClass(CLASS_ORDER[+e.code.slice(5) - 1]);
});
window.addEventListener('keyup', e => { INPUT.keys[e.code] = false; });
window.addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play') G.state = 'paused'; if (AU.ctx) AU.ctx.suspend(); } else if (AU.ctx) AU.ctx.resume(); });
document.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Bucle ---------- */
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, (now - lastT) / 1000); lastT = now; G.rt += rdt;
  if (G.state === 'play') { if (G.hitstop > 0) G.hitstop -= rdt; else update(rdt * (G.sel ? 0.35 : 1)); }
  else if (G.state === 'dying') { G.dieT += rdt; update(rdt * 0.2); if (G.dieT > 1.6) G.state = 'over'; }
  render(rdt);
}
buildArt(); layout(); requestAnimationFrame(frame);
