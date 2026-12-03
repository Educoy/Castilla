'use strict';
/* =========================================================
   ALMENA — lógica de juego
   ========================================================= */
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let W = 200, H = 400, SC = 1, OX = 0, OY = 0;
const buf = mk(W, H); let g = cx2(buf);
const T = 16; let TOP = 24, BOT = 46, COLS = 12, ROWS = 20, MX = 0, MY = 0, SAFE_T = 0, SAFE_B = 0, MW = 0, MH = 0;
let layoutLocked = false;
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none';
document.body.appendChild(probe);

function layout() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cw = window.innerWidth, ch = window.innerHeight;
  const dw = Math.round(cw * dpr), dh = Math.round(ch * dpr);
  cv.width = dw; cv.height = dh; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  const cs = getComputedStyle(probe); const st = parseFloat(cs.paddingTop) || 0, sb = parseFloat(cs.paddingBottom) || 0;
  if (!layoutLocked) {
    SC = Math.min(dw / 200, dh / 340); if (SC < 3) SC = Math.max(1, Math.floor(SC));
    W = clamp(Math.floor(dw / SC), 176, 256); H = clamp(Math.floor(dh / SC), 300, 620);
    if (W * SC > dw || H * SC > dh) SC = Math.min(dw / W, dh / H);
    SAFE_T = Math.ceil(st * dpr / SC); SAFE_B = Math.ceil(sb * dpr / SC);
    TOP = 24 + SAFE_T; BOT = 46 + SAFE_B;
    buf.width = W; buf.height = H; g = cx2(buf);
    COLS = Math.min(16, Math.floor(W / T)); ROWS = Math.floor((H - TOP - BOT) / T);
    MW = COLS * T; MH = ROWS * T;
    MX = Math.floor((W - MW) / 2); MY = TOP + Math.floor((H - TOP - BOT - MH) / 2);
  } else {
    SC = Math.min(dw / W, dh / H); if (SC >= 1 && SC < 3) SC = Math.floor(SC);
  }
  OX = Math.floor((dw - W * SC) / 2); OY = Math.floor((dh - H * SC) / 2);
  ctx.imageSmoothingEnabled = false;
}

const SAVE = (() => { try { return JSON.parse(localStorage.getItem('almena') || '{}'); } catch (e) { return {}; } })();
function addShake(v) { if (SAVE.shk === false) return; G.shake = Math.min(4.5, Math.max(G.shake, v)); }
function save() { try { localStorage.setItem('almena', JSON.stringify(SAVE)); } catch (e) { } }
AU.on = SAVE.snd !== false; AU.mus = SAVE.mus !== false;

let R = Math.random;
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const rf = (a, b) => a + R() * (b - a);
const pick = a => a[Math.floor(R() * a.length)];
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const G = { state: 'title', t: 0, rt: 0, time: 0 };
let hero = null, TH = THEMES[0], TA = null, BG = null, MAP = null, uid = 1;

/* ===================== MAPA ===================== */
function tryMain(endX, endY, force) {
  let x = ri(1, COLS - 2), y = 0; const cells = [[x, y]]; const sm = ROWS < 26; // mapa pequeño: camino más sinuoso para no acortar el recorrido
  while (y < endY - 2) {
    const len = ri(2, sm ? 3 : 4);
    for (let i = 0; i < len && y < endY - 2; i++) { y++; cells.push([x, y]); }
    if (y >= endY - 2) break;
    let nx, k = 0; do { nx = ri(1, COLS - 2); } while (Math.abs(nx - x) < (sm ? 4 : 3) && k++ < 30);
    while (x !== nx) { x += Math.sign(nx - x); cells.push([x, y]); }
  }
  while (x !== endX) { x += Math.sign(endX - x); cells.push([x, y]); }
  while (y < endY) { y++; cells.push([x, y]); }
  if (!force && cells.length < ROWS * (sm ? 2.1 : 1.7)) return null;
  return cells;
}
function tryBranch(main, grid) {
  const j = ri(Math.floor(main.length * 0.3), Math.floor(main.length * 0.7)); const [jx, jy] = main[j];
  if (jy < 3) return null;
  const left = R() < 0.5, ex = left ? 0 : COLS - 1, sy = ri(0, jy - 2), bx = ri(1, COLS - 2);
  const cells = []; let x = ex, y = sy; cells.push([x, y]);
  while (x !== bx) { x += Math.sign(bx - x); cells.push([x, y]); }
  while (y !== jy) { y += Math.sign(jy - y); cells.push([x, y]); }
  while (x !== jx) { x += Math.sign(jx - x); if (x === jx) break; cells.push([x, y]); }
  const last = cells[cells.length - 1]; if (Math.abs(last[0] - jx) + Math.abs(last[1] - jy) !== 1) return null;
  if (cells.length < 6) return null;
  const seen = new Set();
  for (let i = 0; i < cells.length; i++) {
    const [cx, cy] = cells[i]; const k = cx + ',' + cy; if (seen.has(k)) return null; seen.add(k);
    if (grid[cy][cx] !== 0) return null;
    const isLast = i === cells.length - 1;
    for (const [dx, dy] of N4) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (grid[ny][nx] !== 0) { if (isLast && nx === jx && ny === jy) continue; return null; } }
  }
  return { cells, j };
}
const cc = (x, y) => ({ x: x * T + 8, y: y * T + 8 });
function cellsToPts(cells, gate) {
  const pts = cells.map(([x, y]) => cc(x, y));
  const a = pts[0], b = pts[1]; const dx = Math.sign(a.x - b.x), dy = Math.sign(a.y - b.y);
  pts.unshift({ x: a.x + dx * 18, y: a.y + dy * 18 });
  if (gate) pts.push(gate);
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const p = out[out.length - 1], c = pts[i], n = pts[i + 1];
    if (Math.sign(c.x - p.x) === Math.sign(n.x - c.x) && Math.sign(c.y - p.y) === Math.sign(n.y - c.y)) continue; out.push(c); }
  out.push(pts[pts.length - 1]); return out;
}
function genMap(realm) {
  for (let attempt = 0; attempt < 80; attempt++) { const m = tryMap(realm, attempt > 60); if (m) return m; }
  return tryMap(0, true);
}
function tryMap(realm, force) {
  const grid = []; for (let y = 0; y < ROWS; y++) grid.push(new Array(COLS).fill(0));
  const cx = ri(1, COLS - 3);
  for (const y of [ROWS - 2, ROWS - 1]) for (const x of [cx - 1, cx, cx + 1, cx + 2]) if (x >= 0 && x < COLS) grid[y][x] = 2;
  const endX = cx + ri(0, 1), endY = ROWS - 3;
  let main = null; for (let i = 0; i < 300 && !main; i++) main = tryMain(endX, endY, force && i > 250);
  if (!main) return null;
  main.forEach(([x, y]) => grid[y][x] = 1);
  const gate = { x: (cx + 1) * T, y: MH - 6 };
  const paths = [cellsToPts(main, gate)], cellsAll = [main];
  const nb = realm === 0 ? 0 : (realm === 1 ? 1 : 2);
  for (let b = 0; b < nb; b++) {
    let br = null; for (let i = 0; i < 400 && !br; i++) br = tryBranch(main, grid);
    if (!br) { if (!force && b === 0) return null; continue; }
    br.cells.forEach(([x, y]) => grid[y][x] = 1); cellsAll.push(br.cells);
    paths.push(cellsToPts(br.cells.concat(main.slice(br.j)), gate));
  }
  // gacha
  const cand = [];
  for (let y = 2; y < ROWS - 4; y++) for (let x = 1; x < COLS - 1; x++) {
    if (grid[y][x] !== 0) continue; let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) { const v = grid[y + dy] && grid[y + dy][x + dx]; if (v === 1 || v === 2) { ok = false; break; } }
    if (ok) cand.push([x, y]);
  }
  if (!cand.length) return null;
  cand.sort((a, b) => (Math.abs(a[1] - ROWS * 0.55) + Math.abs(a[0] - COLS / 2) * 0.6) - (Math.abs(b[1] - ROWS * 0.55) + Math.abs(b[0] - COLS / 2) * 0.6));
  const [gx, gy] = cand[Math.floor(R() * Math.min(6, cand.length))]; grid[gy][gx] = 4;
  // obstáculos
  const props = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (grid[y][x] !== 0) continue; if (Math.abs(x - gx) <= 1 && Math.abs(y - gy) <= 1) continue; if (y >= ROWS - 4 && Math.abs(x - cx - 0.5) < 3) continue;
    let nearPath = false; for (const [dx, dy] of N4) { const v = grid[y + dy] && grid[y + dy][x + dx]; if (v === 1) nearPath = true; }
    const edge = x === 0 || x === COLS - 1;
    const p = edge ? 0.3 : nearPath ? 0.03 : 0.07;
    if (R() < p) { grid[y][x] = 3; const r = R(); props.push({ tx: x, ty: y, x: x * T + 8 + ri(-2, 2), y: y * T + 14, kind: r < 0.45 ? 'tree' : r < 0.75 ? 'pine' : 'rock' }); }
  }
  // arbustos decorativos (no bloquean)
  const bushes = []; for (let i = 0; i < COLS * ROWS * 0.05; i++) { const x = ri(0, COLS - 1), y = ri(0, ROWS - 1); if (grid[y][x] === 0) bushes.push({ x: x * T + ri(3, 13), y: y * T + ri(6, 15), kind: 'bush' }); }
  return { grid, paths, cellsAll, castle: { cx, x: (cx + 1) * T, y: MH }, gate, gacha: { tx: gx, ty: gy, x: gx * T + 8, y: gy * T + 15 }, props, bushes,
    spawn: { x: (cx + 1) * T, y: MH - 40 }, starts: cellsAll.map(c => cc(c[0][0], c[0][1])) };
}

