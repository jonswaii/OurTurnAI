/* Our Turn AI: the Play deck.
   Four games that show how AI really works, an AI pet you raise by learning, and XP, levels and badges.
   All drawn in code. Progress is saved on this device only (localStorage), no account.
   Lives in the #play section on the page; the 3D ship opens the same section at the center table. */

const W = window, D = document;
const V = () => W.AMARI_VOICE;
const $ = (s, r = D) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sfx = n => W.OTAI_SOUND ? W.OTAI_SOUND.sfx(n) : V() && V().sfx(n);

/* ================================================================ progress */
const KEY = 'otai-progress';
const P = Object.assign({ xp: 0, dust: 0, badges: {}, tricks: {}, awarded: {}, best: {}, chatDay: '', chatXp: 0 }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } syncSoon(); };

/* ================================================================ ship code: log in with no email
   A kid's progress is saved under a random code like COMET-TIGER-427. That's all we keep:
   no name, no email, no age, nothing typed in chat. Type the code on another device to bring everything back. */
const SB = 'https://kwtdqggywbiysgsfmgtj.supabase.co/rest/v1/rpc/', SB_KEY = 'sb_publishable_0O2D2kAhOj3W-X6CDw7GLA_ZA3O2Mk3';
const W1 = ['COMET', 'ROCKET', 'NOVA', 'ORBIT', 'SOLAR', 'LUNAR', 'STAR', 'GALAXY', 'NEON', 'PIXEL', 'TURBO', 'COSMIC', 'ASTRO', 'LASER', 'SONIC', 'MAGIC', 'GOLDEN', 'COOL', 'SWIFT', 'BRAVE', 'HAPPY', 'LUCKY', 'MIGHTY', 'SUPER', 'QUICK', 'BRIGHT', 'JAZZY', 'FUNKY', 'ZIPPY', 'ROYAL', 'RAPID', 'SPARK', 'BLAZE', 'FROSTY', 'STORMY', 'SUNNY', 'WILD', 'EPIC', 'ULTRA', 'HYPER'];
const W2 = ['TIGER', 'PANDA', 'FALCON', 'OTTER', 'LION', 'EAGLE', 'SHARK', 'WOLF', 'FOX', 'BEAR', 'HAWK', 'ZEBRA', 'GECKO', 'KOALA', 'DOLPHIN', 'RHINO', 'JAGUAR', 'PANTHER', 'RAVEN', 'COBRA', 'BISON', 'MOOSE', 'LLAMA', 'PUFFIN', 'BEETLE', 'ROBOT', 'DRAGON', 'COMET', 'PLANET', 'MOON', 'DRUM', 'BEAT', 'RHYME', 'CROWN', 'MANGO', 'BANJO', 'TROPHY', 'ROCKET', 'BADGER', 'HERON'];
const CODE_RE = /^[A-Z]{3,8}-[A-Z]{3,8}-[0-9]{3}$/;
let shipCode = null; try { shipCode = localStorage.getItem('otai-ship-code'); } catch (e) { }
async function rpc(fn, args) {
  const r = await fetch(SB + fn, { method: 'POST', headers: { 'content-type': 'application/json', apikey: SB_KEY }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(fn + ' ' + r.status); return r.json();
}
async function ensureCode() {
  if (shipCode) return shipCode;
  for (let t = 0; t < 5; t++) {
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const c = pick(W1) + '-' + pick(W2) + '-' + String(100 + Math.floor(Math.random() * 900));
    try { if (await rpc('otai_ship_claim', { p_code: c })) { shipCode = c; try { localStorage.setItem('otai-ship-code', c); } catch (e) { } renderCard(); return c; } } catch (e) { return null; }
  }
  return null;
}
let syncT = 0;
function syncSoon() {
  if (!(P.xp > 0)) return; // nothing worth saving yet, so no code and nothing sent
  clearTimeout(syncT);
  syncT = setTimeout(async () => { const c = await ensureCode(); if (c) rpc('otai_ship_put', { p_code: c, p_data: P }).catch(() => { }); if (P.crew) crewCard(); }, 2500);
}
async function restore(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!CODE_RE.test(code)) return 'That doesn’t look like a ship code. It’s two words and three numbers, like COMET-TIGER-427.';
  let data = null; try { data = await rpc('otai_ship_get', { p_code: code }); } catch (e) { return 'Couldn’t reach the ship. Try again in a minute.'; }
  if (!data || typeof data !== 'object') return 'No ship found with that code. Check the spelling.';
  Object.keys(P).forEach(k => delete P[k]); Object.assign(P, { xp: 0, dust: 0, badges: {}, tricks: {}, awarded: {}, best: {}, chatDay: '', chatXp: 0 }, data);
  if (P.pet && !P.amari) amariNow(); delete P.pet;
  if (P.amari) { const a = P.amari, n = (v, lo, hi, d) => Math.max(lo, Math.min(hi, isFinite(+v) ? +v : d)); P.amari = { energy: n(a.energy, 12, 100, 60), fun: n(a.fun, 0, 100, 60), mess: Math.round(n(a.mess, 0, 5, 0)), messT: 0, brain: Math.round(n(a.brain, 0, 1e5, 0)), care: n(a.care, 0, 1e6, 0), dayN: Math.round(n(a.dayN, 0, 1e5, 0)), dayLast: typeof a.dayLast === 'string' ? a.dayLast.slice(0, 20) : '', stage: Math.round(n(a.stage, 0, 3, 0)), last: Date.now(), seen: Date.now(), gear: Object.fromEntries(GEAR.map(([g]) => [g, !!(a.gear && a.gear[g])])) }; }
  P.dust = Math.max(0, Math.min(1e6, Math.round(+P.dust || 0)));
  if (P.pet) P.pet = (+P.pet.no > 0 && isFinite(+P.pet.dna)) ? { no: Math.round(+P.pet.no), dna: (+P.pet.dna >>> 0) } : null; if (!P.pet) delete P.pet;
  if (P.inv && typeof P.inv === 'object') P.inv = Object.fromEntries(Object.entries(P.inv).filter(([k, v]) => /^[a-z]{2,12}$/.test(k) && v > 0).slice(0, 20).map(([k, v]) => [k, Math.min(99, Math.round(+v) || 0)])); else delete P.inv;
  if (P.reef && typeof P.reef === 'object') { const r = P.reef, ks = ['coral', 'shellby', 'pinch', 'luma']; P.reef = { done: Object.fromEntries(ks.filter(k => r.done && r.done[k]).map(k => [k, 1])), cleared: r.cleared ? Math.round(+r.cleared) || 1 : 0, paid: r.paid ? 1 : 0 }; } else delete P.reef;
  if (P.abilities && typeof P.abilities === 'object') P.abilities = P.abilities.prompt ? { prompt: 1 } : {}; else delete P.abilities;
  if (P.eggs && typeof P.eggs === 'object') P.eggs = Object.fromEntries(Object.entries(P.eggs).filter(([k, v]) => /^egg-[a-z]{2,8}$/.test(k) && typeof v === 'string').slice(0, 8).map(([k, v]) => [k, v.slice(0, 20)])); else delete P.eggs;
  if (Array.isArray(P.newItems)) P.newItems = P.newItems.filter(k => /^[a-z]+-[a-z]+$/.test(k)).slice(0, 30); else delete P.newItems;
  if (P.look && typeof P.look === 'object') { const L = P.look, ok = (v, set, d) => set.includes(v) ? v : d; P.look = { hoodie: ok(L.hoodie, Object.keys(HOODIES), 'gold'), afro: ok(L.afro, ['classic', 'hightop', 'puffs', 'frohawk'], 'classic'), eyes: ok(L.eyes, ['none', 'shades', 'specs', 'stars'], 'none'), neck: ok(L.neck, ['none', 'chain', 'ice'], 'none'), head: ok(L.head, ['none', 'phones', 'crown'], 'none'), wall: ok(L.wall, Object.keys(WALLS), 'warm'), posters: Object.fromEntries(['planet', 'turn', 'boom', 'amari'].map(k => [k, !!(L.posters && L.posters[k])])), furn: Object.fromEntries(['bag', 'lamp', 'lights', 'arcade'].map(k => [k, !!(L.furn && L.furn[k])])) }; } else delete P.look;
  if (P.owned && typeof P.owned === 'object') P.owned = Object.fromEntries(Object.keys(P.owned).filter(k => /^[a-z]+-[a-z]+$/.test(k)).slice(0, 80).map(k => [k, 1])); else delete P.owned;
  if (P.nick && !NAMES.includes(P.nick)) delete P.nick;
  if (P.critter) { const c = P.critter, okS = e => e && SN_COL[e.color] && SN_SHAPE.includes(e.shape); P.critter = CRITTER_NAMES.includes(c.name) ? { name: c.name, food: Math.max(10, Math.min(100, +c.food || 50)), last: Date.now(), best: Math.max(0, Math.min(5, +c.best || 0)), ex: (Array.isArray(c.ex) ? c.ex : []).filter(okS).slice(-40).map(e => ({ color: e.color, shape: e.shape, glow: !!e.glow, good: !!e.good })) } : null; if (!P.critter) delete P.critter; }
  P.xp = Math.max(0, Math.min(1e6, +P.xp || 0));
  if (P.crew && !(typeof P.crew.code === 'string' && /^[A-Z]{5}$/.test(P.crew.code) && typeof P.crew.secret === 'string')) P.crew = null;
  shipCode = code; try { localStorage.setItem('otai-ship-code', code); localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { }
  renderCard(); renderPet(); renderCritter(); renderGames(); renderCrew(); if (P.crew) { crewLoad(); startPoll(); } amariChanged(); D.dispatchEvent(new CustomEvent('otai:restored')); sfx('level'); toast('Welcome back aboard!', '#5eead4');
  return '';
}
const LEVELS = [0, 60, 150, 270, 420, 600, 820, 1080, 1380, 1720];
const RANKS = ['Cadet', 'Cadet II', 'Navigator', 'Navigator II', 'Engineer', 'Engineer II', 'Captain', 'Captain II', 'Commander', 'Legend'];
const level = (xp = P.xp) => { let l = 1; LEVELS.forEach((t, i) => { if (xp >= t) l = i + 1; }); return l; };
const BADGES = {
  first: ['First step', 'Earned your first XP', '#e8b33a'],
  hatch: ['Crib mate', 'Hung out with Amari in the crib', '#ff6bd5'],
  fake: ['Scam sniffer', 'Caught 5 fakes in Real or Fake?', '#ff6b5e'],
  chef: ['Prompt chef', 'Cooked all 3 prompts to 4 out of 4', '#e8b33a'],
  robot: ['Robot trainer', 'Taught the robot and fixed its mistakes', '#5eead4'],
  hunt: ['Lie detector', 'Caught 4 made-up facts', '#b892ff'],
  mission: ['Mechanic', 'Fixed a ship system with a mission', '#5eead4'],
  captain: ['Captain material', 'Reached level 7', '#e8b33a'],
  tamer: ['Critter whisperer', 'Got the stowaway to pick 5 out of 5', '#2fd2b0'],
  builder: ['Builder', 'Built something real in a Builder mission', '#ffd23f'],
  reef: ['Reef saver', 'Restored Prompt Reef', '#ff7a6b']
};
const TRICKS = { fake: 'Scam sniff', chef: 'Recipe flip', robot: 'Sky sort', hunt: 'Lie detect' };
const GEAR = [['shades', 'Shades', 2], ['phones', 'Headphones', 3], ['chain', 'Gold chain', 4], ['crown', 'Crown', 6]];

function badge(k) { if (P.badges[k]) return; P.badges[k] = Date.now(); save(); toast('Badge: ' + BADGES[k][0], BADGES[k][2]); renderCard(); }
function addXP(amount, why, cap) {
  amount = Math.round(amount); if (!(amount > 0)) return;
  if (cap === 'chat') { const d = new Date().toDateString(); if (P.chatDay !== d) { P.chatDay = d; P.chatXp = 0; } amount = Math.min(amount, 30 - P.chatXp); if (amount <= 0) return; P.chatXp += amount; }
  const before = level(); P.xp += amount;
  petTick(); amariNow().energy = Math.min(100, amariNow().energy + amount);
  save(); sfx('xp'); floatXP('+' + amount + ' XP');
  if (!P.badges.first) badge('first');
  const after = level();
  if (after > before) {
    setTimeout(() => { sfx('level'); toast('Level ' + after + ' · ' + RANKS[after - 1], '#5eead4'); petSay(after === 2 || after === 3 || after === 4 || after === 6 ? 'Level up! New drip just dropped. Come see.' : 'Level up! My crib’s getting nicer.'); amariChanged(); }, 350);
    if (after >= 7) badge('captain');
  }
  renderCard(); renderPet(); if (after >= 3 && before < 3) renderCritter();
}
D.addEventListener('otai:xp', e => { const d = e.detail || {}; addXP(d.amount, d.why, d.cap); });

// lesson missions marked done on the page give XP once each
D.addEventListener('click', e => {
  const b = e.target.closest('.done-btn, [data-action="mark-shipped"]'); if (!b) return;
  setTimeout(() => {
    let i = -1;
    const art = b.closest('#lesson-list article'); if (art) i = [...D.querySelectorAll('#lesson-list article')].indexOf(art);
    const t = (b.textContent || '') + ' ' + (b.getAttribute('aria-pressed') || '');
    if (i < 0) { const m = (D.querySelector('#teacher') || D.body).textContent.match(/Lesson (\d)/); i = m ? +m[1] - 1 : 0; }
    if (/undo|✓|true/i.test(t) && !P.awarded['m' + i]) { P.awarded['m' + i] = 1; save(); sfx('fanfare'); addXP(50, 'mission'); badge('mission'); amariChanged(); }
  }, 60);
});

/* ================================================================ little UI helpers */
let toastBox = null;
function toast(text, color) {
  if (!toastBox) { toastBox = D.createElement('div'); toastBox.className = 'pd-toast'; toastBox.setAttribute('role', 'status'); D.body.appendChild(toastBox); }
  const t = D.createElement('div'); t.className = 'pd-toast-i'; t.style.setProperty('--c', color || '#e8b33a'); t.textContent = text; toastBox.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3200);
}
function floatXP(text) {
  const f = D.createElement('div'); f.className = 'pd-float'; f.textContent = text; D.body.appendChild(f);
  setTimeout(() => f.remove(), 1300);
}

/* ================================================================ section skeleton */
function renderCard() {
  const ui = W.__pd; if (!ui) return;
  const l = level(), lo = LEVELS[l - 1], hi = LEVELS[l] || LEVELS[l - 1] + 400, pct = Math.min(100, Math.round((P.xp - lo) / (hi - lo) * 100));
  const got = Object.keys(BADGES).filter(k => P.badges[k]);
  ui.card.innerHTML = `
    <div class="pd-rank"><span class="pd-lvl">${l}</span><div><b>${RANKS[l - 1]}</b><small>${P.xp} XP${LEVELS[l] ? ' · ' + (LEVELS[l] - P.xp) + ' to level ' + (l + 1) : ' · max level'}</small></div></div>
    <div class="pd-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="XP to next level"><i style="width:${pct}%"></i></div>
    <div class="pd-badges" aria-label="Badges">${Object.keys(BADGES).map(k => `<span class="pd-badge${P.badges[k] ? ' on' : ''}" style="--c:${BADGES[k][2]}" title="${esc(BADGES[k][1])}">${esc(BADGES[k][0])}</span>`).join('')}</div>
    <p class="pd-note">${got.length} of ${Object.keys(BADGES).length} badges</p>
    <div class="pd-code">${shipCode
      ? `<span>Your ship code: <b class="pd-code-v">${esc(shipCode)}</b></span><button type="button" class="pd-g" data-c="copy">Copy</button>`
      : `<span>Earn your first XP and you get a ship code. It’s your login. No email needed.</span>`}
      <button type="button" class="pd-g" data-c="use">Have a code?</button></div>
    <div class="pd-code-in" hidden><input class="pd-input" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="COMET-TIGER-427" aria-label="Ship code"><button type="button" class="pd-btn small" data-c="go">Load my ship</button><p class="pd-note"></p></div>
    <p class="pd-note">We don’t ask for your name, email or age. Your code only saves your game progress: XP, badges, stardust, Amari’s look and the crib. Keep it secret like a password.</p>`;
  const cp = $('[data-c="copy"]', ui.card); if (cp) cp.onclick = () => { try { navigator.clipboard.writeText(shipCode); } catch (e) { } cp.textContent = 'Copied'; sfx('pop'); };
  const box = $('.pd-code-in', ui.card);
  $('[data-c="use"]', ui.card).onclick = () => { box.hidden = !box.hidden; if (!box.hidden) $('input', box).focus(); };
  $('[data-c="go"]', ui.card).onclick = async () => { const n = $('.pd-note', box); n.textContent = 'Loading…'; const err = await restore($('input', box).value); if (err) { n.textContent = err; sfx('wrong'); } };
}

/* ================================================================ games list + stage */
const GAMES = [
  { k: 'fake', t: 'Real or Fake?', d: 'Texts, posts and videos. Spot the scam before it gets you.', lesson: 5, c: '#ff6b5e', icon: '⚠' },
  { k: 'chef', t: 'Prompt Chef', d: 'Stack the right ingredients and watch the answer get better live.', lesson: 2, c: '#e8b33a', icon: '✦' },
  { k: 'robot', t: 'Train the Robot', d: 'Teach a tiny AI what flies. Watch it learn, and mess up.', lesson: 3, c: '#5eead4', icon: '⚙' },
  { k: 'hunt', t: 'Hallucination Hunt', d: 'Amari says 3 facts. One is made up. Catch it.', lesson: 1, c: '#b892ff', icon: '◉' },
  { k: 'hype', t: 'Hustle or Hype?', d: 'Real ways to earn with AI, or get-rich traps? Sort them.', lesson: 4, c: '#ffd23f', icon: '$' },
  { k: 'helper', t: 'Build a Helper', d: 'Give a robot helper one clear job. Watch it go from useless to useful.', lesson: 6, c: '#2fd2b0', icon: '◈' }
];
function renderGames() {
  const ui = W.__pd; if (!ui) return;
  ui.games.innerHTML = GAMES.map(g => `
    <button type="button" class="pd-game" data-game="${g.k}" style="--c:${g.c}">
      <span class="pd-gi" aria-hidden="true">${g.icon}</span>
      <b>${g.t}</b><span>${g.d}</span>
      <small>Charges the ${['sensors', 'comms', 'engines', 'fuel', 'shields', 'autopilot'][g.lesson - 1]}${P.best[g.k] != null ? ' · best ' + P.best[g.k] : ''}${P.badges[g.k] ? ' · ✓ badge' : ''}</small>
      <em>Play ›</em>
    </button>`).join('');
}
D.addEventListener('click', e => {
  const g = e.target.closest('.pd-game'); if (g) { openGame(g.dataset.game); return; }
  if (e.target.closest('.pd-back') && !e.target.closest('.ms-stage')) closeGame();
});
function openGame(k) {
  const ui = W.__pd, g = GAMES.find(x => x.k === k); if (!ui || !g) return;
  ui.main.hidden = true; ui.stage.hidden = false; ui.stage.style.setProperty('--c', g.c);
  ui.stage.innerHTML = `<div class="pd-stage-top"><button type="button" class="pd-back">‹ Back to the deck</button><b>${g.t}</b></div><div class="pd-goal" data-goal="${k}">${goalBar(k)}</div><div class="pd-play" aria-live="polite"></div>`;
  sfx('pop'); const box = $('.pd-play', ui.stage);
  runGame(k, box);
  scrollIntoViewSafe(ui.stage);
}
function runGame(k, box) { box.dataset.k = k; delete box.dataset.lock; delete box.dataset.won; ({ fake: b => gameFake(b, 'fake'), hype: b => gameFake(b, 'hype'), chef: b => gameChef(b, 0, 'chef'), helper: b => gameChef(b, 0, 'helper'), robot: gameRobot, hunt: gameHunt })[k](box); }
function closeGame() {
  const ui = W.__pd; if (!ui) return; V() && V().stop();
  ui.stage.hidden = true; ui.stage.innerHTML = ''; ui.main.hidden = false; renderGames(); renderCard(); renderPet();
  scrollIntoViewSafe(sec);
}
function scrollIntoViewSafe(el) {
  const panel = el.closest('#ship-panel-body');
  if (panel) panel.scrollTop = Math.max(0, el.offsetTop - 10);
  else { const r = el.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * .6) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}
// every game reports to life.js: right answers earn stardust and grow Amari's brain, finishing can fix a ship system
const gameEv = (k, type, score) => D.dispatchEvent(new CustomEvent('otai:game', { detail: { k, type, score } }));
const goalBar = k => W.OTAI_LIFE && W.OTAI_LIFE.banner ? W.OTAI_LIFE.banner(k) : '';
function setBest(k, score) { if (P.best[k] == null || score > P.best[k]) { P.best[k] = score; save(); } }
function finishScreen(box, k, title, line, again, score) {
  const beat = BEAT && BEAT.k === k ? (score != null && score > BEAT.s ? 'You beat your friend’s ' + BEAT.s + '! Send it back.' : score === BEAT.s ? 'Tied with your friend. Run it back?' : score != null ? 'Your friend still has you at ' + BEAT.s + '. Run it back.' : '') : '';
  box.innerHTML = `<div class="pd-done"><p class="pd-k">done</p><h3>${esc(title)}</h3><p>${esc(line)}</p>${beat ? `<p class="pd-beat-res">${esc(beat)}</p>` : ''}
    <div class="pd-row">${score != null ? '<button type="button" class="pd-btn" data-a="dare">Challenge a friend</button>' : ''}<button type="button" class="pd-btn${score != null ? ' ghost' : ''}" data-a="again">Play again</button><button type="button" class="pd-btn ghost pd-back">Back to the deck</button></div><p class="pd-note pd-dare-note"></p></div>`;
  $('[data-a="again"]', box).onclick = again;
  const d = $('[data-a="dare"]', box); if (d) d.onclick = () => dare(k, score, $('.pd-dare-note', box));
}
/* beat my score: a link with only the game and the score in it. No names, nothing about the player. */
const BEAT = (() => { const m = location.search.match(/[?&]beat=(fake|hunt|chef)\.(\d{1,2})\b/); return m ? { k: m[1], s: +m[2] } : null; })();
async function dare(k, score, note) {
  const g = GAMES.find(x => x.k === k), url = location.origin + '/?beat=' + k + '.' + score + '#play';
  const text = 'I got ' + score + ' on ' + g.t + ' on Our Turn AI. Bet you can’t beat it.';
  try { if (navigator.share) { await navigator.share({ title: 'Beat my score', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); note.textContent = 'Link copied. Paste it to your friend.'; sfx('pop'); }
  catch (e) { note.textContent = 'Send your friend this link: ' + url; }
}
function beatBanner() {
  const ui = W.__pd; if (!ui || !BEAT) return;
  const g = GAMES.find(x => x.k === BEAT.k); if (!g) return;
  const max = { fake: 6, hunt: 5, chef: 3 }[BEAT.k];
  const b = D.createElement('div'); b.className = 'pd-beat'; b.style.setProperty('--c', g.c);
  b.innerHTML = `<b>A friend challenged you.</b> They got ${BEAT.s} out of ${max} on ${esc(g.t)}. Can you beat it? <button type="button" class="pd-btn small">Play ${esc(g.t)} ›</button>`;
  $('button', b).onclick = () => openGame(BEAT.k);
  ui.card.parentNode.insertBefore(b, ui.card);
  if (!H_SHIP()) setTimeout(() => sec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400);
}
const H_SHIP = () => D.documentElement.classList.contains('ship-on');
// Amari's line inside a game: typed out with his babble voice
function amariLine(el, text) {
  el.textContent = '';
  const v = V(); if (!v) { el.textContent = text; return; }
  v.babble(text, { speed: 58, pitch: 205, onChar: i => el.textContent = text.slice(0, i) });
}

/* ---------------------------------------------------------------- Real or Fake? (Lesson 5) */
const FAKES = [
  { kind: 'Text message', from: 'Unknown number', body: 'USPS: Your package is on hold because of an unpaid $1.99 fee. Pay within 12 hours or it goes back: usps-redeliver-help.com', fake: true, why: 'Rush, a tiny fee, and a link that isn’t the real post office site. Never pay from a text link. Open the real app or site yourself.' },
  { kind: 'Text message', from: 'Bright Smile Dental', body: 'Hi! Reminder: your cleaning is Tue at 3:00 PM. Reply C to confirm, or call the office to reschedule.', fake: false, why: 'No link, no money, no rush. It just reminds you. If you’re ever unsure, call the number you already have for them.' },
  { kind: 'Voice note', from: '“Mom”', body: '“Baby, it’s me. I lost my phone and I’m in trouble. Send $300 in gift cards right now and don’t tell anybody.”', fake: true, why: 'AI can copy a voice from a few seconds of video. Rush plus secrecy plus gift cards means stop. Hang up and call her real number. Families should have a code word.' },
  { kind: 'Post', from: '@TheRealNewzz · 2M likes', body: 'BREAKING: Scientists say chocolate milk now counts as a full serving of vegetables.', fake: true, why: 'No real source, no date, and a name made to look like news. Likes don’t make it true. Search it: real news would be on more than one trusted site.' },
  { kind: 'Email', from: 'Your school', body: 'Picture day is Friday. Forms came home in folders. Wear your best fit!', fake: false, why: 'No link to click, no money asked, matches what you already know. Still, if anything feels off, ask a teacher in person.' },
  { kind: 'DM', from: '@famous.rapper.giveaway', body: 'Yo it’s really me! Giving $1,000 to my first 50 fans. Just send $25 to unlock your prize.', fake: true, why: 'Real giveaways never make you pay to win. Fake accounts copy famous names. Check the official, verified page.' },
  { kind: 'Video', from: 'Shared in a group chat', body: 'Clip of the President saying school is cancelled forever. The mouth moves a little off from the words, and the voice sounds flat.', fake: true, why: 'Lips off from the words, flat voice, weird blinks or blurry edges are deepfake signs. Check if real news outlets show the same clip.' },
  { kind: 'Text message', from: 'Your bank?', body: 'Alert: suspicious login. Verify your password now at secure-bank-check.net or your account will be locked.', fake: true, why: 'Banks don’t ask for your password by text. The link isn’t your bank. Open your bank’s real app or call the number on your card.' },
  { kind: 'Pop-up', from: 'Game site', body: 'FREE 10,000 game coins! Just log in with your game username and password here.', fake: true, why: 'Coin generators steal accounts. Never type your password on a page you didn’t open yourself from the real game.' },
  { kind: 'Notice', from: 'Your public library', body: 'Free homework help after school on Tuesdays. Just stop by the front desk.', fake: false, why: 'Nothing to pay, nothing to click, nothing secret. You can confirm it on the library’s own site or by walking in.' }
];
const HYPES = [
  { kind: 'Ad', from: '@AIMillionaireMindset', body: 'Make $5,000 a week with AI! Buy my $497 course and just copy and paste.', fake: true, why: 'Big money, pay first, no real skill. The course is what they’re really selling. Real money comes from real work for real people.' },
  { kind: 'Real story', from: 'A teen on your block', body: 'A neighbor pays her $20 to make flyers for a bake sale. She uses AI to brainstorm, then designs them and checks every word.', fake: false, why: 'A real person, a real job, AI as a helper, a fair price. That’s a real hustle.' },
  { kind: 'Video', from: 'Side-hustle guru', body: 'AI writes 100 books a day and you sell them on autopilot. Zero work, pure profit.', fake: true, why: 'If it takes zero work, everybody’s doing it and nobody’s buying. Stores pull spammy AI books.' },
  { kind: 'Real story', from: 'Your cousin', body: 'He’s good at drawing. He uses AI to practice new styles, then sells custom pet portraits to people he knows.', fake: false, why: 'His skill, AI to practice, real customers. AI helps him get better. It doesn’t replace him.' },
  { kind: 'Text message', from: 'Unknown number', body: 'Earn $300 a day just liking posts! Send $40 to unlock your account.', fake: true, why: 'Paying to get a job is a scam. Real jobs pay you, not the other way around.' },
  { kind: 'Real story', from: 'A high schooler', body: 'She uses AI to make a study guide, double-checks it, then tutors younger kids for $10 an hour.', fake: false, why: 'Real help, checked work, fair price. Checking the AI’s work is what makes it trustworthy.' },
  { kind: 'Post', from: '@CryptoBotKing', body: 'My secret AI trading bot doubles your money every week. Guaranteed.', fake: true, why: 'Nobody can guarantee money doubling. Secret plus guaranteed means scam.' },
  { kind: 'Real story', from: 'A small shop owner', body: 'She has AI draft a product description, then rewrites it so it sounds like her.', fake: false, why: 'AI drafts, a human edits and owns it. That’s how real businesses use it.' }
];
const DECKS = {
  fake: { items: () => FAKES, n: 6, q: 'Real or fake?', yes: 'Real', no: 'Fake', yesW: 'real', noW: 'fake', win: 5,
    good: 'Scam sniffer. Nobody’s playing you. Teach the 60-second check to somebody today.', meh: 'Run it back. Look for rush, secrets, money and weird links.' },
  hype: { items: () => HYPES, n: 6, q: 'Legit hustle or hype?', yes: 'Legit', no: 'Hype', yesW: 'legit', noW: 'hype', win: 5,
    good: 'You can smell hype a mile away. Real money comes from a real skill, real people and work you check.', meh: 'Run it back. Watch for pay-first, guaranteed, secret and zero work.' }
};
function gameFake(box, key = 'fake') {
  const D2 = DECKS[key], rounds = shuffle(D2.items()).slice(0, D2.n); let i = 0, score = 0;
  const show = () => {
    if (i >= rounds.length) {
      setBest(key, score + '/' + D2.n); addXP(20, key); gameEv(key, 'done', score);
      if (score >= D2.win && key === 'fake') { badge('fake'); P.tricks.fake = 1; save(); }
      return finishScreen(box, key, score + ' out of ' + D2.n, score >= D2.win ? D2.good : D2.meh, () => gameFake(box, key), key === 'fake' ? score : null);
    }
    const r = rounds[i];
    box.innerHTML = `<p class="pd-k">round ${i + 1} of ${D2.n} · score ${score}</p>
      <div class="pd-msg"><span class="pd-msg-k">${esc(r.kind)}</span><b>${esc(r.from)}</b><p>${esc(r.body)}</p></div>
      <h3 class="pd-q">${D2.q}</h3>
      <div class="pd-row"><button type="button" class="pd-btn big teal" data-v="0">${D2.yes}</button><button type="button" class="pd-btn big red" data-v="1">${D2.no}</button></div>
      <p class="pd-why" hidden></p>`;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      if (box.dataset.lock) return; box.dataset.lock = 1;
      const right = (b.dataset.v === '1') === r.fake; if (right) { score++; sfx('right'); addXP(8, key); gameEv(key, 'right'); } else sfx('wrong');
      b.classList.add(right ? 'good' : 'bad');
      const why = $('.pd-why', box); why.hidden = false;
      why.innerHTML = `<b>${right ? 'You got it.' : 'Nah.'} It’s ${r.fake ? D2.noW : D2.yesW}.</b> <span></span>`;
      amariLine($('span', why), r.why);
      const nx = D.createElement('button'); nx.type = 'button'; nx.className = 'pd-btn'; nx.textContent = i + 1 < rounds.length ? 'Next ›' : 'See my score';
      nx.onclick = () => { V() && V().stop(); delete box.dataset.lock; i++; show(); }; why.after(nx);
    });
  };
  show();
}

/* ---------------------------------------------------------------- Prompt Chef (Lesson 2) */
const RECIPES = [
  { name: 'Story time', base: 'Write a story.',
    parts: { who: 'for my 7-year-old cousin', want: '5 short sentences, funny ending', details: 'about a dragon named Zuri who’s scared of the dark', limits: 'nothing scary, easy words' },
    out: ['Once upon a time there was a creature who went on a long journey and learned many things about life and friendship. In the end, everything changed forever. The end.',
      'Zuri was a dragon who was scared of the dark. One night the lights went out. Zuri hid under a blanket, then looked outside and saw the stars. Zuri felt better. The end.',
      'Zuri the dragon was scared of the dark, so Zuri slept with 47 night-lights. One night, all 47 went out! Zuri peeked outside and saw a million stars winking back. Now Zuri says goodnight to the stars. And sleeps with just one night-light, shaped like a star.'] },
  { name: 'Study plan', base: 'Help me study.',
    parts: { who: 'I’m in 8th grade', want: 'a 5-day plan, 20 minutes a day', details: 'math test Friday on fractions', limits: 'make day 5 a practice quiz' },
    out: ['Studying is important! Make a schedule, take breaks, get good sleep, and review your notes. You got this!',
      'Fractions plan: Day 1, what a fraction is. Day 2, adding. Day 3, subtracting. Day 4, multiplying. Day 5, study everything.',
      '8th grade fractions, 20 minutes a day. Mon: equivalent fractions, 10 problems. Tue: add and subtract with different bottoms. Wed: multiply. Thu: divide (flip and multiply). Fri: 15-question practice quiz, then fix what you missed.'] },
  { name: 'Party plan', base: 'Plan a party.',
    parts: { who: 'for my little sister turning 9', want: 'a checklist with times', details: 'she loves space and slime', limits: 'under $60, at home' },
    out: ['Great parties need food, music, decorations and guests! Pick a theme, send invitations, and have fun!',
      'Space party for a 9-year-old: star decorations, a slime station, space snacks, and a planet game.',
      'Space slime party at home, under $60. 2:00 guests land (glow-star decor, $8). 2:15 make galaxy slime ($15). 3:00 planet scavenger hunt ($6). 3:30 rocket cupcakes ($14). 4:00 sing, and everyone takes slime home. About $43 total.'] }
];
const HELPERS = [
  { name: 'Homework helper', base: 'Help me with homework.',
    parts: { job: 'one job: sort my assignments into due this week and later', when: 'every Sunday night', steps: 'list each one with its due date and how long it takes', check: 'I check the dates against my planner' },
    out: ['Sure! Homework is important. Stay organized and do your best!',
      'Here are your assignments sorted by due date.',
      'Sunday plan. Due this week: math worksheet (Tue, 30 min), science lab (Thu, 45 min). Later: book report (next Fri, about 2 hours, start Wed). Check these dates against your planner before you trust them.'] },
  { name: 'Shop helper', base: 'Help with my shop.',
    parts: { job: 'one job: answer customer questions about shipping', when: 'whenever someone messages', steps: 'use only my shipping page and keep it short and friendly', check: 'anything it isn’t sure about comes to me' },
    out: ['Thanks for reaching out! We’ll get back to you soon!',
      'Shipping takes 3 to 5 days.',
      'Hi! Orders ship in 3 to 5 days and you get a tracking link by email. Need it faster? I’m sending that question to the owner, who’ll answer today.'] }
];
const CHEF_SETS = {
  chef: { list: RECIPES, names: { who: 'Who it’s for', want: 'What you want back', details: 'The details', limits: 'The limits' }, decoys: ['make it really good', 'please and thank you', 'you’re the smartest AI ever', 'ASAP!!!'],
    pot: 'your prompt', out: 'what AI gives you back', unit: 'recipe', next: 'Next recipe ›',
    win: 'Look at the difference. Same AI, way better answer, because you told it who, what, the details and the limits.',
    end: ['Head chef', 'Who it’s for, what you want back, the details, the limits. That’s every strong prompt, for any AI.'] },
  helper: { list: HELPERS, names: { job: 'One clear job', when: 'When it runs', steps: 'The steps', check: 'What you check' }, decoys: ['be super smart', 'do everything for me', 'never make mistakes', 'work on all my stuff 24/7'],
    pot: 'your helper’s instructions', out: 'what your helper does', unit: 'helper', next: 'Next helper ›',
    win: 'Now it’s useful. One job, when it runs, the steps, and what you double-check. That’s how real AI helpers get built.',
    end: ['Helper builder', 'One job, when it runs, the steps, what you check. Real AI helpers, the ones people call agents, are built exactly like that.'] }
};
function gameChef(box, ri = 0, set = 'chef') {
  const C = CHEF_SETS[set], RECIPES = C.list, PART_NAMES = C.names, DECOYS = C.decoys, last = RECIPES.length - 1;
  const r = RECIPES[ri]; const on = {};
  const chips = shuffle([...Object.keys(r.parts).map(k => ({ k, t: r.parts[k] })), ...shuffle(DECOYS).slice(0, 2).map(t => ({ k: null, t }))]);
  box.innerHTML = `<p class="pd-k">${C.unit} ${ri + 1} of ${RECIPES.length} · ${esc(r.name)}</p>
    <div class="pd-chef">
      <div class="pd-pot"><span class="pd-msg-k">${C.pot}</span><p class="pd-prompt"></p></div>
      <div class="pd-meter" aria-label="Prompt strength"><i></i><i></i><i></i><i></i></div>
      <div class="pd-chips">${chips.map((c, j) => `<button type="button" class="pd-chip" data-j="${j}">+ ${esc(c.t)}</button>`).join('')}</div>
      <div class="pd-out"><span class="pd-msg-k">${C.out}</span><p class="pd-ans"></p><ul class="pd-check"></ul></div>
      <p class="pd-why pd-quip" hidden></p>
    </div>`;
  const draw = () => {
    const n = Object.keys(on).length;
    $('.pd-prompt', box).textContent = r.base.replace(/\.$/, '') + (n ? ' ' + Object.keys(r.parts).filter(k => on[k]).map(k => r.parts[k]).join(', ') : '') + '.';
    box.querySelectorAll('.pd-meter i').forEach((m, j) => m.classList.toggle('on', j < n));
    $('.pd-ans', box).textContent = r.out[n >= 4 ? 2 : n >= 2 ? 1 : 0];
    $('.pd-check', box).innerHTML = Object.keys(PART_NAMES).map(k => `<li class="${on[k] ? 'ok' : ''}">${on[k] ? '✓' : '✗'} ${PART_NAMES[k]}</li>`).join('');
    if (n >= 4 && !box.dataset.won) {
      box.dataset.won = 1; sfx('right'); addXP(12, set); gameEv(set, 'right');
      const q = $('.pd-quip', box); q.hidden = false; q.innerHTML = '<b>4 out of 4.</b> <span></span>';
      amariLine($('span', q), C.win);
      const nx = D.createElement('button'); nx.type = 'button'; nx.className = 'pd-btn'; nx.textContent = ri < last ? C.next : 'Finish';
      nx.onclick = () => {
        V() && V().stop();
        delete box.dataset.won;
        if (ri < last) gameChef(box, ri + 1, set);
        else { setBest(set, RECIPES.length + '/' + RECIPES.length); addXP(20, set); gameEv(set, 'done', RECIPES.length); if (set === 'chef') { badge('chef'); P.tricks.chef = 1; } save(); finishScreen(box, set, C.end[0], C.end[1], () => gameChef(box, 0, set), set === 'chef' ? 3 : null); }
      };
      q.after(nx);
    }
  };
  box.querySelectorAll('.pd-chip').forEach(b => b.onclick = () => {
    const c = chips[+b.dataset.j];
    if (!c.k) { sfx('wrong'); b.disabled = true; b.classList.add('bad'); const q = $('.pd-quip', box); q.hidden = false; q.innerHTML = '<b>Doesn’t help.</b> <span></span>'; amariLine($('span', q), '“' + c.t + '” sounds nice, but it doesn’t tell ' + (set === 'helper' ? 'the helper what to actually do' : 'the AI anything new') + '. Pick something that does.'); return; }
    on[c.k] = !on[c.k]; b.classList.toggle('on', !!on[c.k]); sfx('pop'); draw();
  });
  draw();
}

/* ---------------------------------------------------------------- Train the Robot (Lesson 1) */
const THINGS = {
  bird: ['🐦', 'Bird', ['wings', 'feathers', 'animal', 'small'], 1], dog: ['🐶', 'Dog', ['animal', 'legs', 'fur'], 0],
  plane: ['✈️', 'Plane', ['wings', 'machine', 'big'], 1], fish: ['🐟', 'Fish', ['animal', 'swims', 'small'], 0],
  butterfly: ['🦋', 'Butterfly', ['wings', 'animal', 'small'], 1], car: ['🚗', 'Car', ['machine', 'wheels', 'big'], 0],
  eagle: ['🦅', 'Eagle', ['wings', 'feathers', 'animal', 'big'], 1], cat: ['🐱', 'Cat', ['animal', 'legs', 'fur'], 0],
  heli: ['🚁', 'Helicopter', ['machine', 'big', 'blades'], 1], penguin: ['🐧', 'Penguin', ['wings', 'feathers', 'animal', 'swims'], 0],
  bee: ['🐝', 'Bee', ['wings', 'animal', 'small'], 1], turtle: ['🐢', 'Turtle', ['animal', 'legs', 'swims'], 0],
  duck: ['🦆', 'Duck', ['wings', 'feathers', 'animal', 'swims'], 1]
};
function predict(train, f) {
  let best = null, bs = -1;
  train.forEach(t => { const g = THINGS[t.k][2]; const inter = g.filter(x => f.includes(x)).length, uni = new Set([...g, ...f]).size; const s = inter / uni; if (s > bs) { bs = s; best = t; } });
  return { label: best ? best.label : 0, like: best ? best.k : null, sure: Math.round(bs * 100) };
}
function gameRobot(box) {
  const TRAIN = ['bird', 'dog', 'plane', 'fish', 'butterfly', 'car'], TEST = ['eagle', 'cat', 'heli', 'penguin', 'bee', 'turtle'];
  const train = []; let i = 0, round = 1;
  const teach = () => {
    if (i >= TRAIN.length) return test();
    const t = THINGS[TRAIN[i]];
    box.innerHTML = `<p class="pd-k">step 1 · teach the robot · ${i + 1} of ${TRAIN.length}</p>
      <div class="pd-robot"><div class="pd-bot" aria-hidden="true"><i></i><i></i></div><p class="pd-bot-say">Show me. Does this one fly?</p></div>
      <div class="pd-thing"><span>${t[0]}</span><b>${t[1]}</b></div>
      <div class="pd-row"><button type="button" class="pd-btn big" data-l="1">Flies</button><button type="button" class="pd-btn big ghost" data-l="0">Doesn’t fly</button></div>
      <p class="pd-mem">Robot’s memory: ${train.map(x => THINGS[x.k][0] + (x.label ? '↑' : '↓')).join(' ') || 'empty'}</p>`;
    box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { sfx('pop'); train.push({ k: TRAIN[i], label: +b.dataset.l }); i++; teach(); });
  };
  const test = (list = TEST) => {
    const res = list.map(k => { const p = predict(train, THINGS[k][2]); return { k, ...p, right: p.label === THINGS[k][3] }; });
    const score = res.filter(r => r.right).length;
    box.innerHTML = `<p class="pd-k">step 2 · the robot takes a test${round > 1 ? ' again' : ''}</p>
      <div class="pd-robot"><div class="pd-bot" aria-hidden="true"><i></i><i></i></div><p class="pd-bot-say">Beep. I’ve never seen these. Guessing from what you showed me…</p></div>
      <ul class="pd-tests">${res.map(r => `<li class="${r.right ? 'ok' : 'no'}"><span>${THINGS[r.k][0]}</span><b>${THINGS[r.k][1]}</b><em>${r.label ? 'flies' : 'doesn’t fly'}</em><small>looks like ${THINGS[r.like][0]} · ${r.right ? '✓' : '✗ wrong'}</small></li>`).join('')}</ul>
      <p class="pd-why"><b>${score} out of ${list.length}.</b> <span></span></p><div class="pd-row pd-next"></div>`;
    const wrong = res.filter(r => !r.right);
    sfx(wrong.length ? 'wrong' : 'right'); addXP(score * 4, 'robot'); if (score) gameEv('robot', 'right');
    const mislabeled = train.some(t => t.label !== THINGS[t.k][3]);
    const line = !wrong.length ? 'Perfect. But notice: it only got smart because you showed it the tricky ones.'
      : mislabeled ? 'Some of what you taught it was wrong, so it learned it wrong. Bad examples in, bad answers out. That happens to real AI too.'
        : `It got ${wrong.map(r => THINGS[r.k][1].toLowerCase()).join(' and ')} wrong. It never saw anything like ${wrong.length > 1 ? 'those' : 'that'}, so it copied the closest thing it knew. AI doesn’t understand. It matches patterns.`;
    amariLine($('.pd-why span', box), line);
    const nx = $('.pd-next', box);
    if (wrong.length && round === 1) {
      const b = D.createElement('button'); b.type = 'button'; b.className = 'pd-btn'; b.textContent = 'Teach it the ones it missed ›';
      b.onclick = () => { V() && V().stop(); fix(wrong.map(r => r.k)); }; nx.appendChild(b);
    } else {
      const b = D.createElement('button'); b.type = 'button'; b.className = 'pd-btn'; b.textContent = 'One more test ›';
      b.onclick = () => { V() && V().stop(); bonus(); }; nx.appendChild(b);
    }
  };
  const fix = (keys) => {
    let j = 0;
    const one = () => {
      if (j >= keys.length) { round = 2; return test(); }
      const t = THINGS[keys[j]];
      box.innerHTML = `<p class="pd-k">step 3 · fix its mistakes · ${j + 1} of ${keys.length}</p>
        <div class="pd-thing"><span>${t[0]}</span><b>${t[1]}</b></div>
        <div class="pd-row"><button type="button" class="pd-btn big" data-l="1">Flies</button><button type="button" class="pd-btn big ghost" data-l="0">Doesn’t fly</button></div>`;
      box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { sfx('pop'); train.push({ k: keys[j], label: +b.dataset.l }); j++; one(); });
    };
    one();
  };
  const bonus = () => {
    const p = predict(train, THINGS.duck[2]); const right = p.label === 1;
    box.innerHTML = `<p class="pd-k">bonus · a brand new one</p>
      <div class="pd-thing"><span>🦆</span><b>Duck</b></div>
      <div class="pd-robot"><div class="pd-bot" aria-hidden="true"><i></i><i></i></div><p class="pd-bot-say">Looks like ${THINGS[p.like][0]}. So… ${p.label ? 'it flies!' : 'it doesn’t fly.'}</p></div>
      <p class="pd-why"><b>${right ? 'Right!' : 'Wrong. Ducks fly.'}</b> <span></span></p><div class="pd-row pd-next"></div>`;
    amariLine($('.pd-why span', box), right ? 'Nice. The more good examples you give it, the better it guesses.' : 'A duck has wings, feathers and swims, just like the penguin you taught it. So it guessed the same. That’s why AI needs lots of good examples, and why you check its answers.');
    const b = D.createElement('button'); b.type = 'button'; b.className = 'pd-btn'; b.textContent = 'Finish';
    b.onclick = () => { V() && V().stop(); setBest('robot', 'trained'); addXP(20, 'robot'); gameEv('robot', 'done', 1); badge('robot'); P.tricks.robot = 1; save(); finishScreen(box, 'robot', 'Robot trained', 'Real AI learns the same way, from millions of examples. Good examples, better AI. Bad examples, bad AI.', () => gameRobot(box)); };
    $('.pd-next', box).appendChild(b);
  };
  teach();
}

