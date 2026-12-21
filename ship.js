/* Our Turn AI: the ship.
   Every shape, light and texture in here is drawn in code. No images, no generated art.
   Three.js is only fetched when somebody actually boards, so the simple view stays light.

   AMARI'S VOICE: when Jon's recordings are ready, drop them in /voice as
   amari-<line id>.mp3 (ids are the keys of LINES below) and add the id to VOICE.lines.
   Text keeps showing either way, and the mouth follows the audio when it plays. */

// lines: the ids that have a recording. Lines without one keep the alien babble.
const VOICE = { on: true, girl: true, girlSkip: [], dir: 'voice/', ext: '.mp3', lines: ['back', 'chat-hello', 'chat-limit', 'chat-resting', 'chat-warming', 'crew', 'critter', 'full', 'g-chef', 'g-fake', 'g-hunt', 'g-robot', 'game-mid', 'game-win', 'holo', 'intro-1', 'intro-2', 'intro-3', 'join', 'lesson-1', 'lesson-2', 'lesson-3', 'lesson-4', 'lesson-5', 'lesson-6', 'lessons', 'manifesto', 'pet', 'room-arcade', 'room-bridge', 'room-crew', 'room-crib', 'safety'] };
VOICE.has = id => !!(VOICE.on && id && VOICE.lines.indexOf(id) >= 0);
window.OTAI_VOICE = VOICE;
// The chat's lines (chat-hello, lesson-1 ... lesson-6 and the rest) live in amari-chat.js and use the same voice files.

const LINES = {
  'intro-1': "Yo, you made it! I'm Amari. Welcome to the ship.",
  'intro-2': "Real talk, the ship got rocked on the way here. Six systems are down, and we fix them by figuring out AI together.",
  'intro-3': "Tap anything that glows, or just tap me and start talking. It's free to try.",
  'lessons': "Six missions, six busted systems. Every mission you finish brings one back online.",
  'holo': "Play deck! Four games that show you how AI really works. Every win levels you up.",
  'safety': "These rules don't bend. AI can sound sure and still be wrong, so we check everything.",
  'manifesto': "This is why we built the ship. Read it out loud.",
  'join': "Want to hear what's next? Put your name down here.",
  'full': "The full ship is still being built. If you want to back it, this is the spot.",
  'back': "Where to next?",
  'room-bridge': "The bridge. Check the ship status, then pick a mission.",
  'room-crib': "My crib! Sit on the couch and we can talk about anything.",
  'room-arcade': "The arcade. Four games, and every win levels you up.",
  'room-crew': "Crew deck. Bring your real-life friends up here.",
  'g-fake': "Real or Fake. Catch the scam before it catches you.",
  'g-chef': "Prompt Chef. Better ingredients, better answer.",
  'g-robot': "Train the Robot. Teach it right and watch it learn.",
  'g-hunt': "Hallucination Hunt. One of my facts is a lie. Find it.",
  'critter': "Something's been sneaking around my crib. Let's see.",
  'pet': "My crib, my stuff. The more you learn, the more I level up.",
  'crew': "Start a crew, or type in your friend's code.",
  'game-win': "Look at you! You already ask better than most people.",
  'game-mid': "Not bad. Run it back and you'll get them all."
};

const THREE_URL = new URL('vendor/three.module.min.js', import.meta.url).href; // three.js 0.170, hosted here (MIT)

const D = document, H = D.documentElement, W = window;
const $ = s => D.querySelector(s);
const ui = {
  root: $('#ship'), canvas: $('#ship-gl'), load: $('#ship-load'), flash: $('#ship-flash'),
  skip: $('#ship-skip'), say: $('#amari-say'), sayText: $('#amari-text'), sayNext: $('#amari-next'),
  dock: $('#ship-dock'), chat: $('#ship-chat'), chatSlot: $('#ship-chat-slot'), chatClose: $('#ship-chat-close'), panel: $('#ship-panel'), pBody: $('#ship-panel-body'), pTitle: $('#ship-panel-title'),
  pClose: $('#ship-panel-close'), simple: $('#ship-simple'), hint: $('#ship-hint'), nw: $('#ship-new')
};
const reduced = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
const phone = (W.matchMedia && W.matchMedia('(pointer:coarse)').matches) || Math.min(innerWidth, innerHeight) < 700;

let THREE = null, built = false, running = false, active = false;
let renderer, scene, camera, clock, env;
const G = {}; // scene groups and parts

/* ------------------------------------------------------------ stations */
const STATIONS = [
  { key: 'tutor', a: 0, label: 'TALK TO AMARI', sub: 'FREE · 15 ANSWERS A DAY', color: '#e8b33a', icon: 'chat', title: 'Talk to Amari', el: '#amari-talk' },
  { key: 'lessons', a: 60, label: 'MISSIONS', sub: 'FIX THE SHIP', color: '#5eead4', icon: 'book', title: 'Fix the ship', el: '#lessons' },
  { key: 'safety', a: 120, label: 'SAFETY', sub: 'RULES THAT HOLD', color: '#e8b33a', icon: 'shield', title: 'Rules that don’t bend', el: '#safety' },
  { key: 'join', a: 180, label: 'JOIN THE CREW', sub: 'WHAT’S NEXT', color: '#e8b33a', icon: 'plus', title: 'Put your name down', el: '#join' },
  { key: 'manifesto', a: 240, label: 'WHY WE BUILT IT', sub: 'READ IT OUT LOUD', color: '#e8b33a', icon: 'fist', title: 'Why we built this', el: '#manifesto' },
  { key: 'full', a: 300, label: 'FULL SHIP', sub: 'BACK THE BUILD', color: '#e8b33a', icon: 'lock', title: 'The full ship', el: '#full' }
];
const ST = {}; STATIONS.forEach(s => ST[s.key] = s);
STATIONS.forEach(s => s.room = 'bridge');
ST.holo = { key: 'holo', label: 'PLAY DECK', title: 'Play deck', el: '#play', center: true, room: 'arcade' };
ST.plan = { key: 'plan', title: 'Amari’s 3-question plan', el: '#teacher', panelOnly: true };
ST.builder = { key: 'builder', title: 'Builder missions', el: '#builder', panelOnly: true, room: 'bridge' };
[['g-fake', 'fake', 'Real or Fake?'], ['g-chef', 'chef', 'Prompt Chef'], ['g-robot', 'robot', 'Train the Robot'], ['g-hunt', 'hunt', 'Hallucination Hunt']].forEach(([key, game, title]) => ST[key] = { key, game, title, el: '#play', room: 'arcade' });
ST.pet = { key: 'pet', title: 'Your Amari', el: '#pd-pet', center: true, room: 'crib' };
ST.crew = { key: 'crew', title: 'Your crew', el: '#pd-crew', center: true, room: 'crew' };
ST.critter = { key: 'critter', title: 'Amari’s stowaway', el: '#pd-critter', room: 'crib' };
ST.couch = { key: 'couch', title: 'Talk to Amari', chat: true, room: 'crib' };
ST.shop = { key: 'shop', title: 'Amari’s shop', el: '#pd-shop', room: 'crib' };
// no walking around: every station opens straight up as a panel over Amari's crib
['tutor', 'lessons', 'safety', 'join', 'manifesto', 'full', 'pet', 'crew', 'critter', 'shop', 'holo', 'g-fake', 'g-chef', 'g-robot', 'g-hunt'].forEach(k => { if (ST[k] && k !== 'tutor') ST[k].panelOnly = true; });
/* three tabs at the bottom: Home (Amari's crib), Missions, Crew. Everything else lives under More. */
const TABS = [{ k: 'home', t: 'Home', i: '🏠' }, { k: 'galaxy', t: 'Galaxy', i: '🌌' }, { k: 'missions', t: 'Missions', i: '🎯' }, { k: 'crew', t: 'Crew', i: '👾' }];
let tab = 'home';
/* old room list, kept for the room code */
const ROOMS = [
  { k: 'bridge', t: 'Bridge', c: '#e8b33a', sub: ['tutor', 'lessons', 'builder', 'safety', 'manifesto', 'join', 'full'] },
  { k: 'crib', t: 'Amari’s crib', c: '#ffb36b', sub: ['pet', 'shop', 'couch', 'critter'] },
  { k: 'arcade', t: 'Arcade', c: '#5eead4', sub: ['g-fake', 'g-chef', 'g-robot', 'g-hunt', 'holo'] },
  { k: 'crew', t: 'Crew deck', c: '#e8b33a', sub: ['crew'] }
];
const SUBNAME = { tutor: 'Talk to Amari', lessons: 'Missions', safety: 'Safety', manifesto: 'Why we built it', join: 'Join the crew', full: 'Full ship', couch: 'Sit with Amari', shop: 'Shop', builder: 'Builder missions', 'g-fake': 'Real or Fake?', 'g-chef': 'Prompt Chef', 'g-robot': 'Train the Robot', 'g-hunt': 'Hallucination Hunt', holo: 'Scoreboard', pet: 'Hang with Amari', critter: 'The stowaway', crew: 'Your crew' };
let room = 'crib';
const HOME = { z: 5.0, amari: null }; // set once THREE loads
const HASH = { '#amari-talk': 'tutor', '#play': 'holo', '#teacher': 'plan', '#lessons': 'lessons', '#join': 'join', '#manifesto': 'manifesto', '#full': 'full', '#safety': 'safety', '#top': null };

/* ------------------------------------------------------------ helpers */
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function cnv(w, h) { const c = D.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, o = {}) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.rep[0], o.rep[1]); }
  return t;
}
function glowTex(inner = 'rgba(255,255,255,1)', mid = 'rgba(158,245,232,.45)') {
  const c = cnv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(.25, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c);
}
function std(o) { return new THREE.MeshStandardMaterial(o); }
function basic(o) { return new THREE.MeshBasicMaterial(o); }
function mesh(g, m, p, parent) { const o = new THREE.Mesh(g, m); if (p) o.position.set(p[0], p[1], p[2]); if (parent) parent.add(o); return o; }
function polar(a, r, y = 0) { const t = a * Math.PI / 180; return new THREE.Vector3(Math.sin(t) * r, y, -Math.cos(t) * r); }

/* simple value noise for the planet */
function makeNoise(seed) {
  const P = new Uint8Array(512); const p = []; for (let i = 0; i < 256; i++) p[i] = i;
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const V = new Float32Array(256); for (let i = 0; i < 256; i++) V[i] = rnd();
  const f = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = V[P[(xi & 255) + P[yi & 255]]], b = V[P[((xi + 1) & 255) + P[yi & 255]]];
    const c = V[P[(xi & 255) + P[(yi + 1) & 255]]], d = V[P[((xi + 1) & 255) + P[(yi + 1) & 255]]];
    const u = f(xf), v = f(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/* ------------------------------------------------------------ textures */
function skyTexture() {
  const w = phone ? 1024 : 2048, h = w / 2, c = cnv(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#020208'); g.addColorStop(.42, '#070a22'); g.addColorStop(.52, '#121236'); g.addColorStop(.6, '#0a0b20'); g.addColorStop(1, '#020208');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'lighter';
  const neb = [['rgba(110,50,170,', .18], ['rgba(20,140,150,', .14], ['rgba(190,60,120,', .1], ['rgba(232,179,58,', .06]];
  for (let i = 0; i < 46; i++) {
    const [col, al] = neb[i % 4]; const px = rand(0, w), py = h * .5 + Math.sin(px / w * Math.PI * 2) * h * .12 + rand(-h * .12, h * .12), r = rand(w * .02, w * .09);
    const rg = x.createRadialGradient(px, py, 0, px, py, r); rg.addColorStop(0, col + al + ')'); rg.addColorStop(1, col + '0)');
    x.fillStyle = rg; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // stars are drawn as real points elsewhere, so the sky stays smooth instead of smudgy
  x.globalCompositeOperation = 'source-over';
  return tex(c);
}
function hullTextures() {
  // u runs around the saucer, v runs from the top of the dome (0) down to the belly (1)
  const w = 1024, h = 512, c = cnv(w, h), x = c.getContext('2d'), gc = cnv(w, h), gx = gc.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#8d9cc8'); g.addColorStop(.42, '#5d6ea6'); g.addColorStop(.5, '#e8b33a'); g.addColorStop(.53, '#3c4a7c'); g.addColorStop(1, '#2a3560');
  x.fillStyle = g; x.fillRect(0, 0, w, h); gx.fillStyle = '#000'; gx.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(10,14,30,.45)'; x.lineWidth = 2;
  for (let i = 0; i < 48; i++) { x.beginPath(); x.moveTo(i * w / 48, h * .08); x.lineTo(i * w / 48, h * .47); x.stroke(); x.beginPath(); x.moveTo(i * w / 48 + 10, h * .56); x.lineTo(i * w / 48 + 10, h * .97); x.stroke(); }
  [.18, .3, .4, .62, .74, .86].forEach(v => { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); });
  // a ring of portholes
  for (let i = 0; i < 36; i++) { const px = (i + .5) * w / 36, py = h * .34; x.fillStyle = '#10142a'; x.beginPath(); x.ellipse(px, py, 9, 6, 0, 0, 7); x.fill(); gx.fillStyle = i % 5 === 0 ? '#5eead4' : '#ffd38a'; gx.beginPath(); gx.ellipse(px, py, 7, 4.5, 0, 0, 7); gx.fill(); }
  // belly light strips
  gx.fillStyle = '#5eead4'; gx.fillRect(0, h * .7, w, 4); gx.fillStyle = '#ff6b5e';
  for (let i = 0; i < 24; i++) gx.fillRect(i * w / 24 + 8, h * .8, 18, 5);
  gx.fillStyle = '#e8b33a'; gx.fillRect(0, h * .495, w, 6);
  return [tex(c), tex(gc)];
}
function windowTexture() {
  const c = cnv(256, 512), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 24; r++) for (let k = 0; k < 8; k++) {
    const p = Math.random(); if (p < .55) continue;
    x.fillStyle = p > .93 ? '#9fd7ff' : p > .75 ? '#ffcf7a' : '#c7873a';
    x.globalAlpha = rand(.45, 1); x.fillRect(8 + k * 31, 10 + r * 21, 18, 12);
  }
  x.globalAlpha = 1; return tex(c);
}
function floorTextures() {
  const s = phone ? 1024 : 2048, c = cnv(s, s), x = c.getContext('2d'), gc = cnv(s, s), gx = gc.getContext('2d');
  const R = s / 2, k = R / 9; // pixels per metre
  x.fillStyle = '#160a2a'; x.fillRect(0, 0, s, s); gx.fillStyle = '#000'; gx.fillRect(0, 0, s, s);
  // hex plating
  x.strokeStyle = 'rgba(232,179,58,.10)'; x.lineWidth = s / 1024;
  const hs = k * .55;
  for (let yy = -1; yy < s / (hs * 1.5) + 1; yy++) for (let xx = -1; xx < s / (hs * 1.732) + 1; xx++) {
    const cx = xx * hs * 1.732 + (yy % 2) * hs * .866, cy = yy * hs * 1.5;
    x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; x.lineTo(cx + Math.cos(a) * hs, cy + Math.sin(a) * hs); } x.closePath(); x.stroke();
  }
  // soft pools of light
  for (let i = 0; i < 18; i++) { const px = rand(0, s), py = rand(0, s), r = rand(k, k * 4); const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(160,90,220,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  const ring = (r, col, wdt, glowA) => {
    x.strokeStyle = col; x.lineWidth = wdt; x.beginPath(); x.arc(R, R, r * k, 0, 7); x.stroke();
    gx.strokeStyle = `rgba(255,255,255,${glowA})`; gx.lineWidth = wdt; gx.beginPath(); gx.arc(R, R, r * k, 0, 7); gx.stroke();
  };
  ring(1.75, '#e8b33a', s / 300, .9); ring(2.05, 'rgba(232,179,58,.35)', s / 900, .3);
  ring(6.9, '#5eead4', s / 400, .7); ring(7.15, 'rgba(94,234,212,.3)', s / 1000, .25);
  // spokes toward each station
  STATIONS.forEach(st => {
    const t = st.a * Math.PI / 180, sx = Math.sin(t), sy = Math.cos(t); // canvas y up = world -z
    x.strokeStyle = 'rgba(232,179,58,.22)'; x.lineWidth = s / 700; x.setLineDash([s / 90, s / 70]);
    x.beginPath(); x.moveTo(R + sx * 2.2 * k, R - sy * 2.2 * k); x.lineTo(R + sx * 6.7 * k, R - sy * 6.7 * k); x.stroke(); x.setLineDash([]);
    gx.fillStyle = st.color; gx.globalAlpha = .9; gx.beginPath(); gx.arc(R + sx * 7.75 * k, R - sy * 7.75 * k, k * .06, 0, 7); gx.fill(); gx.globalAlpha = 1;
  });
  // the hatch you came up through (world z = +4.6 is canvas below centre)
  const hy = R + 4.6 * k;
  x.fillStyle = '#0c0518'; x.beginPath(); x.arc(R, hy, 1.0 * k, 0, 7); x.fill();
  for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(94,234,212,.5)'; x.lineWidth = s / 800; const a = i * Math.PI / 4; x.beginPath(); x.moveTo(R, hy); x.lineTo(R + Math.cos(a) * k, hy + Math.sin(a) * k); x.stroke(); }
  gx.strokeStyle = 'rgba(158,245,232,1)'; gx.lineWidth = s / 260; gx.beginPath(); gx.arc(R, hy, 1.02 * k, 0, 7); gx.stroke();
  // kente-style border band at the wall
  const cols = ['#e8b33a', '#1f7a4a', '#8c2b1b', '#100d09', '#5eead4'];
  for (let i = 0; i < 180; i++) {
    const a0 = i / 180 * Math.PI * 2, a1 = (i + 1) / 180 * Math.PI * 2;
    x.fillStyle = cols[(i * 7 + (i % 3)) % 5]; x.globalAlpha = .55;
    x.beginPath(); x.arc(R, R, 8.95 * k, a0, a1); x.arc(R, R, 8.45 * k, a1, a0, true); x.closePath(); x.fill();
  }
  x.globalAlpha = 1;
  return [tex(c), tex(gc)];
}
const WALL_CACHE = {};
// Afrofuturist wall: deep purple plates, gold Adinkra-style shapes wired together like a circuit board.
// Returns [colour map, glow map] so the patterns light up.
function wallTexture(seed) {
  const key = seed % 3; if (WALL_CACHE[key]) return WALL_CACHE[key];
  const S = phone ? 256 : 512, k = S / 512;
  const c = cnv(S, S), x = c.getContext('2d'), gc = cnv(S, S), gx = gc.getContext('2d');
  x.scale(k, k); gx.scale(k, k);
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1a0933'); g.addColorStop(.6, '#2a1250'); g.addColorStop(1, '#1d0b38');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512); gx.fillStyle = '#000'; gx.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 3;
  for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 512); x.stroke(); }
  // both canvases get the same gold line work; the glow copy makes it shine
  const both = f => { x.save(); gx.save(); f(x, 'rgba(232,179,58,.85)'); f(gx, 'rgba(255,214,140,1)'); x.restore(); gx.restore(); };
  const sym = [
    (c, cx, cy, r) => { c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(cx, cy); c.rect(cx - r + i * r * .25, cy - r + i * r * .25, (r - i * r * .25) * 2, (r - i * r * .25) * 2); } c.stroke(); }, // nested squares
    (c, cx, cy, r) => { c.beginPath(); for (let t = 0; t < 14; t += .1) { const rr = r * t / 14; c.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); } c.stroke(); }, // spiral
    (c, cx, cy, r) => { c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath(); c.moveTo(cx, cy - r * .5); c.lineTo(cx + r * .5, cy); c.lineTo(cx, cy + r * .5); c.lineTo(cx - r * .5, cy); c.closePath(); c.stroke(); }, // diamonds
    (c, cx, cy, r) => { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.moveTo(cx, cy - r); c.lineTo(cx, cy + r); c.moveTo(cx + r * .45, cy); c.arc(cx, cy, r * .45, 0, 7); c.stroke(); } // sun cross
  ];
  const nodes = [[64, 120], [192, 250], [320, 150], [448, 280], [128, 340], [384, 370]].map(([px, py], i) => [px, py + ((seed * 37 + i * 19) % 40) - 20]);
  both((c, col) => {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.2; c.lineCap = 'round';
    // circuit traces between the symbols: right angles, dots at the joints
    for (let i = 0; i < nodes.length - 1; i++) { const [ax, ay] = nodes[i], [bx, by] = nodes[i + 1]; c.globalAlpha = .55; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, ay); c.lineTo(bx, by); c.stroke(); c.globalAlpha = 1; c.beginPath(); c.arc(bx, ay, 3.5, 0, 7); c.fill(); }
    nodes.forEach(([px, py], i) => { c.lineWidth = 2.6; sym[(i + seed) % 4](c, px, py, 22); });
  });
  // kente band, low on the wall
  const cols = ['#e8b33a', '#1f7a4a', '#8c2b1b', '#140826', '#e8b33a', '#b892ff'];
  for (let i = 0; i < 32; i++) {
    x.fillStyle = cols[(i * 5 + seed) % cols.length]; x.fillRect(i * 16, 430, 16, 34);
    x.fillStyle = 'rgba(16,8,30,.75)'; if (i % 2) x.fillRect(i * 16 + 4, 440, 8, 14); else x.fillRect(i * 16, 446, 16, 3);
  }
  x.fillStyle = '#e8b33a'; x.fillRect(0, 426, 512, 3); x.fillRect(0, 465, 512, 3);
  gx.fillStyle = 'rgba(255,214,140,.8)'; gx.fillRect(0, 426, 512, 3); gx.fillRect(0, 465, 512, 3);
  return (WALL_CACHE[key] = [tex(c), tex(gc)]);
}
function wallMat(seed) { const [m, e] = wallTexture(seed); return std({ map: m, emissive: '#ffffff', emissiveMap: e, emissiveIntensity: .9, roughness: .7, metalness: .25, side: THREE.BackSide }); }
function icon(x, kind, cx, cy, s, col) {
  x.strokeStyle = col; x.fillStyle = col; x.lineWidth = s * .09; x.lineCap = x.lineJoin = 'round';
  if (kind === 'chat') { x.beginPath(); x.roundRect(cx - s * .5, cy - s * .38, s, s * .62, s * .14); x.stroke(); x.beginPath(); x.moveTo(cx - s * .2, cy + s * .24); x.lineTo(cx - s * .34, cy + s * .46); x.lineTo(cx, cy + s * .24); x.stroke(); for (let i = -1; i <= 1; i++) { x.beginPath(); x.arc(cx + i * s * .2, cy - s * .07, s * .055, 0, 7); x.fill(); } }
  if (kind === 'book') { x.beginPath(); x.moveTo(cx, cy - s * .3); x.lineTo(cx, cy + s * .38); x.stroke(); x.beginPath(); x.moveTo(cx, cy - s * .3); x.quadraticCurveTo(cx - s * .25, cy - s * .44, cx - s * .5, cy - s * .32); x.lineTo(cx - s * .5, cy + s * .36); x.quadraticCurveTo(cx - s * .25, cy + s * .24, cx, cy + s * .38); x.quadraticCurveTo(cx + s * .25, cy + s * .24, cx + s * .5, cy + s * .36); x.lineTo(cx + s * .5, cy - s * .32); x.quadraticCurveTo(cx + s * .25, cy - s * .44, cx, cy - s * .3); x.stroke(); }
  if (kind === 'shield') { x.beginPath(); x.moveTo(cx, cy - s * .46); x.lineTo(cx + s * .4, cy - s * .3); x.lineTo(cx + s * .36, cy + s * .08); x.quadraticCurveTo(cx + s * .25, cy + s * .36, cx, cy + s * .48); x.quadraticCurveTo(cx - s * .25, cy + s * .36, cx - s * .36, cy + s * .08); x.lineTo(cx - s * .4, cy - s * .3); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(cx - s * .16, cy); x.lineTo(cx - s * .02, cy + s * .14); x.lineTo(cx + s * .2, cy - s * .14); x.stroke(); }
  if (kind === 'plus') { x.beginPath(); x.arc(cx, cy, s * .44, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx - s * .2, cy); x.lineTo(cx + s * .2, cy); x.moveTo(cx, cy - s * .2); x.lineTo(cx, cy + s * .2); x.stroke(); }
  if (kind === 'fist') { x.beginPath(); x.roundRect(cx - s * .3, cy - s * .32, s * .6, s * .4, s * .1); x.stroke(); for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(cx - s * .3 + i * s * .15, cy - s * .32); x.lineTo(cx - s * .3 + i * s * .15, cy - s * .12); x.stroke(); } x.beginPath(); x.moveTo(cx - s * .22, cy + s * .08); x.lineTo(cx - s * .18, cy + s * .46); x.lineTo(cx + s * .2, cy + s * .46); x.lineTo(cx + s * .24, cy + s * .08); x.stroke(); }
  if (kind === 'lock') { x.beginPath(); x.roundRect(cx - s * .34, cy - s * .06, s * .68, s * .52, s * .08); x.stroke(); x.beginPath(); x.arc(cx, cy - s * .08, s * .22, Math.PI, 0); x.lineTo(cx + s * .22, cy - s * .06); x.moveTo(cx - s * .22, cy - s * .08); x.lineTo(cx - s * .22, cy - s * .06); x.stroke(); x.beginPath(); x.arc(cx, cy + s * .16, s * .06, 0, 7); x.fill(); }
}
function screenTexture(st) {
  const c = cnv(1024, 640), x = c.getContext('2d'); x.scale(2, 2); // drawn at double size so it stays crisp up close
  x.fillStyle = '#0e0720'; x.fillRect(0, 0, 512, 320);
  x.strokeStyle = st.color; x.lineWidth = 4; x.beginPath(); x.roundRect(10, 10, 492, 300, 18); x.stroke();
  icon(x, st.icon, 120, 150, 140, st.color);
  x.fillStyle = st.color; x.font = '64px Anton, Impact, sans-serif'; x.textBaseline = 'middle';
  const words = st.label.split(' '); const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words.length === 2 && st.label.length > 9 ? [words[0], words[1]] : [st.label];
  lines.forEach((l, i) => x.fillText(l, 220, 150 + (i - (lines.length - 1) / 2) * 66));
  x.font = '700 24px "IBM Plex Mono", monospace'; x.fillStyle = '#f6efdf'; x.fillText('TAP TO OPEN ›', 222, 272);
  return tex(c);
}
function signTexture(st) {
  // clean signs: crisp letters on a dark plate, no glow haze
  const c = cnv(2048, 512), x = c.getContext('2d'); x.scale(2, 2); x.clearRect(0, 0, 1024, 256);
  x.font = '112px Anton, Impact, sans-serif'; const w = Math.min(1000, Math.max(x.measureText(st.label).width, 420) + 90);
  x.fillStyle = 'rgba(14,7,32,.82)'; x.beginPath(); x.roundRect(512 - w / 2, 34, w, 200, 26); x.fill();
  x.strokeStyle = st.color; x.lineWidth = 3; x.stroke();
  x.fillStyle = st.color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(st.label, 512, 112);
  x.font = '700 34px "IBM Plex Mono", monospace'; x.fillStyle = '#f6efdf'; x.fillText(st.sub || '', 512, 196);
  return tex(c);
}
function planetTexture() {
  const w = phone ? 512 : 1024, h = w / 2, c = cnv(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
  const n1 = makeNoise(7), n2 = makeNoise(19);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w * 8, v = j / h * 4;
    let e = n1(u, v) * .55 + n1(u * 2.1, v * 2.1) * .28 + n1(u * 4.3, v * 4.3) * .17;
    const cl = n2(u * 1.6 + 3, v * 3.2) * .6 + n2(u * 4, v * 6) * .4;
    const lat = Math.abs(j / h - .5) * 2;
    let r, g, b;
    if (e < .52) { const t = e / .52; r = 8 + 10 * t; g = 40 + 60 * t; b = 90 + 70 * t; }
    else { const t = (e - .52) / .48; r = 40 + 120 * t; g = 110 + 40 * t; b = 60 + 20 * t; if (lat > .8) { r = g = b = 230; } }
    if (cl > .62) { const a = Math.min(1, (cl - .62) * 4); r += (240 - r) * a; g += (245 - g) * a; b += (255 - b) * a; }
    const k = (j * w + i) * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); return tex(c);
}
function patchTexture() {
  const c = cnv(256, 128), x = c.getContext('2d'); x.fillStyle = '#e8b33a'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#100d09'; x.font = '52px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OUR TURN', 128, 66);
  return tex(c);
}