function renderBG() {
  const c = mk(MW, MH), b = c.getContext('2d'); const gr = MAP.grid; const P = TH.p, Gc = TH.g;
  const rnd = (x, y, k) => { const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  const isP = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && gr[y][x] === 1;
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const path = gr[ty][tx] === 1, X = tx * T, Y = ty * T;
    R_(b, X, Y, T, T, path ? P[1] : Gc[1]);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const r = rnd(X + x, Y + y, 1);
      if (path) { if (r < 0.1) R_(b, X + x, Y + y, 1, 1, P[0]); else if (r < 0.18) R_(b, X + x, Y + y, 1, 1, P[2]); }
      else { if (r < 0.07) R_(b, X + x, Y + y, 1, 1, Gc[0]); else if (r < 0.12) R_(b, X + x, Y + y, 1, 1, Gc[2]); }
    }
    if (path) {
      for (let i = 0; i < 2; i++) { const px = X + 2 + Math.floor(rnd(tx, ty, i + 5) * 11), py = Y + 2 + Math.floor(rnd(tx, ty, i + 9) * 11); R_(b, px, py, 2, 1, P[3]); R_(b, px, py + 1, 2, 1, P[0]); }
    } else {
      const n = Math.floor(rnd(tx, ty, 3) * 3);
      for (let i = 0; i < n; i++) { const px = X + 2 + Math.floor(rnd(tx, ty, i + 11) * 11), py = Y + 3 + Math.floor(rnd(tx, ty, i + 17) * 10);
        R_(b, px, py, 1, 2, Gc[2]); R_(b, px + 2, py, 1, 2, Gc[2]); R_(b, px + 1, py - 1, 1, 3, Gc[3]); R_(b, px, py + 2, 3, 1, Gc[0]); }
      if (rnd(tx, ty, 7) < 0.22) { const px = X + 3 + Math.floor(rnd(tx, ty, 21) * 10), py = Y + 3 + Math.floor(rnd(tx, ty, 22) * 10); const fc = TH.flower[Math.floor(rnd(tx, ty, 23) * TH.flower.length)];
        R_(b, px, py, 1, 1, fc); R_(b, px - 1, py + 1, 1, 1, fc); R_(b, px + 1, py + 1, 1, 1, fc); R_(b, px, py + 2, 1, 1, fc); R_(b, px, py + 1, 1, 1, '#ffe478'); R_(b, px, py + 3, 1, 1, Gc[0]); }
    }
  }
  // bordes del camino
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    if (!isP(tx, ty)) continue; const X = tx * T, Y = ty * T;
    if (!isP(tx, ty - 1) && ty > 0) { R_(b, X, Y, T, 1, TH.edge); R_(b, X, Y + 1, T, 1, P[0]); for (let i = 0; i < T; i++) if (rnd(X + i, Y, 4) < 0.4) R_(b, X + i, Y + 1, 1, 1, Gc[1]); }
    if (!isP(tx, ty + 1) && ty < ROWS - 1) { R_(b, X, Y + T - 1, T, 1, P[2]); R_(b, X, Y + T, T, 1, TH.edge); }
    if (!isP(tx - 1, ty) && tx > 0) { R_(b, X, Y, 1, T, TH.edge); R_(b, X + 1, Y, 1, T, P[0]); for (let i = 0; i < T; i++) if (rnd(X, Y + i, 5) < 0.35) R_(b, X + 1, Y + i, 1, 1, Gc[1]); }
    if (!isP(tx + 1, ty) && tx < COLS - 1) { R_(b, X + T - 1, Y, 1, T, TH.edge); R_(b, X + T - 2, Y, 1, T, P[0]); }
  }
  // patio del castillo
  const cxp = MAP.castle.cx * T;
  for (let x = cxp - 6; x < cxp + 38; x++) for (let y = MH - 12; y < MH; y++) if (rnd(x, y, 8) < 0.5) R_(b, x, y, 1, 1, P[(x + y) % 3 === 0 ? 0 : 2]);
  // sombras de borde de mapa
  b.fillStyle = 'rgba(10,8,16,0.35)'; b.fillRect(0, 0, MW, 2); b.fillRect(0, 0, 2, MH); b.fillRect(MW - 2, 0, 2, MH);
  return c;
}

/* ===================== PARTIDA ===================== */
function xpNeed(l) { return Math.round(8 + l * 6 + Math.pow(l, 1.6) * 1.4); }
function newHero(cls) {
  const C = CLASSES[cls] || CLASSES.melee;
  return { cls: CLASSES[cls] ? cls : 'melee', base: C.base, rate: C.rate, shotT: 0, aim: 0, x: 0, y: 0, hp: C.hp, maxHp: C.hp, spd: C.spd, dmgMul: 1, rateMul: 1, reach: C.reach, arc: 2.3, crit: 0.05, regen: 0.4, magnet: 24, leech: 0, greed: 1, wis: 1,
    whirl: 0, wave: 0, mason: 0, swings: 0, cd: 0, swing: 0, swingDir: 0, swingSide: 1, swingArc: 0, swingReach: 0, face: 1, walk: 0, inv: 0, dead: false, resp: 0, flash: 0, vx: 0, vy: 0, guard: 0, lv: {}, moving: false, abCd: 3, abMax: C.abMax, chargeMul: 1, dash: 0, dashDir: 0, dashHit: null, evo: {}, evoSword: null };
}
function newRun(cls) {
  layoutLocked = false; layout(); layoutLocked = true;
  hero = newHero(cls || SAVE.cls || 'melee'); G.rerolls = 2; G.evoSaid = {};
  Object.assign(G, { state: 'play', time: 0, wave: 0, realm: 0, gold: 35, castleHp: 20, castleMax: 20, level: 1, xp: 0, xpNeed: xpNeed(1), kills: 0, goldTotal: 0,
    pulls: 0, pity: 0, combo: 0, comboT: 0, frenzyT: 0, tray: [], towers: [], enemies: [], projs: [], parts: [], texts: [], coins: [], decals: [], zones: [], veins: [], fx: [], comps: [],
    compOwned: {}, pendingLv: 0, cards: null, ann: [], shake: 0, hitstop: 0, waveT: 0, waveMax: 1, hold: false, spawnQ: [], sel: null, toast: null, tips: [], blood: false,
    endless: false, castleFlash: 0, goldPulse: 0, amb: [], bossRef: null, veinT: 5, bestCombo: 0, cardT: 0, lvlFx: 0, dieT: 0, links: [], synSeen: new Set(), synAnn: new Set(), placeSyn: [], saidGacha: false });
  startRealm(0);
  if (!SAVE.tut) {
    G.tips = ['ARRASTRA EN CUALQUIER LUGAR PARA MOVERTE', { melee: 'TU ESPADA ATACA SOLA A LOS ENEMIGOS CERCANOS', ranged: 'TU ARCO DISPARA SOLO. MANTÉN LA DISTANCIA', magic: 'TU BÁCULO LANZA ORBES SOLO. APUNTA A LOS GRUPOS' }[hero.cls], 'MATA ENEMIGOS PARA SUBIR DE NIVEL Y ELEGIR MEJORAS', 'RECOGE ORO: SIRVE PARA MEJORAR TORRES Y EL RELICARIO'];
  }
  const tk = hero.cls === 'melee' ? 'tipCharge' : 'tipAb_' + hero.cls;
  if (!SAVE[tk]) { SAVE[tk] = 1; save(); G.tips.push({ melee: 'PULSA CARGA PARA EMBESTIR. ATRAVIESA Y ATURDE ENEMIGOS', ranged: 'PULSA SALVA PARA DISPARAR FLECHAS EN TODAS DIRECCIONES', magic: 'PULSA NOVA PARA CONGELAR A LOS ENEMIGOS CERCANOS' }[hero.cls]); }
}
function startRealm(r) {
  G.realm = r; TH = THEMES[r % 3]; TA = buildThemeArt(TH);
  MAP = genMap(Math.min(r, 2)); BG = renderBG();
  for (const t of G.towers) G.tray.push({ type: t.type, lvl: t.lvl, br: t.br });
  G.towers = []; G.enemies = []; G.projs = []; G.coins = []; G.zones = []; G.decals = []; G.veins = []; G.spawnQ = []; G.fx = []; G.parts = []; G.sel = null; G.bossRef = null;
  hero.x = MAP.spawn.x; hero.y = MAP.spawn.y; hero.dead = false; hero.hp = hero.maxHp; hero.inv = 1;
  G.comps.forEach(c => { c.x = hero.x + rf(-10, 10); c.y = hero.y + rf(-6, 6); });
  G.waveT = r === 0 ? 12 : 16; G.waveMax = G.waveT; G.hold = false;
  G.amb = []; for (let i = 0; i < 26; i++) G.amb.push({ x: R() * MW, y: R() * MH, s: R(), p: R() * 6 });
  announce('REINO ' + ROMAN[r % 10], TH.name, '#feae34');
  if (MAP.paths.length > 1) announce('¡NUEVAS RUTAS!', MAP.paths.length + ' PORTALES ENEMIGOS', '#e43b44');
  if (G.tray.length && r > 0) toast('COLOCA TUS ESTRUCTURAS DESDE LA BARRA INFERIOR', 5);
  G.veinT = 4;
}
function announce(title, sub, col) { G.ann.push({ title, sub: sub || '', col: col || '#ffffff', t: 0, dur: 2.3 }); }
function toast(s, dur) { G.toast = { s, t: 0, dur: dur || 2.6 }; }

/* ===================== OLEADAS ===================== */
function waveDur(n) { return bossKey(n) ? 34 : Math.max(15, 24 - n * 0.2); }
function bossKey(n) { return BOSS_AT[((n - 1) % 30) + 1]; }
function hpMulFor(n) { return 1 + 0.22 * (n - 1) + 0.025 * (n - 1) * (n - 1); }
function startWave() {
  G.wave++; const n = G.wave; G.waveT = waveDur(n); G.waveMax = G.waveT;
  for (const t of G.towers) if (t.type === 'banner' && t.br === 1 && G.castleHp < G.castleMax) { G.castleHp++; addText(MAP.gate.x, MAP.gate.y - 34, '+1', '#a7f070', true); }
  const hpMul = hpMulFor(n);
  let budget = 5 + n * 3.4 + Math.pow(n, 1.5) * 0.72; if (n > 30) budget *= 1.25;
  const types = Object.keys(ENEMIES).filter(k => !ENEMIES[k].boss && ENEMIES[k].from <= n);
  const list = [];
  while (budget > 0) {
    let tw = 0; for (const k of types) tw += ENEMIES[k].w; let r = R() * tw, pickK = types[0];
    for (const k of types) { r -= ENEMIES[k].w; if (r <= 0) { pickK = k; break; } }
    const packN = R() < 0.25 ? ri(2, 4) : 1;
    for (let i = 0; i < packN && budget > 0; i++) { list.push(pickK); budget -= ENEMIES[pickK].cost; }
  }
  if (n >= 6 && n % 4 === 2) { for (let i = 0; i < 6 + n / 3; i++) list.splice(ri(0, list.length), 0, 'wolf'); }
  const span = G.waveT * 0.72, now = G.time, np = MAP.paths.length;
  list.forEach((k, i) => G.spawnQ.push({ t: now + 0.6 + i * span / list.length + rf(-0.15, 0.15), k, pi: np > 1 ? (i + ri(0, 1)) % np : 0, hp: hpMul }));
  const bk = bossKey(n);
  if (bk) {
    G.spawnQ.push({ t: now + 3, k: bk, pi: 0, hp: 0.45 + 0.55 * hpMul, boss: true });
    announce('¡JEFE!', ENEMIES[bk].name, '#e43b44'); AU.play('boss'); addShake(4);
  } else announce('OLEADA ' + n, n % 4 === 2 && n >= 6 ? '¡ESTAMPIDA DE HUARGOS!' : (n % 10 === 9 ? 'EL JEFE SE ACERCA' : ''), '#ffffff');
  G.spawnQ.sort((a, b) => a.t - b.t);
  AU.play('wave');
  G.hold = n % 10 === 0;
  if (n % 10 === 6 && G.realm % 3 === 2 && !G.blood) { G.blood = true; announce('LUNA DE SANGRE', 'LOS ENEMIGOS SE ENFURECEN', '#e43b44'); }
}
function callNext() {
  if (G.state !== 'play' || G.hold) { AU.play('deny'); return; }
  const bonus = Math.max(1, Math.round(G.waveT * (1 + G.wave * 0.12)));
  G.gold += bonus; G.goldTotal += bonus; G.goldPulse = 0.3;
  addText(W - 40 - MX, H - BOT - MY - 6, '+' + bonus, '#feae34', true);
  AU.play('coin'); startWave();
}
function realmClear() {
  for (const c of G.coins) { G.gold += c.v; G.goldTotal += c.v; } G.coins = [];
  if (G.wave >= 30 && !G.endless) { G.state = 'victory'; G.overT = 0; AU.play('victory'); saveBest(); return; }
  G.state = 'realm'; G.overT = 0; AU.play('victory');
}
function saveBest() { if (G.wave > (SAVE.best || 0)) SAVE.best = G.wave; SAVE.tut = true; save(); }