/* ---------------------------------------------------------------- Hallucination Hunt (Lesson 1) */
const HUNTS = [
  [['An octopus has three hearts.', 'Sharks have been around longer than trees.', 'You can easily see the Great Wall of China from the Moon with just your eyes.'], 2, 'From the Moon the wall is way too thin to see. Astronauts have said so.'],
  [['Honey sealed tight can last for thousands of years.', 'A day on Venus is longer than its whole year.', 'Goldfish can only remember things for 3 seconds.'], 2, 'Goldfish can remember things for months. People have trained them to do tricks.'],
  [['Lightning never strikes the same place twice.', 'The Empire State Building gets hit by lightning many times every year.', 'To scientists, bananas count as berries.'], 0, 'Lightning hits tall things over and over. That’s why buildings have lightning rods.'],
  [['The Eiffel Tower gets a little taller in summer heat.', 'People only use 10 percent of their brains.', 'A group of crows is called a murder.'], 1, 'You use pretty much all of your brain, just different parts for different things.'],
  [['Wombat poop comes out shaped like cubes.', 'Bulls charge because they hate the color red.', 'Sea otters sometimes hold hands while they sleep so they don’t drift apart.'], 1, 'Bulls can’t see red well. They charge at the cape because it moves.'],
  [['Garrett Morgan, a Black inventor, patented an early traffic signal.', 'Katherine Johnson’s math helped NASA send astronauts to space.', 'George Washington Carver invented peanut butter.'], 2, 'Carver found hundreds of uses for peanuts, but peanut butter was around before him.'],
  [['AI can sound totally sure and still be wrong.', 'AI chatbots look up and double-check every fact before they answer.', 'Some AI tools can copy a person’s voice from a short recording.'], 1, 'Many chatbots don’t check anything. They predict words that sound right. That’s exactly why you verify.']
];
function gameHunt(box) {
  const rounds = shuffle(HUNTS).slice(0, 5); let i = 0, score = 0;
  const show = () => {
    if (i >= rounds.length) {
      setBest('hunt', score + '/5'); addXP(20, 'hunt'); gameEv('hunt', 'done', score);
      if (score >= 4) { badge('hunt'); P.tricks.hunt = 1; save(); }
      return finishScreen(box, 'hunt', score + ' out of 5', score >= 4 ? 'Lie detector. AI makes stuff up and says it with a straight face. You don’t fall for it.' : 'AI says made-up stuff like it’s facts. Run it back and trust your gut, then check.', () => gameHunt(box), score);
    }
    const [facts, lie, truth] = rounds[i]; const order = shuffle([0, 1, 2]);
    box.innerHTML = `<p class="pd-k">round ${i + 1} of 5 · caught ${score}</p>
      <div class="pd-robot amari"><p class="pd-bot-say">Here are three facts. One of them I made up. Which one?</p></div>
      <div class="pd-facts">${order.map(j => `<button type="button" class="pd-fact" data-j="${j}">${esc(facts[j])}</button>`).join('')}</div>
      <p class="pd-why" hidden></p>`;
    amariLine($('.pd-bot-say', box), 'Here are three facts. One of them I made up. Which one?');
    box.querySelectorAll('.pd-fact').forEach(b => b.onclick = () => {
      if (box.dataset.lock) return; box.dataset.lock = 1;
      const right = +b.dataset.j === lie; if (right) { score++; sfx('right'); addXP(8, 'hunt'); gameEv('hunt', 'right'); } else sfx('wrong');
      box.querySelectorAll('.pd-fact').forEach(x => x.classList.add(+x.dataset.j === lie ? 'lie' : 'true'));
      const why = $('.pd-why', box); why.hidden = false; why.innerHTML = `<b>${right ? 'Caught it.' : 'Got you.'} That one’s made up.</b> <span></span>`;
      amariLine($('span', why), truth + ' To check a fact, look for two trusted sources that agree.');
      const nx = D.createElement('button'); nx.type = 'button'; nx.className = 'pd-btn'; nx.textContent = i + 1 < rounds.length ? 'Next ›' : 'See my score';
      nx.onclick = () => { V() && V().stop(); delete box.dataset.lock; i++; show(); }; why.after(nx);
    });
  };
  show();
}

