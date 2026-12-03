'use strict';
/* =========================================================
   ALMENA — arte pixel (todo generado en código)
   ========================================================= */
const ST = ['#c9ccd8', '#8a8fa3', '#5a5f73'];
const DST = ['#8a8fa3', '#5a5f73', '#3d4152'];
const FST = ['#b9d8ee', '#6d8fb3', '#45627f'];
const WD = ['#c28a56', '#8f5a36', '#5e3a26'];
function stoneBlock(g, x, y, w, h, P) {
  R_(g, x, y, w, h, P[1]);
  let band = 0;
  for (let yy = y + 3; yy < y + h; yy += 3) { R_(g, x, yy, w, 1, P[2]); const off = band++ % 2 ? 2 : 0; for (let xx = x + 1 + off; xx < x + w - 1; xx += 4) R_(g, xx, yy - 2, 1, 2, P[2]); }
  R_(g, x, y, w, 1, P[0]); R_(g, x, y, 1, h, P[0]); R_(g, x + w - 1, y, 1, h, P[2]);
}
function woodBlock(g, x, y, w, h) { R_(g, x, y, w, h, WD[1]); for (let yy = y + 2; yy < y + h; yy += 3) R_(g, x, yy, w, 1, WD[2]); R_(g, x, y, w, 1, WD[0]); }
const outlined = (w, h, fn) => S(autoOutline(canv(w, h, fn)));

