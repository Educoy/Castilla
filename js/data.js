'use strict';
/* =========================================================
   ALMENA — datos de diseño
   ========================================================= */
const THEMES = [
  { name: 'VALLE DE BREZO', g: ['#2c6136', '#3a7d41', '#4f9a4a', '#73b85a'], p: ['#6e4f35', '#8f6a46', '#b08658', '#cfa877'], tree: ['#1c4a2a', '#2c7036', '#4c9a44', '#86c766'], trunk: '#5e3a26',
    flower: ['#ffcd75', '#f2f2f2', '#e86a92'], dark: 0, darkCol: '#000000', amb: 'pollen', edge: '#24502d' },
  { name: 'BOSQUE ÁMBAR', g: ['#4f5226', '#6a6a2e', '#87803a', '#ab9a4c'], p: ['#5c3f2c', '#7b583c', '#9a7350', '#b99166'], tree: ['#5e1f1a', '#a63d1e', '#dc6f28', '#f6b24c'], trunk: '#3e2a1f',
    flower: ['#e43b44', '#feae34', '#f2d3ab'], dark: 0.2, darkCol: '#3a1020', amb: 'leaves', edge: '#3f4220' },
  { name: 'PASO DE CENIZA', g: ['#34404f', '#435366', '#5a6d82', '#7f95aa'], p: ['#3e3746', '#564c5e', '#6e6377', '#8d8296'], tree: ['#16222f', '#223548', '#34506b', '#5f86a6'], trunk: '#2b2236',
    flower: ['#73eff7', '#c7cfdd'], dark: 0.46, darkCol: '#05061a', amb: 'snow', edge: '#2a3340', snow: true }
];

// Enemigos — hp, vel (px/s), armadura, oro, xp, daño al héroe, radio, coste presupuesto, desde oleada
const ENEMIES = {
  goblin: { name: 'Trasgo', spr: 'goblin', hp: 22, spd: 24, arm: 0, gold: 2, xp: 2, dmg: 5, r: 5, cost: 1, from: 1, w: 10, col: ['#38b764', '#4a3241', '#7a4c3d'] },
  wolf: { name: 'Huargo', spr: 'wolf', hp: 18, spd: 44, arm: 0, gold: 2, xp: 2, dmg: 4, r: 5, cost: 1.2, from: 3, w: 7, col: ['#94a1b8', '#5d6a86'] },
  skeleton: { name: 'Esqueleto', spr: 'skeleton', hp: 38, spd: 19, arm: 1, gold: 3, xp: 3, dmg: 6, r: 5, cost: 1.7, from: 4, w: 8, col: ['#ffffff', '#c7cfdd'] },
  bat: { name: 'Murciélago', spr: 'bat', hp: 15, spd: 36, arm: 0, gold: 2, xp: 2, dmg: 3, r: 5, cost: 1.3, from: 6, w: 6, fly: true, col: ['#8e478c', '#5d275d'] },
  orc: { name: 'Orco', spr: 'orc', hp: 100, spd: 15, arm: 3, gold: 6, xp: 6, dmg: 12, r: 6, cost: 4, from: 8, w: 5, col: ['#4b692f', '#7a4c3d', '#a8704e'] },
  shaman: { name: 'Chamán', spr: 'shaman', hp: 50, spd: 18, arm: 0, gold: 5, xp: 5, dmg: 5, r: 5, cost: 3.5, from: 10, w: 3, heal: true, col: ['#8e478c', '#38b764'] },
  knight: { name: 'Caballero Negro', spr: 'knight', hp: 170, spd: 13, arm: 8, gold: 9, xp: 9, dmg: 15, r: 6, cost: 6.5, from: 13, w: 4, col: ['#2b2236', '#b13e53', '#5d6a86'] },
  ogre: { name: 'OGRO DEL PANTANO', spr: 'ogre', hp: 1100, spd: 9, arm: 4, gold: 70, xp: 80, dmg: 25, r: 10, boss: true, col: ['#4b692f', '#7a4c3d'] },
  lich: { name: 'REY LICH', spr: 'lich', hp: 1500, spd: 10, arm: 3, gold: 100, xp: 110, dmg: 20, r: 8, boss: true, summon: 'skeleton', col: ['#8e478c', '#ffffff'] },
  dragon: { name: 'DRAGÓN CARMESÍ', spr: 'dragon', hp: 3200, spd: 11, arm: 6, gold: 200, xp: 200, dmg: 30, r: 11, boss: true, fly: true, summon: 'bat', col: ['#e43b44', '#feae34', '#6e2234'] },
};
const BOSS_AT = { 5: 'ogre', 10: 'lich', 15: 'ogre', 20: 'lich', 25: 'ogre', 30: 'dragon' };