/* ================================================================ crews: friends by code
   Start a crew, share the 5-letter code, friends join. You see each other's pet, level and badges,
   and can send emotes. No typing, no names, no strangers. */
const EMOTES = { wave: '👋', fire: '🔥', party: '🎉', hundred: '💯', robot: '🤖', alien: '👽' };
let crewView = null, crewPoll = 0, crewMsg = '';
function mySecret() { const a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); }
function myCard() { const a = amariNow(); return { nick: NAMES.includes(P.nick) ? P.nick : null, lvl: level(), xp: P.xp, badges: Object.keys(P.badges).length, gear: GEAR.filter(([g]) => a.gear[g]).map(([g]) => g), look: lookNow(), brain: brainLvl(), mess: a.mess || 0, stage: stageNow(), kind: kindNow() === 'girl' ? 'girl' : 'boy', dna: P.pet ? P.pet.dna : null, no: P.pet ? P.pet.no : null }; }
// visiting a crewmate's crib: see their Amari and his crib, leave a sticker, send a gift. Preset things only, no words.
const STICKERS = { star: '⭐', heart: '💜', fire: '🔥', rocket: '🚀', crown: '👑', alien: '👽', hundred: '💯', music: '🎵' };
let crewVisit = null;
async function crewClaim() {
  if (!P.crew) return;
  let got = []; try { got = await rpc('otai_crew_claim', { p_code: P.crew.code, p_secret: P.crew.secret }); } catch (e) { return; }
  if (!Array.isArray(got) || !got.length) return;
  const shop = (W.OTAI_LIFE && W.OTAI_LIFE.shop) || [];
  got.forEach(g => {
    const it = shop.find(x => x[0] + '-' + x[1] === g.item); if (!it) return;
    lookNow(); P.owned[g.item] = 1;
    toast((NAMES.includes(g.from) ? g.from : 'A crewmate') + ' sent your Amari the ' + it[2].toLowerCase() + '! 🎁', '#ff6bd5');
  });
  save(); sfx('fanfare'); W.OTAI_LIFE && W.OTAI_LIFE.renderShop && W.OTAI_LIFE.renderShop();
}
function visitView(box, r) {
  const c = r.card || {}, nm = NAMES.includes(c.nick) ? c.nick : 'Crewmate', L = c.look || {}, W2 = WALLS[L.wall] || WALLS.warm;
  const shop = (W.OTAI_LIFE && W.OTAI_LIFE.shop) || [];
  const stuff = [...Object.keys(L.posters || {}).map(k => 'posters-' + k), ...Object.keys(L.furn || {}).map(k => 'furn-' + k)].map(k => (shop.find(x => x[0] + '-' + x[1] === k) || [])[2]).filter(Boolean);
  const giftable = shop.filter(x => x[3] > 0);
  const html = `<p class="pd-k">visiting ${esc(nm)}’s crib</p>
    <div class="vs-room" style="background:linear-gradient(${W2[0]},${W2[1]})">${amariSVG((c.mess || 0) >= 3 ? 'messy' : 'happy', Object.assign({ hoodie: 'gold', afro: 'classic', eyes: 'none', neck: 'none', head: 'none' }, L), { stage: +c.stage || 0, kind: c.kind === 'girl' ? 'girl' : 'boy', dna: c.dna != null ? Object.assign(dnaOf(c.dna), { no: c.no }) : LOANER })}
      <div class="vs-stick">${(r.stickers || []).slice(0, 12).map(s2 => `<span title="from ${esc(NAMES.includes(s2.from) ? s2.from : 'a crewmate')}">${STICKERS[s2.s] || ''}</span>`).join('')}</div></div>
    <h3 class="pd-pet-name">${esc(nm)}’s Amari <small>· level ${Math.max(1, Math.min(10, +c.lvl || 1))} · brain ${Math.max(1, +c.brain || 1)}</small></h3>
    <p class="pd-pet-help">${stuff.length ? (c.kind === 'girl' ? 'In her crib: ' : 'In his crib: ') + stuff.map(esc).join(', ') + '.' : 'His crib is still pretty empty.'}${(c.mess || 0) ? ' Kinda messy in here though.' : ''}</p>
    <p class="pd-label">Leave a sticker on his wall</p>
    <div class="pd-emotes">${Object.entries(STICKERS).map(([k, e]) => `<button type="button" class="pd-g" data-st="${k}" aria-label="${k} sticker">${e}</button>`).join('')}</div>
    <p class="pd-label">Send a gift <small>(it comes out of your ✦ ${P.dust || 0})</small></p>
    <div class="vs-gifts">${giftable.map(x => `<button type="button" class="pd-g" data-gift="${x[0]}-${x[1]}"${(P.dust || 0) < x[3] ? ' disabled' : ''}>${esc(x[2])} · ✦ ${x[3]}</button>`).join('')}</div>
    <p class="pd-note vs-msg">${esc(crewMsg)}</p>
    <div class="pd-row"><button type="button" class="pd-btn small ghost" data-c="back">‹ Back to the crew</button></div>`;
  box.innerHTML = html; box.__h = '';
  $('[data-c="back"]', box).onclick = () => { crewVisit = null; crewMsg = ''; sfx('pop'); renderCrew(); };
  const drop = async (kind, item) => { try { return await rpc('otai_crew_drop', { p_code: P.crew.code, p_secret: P.crew.secret, p_to: r.id, p_kind: kind, p_item: item }); } catch (e) { return false; } };
  box.querySelectorAll('[data-st]').forEach(b => b.onclick = async () => { sfx('pop'); const ok = await drop('sticker', b.dataset.st); crewMsg = ok ? 'Sticker left on ' + nm + '’s wall.' : 'Couldn’t leave it. Try again.'; if (ok) { addXP(2, 'crew'); await crewLoad(); } else visitView(box, r); });
  box.querySelectorAll('[data-gift]').forEach(b => b.onclick = async () => {
    const it = shop.find(x => x[0] + '-' + x[1] === b.dataset.gift); if (!it || (P.dust || 0) < it[3]) return;
    b.disabled = true; const ok = await drop('gift', b.dataset.gift);
    if (ok) { P.dust -= it[3]; save(); sfx('fanfare'); crewMsg = 'Sent the ' + it[2].toLowerCase() + ' to ' + nm + '’s Amari!'; addXP(5, 'crew'); }
    else crewMsg = 'Couldn’t send it right now. Their gift box might be full.';
    visitView(box, r);
  });
}
async function crewCard() { if (!P.crew) return; try { await rpc('otai_crew_join', { p_code: P.crew.code, p_secret: P.crew.secret, p_card: myCard() }); } catch (e) { } }
async function crewLoad() {
  if (!P.crew) { crewView = null; return renderCrew(); }
  try { crewView = await rpc('otai_crew_view', { p_code: P.crew.code, p_secret: P.crew.secret }); if (/reach/.test(crewMsg)) crewMsg = ''; } catch (e) { crewMsg = 'Couldn’t reach the crew. Trying again soon.'; }
  if (Array.isArray(crewView) && crewView.some(r => r.me && r.gifts > 0)) crewClaim();
  if (crewVisit && Array.isArray(crewView)) { const r = crewView.find(x => x.id === crewVisit); if (r && W.__pd) return visitView(W.__pd.crew, r); crewVisit = null; }
  if (crewView === null && !crewMsg) { crewMsg = 'That crew is gone.'; P.crew = null; save(); }
  renderCrew();
}
const DOTS = ['#5eead4', '#e8b33a', '#b892ff', '#ff6b5e', '#ff6bd5', '#2f9e5b'];
async function crewStart() {
  if (!NAMES.includes(P.nick)) return nickPicker(W.__pd.crew, crewStart);
  crewMsg = 'Making your crew…'; renderCrew();
  try { const code = await rpc('otai_crew_make', {}); if (!code) throw 0; P.crew = { code, secret: mySecret() }; save(); await crewCard(); crewMsg = ''; sfx('level'); toast('Crew made: ' + code, '#b892ff'); }
  catch (e) { crewMsg = 'Couldn’t make a crew right now. Try again.'; }
  crewLoad(); startPoll();
}
async function crewJoin(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 5) { crewMsg = 'Crew codes are 5 letters.'; return renderCrew(); }
  if (!NAMES.includes(P.nick)) return nickPicker(W.__pd.crew, () => crewJoin(code));
  const c = { code, secret: mySecret() };
  try { const ok = await rpc('otai_crew_join', { p_code: code, p_secret: c.secret, p_card: myCard() }); if (!ok) { crewMsg = 'No crew with that code, or it’s full (12 max).'; return renderCrew(); } }
  catch (e) { crewMsg = 'Couldn’t reach the crew. Try again.'; return renderCrew(); }
  P.crew = c; save(); crewMsg = ''; sfx('level'); toast('You joined crew ' + code, '#b892ff'); addXP(10, 'crew'); crewLoad(); startPoll();
}
function startPoll() { clearInterval(crewPoll); if (P.crew) crewPoll = setInterval(() => { if (D.visibilityState === 'visible') crewLoad(); }, 15000); }
function renderCrew() {
  const ui = W.__pd; if (!ui || !ui.crew) return;
  const box = ui.crew;
  if (P.crew && crewVisit && Array.isArray(crewView)) { const r = crewView.find(x => x.id === crewVisit); if (r) return visitView(box, r); crewVisit = null; }
  if (!P.crew) {
    box.innerHTML = `<p class="pd-k">your crew · play with friends</p>
      <h3 class="pd-crew-h">Learn with your friends</h3>
      <p class="pd-pet-help">Start a crew and give your friends the code, or join theirs. Visit each other’s cribs, leave stickers, send gifts and emotes. No chat, no strangers.</p>
      <div class="pd-row"><button type="button" class="pd-btn" data-c="start">Start a crew</button></div>
      <div class="pd-code-in"><input class="pd-input" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KQZTR" aria-label="Crew code"><button type="button" class="pd-btn small ghost" data-c="join">Join a crew</button></div>
      <p class="pd-note">${esc(crewMsg)}</p>`;
    box.__h = '';
    $('[data-c="start"]', box).onclick = crewStart;
    $('[data-c="join"]', box).onclick = () => crewJoin($('input', box).value);
    return;
  }
  const rows = Array.isArray(crewView) ? crewView : [];
  const html = `<p class="pd-k">your crew · ${rows.length} of 12</p>
    <h3 class="pd-crew-h">Crew code <span class="pd-code-v">${esc(P.crew.code)}</span></h3>
    <p class="pd-pet-help">Give this code to friends you know in real life so they can join.</p>
    <ul class="pd-crew-list">${rows.map(r => {
      const c = r.card || {}, nm = NAMES.includes(c.nick) ? c.nick : NAMES.includes(c.pet) ? c.pet : 'Crewmate', col = DOTS[NAMES.indexOf(nm) % DOTS.length] || '#6b6680';
      const drip = (Array.isArray(c.gear) ? c.gear : []).map(g => ({ shades: '🕶', phones: '🎧', chain: '⛓', crown: '👑' }[g] || '')).join('');
      const stk = (r.stickers || []).slice(0, 5).map(s2 => STICKERS[s2.s] || '').join('');
      return `<li class="${r.me ? 'me' : ''}"><i style="background:${col}"></i><b>${esc(nm)}’s Amari${r.me ? ' (you)' : ''} ${drip}</b><span>Lvl ${Math.max(1, Math.min(10, +c.lvl || 1))} · ${Math.max(0, +c.badges || 0)} badges${stk ? ' · ' + stk : ''}</span><em>${EMOTES[r.emote] || ''}</em>${r.me || !/^[0-9a-f]{10}$/.test(r.id || '') ? '' : `<button type="button" class="pd-g pd-visit" data-v="${r.id}">Visit ›</button>`}</li>`;
    }).join('') || '<li>Loading…</li>'}</ul>
    <div class="pd-emotes" aria-label="Send an emote">${Object.entries(EMOTES).map(([k, e]) => `<button type="button" class="pd-g" data-e="${k}" aria-label="${k}">${e}</button>`).join('')}</div>
    <div class="pd-row"><button type="button" class="pd-btn small ghost" data-c="copy">Copy code</button><button type="button" class="pd-btn small ghost" data-c="leave">Leave crew</button></div>
    <p class="pd-note">${esc(crewMsg)}</p>`;
  if (box.__h === html) return; /* nothing changed: keep the buttons in place so taps don't miss */
  box.innerHTML = html; box.__h = html;
  box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const r = rows.find(x => x.id === b.dataset.v); if (!r) return; crewVisit = r.id; crewMsg = ''; sfx('door'); visitView(box, r); });
  box.querySelectorAll('[data-e]').forEach(b => b.onclick = async () => { sfx('pop'); try { await rpc('otai_crew_emote', { p_code: P.crew.code, p_secret: P.crew.secret, p_emote: b.dataset.e }); } catch (e) { } crewLoad(); });
  $('[data-c="copy"]', box).onclick = () => { try { navigator.clipboard.writeText(P.crew.code); } catch (e) { } crewMsg = 'Code copied.'; renderCrew(); };
  $('[data-c="leave"]', box).onclick = async () => { const c = P.crew; P.crew = null; save(); clearInterval(crewPoll); crewView = null; crewMsg = 'You left the crew.'; renderCrew(); try { await rpc('otai_crew_leave', { p_code: c.code, p_secret: c.secret }); } catch (e) { } };
}