/* ------------------------------------------------------------ beam shader */
function beamMaterial(colTop, colBot) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, opacity: { value: 0 }, cTop: { value: new THREE.Color(colTop) }, cBot: { value: new THREE.Color(colBot) } },
    vertexShader: `varying vec2 vUv;varying vec3 vN;varying vec3 vV;
      void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float time;uniform float opacity;uniform vec3 cTop;uniform vec3 cBot;varying vec2 vUv;varying vec3 vN;varying vec3 vV;
      void main(){float facing=abs(dot(normalize(vN),normalize(vV)));
        float bands=.72+.28*sin(vUv.y*46.0+time*7.0);
        float a=mix(.18,.85,vUv.y)*bands*pow(facing,1.3)*opacity;
        gl_FragColor=vec4(mix(cBot,cTop,vUv.y),a);}`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });
}

/* ------------------------------------------------------------ build */
async function build() {
  THREE = await import(THREE_URL);
  const C2 = W.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (C2 && !C2.roundRect) C2.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  try { await Promise.race([D.fonts && D.fonts.ready, sleep(1500)]); } catch (e) { }
  // sharp on phones: full screen resolution and smooth edges. If a phone can't keep up, the loop drops the resolution a notch
  renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true, powerPreference: 'high-performance' });
  G.dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(G.dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#020208');
  camera = new THREE.PerspectiveCamera(62, 1, .05, 1500);
  clock = new THREE.Clock();

  // reflections from a little light box built in code
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  es.add(mesh(new THREE.BoxGeometry(40, 40, 40), basic({ color: '#0a1030', side: THREE.BackSide })));
  [[0, 18, 0, '#ffe7b0', 3, 30, 30], [16, 4, 0, '#5eead4', 2.5, 4, 20], [-16, 2, 6, '#b892ff', 2, 4, 16], [0, -6, -16, '#e8b33a', 2, 20, 4]].forEach(([px, py, pz, c, k, sw, sh]) => {
    const m = mesh(new THREE.PlaneGeometry(sw, sh), basic({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }), [px, py, pz], es); m.lookAt(0, 0, 0);
  });
  env = pm.fromScene(es, .04).texture; scene.environment = env; scene.environmentIntensity = .7;

  // sky + stars, shared by outside and inside
  const sky = mesh(new THREE.SphereGeometry(900, 48, 24), basic({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }), null, scene);
  sky.rotation.z = .35; G.sky = sky;
  G.stars = makeStars(phone ? 900 : 2200, 2.2, 1); G.twinkle = makeStars(phone ? 120 : 260, 3.6, .9);

  buildOutside(); buildInside(); buildAmari();
  addEventListener('resize', resize); resize();
  bindInput();
  built = true;
}
function makeStars(n, size, op) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(800);
    p.set([v.x, v.y, v.z], i * 3);
    col.set(['#ffffff', '#cfe8ff', '#ffe3b0', '#bff7ee'][i % 4]); c.set([col.r, col.g, col.b], i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.PointsMaterial({ size: size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: op, fog: false, depthWrite: false });
  const pts = new THREE.Points(g, m); scene.add(pts); return pts;
}