// Estructuras
const TOWERS = {
  archer: { name: 'Torre de Arqueras', short: 'ARQUERAS', desc: 'Flechas rápidas a un objetivo. Alcanza voladores.', spr: 'archerT', air: true, dmg: 7, range: 58, rate: 0.75, up: 30, mode: 'first' },
  cannon: { name: 'Cañón', short: 'CAÑÓN', desc: 'Bala explosiva en área. No alcanza voladores.', spr: 'cannonT', air: false, dmg: 20, range: 46, rate: 1.5, splash: 15, up: 40, mode: 'first' },
  mortar: { name: 'Mortero', short: 'MORTERO', desc: 'Alcance enorme y gran explosión. Lento y ciego de cerca.', spr: 'mortarT', air: false, dmg: 36, range: 104, min: 28, rate: 3.2, splash: 24, up: 50, mode: 'first' },
  ballista: { name: 'Ballesta', short: 'BALLESTA', desc: 'Virote que atraviesa filas e ignora armadura.', spr: 'ballistaT', air: true, dmg: 42, range: 86, rate: 2.3, up: 45, mode: 'strong' },
  frost: { name: 'Torre de Escarcha', short: 'ESCARCHA', desc: 'Pulso helado: ralentiza a todos los cercanos.', spr: 'frostT', air: true, dmg: 5, range: 42, rate: 1.3, slow: 0.45, up: 35, mode: 'first' },
  cauldron: { name: 'Caldero de Brea', short: 'CALDERO', desc: 'Lanza brea ardiente que quema el camino.', spr: 'cauldronT', air: false, dmg: 14, range: 42, rate: 2.6, up: 40, mode: 'first' },
  banner: { name: 'Estandarte Real', short: 'ESTANDARTE', desc: '+25% daño a estructuras cercanas. Te cura si estás cerca.', spr: 'bannerT', range: 44, up: 50, support: true },
  mine: { name: 'Mina de Oro', short: 'MINA', desc: 'Produce oro cada pocos segundos.', spr: 'mineT', up: 55, gold: 7, rate: 9, support: true },
};
const TOWER_ORDER = ['archer', 'cannon', 'frost', 'ballista', 'mortar', 'cauldron', 'banner', 'mine'];
const LV_DMG = [1, 1.7, 2.6];
const LV_COST = [1, 2.4];
const BR_COST = 6; // especialización = 6x el coste base

// Mejoras del héroe
const UPGRADES = [
  { id: 'dmg', name: 'Filo Templado', desc: '+25% daño de tu espada.', icon: 'sword', rar: 0, max: 10 },
  { id: 'spd', name: 'Brazo Veloz', desc: '+15% velocidad de ataque.', icon: 'swords', rar: 0, max: 8 },
  { id: 'reach', name: 'Hoja Larga', desc: '+20% alcance de la espada.', icon: 'reach', rar: 0, max: 5 },
  { id: 'move', name: 'Botas de Viajero', desc: '+12% velocidad de movimiento.', icon: 'boot', rar: 0, max: 5 },
  { id: 'hp', name: 'Corazón de Roble', desc: '+30 vida máxima y te cura por completo.', icon: 'heart', rar: 0, max: 8 },
  { id: 'regen', name: 'Pócima Eterna', desc: '+1 vida por segundo.', icon: 'potion', rar: 0, max: 6 },
  { id: 'magnet', name: 'Imán Avaro', desc: 'Atraes el oro desde mucho más lejos.', icon: 'magnet', rar: 0, max: 4 },
  { id: 'crit', name: 'Golpe Certero', desc: '+12% prob. de crítico (daño x2).', icon: 'star', rar: 1, max: 5 },
  { id: 'whirl', name: 'Torbellino', desc: 'Cada pocos tajos giras 360° y golpeas a todos.', icon: 'whirl', rar: 2, max: 3 },
  { id: 'wave', name: 'Onda de Acero', desc: 'Tus tajos lanzan una onda cortante que atraviesa.', icon: 'wave', rar: 2, max: 4 },
  { id: 'leech', name: 'Sed de Sangre', desc: 'Recuperas el 4% del daño que causas.', icon: 'drop', rar: 1, max: 4 },
  { id: 'greed', name: 'Codicia', desc: '+25% oro de los enemigos.', icon: 'bag', rar: 1, max: 4 },
  { id: 'wis', name: 'Sabiduría', desc: '+20% experiencia ganada.', icon: 'book', rar: 0, max: 4 },
  { id: 'wall', name: 'Muralla Real', desc: '+5 vida máx. del castillo y lo repara 8.', icon: 'wall', rar: 0, max: 6 },
  { id: 'mason', name: 'Maestro Cantero', desc: 'Mejorar estructuras cuesta 15% menos.', icon: 'hammer', rar: 1, max: 3 },
];
const RARITY = [
  { name: 'COMÚN', col: '#c7cfdd', dark: '#5d6a86', glow: '#ffffff' },
  { name: 'RARO', col: '#41a6f6', dark: '#29366f', glow: '#73eff7' },
  { name: 'ÉPICO', col: '#cd6093', dark: '#5d275d', glow: '#ff9ad5' },
  { name: 'LEGENDARIO', col: '#feae34', dark: '#9c4a10', glow: '#fff3b0' },
];