/* ================================================================ Amari is alive
   No separate pet: every kid's Amari is alive. He gets sleepy and hungry while you're away, he's glad when you come back,
   he picks up what you learn, and he and his crib level up with you. He never dies and never guilt-trips anybody.
   Nothing personal is kept: names for the crew list come from a preset list, nobody types one. */
const NAMES = ['Byte', 'Sparky', 'Pixel', 'Comet', 'Zuri', 'Bolt', 'Nebula', 'Juju', 'Mango', 'Glitch', 'Echo', 'Kiko', 'Orbit', 'Blip', 'Nova', 'Tango', 'Bloop', 'Ziggy', 'Waffles', 'Jet', 'Kwasi', 'Asha', 'Moxie', 'Biscuit'];
const CRIB = [['Couch + plants', 1], ['Record player', 2], ['Fish tank', 3], ['Neon sign', 4], ['Lava lamp', 5]];
// what Amari picks up from you: every mission you finish and every game you master shows up in how he talks
const LEARNED = [
  ['m0', 'Pattern sense', 'AI guesses patterns. Sounding sure isn’t the same as being right. You taught me that.'],
  ['m1', 'Asking right', 'Who it’s for, what you want back, the details. I ask way better now.'],
  ['m2', 'Practice, not cheating', 'I use AI to practice, not to do it for me. Respect.'],
  ['m3', 'Real hustle', 'Real work, real offers. Anybody promising easy money is selling something.'],
  ['m4', 'Scam radar', 'Rush plus money means stop and check. My radar’s on.'],
  ['m5', 'Helper builder', 'One helper, one job. I built one in my head already.'],
  ['fake', 'Fake spotter', 'Sniff sniff. That link smells like a scam.'],
  ['chef', 'Prompt cooking', 'Who, what, details, limits. Now that’s a recipe.'],
  ['robot', 'Teaching by example', 'Bad examples, bad robot. Good examples, good robot.'],
  ['hunt', 'Lie detector', 'One of those facts was made up and you caught it. I’m checking everything now.']
];
const learned = () => LEARNED.filter(([k]) => P.awarded[k] || P.badges[k]);
function amariNow() {
  if (!P.amari) {
    const old = P.pet; // kids who raised the old pet keep its energy, drip and name
    P.amari = { energy: old ? Math.max(12, Math.min(100, +old.energy || 60)) : 70, fun: 70, mess: 0, messT: 0, brain: 0, last: Date.now(), seen: Date.now(), gear: {} };
    if (old && old.gear) GEAR.forEach(([g]) => { if (old.gear[g]) P.amari.gear[g] = true; });
    if (old && NAMES.includes(old.name) && !P.nick) P.nick = old.name;
    delete P.pet;
  }
  const a = P.amari;
  if (a.fun == null) a.fun = 70; if (a.mess == null) a.mess = 0; if (a.messT == null) a.messT = 0; if (a.brain == null) a.brain = 0; if (a.care == null) a.care = Math.min(59, a.brain || 0); if (a.dayN == null) a.dayN = 0; if (a.stage == null) a.stage = 0;
  lookNow();
  return P.amari;
}
/* his look: bought with stardust in the shop (life.js). Old level-up drip carries over. */
const HOODIES = { gold: '#e8b33a', teal: '#2fbfa9', purple: '#7a4fd0', red: '#d8453a', black: '#1c1622', white: '#f1ece2', coral: '#ff7a6b' };
const WALLS = { warm: ['#3a1d2a', '#4a2432'], midnight: ['#0f1433', '#1b2350'], teal: ['#0f3b3a', '#16524f'], purple: ['#2a1450', '#3d1f6e'], gold: ['#5a3a10', '#7a5216'] };
function lookNow() {
  if (!P.look) {
    const a = P.amari || {}, g = a.gear || {}, l = level();
    P.look = { hoodie: 'gold', afro: 'classic', eyes: g.shades ? 'shades' : 'none', neck: g.chain ? 'chain' : 'none', head: g.crown ? 'crown' : g.phones ? 'phones' : 'none', wall: 'warm', posters: {}, furn: {} };
    P.owned = Object.assign({ 'hoodie-gold': 1, 'afro-classic': 1, 'eyes-none': 1, 'neck-none': 1, 'head-none': 1, 'wall-warm': 1 }, P.owned || {});
    GEAR.forEach(([k, , need]) => { if (l >= need || g[k]) P.owned[{ shades: 'eyes-shades', phones: 'head-phones', chain: 'neck-chain', crown: 'head-crown' }[k]] = 1; });
  }
  if (!P.owned) P.owned = { 'hoodie-gold': 1, 'afro-classic': 1, 'eyes-none': 1, 'neck-none': 1, 'head-none': 1, 'wall-warm': 1 };
  P.look.posters = P.look.posters || {}; P.look.furn = P.look.furn || {};
  if (P.amari) { const L = P.look; P.amari.gear = { shades: L.eyes === 'shades', phones: L.head === 'phones', chain: L.neck === 'chain', crown: L.head === 'crown' }; }
  return P.look;
}
function petTick() {
  const a = amariNow(), now = Date.now(), mins = (now - (a.last || now)) / 60000;
  if (mins > 0) {
    a.energy = Math.max(12, a.energy - mins / 20); // slowly gets hungry, then sleepy. Never sick, never gone.
    a.fun = Math.max(0, a.fun - mins / 15);         // gets bored when nobody plays
    if (a.mess < 5) { a.messT += mins; while (a.messT >= 300 && a.mess < 5) { a.mess++; a.messT -= 300; } } else a.messT = 0; // the crib gets messy every 5 hours away
  }
  a.last = now;
}
const BRAIN_STEP = 40;
const brainLvl = () => Math.floor(amariNow().brain / BRAIN_STEP) + 1;