/* ===================== ENTIDADES ===================== */
function spawnEnemy(k, pi, hpMul, o) {
  const d = ENEMIES[k]; const P = MAP.paths[pi % MAP.paths.length];
  const e = { id: uid++, type: k, d, x: P[0].x, y: P[0].y, P, wi: 1, hp: d.hp * hpMul, maxHp: d.hp * hpMul, spd: d.spd * rf(0.92, 1.08) * (G.blood ? 1.15 : 1) * (1 + Math.min(0.5, G.wave * 0.016)), arm: d.arm * (1 + G.wave * 0.03),
    jx: d.boss ? 0 : rf(-3.5, 3.5), jy: d.boss ? 0 : rf(-3.5, 3.5), slowT: 0, slowF: 1, flash: 0, hitCd: 0, dead: false, fly: !!d.fly, boss: !!d.boss, t: R() * 10, vx: 0, vy: 0, face: 1, burnT: 0, sumT: 3, prog: 0 };
  if (o) Object.assign(e, o);
  G.enemies.push(e); return e;
}
function inMap(e) { return e.x > -2 && e.y > -2 && e.x < MW + 2 && e.y < MH + 2; }
function hurt(e, dmg, src) {
  if (e.dead) return 0;
  const d = src.pierce ? dmg : Math.max(dmg * 0.3, dmg - e.arm);
  e.hp -= d; if (!src.silent) e.flash = 0.09;
  if (src.from === 'hero' && hero.leech) hero.hp = Math.min(hero.maxHp, hero.hp + d * hero.leech);
  if (!src.silent && G.texts.length < 60) addNum(e.x + rf(-3, 3), e.y - (e.fly ? 20 : 12), Math.round(d), src.crit ? '#ffcd75' : src.from === 'hero' ? '#ffffff' : '#c7cfdd', src.crit);
  if (src.kb && !e.boss) { e.x += src.kb.x; e.y += src.kb.y; }
  if (e.hp <= 0) killE(e, src);
  return d;
}
function killE(e, src) {
  e.dead = true; G.kills++;
  burst(e.x, e.y - 5, e.d.col, e.boss ? 70 : 12, e.boss ? 90 : 50);
  G.decals.push({ x: e.x, y: e.y, t: 0, dur: 5, k: 'splat', col: e.d.col[e.d.col.length - 1], s: e.boss ? 3 : 1 });
  const gold = Math.max(1, Math.round(e.d.gold * hero.greed * (1 + G.wave * 0.025) * (hero.evo.midas && src.from === 'hero' ? 1.5 : 1)));
  if (hero.evo.crimson && src.from === 'hero' && !src.blood) bloodBurst(e);
  dropCoins(e.x, e.y, gold, e.boss ? 14 : Math.min(3, gold));
  gainXP(e.d.xp * hero.wis * (src.from === 'hero' ? 1.5 : 1) * (1 + G.wave * 0.035));
  if (src.from === 'hero') { G.combo++; G.comboT = 2.6; G.bestCombo = Math.max(G.bestCombo, G.combo); if (G.combo >= 25 && G.frenzyT <= 0) startFrenzy(); }
  if (e.boss) {
    addShake(5); G.hitstop = 0.3; announce('¡JEFE DERROTADO!', e.d.name, '#feae34'); AU.play('boom');
    for (let i = 0; i < 5; i++) G.fx.push({ k: 'ring', x: e.x + rf(-10, 10), y: e.y - 8 + rf(-8, 8), t: -i * 0.08, T: 0.5, r: 20, col: '#feae34' });
    if (G.bossRef === e) G.bossRef = null;
  }
  AU.play('kill');
}
function startFrenzy() { G.frenzyT = 7; G.combo = 0; announce('¡FRENESÍ!', 'ATAQUE Y VELOCIDAD AUMENTADOS', '#feae34'); AU.play('frenzy'); addShake(2.5); }
function heroHurt(d, e) {
  if (hero.dead || hero.inv > 0) return;
  d *= (1 - hero.guard); hero.hp -= d; hero.inv = 0.45; hero.flash = 0.12; AU.play('hurt'); addShake(1.5);
  addNum(hero.x, hero.y - 18, Math.round(d), '#e43b44', false);
  if (e) { const a = Math.atan2(hero.y - e.y, hero.x - e.x); hero.x = clamp(hero.x + Math.cos(a) * (e.boss ? 10 : 4), 4, MW - 4); hero.y = clamp(hero.y + Math.sin(a) * (e.boss ? 10 : 4), 8, MH - 2); }
  if (hero.hp <= 0) { hero.dead = true; hero.resp = 5; G.combo = 0; burst(hero.x, hero.y - 6, ['#94a1b8', '#3b5dc9', '#e43b44'], 30, 60); toast('¡HAS CAÍDO! REAPARECES EN EL CASTILLO', 3); AU.play('castle'); }
}
function reachCastle(e) {
  e.dead = true; const dmg = e.boss ? 6 : (e.type === 'knight' || e.type === 'orc') ? 2 : 1;
  G.castleHp -= dmg; G.castleFlash = 0.5; addShake(2.5); AU.play('castle');
  addText(MAP.gate.x, MAP.gate.y - 34, '-' + dmg, '#e43b44', true);
  burst(MAP.gate.x, MAP.gate.y - 8, ['#8a8fa3', '#5a5f73', '#e43b44'], 14, 50);
  if (G.bossRef === e) G.bossRef = null;
  if (G.castleHp <= 0 && G.state === 'play') { G.castleHp = 0; G.state = 'dying'; G.dieT = 0; AU.play('gameover'); saveBest(); }
}
function gainXP(v) { G.xp += v; while (G.xp >= G.xpNeed) { G.xp -= G.xpNeed; G.level++; G.xpNeed = xpNeed(G.level); G.pendingLv++; G.lvlFx = 1; AU.play('lvl');
  G.fx.push({ k: 'ring', x: hero.x, y: hero.y - 6, t: 0, T: 0.6, r: 30, col: '#73eff7' }); } }
function dropCoins(x, y, total, n) {
  total = Math.max(1, Math.round(total)); n = Math.max(1, Math.min(n, total)); const per = Math.floor(total / n); let rem = total - per * n;
  for (let i = 0; i < n; i++) { const v = per + (rem-- > 0 ? 1 : 0); G.coins.push({ x, y, z: 3, vz: rf(50, 85), vx: rf(-30, 30), vy: rf(-18, 18), v, t: 0, m: 0, sp: 30 }); }
}
function addNum(x, y, n, col, big) { G.texts.push({ x, y, s: String(n), col, t: 0, dur: big ? 0.9 : 0.65, big, num: true, vy: -26 }); }
function addText(x, y, s, col, big) { G.texts.push({ x, y, s, col, t: 0, dur: 1.1, big, num: /^[+\-0-9!]+$/.test(s), vy: -18 }); }
function burst(x, y, cols, n, sp) {
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, s = rf(sp * 0.3, sp); G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.4, g: 160, life: rf(0.35, 0.8), t: 0, col: pick(cols), sz: R() < 0.25 ? 2 : 1 }); }
}
function smoke(x, y, n, col) { for (let i = 0; i < n; i++) G.parts.push({ x: x + rf(-3, 3), y: y + rf(-3, 3), vx: rf(-8, 8), vy: rf(-22, -8), g: 0, life: rf(0.5, 1.1), t: 0, col: col || pick(['#5a5f73', '#8a8fa3', '#3d4152']), sz: 2, k: 'smoke' }); }