// Compañeros del Relicario
const COMPANIONS = {
  squire: { name: 'Escudero', rar: 0, kind: 'melee', dmg: 9, rate: 0.8, spd: 62, leash: 44, desc: 'Leal y robusto. Golpea cuerpo a cuerpo.' },
  hound: { name: 'Lebrel', rar: 0, kind: 'melee', dmg: 6, rate: 0.45, spd: 90, leash: 60, desc: 'Veloz. Persigue a los rezagados.' },
  slinger: { name: 'Hondero', rar: 0, kind: 'ranged', proj: 'stone', dmg: 7, rate: 0.9, range: 54, spd: 55, desc: 'Lanza piedras a distancia.' },
  archer: { name: 'Arquera Elfa', rar: 1, kind: 'ranged', proj: 'arrow', dmg: 11, rate: 0.6, range: 68, spd: 58, desc: 'Flechas precisas de largo alcance.' },
  monk: { name: 'Monje Sanador', rar: 1, kind: 'melee', dmg: 6, rate: 0.7, spd: 58, leash: 30, heal: 2.5, desc: 'Te cura sin cesar y lucha con el bastón.' },
  dwarf: { name: 'Enano Ballestero', rar: 1, kind: 'ranged', proj: 'bolt', dmg: 24, rate: 1.5, range: 64, spd: 50, desc: 'Virotes que perforan armadura.' },
  mage: { name: 'Maga de Batalla', rar: 2, kind: 'ranged', proj: 'fireball', dmg: 22, rate: 1.3, range: 64, spd: 56, splash: 15, desc: 'Bolas de fuego que estallan en área.' },
  paladin: { name: 'Paladín', rar: 2, kind: 'melee', dmg: 18, rate: 0.85, spd: 60, leash: 44, splash: 12, guard: 0.25, desc: 'Golpe sagrado en área. Reduce tu daño recibido 25%.' },
  dragonling: { name: 'Dragoncito', rar: 3, kind: 'breath', dmg: 7, rate: 0.12, range: 38, spd: 75, fly: true, desc: 'Aliento de fuego que derrite hordas.' },
  griffin: { name: 'Grifo Real', rar: 3, kind: 'melee', dmg: 40, rate: 0.9, spd: 120, leash: 90, fly: true, splash: 14, desc: 'Se abalanza desde el cielo con furia.' },
};

// Especializaciones (nivel 3 → rama A o B)
TOWERS.archer.br = [
  { name: 'TIRADORAS ÉLITE', desc: 'Un tiro letal con críticos. Apuntan al más fuerte.', m: { dmg: 3, range: 1.25 }, multi: 1, mode: 'strong', crit: 0.25 },
  { name: 'LLUVIA DE FLECHAS', desc: 'Dispara 5 flechas a la vez.', m: { dmg: 0.85 }, multi: 5 }];
TOWERS.cannon.br = [
  { name: 'BOMBARDA', desc: 'Bala enorme con explosión doble.', m: { dmg: 2, splash: 1.6, rate: 1.25 }, big: true },
  { name: 'METRALLA', desc: 'Dispara 3 balas a la vez.', m: { dmg: 0.8, splash: 0.8 }, multi: 3 }];