/* ---------------------------------------------------------------- he grows up: baby, kid, teen, grown
   Care points come from keeping him fed, clean and hyped (life.js adds them on every right answer, game, mission, snack, clean).
   Days count too, so you raise him over time. He never shrinks back, never gets sick, never leaves. */
const STAGES = [
  { k: 'baby', name: 'Baby', need: 0, days: 0 },
  { k: 'kid', name: 'Kid', need: 60, days: 1 },
  { k: 'teen', name: 'Teen', need: 200, days: 2 },
  { k: 'grown', name: 'Grown', need: 450, days: 4 }
];
function stageFit(a) { let i = 0; STAGES.forEach((st, j) => { if ((a.care || 0) >= st.need && (a.dayN || 0) >= st.days) i = j; }); return i; }
function stageNow() { const a = amariNow(); return Math.max(0, Math.min(3, Math.round(+a.stage || 0))); }
function careAdd(n) {
  const a = amariNow(); if (!(n > 0)) return;
  const m = mood(); a.care = Math.round(((a.care || 0) + (m === 'messy' || m === 'sleepy' ? n / 2 : n)) * 10) / 10; // a messy, sleepy Amari grows slower
  const d = new Date().toDateString(); if (a.dayLast !== d) { a.dayLast = d; a.dayN = (a.dayN || 0) + 1; }
  const fit = stageFit(a);
  if (fit > stageNow()) { a.stage = fit; save(); amariChanged(); D.dispatchEvent(new CustomEvent('otai:evolve', { detail: { stage: fit, name: STAGES[fit].name } })); }
  else save();
}
function nextStage() { const a = amariNow(), i = stageNow(); if (i >= 3) return null; const st = STAGES[i + 1]; return { name: st.name, care: Math.min(1, (a.care || 0) / st.need), daysLeft: Math.max(0, st.days - (a.dayN || 0)) }; }
/* ---------------------------------------------------------------- one of a kind: every unlocked ship hatches its own Amari
   The server gives each unlocked ship a pet number and a random seed (never made from the ship code).
   The seed picks skin, eye color, a marking, a starter hairdo and a trait. Free ships get the loaner Amari. */