/* ===================== ESTRUCTURAS ===================== */
function makeTower(type, tx, ty, lvl, br) { return { id: uid++, type, tx, ty, x: tx * T + 8, y: ty * T + 8, lvl: lvl || 1, br: br == null ? null : br, syn: {}, rateBuff: 1, cd: 0.5, ang: -Math.PI / 2, recoil: 0, anim: R() * 6, buff: 1, tgt: null }; }
function tStats(t) {
  const d = TOWERS[t.type], L = Math.min(t.lvl, 3), buff = t.buff || 1, B = t.br != null && d.br ? d.br[t.br] : null, m = (B && B.m) || {}, syn = t.syn || {};
  return { dmg: (d.dmg || 0) * LV_DMG[L - 1] * buff * (m.dmg || 1), range: (d.range || 0) * (1 + 0.08 * (L - 1)) * (m.range || 1),
    rate: (d.rate || 1) * (1 - 0.07 * (L - 1)) * (m.rate || 1) * (t.rateBuff || 1) * (syn.compania ? 0.8 : 1), splash: (d.splash || 0) * (1 + 0.12 * (L - 1)) * (m.splash || 1),
    min: d.min || 0, slow: d.slow ? Math.min(0.8, d.slow + 0.08 * (L - 1) + (m.slow || 0)) : 0,
    gold: d.gold ? Math.round((d.gold + 5 * (L - 1)) * (m.gold || 1) * (syn.filon ? 1.5 : 1)) : 0,
    multi: (B && B.multi) || (t.type === 'archer' && L >= 3 ? 2 : 1), buffAmt: t.type === 'banner' ? 0.25 + 0.12 * (L - 1) + (m.buff || 0) : 0 };
}
function upCost(t) { if (t.lvl >= 3) return 0; return Math.max(5, Math.round(TOWERS[t.type].up * LV_COST[t.lvl - 1] * (1 - 0.15 * hero.mason) / 5) * 5); }
function brCost(t) { return Math.max(5, Math.round(TOWERS[t.type].up * BR_COST * (1 - 0.15 * hero.mason) / 5) * 5); }
function chooseBranch(t, i) {
  if (t.br != null || t.lvl < 3) return; const c = brCost(t);
  if (G.gold < c) { AU.play('deny'); toast('NECESITAS ' + c + ' DE ORO PARA ESPECIALIZAR'); return; }
  G.gold -= c; t.br = i; AU.play('upgrade'); addShake(1.5);
  burst(t.x, t.y - 10, i === 0 ? ['#feae34', '#ffe478', '#ffffff'] : ['#41a6f6', '#73eff7', '#ffffff'], 30, 70);
  G.fx.push({ k: 'ring', x: t.x, y: t.y, t: 0, T: 0.5, r: 24, col: i === 0 ? '#feae34' : '#73eff7' });
  addText(t.x, t.y - 30, TOWERS[t.type].br[i].name, '#ffe478', false);
}
// Sinergias entre estructuras pegadas
function synPairs(list) {
  const out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j]; if (Math.max(Math.abs(a.tx - b.tx), Math.abs(a.ty - b.ty)) > 1) continue;
    for (const S of SYNERGIES) if ((a.type === S.a && S.b.includes(b.type)) || (b.type === S.a && S.b.includes(a.type))) out.push({ S, a, b });
  }
  return out;
}
function synPreview(type, tx, ty) { const gh = { type, tx, ty, ghost: true }; return synPairs(G.towers.concat([gh])).filter(p => p.a === gh || p.b === gh).map(p => ({ S: p.S, other: p.a === gh ? p.b : p.a })); }
function computeSyn() {
  for (const t of G.towers) t.syn = {};
  G.links = synPairs(G.towers);
  for (const L of G.links) {
    for (const x of [L.a, L.b]) if (L.S.to.includes(x.type)) x.syn[L.S.id] = true;
    const key = L.S.id + ':' + L.a.id + ':' + L.b.id;
    if (!G.synSeen.has(key)) {
      G.synSeen.add(key);
      for (const x of [L.a, L.b]) if (L.S.to.includes(x.type)) addText(x.x, x.y - 30, 'SINERGIA', '#ffe478', false);
      if (!G.synAnn.has(L.S.id)) { G.synAnn.add(L.S.id); announce('¡SINERGIA!', L.S.name, '#ffe478'); AU.play('upgrade'); }
      if (!SAVE.syn) SAVE.syn = {};
      if (!SAVE.syn[L.S.id]) { SAVE.syn[L.S.id] = 1; save(); toast(L.S.desc, 5.5); }
    }
  }
}
function upgradeTower(t) {
  const c = upCost(t); if (!c || G.gold < c) { AU.play('deny'); return; }
  G.gold -= c; t.lvl++; AU.play('upgrade'); burst(t.x, t.y - 8, ['#feae34', '#ffe478', '#ffffff'], 22, 60);
  G.fx.push({ k: 'ring', x: t.x, y: t.y, t: 0, T: 0.4, r: 18, col: '#feae34' });
}
function findTarget(x, y, range, min, air, mode) {
  let best = null, bv = -1e9; const r2 = range * range, m2 = min * min;
  for (const e of G.enemies) { if (e.dead || !inMap(e)) continue; if (e.fly && !air) continue; const d2 = dist2(x, y, e.x, e.y); if (d2 > r2 || d2 < m2) continue;
    const v = mode === 'strong' ? e.hp : e.prog; if (v > bv) { bv = v; best = e; } }
  return best;
}
function updTowers(dt) {
  for (const t of G.towers) { t.buff = 1; t.rateBuff = 1; }
  computeSyn();
  for (const b of G.towers) if (b.type === 'banner') { const st = tStats(b); for (const t of G.towers) if (t !== b && dist2(b.x, b.y, t.x, t.y) <= st.range * st.range) { t.buff = Math.max(t.buff, 1 + st.buffAmt); if (b.br === 0) t.rateBuff = Math.min(t.rateBuff, 0.85); } }
  for (const t of G.towers) {
    const st = tStats(t), B = t.br != null ? TOWERS[t.type].br[t.br] : null; t.anim += dt; if (t.recoil > 0) t.recoil -= dt; t.cd -= dt;
    if (t.type === 'mine') { if (t.cd <= 0) { t.cd = st.rate; let gold = st.gold; if (B && B.interest) gold += Math.min(40, Math.floor(G.gold * B.interest)); dropCoins(t.x, t.y - 6, gold, 3); AU.play('coin'); } continue; }
    if (t.type === 'banner') { if (!hero.dead && dist2(t.x, t.y, hero.x, hero.y) < st.range * st.range) hero.hp = Math.min(hero.maxHp, hero.hp + (1.5 + t.lvl) * (B && B.heal ? B.heal : 1) * dt); continue; }
    const d = TOWERS[t.type], mode = (B && B.mode) || d.mode;
    const tg = findTarget(t.x, t.y, st.range, st.min, d.air, mode);
    if (tg) { const a = Math.atan2(tg.y - t.y, tg.x - t.x); t.ang += angDiff(a, t.ang) * Math.min(1, dt * 12); }
    if (t.cd <= 0 && tg) { t.cd = st.rate; t.recoil = 0.15; fireTower(t, tg, st); }
  }
}
function pickTargets(t, tg, st, n) {
  const d = TOWERS[t.type], res = [tg]; if (n <= 1) return res;
  const others = G.enemies.filter(e => !e.dead && e !== tg && inMap(e) && (d.air || !e.fly) && dist2(t.x, t.y, e.x, e.y) <= st.range * st.range).sort((a, b) => b.prog - a.prog);
  for (let i = 0; i < n - 1; i++) res.push(others[i] || tg); return res;
}
function fireTower(t, tg, st) {
  const ox = t.x, oy = t.y, B = t.br != null ? TOWERS[t.type].br[t.br] : {}, syn = t.syn || {};
  switch (t.type) {
    case 'archer': {
      const tgs = pickTargets(t, tg, st, st.multi);
      tgs.forEach((e, i) => G.projs.push({ k: 'arrow', x: ox + (i - (tgs.length - 1) / 2) * 2, y: oy - 16, tgt: e, tx: e.x, ty: e.y, spd: B.crit ? 260 : 210, dmg: st.dmg, from: 'tower', crit: B.crit || 0, gold: !!B.crit }));
      AU.play('arrow'); break;
    }
    case 'cannon': {
      const tgs = pickTargets(t, tg, st, st.multi); t.ang = Math.atan2(tg.y - oy, tg.x - ox);
      tgs.forEach(e => { const px = e.x + e.vx * 0.25, py = e.y + e.vy * 0.25, a = Math.atan2(py - oy, px - ox);
        G.projs.push({ k: 'ball', x: ox + Math.cos(a) * 8, y: oy - 3 + Math.sin(a) * 8, tx: px, ty: py, spd: 170, dmg: st.dmg, splash: st.splash, from: 'tower', shatter: syn.quiebre, big: !!B.big }); });
      smoke(ox + Math.cos(t.ang) * 10, oy - 3 + Math.sin(t.ang) * 10, B.big ? 8 : 4); AU.play('cannon'); break;
    }
    case 'mortar': {
      const TT = 1.1, px = tg.x + tg.vx * TT, py = tg.y + tg.vy * TT;
      G.projs.push({ k: 'shell', sx: ox, sy: oy - 8, tx: px, ty: py, t: 0, T: TT, h: 46, dmg: st.dmg, splash: st.splash, from: 'tower', shatter: syn.quiebre, stun: B.stun || 0, cluster: B.cluster || 0, fireZone: syn.brea ? st.dmg * 0.35 : 0 });
      smoke(ox, oy - 12, 6); AU.play('mortar'); break;
    }
    case 'ballista': {
      const a = Math.atan2(tg.y - oy, tg.x - ox); t.ang = a;
      G.projs.push({ k: 'bolt', x: ox, y: oy - 5, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, d: 0, max: st.range + 40, dmg: st.dmg, hit: new Set(), ang: a, from: 'tower', pierce: true, stun: B.stun || 0, slow: !!syn.perfora });
      AU.play('bolt'); break;
    }
    case 'frost': {
      for (const e of G.enemies) { if (e.dead || !inMap(e)) continue; if (dist2(ox, oy, e.x, e.y) <= st.range * st.range) { e.slowT = 1.7; e.slowF = 1 - st.slow; hurt(e, st.dmg, { from: 'tower' });
        if (B.freeze && !e.boss && !e.dead && R() < B.freeze) { e.stunT = Math.max(e.stunT || 0, 1); burst(e.x, e.y - 5, ['#c7f6ff', '#73eff7', '#ffffff'], 5, 25); } } }
      G.fx.push({ k: 'ring', x: ox, y: oy, t: 0, T: 0.45, r: st.range, col: '#73eff7' }); AU.play('frost'); break;
    }
    case 'cauldron': {
      G.projs.push({ k: 'oil', sx: ox, sy: oy - 12, tx: tg.x + tg.vx * 0.6, ty: tg.y + tg.vy * 0.6, t: 0, T: 0.6, h: 22, dps: st.dmg, r: (12 + t.lvl) * (B.zoneR || 1), dur: (3 + 0.3 * t.lvl) * (B.zoneDur || 1), slow: B.zoneSlow || 0, from: 'tower' });
      AU.play('fire'); break;
    }
  }
}
function landShell(p) {
  if (p.cluster) {
    explode(p.tx, p.ty, p.splash * 0.6, p.dmg * 0.5, p.from, false, p);
    for (let k = 0; k < p.cluster; k++) { const a = k / p.cluster * Math.PI * 2 + R(), r = rf(13, 20);
      G.projs.push({ k: 'shell', sx: p.tx, sy: p.ty, tx: p.tx + Math.cos(a) * r, ty: p.ty + Math.sin(a) * r * 0.7, t: 0, T: 0.35, h: 12, dmg: p.dmg * 0.55, splash: p.splash * 0.55, from: p.from, shatter: p.shatter, mini: true }); }
  } else explode(p.tx, p.ty, p.splash, p.dmg, p.from, !p.mini, p);
  if (p.fireZone) G.zones.push({ x: p.tx, y: p.ty, r: p.splash * 0.6, t: 0, dur: 2.5, dps: p.fireZone });
}
function explode(x, y, r, dmg, from, big, o) {
  o = o || {};
  for (const e of G.enemies) { if (e.dead || e.fly) continue; const d = Math.sqrt(dist2(x, y, e.x, e.y)); if (d <= r + e.d.r) {
    let dd = dmg * (1 - 0.5 * Math.min(1, d / r));
    if (o.shatter && e.slowT > 0) { dd *= 1.5; for (let k = 0; k < 3; k++) G.parts.push({ x: e.x, y: e.y - 5, vx: rf(-40, 40), vy: rf(-60, -20), g: 160, life: 0.4, t: 0, col: pick(['#c7f6ff', '#73eff7']), sz: 1 }); }
    hurt(e, dd, { from }); if (o.stun && !e.boss && !e.dead) e.stunT = Math.max(e.stunT || 0, o.stun); } }
  const n = big ? 34 : 20;
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, s = rf(10, big ? 90 : 60); G.parts.push({ x, y: y - 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6 - 20, g: 60, life: rf(0.2, 0.5), t: 0, col: pick(['#ffe478', '#feae34', '#f77622', '#e43b44']), sz: R() < 0.4 ? 2 : 1, k: 'fire' }); }
  smoke(x, y - 4, big ? 10 : 6);
  G.fx.push({ k: 'boom', x, y, t: 0, T: 0.28, r }); G.decals.push({ x, y, t: 0, dur: 6, k: 'scorch', s: big ? 2 : 1 });
  if (from === 'hero') addShake(big ? 2.5 : 1.5); AU.play('boom');
}
function updProjs(dt) {
  for (const p of G.projs) {
    if (p.dead) continue;
    switch (p.k) {
      case 'arrow': case 'stone': {
        if (p.tgt && !p.tgt.dead) { p.tx = p.tgt.x; p.ty = p.tgt.y - (p.tgt.fly ? 12 : 5); }
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), s = p.spd * dt; p.ang = Math.atan2(dy, dx);
        if (d <= s + 2) { p.dead = true; if (p.tgt && !p.tgt.dead) { const cr = p.crit > 0 && R() < p.crit; hurt(p.tgt, p.dmg * (cr ? 2 : 1), { from: p.from, pierce: p.pierce, crit: cr }); } }
        else { p.x += dx / d * s; p.y += dy / d * s; }
        break;
      }
      case 'ball': case 'fireball': {
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), s = p.spd * dt;
        if (p.k === 'fireball' && R() < 0.6) G.parts.push({ x: p.x, y: p.y, vx: rf(-5, 5), vy: rf(-15, -5), g: 0, life: 0.3, t: 0, col: pick(['#feae34', '#f77622', '#e43b44']), sz: 1, k: 'fire' });
        if (d <= s + 1) { p.dead = true; explode(p.tx, p.ty, p.splash, p.dmg, p.from, !!p.big, p); }
        else { p.x += dx / d * s; p.y += dy / d * s; }
        break;
      }
      case 'shell': case 'oil': {
        p.t += dt; const f = Math.min(1, p.t / p.T); p.x = lerp(p.sx, p.tx, f); p.y = lerp(p.sy, p.ty, f); p.z = Math.sin(f * Math.PI) * p.h;
        if (p.k === 'shell' && R() < 0.5) G.parts.push({ x: p.x, y: p.y - p.z, vx: 0, vy: -4, g: 0, life: 0.4, t: 0, col: '#8a8fa3', sz: 1, k: 'smoke' });
        if (f >= 1) { p.dead = true;
          if (p.k === 'shell') landShell(p);
          else { G.zones.push({ x: p.tx, y: p.ty, r: p.r, t: 0, dur: p.dur, dps: p.dps, slow: p.slow }); AU.play('fire'); } }
        break;
      }
      case 'harrow': {
        const tg = p.tgt && !p.tgt.dead ? p.tgt : p.vein && !p.vein.dead ? p.vein : null; if (!tg) { p.tgt = null; p.vein = null; }
        if (tg) { const P = aimPt(tg), a = Math.atan2(P.y - p.y, P.x - p.x); p.vx = Math.cos(a) * p.spd; p.vy = Math.sin(a) * p.spd; p.ang = a; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.d += p.spd * dt;
        if (p.vein && !p.vein.dead) { if (dist2(p.x, p.y, p.vein.x, p.vein.y - 4) < 49) { hitVein(p.vein); p.dead = true; } }
        else for (const e of G.enemies) { if (e.dead || p.hit.has(e.id)) continue; const r = 3 + e.d.r;
          if (dist2(p.x, p.y, e.x, e.y - (e.fly ? 8 : 4)) <= r * r) { p.hit.add(e.id); if (p.tgt === e) p.tgt = null; heroHit(e, p.dmg, p, { kb: { x: Math.cos(p.ang) * 1.5, y: Math.sin(p.ang) * 1.5 } }); AU.play('hit');
            if (--p.left <= 0) { p.dead = true; break; } } }
        if (p.d > p.max || p.x < -20 || p.y < -20 || p.x > MW + 20 || p.y > MH + 20) p.dead = true;
        break;
      }
      case 'orb': {
        if (p.tgt && !p.tgt.dead) { const P = aimPt(p.tgt); p.tx = P.x; p.ty = P.y; }
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), s = p.spd * dt;
        if (R() < 0.7) G.parts.push({ x: p.x, y: p.y, vx: rf(-6, 6), vy: rf(-6, 6), g: 0, life: 0.3, t: 0, col: pick(p.ice ? ['#73eff7', '#ffffff'] : ['#ff9ad5', '#cd6093', '#ffffff']), sz: 1, k: 'spark' });
        if (d <= s + 2) { p.dead = true; orbBlast(p); } else { p.x += dx / d * s; p.y += dy / d * s; }
        break;
      }
      case 'bolt': case 'slash': {
        p.x += p.vx * dt; p.y += p.vy * dt; p.d += Math.hypot(p.vx, p.vy) * dt;
        const hr = p.k === 'slash' ? 9 : 5;
        for (const e of G.enemies) { if (e.dead || p.hit.has(e.id)) continue; if (dist2(p.x, p.y, e.x, e.y - 4) <= (hr + e.d.r) * (hr + e.d.r)) { p.hit.add(e.id); hurt(e, p.dmg, { from: p.from, pierce: p.pierce }); if (p.stun && !e.boss && !e.dead) e.stunT = Math.max(e.stunT || 0, p.stun); if (p.slow) { e.slowT = 1.2; e.slowF = 0.55; } if (p.freeze && !e.boss && !e.dead && R() < p.freeze) e.stunT = Math.max(e.stunT || 0, 0.9); } }
        if (p.d > p.max || p.x < -20 || p.y < -20 || p.x > MW + 20 || p.y > MH + 20) p.dead = true;
        break;
      }
    }
  }
  G.projs = G.projs.filter(p => !p.dead);
}