function buildOutside() {
  const out = G.out = new THREE.Group(); scene.add(out);
  // rooftop in Richmond, with a condenser on it (a working man's roof)
  const roofM = std({ color: '#191b26', roughness: .95 });
  mesh(new THREE.BoxGeometry(16, 1, 16), roofM, [0, -.5, -2], out);
  const par = std({ color: '#262a3a', roughness: .9 });
  [[0, .45, -10, 16, .9, .4], [0, .45, 6, 16, .9, .4], [-8, .45, -2, .4, .9, 16], [8, .45, -2, .4, .9, 16]].forEach(b => mesh(new THREE.BoxGeometry(b[3], b[4], b[5]), par, [b[0], b[1], b[2]], out));
  const ac = new THREE.Group(); ac.position.set(4.2, 0, -5.5); out.add(ac);
  mesh(new THREE.BoxGeometry(1.6, 1.1, 1.6), std({ color: '#8f97a3', roughness: .6, metalness: .3 }), [0, .55, 0], ac);
  G.fan = mesh(new THREE.CylinderGeometry(.62, .62, .06, 24), std({ color: '#2a2e36', roughness: .7 }), [0, 1.12, 0], ac);
  for (let i = 0; i < 3; i++) { const bl = mesh(new THREE.BoxGeometry(1.1, .02, .16), std({ color: '#4b515c' }), [0, .04, 0], G.fan); bl.rotation.y = i * Math.PI / 3; }
  const doorLight = mesh(new THREE.SphereGeometry(.12, 12, 8), basic({ color: '#ffcf7a' }), [-6.5, 2.2, -9.7], out);
  mesh(new THREE.BoxGeometry(1.4, 2.4, 1.2), std({ color: '#20232f', roughness: .9 }), [-6.5, 1.2, -9.2], out);
  const dl = new THREE.PointLight('#ffcf7a', 6, 8, 2); dl.position.copy(doorLight.position); dl.position.z += .6; out.add(dl);

  // the city around
  const win = windowTexture();
  const bm = std({ color: '#0b0e1a', roughness: .9, emissive: '#ffffff', emissiveMap: win, emissiveIntensity: 1.25 });
  const n = phone ? 110 : 200, city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bm, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    let a = rand(0, Math.PI * 2), r = rand(22, 260);
    const da = Math.atan2(Math.sin(a + .46), Math.cos(a + .46)); // distance from the ship's approach line (about -26 degrees)
    if (Math.abs(da) < .75 && r < 170) r = rand(170, 280);
    const hgt = rand(6, 22) + (r > 120 ? rand(0, 50) : rand(0, 18));
    o.position.set(Math.sin(a) * r, -22 + hgt / 2, -Math.cos(a) * r - 4); o.scale.set(rand(6, 16), hgt, rand(6, 16)); o.rotation.y = rand(0, 1.5); o.updateMatrix(); city.setMatrixAt(i, o.matrix);
  }
  out.add(city);
  mesh(new THREE.PlaneGeometry(1400, 1400), std({ color: '#06070d', roughness: 1 }), [0, -22, 0], out).rotation.x = -Math.PI / 2;
  out.add(new THREE.HemisphereLight('#4a5aa8', '#0a0610', .9));
  const moonish = new THREE.DirectionalLight('#9fb6ff', .6); moonish.position.set(-30, 40, 20); out.add(moonish);

  // the ship
  const S = 1.55, ship = G.ship = new THREE.Group(); out.add(ship);
  const prof = [[0, 1.45], [1.1, 1.36], [2.2, 1.05], [3.4, .55], [4.6, .14], [5.25, 0], [4.7, -.24], [3.5, -.5], [2.2, -.74], [1.2, -.86], [0, -.9]].map(p => new THREE.Vector2(p[0] * S, p[1] * S));
  const [hmap, hglow] = hullTextures();
  const hull = mesh(new THREE.LatheGeometry(prof, phone ? 48 : 96), std({ color: '#ffffff', map: hmap, emissive: '#ffffff', emissiveMap: hglow, emissiveIntensity: 1.4, metalness: .55, roughness: .38, envMapIntensity: 1.3 }), null, ship);
  hull.material.side = THREE.DoubleSide;
  mesh(new THREE.TorusGeometry(5.22 * S, .1 * S, 10, 120), std({ color: '#e8b33a', emissive: '#e8b33a', emissiveIntensity: 1.6, metalness: .6, roughness: .3 }), null, ship).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(2.3 * S, .06 * S, 8, 80), basic({ color: '#5eead4' }), [0, -.76 * S, 0], ship).rotation.x = Math.PI / 2;
  const dome = mesh(new THREE.SphereGeometry(1.35 * S, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: '#5eead4', emissive: '#1b6f68', emissiveIntensity: .9, transparent: true, opacity: .62, roughness: .08, metalness: .1 }), [0, 1.2 * S, 0], ship);
  G.rim = [];
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, m = mesh(new THREE.SphereGeometry(.2 * S, 12, 8), basic({ color: i % 2 ? '#ff6b5e' : '#5eead4' }), [Math.cos(a) * 4.95 * S, .05 * S, Math.sin(a) * 4.95 * S], ship);
    G.rim.push(m);
  }
  // the hatch: bright core behind an iris
  const hy = -.9 * S - .01;
  G.core = mesh(new THREE.CircleGeometry(1.25 * S, 48), basic({ color: '#e9fffb' }), [0, hy, 0], ship); G.core.rotation.x = Math.PI / 2;
  G.iris = new THREE.Group(); G.iris.position.y = hy - .02; ship.add(G.iris); G.petals = [];
  const petalM = std({ color: '#4a5c96', metalness: .6, roughness: .35, emissive: '#10324a', emissiveIntensity: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const t0 = i * Math.PI / 4, p = mesh(new THREE.CircleGeometry(1.32 * S, 8, t0, Math.PI / 4 + .02), petalM, null, G.iris);
    p.rotation.x = Math.PI / 2; p.userData.dir = new THREE.Vector3(Math.cos(t0 + Math.PI / 8), 0, Math.sin(t0 + Math.PI / 8)); G.petals.push(p);
  }
  G.flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#bff7ee', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  G.flare.position.y = hy - .3; G.flare.scale.setScalar(1); ship.add(G.flare);
  const shipLight = G.shipLight = new THREE.PointLight('#9ff5e8', 0, 60, 1.6); shipLight.position.y = hy - 1; ship.add(shipLight);
  // the beam (built 1 unit tall, scaled to reach the roof)
  const bg = new THREE.CylinderGeometry(1.2 * S, 3.0, 1, 40, 1, true); bg.translate(0, -.5, 0);
  G.beam = mesh(bg, beamMaterial('#e9fffb', '#5eead4'), [0, hy, 0], ship); G.beam.scale.y = .001;
  // particles riding up the beam
  const pn = phone ? 160 : 360, pg = new THREE.BufferGeometry(), pp = new Float32Array(pn * 3); G.pSeed = [];
  for (let i = 0; i < pn; i++) G.pSeed.push([rand(0, 1), rand(0, Math.PI * 2), rand(.2, 1), rand(.5, 1.4)]);
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  G.parts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#d8fff8', size: .09, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  out.add(G.parts);
  G.pool = mesh(new THREE.CircleGeometry(3.4, 48), basic({ map: glowTex('rgba(220,255,250,1)', 'rgba(94,234,212,.4)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), [0, .02, 0], out);
  G.pool.rotation.x = -Math.PI / 2;
  G.path = new THREE.CatmullRomCurve3([new THREE.Vector3(-260, 120, -520), new THREE.Vector3(-120, 80, -260), new THREE.Vector3(40, 46, -90), new THREE.Vector3(-6, 28, -24), new THREE.Vector3(0, 23, -1.5)]);
}

function buildInside() {
  const inn = G.inn = new THREE.Group(); inn.visible = false; scene.add(inn);
  // shared light: a soft neutral fill and one overhead key. Each room adds its own color.
  inn.add(new THREE.HemisphereLight('#d8d0f0', '#1a0a26', .95));
  const top = new THREE.PointLight('#fff2e0', 55, 26, 1.6); top.position.set(0, 6.4, 0); inn.add(top);
  const sun = new THREE.DirectionalLight('#fff1d6', .55); sun.position.set(250, 120, -300); inn.add(sun);
  const pd = polar(30, 330, -70);
  G.planet = mesh(new THREE.SphereGeometry(95, phone ? 40 : 64, phone ? 24 : 40), std({ map: planetTexture(), roughness: 1, metalness: 0 }), [pd.x, pd.y, pd.z], inn);
  const atm = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(120,220,255,.0)', 'rgba(94,200,255,.35)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  atm.position.copy(pd); atm.scale.setScalar(250); inn.add(atm);

  G.rooms = {}; G.rings = [];
  const gold = basic({ color: '#e8b33a' }), frameMat = std({ color: '#241238', metalness: .6, roughness: .35 });
  const tap = (room, key, ...ms) => ms.forEach(m => m.traverse(o => { if (o.isMesh || o.isSprite) { o.userData.key = key; room.pick.push(o); } }));
  const floorRing = (grp, color) => { const ring = mesh(new THREE.TorusGeometry(.62, .025, 8, 60), basic({ color, transparent: true, opacity: .8 }), [0, .03, 1.85], grp); ring.rotation.x = Math.PI / 2; G.rings.push(ring); };
  const standAt = (st, a, R) => { st.a = a; st.stand = polar(a, R - 3.4, 0); st.look = polar(a, R - 1.25, 1.3); };
  const light = (grp, color, power, pos) => { if (phone && power < 10) return; const l = new THREE.PointLight(color, power, 14, 1.8); l.position.set(...pos); grp.add(l); };
  const emblem = (grp, a, R, y, s, color) => { const m = mesh(new THREE.PlaneGeometry(s, s), basic({ map: emblemTexture(color), transparent: true, depthWrite: false, toneMapped: false }), null, grp); m.position.copy(polar(a, R - .06, y)); m.lookAt(0, y, 0); return m; };
  const roomSign = (grp, pos, label, sub, color) => { const s = signSprite({ label, sub, color }, 3.0); s.position.copy(pos); grp.add(s); };

  /* round room: floor, smooth walls with thin gold seams, glass where `glass(a)` says so */
  function roundRoom(key, o) {
    const grp = new THREE.Group(); grp.visible = false; inn.add(grp);
    const R = o.R, H = o.H, room = G.rooms[key] = { grp, pick: [], R, entry: new THREE.Vector3(0, 0, R * .55), bound: p => { const r = Math.hypot(p.x, p.z), lim = R - 2.4; if (r > lim) { p.x *= lim / r; p.z *= lim / r; } if (r < 1.75 && r > 1e-4) { p.x *= 1.75 / r; p.z *= 1.75 / r; } } };
    const floor = mesh(new THREE.CircleGeometry(R, 96), floorMat(o.floor, R), null, grp); floor.rotation.x = -Math.PI / 2; floor.userData.floor = true; room.pick.push(floor);
    const wm = wallMaterial(o.wall); room.wallMat = wm;
    const seg = 10; // degrees per wall piece
    for (let a = 0; a < 360; a += seg) {
      const th = Math.PI - (a + seg / 2) * Math.PI / 180, half = seg / 2 * Math.PI / 180;
      if (o.glass && o.glass(a + seg / 2)) {
        const lo = o.sill || .9, hi = o.head || .5;
        mesh(new THREE.CylinderGeometry(R, R, lo, 4, 1, true, th - half, half * 2), wm, [0, lo / 2, 0], grp);
        mesh(new THREE.CylinderGeometry(R, R, hi, 4, 1, true, th - half, half * 2), wm, [0, H - hi / 2, 0], grp);
        if ((a / seg) % 2 === 0) { const p = polar(a, R - .05, H / 2); mesh(new THREE.BoxGeometry(.08, H, .12), frameMat, [p.x, p.y, p.z], grp).lookAt(0, H / 2, 0); }
      } else mesh(new THREE.CylinderGeometry(R, R, H, 4, 1, true, th - half, half * 2), wm, [0, H / 2, 0], grp);
    }
    // thin gold lines along the floor and the top of the wall: the one accent everywhere
    mesh(new THREE.TorusGeometry(R - .03, .02, 6, 160), gold, [0, .06, 0], grp).rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(R - .03, .02, 6, 160), gold, [0, H - .02, 0], grp).rotation.x = Math.PI / 2;
    if (o.ceiling === 'dome') { const c = mesh(new THREE.SphereGeometry(R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: '#150a26', roughness: .6, metalness: .2, side: THREE.BackSide }), [0, H, 0], grp); c.scale.y = .38; mesh(new THREE.TorusGeometry(R * .32, .04, 8, 96), basic({ color: '#fff0d0' }), [0, H + R * .3, 0], grp).rotation.x = Math.PI / 2; }
    else if (o.ceiling === 'skylight') { const c = mesh(new THREE.RingGeometry(3.2, R, 96, 1), std({ color: '#150a26', roughness: .6, metalness: .2, side: THREE.DoubleSide }), [0, H, 0], grp); c.rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(3.2, .05, 8, 96), gold, [0, H, 0], grp).rotation.x = Math.PI / 2; }
    else { const c = mesh(new THREE.CircleGeometry(R, 64), std({ color: o.ceilColor || '#1e1030', roughness: .8 }), [0, H, 0], grp); c.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(1.2 + i * 1.4, .03, 6, 80), basic({ color: '#ffd9a8' }), [0, H - .03, 0], grp).rotation.x = Math.PI / 2; }
    return room;
  }

  /* ---------- the bridge: tall dome, a huge window on the stars, consoles in a ring */
  const bridge = roundRoom('bridge', { R: 9, H: 4.6, floor: 'polished', wall: 'cool', ceiling: 'dome', glass: a => a > 300 || a < 60, sill: .7, head: .6 });
  light(bridge.grp, '#9fd8ff', 16, [0, 3.5, -3]);
  G.holoLight = new THREE.PointLight('#5eead4', 14, 8, 1.8); G.holoLight.position.set(0, 1.8, 0); bridge.grp.add(G.holoLight);
  const table = new THREE.Group(); bridge.grp.add(table); G.table = table;
  const tb = mesh(new THREE.CylinderGeometry(1.1, 1.4, .9, 48), std({ color: '#241238', metalness: .7, roughness: .3 }), [0, .45, 0], table);
  const tt = mesh(new THREE.CylinderGeometry(1.22, 1.15, .08, 48), std({ color: '#120822', metalness: .5, roughness: .2 }), [0, .94, 0], table);
  mesh(new THREE.TorusGeometry(1.2, .025, 8, 80), basic({ color: '#5eead4' }), [0, .99, 0], table).rotation.x = Math.PI / 2;
  const hg = new THREE.CylinderGeometry(.3, 1.05, 1.5, 32, 1, true); hg.translate(0, .75, 0); G.holoBeam = mesh(hg, beamMaterial('#5eead4', '#e9fffb'), [0, 1.0, 0], table); G.holoBeam.rotation.x = Math.PI; G.holoBeam.position.y = 2.5; G.holoBeam.material.uniforms.opacity.value = .35;
  G.holo = new THREE.Group(); G.holo.position.y = 2.05; table.add(G.holo);
  mesh(new THREE.IcosahedronGeometry(.48, 1), basic({ color: '#5eead4', wireframe: true, transparent: true, opacity: .6 }), null, G.holo);
  mesh(new THREE.IcosahedronGeometry(.2, 2), basic({ color: '#e9fffb' }), null, G.holo);
  G.orbits = [0, 1, 2].map(i => { const r = mesh(new THREE.TorusGeometry(.72 + i * .12, .01, 6, 80), basic({ color: '#e8b33a', transparent: true, opacity: .9 }), null, G.holo); r.rotation.set(rand(0, 3), rand(0, 3), 0); return r; });
  const holoSign = G.statusSign = signSprite({ label: 'SHIP STATUS', sub: '0/6 SYSTEMS FIXED', color: '#e8b33a' }, 2.2); holoSign.position.set(0, 3.15, 0); table.add(holoSign);
  tap(bridge, 'lessons', tb, tt, holoSign, G.holo);
  bridge.enter = drawStatus;
  STATIONS.forEach(st => {
    const grp = new THREE.Group(), p = polar(st.a, 7.75); grp.position.copy(p); grp.lookAt(0, 0, 0); bridge.grp.add(grp);
    const body = mesh(new THREE.BoxGeometry(1.8, 1.0, .8), std({ color: '#241238', metalness: .6, roughness: .35 }), [0, .5, 0], grp);
    mesh(new THREE.BoxGeometry(1.82, .03, .82), basic({ color: st.color }), [0, 1.0, 0], grp);
    const scr = mesh(new THREE.PlaneGeometry(1.6, 1.0), basic({ map: screenTexture(st), toneMapped: false }), [0, 1.42, .05], grp); scr.rotation.x = -.42;
    const sg = signSprite(st, 2.8); sg.position.set(0, 2.85, -.3); grp.add(sg);
    floorRing(grp, st.color);
    tap(bridge, st.key, body, scr, sg); standAt(st, st.a, 9);
  });
  bridge.tick = (dt, t) => {
    G.holo.rotation.y += dt * .6; G.holo.children[0].rotation.x += dt * .3;
    G.orbits.forEach((r, i) => { r.rotation.x += dt * (.4 + i * .2); r.rotation.y += dt * (.3 + i * .15); });
    G.holoBeam.material.uniforms.time.value = t; G.holoLight.intensity = 12 + Math.sin(t * 3) * 3;
  };

  /* ---------- Amari's crib: small, low and warm. Wood floor, flat ceiling, one round window */
  const crib = roundRoom('crib', { R: 6.6, H: 3.1, floor: 'wood', wall: 'warm', ceiling: 'flat', ceilColor: '#2a1626' });
  light(crib.grp, '#ffb36b', 22, [0, 2.6, 0]); light(crib.grp, '#ff9a4d', 8, [3, 1.6, -2]);
  const port = new THREE.Group(); port.position.copy(polar(0, 6.5, 1.75)); port.lookAt(0, 1.75, 0); crib.grp.add(port);
  mesh(new THREE.CircleGeometry(.85, 48), basic({ map: portholeTexture(), toneMapped: false }), [0, 0, .01], port);
  mesh(new THREE.TorusGeometry(.88, .07, 12, 60), std({ color: '#e8b33a', metalness: .9, roughness: .3 }), [0, 0, .03], port);
  emblem(crib.grp, 180, 6.6, 1.9, 1.1, '#e8b33a');
  tapRoom(crib, 'egg-port', port); G.cometM = mesh(new THREE.SphereGeometry(.05, 10, 8), basic({ color: '#fff6d0' }), [0, 0, .05], port); G.cometM.visible = false;
  buildCrib(crib.grp, 2.2);
  tap(crib, 'couch', G.crib.couch);
  (G.crib.plants || []).slice(0, 2).forEach(pl => tapRoom(crib, 'egg-plant', pl));
  ST.couch.a = 30; ST.couch.stand = polar(30, 3.3, 0); ST.couch.look = polar(30, 5.5, .8);
  const ct = new THREE.Group(); crib.grp.add(ct);
  mesh(new THREE.CylinderGeometry(1.0, 1.0, .07, 48), std({ color: '#6b3f24', roughness: .55 }), [0, .46, 0], ct);
  mesh(new THREE.CylinderGeometry(.16, .28, .44, 24), std({ color: '#e8b33a', metalness: .9, roughness: .3 }), [0, .22, 0], ct);
  G.crib.lamp = new THREE.Group(); ct.add(G.crib.lamp);
  mesh(new THREE.CylinderGeometry(.12, .15, .48, 24), basic({ color: '#ffb36b', transparent: true, opacity: .6 }), [0, .74, 0], G.crib.lamp);
  G.blobs = [0, 1, 2].map(i => mesh(new THREE.SphereGeometry(.05 + i * .01, 14, 10), basic({ color: '#ffe0a3' }), [0, .65, 0], G.crib.lamp));
  const hang = signSprite({ label: 'HANG WITH AMARI', sub: 'THE DRIP · THE CRIB · THE MOOD', color: '#e8b33a' }, 2.0); hang.position.set(0, 2.15, 0); ct.add(hang);
  tap(crib, 'pet', ct);
  G.critCv = cnv(256, 256); G.critTex = tex(G.critCv);
  G.critter = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.critTex, transparent: true, depthWrite: false })); G.critter.scale.setScalar(.7);
  G.critter.position.copy(polar(68, 4.6, .4)); crib.grp.add(G.critter); G.critter.visible = false;
  const peek = signSprite({ label: '???', sub: 'SOMETHING’S HIDING', color: '#5eead4' }, 1.3); peek.position.copy(polar(68, 4.8, 1.35)); crib.grp.add(peek); G.critPeek = peek;
  tap(crib, 'critter', G.critter, peek);
  ST.critter.a = 68; ST.critter.stand = polar(68, 3.0, 0); ST.critter.look = polar(68, 4.6, .6);
  buildCribExtras(crib);
  crib.enter = applyAmari;
  crib.tick = (dt, t) => { tickCrib(dt, t); if (G.critter.visible) G.critter.position.y = .4 + Math.abs(Math.sin(t * 3.1)) * .18; G.critPeek.position.y = 1.35 + Math.sin(t * 2) * .04; G.blobs.forEach((b, i) => { b.position.y = .55 + ((t * .12 + i * .33) % 1) * .36; b.position.x = Math.sin(t + i * 2) * .025; }); };

  /* ---------- the arcade: a long rectangular hall, machines lined up along the back wall */
  const arcade = { grp: new THREE.Group(), pick: [], noCenter: true, entry: new THREE.Vector3(0, 0, 3.8), bound: p => { p.x = clamp(p.x, -5.4, 5.4); p.z = clamp(p.z, -2.2, 4.2); } };
  G.rooms.arcade = arcade; arcade.grp.visible = false; inn.add(arcade.grp);
  { const W2 = 7, D2 = 5, H2 = 3.4, g = arcade.grp;
    const fl = mesh(new THREE.PlaneGeometry(W2 * 2, D2 * 2), floorMat('grid', 7), null, g); fl.rotation.x = -Math.PI / 2; fl.userData.floor = true; arcade.pick.push(fl);
    const wm = wallMaterial('arcade');
    [[0, -D2, 0, W2 * 2], [0, D2, Math.PI, W2 * 2], [-W2, 0, Math.PI / 2, D2 * 2], [W2, 0, -Math.PI / 2, D2 * 2]].forEach(([x, z, ry, w]) => { const m = mesh(new THREE.PlaneGeometry(w, H2), wm, [x, H2 / 2, z], g); m.rotation.y = ry; });
    const ce = mesh(new THREE.PlaneGeometry(W2 * 2, D2 * 2), std({ color: '#0e0718', roughness: .8 }), [0, H2, 0], g); ce.rotation.x = Math.PI / 2;
    // clean neon lines on the ceiling and along the walls
    [-3.2, 1.2].forEach(z => mesh(new THREE.BoxGeometry(W2 * 2 - 2, .015, .03), basic({ color: '#5eead4' }), [0, H2 - .02, z], g));
    [[-W2 + .02, Math.PI / 2], [W2 - .02, -Math.PI / 2]].forEach(([x, ry]) => { const s = mesh(new THREE.BoxGeometry(D2 * 2 - .4, .04, .02), basic({ color: '#e8b33a' }), [x, 1.0, 0], g); s.rotation.y = ry; });
    mesh(new THREE.BoxGeometry(W2 * 2, .04, .02), basic({ color: '#e8b33a' }), [0, 1.0, -D2 + .02], g);
    light(g, '#5eead4', 14, [-3, 2.8, -2]); light(g, '#e8b33a', 10, [3, 2.8, 1]);
  }
  const games = [['g-fake', 'REAL OR FAKE?', '⚠', -4.2], ['g-chef', 'PROMPT CHEF', '✦', -1.4], ['g-robot', 'TRAIN THE ROBOT', '⚙', 1.4], ['g-hunt', 'HALLUCINATION HUNT', '◉', 4.2]];
  G.cabScreens = [];
  games.forEach(([key, name, ic, x0], gi) => {
    const col = gi % 2 ? '#e8b33a' : '#5eead4';
    const cab = new THREE.Group(); cab.position.set(x0, 0, -4.4); arcade.grp.add(cab);
    const dark = std({ color: '#160b26', metalness: .5, roughness: .35 });
    const body = mesh(new THREE.BoxGeometry(1.2, 2.1, .9), dark, [0, 1.05, 0], cab);
    [-.61, .61].forEach(x => mesh(new THREE.BoxGeometry(.025, 2.1, .92), basic({ color: col }), [x, 1.05, 0], cab));
    const sc = cnv(1024, 800), x = sc.getContext('2d'); x.scale(2, 2);
    x.fillStyle = '#0c0618'; x.fillRect(0, 0, 512, 400); x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); x.roundRect(14, 14, 484, 372, 20); x.stroke();
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '150px sans-serif'; x.fillText(ic, 256, 150);
    x.fillStyle = '#f6efdf'; x.font = `${name.length > 14 ? 40 : 52}px Anton, Impact, sans-serif`; x.fillText(name, 256, 290);
    x.fillStyle = col; x.font = '700 28px "IBM Plex Mono", monospace'; x.fillText('TAP TO PLAY', 256, 345);
    const screen = mesh(new THREE.PlaneGeometry(1.02, .8), basic({ map: tex(sc), toneMapped: false }), [0, 1.55, .46], cab); screen.rotation.x = -.18; G.cabScreens.push(screen);
    const mq = cnv(1024, 256), mx = mq.getContext('2d'); mx.scale(2, 2); mx.fillStyle = col; mx.fillRect(0, 0, 512, 128); mx.fillStyle = '#0c0618'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.font = `${name.length > 14 ? 48 : 62}px Anton, Impact, sans-serif`; mx.fillText(name, 256, 66);
    const marquee = mesh(new THREE.BoxGeometry(1.22, .32, .5), basic({ map: tex(mq), toneMapped: false }), [0, 2.26, .17], cab);
    const pnl = mesh(new THREE.BoxGeometry(1.2, .1, .5), dark, [0, 1.0, .6], cab); pnl.rotation.x = .25;
    mesh(new THREE.SphereGeometry(.06, 14, 10), basic({ color: '#ff6b5e' }), [-.3, 1.2, .6], cab);
    [.1, .26, .42].forEach(bx => mesh(new THREE.CylinderGeometry(.05, .05, .04, 16), basic({ color: col }), [bx, 1.1, .61], cab));
    const ring = mesh(new THREE.TorusGeometry(.5, .022, 8, 60), basic({ color: col, transparent: true, opacity: .8 }), [0, .03, 1.5], cab); ring.rotation.x = Math.PI / 2; G.rings.push(ring);
    tap(arcade, key, body, screen, marquee);
    const st = ST[key]; st.a = 0; st.stand = new THREE.Vector3(x0, 0, -2.2); st.look = new THREE.Vector3(x0, 1.5, -4.4); st.side = new THREE.Vector3(x0 + 1.1, 0, -2.0);
  });
  // scoreboard: a big screen on the left wall, so the hall stays open
  G.scoreCv = cnv(1024, 640); G.scoreTex = tex(G.scoreCv);
  const board = mesh(new THREE.PlaneGeometry(2.6, 1.625), basic({ map: G.scoreTex, transparent: true, toneMapped: false }), [-6.94, 1.85, 0], arcade.grp); board.rotation.y = Math.PI / 2;
  tap(arcade, 'holo', board);
  ST.holo.side = new THREE.Vector3(-3.6, 0, 1.2);
  roomSign(arcade.grp, new THREE.Vector3(0, 2.7, 4.9), 'ARCADE', '4 GAMES · EVERY WIN LEVELS YOU UP', '#5eead4');
  arcade.enter = drawScore;
  arcade.tick = (dt, t) => { G.cabScreens.forEach((s, i) => s.material.color.setScalar(.9 + .1 * Math.sin(t * 3 + i))); };

  /* ---------- the crew deck: wide and open, glass all the way around, a skylight over the table */
  const crew = roundRoom('crew', { R: 10, H: 3.6, floor: 'polished', wall: 'cool', ceiling: 'skylight', glass: () => true, sill: 1.0, head: .5 });
  light(crew.grp, '#ffd28a', 18, [0, 3, 0]);
  const ctab = new THREE.Group(); crew.grp.add(ctab);
  const ctb = mesh(new THREE.CylinderGeometry(1.25, 1.4, .8, 48), std({ color: '#241238', metalness: .7, roughness: .3 }), [0, .4, 0], ctab);
  mesh(new THREE.TorusGeometry(1.26, .025, 8, 80), gold, [0, .81, 0], ctab).rotation.x = Math.PI / 2;
  G.crewHolo = new THREE.Group(); G.crewHolo.position.y = 1.7; ctab.add(G.crewHolo);
  const core = mesh(new THREE.SphereGeometry(.2, 24, 16), basic({ color: '#ffe0a3' }), null, G.crewHolo);
  const seats = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; seats.push(mesh(new THREE.SphereGeometry(.1, 16, 12), basic({ color: i % 2 ? '#e8b33a' : '#5eead4' }), [Math.cos(a) * .75, 0, Math.sin(a) * .75], G.crewHolo)); }
  mesh(new THREE.TorusGeometry(.75, .008, 6, 60), gold, null, G.crewHolo).rotation.x = Math.PI / 2;
  // a ring of low lounge benches around the room
  const benchMat = std({ color: '#3a1f5c', roughness: .85 });
  [40, 100, 160, 200, 260, 320].forEach(a => { const b = new THREE.Group(); b.position.copy(polar(a, 7.9)); b.lookAt(0, 0, 0); crew.grp.add(b); mesh(new THREE.BoxGeometry(2.2, .42, .7), benchMat, [0, .21, 0], b); mesh(new THREE.BoxGeometry(2.2, .03, .72), gold, [0, .43, 0], b); });
  const csign = signSprite({ label: 'YOUR CREW', sub: 'TAP TO START OR JOIN', color: '#e8b33a' }, 2.0); csign.position.set(0, 2.8, 0); ctab.add(csign);
  tap(crew, 'crew', ctb, core, csign);
  crew.tick = (dt, t) => { G.crewHolo.rotation.y += dt * .5; seats.forEach((s, i) => s.position.y = Math.sin(t * 2 + i) * .07); };

  ['pet', 'crew'].forEach(k => { ST[k].stand = new THREE.Vector3(0, 0, 2.9); ST[k].look = new THREE.Vector3(0, 1.4, 0); });
  ST.holo.stand = new THREE.Vector3(-3.4, 0, 0); ST.holo.look = new THREE.Vector3(-6.9, 1.7, 0);
  G.walkRing = mesh(new THREE.RingGeometry(.25, .32, 40), basic({ color: '#5eead4', transparent: true, opacity: 0, depthWrite: false }), [0, .03, 0], inn); G.walkRing.rotation.x = -Math.PI / 2;
  buildGalaxy(inn);
  setRoom('bridge');
}
/* clean surfaces: smooth gradients and thin gold lines, no busy patterns */
function wallTex(top, bot) {
  const S = 1024, c = cnv(S, 512), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, S, 512);
  // panel seams, very faint
  x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 1; i < 4; i++) x.fillRect(i * S / 4, 0, 2, 512);
  return tex(c);
}
function wallMaterial(kind) {
  const top = { cool: '#1c0f33', warm: '#3a1d2a', arcade: '#120a22' }[kind], bot = { cool: '#2a1650', warm: '#4a2432', arcade: '#1c1035' }[kind];
  return std({ map: wallTex(top, bot), roughness: kind === 'warm' ? .75 : .5, metalness: kind === 'warm' ? .05 : .3, side: THREE.DoubleSide });
}
function floorMat(kind, R) {
  const s = 2048, c = cnv(s, s), x = c.getContext('2d'), gc = cnv(s, s), gx = gc.getContext('2d'), k = s / 2 / R, C = s / 2;
  gx.fillStyle = '#000'; gx.fillRect(0, 0, s, s);
  if (kind === 'wood') {
    x.fillStyle = '#5a3420'; x.fillRect(0, 0, s, s);
    const pw = k * .32; for (let i = 0; i * pw < s; i++) { x.fillStyle = i % 2 ? 'rgba(255,220,170,.05)' : 'rgba(0,0,0,.08)'; x.fillRect(i * pw, 0, pw, s); x.fillStyle = 'rgba(20,8,4,.5)'; x.fillRect(i * pw, 0, 2, s); for (let j = (i * 7) % 5; j * k * 1.7 < s; j += 2) x.fillRect(i * pw, j * k * 1.7, pw, 2); }
    const rg = x.createRadialGradient(C, C, 0, C, C, C); rg.addColorStop(0, 'rgba(255,180,100,.12)'); rg.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = rg; x.fillRect(0, 0, s, s);
    return std({ map: tex(c), roughness: .6, metalness: .05 });
  }
  if (kind === 'grid') {
    x.fillStyle = '#0d0718'; x.fillRect(0, 0, s, s);
    for (let i = 0; i <= 14; i++) { const p = i * s / 14; x.fillStyle = 'rgba(94,234,212,.35)'; x.fillRect(p - 1, 0, 2, s); x.fillRect(0, p - 1, s, 2); gx.fillStyle = 'rgba(94,234,212,.5)'; gx.fillRect(p - 1, 0, 2, s); gx.fillRect(0, p - 1, s, 2); }
    return std({ map: tex(c), emissive: '#ffffff', emissiveMap: tex(gc), emissiveIntensity: .5, roughness: .25, metalness: .5 });
  }
  // polished: dark purple, a soft pool of light, two thin gold rings
  const rg = x.createRadialGradient(C, C, 0, C, C, C); rg.addColorStop(0, '#2a1648'); rg.addColorStop(1, '#130a24'); x.fillStyle = rg; x.fillRect(0, 0, s, s);
  [[1.75, 3], [R - 2.3, 2]].forEach(([r, w]) => { x.strokeStyle = '#e8b33a'; x.lineWidth = w; x.beginPath(); x.arc(C, C, r * k, 0, 7); x.stroke(); gx.strokeStyle = '#ffd98a'; gx.lineWidth = w; gx.beginPath(); gx.arc(C, C, r * k, 0, 7); gx.stroke(); });
  return std({ map: tex(c), emissive: '#ffffff', emissiveMap: tex(gc), emissiveIntensity: .8, roughness: .28, metalness: .55 });
}
// one clean Adinkra-style emblem as an accent (Gye Nyame-like sun cross in a circle), not a pattern everywhere
function emblemTexture(color) {
  const c = cnv(512, 512), x = c.getContext('2d'); x.strokeStyle = color; x.lineWidth = 10; x.lineCap = 'round';
  x.beginPath(); x.arc(256, 256, 200, 0, 7); x.stroke(); x.beginPath(); x.arc(256, 256, 90, 0, 7); x.stroke();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.beginPath(); x.moveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90); x.lineTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); x.stroke(); }
  x.fillStyle = color; x.beginPath(); x.arc(256, 256, 22, 0, 7); x.fill();
  return tex(c);
}
function portholeTexture() {
  const c = cnv(512, 512), x = c.getContext('2d'), g = x.createRadialGradient(330, 330, 10, 256, 256, 300); g.addColorStop(0, '#2a3a8a'); g.addColorStop(.5, '#0d1238'); g.addColorStop(1, '#03040f'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,255,255,${rand(.3, 1)})`; x.beginPath(); x.arc(rand(0, 512), rand(0, 512), rand(.6, 2.2), 0, 7); x.fill(); }
  x.fillStyle = '#3aa0ff'; x.beginPath(); x.arc(380, 400, 120, 0, 7); x.fill(); x.fillStyle = 'rgba(47,210,122,.7)'; x.beginPath(); x.arc(350, 380, 50, 0, 7); x.fill();
  return tex(c);
}
// Amari is alive: his gear, his mood and his crib follow the kid's progress (saved by the Play deck)
function applyAmari() {
  const a = W.OTAI_PLAY && W.OTAI_PLAY.amari ? W.OTAI_PLAY.amari() : { level: 1, gear: {}, mood: 'ok' };
  const L = a.look || { hoodie: 'gold', afro: 'classic', eyes: 'none', neck: 'none', head: 'none', wall: 'warm', posters: {}, furn: {} };
  if (G.gear) { const on = { shades: L.eyes === 'shades', specs: L.eyes === 'specs', stars: L.eyes === 'stars', chain: L.neck === 'chain', ice: L.neck === 'ice', phones: L.head === 'phones', crown: L.head === 'crown' }; Object.entries(G.gear).forEach(([k, g]) => g.visible = !!on[k]); }
  if (G.gear && G.gear.crown) G.gear.crown.position.y = L.afro === 'hightop' ? .9 : .78;
  if (G.hair) Object.entries(G.hair).forEach(([k, g]) => g.visible = k === (L.afro || 'classic'));
  setStage(a.stage || 0, a.kind === 'girl');
  const dn = a.pet; if (dn && G.skinMat) { G.skinMat.color.set(dn.skin); G.irisMats.forEach(m => m.color.set(dn.iris)); if (G.tipMat) G.tipMat.color.set(dn.loaner ? '#e8b33a' : dn.tip); if (G.markMat) G.markMat.color.set(dn.tip); Object.entries(G.marks).forEach(([k, m]) => m.visible = k === dn.mark); }
  const HC = (W.OTAI_PLAY && W.OTAI_PLAY.HOODIES) || {}; if (G.hoodMat && HC[L.hoodie]) { G.hoodMat.color.set(HC[L.hoodie]); G.collarMat.color.set(HC[L.hoodie]).multiplyScalar(.82); }
  const WC = (W.OTAI_PLAY && W.OTAI_PLAY.WALLS) || {}, wm = G.rooms && G.rooms.crib && G.rooms.crib.wallMat;
  if (wm && WC[L.wall] && G.cribWallNow !== L.wall) { G.cribWallNow = L.wall; const old = wm.map; wm.map = wallTex(WC[L.wall][0], WC[L.wall][1]); wm.needsUpdate = true; old && old.dispose && old.dispose(); }
  const X = G.cribX; if (X) {
    Object.entries(X.posters).forEach(([k, m]) => m.visible = !!(L.posters && L.posters[k]));
    Object.entries(X.furn).forEach(([k, m]) => m.visible = !!(L.furn && L.furn[k]));
    X.mess.forEach((m, i) => m.visible = i < (a.mess || 0));
    if (L.posters && L.posters.amari && X.portrait && W.OTAI_PLAY && W.OTAI_PLAY.amariSVG) { const img = new Image(); img.onload = () => { X.portrait.fillStyle = '#160b26'; X.portrait.fillRect(0, 0, 512, 560); X.portrait.drawImage(img, 56, 40, 400, 500); X.posters.amari.material.map.needsUpdate = true; }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(W.OTAI_PLAY.amariSVG('happy', L).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" ')); }
  }
  G.amood = a.mood; const c = G.crib; if (!c) return; const l = a.level;
  c.rec.visible = l >= 2; c.tank.visible = l >= 3; c.neon.visible = l >= 4; c.lamp.visible = l >= 5;
  (c.plants || []).forEach((p, i) => p.visible = i < 2 || l >= 3 + Math.floor(i / 2));
  const art = W.OTAI_PLAY && W.OTAI_PLAY.critterArt ? W.OTAI_PLAY.critterArt() : null;
  G.critter.visible = !!art; G.critPeek.visible = !art && l >= 3;
  if (art) { const img = new Image(), x = G.critCv.getContext('2d'); img.onload = () => { x.clearRect(0, 0, 256, 256); x.drawImage(img, 0, 0, 256, 256); G.critTex.needsUpdate = true; }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ')); }
}
D.addEventListener('otai:amari', () => { if (built) applyAmari(); });
// the growing-up moment in 3D: a white flash, then Amari pops up to his new size
D.addEventListener('otai:evolve', () => {
  if (!built) return; G.popT = 1.2; G.amari.scale.setScalar(.25);
  const f = ui.flash; if (f) { f.style.transition = 'none'; f.style.opacity = .85; requestAnimationFrame(() => { f.style.transition = 'opacity 1.2s ease'; f.style.opacity = 0; setTimeout(() => f.style.transition = '', 1300); }); }
});

function setRoom(k) { room = k; Object.entries(G.rooms).forEach(([n, r]) => r.grp.visible = n === k); G.pick = G.rooms[k].pick; if (G.amari) G.amari.visible = k !== 'map'; /* on the star map the view is the planets; Amari talks from the bubble */ const R = G.rooms[k]; R.enter && R.enter(); }
// the bridge hologram shows how much of the ship you've fixed (each mission fixes one system)
function drawStatus() {
  const P = W.OTAI_PLAY && W.OTAI_PLAY.progress, n = P ? [0, 1, 2, 3, 4, 5].filter(i => P.awarded && P.awarded['m' + i]).length : 0;
  const col = n === 6 ? '#5eead4' : '#e8b33a';
  G.statusSign.material.map = signTexture({ label: n === 6 ? 'SHIP REPAIRED' : 'SHIP STATUS', sub: n + '/6 SYSTEMS FIXED · TAP', color: col }); G.statusSign.material.needsUpdate = true;
  G.orbits && G.orbits.forEach((r, i) => r.material.color.set(i < Math.ceil(n / 2) ? '#5eead4' : '#e8b33a'));
}
D.addEventListener('otai:amari', () => { if (built && G.statusSign) drawStatus(); });
// the arcade's scoreboard shows your real level and XP
function drawScore() {
  const c = G.scoreCv, x = c.getContext('2d'), P = W.OTAI_PLAY; x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 512, 320);
  x.fillStyle = 'rgba(10,5,24,.82)'; x.strokeStyle = '#5eead4'; x.lineWidth = 6; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 500, 308, 26) : x.rect(6, 6, 500, 308); x.fill(); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#5eead4'; x.font = '700 30px monospace'; x.fillText('YOUR SCOREBOARD', 256, 50);
  const lvl = P ? P.level() : 1, xp = P ? P.progress.xp : 0, badges = P ? Object.keys(P.progress.badges || {}).length : 0;
  x.fillStyle = '#f6efdf'; x.font = '700 92px "Anton", Impact, sans-serif'; x.fillText('LEVEL ' + lvl, 256, 140);
  x.fillStyle = '#e8b33a'; x.font = '700 38px monospace'; x.fillText(xp + ' XP · ' + badges + ' BADGES', 256, 220);
  x.fillStyle = '#cfc6e8'; x.font = '26px monospace'; x.fillText('TAP FOR THE PLAY DECK', 256, 275);
  G.scoreTex.needsUpdate = true;
}
/* what the kid buys in the shop shows up here, and so does the mess if they stay away */
function buildCribExtras(crib) {
  const g = crib.grp, X = G.cribX = { posters: {}, furn: {}, mess: [] };
  const face = (o, a, r, y) => { o.position.copy(polar(a, r, y)); o.lookAt(0, y, 0); g.add(o); return o; };
  // the shop: a little gold kiosk with a screen
  const kiosk = face(new THREE.Group(), 225, 3.9, 0);
  mesh(new THREE.CylinderGeometry(.32, .42, 1.0, 24), std({ color: '#241238', metalness: .6, roughness: .35 }), [0, .5, 0], kiosk);
  mesh(new THREE.TorusGeometry(.33, .03, 8, 40), std({ color: '#e8b33a', metalness: .9, roughness: .3 }), [0, 1.0, 0], kiosk).rotation.x = Math.PI / 2;
  const sc = cnv(512, 384), sx = sc.getContext('2d'); sx.fillStyle = '#0c0618'; sx.fillRect(0, 0, 512, 384); sx.strokeStyle = '#e8b33a'; sx.lineWidth = 10; sx.strokeRect(8, 8, 496, 368);
  sx.fillStyle = '#e8b33a'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.font = '150px sans-serif'; sx.fillText('✦', 256, 150); sx.fillStyle = '#f6efdf'; sx.font = '72px Anton, Impact, sans-serif'; sx.fillText('SHOP', 256, 290);
  const scr = mesh(new THREE.PlaneGeometry(.7, .52), basic({ map: tex(sc), toneMapped: false }), [0, 1.35, .05], kiosk); scr.rotation.x = -.2;
  const shopSign = signSprite({ label: 'SHOP', sub: 'FITS · FOOD · CRIB STUFF', color: '#e8b33a' }, 1.5); shopSign.position.set(0, 2.05, 0); kiosk.add(shopSign);
  tapRoom(crib, 'shop', kiosk);
  ST.shop.a = 225; ST.shop.stand = polar(225, 2.6, 0); ST.shop.look = polar(225, 3.9, 1.1);
  // posters on the walls
  const poster = (id, a, draw) => {
    const c = cnv(512, 704), x = c.getContext('2d'); draw(x, 512, 704);
    const m = face(mesh(new THREE.PlaneGeometry(.95, 1.3), basic({ map: tex(c), toneMapped: false })), a, 6.5, 1.95);
    mesh(new THREE.PlaneGeometry(1.02, 1.37), basic({ color: '#e8b33a' }), [0, 0, -.005], m); X.posters[id] = m; m.visible = false;
  };
  poster('planet', 120, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b0f3d'); gr.addColorStop(1, '#3d1f6e'); x.fillStyle = gr; x.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(rand(0, w), rand(0, h), 3, 3); } x.fillStyle = '#e8b33a'; x.beginPath(); x.arc(256, 300, 120, 0, 7); x.fill(); x.strokeStyle = '#5eead4'; x.lineWidth = 14; x.beginPath(); x.ellipse(256, 300, 210, 50, -.3, 0, 7); x.stroke(); x.fillStyle = '#f6efdf'; x.font = '90px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('EXPLORE', 256, 600); });
  poster('turn', 148, (x, w, h) => { x.fillStyle = '#e8b33a'; x.fillRect(0, 0, w, h); x.fillStyle = '#160b26'; x.font = '170px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('OUR', 256, 300); x.fillText('TURN', 256, 480); x.font = '40px monospace'; x.fillText('AI IS FOR US TOO', 256, 600); });
  poster('boom', 212, (x, w, h) => { x.fillStyle = '#ff6bd5'; x.fillRect(0, 0, w, h); x.fillStyle = '#160b26'; x.fillRect(66, 220, 380, 220); x.fillStyle = '#5eead4'; [[160, 330], [352, 330]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, 70, 0, 7); x.fill(); x.fillStyle = '#160b26'; x.beginPath(); x.arc(cx, cy, 26, 0, 7); x.fill(); x.fillStyle = '#5eead4'; }); x.strokeStyle = '#160b26'; x.lineWidth = 14; x.beginPath(); x.moveTo(140, 220); x.lineTo(180, 150); x.lineTo(332, 150); x.lineTo(372, 220); x.stroke(); x.fillStyle = '#160b26'; x.font = '84px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('TURN IT UP', 256, 590); });
  poster('amari', 240, (x, w, h) => { x.fillStyle = '#160b26'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b33a'; x.font = '64px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('AMARI', 256, 640); X.portrait = x; });
  // furniture
  const fur = (id, a, r, build) => { const o = face(new THREE.Group(), a, r, 0); build(o); X.furn[id] = o; o.visible = false; };
  fur('bag', 112, 4.7, o => { mesh(new THREE.SphereGeometry(.6, 28, 18), std({ color: '#ff6b5e', roughness: .95 }), [0, .32, 0], o).scale.set(1, .55, 1); mesh(new THREE.SphereGeometry(.42, 24, 14), std({ color: '#ff8a7a', roughness: .95 }), [0, .52, -.18], o).scale.set(1, .7, .7); });
  fur('lamp', 196, 5.6, o => { mesh(new THREE.CylinderGeometry(.03, .03, 1.7, 10), std({ color: '#e8b33a', metalness: .9, roughness: .3 }), [0, .85, 0], o); mesh(new THREE.CylinderGeometry(.18, .26, .06, 20), std({ color: '#e8b33a', metalness: .9, roughness: .3 }), [0, .03, 0], o); mesh(new THREE.ConeGeometry(.3, .35, 24, 1, true), basic({ color: '#ffd28a', side: THREE.DoubleSide }), [0, 1.75, 0], o); });
  fur('arcade', 252, 5.2, o => { mesh(new THREE.BoxGeometry(.7, 1.4, .55), std({ color: '#160b26', metalness: .5, roughness: .35 }), [0, .7, 0], o); const c = cnv(256, 200), x = c.getContext('2d'); x.fillStyle = '#0c0618'; x.fillRect(0, 0, 256, 200); x.fillStyle = '#5eead4'; x.font = '90px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👾', 128, 90); x.fillStyle = '#e8b33a'; x.font = '28px monospace'; x.fillText('PLAY', 128, 170); const sc2 = mesh(new THREE.PlaneGeometry(.56, .44), basic({ map: tex(c), toneMapped: false }), [0, 1.05, .28], o); sc2.rotation.x = -.15; mesh(new THREE.BoxGeometry(.72, .04, .57), basic({ color: '#5eead4' }), [0, 1.42, 0], o); });
  // string lights along the top of the wall
  const lights = new THREE.Group(); g.add(lights); X.furn.lights = lights; lights.visible = false;
  for (let i = 0; i < 48; i++) { const a = i / 48 * 360, sag = Math.abs(Math.sin(i / 48 * Math.PI * 8)) * .18; mesh(new THREE.SphereGeometry(.05, 10, 8), basic({ color: ['#ffd28a', '#ff6bd5', '#5eead4', '#ffd23f'][i % 4] }), polar(a, 6.45, 2.85 - sag).toArray(), lights); }
  // trash on the floor when nobody's been around: tap a piece to clean it up
  const paper = std({ color: '#efe6d4', roughness: 1 }), sock = std({ color: '#5ea8ff', roughness: 1 }), box = std({ color: '#c99a5a', roughness: 1 });
  [[98, 3.4, 'paper'], [140, 3.6, 'box'], [168, 3.1, 'sock'], [292, 3.4, 'paper'], [312, 3.9, 'sock']].forEach(([a, r, kind]) => {
    const o = face(new THREE.Group(), a, r, 0);
    if (kind === 'paper') { const m = mesh(new THREE.IcosahedronGeometry(.13, 0), paper, [0, .12, 0], o); m.rotation.set(1, 2, 3); mesh(new THREE.IcosahedronGeometry(.09, 0), paper, [.22, .08, .1], o); }
    else if (kind === 'box') { mesh(new THREE.BoxGeometry(.6, .06, .6), box, [0, .03, 0], o).rotation.y = .4; }
    else { const m = mesh(new THREE.CapsuleGeometry(.06, .26, 4, 8), sock, [0, .07, 0], o); m.rotation.z = Math.PI / 2; m.rotation.y = .7; }
    // an invisible bigger target so it's easy to tap on a phone
    mesh(new THREE.SphereGeometry(.38, 8, 6), basic({ transparent: true, opacity: 0, depthWrite: false }), [0, .2, 0], o);
    tapRoom(crib, 'mess', o); X.mess.push(o); o.visible = false;
  });
}
const tapRoom = (room, key, ...ms) => ms.forEach(m => m.traverse(o => { if (o.isMesh || o.isSprite) { o.userData.key = key; room.pick.push(o); } }));
/* Amari's crib: the lounge corner of the ship where he actually lives.
   Couch under one window, records under another, a fish tank, plants. All code-drawn. */
function buildCrib(inn, off = 0) {
  const crib = G.crib = { fish: [], spin: [], sway: [], bubbles: [] };
  const velvet = std({ color: '#5a2a8a', roughness: .95, metalness: 0 }), gold = std({ color: '#e8b33a', metalness: .9, roughness: .3 }), wood = std({ color: '#5b3420', roughness: .8 });
  const place = (a, r, y = 0) => { const g = new THREE.Group(), p = polar(a, r - off, y); g.position.copy(p); g.lookAt(0, y, 0); inn.add(g); return g; };
  // couch under the window between Talk to Amari and Lessons
  const couch = crib.couch = place(30, 7.75);
  mesh(new THREE.BoxGeometry(2.6, .42, .9), velvet, [0, .21, 0], couch);
  const back = mesh(new THREE.BoxGeometry(2.6, .75, .25), velvet, [0, .7, -.36], couch); back.rotation.x = -.12;
  [-1.38, 1.38].forEach(xx => mesh(new THREE.BoxGeometry(.2, .6, .9), velvet, [xx, .3, 0], couch));
  [-.85, 0, .85].forEach((xx, i) => mesh(new THREE.BoxGeometry(.78, .14, .78), std({ color: ['#e8b33a', '#1f7a4a', '#8c2b1b'][i], roughness: .9 }), [xx, .49, .04], couch));
  mesh(new THREE.BoxGeometry(2.64, .04, .04), gold, [0, .43, .45], couch);
  // round rug in front of the couch, kente stripes
  const rc = cnv(256, 256), rx = rc.getContext('2d'); ['#e8b33a', '#140826', '#1f7a4a', '#8c2b1b', '#b892ff', '#e8b33a'].forEach((col, i) => { rx.fillStyle = col; rx.beginPath(); rx.arc(128, 128, 128 - i * 20, 0, 7); rx.fill(); });
  const rug = mesh(new THREE.CircleGeometry(1.1, 40), std({ map: tex(rc), roughness: 1 }), null, inn); const rp = polar(30, 6.55 - off, .012); rug.position.copy(rp); rug.rotation.x = -Math.PI / 2;
  // neon sign over the couch
  const nc = cnv(512, 128), nx = nc.getContext('2d'); nx.font = '700 64px "Caveat", cursive'; nx.textAlign = 'center'; nx.textBaseline = 'middle';
  nx.fillStyle = '#ffc98a'; nx.fillText('Amari’s crib', 256, 64);
  const neon = mesh(new THREE.PlaneGeometry(2.4, .6), basic({ map: tex(nc), transparent: true, depthWrite: false, toneMapped: false }), [0, 2.35, -.35], couch);
  crib.neon = neon; if (!phone) { const nl = new THREE.PointLight('#ffb36b', 4, 5, 2); nl.position.set(0, -.35, .65); neon.add(nl); }
  // record player + crate under the window between Full ship and Talk to Amari
  const rec = crib.rec = place(330, 7.8);
  mesh(new THREE.BoxGeometry(1.5, .8, .7), wood, [0, .4, 0], rec);
  mesh(new THREE.BoxGeometry(1.52, .03, .72), gold, [0, .81, 0], rec);
  const plat = mesh(new THREE.BoxGeometry(.7, .08, .55), std({ color: '#140826', roughness: .5 }), [-.3, .86, 0], rec);
  const vinyl = mesh(new THREE.CylinderGeometry(.24, .24, .015, 40), std({ color: '#0a0a0a', roughness: .3, metalness: .2 }), [-.3, .91, 0], rec); crib.spin.push(vinyl);
  mesh(new THREE.CylinderGeometry(.08, .08, .018, 24), basic({ color: '#e8b33a' }), [0, .002, 0], vinyl);
  const arm = mesh(new THREE.BoxGeometry(.03, .03, .4), gold, [-.05, .93, -.05], rec); arm.rotation.y = .5;
  // crate of records
  const crate = new THREE.Group(); crate.position.set(.45, .82, 0); rec.add(crate);
  ['#e8b33a', '#ff6b5e', '#5eead4', '#b892ff', '#1f7a4a', '#ff6bd5'].forEach((col, i) => { const r = mesh(new THREE.BoxGeometry(.04, .34, .34), std({ color: col, roughness: .6 }), [-.18 + i * .07, .17, 0], crate); r.rotation.z = -.12; });
  // two records hung on the wall above, slowly turning
  [-.55, .55].forEach((xx, i) => { const d = mesh(new THREE.CylinderGeometry(.32, .32, .02, 40), std({ color: '#0a0a0a', roughness: .3 }), [xx, 2.1, -.3], rec); d.rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.11, .11, .022, 24), basic({ color: i ? '#ff6b5e' : '#e8b33a' }), [0, 0, 0], d); crib.spin.push(d); });
  // fish tank under the window between Why we built it and Full ship
  const tank = crib.tank = place(270, 7.75);
  mesh(new THREE.BoxGeometry(1.9, .6, .75), wood, [0, .3, 0], tank);
  mesh(new THREE.BoxGeometry(1.8, 1.0, .65), std({ color: '#2fb6c9', transparent: true, opacity: .28, roughness: .05, metalness: .1, emissive: '#0b4a5a', depthWrite: false }), [0, 1.1, 0], tank);
  mesh(new THREE.BoxGeometry(1.82, .05, .67), gold, [0, 1.62, 0], tank);
  mesh(new THREE.BoxGeometry(1.78, .08, .63), std({ color: '#e9d7a8', roughness: 1 }), [0, .64, 0], tank);
  if (!phone) { const tl = new THREE.PointLight('#5eead4', 4, 4, 2); tl.position.set(0, 1.2, .6); tank.add(tl); }
  ['#ff8a3d', '#ffd23f', '#ff6bd5', '#5eead4', '#ff6b5e'].forEach((col, i) => {
    const f = new THREE.Group(); tank.add(f);
    mesh(new THREE.SphereGeometry(.07, 12, 8), basic({ color: col }), null, f).scale.set(1.5, 1, .7);
    const tail = mesh(new THREE.ConeGeometry(.05, .09, 6), basic({ color: col }), [-.12, 0, 0], f); tail.rotation.z = Math.PI / 2;
    crib.fish.push({ f, ph: i * 1.3, sp: .4 + i * .08, y: .85 + (i % 3) * .18 });
  });
  for (let i = 0; i < 6; i++) { const b = mesh(new THREE.SphereGeometry(.025, 8, 6), basic({ color: '#e9fffb', transparent: true, opacity: .6 }), [.6, .7, 0], tank); crib.bubbles.push({ b, ph: i / 6 }); }
  // seaweed
  for (let i = 0; i < 4; i++) { const w = mesh(new THREE.ConeGeometry(.05, .5, 5), basic({ color: '#1f7a4a' }), [-.7 + i * .45, .9, -.15], tank); crib.sway.push({ m: w, ph: i }); }
  // plants
  const plant = (a, r, scale) => {
    const p = place(a, r); p.scale.setScalar(scale); (crib.plants = crib.plants || []).push(p);
    mesh(new THREE.CylinderGeometry(.28, .2, .45, 16), std({ color: '#c4672e', roughness: .9 }), [0, .22, 0], p);
    mesh(new THREE.TorusGeometry(.27, .025, 6, 24), gold, [0, .44, 0], p).rotation.x = Math.PI / 2;
    const leaves = new THREE.Group(); leaves.position.y = .45; p.add(leaves);
    for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(.2, 10, 8), std({ color: i % 2 ? '#2f9e5b' : '#1f7a4a', roughness: .8 }), null, leaves); const t = i / 7 * Math.PI * 2; l.position.set(Math.cos(t) * .18, .25 + (i % 3) * .2, Math.sin(t) * .18); l.scale.set(.7, 1.6, .5); l.rotation.z = Math.cos(t) * .5; l.rotation.x = Math.sin(t) * .5; }
    crib.sway.push({ m: leaves, ph: a });
  };
  plant(14, 7.9, 1.1); plant(46, 7.9, 1.0); plant(90, 7.6, 1.3); plant(150, 7.6, 1.1); plant(210, 7.6, 1.2); plant(318, 7.9, .9);
}
function tickCrib(dt, t) {
  const c = G.crib; if (!c) return;
  c.spin.forEach((d, i) => { if (i === 0) d.rotation.y += dt * 3.5; else d.rotation.y += dt * .6; });
  c.fish.forEach(o => { const a = t * o.sp + o.ph; o.f.position.set(Math.sin(a) * .7, o.y + Math.sin(a * 2.3) * .05, Math.cos(a * .8) * .15); o.f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; });
  c.bubbles.forEach(o => { const k = (t * .35 + o.ph) % 1; o.b.position.set(.6 + Math.sin(k * 9) * .03, .7 + k * .85, .1); o.b.material.opacity = .6 * (1 - k); });
  c.sway.forEach(o => { o.m.rotation.z = Math.sin(t * 1.2 + o.ph) * .06; });
}
function signSprite(st, width) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), basic({ map: signTexture(st), transparent: true, depthWrite: false, toneMapped: false }));
  m.userData.billboard = true; return m;
}

/* ------------------------------------------------------------ the galaxy: a star map you fly around, and planets you land on
   Each planet is one AI skill. Prompt Reef is open first. The rest show on the map so the galaxy feels big. */
const PLANETS = [
  { k: 'reef', a: 3, r: 10.5, y: -.1, s: 1.35, label: 'PROMPT REEF', skill: 'Talking to AI so it gets you', c: ['#0e6f7a', '#2fd2c4', '#ff8a7a'], ring: false },
  { k: 'swamp', a: -15, r: 14, y: 1.6, s: 1.3, label: 'DEEPFAKE SWAMP', skill: 'Spotting fakes', c: ['#173d1f', '#4fa35a', '#c6e86a'], ring: false },
  { k: 'desert', a: 14, r: 17.5, y: 4.2, s: 1.6, label: 'HALLUCINATION DESERT', skill: 'Catching made-up facts', c: ['#7a3d12', '#e8913a', '#ffd9a0'], ring: false },
  { k: 'nebula', a: -12, r: 21, y: 7.2, s: 1.3, label: 'SCAM NEBULA', skill: 'Staying safe', c: ['#3b1250', '#b84fd6', '#ff6bd5'], ring: false },
  { k: 'moon', a: 11, r: 24.5, y: 10, s: 1.25, label: 'BUILDER MOON', skill: 'Building real things', c: ['#2a3550', '#7a8aa8', '#cfd8ea'], ring: false },
  { k: 'rings', a: -3, r: 29, y: 13.2, s: 1.6, label: 'HUSTLE RINGS', skill: 'Real money skills', c: ['#5a3a08', '#e8b33a', '#fff0b0'], ring: true }
];
function planetTex(cols, seed) {
  const w = 512, h = 256, c = cnv(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data, n = makeNoise(seed), n2 = makeNoise(seed + 11);
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = hex(cols[0]), B = hex(cols[1]), C = hex(cols[2]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w * 6, v = j / h * 3, e = n(u, v) * .6 + n(u * 2.3, v * 2.3) * .4, band = .5 + .5 * Math.sin(j / h * 18 + n2(u, v) * 4);
    const t = Math.min(1, Math.max(0, e * .8 + band * .3)), k = (j * w + i) * 4;
    const mix = t < .6 ? [0, 1, 2].map(q => A[q] + (B[q] - A[q]) * t / .6) : [0, 1, 2].map(q => B[q] + (C[q] - B[q]) * (t - .6) / .4);
    d[k] = mix[0]; d[k + 1] = mix[1]; d[k + 2] = mix[2]; d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); return tex(c);
}
function markTex(ch, bg, fg) {
  const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#160b26'; x.stroke(); x.fillStyle = fg; x.font = 'bold 76px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 70); return tex(c);
}
function buildGalaxy(inn) {
  const light = (grp, color, power, pos) => { if (phone && power < 10) return; const l = new THREE.PointLight(color, power, 40, 1.4); l.position.set(...pos); grp.add(l); };
  /* ---------- the map: you sit in the cockpit, planets hang all around you */
  const grp = new THREE.Group(); grp.visible = false; inn.add(grp);
  const map = G.rooms.map = { grp, pick: [], R: 2, entry: new THREE.Vector3(0, 0, .4), bound: p => { const r = Math.hypot(p.x, p.z); if (r > .6) { p.x *= .6 / r; p.z *= .6 / r; } } };
  const deck = mesh(new THREE.CircleGeometry(1.6, 48), std({ color: '#160b26', metalness: .6, roughness: .4 }), [0, 0, 0], grp); deck.rotation.x = -Math.PI / 2;
  mesh(new THREE.TorusGeometry(1.6, .04, 8, 80), basic({ color: '#e8b33a' }), [0, .02, 0], grp).rotation.x = Math.PI / 2;
  // a thin glowing orbit line through every planet
  // a dotted flight path from planet to planet, deeper into space
  const route = PLANETS.map(p => polar(p.a, p.r, p.y + 1.5)), rPts = [];
  for (let i = 0; i < route.length - 1; i++) for (let q = 0; q < 14; q++) rPts.push(route[i].clone().lerp(route[i + 1], q / 14));
  const dots = new THREE.Points(new THREE.BufferGeometry().setFromPoints(rPts), new THREE.PointsMaterial({ color: '#5eead4', size: .12, transparent: true, opacity: .7, depthWrite: false })); grp.add(dots); G.mapDots = dots;
  G.map = { planets: {} };
  PLANETS.forEach((p, i) => {
    const o = new THREE.Group(); o.position.copy(polar(p.a, p.r, p.y + 1.5)); grp.add(o);
    const ball = mesh(new THREE.SphereGeometry(p.s, 40, 24), std({ map: planetTex(p.c, 30 + i * 7), roughness: .9, metalness: 0, emissive: p.c[1], emissiveIntensity: .12 }), null, o);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,255,0)', p.c[1] + '66'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(p.s * 3.4); o.add(glow);
    if (p.ring) { const rg = mesh(new THREE.TorusGeometry(p.s * 1.6, p.s * .12, 4, 80), basic({ color: '#ffd76a', transparent: true, opacity: .55 }), null, o); rg.rotation.x = 1.2; }
    if (p.k === 'reef') [0, 1, 2].forEach(q => { const isl = mesh(new THREE.SphereGeometry(p.s * .22, 12, 8), std({ color: '#ff8a7a' }), null, ball); isl.position.setFromSphericalCoords(p.s * .97, 1 + q * .5, q * 2); isl.scale.set(1, .4, 1); });
    const sign = signSprite({ label: p.label, sub: '', color: p.k === 'reef' ? '#5eead4' : '#b8a7d8' }, 3.2 * Math.max(1, p.r / 12)); sign.position.set(0, p.s + .9 * Math.max(1, p.r / 12), 0); o.add(sign);
    const lock = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex(p.k === 'reef' ? '▶' : '🔒', p.k === 'reef' ? '#5eead4' : '#3a2a56', '#160b26'), transparent: true, depthWrite: false })); lock.scale.setScalar(.75 * Math.max(1, p.r / 12)); lock.position.set(p.s * .9, -p.s * .7, p.s * .5); o.add(lock);
    [ball, sign, lock].forEach(m => { m.userData.key = 'planet-' + p.k; map.pick.push(m); });
    G.map.planets[p.k] = { o, ball, sign, lock, p };
  });
  map.enter = () => { refreshMap(); };
  map.tick = (dt, t) => {
    Object.values(G.map.planets).forEach(({ o, ball, lock }, i) => { ball.rotation.y += dt * (.08 + i * .01); o.position.y += Math.sin(t * .6 + i) * .0015; lock.position.y = -o.userData.s * .7 + Math.sin(t * 2 + i) * .06; });
  };
  Object.values(G.map.planets).forEach(({ o, p }) => o.userData.s = p.s);

  /* ---------- Prompt Reef: a coral island in a glowing sea, four locals who need help */
  const rg = new THREE.Group(); rg.visible = false; inn.add(rg);
  const RR = 15, reef = G.rooms.reef = { grp: rg, pick: [], R: RR, entry: new THREE.Vector3(0, 0, 9.5), bound: p => { const r = Math.hypot(p.x, p.z), lim = RR - 1.6; if (r > lim) { p.x *= lim / r; p.z *= lim / r; } } };
  const sc = cnv(1024, 1024), sx = sc.getContext('2d'), sg = sx.createRadialGradient(512, 512, 60, 512, 512, 512);
  sg.addColorStop(0, '#f6d9a8'); sg.addColorStop(.7, '#e8b98a'); sg.addColorStop(.93, '#d79a74'); sg.addColorStop(1, '#3fb8b0'); sx.fillStyle = sg; sx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { const a = Math.random() * 6.283, r = Math.random() * 470; sx.fillStyle = ['rgba(255,138,122,.35)', 'rgba(255,255,255,.25)', 'rgba(180,120,90,.25)', 'rgba(94,234,212,.25)'][i % 4]; sx.beginPath(); sx.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 2 + Math.random() * 5, 0, 6.283); sx.fill(); }
  const ground = mesh(new THREE.CircleGeometry(RR, 96), std({ map: tex(sc), roughness: 1 }), null, rg); ground.rotation.x = -Math.PI / 2; ground.userData.floor = true; reef.pick.push(ground);
  const sea = mesh(new THREE.RingGeometry(RR - .3, 90, 96, 1), std({ color: '#11a6a8', roughness: .15, metalness: .3, emissive: '#0a5d66', emissiveIntensity: .5, transparent: true, opacity: .92 }), [0, -.05, 0], rg); sea.rotation.x = -Math.PI / 2;
  light(rg, '#9ff5ea', 30, [0, 9, 0]); light(rg, '#ff9a7a', 14, [-8, 4, -6]); light(rg, '#7ab8ff', 14, [8, 4, 4]);
  // a big ringed moon in the sky over the reef
  const moon = mesh(new THREE.SphereGeometry(18, 40, 24), std({ map: planetTex(['#3b1250', '#7a4fd0', '#ffb3e6'], 99), roughness: 1, emissive: '#5a2a8a', emissiveIntensity: .35 }), [-40, 34, -70], rg);
  mesh(new THREE.TorusGeometry(28, 2.2, 4, 90), basic({ color: '#ffd76a', transparent: true, opacity: .4 }), null, moon).rotation.x = 1.25;
  // coral, kelp and glowing jellyfish
  const coralCols = ['#ff6b5e', '#ff8a7a', '#ffb36b', '#b892ff', '#ff6bd5', '#5eead4'];
  reef.kelp = []; reef.jelly = [];
  for (let i = 0; i < (phone ? 34 : 54); i++) {
    const a = Math.random() * 360, r = 4 + Math.random() * (RR - 5.5), p = polar(a, r);
    if (Math.hypot(p.x, p.z - 9.5) < 3 || Math.abs(p.x) < 1.2 && p.z > -12) continue; // keep the landing pad and the main path clear
    const g = new THREE.Group(); g.position.copy(p); rg.add(g); const col = coralCols[i % coralCols.length], m = std({ color: col, roughness: .7, emissive: col, emissiveIntensity: .12 });
    if (i % 3 === 0) { for (let b = 0; b < 4; b++) { const br = mesh(new THREE.CapsuleGeometry(.07, .6 + Math.random() * .6, 4, 8), m, [Math.cos(b * 1.6) * .18, .5, Math.sin(b * 1.6) * .18], g); br.rotation.set(Math.cos(b * 1.6) * .5, 0, Math.sin(b * 1.6) * .5); } }
    else if (i % 3 === 1) { mesh(new THREE.SphereGeometry(.35 + Math.random() * .3, 16, 12), m, [0, .25, 0], g).scale.set(1, .7, 1); }
    else { const k = mesh(new THREE.CapsuleGeometry(.05, 1.6 + Math.random() * 1.4, 4, 8), std({ color: '#2fd27a', roughness: .8 }), [0, 1.1, 0], g); reef.kelp.push(g); g.userData.ph = Math.random() * 6; }
  }
  for (let i = 0; i < 10; i++) { const j = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,240,255,1)', 'rgba(255,107,213,.45)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); j.scale.setScalar(.7); j.position.copy(polar(i * 36 + 10, 5 + (i % 3) * 3, 2.4 + (i % 4) * .5)); rg.add(j); reef.jelly.push(j); }
  // our ship, parked on the sand
  const saucer = new THREE.Group(); saucer.position.set(0, 0, 12.2); rg.add(saucer);
  mesh(new THREE.SphereGeometry(2.2, 40, 16), std({ color: '#2a1a46', metalness: .7, roughness: .3 }), [0, .7, 0], saucer).scale.set(1, .22, 1);
  mesh(new THREE.TorusGeometry(2.1, .08, 8, 60), basic({ color: '#e8b33a' }), [0, .72, 0], saucer).rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(.9, 30, 16, 0, 6.283, 0, 1.57), std({ color: '#9ff5ea', transparent: true, opacity: .5, metalness: .2, roughness: .1 }), [0, .9, 0], saucer);
  const back = signSprite({ label: 'FLY BACK', sub: 'TAP THE SHIP', color: '#e8b33a' }, 2.4); back.position.set(0, 2.5, 0); saucer.add(back);
  saucer.traverse(o => { if (o.isMesh) { o.userData.key = 'reef-ship'; reef.pick.push(o); } });
  // the welcome sign keeps score
  G.reefSign = signSprite({ label: 'PROMPT REEF', sub: 'HELP THE LOCALS · 0/4', color: '#5eead4' }, 3.4); G.reefSign.position.set(0, 3.1, 5.5); rg.add(G.reefSign);
  // the lighthouse (its beacon comes on when you fix it)
  const lh = new THREE.Group(); lh.position.copy(polar(28, 12.2)); rg.add(lh);
  mesh(new THREE.CylinderGeometry(.55, .85, 4.2, 20), std({ color: '#f6efdf', roughness: .6 }), [0, 2.1, 0], lh);
  [1.2, 2.6].forEach(y => mesh(new THREE.CylinderGeometry(.62, .7, .35, 20), std({ color: '#ff6b5e', roughness: .6 }), [0, y, 0], lh));
  mesh(new THREE.CylinderGeometry(.5, .5, .6, 16), std({ color: '#160b26', transparent: true, opacity: .6 }), [0, 4.5, 0], lh);
  G.beacon = mesh(new THREE.SphereGeometry(.28, 16, 12), basic({ color: '#3a3050' }), [0, 4.5, 0], lh);
  G.beaconGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,250,210,1)', 'rgba(255,215,106,.5)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); G.beaconGlow.scale.setScalar(4); G.beaconGlow.position.set(0, 4.5, 0); G.beaconGlow.visible = false; lh.add(G.beaconGlow);
  mesh(new THREE.ConeGeometry(.6, .7, 16), std({ color: '#ff6b5e' }), [0, 5.15, 0], lh);
  // the four locals
  G.locals = {};
  const LOCALS = [
    { k: 'coral', a: -38, r: 6.5, col: '#ff8a7a', hat: 'chef' },
    { k: 'shellby', a: 62, r: 7.2, col: '#7ec46a', hat: 'shell' },
    { k: 'pinch', a: -100, r: 8.5, col: '#ff6b5e', hat: 'claws' },
    { k: 'luma', a: 22, r: 10.4, col: '#b892ff', hat: 'cap' }
  ];
  LOCALS.forEach(L => {
    const o = new THREE.Group(); o.position.copy(polar(L.a, L.r)); o.lookAt(0, 0, 9); rg.add(o);
    const bm = std({ color: L.col, roughness: .55, emissive: L.col, emissiveIntensity: .1 });
    mesh(new THREE.SphereGeometry(.45, 28, 18), bm, [0, .55, 0], o).scale.set(1, 1.1, .95);
    if (L.hat === 'shell') { const sh = mesh(new THREE.SphereGeometry(.55, 24, 12, 0, 6.283, 0, 1.4), std({ color: '#5a3a1a', roughness: .8 }), [0, .62, -.08], o); sh.scale.set(1.05, .85, 1.05); }
    if (L.hat === 'claws') [-1, 1].forEach(sx => { const cl = mesh(new THREE.SphereGeometry(.18, 14, 10), bm, [sx * .55, .75, .15], o); cl.scale.set(1, .6, .8); });
    if (L.hat === 'chef') { mesh(new THREE.CylinderGeometry(.22, .26, .32, 16), std({ color: '#ffffff' }), [0, 1.15, 0], o); mesh(new THREE.SphereGeometry(.3, 16, 10), std({ color: '#ffffff' }), [0, 1.35, 0], o); }
    if (L.hat === 'cap') mesh(new THREE.CylinderGeometry(.28, .3, .14, 16), std({ color: '#160b26' }), [0, 1.08, 0], o);
    [-1, 1].forEach(sx => { mesh(new THREE.SphereGeometry(.11, 14, 10), basic({ color: '#fbf6ec' }), [sx * .16, .72, .38], o); mesh(new THREE.SphereGeometry(.055, 10, 8), basic({ color: '#0b0705' }), [sx * .16, .72, .48], o); });
    const mk = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex('!', '#ffd76a', '#160b26'), transparent: true, depthWrite: false })); mk.scale.setScalar(.6); mk.position.set(0, 1.85, 0); o.add(mk);
    o.traverse(m => { if (m.isMesh || m.isSprite) { m.userData.key = 'npc-' + L.k; reef.pick.push(m); } });
    G.locals[L.k] = { o, mk, L, done: false };
  });
  reef.enter = () => refreshReef();
  reef.tick = (dt, t) => {
    reef.kelp.forEach(g => g.rotation.z = Math.sin(t * 1.3 + g.userData.ph) * .12);
    reef.jelly.forEach((j, i) => j.position.y = 2.6 + Math.sin(t * .9 + i) * .5);
    Object.values(G.locals).forEach(({ o, mk }, i) => { mk.position.y = 1.85 + Math.sin(t * 3 + i) * .1; o.position.y = Math.abs(Math.sin(t * 2 + i)) * .04; });
    sea.material.emissiveIntensity = .45 + Math.sin(t * .8) * .1;
    if (G.beaconGlow.visible) G.beaconGlow.material.rotation += dt;
    followAmari(.9, 1.2);
  };
}
// Amari floats beside you out in the world
function followAmari(side, back, ahead = 2.2, up = 0) {
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  const want = new THREE.Vector3(cam.pos.x + fx * ahead + rx * side, up, cam.pos.z + fz * ahead + rz * side);
  if (G.aTarget.distanceTo(want) > back) G.aTarget.copy(want);
}
function reefState() { return W.OTAI_PLAY && W.OTAI_PLAY.reef ? W.OTAI_PLAY.reef() : { done: {}, cleared: false }; }
function refreshReef() {
  const s = reefState(), n = Object.keys(G.locals).filter(k => s.done[k]).length;
  Object.entries(G.locals).forEach(([k, l]) => { l.done = !!s.done[k]; l.mk.material.map = markTex(l.done ? '✓' : '!', l.done ? '#5eead4' : '#ffd76a', '#160b26'); l.mk.material.needsUpdate = true; });
  G.reefSign.material.map = signTexture({ label: s.cleared ? 'PROMPT REEF ✓' : 'PROMPT REEF', sub: s.cleared ? 'RESTORED · NEXT PLANET SOON' : 'HELP THE LOCALS · ' + n + '/4', color: '#5eead4' }); G.reefSign.material.needsUpdate = true;
  const lit = !!s.done.luma; G.beacon.material.color.set(lit ? '#fff6c8' : '#3a3050'); G.beaconGlow.visible = lit;
  drawTrip();
}
function refreshMap() {
  const s = reefState();
  Object.values(G.map.planets).forEach(({ sign, lock, p }) => {
    const open = p.k === 'reef', next = p.k === 'swamp' && s.cleared;
    sign.material.map = signTexture({ label: p.label, sub: open ? (s.cleared ? 'RESTORED ✓ · REPLAY' : 'OPEN · TAP TO FLY') : next ? 'NEXT STOP · COMING SOON' : 'LOCKED', color: open ? '#5eead4' : next ? '#ffd76a' : '#b8a7d8' }); sign.material.needsUpdate = true;
    lock.material.map = markTex(open ? (s.cleared ? '✓' : '▶') : '🔒', open ? '#5eead4' : next ? '#ffd76a' : '#3a2a56', '#160b26'); lock.material.needsUpdate = true;
  });
  drawTrip();
}
// a chip at the top while you're out in the galaxy
function drawTrip() {
  let el = D.getElementById('ship-trip');
  if (!el) { el = D.createElement('div'); el.id = 'ship-trip'; ui.root.appendChild(el); }
  if (room === 'reef') { const s = reefState(), n = Object.keys(G.locals || {}).filter(k => s.done[k]).length; el.innerHTML = `<b>🪸 Prompt Reef</b><span>${s.cleared ? 'Restored ✓' : n + ' of 4 locals helped'}</span><button type="button" data-fly="map">🚀 Fly back</button>`; el.hidden = false; }
  else if (room === 'map') { el.innerHTML = `<b>🌌 The galaxy</b><span>Drag to look around. Tap a planet to fly.</span><button type="button" data-fly="home">🏠 Go home</button>`; el.hidden = false; }
  else el.hidden = true;
  el.querySelectorAll('[data-fly]').forEach(b => b.onclick = () => { if (W.OTAI_SOUND) W.OTAI_SOUND.sfx('tap'); b.dataset.fly === 'map' ? flyTo('map') : goTab('home'); });
}
// flying: a white flash, a whoosh, and you're there
function flyTo(where, then) {
  if (cam.mode !== 'in') return; if (chatOpen) closeChat(true); if (panelOpen) closePanel(true);
  cam.path = []; keys.clear(); stopTalk();
  const f = ui.flash; f.style.transition = 'opacity .35s ease'; f.style.opacity = 1; if (W.OTAI_SOUND) W.OTAI_SOUND.sfx('beam');
  setTimeout(() => {
    setRoom(where); const e = G.rooms[where].entry;
    if (where === 'map') { try { localStorage.setItem('otai-galaxy-seen', '1'); } catch (er) { } }
    cam.pos.set(e.x, 1.55, e.z); cam.yaw = 0; cam.pitch = where === 'map' ? .22 : -.08; cam.faceYaw = null;
    G.amari.position.set(e.x + 1.2, 0, e.z - 2); G.aTarget.copy(G.amari.position);
    tab = where === 'crib' ? 'home' : 'galaxy'; markDock(); drawTrip();
    requestAnimationFrame(() => { f.style.transition = 'opacity .9s ease'; f.style.opacity = 0; setTimeout(() => f.style.transition = '', 1000); });
    if (then) then();
    else if (where === 'map') quip(reefState().cleared ? 'Prompt Reef is saved! The next planet opens soon. Wanna visit the reef again?' : 'This is the galaxy. Every planet is a skill. Prompt Reef first: the locals need us!');
    else if (where === 'reef') quip(reefState().cleared ? 'The reef looks so good now. The locals still love seeing us.' : 'Prompt Reef! Everybody here talks to AI, but it keeps getting them wrong. Let’s help. Tap anyone with a !');
  }, reduced ? 0 : 380);
}
function tapPlanet(k) {
  if (k === 'reef') { flyTo('reef'); return; }
  const p = PLANETS.find(x => x.k === k); quip(k === 'swamp' && reefState().cleared ? p.label.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) + ' is next. It opens soon, and my Prompt Power will help there.' : 'That’s ' + p.label.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) + ': ' + p.skill.toLowerCase() + '. Locked for now. Prompt Reef first!');
  if (W.OTAI_SOUND) W.OTAI_SOUND.sfx('wrong');
}
function tapLocal(k) {
  const l = G.locals[k]; if (!l) return;
  const p = l.o.position, d = new THREE.Vector3(cam.pos.x - p.x, 0, cam.pos.z - p.z); d.setLength(2.2); const dest = p.clone().add(d); bound(dest);
  walkTo(dest, yawTo(dest, new THREE.Vector3(p.x, 1.2, p.z)), () => { cam.pitch = -.12; if (W.OTAI_REEF) W.OTAI_REEF.talk(k, () => refreshReef()); });
}

/* ------------------------------------------------------------ Amari */
function buildAmari() {
  const A = G.amari = new THREE.Group(); A.position.set(0, 0, 2.2); A.scale.setScalar(.75); G.inn.add(A);
  const rig = G.aRig = new THREE.Group(); A.add(rig);
  const skin = G.skinMat = std({ color: '#6b412b', roughness: .5, metalness: 0, emissive: '#2a140a', emissiveIntensity: .35 }); G.irisMats = [];
  const hair = std({ color: '#140d09', roughness: 1, metalness: 0 });
  const gold = G.hoodMat = std({ color: '#e8b33a', roughness: .55, metalness: .15 });
  // hover pad + glow
  mesh(new THREE.TorusGeometry(.34, .05, 10, 40), basic({ color: '#5eead4' }), [0, .22, 0], rig).rotation.x = Math.PI / 2;
  const hv = mesh(new THREE.CircleGeometry(.6, 32), basic({ map: glowTex('rgba(200,255,248,.9)', 'rgba(94,234,212,.35)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), [0, .03, 0], A); hv.rotation.x = -Math.PI / 2; G.aGlow = hv;
  // body: a gold hoodie, OUR TURN patch
  // baby proportions: little round body, big head, big eyes
  const body = G.aBody = mesh(new THREE.SphereGeometry(.3, 32, 20), gold, [0, .52, 0], rig); body.scale.set(1, .92, .9);
  // her body: an A-line hoodie dress, same gold, same fits
  const dressPts = [[0, -.3], [.36, -.3], [.33, -.2], [.27, -.04], [.22, .12], [.2, .22], [.13, .3], [0, .32]].map(([x, y]) => new THREE.Vector2(x, y));
  G.aBodyG = mesh(new THREE.LatheGeometry(dressPts, 36), gold, [0, .52, 0], rig); G.aBodyG.visible = false;
  G.aHem = mesh(new THREE.TorusGeometry(.355, .022, 8, 48), basic({ color: '#ffd76a' }), [0, .25, 0], rig); G.aHem.rotation.x = Math.PI / 2; G.aHem.visible = false;
  const patch = mesh(new THREE.PlaneGeometry(.26, .13), basic({ map: patchTexture(), toneMapped: true }), [0, .54, .275], rig); patch.scale.setScalar(.8);
  patch.material.color.set('#ffffff');
  G.collarMat = std({ color: '#c99520', roughness: .6 }); G.patch = patch;
  G.aCollar = mesh(new THREE.TorusGeometry(.17, .045, 10, 30), G.collarMat, [0, .77, 0], rig); G.aCollar.rotation.x = Math.PI / 2; // hood collar
  // arms
  const armG = new THREE.CapsuleGeometry(.07, .14, 6, 12);
  G.armL = new THREE.Group(); G.armL.position.set(-.27, .64, 0); rig.add(G.armL); mesh(armG, gold, [0, -.1, 0], G.armL); mesh(new THREE.SphereGeometry(.08, 14, 10), skin, [0, -.24, 0], G.armL); G.armL.rotation.z = -.35;
  G.armR = new THREE.Group(); G.armR.position.set(.27, .64, 0); rig.add(G.armR); mesh(armG, gold, [0, -.1, 0], G.armR); mesh(new THREE.SphereGeometry(.08, 14, 10), skin, [0, -.24, 0], G.armR); G.armR.rotation.z = .35;
  // head
  const head = G.aHead = new THREE.Group(); head.position.set(0, 1.12, 0); head.scale.setScalar(1.18); rig.add(head);
  mesh(new THREE.SphereGeometry(.4, 40, 28), skin, null, head).scale.set(1, .96, .94);
  // afro: lots of little curls on a big round shell, leaving the face open
  const curls = phone ? 140 : 260, cg = new THREE.IcosahedronGeometry(.1, 1), afro = new THREE.InstancedMesh(cg, hair, curls), o = new THREE.Object3D(), c = new THREE.Vector3(0, .17, -.06);
  let k = 0, guard = 0;
  while (k < curls && guard++ < 5000) {
    const d = new THREE.Vector3(rand(-1, 1), rand(-.55, 1), rand(-1, 1)); if (d.lengthSq() > 1 || d.lengthSq() < .05) continue; d.normalize();
    if (d.z > .2 && d.y < .58) continue; // keep the face clear
    if (d.y < -.15 && d.z > -.2) continue;
    const r = rand(.5, .56); o.position.copy(c).addScaledVector(d, r); o.scale.setScalar(rand(.85, 1.35)); o.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3)); o.updateMatrix(); afro.setMatrixAt(k++, o.matrix);
  }
  afro.count = k; const classic = new THREE.Group(); head.add(classic); classic.add(afro);
  mesh(new THREE.SphereGeometry(.46, 28, 20), hair, [0, .2, -.14], classic).scale.set(1, .95, .9); // fills the gaps between curls
  // other hairstyles from the shop
  G.hair = { classic };
  const ht = G.hair.hightop = new THREE.Group(); head.add(ht);
  mesh(new THREE.CylinderGeometry(.44, .42, .62, 32), hair, [0, .5, -.08], ht); mesh(new THREE.SphereGeometry(.44, 28, 16), hair, [0, .12, -.12], ht).scale.set(1, .8, .95);
  const pf = G.hair.puffs = new THREE.Group(); head.add(pf);
  mesh(new THREE.SphereGeometry(.43, 28, 18), hair, [0, .12, -.1], pf).scale.set(1, .78, .95); [-1, 1].forEach(sx => mesh(new THREE.SphereGeometry(.27, 24, 16), hair, [sx * .42, .46, -.06], pf));
  const fh = G.hair.frohawk = new THREE.Group(); head.add(fh);
  mesh(new THREE.SphereGeometry(.42, 28, 18), hair, [0, .1, -.1], fh).scale.set(.92, .74, .95);
  for (let i = 0; i < 6; i++) { const t = i / 5; mesh(new THREE.SphereGeometry(.17 - t * .03, 16, 12), hair, [0, .42 + Math.sin(t * Math.PI) * .2, .18 - t * .62], fh); }
  ['hightop', 'puffs', 'frohawk'].forEach(k => G.hair[k].visible = false);
  // little antennae poking out the top of the afro
  [-1, 1].forEach(s => {
    const an = new THREE.Group(); an.position.set(s * .2, .62, -.05); an.rotation.z = -s * .35; head.add(an);
    mesh(new THREE.CylinderGeometry(.012, .016, .26, 6), std({ color: '#2b1a12' }), [0, .13, 0], an);
    G.tipMat = G.tipMat || basic({ color: '#e8b33a' }); mesh(new THREE.SphereGeometry(.04, 12, 8), G.tipMat, [0, .28, 0], an);
  });
  // three eyes
  G.eyes = [];
  const eye = (x, y, r, z) => {
    const e = new THREE.Group(); e.position.set(x, y, z); head.add(e);
    mesh(new THREE.SphereGeometry(r, 24, 16), basic({ color: '#fbf6ec' }), null, e).scale.set(1, 1.08, .55);
    const im = basic({ color: '#d99a3a' }); G.irisMats.push(im); mesh(new THREE.SphereGeometry(r * .78, 20, 14), im, [0, -r * .06, r * .26], e).scale.set(1, 1.05, .5);
    mesh(new THREE.SphereGeometry(r * .56, 16, 12), basic({ color: '#0b0705' }), [0, -r * .06, r * .4], e).scale.set(1, 1.05, .5);
    mesh(new THREE.SphereGeometry(r * .2, 10, 8), basic({ color: '#ffffff' }), [r * .24, r * .2, r * .56], e);
    mesh(new THREE.SphereGeometry(r * .09, 8, 6), basic({ color: '#ffffff' }), [-r * .2, -r * .26, r * .55], e);
    e.rotation.set(-y * 1.4, x * 1.4, 0); G.eyes.push(e); return e;
  };
  eye(-.165, 0, .118, .32); eye(.165, 0, .118, .32); eye(0, .21, .112, .34);
  // his drip: unlocks as the kid levels up, toggled in the crib
  const ink = std({ color: '#0b0705', roughness: .25, metalness: .6 }), shine = std({ color: '#e8b33a', roughness: .25, metalness: .95 });
  G.gear = {};
  const sh = G.gear.shades = new THREE.Group(); head.add(sh);
  [-.16, .16].forEach(x => mesh(new THREE.BoxGeometry(.21, .12, .04), ink, [x, .02, .43], sh));
  mesh(new THREE.BoxGeometry(.12, .025, .03), ink, [0, .05, .43], sh);
  const ph = G.gear.phones = new THREE.Group(); head.add(ph);
  mesh(new THREE.TorusGeometry(.63, .035, 8, 30, Math.PI), std({ color: '#ff6b5e', roughness: .5 }), [0, .12, -.02], ph);
  [-1, 1].forEach(sx => mesh(new THREE.CylinderGeometry(.13, .13, .09, 20), std({ color: '#ff6b5e', roughness: .5 }), [sx * .6, .1, -.02], ph).rotation.z = Math.PI / 2);
  const ch = G.gear.chain = new THREE.Group(); rig.add(ch);
  mesh(new THREE.TorusGeometry(.2, .02, 8, 40), shine, [0, .74, .05], ch).rotation.x = Math.PI / 2 - .5;
  mesh(new THREE.CylinderGeometry(.05, .05, .02, 20), shine, [0, .63, .26], ch).rotation.x = Math.PI / 2;
  const sp = G.gear.specs = new THREE.Group(); head.add(sp);
  [-.16, .16].forEach(x => mesh(new THREE.TorusGeometry(.1, .012, 8, 30), shine, [x, .02, .44], sp)); mesh(new THREE.BoxGeometry(.1, .015, .015), shine, [0, .03, .44], sp);
  const stp = G.gear.stars = new THREE.Group(); head.add(stp);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .055 : .13; i ? star.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
  [-.16, .16].forEach(x => mesh(new THREE.ShapeGeometry(star), basic({ color: '#ff6bd5', side: THREE.DoubleSide }), [x, .02, .445], stp)); mesh(new THREE.BoxGeometry(.1, .015, .015), ink, [0, .03, .44], stp);
  const ice = G.gear.ice = new THREE.Group(); rig.add(ice); const iceMat = std({ color: '#e6f7ff', roughness: .1, metalness: .9, emissive: '#5a7a8a', emissiveIntensity: .4 });
  mesh(new THREE.TorusGeometry(.21, .024, 8, 40), iceMat, [0, .74, .05], ice).rotation.x = Math.PI / 2 - .5; mesh(new THREE.OctahedronGeometry(.07, 0), iceMat, [0, .61, .27], ice);
  const cr = G.gear.crown = new THREE.Group(); cr.position.set(0, .78, -.06); head.add(cr);
  mesh(new THREE.CylinderGeometry(.2, .22, .1, 20, 1, true), shine, [0, 0, 0], cr);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(new THREE.ConeGeometry(.04, .12, 6), shine, [Math.cos(a) * .2, .1, Math.sin(a) * .2], cr); }
  Object.values(G.gear).forEach(g => g.visible = false);
  // brows? no. broad nose, full lips, cheeks
  mesh(new THREE.SphereGeometry(.07, 18, 12), std({ color: '#4a2b1c', roughness: .5 }), [0, -.1, .375], head).scale.set(1.25, .75, .7);
  const mouth = G.mouth = new THREE.Group(); mouth.position.set(0, -.22, .345); head.add(mouth);
  const lip = std({ color: '#3d1f17', roughness: .45 });
  // a smile: full lips that curve up at the corners, a mouth that opens when Amari talks
  G.lipU = mesh(new THREE.TorusGeometry(.095, .028, 10, 24, Math.PI), lip, [0, .03, 0], mouth); G.lipU.rotation.z = Math.PI; G.lipU.scale.set(1, .42, .6);
  G.inner = mesh(new THREE.CircleGeometry(.085, 24, Math.PI, Math.PI), basic({ color: '#2a0907' }), [0, .028, .012], mouth); G.inner.scale.set(1, .15, 1);
  G.lipL = mesh(new THREE.TorusGeometry(.09, .034, 10, 24, Math.PI), lip, [0, .03, .004], mouth); G.lipL.rotation.z = Math.PI; G.lipL.scale.set(1, .7, .6);
  [-1, 1].forEach(s => mesh(new THREE.CircleGeometry(.06, 20), basic({ color: '#ff8a66', transparent: true, opacity: .22, depthWrite: false }), [s * .25, -.1, .29], head).rotation.y = s * .55);
  // one-of-a-kind markings (picked by the pet's seed): freckles, a forehead star, or glowing dots
  G.marks = {}; const fr = G.marks.freckles = new THREE.Group(); head.add(fr); const frM = std({ color: '#1e0e06', roughness: .7 });
  [-1, 1].forEach(sx => [[.24, -.02], [.2, -.06], [.27, -.07]].forEach(([x, y]) => mesh(new THREE.SphereGeometry(.012, 8, 6), frM, [sx * x, y, Math.sqrt(Math.max(0, .4 * .4 - x * x - y * y)) * .94], fr)));
  const sm = G.marks.star = new THREE.Group(); head.add(sm); G.markMat = basic({ color: '#5eead4', side: THREE.DoubleSide });
  const st5 = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .022 : .05; i ? st5.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : st5.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
  const stm = mesh(new THREE.ShapeGeometry(st5), G.markMat, [0, .34, .3], sm); stm.rotation.x = -.75;
  const gw = G.marks.glow = new THREE.Group(); head.add(gw);
  [-1, 1].forEach(sx => [[.33, .08, .018], [.31, .15, .012]].forEach(([x, y, r]) => mesh(new THREE.SphereGeometry(r, 10, 8), G.markMat, [sx * x, y, Math.sqrt(Math.max(0, .4 * .4 - x * x - y * y)) * .95], gw)));
  Object.values(G.marks).forEach(m => m.visible = false);
  // her look: lashes and gold hoops (same Amari, same three eyes)
  const gl = G.girl = new THREE.Group(); head.add(gl); const lashM = std({ color: '#100d09', roughness: .6 }), hoopM = std({ color: '#ffd76a', roughness: .25, metalness: .9 });
  [-1, 1].forEach(sx => {
    for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(.006, .011, .07, 6), lashM, [sx * (.21 + i * .028), .11 - i * .022, .35 - i * .02], gl); l.rotation.z = -sx * (.5 + i * .35); l.rotation.x = -.3; }
    mesh(new THREE.TorusGeometry(.055, .012, 8, 24), hoopM, [sx * .395, -.14, .02], gl).rotation.y = Math.PI / 2;
  });
  gl.visible = false;
  // shadow
  mesh(new THREE.CircleGeometry(.4, 24), basic({ color: '#000', transparent: true, opacity: .35, depthWrite: false }), [0, .015, 0], A).rotation.x = -Math.PI / 2;
  G.amariPick = []; A.traverse(m => { if (m.isMesh) { m.userData.key = 'amari'; G.amariPick.push(m); } });
  G.stageScale = .75;
  HOME.amari = new THREE.Vector3(0, 0, 1.15); G.aTarget = A.position.clone(); G.blinkAt = 2; G.mouthOpen = 0; G.wave = 0; G.aLift = 0;
}

/* growing up: the same Amari, stretched from baby to grown. The fits ride along, so everything you bought still fits. */
const STAGE_FIT = [
  { s: .75, bodyY: .52, bodySY: .92, headY: 1.12, headS: 1.18, armY: .64, armS: 1, collarY: .77, neck: 0, eye: 1 },
  { s: .8, bodyY: .56, bodySY: 1.05, headY: 1.22, headS: 1.1, armY: .7, armS: 1.15, collarY: .85, neck: .08, eye: .95 },
  { s: .86, bodyY: .6, bodySY: 1.2, headY: 1.32, headS: 1.02, armY: .78, armS: 1.3, collarY: .93, neck: .16, eye: .88 },
  { s: .9, bodyY: .64, bodySY: 1.35, headY: 1.42, headS: .98, armY: .84, armS: 1.45, collarY: 1, neck: .23, eye: .82 }
];
function setStage(i, girl) {
  if (!G.aBody) return; const f = STAGE_FIT[Math.max(0, Math.min(3, i | 0))]; G.stageNow = i; G.stageScale = f.s;
  if (!(G.popT > 0)) G.amari.scale.setScalar(f.s);
  G.aBody.position.y = f.bodyY; G.aBody.scale.y = f.bodySY;
  const gs = f.bodySY / .92; G.aBodyG.position.y = f.bodyY; G.aBodyG.scale.set(1, gs * .92, .92); G.aHem.position.y = f.bodyY - .3 * gs * .92 + .01;
  G.aBody.visible = !girl; G.aBodyG.visible = G.aHem.visible = !!girl;
  if (girl) { G.patch.position.y = f.bodyY + .02 * gs; G.patch.position.z = .24; } else { G.patch.position.y = f.bodyY + .02; G.patch.position.z = .275 + (f.bodySY - .92) * .01; }
  G.aCollar.position.y = f.collarY; G.aHead.position.y = f.headY; G.aHead.scale.setScalar(f.headS);
  [G.armL, G.armR].forEach(a => { a.position.y = f.armY; a.scale.y = f.armS; });
  ['chain', 'ice'].forEach(k => { if (G.gear[k]) G.gear[k].position.y = f.neck; });
  G.eyes.forEach(e => e.scale.setScalar(f.eye));
  if (G.girl) G.girl.visible = !!girl;
}
/* ------------------------------------------------------------ state + loop */
const cam = { pos: null, yaw: 0, pitch: -.06, path: [], faceYaw: null, onArrive: null, mode: 'out' };
let t0 = 0, intro = null;
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = fovFor(); camera.updateProjectionMatrix();
}
function fovFor() { const a = innerWidth / innerHeight; return a < .62 ? 80 : a < 1 ? 72 : 62; }
function start() { if (running) return; running = true; clock.getDelta(); renderer.setAnimationLoop(tick); }
function stop() { running = false; renderer && renderer.setAnimationLoop(null); }
D.addEventListener('visibilitychange', () => { if (!active) return; if (D.hidden) stop(); else if (!panelOpen || !phone) start(); });

// keep it sharp, but if the frame rate sags for a few seconds, step the resolution down (3 → 2.5 → 2), never below 2
let perfN = 0, perfT = 0;
function perfCheck(dt) {
  if (G.dpr <= 2) return; perfT += dt; perfN++;
  if (perfT > 3) { const fps = perfN / perfT; perfT = 0; perfN = 0; if (fps < 38) { G.dpr = Math.max(2, G.dpr - .5); renderer.setPixelRatio(G.dpr); resize(); } }
}
function tick() {
  const raw = clock.getDelta(), dt = Math.min(raw, .05), t = clock.elapsedTime; if (cam.mode === 'in') perfCheck(Math.min(raw, .5));
  G.twinkle.material.opacity = .55 + .35 * Math.sin(t * 2.3);
  G.sky.rotation.y += dt * .004;
  if (cam.mode === 'out') tickIntro(dt, t); else tickInside(dt, t);
  // signs and labels always face you
  if (cam.mode === 'in') G.inn.traverse(m => { if (m.userData.billboard) { m.quaternion.copy(camera.quaternion); if (m.parent !== G.inn) { const pq = new THREE.Quaternion(); m.parent.getWorldQuaternion(pq); m.quaternion.premultiply(pq.invert()); } } });
  renderer.render(scene, camera);
  if (!W.__shipReady) { W.__shipReady = true; H.classList.remove('ship-boot'); }
}

/* ------------------------------------------------------------ the pickup */
// a light opening up in your face. you are the one being lifted.
function beginIntro() {
  cam.mode = 'out'; G.out.visible = true; G.inn.visible = false; scene.fog = new THREE.FogExp2('#05061a', .0024);
  intro = { t: 0, done: false }; camLook.v = null;
  G.beam.scale.y = .001; G.beam.material.uniforms.opacity.value = 0; G.flare.material.opacity = 0; G.parts.material.opacity = 0; G.pool.material.opacity = 0; G.shipLight.intensity = 0;
  G.petals.forEach(p => p.position.set(0, 0, 0)); G.iris.rotation.y = 0; G.core.material.color.set('#9ff5e8');
  camera.fov = fovFor(); camera.updateProjectionMatrix();
  camera.position.set(0, 1.6, 2); camera.up.set(0, 1, 0);
  ui.flash.style.opacity = 0; ui.root.classList.add('intro'); ui.skip.hidden = false;
}
const camLook = { v: null };
function tickIntro(dt, t) {
  const I = intro; I.t += dt; const T = I.t;
  G.fan.rotation.y += dt * 9;
  const S = G.ship, P = G.path;
  // 0.0 - 5.2: the ship flows in out of the dark and stops over you
  const fly = clamp((T - .2) / 5.0, 0, 1), fe = easeOut(fly);
  const pos = P.getPointAt(Math.min(fe, .9999)); S.position.copy(pos);
  const ahead = P.getPointAt(Math.min(fe + .02, 1)); const lat = (ahead.x - pos.x);
  S.rotation.z = clamp(-lat * .18, -.5, .5) * (1 - fly); S.rotation.x = .25 * (1 - fly);
  S.rotation.y += dt * (.25 + 1.2 * (1 - fly));
  const hov = T > 5.2 ? Math.sin((T - 5.2) * 2.2) * .18 * Math.max(0, 1 - (T - 5.2) / 4) : 0; S.position.y += hov;
  G.rim.forEach((m, i) => { const on = ((i + Math.floor(T * (fly < 1 ? 10 : 22))) % 4) === 0; m.scale.setScalar(on ? 1.4 : .8); });
  // 5.6 - 6.6: the hatch irises open
  const op = ease(clamp((T - 5.6) / 1.0, 0, 1));
  G.petals.forEach(p => p.position.copy(p.userData.dir).multiplyScalar(op * 2.3 * 1.55)); G.iris.rotation.y = op * .9;
  G.core.material.color.setRGB(.62 + .38 * op, .96 + .04 * op, .91 + .09 * op);
  G.flare.material.opacity = op * .95; G.flare.scale.setScalar(2 + op * 9 + Math.sin(T * 9) * .4 * op);
  G.shipLight.intensity = 25 + op * 220;
  // 6.4 - 7.4: the light comes down on you
  const bd = ease(clamp((T - 6.4) / 1.0, 0, 1));
  const shipBottom = S.position.y - .9 * 1.55;
  G.beam.scale.y = Math.max(.001, bd * (shipBottom - 0)); G.beam.material.uniforms.opacity.value = bd; G.beam.material.uniforms.time.value = T;
  G.pool.material.opacity = bd * .9; G.pool.position.set(S.position.x, .02, S.position.z);
  // 7.4 - 10.4: you go up, into the light
  const up = clamp((T - 7.4) / 3.0, 0, 1), ue = ease(up);
  // particles
  G.parts.material.opacity = bd * .9;
  const pa = G.parts.geometry.attributes.position, H0 = shipBottom;
  for (let i = 0; i < G.pSeed.length; i++) {
    const s = G.pSeed[i]; const y = ((s[0] + T * .12 * s[3]) % 1); const r = (3.0 - (3.0 - 1.86) * y) * s[2] * .9; const a = s[1] + T * .6;
    pa.setXYZ(i, S.position.x + Math.cos(a) * r, y * H0, S.position.z + Math.sin(a) * r);
  }
  pa.needsUpdate = true;
  // camera: you on the roof, looking up as it comes
  const startPos = new THREE.Vector3(0, 1.6, 2), endPos = new THREE.Vector3(S.position.x, shipBottom - .6, S.position.z);
  const toBeam = ease(clamp((T - 6.8) / 1.2, 0, 1));
  const base = startPos.clone().lerp(new THREE.Vector3(S.position.x, 1.6, S.position.z + .6), toBeam);
  camera.position.copy(base.lerp(endPos, ue));
  camera.position.x += Math.sin(T * 1.7) * .03 * (1 - up); camera.position.y += Math.sin(T * 2.3) * .02 * (1 - up);
  const lookShip = S.position.clone().add(new THREE.Vector3(0, -1, 0));
  const lookUpTarget = new THREE.Vector3(S.position.x + .001, S.position.y + 40, S.position.z);
  if (!camLook.v) camLook.v = new THREE.Vector3(0, 30, -60);
  const want = T < 1.4 ? new THREE.Vector3(-40, 40, -140).lerp(lookShip, clamp(T / 1.4, 0, 1) * .3) : up > 0 ? lookShip.clone().lerp(lookUpTarget, ue) : lookShip;
  camLook.v.lerp(want, 1 - Math.pow(.02, dt));
  // as you face straight up, "up" on screen turns to point ahead, with a slow spin as you rise
  const vd = camLook.v.clone().sub(camera.position).normalize(), kv = clamp((vd.y - .75) / .2, 0, 1);
  camera.up.set(Math.sin(T * 1.4) * .5 * ue * kv, 1 - kv, -kv).normalize();
  camera.lookAt(camLook.v);
  camera.fov = fovFor() + ue * 26; camera.updateProjectionMatrix();
  // the light floods your eyes
  const flash = clamp((T - 9.3) / 1.1, 0, 1); ui.flash.style.opacity = flash * flash;
  if (T > 10.5 && !I.done) { I.done = true; landInside(true); }
}
function skipIntro() { if (cam.mode !== 'out') return; ui.flash.style.opacity = 1; landInside(true); }

/* ------------------------------------------------------------ inside */
function landInside(fromLight) {
  try { sessionStorage.setItem('otai-ride', '1'); } catch (e) { }
  cam.mode = 'in'; G.out.visible = false; G.inn.visible = true; scene.fog = null; setRoom('crib'); applyAmari();
  G.parts.material.opacity = 0;
  ui.root.classList.remove('intro'); ui.root.classList.add('inside'); ui.skip.hidden = true;
  camera.up.set(0, 1, 0); camera.fov = fovFor(); camera.updateProjectionMatrix();
  cam.pos = new THREE.Vector3(0, fromLight && !reduced ? -1.2 : 1.55, HOME.z); cam.yaw = 0; cam.pitch = -.1; cam.rise = fromLight && !reduced ? 0 : 1;
  G.amari.position.copy(HOME.amari); G.aTarget.copy(G.amari.position);
  const f = ui.flash; f.style.transition = 'opacity 1.4s ease'; requestAnimationFrame(() => { f.style.opacity = 0; setTimeout(() => f.style.transition = '', 1500); });
  setTimeout(() => { G.wave = 2.4; say(['intro-1', 'intro-2', 'intro-3'], () => showHint()); }, reduced ? 200 : 1100);
  tab = 'home'; ui.dock.hidden = false; if (ui.sub) ui.sub.hidden = false; markDock(); if (ui.nw) ui.nw.hidden = false;
  if (/[?&]beat=/.test(location.search)) setTimeout(() => { stopTalk(); goTab('missions'); }, reduced ? 300 : 1600); // a friend's challenge link opens the Play deck
}
function showHint() { if (!ui.hint) return; ui.hint.hidden = false; setTimeout(() => ui.hint.hidden = true, 6000); }
const tmpV = () => new THREE.Vector3();
function tickInside(dt, t) {
  const RM = G.rooms[room]; if (RM && RM.tick) RM.tick(dt, t);
  if (cam.rise < 1) { cam.rise = Math.min(1, cam.rise + dt / 1.6); cam.pos.y = -1.2 + (1.55 + 1.2) * easeOut(cam.rise); }
  // walking along the path
  if (cam.path.length) {
    const tgt = cam.path[0], d = tgt.clone().sub(cam.pos); d.y = 0; const dist = d.length(), spd = reduced ? 99 : 4.2;
    if (dist < .05) { cam.path.shift(); if (!cam.path.length && cam.onArrive) { const f = cam.onArrive; cam.onArrive = null; f(); } }
    else { d.normalize(); const step = Math.min(dist, spd * dt); cam.pos.x += d.x * step; cam.pos.z += d.z * step; }
    if (cam.faceYaw != null) cam.yaw = lerpAngle(cam.yaw, cam.faceYaw, 1 - Math.pow(.003, dt));
  }
  // keys
  if (keys.size) {
    const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    const turn = (keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0);
    cam.yaw += turn * dt * 1.8;
    if (f) { cam.path = []; cam.pos.x += -Math.sin(cam.yaw) * f * dt * 3; cam.pos.z += -Math.cos(cam.yaw) * f * dt * 3; }
  }
  bound(cam.pos);
  const dir = new THREE.Vector3(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch));
  camera.position.set(cam.pos.x, cam.pos.y + (cam.path.length ? Math.sin(t * 9) * .015 : 0), cam.pos.z);
  camera.lookAt(camera.position.clone().add(dir));

  // the room breathes
  G.rings.forEach((r, i) => { const s = 1 + .08 * Math.sin(t * 2.4 + i); r.scale.set(s, s, s); r.material.opacity = .55 + .35 * Math.sin(t * 2.4 + i); });
  G.planet.rotation.y += dt * .01;
  if (G.walkRing.material.opacity > 0) { G.walkRing.material.opacity = Math.max(0, G.walkRing.material.opacity - dt * 1.2); G.walkRing.scale.multiplyScalar(1 + dt * .8); }

  // Amari: floats, follows you around, looks at you, blinks, talks
  const A = G.amari; A.position.lerp(G.aTarget, 1 - Math.pow(.15, dt));
  G.aLift += ((chatOpen ? .55 : 0) - G.aLift) * Math.min(1, dt * 3);
  G.aRig.position.y = .12 + G.aLift + Math.sin(t * 2.1) * .06;
  if (G.hop > 0) { G.hop = Math.max(0, G.hop - dt * 1.8); G.aRig.position.y += Math.sin((1 - G.hop) * Math.PI) * .45; }
  if (G.spin > 0) { const d = Math.min(G.spin, dt * 2.2); G.spin -= d; G.aRig.rotation.y += d * Math.PI * 2; if (G.spin <= 0) G.aRig.rotation.y = 0; }
  if (G.wiggle) { const o = G.wiggle; o.userData.wig = Math.max(0, o.userData.wig - dt * 1.5); o.rotation.z = Math.sin(o.userData.wig * 30) * .12 * o.userData.wig; if (!o.userData.wig) G.wiggle = null; }
  if (G.comet > 0 && G.cometM) { G.comet = Math.max(0, G.comet - dt); const k = 1 - G.comet / 1.4; G.cometM.visible = G.comet > 0; G.cometM.position.set(-.7 + k * 1.4, .45 - k * .7, .05); }
  if (G.popT > 0) { G.popT = Math.max(0, G.popT - dt); const k = 1 - G.popT / 1.2, c = 1.9, e = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); G.amari.scale.setScalar((G.stageScale || .75) * Math.max(.25, e)); }
  G.aGlow.material.opacity = .7 + .2 * Math.sin(t * 2.1);
  const look = camera.position.clone(); const lp = A.worldToLocal(look.clone());
  const wantY = Math.atan2(lp.x, lp.z); A.rotation.y = lerpAngle(A.rotation.y, A.rotation.y + wantY, 1 - Math.pow(.05, dt));
  const hp = camera.position.y - (A.position.y + 1.0 + G.aLift * .75), hd = Math.hypot(lp.x, lp.z);
  G.aHead.rotation.x = clamp(-Math.atan2(hp, hd), -.35, .35) * .8; G.aHead.rotation.z = Math.sin(t * .9) * .06;
  G.blinkAt -= dt; let bl = 1; if (G.blinkAt < 0) { bl = Math.max(.08, Math.abs(G.blinkAt + .09) / .09); if (G.blinkAt < -.18) G.blinkAt = rand(2.2, 5); }
  if (G.amood === 'sleepy' && !talk.on && !chatOpen) bl = Math.min(bl, .3 + .08 * Math.sin(t * 1.2));
  G.eyes.forEach(e => e.scale.y = bl);
  let m = 0;
  if (talk.level != null) m = talk.level; else if (W.AMARI_VOICE && W.AMARI_VOICE.level > 0) m = W.AMARI_VOICE.level; else if (talk.on) m = .35 + .4 * Math.abs(Math.sin(t * 17)) * (.6 + .4 * Math.sin(t * 5.3));
  G.mouthOpen += (m - G.mouthOpen) * Math.min(1, dt * 18);
  G.inner.scale.y = .15 + G.mouthOpen * .55; G.lipL.scale.y = .7 + G.mouthOpen * .55; G.lipU.position.y = .03 + G.mouthOpen * .006;
  if (G.wave > 0) { G.wave -= dt; G.armR.rotation.z = 2.5 + Math.sin(t * 12) * .35; } else G.armR.rotation.z += (.35 + Math.sin(t * 1.3) * .05 - G.armR.rotation.z) * Math.min(1, dt * 5);
  G.armL.rotation.z = -.35 - Math.sin(t * 1.3) * .05 - (talk.on ? Math.abs(Math.sin(t * 3)) * .3 : 0);
}
function lerpAngle(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2)); if (d < 0) d += Math.PI * 2; return a + (d - Math.PI) * k; }
function bound(p) { const R = G.rooms && G.rooms[room]; if (R && R.bound) R.bound(p); }
function yawTo(from, to) { return Math.atan2(-(to.x - from.x), -(to.z - from.z)); }
function routeTo(dest) {
  const pts = [], a = cam.pos.clone(); a.y = 0; const b = dest.clone(); b.y = 0;
  if (G.rooms[room] && G.rooms[room].noCenter) return [b];
  // go around the table rather than through it
  const ab = b.clone().sub(a), t = clamp(-a.dot(ab) / Math.max(ab.lengthSq(), 1e-6), 0, 1), close = a.clone().addScaledVector(ab, t);
  if (close.length() < 2.0 && t > 0 && t < 1) {
    let a1 = Math.atan2(a.x, a.z), a2 = Math.atan2(b.x, b.z); let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(d) / 1.1));
    const wr = room === 'arcade' ? 2.2 : 3.4;
    for (let i = 1; i <= n; i++) { const ang = a1 + d * i / (n + 1); pts.push(new THREE.Vector3(Math.sin(ang) * wr, 0, Math.cos(ang) * wr)); }
  }
  pts.push(b); return pts;
}
function walkTo(dest, face, onArrive) {
  cam.path = routeTo(dest); cam.faceYaw = face; cam.onArrive = onArrive || null;
  if (face == null) cam.faceYaw = null;
}
function goStation(key) {
  const st = ST[key]; if (!st || cam.mode !== 'in') return;
  if (key === 'tutor') { openChat(); return; }
  if (st.panelOnly) { if (chatOpen) closeChat(true); openPanel(key); return; }
  if (st.room && st.room !== room) { switchRoom(st.room, () => goStation(key)); return; }
  if (chatOpen) closeChat(true);
  if (panelOpen) closePanel(true);
  const dest = st.stand.clone(); bound(dest); // never aim past the room's walls, or the walk never ends
  const face = yawTo(dest, st.look);
  // Amari floats over to the station with you
  const side = st.side ? st.side.clone() : st.center ? new THREE.Vector3(1.4, 0, 1.6) : polar(st.a + 14, Math.max(2.4, st.stand.length() + .6), 0); bound(side);
  G.aTarget.copy(side);
  if (LINES[key]) say([key]);
  walkTo(dest, face, () => { cam.pitch = st.center ? .02 : -.06; if (st.chat) { openChat(); return; } setTimeout(() => openPanel(key), reduced ? 0 : 350); });
  markDock();
}
// moving between rooms: a quick flash, then you're standing in the doorway of the next one
function switchRoom(name, then) {
  if (!G.rooms[name] || cam.mode !== 'in') return;
  if (chatOpen) closeChat(true); if (panelOpen) closePanel(true);
  if (name === room) { markDock(); if (then) then(); return; }
  cam.path = []; keys.clear(); stopTalk();
  // the doors slide shut, you step through, they open on the next room
  const door = D.getElementById('ship-door'); if (door) door.classList.add('shut');
  if (W.OTAI_SOUND) W.OTAI_SOUND.sfx('door');
  setTimeout(() => {
    setRoom(name); const e = G.rooms[name].entry;
    cam.pos.set(e.x, 1.55, e.z); cam.yaw = 0; cam.pitch = -.08; cam.faceYaw = null; cam.rise = 1;
    G.amari.position.set(e.x - 1.3, 0, e.z - 1.6); G.aTarget.copy(G.amari.position);
    markDock(); if (W.OTAI_SOUND) W.OTAI_SOUND.room(name);
    setTimeout(() => { if (door) door.classList.remove('shut'); if (then) then(); else say(['room-' + name]); }, reduced ? 0 : 120);
  }, reduced ? 0 : 380);
}

// tap Amari and he reacts: a wave, a hop, a spin, a giggle. Tapping a lot makes him dizzy.
let tickleN = 0, tickleT = 0;
function tickle() {
  const now = performance.now(); tickleN = now - tickleT < 1500 ? tickleN + 1 : 1; tickleT = now;
  const m = G.amood, snd = m === 'sleepy' ? 'yawn' : m === 'hungry' ? 'growl' : 'happy';
  W.OTAI_SOUND && W.OTAI_SOUND.sfx(snd);
  const move = tickleN >= 5 ? 'dizzy' : ['wave', 'hop', 'spin', 'hop'][Math.floor(Math.random() * 4)];
  if (move === 'wave') G.wave = 1.6; else if (move === 'hop') G.hop = 1; else G.spin = move === 'dizzy' ? 3 : 1;
  const q = W.OTAI_PLAY && W.OTAI_PLAY.pr ? W.OTAI_PLAY.pr() : { him: 'him' };
  const lines = m === 'sleepy' ? ['So… sleepy… tap 💤 Sleep for me?', 'Five more minutes…'] : m === 'hungry' ? ['My tummy is talking. Got a snack? 🍕', 'Feed meeee.'] : m === 'messy' ? ['This crib is nasty. Help me clean? 🧽'] : m === 'bored' ? ['I’m bored! Let’s run a mission.', 'Play with me! 🎮'] : ['Hehe, that tickles!', 'Again! Again!', 'Ayy, you came to see me!', 'Boop.', 'Watch this move.', 'What are we learning today?'];
  quip(tickleN >= 5 ? 'Whoa… the ship is spinning… 😵‍💫' : lines[Math.floor(Math.random() * lines.length)]);
  if (W.OTAI_PLAY && W.OTAI_PLAY.tickle) W.OTAI_PLAY.tickle();
}
// hidden easter eggs in the crib: each one pays out once a day
function egg(k, obj) {
  const said = { 'egg-port': 'Whoa, a comet! Make a wish!', 'egg-plant': 'Hey! Don’t pluck my plant. Its name is Kevin.', 'egg-rug': 'This rug came from Saturn. Real talk.', 'egg-lamp': 'Click. Click. Okay, I’m done.' }[k] || 'Ooh, you found something!';
  W.OTAI_SOUND && W.OTAI_SOUND.sfx('pop'); quip(said);
  if (k === 'egg-port') G.comet = 1.4;
  if (obj) { const o = obj.parent && obj.parent.isGroup ? obj.parent : obj; o.userData.wig = 1; G.wiggle = o; }
  if (W.OTAI_PLAY && W.OTAI_PLAY.eggFound) W.OTAI_PLAY.eggFound(k);
}
/* ------------------------------------------------------------ input */
const keys = new Set();
function bindInput() {
  const cv = ui.canvas, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let drag = null;
  cv.addEventListener('pointerdown', e => { if (cam.mode !== 'in') return; drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, t: performance.now(), moved: false }; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (cam.mode !== 'in') return;
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 7) drag.moved = true;
      if (drag.moved) { cam.yaw = drag.yaw + dx * .005; cam.pitch = clamp(drag.pitch + dy * .003, -.55, .5); cam.faceYaw = null; }
    } else if (e.pointerType === 'mouse') { const h = hit(e); cv.style.cursor = h && h.object.userData.key ? 'pointer' : h ? 'crosshair' : 'grab'; }
  });
  const end = e => {
    if (!drag) return; const d = drag; drag = null; if (d.moved || cam.mode !== 'in') return;
    const h = hit(e); if (!h) return; const k = h.object.userData.key;
    if (k === 'amari') { tickle(); return; }
    if (k && k.startsWith('egg-')) { egg(k, h.object); return; }
    if (k && k.startsWith('planet-')) { tapPlanet(k.slice(7)); return; }
    if (k && k.startsWith('npc-')) { W.OTAI_SOUND && W.OTAI_SOUND.sfx('tap'); tapLocal(k.slice(4)); return; }
    if (k === 'reef-ship') { flyTo('map'); return; }
    if (k === 'mess') { if (W.OTAI_PLAY && W.OTAI_PLAY.clean()) { G.wave = 1.2; applyAmari(); } return; }
    if (k) { W.OTAI_SOUND && W.OTAI_SOUND.sfx(k === 'critter' ? 'squeak' : 'tap'); goStation(k); return; }
    if (h.object.userData.floor) {
      const p = h.point.clone(); p.y = 0; bound(p); G.walkRing.position.set(p.x, .03, p.z); G.walkRing.scale.setScalar(1); G.walkRing.material.opacity = .9;
      walkTo(p, null);
    }
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', () => drag = null);
  function hit(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(G.pick.concat(G.amariPick || []), false)[0] || null; }
  addEventListener('keydown', e => {
    if (!active) return;
    if (e.key === 'Escape') { if (panelOpen) { closePanel(); e.preventDefault(); } else if (chatOpen) { closeChat(); e.preventDefault(); } return; }
    if (panelOpen || cam.mode !== 'in' || /input|textarea|select/i.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
}

/* ------------------------------------------------------------ Amari talks */
const talk = { on: false, level: null, queue: [], done: null, timer: 0, audio: null, ctx: null, an: null, cancel: null };
function say(ids, done) {
  stopTalk(); talk.queue = ids.slice(); talk.done = done || null; ids.forEach(loadVoice); nextLine();
}
function stopTalk() { if (talk.cancel) { const c = talk.cancel; talk.cancel = null; c(false); } clearInterval(talk.timer); talk.on = false; talk.level = null; if (talk.audio) { const a = talk.audio; talk.audio = null; clearTimeout(a.wait); try { a.src && a.src.stop(); } catch (e) { } duck(false); } talk.typed = false; }
function nextLine() {
  stopTalk();
  const id = talk.queue.shift();
  if (!id) { ui.sayNext.hidden = true; return; }
  const text = LINES[id] || ''; ui.say.hidden = false; ui.say.classList.remove('idle');
  ui.sayNext.hidden = !talk.queue.length; ui.sayNext.textContent = talk.queue.length ? 'Next ›' : '';
  let i = 0; talk.on = true; ui.sayText.textContent = '';
  if (reduced) { ui.sayText.textContent = text; i = text.length; }
  else if (!VOICE.has(id) && W.AMARI_VOICE) { // no recording yet: Amari babbles in his alien voice while the line types out
    talk.cancel = W.AMARI_VOICE.babble(text, { speed: 46, pitch: W.OTAI_PLAY && W.OTAI_PLAY.voiceTune ? W.OTAI_PLAY.voiceTune().pitch : 205, onChar: n => ui.sayText.textContent = text.slice(0, n), onDone: () => { talk.cancel = null; talk.on = false; lineDone(); } });
    return;
  }
  talk.timer = setInterval(() => {
    i += 2; ui.sayText.textContent = text.slice(0, i);
    if (i >= text.length) { clearInterval(talk.timer); talk.typed = true; if (!talk.audio) { talk.on = false; lineDone(); } }
  }, 45);
  if (VOICE.has(id)) playVoice(id, () => {
    clearInterval(talk.timer); talk.typed = false;
    if (W.AMARI_VOICE) talk.cancel = W.AMARI_VOICE.babble(text, { speed: 46, pitch: W.OTAI_PLAY && W.OTAI_PLAY.voiceTune ? W.OTAI_PLAY.voiceTune().pitch : 205, onChar: n => ui.sayText.textContent = text.slice(0, n), onDone: () => { talk.cancel = null; talk.on = false; lineDone(); } });
    else { ui.sayText.textContent = text; talk.on = false; lineDone(); }
  });
}
let autoT = 0;
function lineDone() {
  clearTimeout(autoT);
  if (talk.queue.length) autoT = setTimeout(() => { if (!talk.on) nextLine(); }, 2600);
  else { ui.sayNext.hidden = true; const d = talk.done; talk.done = null; d && d(); }
}
// Jon's lines play through the same audio as the music. If a line can't start, Amari babbles it instead.
const vbuf = {};
function loadVoice(id) { // fetch + decode ahead so the line starts right away
  const V = W.AMARI_VOICE, c = V && V.audio && V.audio();
  if (!c || !VOICE.has(id)) return null;
  // girl Amari has her own recordings (voice/amari-girl-<id>.mp3, Clover from the ElevenLabs library); a line she doesn't have yet falls back to babble
  const girl = W.OTAI_PLAY && W.OTAI_PLAY.kind && W.OTAI_PLAY.kind() === 'girl';
  if (girl && (!VOICE.girl || VOICE.girlSkip.includes(id))) return null;
  const key = (girl ? 'girl-' : '') + id;
  if (!vbuf[key]) {
    vbuf[key] = fetch(VOICE.dir + 'amari-' + key + VOICE.ext, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then(b => new Promise((res, rej) => { const p = c.decodeAudioData(b, res, rej); if (p && p.then) p.then(res, rej); }));
    vbuf[key].catch(e => { vLog.err = 'decode: ' + (e && (e.message || e.name)); delete vbuf[key]; });
  }
  return vbuf[key];
}
const BUILD = 'ship-32';
const VDBG = /[?&]debug=1/.test(location.search) ? (() => { const d = D.createElement('div'); d.style.cssText = 'position:fixed;left:6px;top:64px;z-index:99999;background:rgba(0,0,0,.85);color:#5eead4;font:11px/1.35 monospace;padding:6px 8px;border-radius:6px;max-width:92vw;white-space:pre-wrap;pointer-events:none'; D.body.appendChild(d); return d; })() : null;
const vLog = { last: '-', err: '-', mode: '-' };
function vDebug() {
  if (!VDBG) return;
  const V = W.AMARI_VOICE, c = V && V.audio ? V.audio() : null, S = W.OTAI_SOUND && W.OTAI_SOUND.state ? W.OTAI_SOUND.state() : {};
  VDBG.textContent = 'build: ' + BUILD + '  lines: ' + VOICE.lines.length + '\nvoice via: ' + vLog.mode + '\nlast line: ' + vLog.last + '\nlast error: ' + vLog.err +
    
    '\naudio: ' + (c ? c.state : 'none') + '  muted: ' + (V && V.muted ? V.muted() : '?') + '  sound: ' + S.mode + '\naudioSession: ' + (navigator.audioSession ? navigator.audioSession.type : 'n/a');
}
if (VDBG) setInterval(vDebug, 500);
function voiceGone(tok) { // the recording failed: Amari babbles the line instead
  if (talk.audio !== tok) return; clearTimeout(tok.wait); talk.audio = null; talk.level = null; duck(false);
  if (tok.onFail) { tok.onFail(); return; }
  if (talk.typed) { talk.on = false; lineDone(); }
}
function duck(on) { if (W.OTAI_SOUND && W.OTAI_SOUND.duck) W.OTAI_SOUND.duck(on); }
function playVoice(id, onFail) {
  const V = W.AMARI_VOICE;
  vLog.last = id;
  if (V && V.muted && V.muted()) { vLog.err = 'muted'; return; }
  const c = V && V.audio && V.audio();
  const tok = { onFail }; talk.audio = tok;
  const p = c && loadVoice(id);
  if (!p) { vLog.err = 'no audio'; voiceGone(tok); return; }
  tok.wait = setTimeout(() => { if (!tok.src) { vLog.err = 'slow start'; voiceGone(tok); } }, 1500); // never leave a kid in silence
  p.then(buf => {
    if (talk.audio !== tok) return;
    clearTimeout(tok.wait);
    if (c.state !== 'running' && c.resume) c.resume().catch(() => { });
    const src = c.createBufferSource(), an = c.createAnalyser(), g = c.createGain();
    src.buffer = buf; try { src.playbackRate.value = W.OTAI_PLAY && W.OTAI_PLAY.voiceTune ? W.OTAI_PLAY.voiceTune().rate : 1; } catch (e) { } an.fftSize = 512; g.gain.value = 1.2; src.connect(an); an.connect(g); g.connect(c.destination);
    tok.src = src; vLog.mode = 'webaudio ' + c.state; vLog.err = '-'; duck(true);
    const data = new Uint8Array(an.fftSize);
    const read = () => { if (talk.audio !== tok) return; an.getByteTimeDomainData(data); let s2 = 0; for (let k = 0; k < data.length; k++) { const v = (data[k] - 128) / 128; s2 += v * v; } talk.level = clamp(Math.sqrt(s2 / data.length) * 5, 0, 1); requestAnimationFrame(read); };
    src.onended = () => { if (talk.audio === tok) { talk.audio = null; talk.on = false; talk.level = null; duck(false); lineDone(); } };
    src.start(); read();
  }).catch(e => { vLog.err = 'load: ' + (e && (e.message || e.name)); voiceGone(tok); });
}
/* ------------------------------------------------------------ panels */
let panelOpen = null; const homes = {};
function panelEl(key) { return D.querySelector(ST[key].el); }
function openPanel(key) {
  tab = key === 'lessons' || key === 'builder' ? 'missions' : key === 'crew' ? 'crew' : room === 'crib' ? 'home' : 'galaxy'; if (ui.dock) markDock();
  const el = panelEl(key); if (!el) return;
  const hk = ST[key].el;
  if (!homes[hk]) { const ph = D.createComment('home:' + hk); el.parentNode.insertBefore(ph, el); homes[hk] = ph; }
  ui.pBody.innerHTML = ''; ui.pBody.appendChild(el); ui.pTitle.textContent = ST[key].title;
  if ((key === 'pet' || key === 'critter') && W.OTAI_PLAY && W.OTAI_PLAY.refresh) W.OTAI_PLAY.refresh();
  if (key === 'crew' && W.OTAI_PLAY && W.OTAI_PLAY.crewReload) W.OTAI_PLAY.crewReload();
  if (key === 'shop' && W.OTAI_LIFE && W.OTAI_LIFE.renderShop) W.OTAI_LIFE.renderShop();
  ui.panel.hidden = false; ui.panel.dataset.key = key; panelOpen = key; ui.pBody.scrollTop = 0;
  if (ST[key].game && W.OTAI_PLAY) W.OTAI_PLAY.open(ST[key].game); // a cabinet drops you straight into its game
  requestAnimationFrame(() => ui.panel.classList.add('open'));
  setTimeout(() => ui.pClose.focus({ preventScroll: true }), 50);
  if (phone) setTimeout(() => { if (panelOpen) stop(); }, 400);
}
function closePanel(quiet) {
  if (!panelOpen) return; const key = panelOpen; panelOpen = null;
  const el = ui.pBody.firstElementChild;
  const hk = ST[key].el;
  if (el && homes[hk]) homes[hk].parentNode.insertBefore(el, homes[hk].nextSibling);
  if (room === 'crib') applyAmari(); if (room === 'arcade') drawScore();
  ui.panel.classList.remove('open'); ui.panel.hidden = true; ui.pBody.innerHTML = '';
  start(); tab = room === 'crib' ? 'home' : 'galaxy'; markDock(); goHome();
  if (!quiet) say(['back']);
}
function returnAll() { if (panelOpen) closePanel(true); }

/* ------------------------------------------------------------ talking with Amari */
let chatOpen = false, chatHome = null, speakT = 0;
function openChat(lesson) {
  if (cam.mode !== 'in') return;
  if (panelOpen) closePanel(true);
  const sec = D.querySelector('#amari-talk'); if (!sec || !W.AMARI_CHAT) return;
  if (!chatHome) { chatHome = D.createComment('home:amari-talk'); sec.parentNode.insertBefore(chatHome, sec); }
  ui.chatSlot.appendChild(sec); ui.chat.hidden = false; ui.root.classList.add('chatting'); chatOpen = true;
  stopTalk(); cam.path = []; keys.clear();
  // Amari floats up in front of you
  const fwd = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
  const spot = cam.pos.clone().addScaledVector(fwd, 1.8); spot.y = 0; bound(spot);
  cam.pos.copy(spot).addScaledVector(fwd, -1.8); cam.pos.y = 1.55; bound(cam.pos);
  G.aTarget.copy(spot); cam.pitch = -.3; cam.faceYaw = null;
  if (Number.isInteger(lesson)) W.AMARI_CHAT.setLesson(lesson); else W.AMARI_CHAT.setLesson(W.AMARI_CHAT.lesson(), true);
  markDock('tutor');
  if (!Number.isInteger(lesson) && !D.querySelector('#at-log .me')) setTimeout(() => speakMouth(W.AMARI_CHAT.lines['chat-hello'], 'chat-hello'), 500);
  if (!phone) setTimeout(() => W.AMARI_CHAT.focus(), 300);
}
function closeChat(quiet) {
  if (!chatOpen) return; chatOpen = false;
  const sec = ui.chatSlot.firstElementChild; if (sec && chatHome) chatHome.parentNode.insertBefore(sec, chatHome.nextSibling);
  ui.chat.hidden = true; ui.root.classList.remove('chatting'); stopTalk(); markDock(null); cam.pitch = -.06;
  const side = cam.pos.clone().add(new THREE.Vector3(-Math.cos(cam.yaw) * 1.3, 0, Math.sin(cam.yaw) * 1.3)).addScaledVector(new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), 1.0);
  side.y = 0; bound(side); G.aTarget.copy(side);
  if (!quiet) say(['back']);
}
// mouth moves while a live answer shows; Jon's recording plays when the line has one
function speakMouth(text, id) {
  if (!active || cam.mode !== 'in') return;
  stopTalk(); clearTimeout(speakT);
  if (VOICE.has(id)) { talk.on = true; playVoice(id); speakT = setTimeout(() => { if (!talk.audio) { talk.on = false; } }, 12000); return; }
  talk.on = true; G.wave = Math.random() < .25 ? 1.2 : G.wave;
  speakT = setTimeout(() => { talk.on = false; }, clamp(text.length * 42, 1200, 9000));
}
if (W.AMARI_CHAT) W.AMARI_CHAT.onSpeak(speakMouth);
ui.chatClose.addEventListener('click', () => closeChat());

/* ------------------------------------------------------------ dock + UI */
function buildDock() {
  ui.dock.innerHTML = ''; ui.dock.setAttribute('aria-label', 'Ship tabs'); ui.dock.classList.add('tabs');
  TABS.forEach(r => {
    const b = D.createElement('button'); b.type = 'button'; b.dataset.k = r.k;
    b.innerHTML = `<em>${r.i}</em>${r.t}`; b.onclick = () => goTab(r.k); ui.dock.appendChild(b);
  });
  if (!ui.sub) { ui.sub = D.createElement('nav'); ui.sub.id = 'ship-sub'; ui.sub.setAttribute('aria-label', 'Take care of Amari'); ui.root.appendChild(ui.sub); }
  ui.sub.classList.add('home-bar'); ui.sub.innerHTML = '';
  [['feed', '🍕', 'Feed'], ['dress', '👕', 'Dress'], ['play', '🎮', 'Play'], ['clean', '🧽', 'Clean'], ['sleep', '💤', 'Sleep'], ['talk', '💬', 'Talk']].forEach(([k, i, t]) => {
    const b = D.createElement('button'); b.type = 'button'; b.dataset.a = k; b.innerHTML = `<em>${i}</em>${t}`;
    b.onclick = () => homeDo(k); ui.sub.appendChild(b);
  });
  ui.sub.hidden = true; markDock();
}
function homeDo(k) {
  if (W.OTAI_SOUND) W.OTAI_SOUND.sfx('tap');
  if (k === 'talk') { if (panelOpen) closePanel(true); openChat(); return; }
  if (k === 'dress') { goStation('shop'); return; }
  if (W.OTAI_PLAY && W.OTAI_PLAY.petDo) W.OTAI_PLAY.petDo(k);
}
function goTab(k) {
  if (cam.mode !== 'in') return; tab = k;
  if (chatOpen) closeChat(true);
  if (k === 'home') { if (panelOpen) closePanel(true); if (room !== 'crib') { const back = room; flyTo('crib', () => { tab = 'home'; markDock(); goHome(); setTimeout(() => quip(back === 'reef' || back === 'map' ? (reefState().cleared ? ['Home sweet crib. Saving a whole reef makes me hungry.', 'Back home! Did you see the beacon? We did that.'][Math.floor(Math.random() * 2)] : 'Home sweet crib. The reef still needs us when you’re ready.') : 'Home sweet crib.'), 500); }); return; } goHome(); }
  else if (k === 'galaxy') { if (panelOpen) closePanel(true); if (room !== 'map' && room !== 'reef') flyTo('map'); tab = 'galaxy'; }
  else if (k === 'missions') openPanel('lessons');
  else if (k === 'crew') openPanel('crew');
  markDock();
}
function goHome() {
  if (room !== 'crib') return;
  cam.path = []; cam.faceYaw = 0; walkTo(new THREE.Vector3(0, 0, HOME.z), 0, () => { cam.pitch = -.1; });
  G.aTarget.copy(HOME.amari);
}
// the bottom bar shows which tab you're on; the row above it is Amari's care buttons on Home
function markDock() {
  ui.dock.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === tab));
  let seen = false; try { seen = !!localStorage.getItem('otai-galaxy-seen'); } catch (e) { } const gb = ui.dock.querySelector('[data-k="galaxy"]'); if (gb) gb.classList.toggle('pulse', !seen && tab !== 'galaxy');
  if (ui.sub) ui.sub.classList.toggle('off', tab !== 'home' || room !== 'crib');
  if (W.OTAI_PLAY && W.OTAI_PLAY.homeBadges && ui.sub) W.OTAI_PLAY.homeBadges(ui.sub);
}
// Amari's little quips on Home (no recording: babble)
function quip(text) { LINES.quip = String(text || '').slice(0, 160); say(['quip']); }
ui.sayNext.addEventListener('click', () => { clearTimeout(autoT); nextLine(); });
ui.pClose.addEventListener('click', () => closePanel());
ui.skip.addEventListener('click', skipIntro);
// More: everything that isn't Home, Missions or Crew
function openMore() {
  let m = D.getElementById('ship-more'); if (m) { m.remove(); return; }
  m = D.createElement('div'); m.id = 'ship-more'; m.className = 'otai-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'More');
  const items = [['tutor', '💬', 'Talk to Amari'], ['full', '⭐', 'Full ship + gift codes'], ['builder', '🛠️', 'Builder missions'], ['safety', '🛡️', 'Rules that don’t bend'], ['manifesto', '✊', 'Why we built this'], ['join', '📝', 'Put your name down'], ['plan', '🗺️', '3-question plan']];
  m.innerHTML = `<div class="gf-card more-card"><button type="button" class="gf-x" aria-label="Close">✕</button><h3>More on the ship</h3>${items.map(([k, i, t]) => `<button type="button" class="more-it" data-k="${k}"><em>${i}</em>${t}</button>`).join('')}</div>`;
  D.body.appendChild(m);
  m.querySelector('.gf-x').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { m.remove(); if (W.OTAI_SOUND) W.OTAI_SOUND.sfx('tap'); const k = b.dataset.k; if (k === 'tutor') { if (panelOpen) closePanel(true); openChat(); } else { if (chatOpen) closeChat(true); openPanel(k); } });
}
if (ui.nw) { ui.nw.textContent = '☰ More'; ui.nw.addEventListener('click', openMore); }
ui.simple.addEventListener('click', () => exit(true));
ui.pBody.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href');
  if (h in HASH) { e.preventDefault(); const k = HASH[h]; closePanel(true); if (k) goStation(k); }
});

/* ------------------------------------------------------------ enter / exit */
async function enter(opts = {}) {
  if (active) return; active = true;
  H.classList.add('ship-on'); ui.root.hidden = false; ui.load.hidden = false;
  try { localStorage.setItem('otai-view', 'ship'); } catch (e) { }
  try { if (!built) await Promise.race([build(), sleep(20000).then(() => { throw new Error('ship took too long'); })]); }
  catch (e) { console.warn('ship failed', e); fail(); return; }
  ui.load.hidden = true; buildDock(); ui.dock.hidden = true; ui.say.hidden = true;
  if (opts.intro && !reduced) beginIntro(); else { ui.flash.style.opacity = 1; landInside(false); }
  start(); if (W.OTAI_SOUND) { W.OTAI_SOUND.room('bridge'); W.OTAI_SOUND.ship(true); if (opts.intro && !reduced) W.OTAI_SOUND.sfx('beam'); }
}
function exit(byChoice) {
  if (W.OTAI_SOUND) W.OTAI_SOUND.ship(false);
  closeChat(true); returnAll(); stopTalk(); stop(); active = false;
  H.classList.remove('ship-on', 'ship-boot'); ui.root.hidden = true; ui.root.classList.remove('intro', 'inside');
  if (byChoice) { try { localStorage.setItem('otai-view', 'simple'); } catch (e) { } W.scrollTo(0, 0); }
}
function fail() {
  active = false; H.classList.remove('ship-on', 'ship-boot'); H.classList.add('ship-failed'); ui.root.hidden = true;
  D.querySelectorAll('[data-board]').forEach(b => b.hidden = true);
}
W.OTAI_SHIP = { quip, flyTo, refreshReef: () => { if (built && G.locals) { refreshReef(); refreshMap(); } }, where: () => room, tab: goTab, enter, exit, go: k => goStation(k), room: k => switchRoom(k), isOn: () => active && cam.mode === 'in', chat: i => { if (panelOpen) closePanel(true); openChat(i); }, debug: () => ({ cam, G, camera, goStation, tapLocal, tapPlanet, hitAt: (x, y) => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera); const h = r.intersectObjects(G.pick.concat(G.amariPick || []), false)[0]; return h ? (h.object.userData.key || (h.object.userData.floor ? 'floor' : 'thing')) : null; } }) };

// boarding buttons on the simple page
D.querySelectorAll('[data-board]').forEach(b => { b.hidden = H.classList.contains('no-webgl'); b.addEventListener('click', () => enter({ intro: !b.classList.contains('to-ship') })); });

if (H.classList.contains('ship-on')) {
  let seen = false; try { seen = sessionStorage.getItem('otai-ride') === '1'; } catch (e) { }
  const force = /[?&]ride=1\b/.test(location.search);
  enter({ intro: force || !seen });
}