const DNA = {
  skin: ['#6b412b', '#4a2a1a', '#8a5534', '#5a3322', '#a0663e', '#3b2116', '#7a4a30', '#2e1a10'],
  iris: ['#d99a3a', '#5eead4', '#b892ff', '#ff6bd5', '#7ee08a', '#ff9a4a', '#6aa8ff', '#ffd23f'],
  mark: ['none', 'freckles', 'star', 'glow', 'freckles', 'star'],
  hair: ['classic', 'hightop', 'puffs', 'frohawk'],
  trait: ['loves music', 'loves space snacks', 'stays up way too late', 'never stops talking', 'is a brainiac', 'is a dancer', 'is an artist', 'is a gamer', 'is an explorer', 'is a comedian', 'dreams big', 'is super chill']
};
function dnaOf(seed) {
  let t = (+seed >>> 0) || 1; const r = () => { t += 0x6D2B79F5; let x = t; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(r() * a.length)];
  return { skin: pick(DNA.skin), iris: pick(DNA.iris), mark: pick(DNA.mark), hair: pick(DNA.hair), trait: pick(DNA.trait), tip: pick(DNA.iris) };
}
const LOANER = { skin: '#6b412b', iris: '#d99a3a', mark: 'none', hair: 'classic', trait: '', tip: '#e8b33a', loaner: true };
function petNow() { return P.pet && P.pet.dna != null ? Object.assign(dnaOf(P.pet.dna), { no: P.pet.no }) : LOANER; }
const petNo = n => '#' + String(n || 0).padStart(4, '0');
// called by life.js when the server says this ship is unlocked
function setPet(no, dna) {
  if (!(no > 0) || dna == null) return false;
  const had = P.pet && P.pet.no === no; P.pet = { no: Math.round(no), dna: Math.round(dna) >>> 0 };
  if (!had) { const d = dnaOf(P.pet.dna), L = lookNow(); P.owned['afro-' + d.hair] = 1; L.afro = d.hair; }
  save(); amariChanged(); renderPet(); if (P.crew) crewCard();
  if (!had) D.dispatchEvent(new CustomEvent('otai:hatched', { detail: { no: P.pet.no } }));
  return !had;
}
/* ---------------------------------------------------------------- the galaxy: planets you clear (Prompt Reef first) */
function reefNow() { const r = P.reef = P.reef || {}; r.done = r.done || {}; return r; }
function reefDone(k) {
  const r = reefNow(), was = !!r.cleared; if (!['coral', 'shellby', 'pinch', 'luma'].includes(k)) return { clearedNow: false };
  const first = !r.done[k]; r.done[k] = 1; const allNow = ['coral', 'shellby', 'pinch', 'luma'].every(x => r.done[x]);
  if (first) { P.dust = (P.dust || 0) + 15; addXP(15, 'reef'); careAdd(15); const a = amariNow(); a.fun = Math.min(100, a.fun + 15); if (!allNow) W.OTAI_LIFE && W.OTAI_LIFE.loot && W.OTAI_LIFE.loot('From helping ' + { coral: 'Coral', shellby: 'Old Shellby', pinch: 'Pinch', luma: 'Luma' }[k]); }
  const all = ['coral', 'shellby', 'pinch', 'luma'].every(x => r.done[x]); if (all && !was) r.cleared = Date.now();
  save(); amariChanged(); W.OTAI_SHIP && W.OTAI_SHIP.refreshReef && W.OTAI_SHIP.refreshReef();
  return { clearedNow: all && !was };
}
function reefReward() {
  const r = reefNow(); if (r.paid) return; r.paid = 1;
  P.owned['hoodie-coral'] = 1; P.newItems = (P.newItems || []).concat('hoodie-coral'); P.abilities = Object.assign({}, P.abilities, { prompt: 1 });
  P.dust = (P.dust || 0) + 100; badge('reef'); addXP(80, 'reef'); addSnack('cake', 2);
  const a = amariNow(), st = stageNow();
  if (st < 3) { a.stage = st + 1; a.care = Math.max(a.care || 0, STAGES[st + 1].need); save(); amariChanged(); D.dispatchEvent(new CustomEvent('otai:evolve', { detail: { stage: st + 1, name: STAGES[st + 1].name } })); }
  else { save(); amariChanged(); }
  renderPet();
}
/* boy or girl: picked on this device only, never sent anywhere, changeable in the crib */
const KIND_KEY = 'otai-amari-kind';
function kindNow() { try { const k = localStorage.getItem(KIND_KEY); return k === 'girl' || k === 'boy' ? k : null; } catch (e) { return null; } }
function setKind(k) {
  if (k !== 'boy' && k !== 'girl') return; try { localStorage.setItem(KIND_KEY, k); } catch (e) { }
  if (k === 'girl') { const L = lookNow(); if (!P.owned['afro-puffs']) { P.owned['afro-puffs'] = 1; if (L.afro === 'classic') L.afro = 'puffs'; } save(); }
  amariChanged(); renderPet(); prnFix(); if (P.crew) crewCard(); D.dispatchEvent(new CustomEvent('otai:kind', { detail: k }));
}
const pr = () => kindNow() === 'girl' ? { he: 'she', He: 'She', him: 'her', his: 'her', His: 'Her', hes: 'she’s', Hes: 'She’s' } : { he: 'he', He: 'He', him: 'him', his: 'his', His: 'His', hes: 'he’s', Hes: 'He’s' };
function prnFix() { const q = pr(); D.querySelectorAll('.prn').forEach(e => { const k = e.dataset.p; if (q[k]) e.textContent = q[k]; }); }
setTimeout(prnFix, 0);
// his voice follows him: a bit higher when he's little, his normal sound when he's grown
function voiceTune() { const i = stageNow(), g = kindNow() === 'girl'; return { rate: [1.12, 1.07, 1.03, 1][i], pitch: [240, 222, 210, 198][i] + (g ? 18 : 0) }; }
function mood() { const a = amariNow(); return petMood || (a.energy < 25 ? 'sleepy' : a.mess >= 3 ? 'messy' : a.energy < 50 ? 'hungry' : a.fun < 30 ? 'bored' : a.fun >= 80 ? 'happy' : 'ok'); }
const MOOD_WORD = { ok: 'chillin', happy: 'hyped', hungry: 'hungry', sleepy: 'sleepy', bored: 'bored', messy: 'grossed out' };
function cleanOne() {
  const a = amariNow(); if (!(a.mess > 0)) return false;
  a.mess--; a.fun = Math.min(100, a.fun + 5); save(); sfx('pop'); gameEv('clean', 'right'); amariChanged(); renderPet(); return true;
}
// he missed you: coming back after a while gets a happy welcome, never a guilt trip
const missed = (() => { const a = P.amari; if (!a || !a.seen) return false; return Date.now() - a.seen > 18 * 3600e3; })();
function amariSVG(m, look, o) {
  o = o || { stage: stageNow(), kind: kindNow() || 'boy' };
  const dn = o.dna || petNow(), skinC = dn.skin, irisC = dn.iris;
  const stg = Math.max(0, Math.min(3, +o.stage || 0)), girl = o.kind === 'girl';
  // growing up: the body gets taller and the head a little smaller each stage (the bottom stays on the floor)
  const bh = [.82, 1, 1.18, 1.34][stg], bw = [.9, .94, .97, 1][stg], hs = [1.12, 1.02, .95, .9][stg], up = (bh - 1) * 36;
  const L = Object.assign({ hoodie: 'gold', afro: 'classic', eyes: 'none', neck: 'none', head: 'none' }, look && look.hoodie ? look : lookNow());
  const sleepy = m === 'sleepy', happy = m === 'happy', hungry = m === 'hungry', bored = m === 'bored', messy = m === 'messy';
  const eye = (x, y, r) => sleepy ? `<path d="M${x - r} ${y} q${r} ${r * .8} ${r * 2} 0" stroke="#100d09" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.08}" fill="#fbf6ec"/><circle cx="${x}" cy="${y + 1}" r="${r * .62}" fill="${irisC}"/><circle cx="${x}" cy="${y + 1}" r="${r * .42}" fill="#0b0705"/><circle cx="${x + r * .3}" cy="${y - r * .3}" r="${r * .18}" fill="#fff"/>${bored ? `<rect x="${x - r - 1}" y="${y - r * 1.2}" width="${r * 2 + 2}" height="${r}" fill="${skinC}"/>` : ''}`;
  const curls = []; for (let i = 0; i < 26; i++) { const t = i / 26 * Math.PI * 2; const rr = 46 + (i % 3) * 3; curls.push(`<circle cx="${(Math.cos(t) * rr).toFixed(1)}" cy="${(-18 + Math.sin(t) * rr * .82).toFixed(1)}" r="${12 + (i % 4) * 2}"/>`); }
  const hair = {
    classic: `<g fill="#140d09">${curls.join('')}<ellipse cx="0" cy="-22" rx="48" ry="40"/></g>`,
    hightop: `<g fill="#140d09"><rect x="-38" y="-92" width="76" height="84" rx="16"/><ellipse cx="0" cy="-12" rx="40" ry="30"/></g>`,
    puffs: `<g fill="#140d09"><ellipse cx="0" cy="-14" rx="38" ry="34"/><circle cx="-38" cy="-48" r="24"/><circle cx="38" cy="-48" r="24"/></g>`,
    frohawk: `<g fill="#140d09"><ellipse cx="0" cy="-12" rx="37" ry="33"/>${[-74, -60, -46, -34].map((y, i) => `<circle cx="0" cy="${y + 26}" r="${18 - i}"/>`).join('')}<circle cx="0" cy="-66" r="17"/><circle cx="0" cy="-80" r="13"/></g>`
  }[L.afro] || '';
  const hood = HOODIES[L.hoodie] || HOODIES.gold, patch = L.hoodie === 'white' || L.hoodie === 'gold' ? '#160b26' : '#e8b33a';
  const eyesGear = sleepy ? '' : L.eyes === 'shades' ? '<rect x="-23" y="-9" width="20" height="12" rx="4" fill="#0b0705"/><rect x="3" y="-9" width="20" height="12" rx="4" fill="#0b0705"/><path d="M-3 -5 h6" stroke="#0b0705" stroke-width="3"/>'
    : L.eyes === 'specs' ? '<circle cx="-12" cy="-2" r="10" fill="none" stroke="#e8b33a" stroke-width="2.5"/><circle cx="12" cy="-2" r="10" fill="none" stroke="#e8b33a" stroke-width="2.5"/><path d="M-2 -3 h4" stroke="#e8b33a" stroke-width="2.5"/>'
    : L.eyes === 'stars' ? ['-12', '12'].map(x => `<path transform="translate(${x} -2) scale(.62)" d="M0 -20 L6 -6 L21 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-21 -6 L-6 -6Z" fill="#ff6bd5" stroke="#160b26" stroke-width="2"/>`).join('') : '';
  const neck = L.neck === 'chain' ? '<path d="M-16 30 Q0 50 16 30" stroke="#ffd76a" stroke-width="3.5" fill="none"/><circle cx="0" cy="44" r="5" fill="#ffd76a"/>'
    : L.neck === 'ice' ? '<path d="M-17 30 Q0 52 17 30" stroke="#dff6ff" stroke-width="4" fill="none" stroke-dasharray="2 2"/><path d="M0 40 l7 7 l-7 9 l-7 -9z" fill="#bfeaff" stroke="#fff" stroke-width="1.5"/>' : '';
  const headGear = L.head === 'phones' ? '<path d="M-44 -6 Q-44 -64 0 -64 Q44 -64 44 -6" stroke="#ff6b5e" stroke-width="6" fill="none"/><rect x="-52" y="-12" width="14" height="22" rx="6" fill="#ff6b5e"/><rect x="38" y="-12" width="14" height="22" rx="6" fill="#ff6b5e"/>'
    : L.head === 'crown' ? `<path d="M-20 ${L.afro === 'hightop' ? -106 : -60} l7 -16 l13 12 l13 -12 l7 16z" fill="#ffd76a" stroke="#8a5a10" stroke-width="2"/>` : '';
  return `<svg viewBox="-70 -110 140 176" class="pd-petsvg${happy ? ' happy' : ''}${sleepy ? ' sleepy' : ''}" aria-hidden="true">
    <ellipse cx="0" cy="62" rx="40" ry="6" fill="rgba(0,0,0,.35)"/>
    <g class="pd-body">
      <g transform="translate(0 62) scale(${bw} ${bh}) translate(0 -62)">${girl ? `<path d="M-40 62 C-32 50 -24 30 0 27 C24 30 32 50 40 62Z" fill="${hood}"/><path d="M-39 60 Q0 66 39 60" stroke="#ffd76a" stroke-width="2.5" fill="none"/>` : `<path d="M-34 62 C-36 36 -22 26 0 26 C22 26 36 36 34 62Z" fill="${hood}"/>`}
      <rect x="-12" y="40" width="24" height="12" rx="3" fill="${patch}"/>
      ${neck}</g>
      <g transform="translate(0 ${(-up).toFixed(1)}) translate(0 -2) scale(${hs}) translate(0 2)">
      ${hair}
      ${headGear}
      <ellipse cx="0" cy="-2" rx="31" ry="30" fill="${skinC}"/>
      ${eye(-13, 0, 9)}${eye(13, 0, 9)}${eye(0, -18, 8.5)}
      ${eyesGear}
      <ellipse cx="0" cy="7" rx="5" ry="3.5" fill="#4a2b1c"/>
      <path d="${happy ? 'M-11 14 Q0 27 11 14Z' : sleepy || bored ? 'M-6 17 h12' : messy ? 'M-9 19 Q0 12 9 19' : hungry ? 'M-4 16 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0' : 'M-9 15 Q0 22 9 15'}" stroke="${girl ? '#6e1f33' : '#3d1f17'}" stroke-width="3" fill="${happy ? '#2a0907' : 'none'}" stroke-linecap="round"/>
      <circle cx="-20" cy="10" r="4" fill="rgba(255,138,102,.35)"/><circle cx="20" cy="10" r="4" fill="rgba(255,138,102,.35)"/>
      ${dn.mark === 'freckles' ? '<g fill="rgba(30,14,6,.55)"><circle cx="-22" cy="4" r="1.3"/><circle cx="-18" cy="6" r="1.3"/><circle cx="-23" cy="8" r="1.3"/><circle cx="22" cy="4" r="1.3"/><circle cx="18" cy="6" r="1.3"/><circle cx="23" cy="8" r="1.3"/></g>' : dn.mark === 'star' ? `<path transform="translate(0 -29) scale(.28)" d="M0 -20 L6 -6 L21 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-21 -6 L-6 -6Z" fill="${dn.tip}"/>` : dn.mark === 'glow' ? `<g fill="${dn.tip}" opacity=".85"><circle cx="-27" cy="-6" r="2.2"/><circle cx="-25" cy="-12" r="1.5"/><circle cx="27" cy="-6" r="2.2"/><circle cx="25" cy="-12" r="1.5"/></g>` : ''}
      ${girl ? `<g class="pd-girl">${sleepy ? '' : '<path d="M-22 -9 l-4 -4 M-20 -11 l-2 -5 M22 -9 l4 -4 M20 -11 l2 -5" stroke="#100d09" stroke-width="2" stroke-linecap="round"/>'}<circle cx="-30" cy="12" r="5" fill="none" stroke="#ffd76a" stroke-width="2.2"/><circle cx="30" cy="12" r="5" fill="none" stroke="#ffd76a" stroke-width="2.2"/></g>` : ''}
    </g></g>${sleepy ? '<text x="34" y="-46" class="pd-zzz">z z</text>' : hungry ? '<text x="30" y="-44" class="pd-zzz">grrr</text>' : bored ? '<text x="32" y="-44" class="pd-zzz">. . .</text>' : messy ? '<text x="34" y="-44" class="pd-zzz">ew</text>' : ''}</svg>`;
}
let petMood = missed ? 'happy' : null, petMoodT = 0;
function petSay(text) {
  const b = $('#pd-pet .pd-pet-say'); if (!b) return;
  b.hidden = false; const v = V();
  if (v) v.babble(text, { speed: 46, pitch: voiceTune().pitch, vol: .16, onChar: i => b.textContent = text.slice(0, i) }); else b.textContent = text;
}
const amariChanged = () => D.dispatchEvent(new CustomEvent('otai:amari'));
function meter(label, icon, v, col, extra) {
  return `<div class="pd-meter-row"><span>${icon} ${label}</span><div class="pd-bar small"><i style="width:${Math.max(3, Math.round(v))}%;background:${col}"></i></div>${extra ? `<small>${extra}</small>` : ''}</div>`;
}
/* ---------------------------------------------------------------- what missions drop: food and stuff you give to Amari */
const FOOD = {
  pizza: ['🍕', 'Star pizza', 25, 5], mango: ['🥭', 'Space mango', 20, 5], juice: ['🧃', 'Nova juice', 10, 20],
  donut: ['🍩', 'Moon donut', 15, 15], cake: ['🍰', 'Galaxy cake', 40, 30]
};
function invNow() { P.inv = P.inv || {}; return P.inv; }
const snackCount = () => Object.values(invNow()).reduce((a, b) => a + (b || 0), 0);
function addSnack(k, n) { if (!FOOD[k]) return; const v = invNow(); v[k] = Math.min(99, (v[k] || 0) + (n || 1)); save(); }
function eatSnack(k) {
  const v = invNow(); if (!FOOD[k] || !(v[k] > 0)) return false;
  const a = amariNow(), f = FOOD[k]; v[k]--; if (!v[k]) delete v[k];
  a.energy = Math.min(100, a.energy + f[2]); a.fun = Math.min(100, a.fun + f[3]); save();
  careAdd((f[2] + f[3]) / 3); sfx('right'); setMood('happy'); amariChanged();
  return true;
}
// the stowaway is a rare sidekick now: a mission can drop it, and it just hangs out in the crib with Amari
function giveCritter() { if (P.critter) return null; const n = CRITTER_NAMES[Math.floor(Math.random() * CRITTER_NAMES.length)]; P.critter = { name: n, food: 90, last: Date.now(), ex: [], best: 0 }; save(); amariChanged(); return n; }
/* Home on the ship: the care bar under Amari calls these */
function shipSay(t) { if (W.OTAI_SHIP && W.OTAI_SHIP.quip) W.OTAI_SHIP.quip(t); else petSay(t); }
function petDo(k) {
  const a = amariNow(); petTick();
  if (k === 'feed' || k === 'play') { petTray = k; if (W.OTAI_SHIP && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.go('pet'); renderPet(); return; }
  if (k === 'clean') { if (cleanOne()) shipSay(amariNow().mess ? 'Better! Keep going, there’s more.' : 'Ahh, clean crib. Thank you!'); else shipSay('Crib’s already spotless!'); return; }
  if (k === 'sleep') {
    if (a.energy >= 85) { shipSay('I’m not tired! Let’s do something.'); return; }
    if (a.napAt && Date.now() - a.napAt < 20 * 60e3) { shipSay('I just napped. Feed me or let’s play!'); return; }
    a.napAt = Date.now(); save(); sfx('yawn'); setMood('sleepy'); amariChanged(); shipSay('Zzz… zzz…');
    D.documentElement.classList.add('ship-nap');
    setTimeout(() => { a.energy = Math.min(100, a.energy + 35); save(); gameEv('clean', 'right'); D.documentElement.classList.remove('ship-nap'); petMood = null; setMood('happy'); amariChanged(); shipSay('Ahh, good nap. I feel brand new!'); }, 5000);
  }
}
function homeBadges(bar) {
  const n = snackCount(), nw = (P.newItems || []).length, a = amariNow(), need = petNeed(mood(), a);
  bar.querySelectorAll('[data-a]').forEach(b => {
    const k = b.dataset.a; b.classList.toggle('need', k === need);
    const c = k === 'feed' ? n : k === 'dress' ? (nw ? 'new' : 0) : k === 'clean' ? a.mess : 0;
    if (c) b.dataset.n = c; else delete b.dataset.n;
  });
}
function tickle() { const a = amariNow(); a.fun = Math.min(100, a.fun + 2); if (!P.badges.hatch) { badge('hatch'); addXP(5, 'crib'); } save(); }
function eggFound(k) {
  const d = new Date().toDateString(); P.eggs = P.eggs || {};
  if (P.eggs[k] === d) return; P.eggs[k] = d; P.dust = (P.dust || 0) + 5; save();
  toast('Easter egg found! +5 ✦', '#ffd76a'); amariChanged();
}
/* Amari's card: Tamagotchi-simple. Picture, meters, then one action bar that never moves:
   Feed, Dress, Play, Clean, Sleep. Each button does one thing. What he needs right now glows. */
let petTray = null;
function petNeed(m, a) { return m === 'sleepy' ? 'sleep' : m === 'messy' || a.mess >= 3 ? 'clean' : m === 'hungry' ? 'feed' : m === 'bored' ? 'play' : ''; }
function renderPet() {
  const ui = W.__pd; if (!ui) return;
  const box = ui.pet, a = amariNow(); petTick(); a.seen = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { }
  const q = pr(), si = stageNow(), nx = nextStage(), m = mood(), bl = brainLvl(), bp = (a.brain % BRAIN_STEP) / BRAIN_STEP * 100, need = petNeed(m, a);
  const help = {
    sleepy: `${q.Hes} worn out. Tap 💤 Sleep to tuck ${q.him} in.`,
    messy: `${q.His} crib is gross. Tap 🧽 Clean.`,
    hungry: `${q.Hes} hungry. Tap 🍕 Feed.`,
    bored: `${q.Hes} bored. Tap 🎮 Play.`,
    ok: `${q.Hes} chillin. Keep the bars up and ${q.he} grows.`,
    happy: `${q.Hes} hyped! Keep it going.`
  }[m];
  const napOk = !(a.napAt && Date.now() - a.napAt < 20 * 60e3);
  const btn = (k, ico, label, extra) => `<button type="button" class="pa-btn${need === k ? ' need' : ''}${petTray === k ? ' on' : ''}" data-a="${k}"${extra || ''}><i>${ico}</i><b>${label}</b></button>`;
  const dn = petNow(), nNew = (P.newItems || []).length, nSn = snackCount();
  box.innerHTML = `<div class="pa-top"><span class="pa-stage">${STAGES[si].name} Amari${dn.loaner ? '' : ' <em>' + petNo(dn.no) + '</em>'}</span><span class="pd-dust">✦ ${P.dust || 0}</span></div>
    ${dn.loaner ? `<button type="button" class="pa-hatch" data-hatch>🥚 This is a loaner Amari. <b>Hatch your own ›</b></button>` : `<p class="pa-trait">One of a kind · ${q.he} ${esc(dn.trait)}</p>`}
    <div class="pd-pet-wrap"><p class="pd-pet-say" hidden></p><button type="button" class="pd-pet-btn" aria-label="Tap Amari">${amariSVG(m)}</button></div>
    <p class="pa-help">${help}</p>
    <div class="pa-meters">
      ${meter('Energy', '⚡', a.energy, a.energy < 25 ? '#ff6b5e' : a.energy < 50 ? '#e8b33a' : '#5eead4')}
      ${meter('Fun', '☺', a.fun, a.fun < 30 ? '#ff6b5e' : '#ff6bd5')}
      ${meter('Brain', '🧠', bp, '#b892ff', 'lvl ' + bl)}
      ${nx ? meter('Grows', '🌱', nx.care * 100, '#7ee08a', nx.care >= 1 && nx.daysLeft ? nx.daysLeft + (nx.daysLeft > 1 ? ' days' : ' day') : nx.name) : '<p class="pd-grow-done">★ All grown up</p>'}
    </div>
    <div class="pa-bar" role="toolbar" aria-label="Take care of Amari">
      ${btn('feed', '🍕', 'Feed', nSn ? ` data-n="${nSn}"` : '')}${btn('dress', '👕', 'Dress', nNew ? ' data-n="new"' : '')}${btn('play', '🎮', 'Play')}${btn('clean', '🧽', 'Clean', a.mess ? ` data-n="${a.mess}"` : '')}${btn('sleep', '💤', 'Sleep')}
    </div>
    <div class="pa-tray" aria-live="polite"></div>
    <p class="pd-kind">Your Amari: <button type="button" class="pd-btn small ghost" data-k="boy"${kindNow() !== 'girl' ? ' aria-pressed="true"' : ''}>Boy</button><button type="button" class="pd-btn small ghost" data-k="girl"${kindNow() === 'girl' ? ' aria-pressed="true"' : ''}>Girl</button></p>`;
  box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { sfx('pop'); setKind(b.dataset.k); });
  const tray = $('.pa-tray', box);
  const hb = $('[data-hatch]', box); if (hb) hb.onclick = () => { sfx('pop'); W.OTAI_LIFE && W.OTAI_LIFE.hatchInfo && W.OTAI_LIFE.hatchInfo(); };
  $('.pd-pet-btn', box).onclick = () => {
    const was = mood(); sfx(was === 'hungry' ? 'growl' : was === 'sleepy' ? 'yawn' : 'happy'); setMood('happy');
    a.fun = Math.min(100, a.fun + 3); save();
    if (!P.badges.hatch) { badge('hatch'); addXP(5, 'crib'); }
    const got = learned();
    const pool = got.length && Math.random() < .6 ? got.map(x => x[2]) : ['Ayy, that tickles!', 'You came back to the crib!', 'What are we getting into today?', 'Hehe. Again!', 'Teach me something new and watch me grow.'];
    petSay(pool[Math.floor(Math.random() * pool.length)]);
  };
  const go = k => {
    sfx('pop');
    if (k === 'dress') { petTray = null; if (W.OTAI_SHIP && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.go('shop'); else { const s2 = D.getElementById('pd-shop'); s2 && s2.scrollIntoView({ behavior: 'smooth' }); } return; }
    if (k === 'clean') { petTray = null; if (cleanOne()) petSay(amariNow().mess ? 'Better. Keep going!' : 'Ahh, clean crib. Thank you!'); else petSay('Crib’s already spotless!'); return; }
    if (k === 'sleep') {
      petTray = null;
      if (a.energy >= 85) { petSay('I’m not tired! Let’s do something.'); return; }
      if (!napOk) { petSay('Just napped. Feed me or let’s play.'); return; }
      a.napAt = Date.now(); save(); sfx('yawn'); box.classList.add('pa-night');
      const b2 = $('.pd-pet-btn', box); if (b2) b2.innerHTML = amariSVG('sleepy');
      setTimeout(() => { a.energy = Math.min(100, a.energy + 35); save(); gameEv('clean', 'right'); box.classList.remove('pa-night'); renderPet(); petSay('Ahh, good nap. I feel brand new!'); }, 5000);
      return;
    }
    petTray = petTray === k ? null : k; renderPet();
  };
  box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => go(b.dataset.a));
  if (petTray === 'feed') {
    const v = invNow(), have = Object.keys(FOOD).filter(k => v[k] > 0);
    tray.innerHTML = have.length ? `<p class="pa-tt">Your snacks · tap one to feed ${q.him}</p><div class="pa-foods">${have.map(k => `<button type="button" class="pa-food" data-f="${k}"><i>${FOOD[k][0]}</i><small>${FOOD[k][1]}</small><em>×${v[k]}</em></button>`).join('')}</div><p class="pa-note">Missions drop more food. Every right answer can drop a snack.</p>`
      : `<p class="pa-tt">No snacks yet</p><p class="pa-note">Missions drop food. Win one and you’ll get snacks to feed ${q.him}.</p><div class="pa-tf"><button type="button" class="pd-btn" data-go="mission">Run a mission ›</button><button type="button" class="pd-btn ghost" data-go="quick">Quick snack</button></div>`;
    tray.querySelectorAll('[data-f]').forEach(f => f.onclick = () => {
      const k = f.dataset.f, fly = D.createElement('div'); fly.className = 'pa-fly'; fly.textContent = FOOD[k][0]; box.appendChild(fly); setTimeout(() => fly.remove(), 900);
      if (eatSnack(k)) { petTray = invNow()[k] || snackCount() ? 'feed' : null; renderPet(); petSay(['Nom nom nom!', 'Mmm! That hit the spot.', 'Yesss, ' + FOOD[k][1].toLowerCase() + '!', 'You fed me what you learned. Brain food!'][Math.floor(Math.random() * 4)]); }
    });
    const gm = $('[data-go="mission"]', tray); if (gm) gm.onclick = () => { sfx('pop'); petTray = null; if (W.OTAI_SHIP && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.go('lessons'); else { const l = D.getElementById('lessons'); l && l.scrollIntoView({ behavior: 'smooth' }); } };
    const gq = $('[data-go="quick"]', tray); if (gq) gq.onclick = () => {
      const [qq, ans, why] = SNACKS[Math.floor(Math.random() * SNACKS.length)]; sfx('pop');
      tray.innerHTML = `<p class="pa-tt">🍪 Quick snack: Amari only eats the truth. True or cap?</p><p class="pa-q">“${esc(qq)}”</p><div class="pa-tf"><button type="button" class="pd-btn" data-s="1">True</button><button type="button" class="pd-btn ghost" data-s="0">Cap</button></div>`;
      tray.querySelectorAll('[data-s]').forEach(x => x.onclick = () => {
        const right = (x.dataset.s === '1') === ans; petTray = null;
        if (right) { sfx('right'); a.energy = Math.min(100, a.energy + 10); save(); addXP(5, 'snack'); gameEv('snack', 'right'); renderPet(); setMood('happy'); petSay('Nom! ' + why); }
        else { sfx('wrong'); renderPet(); petSay((ans ? 'That was true! ' : 'Bleh, that was cap! ') + why); }
      });
    };
  } else if (petTray === 'play') {
    tray.innerHTML = `<p class="pa-tt">Pick a game</p><div class="pa-games">${GAMES.map(g => `<button type="button" class="pa-game" data-g="${g.k}" style="--c:${g.c}"><i>${g.icon}</i><small>${esc(g.t)}</small></button>`).join('')}</div>`;
    tray.querySelectorAll('[data-g]').forEach(gb => gb.onclick = () => {
      const g = GAMES.find(x => x.k === gb.dataset.g); sfx('pop');
      tray.innerHTML = `<div class="pa-gtop"><button type="button" class="pd-btn small ghost pa-x">‹ Back to Amari</button><b>${esc(g.t)}</b></div><div class="pd-goal" data-goal="${g.k}">${goalBar(g.k)}</div><div class="pd-play"></div>`;
      $('.pa-x', tray).onclick = () => { petTray = null; renderPet(); };
      runGame(g.k, $('.pd-play', tray)); scrollIntoViewSafe(tray);
    });
  }
  if (missed && !renderPet.greeted) { renderPet.greeted = true; setTimeout(() => petSay(a.mess ? 'You’re back! I missed you. My crib got kinda messy though…' : 'You’re back! I missed you. What are we getting into?'), 400); }
  amariChanged();
}
function setMood(m) {
  petMood = m; clearTimeout(petMoodT);
  const btn = $('#pd-pet .pd-pet-btn'); if (btn) btn.innerHTML = amariSVG(m);
  petMoodT = setTimeout(() => { petMood = null; const b = $('#pd-pet .pd-pet-btn'); if (b) b.innerHTML = amariSVG(mood()); }, 2400);
}
// the crew list shows a name picked from a preset list, never one somebody typed
function nickPicker(box, then) {
  let picks = shuffle(NAMES).slice(0, 6);
  const draw = () => {
    box.innerHTML = `<p class="pd-k">your crew</p><h3 class="pd-crew-h">Pick your crew name</h3>
      <p class="pd-pet-help">This is what your friends see next to your Amari. Pick one, no real names.</p>
      <div class="pd-names">${picks.map(n => `<button type="button" class="pd-g" data-n="${n}">${n}</button>`).join('')}<button type="button" class="pd-g" data-a="more">More ↻</button></div>`;
    box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { P.nick = b.dataset.n; save(); sfx('pop'); then(); });
    $('[data-a="more"]', box).onclick = () => { picks = shuffle(NAMES.filter(n => !picks.includes(n))).slice(0, 6); sfx('pop'); draw(); };
  };
  box.__h = ''; draw();
}
const SNACKS = [
  ['AI is a person who thinks like you.', false, 'AI predicts patterns. It isn’t a person.'],
  ['AI can be wrong even when it sounds sure.', true, 'Yep. Always check what matters.'],
  ['You should type your password into AI tools.', false, 'Never. Passwords stay private.'],
  ['A strong prompt says who it’s for and what you want back.', true, 'Facts. Details get better answers.'],
  ['If a video looks real, it’s real.', false, 'Deepfakes can look real. Check the source.'],
  ['AI learns from examples people give it.', true, 'Right. Good examples, better AI.'],
  ['A message that rushes you to pay is probably a scam.', true, 'Rush plus money means stop and check.']
];
function snack() {
  const box = W.__pd.pet, [q, ans, why] = SNACKS[Math.floor(Math.random() * SNACKS.length)];
  const b = $('.pd-pet-help', box); if (!b) return;
  b.innerHTML = `<b>Amari only eats the truth.</b> “${esc(q)}” <span class="pd-row"><button type="button" class="pd-btn small" data-s="1">Feed it to ${pr().him}</button><button type="button" class="pd-btn small ghost" data-s="0">That’s cap</button></span>`;
  b.querySelectorAll('[data-s]').forEach(x => x.onclick = () => {
    const right = (x.dataset.s === '1') === ans;
    if (right) { sfx('right'); amariNow().energy = Math.min(100, amariNow().energy + 20); save(); addXP(5, 'snack'); gameEv('snack', 'right'); setMood('happy'); petSay('Yum! ' + why); }
    else { sfx('wrong'); renderPet(); petSay(ans ? 'Nah, that one was true! ' + why : 'Bleh, that was cap. ' + why); }
  });
}