/* ===================== HÉROE ===================== */
function heroDmg() { return hero.base * hero.dmgMul * (G.frenzyT > 0 ? 1.3 : 1) * (hero.evo.midas ? 1 + Math.min(1.5, G.gold / 1000) : 1); }
function heroRate() { return hero.rate * hero.rateMul * (G.frenzyT > 0 ? 0.55 : 1); }
function updHero(dt) {
  if (hero.dead) { hero.resp -= dt; if (hero.resp <= 0) { hero.dead = false; hero.hp = hero.maxHp; hero.x = MAP.spawn.x; hero.y = MAP.spawn.y; hero.inv = 2; burst(hero.x, hero.y - 6, ['#feae34', '#ffe478'], 20, 50); } return; }
  hero.abCd = Math.max(0, hero.abCd - dt);
  if (hero.dash > 0) { updDash(dt); return; }
  let ix = INPUT.jx, iy = INPUT.jy;
  const K = INPUT.keys; if (K.ArrowLeft || K.KeyA) ix -= 1; if (K.ArrowRight || K.KeyD) ix += 1; if (K.ArrowUp || K.KeyW) iy -= 1; if (K.ArrowDown || K.KeyS) iy += 1;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  const sp = hero.spd * (G.frenzyT > 0 ? 1.25 : 1);
  hero.moving = l > 0.1;
  hero.x = clamp(hero.x + ix * sp * dt, 5, MW - 5); hero.y = clamp(hero.y + iy * sp * dt, 10, MH - 1);
  if (hero.moving) { hero.walk += dt * 9; if (Math.abs(ix) > 0.15 && hero.swing <= 0) hero.face = ix > 0 ? 1 : -1; if (G.frenzyT > 0 && R() < 0.5) G.parts.push({ x: hero.x + rf(-3, 3), y: hero.y - rf(0, 10), vx: 0, vy: -10, g: 0, life: 0.35, t: 0, col: pick(['#feae34', '#ffe478']), sz: 1, k: 'spark' }); }
  hero.inv -= dt; hero.flash -= dt;
  hero.hp = Math.min(hero.maxHp, hero.hp + hero.regen * dt);
  hero.cd -= dt; if (hero.swing > 0) hero.swing -= dt; if (hero.shotT > 0) hero.shotT -= dt;
  if (hero.cd <= 0) {
    let tgt = null, best = 1e9; const reach = hero.reach;
    for (const e of G.enemies) { if (e.dead) continue; const d2 = dist2(hero.x, hero.y, e.x, e.y); const rr = reach + e.d.r + (e.fly ? 3 : 0); if (d2 < rr * rr && d2 < best) { best = d2; tgt = e; } }
    if (!tgt) for (const v of G.veins) { if (v.dead) continue; const d2 = dist2(hero.x, hero.y, v.x, v.y); if (d2 < (reach + 6) * (reach + 6) && d2 < best) { best = d2; tgt = v; } }
    if (tgt) (hero.cls === 'ranged' ? doShoot : hero.cls === 'magic' ? doCast : doSwing)(tgt);
  }
}
function doSwing(t) {
  hero.swings++;
  const whirl = hero.whirl > 0 && hero.swings % (hero.evo.storm ? 2 : 5 - hero.whirl) === 0;
  const hx = hero.x, hy = hero.y - 5;
  const dir = Math.atan2((t.y - (t.fly ? 8 : 4)) - hy, t.x - hx);
  hero.cd = heroRate(); hero.swing = 0.17; hero.swingT = 0.17; hero.swingDir = dir; hero.swingSide *= -1;
  hero.swingArc = whirl ? Math.PI * 2 : hero.arc; hero.swingReach = hero.reach * (whirl ? (hero.evo.storm ? 1.75 : 1.3) : 1); hero.face = Math.cos(dir) >= 0 ? 1 : -1; hero.whirlNow = whirl;
  const dmg = heroDmg() * (whirl && hero.evo.storm ? 1.4 : 1);
  if (whirl && hero.evo.storm) G.fx.push({ k: 'ring', x: hx, y: hy + 4, t: 0, T: 0.3, r: hero.swingReach + 4, col: '#feae34' });
  let hits = 0, anyCrit = false, zapped = false;
  for (const e of G.enemies) {
    if (e.dead) continue; const ey = e.y - (e.fly ? 8 : 4); const d = Math.hypot(e.x - hx, ey - hy);
    if (d > hero.swingReach + e.d.r + 2) continue;
    if (!whirl && Math.abs(angDiff(Math.atan2(ey - hy, e.x - hx), dir)) > hero.arc / 2 + 0.25) continue;
    const crit = R() < hero.crit; anyCrit = anyCrit || crit;
    hurt(e, dmg * (crit ? 2 : 1), { from: 'hero', crit, kb: { x: Math.cos(dir) * 3, y: Math.sin(dir) * 3 } }); hits++;
    if (crit && hero.evo.thunder && !zapped) { zapped = true; zap(e, dmg * 1.3); }
  }
  for (const v of G.veins) { if (v.dead) continue; if (Math.hypot(v.x - hx, v.y - 4 - hy) <= hero.swingReach + 8) hitVein(v); }
  if (hero.wave) { const ice = !!hero.evo.glacial; for (const da of ice ? [-0.35, 0, 0.35] : [0]) { const a = dir + da;
    G.projs.push({ k: 'slash', x: hx, y: hy, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, d: 0, max: (70 + hero.wave * 12) * (ice ? 1.25 : 1), dmg: dmg * (0.45 + 0.15 * hero.wave) * (ice ? 1.15 : 1), hit: new Set(), ang: a, from: 'hero', ice, slow: ice, freeze: ice ? 0.2 : 0 }); } }
  if (hits) { G.hitstop = Math.max(G.hitstop, anyCrit ? 0.05 : 0.018); AU.play(anyCrit ? 'crit' : 'hit'); if (anyCrit) addShake(1); }
  AU.play('swish');
}
function aimPt(t) { return { x: t.x, y: t.d ? t.y - (t.fly ? 8 : 4) : t.y - 4 }; }
function doShoot(t) {
  hero.swings++;
  const fan = hero.whirl > 0 && hero.swings % (hero.evo.storm ? 2 : 5 - hero.whirl) === 0;
  const hx = hero.x, hy = hero.y - 6, P = aimPt(t), isV = !t.d, dir = Math.atan2(P.y - hy, P.x - hx);
  hero.cd = heroRate(); hero.aim = dir; hero.shotT = 0.18; hero.face = Math.cos(dir) >= 0 ? 1 : -1;
  const dmg = heroDmg(), ice = !!hero.evo.glacial, n = fan ? (hero.evo.storm ? 7 : 5) : 1;
  for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 0.17, a = dir + off, main = Math.abs(off) < 0.01;
    G.projs.push({ k: 'harrow', x: hx + Math.cos(a) * 6, y: hy + Math.sin(a) * 6, spd: 240, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, ang: a, d: 0, max: hero.reach * 1.6 + 24,
      dmg: dmg * (main ? 1 : 0.75), hit: new Set(), left: 1 + hero.wave, from: 'hero', ice, tgt: main && !isV ? t : null, vein: main && isV ? t : null }); }
  AU.play('arrow');
}
function doCast(t) {
  hero.swings++;
  const chain = hero.whirl > 0 && hero.swings % (hero.evo.storm ? 2 : 5 - hero.whirl) === 0;
  const hx = hero.x + hero.face * 6, hy = hero.y - 14, P = aimPt(t), isV = !t.d, ice = !!hero.evo.glacial;
  hero.cd = heroRate(); hero.aim = Math.atan2(P.y - hy, P.x - hx); hero.shotT = 0.25; hero.face = P.x >= hero.x ? 1 : -1;
  G.projs.push({ k: 'orb', x: hx, y: hy, tx: P.x, ty: P.y, spd: 170, dmg: heroDmg(), r: 13 + hero.wave * 4 + (ice ? 3 : 0), ice, tgt: isV ? null : t, vein: isV ? t : null, chain: chain ? (hero.evo.storm ? 6 : 4) : 0, from: 'hero' });
  AU.play('cast');
}
function heroHit(e, dmg, p, o) { // impacto de flecha u orbe del héroe
  const crit = R() < hero.crit; hurt(e, dmg * (crit ? 2 : 1), { from: 'hero', crit, kb: o && o.kb });
  if (p.ice && !e.dead) { e.slowT = 1.2; e.slowF = 0.55; if (!e.boss && R() < 0.2) e.stunT = Math.max(e.stunT || 0, 0.9); }
  if (crit && hero.evo.thunder && !p.zapped) { p.zapped = true; zap(e, heroDmg() * 1.3); }
  return crit;
}
function orbBlast(p) {
  let first = null;
  for (const e of G.enemies) { if (e.dead) continue; const ey = e.y - (e.fly ? 8 : 4);
    if (dist2(p.tx, p.ty, e.x, ey) > (p.r + e.d.r) * (p.r + e.d.r)) continue;
    first = first || e; const a = Math.atan2(ey - p.ty, e.x - p.tx); heroHit(e, p.dmg * (e === p.tgt ? 1 : 0.75), p, { kb: { x: Math.cos(a) * 2, y: Math.sin(a) * 2 } }); }
  if (p.vein && !p.vein.dead) hitVein(p.vein);
  if (p.chain && (p.tgt || first)) zap(p.tgt || first, p.dmg * 0.8, p.chain);
  const c1 = p.ice ? '#73eff7' : '#ff9ad5', c2 = p.ice ? '#ffffff' : '#cd6093';
  G.fx.push({ k: 'ring', x: p.tx, y: p.ty + 2, t: 0, T: 0.25, r: p.r, col: c1 });
  for (let i = 0; i < 12; i++) { const a = R() * Math.PI * 2, s = rf(15, 55); G.parts.push({ x: p.tx, y: p.ty, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, g: 0, life: rf(0.2, 0.4), t: 0, col: pick([c1, c2, '#ffffff']), sz: R() < 0.3 ? 2 : 1, k: 'spark' }); }
  if (first) { G.hitstop = Math.max(G.hitstop, 0.015); AU.play('hit'); }
}
function hitVein(v) {
  v.hp--; v.flash = 0.12; AU.play('vein'); burst(v.x, v.y - 5, ['#8a8fa3', '#feae34', '#ffe478'], 6, 40);
  if (v.hp <= 0) { v.dead = true; MAP.grid[v.ty][v.tx] = 0;
    const amt = v.kind === 'chest' ? 20 + G.wave * 3 : 8 + G.wave * 1.6;
    dropCoins(v.x, v.y - 4, amt, v.kind === 'chest' ? 9 : 6); burst(v.x, v.y - 5, ['#feae34', '#ffe478', '#ffffff'], 18, 60);
    if (v.kind === 'chest') { hero.hp = Math.min(hero.maxHp, hero.hp + 25); addText(hero.x, hero.y - 22, '+25', '#38b764', false); } }
}
function updVeins(dt) {
  G.veinT -= dt;
  if (G.veinT <= 0) { G.veinT = rf(12, 20);
    if (G.veins.filter(v => !v.dead).length < 3) {
      for (let k = 0; k < 40; k++) { const tx = ri(0, COLS - 1), ty = ri(1, ROWS - 3); if (MAP.grid[ty][tx] !== 0) continue;
        const kind = R() < 0.22 ? 'chest' : 'vein'; MAP.grid[ty][tx] = 6;
        G.veins.push({ tx, ty, x: tx * T + 8, y: ty * T + 13, hp: kind === 'chest' ? 2 : 3, kind, flash: 0, t: 0 });
        burst(tx * T + 8, ty * T + 8, ['#ffe478', '#ffffff'], 10, 30); break; }
    }
  }
  for (const v of G.veins) { v.t += dt; v.flash -= dt; }
  G.veins = G.veins.filter(v => !v.dead);
}