const ART = {};
function buildArt() {
  /* ---------- Héroe ---------- */
  const heroTop = [
    '.....pp.....', '....0pn0....', '...088890...', '..08889990..', '..0bbbbba0..', '..08999aa0..', '...0aaaa0...',
    '..0jjqjjj0..', '.09jjqjjja0.', '.08jjqjjj90.', '..0aaaaaa0..'];
  ART.heroA = sprS(heroTop.concat(['..0a0..0a0..', '..030..030..', '..000..000..']));
  ART.heroB = sprS(heroTop.concat(['...0a00a0...', '...030030...', '...000000...']));
  ART.heroGold = tintOf(ART.heroA.c, '#feae34');
  const rangerTop = ['.....gs.....', '....gggs....', '...ggggss...', '..gggggggs..', '..gccccccs..', '..gc1cc1cs..', '...0cccc0...',
    '..0tt4ttt0..', '.0gtt4tttg0.', '.0ctt4tttc0.', '..04q44440..'];
  const mageTop = ['.......x....', '......xxm...', '.....xxxm...', '....xxexxm..', '....mqqqqm..', '.mxxxxxxxxm.', '..0c1cc1c0..',
    '..07777770..', '.0cxx77xxc0.', '.0xxxx7xxx0.', '..0mxxxxm0..'];
  const RA = sprS(rangerTop.concat(['..030..030..', '..020..020..', '..000..000..'])), RB = sprS(rangerTop.concat(['...030030...', '...020020...', '...000000...']));
  const MA = sprS(mageTop.concat(['..0mmmmmm0..', '...02..20...', '...00..00...'])), MB = sprS(mageTop.concat(['..0mmmmmm0..', '....0220....', '....0000....']));
  ART.heroes = { melee: { A: ART.heroA, B: ART.heroB, gold: ART.heroGold }, ranged: { A: RA, B: RB, gold: tintOf(RA.c, '#feae34') }, magic: { A: MA, B: MB, gold: tintOf(MA.c, '#feae34') } };
  const bowR = (a, b) => ['8' + a + '...', '8.' + a + '..', '8..' + b + '.', '8..' + a + '.', '8...' + a, '8...q', '8...' + a, '8..' + a + '.', '8..' + b + '.', '8.' + a + '..', '8' + a + '...'];
  const staffR = (a, b) => ['.........4' + a + '.', '3344444444' + b + a, '.........4' + a + '.'];
  const WC = { base: ['B', 'C', 'y', '7'], storm: ['q', 'e', 'q', 'z'], glacial: ['k', 'l', 'l', '7'], crimson: ['n', 'p', 'p', 'd'], midas: ['e', 'z', 'e', 'z'], thunder: ['j', 'k', 'k', '7'] };
  ART.bows = {}; ART.staffs = {}; ART.gemCol = {};
  for (const k in WC) { const [a, b, c, d] = WC[k]; ART.bows[k] = autoOutline(rowsToCanvas(bowR(a, b))); ART.staffs[k] = autoOutline(rowsToCanvas(staffR(c, d))); ART.gemCol[k] = PAL[c]; }
  ART.sword = autoOutline(rowsToCanvas(['..q999999...', '33q88888887.', '..q.........']));
  ART.swordEvo = {
    storm: autoOutline(rowsToCanvas(['.q.eeeeeeee...', '3qqzzzzzzzzz7.', '.q.qqqqqqqq...'])),
    glacial: autoOutline(rowsToCanvas(['.l.kkkkkkkk...', '3ll77lllllll7.', '.l.kkkkkkkk...'])),
    crimson: autoOutline(rowsToCanvas(['.p.nnnnnnnn...', '3ppdpppppppp7.', '.p.oonnnnnn...'])),
    midas: autoOutline(rowsToCanvas(['.q.zzzzzzzz...', '3qqeeeeeeeee7.', '.q.qqqqqqqq...'])),
    thunder: autoOutline(rowsToCanvas(['.k.jjjjjjjj...', '3kk77lllllll7.', '.k.jjjjjjjj...'])),
  };

  /* ---------- Enemigos ---------- */
  ART.goblin = sprS(['...0000...', '..0gggg0..', '00geggeg00', '0g0gssg0g0', '.0.0gg0.0.', '..022220..', '.0g2332g0.', '..022220..', '..0s00s0..', '..00..00..']);
  ART.wolf = sprS(['........0.0.', '........0909', '0......09990', '.a000009e9a0', '.0a99999990.', '..0a9999a0..', '..0a0..0a0..', '..00....00..']);
  ART.skeleton = sprS(['...0000...', '..077770..', '..0b77b0..', '..077870..', '...0770...', '.00788700.', '.70.77.07.', '...0880...', '...0770...', '..07..70..', '..07..70..', '..00..00..']);
  ART.orc = sprS(['...000000...', '..0tttttt0..', '.0tpttttpt0.', '.0tttttttt0.', '.0t7tttt7t0.', '..0tttttt0..', '0t03344330t0', '0t03333330t0', '.0033443300.', '..03333330..', '..0t0..0t0..', '..000..000..']);
  ART.bat = sprS(['0........0', 'x0..00..0x', 'xx00xx00xx', '.xxpxxpxx.', '..0xxxx0..', '...0..0...']);
  ART.bat2 = sprS(['...0000...', '..0xxxx0..', '.0xpxxpx0.', '0xx0xx0xx0', 'x0..00..0x', '0........0']);
  ART.shaman = sprS(['...0000..e', '..077770.q', '..0b77b0.3', '.0gg77gg03', '..0xxxx0.3', '.0xxmxxx03', '.0xmxxmx03', '.0xxxxxx03', '..0xxxx0.3', '..0g00g0..', '..00..00..']);
  ART.knight = sprS(['....0nn0....', '...0noo0....', '..01111110..', '..01bbbb10..', '..01p11p10..', '..01111110..', '.0a1bbbb1a0.', '0aa1bnnb1aa0', '0a01bnnb10a0', '.0.1bbbb1.0.', '..01111110..', '..010..010..', '..010..010..', '..000..000..']);
  ART.ogre = sprS(['.......000000.......', '.....00tttttt00.....', '....0tttttttttt0....', '....0ttpttttptt0....', '....0tttttttttt0....', '....0tt7tttt7tt0....', '.....0tt0000tt0.....',
    '..000tttttttttt000..', '.0tt0tt333333tt0tt0.', '0ttt0t33444433t0ttt0', '0ttt0t33333333t0ttt0', '0ttt0t34333343t0ttt0', '.0tt0t33333333t0tt0.', '..00.0333333330.00..', '.....0tt0000tt0.....', '.....0tt0..0tt0.....', '....0ttt0..0ttt0....', '....00000..00000....']);
  ART.lich = sprS(['......0000......', '.....0xxxx0.....', '....0xxmmxx0....', '...0xm7777mx0...', '...0xml77lmx0...', '...0xm7777mx0...', '....0m0770m0....', '...0xxm00mxx0...', '..0xxxxmmxxxx0..', '.0xxmxxxxxxmxx0.',
    '.07xmxxqqxxmx70.', '.07xmxxqqxxmx70.', '..0xmxxxxxxmx0..', '..0xmxxxxxxmx0..', '..0xxmxxxxmxx0..', '.0xxxmxxxxmxxx0.', '.0xxmxxxxxxmxx0.', '0xxxmmxxxxmmxxx0', '0000000000000000']);
  ART.dragon = sprS(['0......................0', 'n00.......0000.......00n', 'nnn0.....0pppp0.....0nnn', 'onnn0...0peppep0...0nnno', 'oonnn0..0pppppp0..0nnnoo', '.oonnn0.0p7pp7p0.0nnnoo.', '..oonnn00pppppp00nnnoo..',
    '...oonnnnppqqppnnnnoo...', '....oonnppqqqqppnnoo....', '.....o0nppqqqqppn0o.....', '......0nppqqqqppn0......', '......0nppqqqqppn0......', '.......0nppqqppn0.......', '......0n0nppppn0n0......', '......000.0nn0.000......', '...........0n0..........', '...........0n0..........', '............00..........']);

  /* ---------- Compañeros ---------- */
  const T10 = ['...HHHH...', '..HHHHHH..', '..HSSSSH..', '..S1SS1S..', '...SSSS...', '..TTTTTT..', '.STTBBTTS.', '..TTTTTT..', '...LLLL...', '...L..L...', '..FF..FF..'];
  const person = (map, extra) => { const rows = T10.map(r => r.split('').map(ch => map[ch] || ch).join('').split(''));
    (extra || []).forEach(([x, y, c]) => { if (rows[y]) rows[y][x] = c; }); return sprS(rows.map(r => r.join(''))); };
  ART.squire = person({ H: '9', S: 'c', T: '3', B: 'q', L: 'a', F: '2' }, [[0, 5, 'j'], [1, 5, 'j'], [0, 6, 'j'], [1, 6, 'q'], [0, 7, 'j'], [1, 7, 'j'], [9, 2, '8'], [9, 3, '8'], [9, 4, '8'], [9, 5, 'q']]);
  ART.slinger = person({ H: 't', S: 'c', T: 'u', B: '3', L: '3', F: '2' }, [[9, 4, '3'], [9, 5, '3'], [8, 3, '3']]);
  ART.archer = person({ H: 'g', S: 'c', T: 's', B: '5', L: '3', F: '2' }, [[3, 3, '5'], [8, 2, '4'], [9, 3, '4'], [9, 4, '4'], [9, 5, '4'], [9, 6, '4'], [8, 7, '4']]);
  ART.monk = person({ H: 'c', S: 'c', T: 'r', B: '5', L: 'r', F: '3' }, [[0, 4, '4'], [0, 5, '4'], [0, 6, '4'], [0, 7, '4'], [0, 8, '4'], [0, 3, 'e']]);
  ART.dwarf = person({ H: '9', S: 'c', T: 'n', B: 'q', L: '3', F: '2' }, [[2, 4, 'r'], [3, 4, 'r'], [4, 4, 'r'], [5, 4, 'r'], [6, 4, 'r'], [7, 4, 'r'], [4, 5, 'r'], [5, 5, 'r'], [8, 6, '4'], [9, 6, '4'], [9, 5, '3'], [9, 7, '3']]);
  ART.mage = person({ H: 'i', S: 'c', T: 'j', B: 'q', L: 'i', F: '1' }, [[4, 0, 'e'], [9, 1, 'l'], [9, 2, '4'], [9, 3, '4'], [9, 4, '4'], [9, 5, '4'], [9, 6, '4'], [9, 7, '4'], [9, 8, '4']]);
  ART.paladin = person({ H: '8', S: 'c', T: '7', B: 'q', L: '9', F: 'a' }, [[4, 0, 'q'], [5, 0, 'q'], [4, 6, 'p'], [5, 6, 'p'], [0, 5, 'q'], [1, 5, 'q'], [0, 6, 'q'], [1, 6, 'p'], [0, 7, 'q'], [1, 7, 'q'], [9, 1, '8'], [9, 2, '8'], [9, 3, '8'], [9, 4, '8'], [9, 5, 'q']]);
  ART.hound = sprS(['......3.3.', '......4444', '3.....4414', '.3444444..', '..444444..', '..3.3..3.3']);
  ART.dragonling = sprS(['n..........n', 'nn..pppp..nn', 'nnnppeppeqnn', '.nnppppppnn.', '..nppqqppn..', '...ppqqpp...', '...p.pp.p...', '......p.....', '......pp....']);
  ART.griffin = sprS(['q..........q', 'qq..7777..qq', 'qqq77e77e7qq', '.qqq77r77qq.', '..qq5555qq..', '...555555...', '...5.55.5...', '...3....3...']);

  /* ---------- Iconos ---------- */
  const IC = {
    sword: ['........78', '.......787', '......787.', '.....787..', '....787...', '.q.787....', '..q87.....', '..3q......', '.3..q.....', '3.........'],
    swords: ['8......8', '78....87', '.78..87.', '..7887..', '..q88q..', '.3q..q3.', '3......3'],
    reach: ['..........8', '.........87', '........87.', '.......87..', '......87...', '.....87....', '....87.....', '.q.87......', '..q7.......', '.3.q.......', '3..........'],
    boot: ['..444.....', '..434.....', '..444.....', '..444.....', '..4444....', '..44444...', '.2444444..', '.22222222.'],
    heart: ['.pp...pp.', 'p7pp.pppp', 'p7ppppppp', 'ppppppppp', '.ppppppp.', '..ppppp..', '...ppp...', '....p....'],
    potion: ['...44...', '...88...', '..8gg8..', '.8gffg8.', '.8gggg8.', '.8gggg8.', '..8888..'],
    magnet: ['88....88', 'pp....pp', 'pp....pp', 'pp....pp', 'ppp..ppp', '.pppppp.', '..pppp..'],
    star: ['....e....', '....e....', '...eze...', 'eeeezeeee', '.eeezeee.', '..eeeee..', '.eee.eee.', '.e.....e.'],
    whirl: ['..lllll..', '.l.....l.', 'l..lll..l', 'l.l...l.l', 'l.l.l.l.l', 'l.l..ll.l', 'l..l....l', '.l..lll..', '..ll.....'],
    wave: ['...kll...', '.....ll..', '......ll.', '......7l.', '......7l.', '......7l.', '......ll.', '.....ll..', '...kll...'],
    drop: ['...p....', '...p....', '..ppp...', '.pp7pp..', '.p7ppp..', '.ppppp..', '..ppp...'],
    bag: ['...33...', '..3333..', '...44...', '.445544.', '4455q544', '445qq544', '4455q544', '.444444.'],
    book: ['jjjjjjj.', 'j77777j.', 'j7jjj7j8', 'j77777j8', 'j7jj77j8', 'j77777j8', 'jjjjjjj8', '.8888888'],
    wall: ['FF.FF.FF', 'FE.FE.FE', 'FEEEEEEE', 'EDEEDEED', 'EEEEEEEE', 'DEEDEEDE', 'EEE11EEE', 'EEE11EEE'],
    hammer: ['.9999...', '.98889..', '.9999...', '...4....', '...4....', '...4....', '...3....', '...3....'],
    coin: ['.qqq.', 'qezqr', 'qeqqr', 'qqqqr', '.rrr.'],
    hp: ['.p.p.', 'ppppp', 'ppppp', '.ppp.', '..p..'],
    skull: ['.777.', '7b7b7', '77777', '.7.7.'],
    crown: ['q.q.q', 'qqqqq', 'qpqjq', 'qqqqq'],
    charge: ['...e....', '...qe...', 'qqqqqe..', 'qqqqqqe.', 'rrrrrr..', '...rr...', '...r....'],
    arrow: ['.....777', '......77', '.....4.7', '....4...', '...4....', 'g.4.....', '.g......', 'g.g.....'],
    volley: ['7...7...7', '.4..4..4.', '..4.4.4..', '...444...', '....4....', '...g.g...'],
    eye: ['..7777..', '.7.kk.7.', '7.kj7k.7', '.7.kk.7.', '..7777..'],
    orb: ['..xxx..', '.xyyyx.', 'xyy7yyx', 'xyyyyyx', 'xyyyyyx', '.xyyyx.', '..xxx..'],
    bolt: ['...ll', '..ll.', '.llll', '..ll.', '.ll..', 'll...'],
    nova: ['...l...', '.l.l.l.', '..lll..', 'lll7lll', '..lll..', '.l.l.l.', '...l...'],
    dice: ['7777777', '7b777b7', '7777777', '777b777', '7777777', '7b777b7', '7777777'],
  };
  ART.icon = {}; for (const k in IC) ART.icon[k] = sprS(IC[k]);
  ART.coin = sprS(['.qqq.', 'qezqr', 'qeqqr', 'qqqqr', '.rrr.']);
  ART.coinS = sprS(['.q.', 'qer', '.r.']);

  /* ---------- Estructuras ---------- */
  ART.archerT = outlined(18, 27, g => {
    stoneBlock(g, 3, 20, 12, 6, ST); stoneBlock(g, 4, 9, 10, 12, ST);
    R_(g, 2, 7, 14, 3, WD[1]); R_(g, 2, 7, 14, 1, WD[0]); R_(g, 2, 9, 14, 1, WD[2]);
    R_(g, 4, 10, 1, 2, WD[2]); R_(g, 13, 10, 1, 2, WD[2]);
    for (const x of [2, 6, 10, 14]) { R_(g, x, 4, 2, 3, WD[1]); R_(g, x, 4, 1, 3, WD[0]); }
    R_(g, 7, 11, 4, 6, '#b13e53'); R_(g, 7, 11, 4, 1, '#e43b44'); R_(g, 8, 13, 2, 2, '#feae34'); g.clearRect(7, 16, 1, 1); g.clearRect(10, 16, 1, 1);
    R_(g, 8, 18, 2, 2, OUT); R_(g, 7, 22, 4, 4, '#3e2a1f'); R_(g, 8, 21, 2, 1, '#3e2a1f'); R_(g, 8, 23, 1, 1, '#feae34');
  });
  ART.archerGuy = sprS(['.gg.', 'gcgg', '.ss.', '.33.']);
  ART.cannonT = outlined(18, 14, g => {
    stoneBlock(g, 2, 6, 14, 7, ST); g.clearRect(2, 6, 1, 1); g.clearRect(15, 6, 1, 1); g.clearRect(2, 12, 1, 1); g.clearRect(15, 12, 1, 1);
    R_(g, 3, 6, 12, 1, '#dfe2ea'); R_(g, 5, 4, 8, 3, WD[1]); R_(g, 5, 4, 8, 1, WD[0]);
    R_(g, 3, 8, 3, 3, '#3e2a1f'); R_(g, 12, 8, 3, 3, '#3e2a1f'); R_(g, 4, 9, 1, 1, '#c28a56'); R_(g, 13, 9, 1, 1, '#c28a56');
  });
  ART.barrel = autoOutline(canv(12, 7, g => { R_(g, 1, 1, 8, 5, '#4a5163'); R_(g, 1, 1, 8, 1, '#7d8799'); R_(g, 1, 5, 8, 1, '#2c3140'); R_(g, 8, 0, 3, 7, '#4a5163'); R_(g, 8, 0, 3, 1, '#7d8799'); R_(g, 10, 2, 1, 3, '#14101e'); R_(g, 0, 2, 1, 3, '#2c3140'); }));
  ART.mortarT = outlined(18, 12, g => {
    stoneBlock(g, 2, 4, 14, 7, DST); g.clearRect(2, 4, 1, 1); g.clearRect(15, 4, 1, 1); g.clearRect(2, 10, 1, 1); g.clearRect(15, 10, 1, 1);
    R_(g, 4, 4, 10, 2, '#3d4152'); R_(g, 3, 4, 12, 1, '#8a8fa3');
  });
  ART.mortarBarrel = autoOutline(canv(10, 10, g => { R_(g, 1, 1, 8, 8, '#4a5163'); R_(g, 1, 1, 1, 8, '#7d8799'); R_(g, 8, 1, 1, 8, '#2c3140'); R_(g, 2, 1, 6, 2, '#14101e'); R_(g, 1, 4, 8, 1, '#c28a56'); R_(g, 1, 7, 8, 1, '#c28a56'); }));
  ART.ballistaT = outlined(18, 11, g => { woodBlock(g, 2, 4, 14, 4); R_(g, 3, 8, 2, 2, WD[2]); R_(g, 13, 8, 2, 2, WD[2]); R_(g, 8, 2, 2, 3, WD[2]); });
  ART.ballista = autoOutline(canv(16, 13, g => {
    R_(g, 1, 6, 12, 2, WD[1]); R_(g, 1, 6, 12, 1, WD[0]); R_(g, 8, 2, 2, 9, WD[2]); R_(g, 7, 1, 1, 2, WD[2]); R_(g, 7, 10, 1, 2, WD[2]);
    pxLine(g, 7, 1, 2, 6, '#f2d3ab'); pxLine(g, 2, 7, 7, 11, '#f2d3ab'); R_(g, 3, 6, 11, 1, '#c7cfdd'); R_(g, 14, 6, 1, 1, '#ffffff');
  }));
  ART.frostT = outlined(14, 27, g => {
    stoneBlock(g, 2, 21, 10, 5, FST); stoneBlock(g, 3, 10, 8, 12, FST);
    R_(g, 2, 8, 10, 3, FST[2]); R_(g, 2, 8, 10, 1, FST[0]); R_(g, 2, 5, 1, 3, FST[1]); R_(g, 11, 5, 1, 3, FST[1]);
    R_(g, 6, 13, 2, 4, '#29366f'); R_(g, 6, 13, 2, 1, '#73eff7');
  });
  ART.crystal = sprS(['..7..', '.77l.', 'l7llk', 'llllk', 'lllkk', '.lkk.', '..k..']);
  ART.cauldronT = outlined(18, 17, g => {
    stoneBlock(g, 3, 11, 12, 5, DST); R_(g, 7, 12, 4, 3, '#14101e');
    R_(g, 3, 5, 12, 6, '#3d4152'); R_(g, 4, 5, 1, 6, '#5a5f73'); R_(g, 13, 5, 1, 6, '#2b2236'); R_(g, 4, 10, 10, 1, '#2b2236');
    R_(g, 2, 3, 14, 2, '#5a5f73'); R_(g, 2, 3, 14, 1, '#8a8fa3'); R_(g, 3, 4, 12, 1, '#14101e');
  });
  ART.bannerT = outlined(14, 31, g => { stoneBlock(g, 3, 25, 8, 5, ST); R_(g, 6, 4, 2, 22, WD[2]); R_(g, 6, 4, 1, 22, WD[1]); R_(g, 5, 2, 4, 2, '#feae34'); R_(g, 6, 1, 2, 1, '#ffe478'); R_(g, 4, 4, 6, 1, '#feae34'); });
  ART.mineT = outlined(20, 18, g => {
    R_(g, 5, 5, 10, 11, '#14101e'); R_(g, 6, 6, 8, 4, '#2b2236');
    R_(g, 3, 4, 2, 12, WD[1]); R_(g, 3, 4, 1, 12, WD[0]); R_(g, 15, 4, 2, 12, WD[1]); R_(g, 16, 4, 1, 12, WD[2]);
    R_(g, 2, 2, 16, 2, WD[1]); R_(g, 2, 2, 16, 1, WD[0]); R_(g, 1, 3, 1, 1, WD[2]); R_(g, 18, 3, 1, 1, WD[2]);
    stoneBlock(g, 1, 13, 3, 4, ST); stoneBlock(g, 16, 13, 3, 4, ST);
    R_(g, 6, 15, 8, 1, '#5a5f73'); R_(g, 7, 11, 6, 4, '#5e3a26'); R_(g, 7, 11, 6, 1, '#8f5a36'); R_(g, 8, 10, 4, 1, '#feae34'); R_(g, 9, 9, 2, 1, '#ffe478');
    R_(g, 7, 15, 1, 1, '#2b2236'); R_(g, 12, 15, 1, 1, '#2b2236');
  });

  /* ---------- Relicario (máquina gacha) ---------- */
  ART.gacha = outlined(24, 32, g => {
    R_(g, 4, 16, 16, 13, '#6e2234'); R_(g, 4, 16, 1, 13, '#b13e53'); R_(g, 19, 16, 1, 13, '#3a1020');
    R_(g, 3, 15, 18, 2, '#feae34'); R_(g, 3, 15, 18, 1, '#ffe478'); R_(g, 3, 28, 18, 3, '#9c6a20'); R_(g, 3, 28, 18, 1, '#feae34');
    R_(g, 6, 18, 5, 3, '#feae34'); R_(g, 7, 19, 3, 1, '#9c6a20');
    R_(g, 14, 18, 3, 1, '#14101e'); R_(g, 13, 17, 5, 1, '#9c6a20');
    R_(g, 8, 22, 8, 5, '#14101e'); R_(g, 7, 21, 10, 1, '#feae34'); R_(g, 7, 22, 1, 5, '#feae34'); R_(g, 16, 22, 1, 5, '#feae34');
    disc(g, 12, 8, 7, '#feae34', 'fill'); disc(g, 12, 8, 6, '#1f2a44', 'fill');
    R_(g, 9, 4, 2, 1, '#c7cfdd'); R_(g, 8, 5, 1, 2, '#c7cfdd'); R_(g, 7, 7, 1, 1, '#8b9bb4');
    R_(g, 8, 14, 8, 2, '#9c6a20'); R_(g, 10, 0, 4, 2, '#feae34'); R_(g, 11, -1, 2, 2, '#ffe478'); R_(g, 11, 0, 2, 1, '#e43b44');
  });

  /* ---------- Castillo ---------- */
  ART.castle = outlined(40, 44, g => {
    // torreón central
    stoneBlock(g, 14, 8, 12, 14, DST); for (let x = 14; x < 26; x += 3) R_(g, x, 6, 2, 2, DST[1]);
    R_(g, 19, 0, 1, 8, '#3e2a1f'); R_(g, 20, 1, 5, 3, '#e43b44'); R_(g, 20, 1, 5, 1, '#ff6b6b'); R_(g, 21, 2, 2, 1, '#feae34');
    R_(g, 19, 12, 2, 3, '#ffcd75');
    // muralla
    stoneBlock(g, 8, 20, 24, 22, ST); for (let x = 8; x < 32; x += 3) { R_(g, x, 17, 2, 3, ST[1]); R_(g, x, 17, 1, 3, ST[0]); }
    // torres laterales
    for (const tx of [2, 29]) {
      stoneBlock(g, tx, 14, 9, 28, ST);
      for (let i = 0; i < 9; i++) { const w = Math.round(1 + i * 1.25); R_(g, tx + 4 - Math.floor(w / 2) + 0, 4 + i, w, 1, '#3b5dc9'); R_(g, tx + 4, 4 + i, Math.ceil(w / 2), 1, '#29366f'); }
      R_(g, tx - 1, 13, 11, 2, '#29366f'); R_(g, tx - 1, 13, 11, 1, '#3b5dc9');
      R_(g, tx + 4, 1, 1, 3, '#3e2a1f'); R_(g, tx + 5, 1, 3, 2, '#feae34');
      R_(g, tx + 3, 20, 3, 4, '#14101e'); R_(g, tx + 4, 21, 1, 2, '#ffcd75'); R_(g, tx + 3, 31, 3, 3, '#14101e');
    }
    // puerta
    R_(g, 15, 29, 10, 13, '#14101e'); R_(g, 16, 28, 8, 1, '#14101e'); R_(g, 17, 27, 6, 1, '#14101e');
    for (let x = 16; x < 25; x += 2) R_(g, x, 30, 1, 12, '#5a5f73'); R_(g, 15, 33, 10, 1, '#5a5f73'); R_(g, 15, 37, 10, 1, '#5a5f73');
    R_(g, 14, 27, 1, 15, ST[0]); R_(g, 25, 27, 1, 15, ST[2]);
    // estandartes
    for (const bx of [10, 27]) { R_(g, bx, 22, 3, 7, '#b13e53'); R_(g, bx, 22, 3, 1, '#e43b44'); R_(g, bx + 1, 24, 1, 2, '#feae34'); g.clearRect(bx + 1, 28, 1, 1); }
  });

  /* ---------- Portal enemigo ---------- */
  ART.portal = outlined(20, 18, g => {
    stoneBlock(g, 1, 4, 4, 13, DST); stoneBlock(g, 15, 4, 4, 13, DST); R_(g, 3, 1, 14, 4, DST[1]); R_(g, 3, 1, 14, 1, DST[0]); R_(g, 5, 4, 10, 1, DST[2]);
    R_(g, 9, 0, 2, 2, '#b13e53'); R_(g, 5, 5, 10, 12, '#1a0f24');
  });

  /* ---------- Veta de oro, cofre ---------- */
  ART.vein = outlined(14, 11, g => {
    R_(g, 2, 3, 10, 7, '#5a5f73'); R_(g, 3, 2, 7, 1, '#8a8fa3'); R_(g, 2, 3, 6, 2, '#8a8fa3'); R_(g, 3, 3, 3, 1, '#b8bccb'); R_(g, 1, 6, 1, 3, '#5a5f73'); R_(g, 12, 5, 1, 4, '#3d4152'); R_(g, 9, 7, 3, 2, '#3d4152');
    for (const [x, y, c] of [[4, 5, '#feae34'], [5, 5, '#ffe478'], [8, 4, '#feae34'], [7, 7, '#feae34'], [10, 5, '#ffe478'], [3, 8, '#feae34']]) R_(g, x, y, 1, 1, c);
  });
  ART.chest = outlined(13, 11, g => {
    R_(g, 1, 4, 11, 6, WD[1]); R_(g, 1, 4, 11, 1, WD[0]); R_(g, 1, 7, 11, 1, WD[2]); R_(g, 2, 2, 9, 2, WD[1]); R_(g, 3, 1, 7, 1, WD[0]);
    R_(g, 3, 1, 1, 9, '#feae34'); R_(g, 9, 1, 1, 9, '#feae34'); R_(g, 5, 5, 3, 3, '#feae34'); R_(g, 6, 6, 1, 1, '#14101e');
  });
}