/* ================================================================ Amari's stowaway
   At level 3 a little critter sneaks onto the ship and moves into Amari's crib. Taking care of it is the lesson:
   it learns which space snacks are safe only from the examples you show it, it gets things wrong, and it gets better
   when you show it more kinds. That's how AI learns. It gets hungry, never sick, never gone. */
const CRITTER_NAMES = ['Glorb', 'Pip', 'Zibzib', 'Nugget', 'Fizz', 'Bean', 'Wobble', 'Tiko', 'Dot', 'Squish', 'Mochi', 'Zoop', 'Kibo', 'Pebble', 'Ruru', 'Blinky'];
const SN_COL = { red: '#ff6b5e', blue: '#5ea8ff', green: '#2fd27a', gold: '#ffd23f' }, SN_SHAPE = ['round', 'spiky', 'star'];
const snackGood = s => s.shape !== 'spiky' && s.color !== 'red'; // the hidden rule: spiky ones and red ones make it sick
const randSnack = () => ({ color: Object.keys(SN_COL)[Math.floor(Math.random() * 4)], shape: SN_SHAPE[Math.floor(Math.random() * 3)], glow: Math.random() < .5 });
const snackKey = s => s.color + s.shape + (s.glow ? 1 : 0);
function snackSVG(s, size = 64) {
  const c = SN_COL[s.color], body = s.shape === 'round' ? `<circle r="18" fill="${c}"/>`
    : s.shape === 'star' ? `<path d="M0 -20 L6 -6 L21 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-21 -6 L-6 -6Z" fill="${c}"/>`
    : `<path d="${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, r = i % 2 ? 11 : 22; return (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }).join(' ')}Z" fill="${c}"/>`;
  return `<svg viewBox="-30 -30 60 60" width="${size}" height="${size}" aria-hidden="true">${s.glow ? `<circle r="28" fill="${c}" opacity=".28"/>` : ''}${body}<circle cx="-6" cy="-6" r="4" fill="#fff" opacity=".55"/></svg>`;
}
const snackName = s => (s.glow ? 'glowing ' : '') + s.color + ' ' + s.shape;
function critterSVG(m) {
  const sleepy = m === 'sleepy', happy = m === 'happy', sick = m === 'yuck';
  return `<svg viewBox="-50 -56 100 100" class="pd-petsvg${happy ? ' happy' : ''}" aria-hidden="true">
    <ellipse cx="0" cy="38" rx="26" ry="5" fill="rgba(0,0,0,.35)"/><g class="pd-body">
    <path d="M-10 -30 Q-16 -46 -22 -48" stroke="#2fd2b0" stroke-width="3" fill="none"/><circle cx="-23" cy="-49" r="4" fill="#ffd23f"/>
    <path d="M10 -30 Q16 -46 22 -48" stroke="#2fd2b0" stroke-width="3" fill="none"/><circle cx="23" cy="-49" r="4" fill="#ffd23f"/>
    <path d="M-30 12 C-32 -30 32 -30 30 12 C30 32 16 36 0 36 C-16 36 -30 32 -30 12Z" fill="${sick ? '#9bd27a' : '#2fd2b0'}"/>
    <ellipse cx="-8" cy="20" rx="14" ry="10" fill="rgba(255,255,255,.18)"/>
    ${sleepy ? '<path d="M-10 -4 q10 8 20 0" stroke="#100d09" stroke-width="3" fill="none" stroke-linecap="round"/>' : `<circle cx="0" cy="-4" r="13" fill="#fff"/><circle cx="${happy ? 0 : 2}" cy="-2" r="7" fill="#100d09"/><circle cx="4" cy="-6" r="2.4" fill="#fff"/>`}
    <path d="${happy ? 'M-8 14 Q0 23 8 14' : sick ? 'M-7 18 q3 -4 7 0 q3 4 7 0' : 'M-5 16 Q0 19 5 16'}" stroke="#100d09" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="-14" cy="36" rx="7" ry="4" fill="#23a88d"/><ellipse cx="14" cy="36" rx="7" ry="4" fill="#23a88d"/></g>
    ${sleepy ? '<text x="26" y="-30" class="pd-zzz">z z</text>' : ''}</svg>`;
}
// it guesses from the closest snack it has seen, the way a simple AI guesses from its examples
function critterGuess(s) {
  const ex = P.critter.ex || []; if (!ex.length) return { good: Math.random() < .5, seen: false };
  let best = 9, votes = [];
  ex.forEach(e => { const d = (e.color !== s.color) + (e.shape !== s.shape) + (e.glow !== s.glow); if (d < best) { best = d; votes = [e.good]; } else if (d === best) votes.push(e.good); });
  const yes = votes.filter(Boolean).length; return { good: yes * 2 === votes.length ? Math.random() < .5 : yes * 2 > votes.length, seen: best === 0 };
}
let critMode = 'home', critSnack = null, critMood = null, critMoodT = 0;
function critTick() { const c = P.critter; if (!c) return; const now = Date.now(), mins = (now - (c.last || now)) / 60000; if (mins > 0) c.food = Math.max(10, c.food - mins / 25); c.last = now; }
function critSay(text) { const b = $('#pd-critter .pd-pet-say'); if (!b) return; b.hidden = false; const v = V(); if (v) v.babble(text, { speed: 34, pitch: 560, vol: .13, onChar: i => b.textContent = text.slice(0, i) }); else b.textContent = text; }
function critFace(m) { critMood = m; clearTimeout(critMoodT); const b = $('#pd-critter .pd-crit-btn'); if (b) b.innerHTML = critterSVG(m); critMoodT = setTimeout(() => { critMood = null; const x = $('#pd-critter .pd-crit-btn'); if (x) x.innerHTML = critterSVG(critBase()); }, 2000); }
const critBase = () => P.critter && P.critter.food < 25 ? 'sleepy' : 'ok';
function renderCritter() {
  const ui = W.__pd; if (!ui || !ui.critter) return; const box = ui.critter, l = level();
  if (!P.critter) {
    if (l < 3) { box.innerHTML = `<p class="pd-k">amari’s crib · ???</p><div class="pd-pet-wrap pd-mystery">?</div><p class="pd-pet-help">Something’s been eating Amari’s snacks at night. Hit level 3 to find out what.</p>`; return; }
    let picks = shuffle(CRITTER_NAMES).slice(0, 6);
    const draw = (found) => {
      box.innerHTML = found ? `<p class="pd-k">a stowaway!</p><div class="pd-pet-wrap">${critterSVG('happy')}</div>
        <p class="pd-pet-help">A little critter snuck onto the ship and moved into Amari’s crib. It’s hungry and it doesn’t know which space snacks are safe yet. You’re gonna have to show it. Name it:</p>
        <div class="pd-names">${picks.map(n => `<button type="button" class="pd-g" data-n="${n}">${n}</button>`).join('')}<button type="button" class="pd-g" data-a="more">More ↻</button></div>`
        : `<p class="pd-k">amari’s crib</p><div class="pd-pet-wrap pd-mystery">👀</div><p class="pd-pet-help">Something’s moving behind Amari’s couch…</p><button type="button" class="pd-btn" data-a="look">Look behind the couch</button>`;
      if (!found) { $('[data-a="look"]', box).onclick = () => { sfx('hatch'); draw(true); }; return; }
      $('[data-a="more"]', box).onclick = () => { picks = shuffle(CRITTER_NAMES.filter(n => !picks.includes(n))).slice(0, 6); sfx('pop'); draw(true); };
      box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
        P.critter = { name: b.dataset.n, food: 60, last: Date.now(), ex: [], best: 0 }; save(); sfx('level'); addXP(15, 'critter'); renderCritter(); amariChanged();
        setTimeout(() => critSay('Bip! ' + P.critter.name + ' hungry! Which snacks good?'), 300);
      });
    };
    draw(false); return;
  }
  critTick(); const c = P.critter, seen = new Set(c.ex.map(snackKey)).size;
  const head = () => `<p class="pd-k">amari’s stowaway · smarts ${c.best}/5</p>
    <div class="pd-pet-wrap"><p class="pd-pet-say" hidden></p><button type="button" class="pd-crit-btn pd-pet-btn" aria-label="Tap ${esc(c.name)}">${critterSVG(critMood || critBase())}</button></div>
    <h3 class="pd-pet-name"></h3>
    <div class="pd-meter-row"><span>Food</span><div class="pd-bar small"><i style="width:${Math.round(c.food)}%;background:${c.food < 25 ? '#ff6b5e' : '#2fd2b0'}"></i></div></div>`;
  if (critMode === 'show') {
    critSnack = critSnack || randSnack();
    box.innerHTML = head() + `<p class="pd-pet-help"><b>Show it a snack.</b> It watches what you do and copies you later. It’s seen ${seen} kind${seen === 1 ? '' : 's'} so far.</p>
      <div class="pd-snack">${snackSVG(critSnack, 84)}<span>${snackName(critSnack)}</span></div>
      <div class="pd-row"><button type="button" class="pd-btn small" data-f="1">Feed it 😋</button><button type="button" class="pd-btn small ghost" data-f="0">Toss it 🚫</button></div>
      <div class="pd-row"><button type="button" class="pd-btn small ghost" data-m="pick">Let it pick on its own ›</button></div>`;
    box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
      const good = b.dataset.f === '1', s = critSnack; c.ex.push(Object.assign({ good }, s)); if (c.ex.length > 40) c.ex.shift();
      if (good) { c.food = Math.min(100, c.food + 6); }
      const wasGood = snackGood(s); critSnack = null;
      if (good && !wasGood) { sfx('wrong'); critFace('yuck'); critSay('Bleh! Tummy hurt… but ' + c.name + ' copies you.'); }
      else { sfx(good ? 'right' : 'pop'); critFace('happy'); critSay(good ? 'Nom nom! Remember.' : 'Ew. Remember.'); }
      save(); addXP(1, 'critter'); setTimeout(renderCritter, 900);
    });
  } else if (critMode === 'pick') {
    const round = Array.from({ length: 5 }, randSnack), res = round.map(s => { const g = critterGuess(s); return { s, g: g.good, seen: g.seen, ok: g.good === snackGood(s) } }), score = res.filter(r => r.ok).length;
    const miss = res.find(r => !r.ok && !r.seen), wrongEx = res.find(r => !r.ok && r.seen);
    const tip = score === 5 ? 'Perfect! It learned the rule from your examples. That’s how AI learns.'
      : wrongEx ? 'It ate a bad one it had seen before. That means somebody showed it wrong. AI copies the examples it gets, mistakes and all.'
      : miss ? `It never saw a ${snackName(miss.s)} snack, so it guessed. Show it more kinds and it gets smarter.` : 'Show it more snacks and it gets smarter.';
    if (score > c.best) c.best = score;
    c.food = Math.min(100, c.food + score * 3); save(); addXP(5, 'critter');
    if (score === 5 && !P.badges.tamer) { badge('tamer'); addXP(25, 'critter'); }
    box.innerHTML = head() + `<p class="pd-pet-help"><b>${esc(c.name)} picks on its own: ${score}/5</b></p>
      <div class="pd-picks">${res.map(r => `<div class="pd-pick ${r.ok ? 'ok' : 'no'}">${snackSVG(r.s, 46)}<span>${r.g ? 'ate it' : 'tossed it'}</span><b>${r.ok ? '✓' : '✗'}</b></div>`).join('')}</div>
      <p class="pd-pet-help">${tip}</p>
      <div class="pd-row"><button type="button" class="pd-btn small" data-m="show">Show it more snacks</button><button type="button" class="pd-btn small ghost" data-m="pick">Again</button></div>`;
    sfx(score >= 4 ? 'level' : score >= 2 ? 'right' : 'wrong'); setTimeout(() => { critFace(score >= 3 ? 'happy' : 'yuck'); critSay(score === 5 ? c.name + ' smart now!' : score >= 3 ? 'Getting it!' : 'Confused… show more?'); }, 200);
  } else {
    box.innerHTML = head() + `<p class="pd-pet-help">${c.food < 25 ? esc(c.name) + ' is sleepy and hungry. Feed it some snacks.' : 'It only knows the snacks you’ve shown it. Some space snacks make it sick.'}</p>
      <div class="pd-row"><button type="button" class="pd-btn small" data-m="show">Show it snacks</button><button type="button" class="pd-btn small ghost" data-m="pick"${c.ex.length ? '' : ' disabled'}>Let it pick</button></div>`;
  }
  $('.pd-pet-name', box).textContent = c.name;
  $('.pd-crit-btn', box).onclick = () => { sfx('squeak'); critFace('happy'); critSay(['Bip!', 'Hehe!', c.name + ' likes you.', 'Snack?', 'Boop!'][Math.floor(Math.random() * 5)]); };
  box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { critMode = b.dataset.m; sfx('pop'); renderCritter(); });
}