/* ===================== HABILIDAD: CARGA ===================== */
function useAbility() {
  if (G.state !== 'play' || hero.dead || hero.dash > 0) return;
  if (hero.abCd > 0) { AU.play('deny'); return; }
  if (hero.cls === 'ranged') return abVolley();
  if (hero.cls === 'magic') return abNova();
  let ix = INPUT.jx, iy = INPUT.jy; const K = INPUT.keys;
  if (K.ArrowLeft || K.KeyA) ix -= 1; if (K.ArrowRight || K.KeyD) ix += 1; if (K.ArrowUp || K.KeyW) iy -= 1; if (K.ArrowDown || K.KeyS) iy += 1;
  let a;
  if (Math.hypot(ix, iy) > 0.2) a = Math.atan2(iy, ix);
  else { let best = null, bd = 90 * 90; for (const e of G.enemies) { if (e.dead || !inMap(e)) continue; const d2 = dist2(hero.x, hero.y, e.x, e.y); if (d2 < bd) { bd = d2; best = e; } }
    a = best ? Math.atan2(best.y - hero.y, best.x - hero.x) : (hero.face > 0 ? 0 : Math.PI); }
  hero.dash = 0.24; hero.dashDir = a; hero.dashHit = new Set(); hero.abCd = hero.abMax; hero.inv = Math.max(hero.inv, 0.5); hero.face = Math.cos(a) >= 0 ? 1 : -1;
  AU.play('charge'); addShake(1.5);
}
function abVolley() {
  const n = 16 + 4 * (hero.lv.charge || 0), dmg = heroDmg() * 1.6 * hero.chargeMul, ice = !!hero.evo.glacial, hx = hero.x, hy = hero.y - 6;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2;
    G.projs.push({ k: 'harrow', x: hx + Math.cos(a) * 5, y: hy + Math.sin(a) * 5, spd: 220, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, ang: a, d: 0, max: 120, dmg, hit: new Set(), left: 3, from: 'hero', ice }); }
  hero.abCd = hero.abMax; hero.inv = Math.max(hero.inv, 0.4); hero.shotT = 0.25;
  G.fx.push({ k: 'ring', x: hx, y: hy + 4, t: 0, T: 0.3, r: 18, col: '#a7f070' }); AU.play('arrow'); AU.play('charge'); addShake(1.5);
}
function abNova() {
  const r = 46 + 6 * (hero.lv.charge || 0), dmg = heroDmg() * 2.2 * hero.chargeMul;
  for (const e of G.enemies) { if (e.dead) continue; if (dist2(hero.x, hero.y, e.x, e.y) > (r + e.d.r) * (r + e.d.r)) continue;
    hurt(e, dmg, { from: 'hero' }); if (e.dead) continue; e.slowT = 2.5; e.slowF = 0.5; if (!e.boss) e.stunT = Math.max(e.stunT || 0, 1.6); }
  hero.abCd = hero.abMax; hero.inv = Math.max(hero.inv, 0.4); hero.shotT = 0.3;
  G.fx.push({ k: 'ring', x: hero.x, y: hero.y - 2, t: 0, T: 0.4, r, col: '#73eff7' }); G.fx.push({ k: 'ring', x: hero.x, y: hero.y - 2, t: -0.08, T: 0.35, r: r * 0.6, col: '#ffffff' });
  for (let i = 0; i < 36; i++) { const a = R() * Math.PI * 2, s = rf(40, 120); G.parts.push({ x: hero.x, y: hero.y - 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, g: 0, life: rf(0.3, 0.6), t: 0, col: pick(['#73eff7', '#c7f6ff', '#ffffff']), sz: R() < 0.3 ? 2 : 1, k: 'spark' }); }
  AU.play('nova'); addShake(2); G.hitstop = 0.05;
}
function updDash(dt) {
  hero.dash -= dt; const c = Math.cos(hero.dashDir), s = Math.sin(hero.dashDir);
  hero.x = clamp(hero.x + c * 290 * dt, 5, MW - 5); hero.y = clamp(hero.y + s * 290 * dt, 10, MH - 1);
  const dmg = 12 * hero.dmgMul * 2.5 * hero.chargeMul;
  for (const e of G.enemies) { if (e.dead || hero.dashHit.has(e.id)) continue;
    if (dist2(hero.x, hero.y - 4, e.x, e.y - (e.fly ? 8 : 3)) < (e.d.r + 9) * (e.d.r + 9)) { hero.dashHit.add(e.id); hurt(e, dmg, { from: 'hero', kb: { x: c * 8, y: s * 8 } }); if (!e.boss && !e.dead) e.stunT = Math.max(e.stunT || 0, 0.9); } }
  for (const v of G.veins) { const k = 'v' + v.tx + '_' + v.ty; if (!v.dead && !hero.dashHit.has(k) && dist2(hero.x, hero.y, v.x, v.y) < 144) { hero.dashHit.add(k); hitVein(v); } }
  for (let i = 0; i < 2; i++) G.parts.push({ x: hero.x + rf(-3, 3), y: hero.y - rf(0, 12), vx: -c * 30, vy: -s * 30, g: 0, life: 0.3, t: 0, col: pick(['#ffe478', '#ffffff', '#73eff7']), sz: R() < 0.4 ? 2 : 1, k: 'spark' });
  if (hero.dash <= 0) {
    const r = 30;
    for (const e of G.enemies) { if (e.dead) continue; if (dist2(hero.x, hero.y, e.x, e.y) < (r + e.d.r) * (r + e.d.r)) { hurt(e, dmg * 0.6, { from: 'hero' }); if (!e.boss && !e.dead) e.stunT = Math.max(e.stunT || 0, 0.6); } }
    G.fx.push({ k: 'ring', x: hero.x, y: hero.y - 2, t: 0, T: 0.35, r, col: '#ffe478' }); smoke(hero.x, hero.y, 6, '#c9ccd8'); AU.play('boom'); addShake(2.5); G.hitstop = 0.06;
  }
}