/* ---------- Árboles y rocas según el reino ---------- */
function buildThemeArt(th) {
  const A = {};
  const L = th.tree; // [dark, mid, light, highlight]
  A.tree = outlined(18, 24, g => {
    R_(g, 8, 15, 3, 7, th.trunk); R_(g, 8, 15, 1, 7, '#8f5a36'); R_(g, 7, 21, 5, 1, th.trunk);
    disc(g, 9, 10, 7, L[0]); disc(g, 8, 9, 6, L[1]); disc(g, 7, 7, 4, L[2]); disc(g, 6, 6, 1, L[3]);
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 5; R_(g, Math.round(9 + Math.cos(a) * r), Math.round(10 + Math.sin(a) * r), 1, 1, L[(i % 2) ? 0 : 2]); }
    R_(g, 4, 14, 3, 1, L[0]); R_(g, 11, 15, 3, 1, L[0]);
  });
  A.pine = outlined(16, 25, g => {
    R_(g, 7, 19, 2, 5, th.trunk);
    const tri = (top, h, hw) => { for (let i = 0; i < h; i++) { const w = Math.round((i + 1) / h * hw); R_(g, 8 - w, top + i, w, 1, L[1]); R_(g, 8, top + i, w, 1, L[0]); R_(g, 8 - w, top + i, 1, 1, L[2]); if (th.snow && i < 2) R_(g, 8 - w, top + i, w * 2, 1, '#e8f4ff'); } };
    tri(1, 7, 4); tri(6, 7, 6); tri(11, 8, 7);
  });
  A.rock = outlined(13, 9, g => { R_(g, 2, 2, 9, 6, '#5a5f73'); R_(g, 3, 1, 6, 2, '#8a8fa3'); R_(g, 2, 2, 4, 3, '#8a8fa3'); R_(g, 3, 2, 2, 1, '#c9ccd8'); R_(g, 8, 5, 3, 3, '#3d4152'); if (th.snow) R_(g, 3, 1, 6, 1, '#e8f4ff'); });
  A.bush = outlined(11, 8, g => { disc(g, 5, 4, 3, L[0]); disc(g, 4, 3, 2, L[1]); R_(g, 3, 2, 1, 1, L[2]); R_(g, 7, 3, 1, 1, th.flower[0]); });
  return A;
}