const sec = $('#play');
if (sec) {
  const ui = {
    card: $('#pd-card'), pet: $('#pd-pet'), critter: $('#pd-critter'), games: $('#pd-games'), main: $('#pd-main'), stage: $('#pd-stage'), crew: $('#pd-crew')
  };
  W.__pd = ui;
  renderCard(); renderPet(); renderCritter(); renderGames(); beatBanner(); renderCrew(); if (P.crew) { crewCard(); crewLoad(); startPoll(); }
}

W.OTAI_PLAY = { crewReload: () => { if (P.crew) { crewLoad(); startPoll(); } else renderCrew(); }, addXP, open: openGame, level, progress: P, save, toast, sfx, ensureCode, code: () => shipCode, rpc, badge, runGame, games: GAMES, clean: cleanOne, amariSVG, lookNow, HOODIES, WALLS, brainLvl, BRAIN_STEP, mood, amariNow, renderPet, changed: () => amariChanged(),
  refresh: () => { renderCard(); renderPet(); renderCritter(); }, critterArt: () => P.critter ? critterSVG(critBase()) : null,
  reef: reefNow, reefDone, reefReward, pet: petNow, setPet, petNo, dnaOf, giveCritter, critterSVG: () => P.critter ? critterSVG('happy') : '', petDo, homeBadges, tickle, eggFound, FOOD, inv: invNow, addSnack, eatSnack, snackCount,
  stage: stageNow, STAGES, careAdd, nextStage, kind: kindNow, setKind, pr, voiceTune,
  amari: () => { const a = amariNow(); petTick(); return { pet: petNow(), stage: stageNow(), kind: kindNow() || 'boy', level: level(), gear: Object.assign({}, a.gear), look: JSON.parse(JSON.stringify(lookNow())), mood: mood(), energy: a.energy, fun: a.fun, mess: a.mess, brain: brainLvl() }; } };