/* ===================== COMPAÑEROS ===================== */
function newComp(id) { return { id, d: COMPANIONS[id], x: hero.x, y: hero.y, stars: 1, cd: 0, face: 1, walk: 0, atk: 0, t: R() * 9 }; }
function compDmg(c) { return c.d.dmg * (1 + 0.45 * (c.stars - 1)) * (1 + 0.05 * G.level); }
function updComps(dt) {
  hero.guard = G.comps.some(c => c.id === 'paladin') ? 0.25 : 0;
  const n = G.comps.length;
  G.comps.forEach((c, i) => {
    const d = c.d; c.t += dt; c.cd -= dt; if (c.atk > 0) c.atk -= dt;
    const ax = hero.dead ? MAP.spawn.x : hero.x, ay = hero.dead ? MAP.spawn.y : hero.y;
    const sa = (i / Math.max(1, n)) * Math.PI * 2 + G.time * 0.25; const hx = ax + Math.cos(sa) * 15, hy = ay + Math.sin(sa) * 8 + 2;
    let tx = hx, ty = hy, tgt = null;
    if (d.kind === 'melee') {
      let best = 1e9; for (const e of G.enemies) { if (e.dead || !inMap(e)) continue; if (e.fly && !d.fly && c.id !== 'hound') { } const dh = dist2(ax, ay, e.x, e.y); if (dh > d.leash * d.leash) continue; const dc = dist2(c.x, c.y, e.x, e.y); if (dc < best) { best = dc; tgt = e; } }
      if (tgt) { tx = tgt.x - Math.sign(tgt.x - c.x) * 5; ty = tgt.y + 1;
        if (Math.sqrt(dist2(c.x, c.y, tgt.x, tgt.y)) < tgt.d.r + 7 && c.cd <= 0) {
          c.cd = d.rate; c.atk = 0.15; const dm = compDmg(c);
          hurt(tgt, dm, { from: 'comp', kb: { x: Math.sign(tgt.x - c.x) * 2, y: 0 } });
          if (d.splash) { for (const e of G.enemies) if (!e.dead && e !== tgt && dist2(tgt.x, tgt.y, e.x, e.y) < d.splash * d.splash) hurt(e, dm * 0.6, { from: 'comp' });
            G.fx.push({ k: 'ring', x: tgt.x, y: tgt.y - 3, t: 0, T: 0.25, r: d.splash, col: c.id === 'paladin' ? '#ffe478' : '#ffffff' }); }
          AU.play('hit');
        } }
    } else if (d.kind === 'ranged' || d.kind === 'breath') {
      tgt = findTarget(c.x, c.y, d.range, 0, true, 'first');
      if (tgt && c.cd <= 0) {
        c.cd = d.rate; c.atk = 0.12; const dm = compDmg(c);
        if (d.kind === 'breath') {
          const a = Math.atan2(tgt.y - c.y, tgt.x - c.x);
          for (const e of G.enemies) { if (e.dead) continue; const dd = Math.sqrt(dist2(c.x, c.y, e.x, e.y)); if (dd < d.range && Math.abs(angDiff(Math.atan2(e.y - c.y, e.x - c.x), a)) < 0.45) hurt(e, dm, { from: 'comp', silent: R() < 0.6 }); }
          for (let k = 0; k < 3; k++) { const s = rf(50, 90), aa = a + rf(-0.35, 0.35); G.parts.push({ x: c.x, y: c.y - 10, vx: Math.cos(aa) * s, vy: Math.sin(aa) * s, g: 0, life: 0.35, t: 0, col: pick(['#ffe478', '#feae34', '#f77622', '#e43b44']), sz: R() < 0.5 ? 2 : 1, k: 'fire' }); }
          AU.play('fire');
        } else if (d.proj === 'fireball') G.projs.push({ k: 'fireball', x: c.x, y: c.y - 8, tx: tgt.x, ty: tgt.y, spd: 150, dmg: dm, splash: d.splash, from: 'comp' });
        else if (d.proj === 'bolt') { const a = Math.atan2(tgt.y - c.y, tgt.x - c.x); G.projs.push({ k: 'bolt', x: c.x, y: c.y - 6, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, d: 0, max: d.range + 30, dmg: dm, hit: new Set(), ang: a, from: 'comp', pierce: true }); AU.play('bolt'); }
        else { G.projs.push({ k: d.proj === 'stone' ? 'stone' : 'arrow', x: c.x, y: c.y - 7, tgt, tx: tgt.x, ty: tgt.y, spd: 200, dmg: dm, from: 'comp' }); AU.play('arrow'); }
      }
      if (tgt) c.face = tgt.x > c.x ? 1 : -1;
    }
    if (d.heal && !hero.dead && hero.hp < hero.maxHp) { hero.hp = Math.min(hero.maxHp, hero.hp + d.heal * c.stars * dt); if (R() < dt * 4) G.parts.push({ x: hero.x + rf(-5, 5), y: hero.y - rf(2, 12), vx: 0, vy: -14, g: 0, life: 0.6, t: 0, col: '#a7f070', sz: 1, k: 'spark' }); }
    const dx = tx - c.x, dy = ty - c.y, dd = Math.hypot(dx, dy);
    if (dd > 1.5) { const s = Math.min(dd, d.spd * (dd > 40 ? 1.7 : 1) * dt); c.x += dx / dd * s; c.y += dy / dd * s; c.walk += dt * 9; if (Math.abs(dx) > 1 && !(tgt && d.kind !== 'melee')) c.face = dx > 0 ? 1 : -1; }
  });
}

function tryPull() {
  const cost = gachaCost();
  if (G.gold < cost) { AU.play('deny'); toast('NECESITAS ' + cost + ' DE ORO PARA TIRAR'); return; }
  G.gold -= cost; G.pulls++; G.pity++;
  const r = R() * 100; let rar = r < 3 ? 3 : r < 15 ? 2 : r < 45 ? 1 : 0;
  if (G.pity >= 10 && rar < 2) rar = R() < 0.2 ? 3 : 2;
  if (rar >= 2) G.pity = 0;
  const pool = Object.keys(COMPANIONS).filter(k => COMPANIONS[k].rar === rar); const id = pick(pool);
  G.gacha = { t: 0, id, rar, isNew: !G.compOwned[id] }; G.state = 'gacha'; AU.play('crank'); G.sel = null;
}
function gachaCost() { return Math.round(45 * Math.pow(1.5, G.pulls) / 5) * 5; }
function finishGacha() {
  const { id } = G.gacha;
  if (G.compOwned[id]) { const c = G.comps.find(c => c.id === id); if (c) c.stars = Math.min(5, c.stars + 1); }
  else { G.compOwned[id] = 1; const c = newComp(id); c.x = MAP.gacha.x; c.y = MAP.gacha.y + 4; G.comps.push(c); }
  G.state = 'play'; G.gacha = null;
}

/* ===================== CARTAS DE NIVEL ===================== */
function upDesc(u) {
  const lv = hero.lv[u.id] || 0, o = upOf(u);
  if (u.id === 'whirl') return lv === 0 ? (o.lvDesc ? o.desc : 'Cada 4 tajos giras 360° y golpeas a todos.') : o.lvDesc ? o.lvDesc(4 - lv) : 'El torbellino llega cada ' + (4 - lv) + ' tajos.';
  if (u.id === 'wave' && lv > 0) return o.desc2 || 'La onda cortante llega más lejos y hace más daño.';
  return o.desc;
}
function rollCards() {
  const opts = [];
  const owned = new Set(G.towers.map(t => t.type).concat(G.tray.map(t => t.type)));
  for (const k of TOWER_ORDER) { let w = owned.has(k) ? 0.6 : 1.2; if (k === 'mine' && G.wave < 3) w = 0.3; if (k === 'banner' && G.towers.length < 3) w = 0.2; opts.push({ kind: 'tower', id: k, w }); }
  for (const u of UPGRADES) { const lv = hero.lv[u.id] || 0; if (lv >= u.max) continue; const evoPath = lv > 0 && EVOLUTIONS.some(v => v.up === u.id && !hero.evo[v.id]); opts.push({ kind: 'up', id: u.id, w: (u.rar === 2 ? 0.5 : u.rar === 1 ? 0.8 : 1) * (evoPath ? 3.2 : lv > 0 ? 1.8 : 1) }); }
  const res = [];
  if (G.level === 2) { res.push({ kind: 'tower', id: 'archer' }); opts.splice(opts.findIndex(o => o.id === 'archer' && o.kind === 'tower'), 1); }
  while (res.length < 3 && opts.length) {
    let tw = 0; for (const o of opts) tw += o.w; let r = R() * tw, idx = 0;
    for (let i = 0; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) { idx = i; break; } }
    res.push(opts.splice(idx, 1)[0]);
  }
  if (!res.some(c => c.kind === 'tower')) { const towersLeft = opts.filter(o => o.kind === 'tower'); if (towersLeft.length) res[2] = pick(towersLeft); }
  res.sort(() => R() - 0.5); const ev = evoReady(); if (ev.length) { res.pop(); res.unshift({ kind: 'evo', id: ev[0].id }); }
  return res;
}
function evoReady() { return EVOLUTIONS.filter(v => !hero.evo[v.id] && (hero.lv[v.up] || 0) >= UPGRADES.find(u => u.id === v.up).max && G.towers.some(t => t.type === v.tower)); }
function evoCheck() { // avisos simples, una vez por partida
  for (const v of EVOLUTIONS) { if (hero.evo[v.id]) continue; const u = UPGRADES.find(x => x.id === v.up); if ((hero.lv[v.up] || 0) < u.max) continue;
    const has = G.towers.some(t => t.type === v.tower);
    if (has && G.evoSaid[v.id] !== 2) { G.evoSaid[v.id] = 2; toast('¡EVOLUCIÓN LISTA! APARECERÁ AL SUBIR DE NIVEL', 3.2); return; }
    if (!has && !G.evoSaid[v.id]) { G.evoSaid[v.id] = 1; toast(upOf(u).name.toUpperCase() + ' AL MÁXIMO: CONSTRUYE ' + TOWERS[v.tower].short + ' PARA EVOLUCIONAR', 3.6); return; } } }
function rerollCards() { if (G.state !== 'levelup' || G.rerolls <= 0 || G.cardT < 0.45) { AU.play('deny'); return; } G.rerolls--; G.cards = rollCards(); G.cardT = 0.1; AU.play('card'); }
function zap(from, dmg, n) {
  const pts = [{ x: from.x, y: from.y - 6 }], hit = new Set([from.id]); let cur = from;
  for (let k = 0; k < (n || 3); k++) { let best = null, bd = 60 * 60;
    for (const e of G.enemies) { if (e.dead || hit.has(e.id)) continue; const d = dist2(cur.x, cur.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
    if (!best) break; hit.add(best.id); pts.push({ x: best.x, y: best.y - 6 }); hurt(best, dmg, { from: 'hero', pierce: true }); cur = best; }
  G.fx.push({ k: 'zap', pts, t: 0, T: 0.22 }); AU.play('crit');
}
function bloodBurst(e) {
  const r = 22, dmg = 12 * hero.dmgMul * 0.8;
  for (const o of G.enemies) { if (o.dead || o === e) continue; if (dist2(e.x, e.y, o.x, o.y) <= r * r) hurt(o, dmg, { from: 'hero', blood: true }); }
  hero.hp = Math.min(hero.maxHp, hero.hp + 2);
  G.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, T: 0.25, r, col: '#e43b44' }); burst(e.x, e.y - 4, ['#e43b44', '#b13e53', '#6e2234'], 10, 55);
}
function openLevelUp() { G.cards = rollCards(); G.state = 'levelup'; G.cardT = 0; G.pendingLv--; AU.play('card'); }
function applyCard(c) {
  AU.play('upgrade');
  if (c.kind === 'evo') { const v = EVOLUTIONS.find(x => x.id === c.id); hero.evo[v.id] = 1; hero.evoSword = v.id; G.state = 'play';
    announce('¡EVOLUCIÓN!', evoOf(v).name.toUpperCase(), v.col); AU.play('frenzy'); addShake(2.5); burst(hero.x, hero.y - 8, [v.col, '#ffffff', '#fff3b0'], 40, 80);
    G.fx.push({ k: 'ring', x: hero.x, y: hero.y, t: 0, T: 0.5, r: 40, col: v.col }); return; }
  if (c.kind === 'tower') { G.tray.push({ type: c.id, lvl: 1 }); G.state = 'play'; enterPlace(G.tray.length - 1); return; }
  hero.lv[c.id] = (hero.lv[c.id] || 0) + 1;
  switch (c.id) {
    case 'dmg': hero.dmgMul += 0.25; break;
    case 'spd': hero.rateMul *= 0.87; break;
    case 'reach': hero.reach *= 1.2; break;
    case 'move': hero.spd *= 1.12; break;
    case 'hp': hero.maxHp += 30; hero.hp = hero.maxHp; break;
    case 'regen': hero.regen += 1; break;
    case 'magnet': hero.magnet *= 1.6; break;
    case 'crit': hero.crit += 0.12; break;
    case 'whirl': hero.whirl++; break;
    case 'wave': hero.wave++; break;
    case 'leech': hero.leech += 0.04; break;
    case 'greed': hero.greed += 0.25; break;
    case 'wis': hero.wis += 0.2; break;
    case 'wall': G.castleMax += 5; G.castleHp = Math.min(G.castleMax, G.castleHp + 8); break;
    case 'mason': hero.mason++; break;
    case 'charge': hero.abMax *= 0.8; hero.chargeMul += 0.4; break;
  }
  G.state = 'play'; evoCheck();
}