TOWERS.mortar.br = [
  { name: 'GRAN MORTERO', desc: 'Explosión gigante que aturde.', m: { dmg: 1.8, splash: 1.4 }, stun: 0.8 },
  { name: 'RACIMO', desc: 'El obús estalla en 4 bombas.', m: { dmg: 1.1 }, cluster: 4 }];
TOWERS.ballista.br = [
  { name: 'ESCORPIÓN', desc: 'Virotes pesados que aturden.', m: { dmg: 2 }, stun: 0.7 },
  { name: 'REPETIDORA', desc: 'Dispara casi 3 veces más rápido.', m: { rate: 0.35, dmg: 0.7 } }];
TOWERS.frost.br = [
  { name: 'GLACIAR', desc: 'Frena más y a veces congela.', m: { slow: 0.15 }, freeze: 0.25 },
  { name: 'VENTISCA', desc: 'Más alcance y carámbanos dañinos.', m: { range: 1.4, dmg: 5 } }];
TOWERS.cauldron.br = [
  { name: 'FUEGO GRIEGO', desc: 'Llamas el doble de fuertes y más grandes.', m: { dmg: 2 }, zoneDur: 1.6, zoneR: 1.3 },
  { name: 'BREA PEGAJOSA', desc: 'El fuego también frena enemigos.', m: { dmg: 1.3 }, zoneSlow: 0.5 }];
TOWERS.banner.br = [
  { name: 'BANDERA DE GUERRA', desc: 'Más daño y cadencia a las torres.', m: { buff: 0.25 }, rateBuff: 0.85 },
  { name: 'BANDERA SAGRADA', desc: 'Te cura mucho y repara el castillo.', heal: 3, repair: true }];
TOWERS.mine.br = [
  { name: 'VETA PROFUNDA', desc: 'Produce el doble de oro.', m: { gold: 2 } },
  { name: 'BANCO REAL', desc: 'Da interés: 3% de tu oro.', interest: 0.03 }];

// Sinergias: estructuras pegadas (también en diagonal)
const SYNERGIES = [
  { id: 'quiebre', name: 'QUIEBRE', a: 'frost', b: ['cannon', 'mortar'], to: ['cannon', 'mortar'], fx: '+50% DAÑO A HELADOS', desc: 'Escarcha junto a Cañón o Mortero: sus explosiones hacen +50% a enemigos helados.' },
  { id: 'brea', name: 'BREA EXPLOSIVA', a: 'cauldron', b: ['mortar'], to: ['mortar'], fx: 'OBUSES DEJAN FUEGO', desc: 'Caldero junto a Mortero: los obuses dejan fuego en el suelo.' },
  { id: 'perfora', name: 'HIELO PERFORANTE', a: 'frost', b: ['ballista'], to: ['ballista'], fx: 'VIROTES RALENTIZAN', desc: 'Escarcha junto a Ballesta: sus virotes ralentizan.' },
  { id: 'compania', name: 'COMPAÑÍA', a: 'archer', b: ['archer'], to: ['archer'], fx: '+25% CADENCIA', desc: 'Dos Torres de Arqueras juntas disparan 25% más rápido.' },
  { id: 'filon', name: 'FILÓN', a: 'mine', b: ['mine'], to: ['mine'], fx: '+50% ORO', desc: 'Dos Minas juntas producen 50% más oro.' },
];
UPGRADES.push({ id: 'charge', name: 'Carga Templada', desc: 'Tu Carga recarga 20% antes y golpea más fuerte.', icon: 'charge', rar: 1, max: 3 });

// Evoluciones de la espada: mejora al máximo + estructura construida
const EVOLUTIONS = [
  { id: 'storm', name: 'Tormenta Real', up: 'whirl', tower: 'banner', icon: 'whirl', col: '#feae34', desc: 'Giras cada 2 tajos con mucho más alcance y fuerza.' },
  { id: 'glacial', name: 'Hoja Glacial', up: 'wave', tower: 'frost', icon: 'wave', col: '#73eff7', desc: 'Lanzas 3 ondas heladas que ralentizan y a veces congelan.' },
  { id: 'crimson', name: 'Colmillo Carmesí', up: 'leech', tower: 'cauldron', icon: 'drop', col: '#e43b44', desc: 'Lo que matas estalla en sangre: daña a los cercanos y te cura.' },
  { id: 'midas', name: 'Filo de Midas', up: 'greed', tower: 'mine', icon: 'bag', col: '#ffe478', desc: '+10% de daño por cada 100 de oro que guardes (máx. +150%).' },
  { id: 'thunder', name: 'Mandoble del Trueno', up: 'crit', tower: 'ballista', icon: 'star', col: '#41a6f6', desc: 'Tus críticos lanzan un rayo que salta a 3 enemigos.' },
];

// Clases del héroe
const CLASSES = {
  melee: { name: 'CABALLERO', tag: 'CUERPO A CUERPO', col: '#73eff7', dark: '#29366f', desc: 'Espada en arco que golpea a varios. Mucha vida.', ab: 'CARGA', abDesc: 'embiste y aturde', hp: 60, spd: 54, base: 12, rate: 0.5, reach: 19, abMax: 12 },
  ranged: { name: 'ARQUERA', tag: 'A DISTANCIA', col: '#a7f070', dark: '#1e5c3a', desc: 'Flechas rápidas desde lejos. Poca vida: no te acerques.', ab: 'SALVA', abDesc: 'flechas en todas direcciones', hp: 45, spd: 58, base: 8.5, rate: 0.42, reach: 62, abMax: 10 },
  magic: { name: 'MAGO', tag: 'MAGIA', col: '#ff9ad5', dark: '#5d275d', desc: 'Orbes lentos que estallan en área. Arrasa grupos.', ab: 'NOVA', abDesc: 'congela a los cercanos', hp: 48, spd: 52, base: 14, rate: 0.8, reach: 56, abMax: 12 },
};
const CLASS_ORDER = ['melee', 'ranged', 'magic'];
const CLASS_UP = {
  ranged: {
    dmg: { name: 'Puntas de Acero', desc: '+25% daño de tus flechas.', icon: 'arrow' },
    spd: { name: 'Pulso Firme', desc: '+15% velocidad de disparo.' },
    reach: { name: 'Ojo de Halcón', desc: '+10% alcance de tu arco.', icon: 'eye' },
    whirl: { name: 'Abanico', desc: 'Cada 4 disparos lanzas 5 flechas en abanico.', icon: 'volley', lvDesc: n => 'El abanico llega cada ' + n + ' disparos.' },
    wave: { name: 'Flecha Perforante', desc: 'Tus flechas atraviesan a un enemigo más.', icon: 'arrow', desc2: 'Tus flechas atraviesan a otro enemigo más.' },
    charge: { name: 'Salva Templada', desc: 'Tu Salva recarga 20% antes y pega más fuerte.', icon: 'volley' },
  },
  magic: {
    dmg: { name: 'Runa de Poder', desc: '+25% daño de tus hechizos.', icon: 'orb' },
    spd: { name: 'Mente Ágil', desc: '+15% velocidad de lanzamiento.' },
    reach: { name: 'Báculo Largo', desc: '+10% alcance de tus hechizos.', icon: 'eye' },
    whirl: { name: 'Cadena Arcana', desc: 'Cada 4 hechizos, un rayo salta entre 4 enemigos.', icon: 'bolt', lvDesc: n => 'La cadena llega cada ' + n + ' hechizos.' },
    wave: { name: 'Orbe Mayor', desc: 'Tus orbes estallan en un área mayor.', icon: 'orb', desc2: 'El área de tus orbes crece aún más.' },
    charge: { name: 'Nova Templada', desc: 'Tu Nova recarga 20% antes y pega más fuerte.', icon: 'nova' },
  },
};
const CLASS_EVO = {
  ranged: { storm: { name: 'Arco Tormenta', desc: 'El abanico sale cada 2 disparos, con 7 flechas.' }, glacial: { name: 'Arco Glacial', desc: 'Tus flechas ralentizan y a veces congelan.' },
    crimson: { name: 'Arco Carmesí' }, midas: { name: 'Arco de Midas' }, thunder: { name: 'Arco del Trueno' } },
  magic: { storm: { name: 'Báculo Tormenta', desc: 'La cadena sale cada 2 hechizos y salta entre 6.' }, glacial: { name: 'Báculo Glacial', desc: 'Tus orbes ralentizan y a veces congelan.' },
    crimson: { name: 'Báculo Carmesí' }, midas: { name: 'Báculo de Midas' }, thunder: { name: 'Báculo del Trueno' } },
};
function upOf(u) { const o = hero && CLASS_UP[hero.cls] && CLASS_UP[hero.cls][u.id]; return o ? Object.assign({}, u, o) : u; }
function evoOf(v) { const o = hero && CLASS_EVO[hero.cls] && CLASS_EVO[hero.cls][v.id]; return o ? Object.assign({}, v, o) : v; }