/* ===================== COLOCACIÓN ===================== */
function validTile(tx, ty) { return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && MAP.grid[ty][tx] === 0; }
function enterPlace(idx) {
  G.state = 'place'; G.placeIdx = idx; G.sel = null;
  let bx = clamp(Math.floor(hero.x / T), 0, COLS - 1), by = clamp(Math.floor(hero.y / T) - 1, 0, ROWS - 1);
  let best = null, bd = 1e9;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (validTile(x, y)) { const d = (x - bx) * (x - bx) + (y - by) * (y - by); if (d < bd) { bd = d; best = [x, y]; } }
  G.ghost = best ? { tx: best[0], ty: best[1] } : { tx: bx, ty: by };
}
function confirmPlace() {
  const gh = G.ghost; if (!validTile(gh.tx, gh.ty)) { AU.play('deny'); return; }
  const it = G.tray.splice(G.placeIdx, 1)[0];
  const t = makeTower(it.type, gh.tx, gh.ty, it.lvl, it.br); G.towers.push(t); MAP.grid[gh.ty][gh.tx] = 5;
  AU.play('build'); smoke(t.x, t.y + 4, 10, '#c9ccd8'); G.fx.push({ k: 'ring', x: t.x, y: t.y + 4, t: 0, T: 0.35, r: 14, col: '#ffffff' });
  G.state = 'play'; evoCheck();
  if (!SAVE.tipSyn) { SAVE.tipSyn = 1; save(); toast('CONSEJO: ALGUNAS ESTRUCTURAS SE POTENCIAN SI LAS CONSTRUYES PEGADAS', 5); }
}
function moveTower(t) { MAP.grid[t.ty][t.tx] = 0; G.towers = G.towers.filter(x => x !== t); G.tray.push({ type: t.type, lvl: t.lvl, br: t.br }); G.sel = null; enterPlace(G.tray.length - 1); }

/* ===================== UPDATE ===================== */
function update(dt) {
  G.time += dt;
  if (!G.hold) { G.waveT -= dt; if (G.waveT <= 0) startWave(); }
  else if (!G.spawnQ.length && !G.enemies.some(e => !e.dead)) { realmClear(); return; }
  while (G.spawnQ.length && G.spawnQ[0].t <= G.time) {
    const s = G.spawnQ.shift(); const e = spawnEnemy(s.k, s.pi, s.hp);
    if (s.boss) G.bossRef = e;
  }
  updHero(dt); updComps(dt);
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.t += dt; e.flash -= dt; e.hitCd -= dt;
    let sl = 1; if (e.slowT > 0) { e.slowT -= dt; sl = e.slowF; }
    if (e.stunT > 0) { e.stunT -= dt; continue; }
    const tp = e.P[e.wi]; const last = e.wi >= e.P.length - 1;
    const tx = tp.x + (last ? 0 : e.jx), ty = tp.y + (last ? 0 : e.jy);
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy), sp = e.spd * sl;
    if (d <= sp * dt + 0.4) { e.x = tx; e.y = ty; e.wi++; if (e.wi >= e.P.length) { reachCastle(e); continue; } }
    else { e.vx = dx / d * sp; e.vy = dy / d * sp; e.x += e.vx * dt; e.y += e.vy * dt; if (Math.abs(dx) > 0.5) e.face = dx > 0 ? 1 : -1; }
    e.prog = e.wi * 10000 - d;
    if (!hero.dead && e.hitCd <= 0 && dist2(hero.x, hero.y, e.x, e.y) < (e.d.r + 5) * (e.d.r + 5)) { e.hitCd = 1; heroHurt(e.d.dmg * (1 + G.wave * 0.04), e); }
    if (e.d.heal) { e.sumT -= dt; if (e.sumT <= 0) { e.sumT = 2.2; for (const o of G.enemies) if (!o.dead && o !== e && dist2(o.x, o.y, e.x, e.y) < 900) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.12); G.parts.push({ x: o.x, y: o.y - 8, vx: 0, vy: -16, g: 0, life: 0.5, t: 0, col: '#a7f070', sz: 1, k: 'spark' }); }
      G.fx.push({ k: 'ring', x: e.x, y: e.y - 3, t: 0, T: 0.4, r: 30, col: '#38b764' }); } }
    if (e.d.summon && inMap(e)) { e.sumT -= dt; if (e.sumT <= 0) { e.sumT = e.type === 'dragon' ? 5 : 4.5; const cnt = e.type === 'dragon' ? 4 : 3;
      for (let k = 0; k < cnt; k++) spawnEnemy(e.d.summon, 0, hpMulFor(G.wave) * 0.7, { P: e.P, wi: e.wi, x: e.x + rf(-8, 8), y: e.y + rf(-6, 6) });
      burst(e.x, e.y - 8, ['#8e478c', '#5d275d', '#cd6093'], 16, 50); G.fx.push({ k: 'ring', x: e.x, y: e.y - 6, t: 0, T: 0.4, r: 22, col: '#cd6093' }); } }
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  updTowers(dt); updProjs(dt);
  for (const z of G.zones) { z.t += dt;
    for (const e of G.enemies) if (!e.dead && !e.fly && dist2(z.x, z.y, e.x, e.y) < z.r * z.r) { e.burnT = 0.3; if (z.slow) { e.slowT = Math.max(e.slowT, 0.3); e.slowF = 1 - z.slow; } hurt(e, z.dps * dt, { from: 'tower', silent: true }); }
    if (R() < dt * 30) G.parts.push({ x: z.x + rf(-z.r, z.r) * 0.8, y: z.y + rf(-z.r, z.r) * 0.5, vx: 0, vy: rf(-25, -10), g: 0, life: rf(0.2, 0.45), t: 0, col: pick(['#ffe478', '#feae34', '#f77622', '#e43b44']), sz: R() < 0.3 ? 2 : 1, k: 'fire' }); }
  G.zones = G.zones.filter(z => z.t < z.dur);
  updVeins(dt);
  // monedas
  for (const c of G.coins) {
    c.t += dt;
    if (c.m === 0) {
      c.vz -= 240 * dt; c.z += c.vz * dt; if (c.z <= 0) { c.z = 0; c.vz *= -0.45; c.vx *= 0.55; c.vy *= 0.55; if (Math.abs(c.vz) < 14) c.vz = 0; }
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (!hero.dead && c.t > 0.3 && dist2(c.x, c.y, hero.x, hero.y) < hero.magnet * hero.magnet) c.m = 1;
      if (c.t > 6) { c.m = 2; c.sx = c.x + MX; c.sy = c.y + MY - c.z; c.sp = 40; }
    } else if (c.m === 1) {
      if (hero.dead) { c.m = 0; continue; }
      const dx = hero.x - c.x, dy = hero.y - 7 - (c.y - c.z), d = Math.hypot(dx, dy); c.sp += 420 * dt;
      if (d < 5) { c.dead = true; G.gold += c.v; G.goldTotal += c.v; G.goldPulse = 0.2; AU.play('coin'); }
      else { const s = Math.min(d, c.sp * dt); c.x += dx / d * s; c.y += dy / d * s; }
    } else {
      const gx = HUDGOLD.x, gy = HUDGOLD.y; const dx = gx - c.sx, dy = gy - c.sy, d = Math.hypot(dx, dy); c.sp += 500 * dt;
      if (d < 5) { c.dead = true; G.gold += c.v; G.goldTotal += c.v; G.goldPulse = 0.2; AU.play('coin'); }
      else { const s = Math.min(d, c.sp * dt); c.sx += dx / d * s; c.sy += dy / d * s; }
    }
  }
  G.coins = G.coins.filter(c => !c.dead);
  // partículas y textos
  for (const p of G.parts) { p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'smoke') { p.vx *= 0.96; } }
  G.parts = G.parts.filter(p => p.t < p.life); if (G.parts.length > 700) G.parts.splice(0, G.parts.length - 700);
  for (const t of G.texts) { t.t += dt; t.y += t.vy * dt; t.vy *= 0.92; }
  G.texts = G.texts.filter(t => t.t < t.dur);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < f.T);
  for (const d of G.decals) d.t += dt; G.decals = G.decals.filter(d => d.t < d.dur); if (G.decals.length > 120) G.decals.splice(0, G.decals.length - 120);
  for (const a of G.amb) { const k = TH.amb; if (k === 'snow') { a.y += (8 + a.s * 10) * dt; a.x += Math.sin(G.time + a.p) * 6 * dt; } else if (k === 'leaves') { a.y += (10 + a.s * 8) * dt; a.x += (6 + Math.sin(G.time * 2 + a.p) * 10) * dt; } else { a.y -= 3 * dt; a.x += Math.sin(G.time * 0.8 + a.p) * 4 * dt; }
    if (a.y > MH) a.y = -2; if (a.y < -2) a.y = MH; if (a.x > MW) a.x = 0; if (a.x < 0) a.x = MW; }
  // combos y frenesí
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  if (G.frenzyT > 0) G.frenzyT -= dt;
  G.shake = Math.max(0, G.shake - dt * 14); G.castleFlash -= dt; G.goldPulse -= dt;
  // música
  const fz = clamp((G.wave - 1) / 28, 0, 1);
  AU.bpm = 96 + 54 * fz + (G.bossRef ? 12 : 0) + (G.frenzyT > 0 ? 10 : 0); AU.inten = G.wave < 5 ? 0 : G.wave < 15 ? 1 : 2; if (G.bossRef || G.frenzyT > 0) AU.inten = 2;
  // nivel
  if (G.pendingLv > 0 && G.state === 'play') openLevelUp();
  // pistas
  if (G.tips.length && (!G.toast || G.toast.t > G.toast.dur)) toast(G.tips.shift(), 4.2);
  if (!G.saidGacha && G.gold >= gachaCost() && G.wave >= 1) { G.saidGacha = true; toast('¡VISITA EL RELICARIO PARA RECLUTAR COMPAÑEROS!', 4); }
}
const HUDGOLD = { x: 0, y: 0 };
