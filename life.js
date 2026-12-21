/* Our Turn AI: Amari's life. The one loop that ties everything together.
   Missions have real goals. Hitting a goal fixes a ship system, grows Amari's brain and pays out stardust.
   Stardust buys fits for Amari and stuff for his crib. Ignore him and he gets hungry, bored and messy, never sick or gone.
   Everything here is saved with the kid's progress (play.js). Nothing personal: every item comes from a preset list. */

const W = window, D = document;
const $ = (s, r = D) => r.querySelector(s);
const PL = () => W.OTAI_PLAY;
const P = () => PL().progress;
const sfx = n => W.OTAI_SOUND ? W.OTAI_SOUND.sfx(n) : null;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------------------------------------------------------- missions: every one has a goal you can hit */
const MISSIONS = [
  { sys: 'Sensors', game: 'hunt', need: 4, of: 5, goal: 'Catch 4 of 5 made-up facts' },
  { sys: 'Comms', game: 'chef', need: 3, of: 3, goal: 'Cook all 3 prompts to 4 out of 4' },
  { sys: 'Engines', game: 'robot', need: 1, of: 1, goal: 'Train the robot, fix its mistakes, pass the final test' },
  { sys: 'Fuel', game: 'hype', need: 5, of: 6, goal: 'Sort 5 of 6 real hustles from hype' },
  { sys: 'Shields', game: 'fake', need: 5, of: 6, goal: 'Catch 5 of 6 scams' },
  { sys: 'Autopilot', game: 'helper', need: 2, of: 2, goal: 'Build 2 helpers that actually do their job' }
];
// the free ship gets these; the rest will be part of the full ship once parents can unlock it (nothing locked yet)
const FREE_MISSIONS = [0, 4];
const missionOf = k => MISSIONS.findIndex(m => m.game === k);
const fixed = i => !!(P().awarded || {})['m' + i];
const bestOf = k => (P().mbest || {})[k] || 0;

function banner(k) {
  const i = missionOf(k); if (i < 0) return '';
  const m = MISSIONS[i], b = Math.min(bestOf(k), m.need), pct = Math.round(b / m.need * 100);
  return `<div class="ms-goal-in${fixed(i) ? ' done' : ''}"><b>${fixed(i) ? '✓ ' + m.sys + ' online' : '🎯 Fix the ' + m.sys.toLowerCase()}:</b> ${esc(m.goal)}
    <div class="pd-bar small"><i style="width:${fixed(i) ? 100 : pct}%"></i></div><small>${fixed(i) ? 'Fixed. Replays still pay ✦ 15.' : 'Best so far: ' + b + ' of ' + m.need + ' · Reward: ✦ 60 + brain boost'}</small></div>`;
}
function refreshBanners() {
  D.querySelectorAll('[data-goal]').forEach(el => el.innerHTML = banner(el.dataset.goal));
  D.querySelectorAll('.ms-goal').forEach(el => drawGoal(el));
}

/* ---------------------------------------------------------------- stardust */
function dust(n, why) {
  n = Math.round(n); if (!(n > 0)) return;
  const p = P(); p.dust = (p.dust || 0) + n; PL().save();
  const f = D.createElement('div'); f.className = 'pd-float pd-float-dust'; f.textContent = '+' + n + ' ✦'; D.body.appendChild(f); setTimeout(() => f.remove(), 1300);
  drawHud(); renderShop();
}
function grow(brain, fun, energy) {
  const a = PL().amariNow(), before = PL().brainLvl();
  a.brain = (a.brain || 0) + (brain || 0); a.fun = Math.min(100, (a.fun || 0) + (fun || 0)); a.energy = Math.min(100, a.energy + (energy || 0));
  PL().save(); PL().careAdd && PL().careAdd((brain || 0) + ((fun || 0) + (energy || 0)) / 2);
  const after = PL().brainLvl();
  if (after > before) setTimeout(() => { sfx('level'); PL().toast('Amari’s brain hit level ' + after + '!', '#b892ff'); }, 500);
  drawHud();
}

/* ---------------------------------------------------------------- learning feeds Amari: missions drop food and fits */
const COMMON = ['pizza', 'mango', 'juice', 'donut'];
let haul = [];
const rnd = a => a[Math.floor(Math.random() * a.length)];
function dropSnack(k, quiet) {
  k = k || rnd(COMMON); PL().addSnack(k, 1); haul.push({ t: 'snack', k });
  if (quiet) { const f = D.createElement('div'); f.className = 'pd-float pd-float-dust'; f.textContent = '+' + PL().FOOD[k][0]; D.body.appendChild(f); setTimeout(() => f.remove(), 1300); }
}
function dropItem(crib) {
  const p = P(); p.owned = p.owned || {};
  const pool = SHOP.filter(x => x[3] > 0 && !x[5] && !p.owned[x[0] + '-' + x[1]] && (crib == null || CRIB.includes(x[0]) === crib));
  if (!pool.length) { dust(40); return; }
  const it = rnd(pool); p.owned[it[0] + '-' + it[1]] = 1; p.newItems = (p.newItems || []).concat(it[0] + '-' + it[1]).slice(-30); PL().save();
  haul.push({ t: 'item', slot: it[0], id: it[1], name: it[2] });
}
function itemIcon(slot, id) { return slot === 'hoodie' ? '👕' : slot === 'wall' ? '🎨' : { classic: '💇', hightop: '💇', puffs: '💇', frohawk: '💇', shades: '🕶️', specs: '👓', stars: '🤩', chain: '📿', ice: '💎', phones: '🎧', crown: '👑', planet: '🪐', turn: '✊', boom: '📻', amari: '🖼️', bag: '🛋️', lamp: '💡', lights: '✨', arcade: '🕹️' }[id] || '🎁'; }
function equip(slot, id) {
  const L = PL().lookNow(); if (slot === 'posters' || slot === 'furn') L[slot][id] = true; else L[slot] = id;
  P().newItems = (P().newItems || []).filter(x => x !== slot + '-' + id); PL().save(); PL().changed(); renderShop(); drawHud(); PL().renderPet();
}
// the moment: "You earned X. Give it to Amari."
function showHaul(from) {
  if (!haul.length) return; const got = haul; haul = [];
  let g = D.getElementById('otai-earn'); if (g) g.remove();
  g = D.createElement('div'); g.id = 'otai-earn'; g.className = 'otai-modal'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'You earned stuff for Amari');
  const q = PL().pr();
  const rows = got.map((x, i) => x.t === 'critter'
    ? `<div class="er-row rare" data-i="${i}"><i class="er-crit">${PL().critterSVG()}</i><span><b>${esc(x.name)}, a stowaway!</b><small>super rare sidekick · lives in the crib now</small></span><button type="button" class="pd-btn small" data-give="${i}">Say hi</button></div>`
    : x.t === 'snack'
    ? `<div class="er-row" data-i="${i}"><i>${PL().FOOD[x.k][0]}</i><span><b>${PL().FOOD[x.k][1]}</b><small>food</small></span><button type="button" class="pd-btn small" data-give="${i}">Feed ${q.him}</button></div>`
    : `<div class="er-row rare" data-i="${i}"><i>${itemIcon(x.slot, x.id)}</i><span><b>${esc(x.name)}</b><small>${CRIB.includes(x.slot) ? 'for the crib' : 'new fit'} · rare drop</small></span><button type="button" class="pd-btn small" data-give="${i}">${CRIB.includes(x.slot) ? 'Put it up' : 'Put it on'}</button></div>`).join('');
  g.innerHTML = `<div class="gf-card er-card"><div class="gf-ico">🎁</div><h3>You earned ${got.length > 1 ? got.length + ' things' : 'something'}!</h3><p>${esc(from || 'From your mission')}. Give it to Amari.</p><div class="er-list">${rows}</div>
    <div class="pa-tf"><button type="button" class="pd-btn" data-all>Give it all to Amari</button><button type="button" class="pd-btn ghost" data-save>Save it</button></div></div>`;
  D.body.appendChild(g); sfx('fanfare');
  const give = i => { const x = got[i]; if (!x || x.done) return; x.done = 1; if (x.t === 'critter') sfx('happy'); else if (x.t === 'snack') PL().eatSnack(x.k); else equip(x.slot, x.id); const r = g.querySelector(`[data-i="${i}"]`); if (r) { r.classList.add('given'); const b = r.querySelector('button'); b.textContent = '✓'; b.disabled = true; } };
  g.querySelectorAll('[data-give]').forEach(b => b.onclick = () => { give(+b.dataset.give); if (got.every(x => x.done)) setTimeout(() => g.remove(), 700); });
  $('[data-all]', g).onclick = () => { got.forEach((x, i) => give(i)); sfx('happy'); setTimeout(() => { g.remove(); PL().renderPet(); }, 600); };
  $('[data-save]', g).onclick = () => { sfx('pop'); g.remove(); PL().renderPet(); PL().toast('Saved. Feed and Dress on Amari’s card use them.', '#5eead4'); };
}
D.addEventListener('otai:game', e => {
  const { k, type, score } = e.detail || {};
  if (type === 'right') {
    if (k === 'clean') { dust(3); PL().careAdd && PL().careAdd(4); return; }
    if (k === 'snack') { dust(3); grow(2, 4, 0); return; }
    dust(2); grow(3, 3, 2); if (Math.random() < .35) dropSnack(null, true); return;
  }
  if (type !== 'done') return;
  grow(0, 20, 0); dust(10); dropSnack();
  const gname = (PL().games || []).find ? ((PL().games.find(x => x.k === k) || {}).t || 'the game') : 'the game';
  const i = missionOf(k); if (i < 0) { setTimeout(() => showHaul('From playing ' + gname), 700); return; }
  const m = MISSIONS[i], p = P(); p.mbest = p.mbest || {};
  if ((+score || 0) > (p.mbest[k] || 0)) p.mbest[k] = Math.min(+score || 0, m.of);
  if ((+score || 0) >= m.need) {
    if (!fixed(i)) {
      p.awarded = p.awarded || {}; p.awarded['m' + i] = 1; PL().save();
      setTimeout(() => {
        sfx('fanfare'); PL().toast(m.sys + ' back online! +60 ✦', '#5eead4');
        dust(60); grow(20, 10, 10); PL().addXP(50, 'mission'); PL().badge('mission'); dropItem(); dropSnack('cake'); { const nFix = MISSIONS.filter((_, j) => fixed(j)).length; if (nFix >= 3 || Math.random() < .2) { const cn = PL().giveCritter(); if (cn) haul.push({ t: 'critter', name: cn }); } } showHaul(m.sys + ' back online'); drawReplay();
        W.OTAI_LESSON && W.OTAI_LESSON.done(i); PL().changed(); refreshBanners();
      }, 700);
    } else { setTimeout(() => { dust(15); if (Math.random() < .4) dropItem(); showHaul('You won ' + gname + ' again'); }, 700); }
  } else {
    setTimeout(() => { PL().toast('Goal is ' + m.need + '. You got ' + (score || 0) + '. Run it back!', '#e8b33a'); showHaul('From playing ' + gname); }, 700);
  }
  PL().save(); refreshBanners();
});

/* the mission boxes inside each mission on the bridge: goal, progress, start, and the game plays right there */
function drawGoal(el) {
  const i = +el.dataset.i, m = MISSIONS[i];
  el.innerHTML = banner(m.game) + `<button type="button" class="pd-btn ms-start">${fixed(i) ? 'Play it again ›' : 'Start the mission ›'}</button>`;
  $('.ms-start', el).onclick = () => startMission(i, el);
}
function startMission(i, el) {
  if (locked(!FREE_MISSIONS.includes(i))) { PL().toast('That mission is part of the full ship. A grown-up can unlock it in “Back the build”.', '#b892ff'); return; }
  const st = el.nextElementSibling; if (!st || !st.classList.contains('ms-stage')) return;
  sfx('pop'); st.hidden = false; el.hidden = true;
  st.innerHTML = `<div class="pd-stage-top"><button type="button" class="pd-back ms-back">‹ Back to the mission</button><b>${esc(PL().games.find(g => g.k === MISSIONS[i].game).t)}</b></div><div class="pd-goal" data-goal="${MISSIONS[i].game}">${banner(MISSIONS[i].game)}</div><div class="pd-play" aria-live="polite"></div>`;
  PL().runGame(MISSIONS[i].game, $('.pd-play', st));
  const panel = st.closest('#ship-panel-body'); if (panel) panel.scrollTop = Math.max(0, st.offsetTop - 60); else st.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
D.addEventListener('click', e => {
  const b = e.target.closest('.ms-stage .pd-back'); if (!b) return;
  const st = b.closest('.ms-stage'); W.AMARI_VOICE && W.AMARI_VOICE.stop();
  st.hidden = true; st.innerHTML = ''; const g = st.previousElementSibling; if (g) { g.hidden = false; drawGoal(g); }
});
function wireLessons() {
  const arts = D.querySelectorAll('#lesson-list > article'); if (!arts.length) return false;
  arts.forEach((art, i) => {
    if (art.querySelector('.ms-goal') || !MISSIONS[i]) return;
    const body = art.querySelector('.lesson-body'); if (!body) return;
    const g = D.createElement('div'); g.className = 'ms-goal'; g.dataset.i = i;
    const st = D.createElement('div'); st.className = 'ms-stage'; st.hidden = true;
    const tag = D.createElement('p'); tag.className = 'ms-tier'; tag.textContent = FREE_MISSIONS.includes(i) ? 'free mission' : '★ full ship mission · free while we build';
    body.insertBefore(st, body.firstChild); body.insertBefore(g, st); body.insertBefore(tag, g);
    const k = art.querySelector('.m-kicker'); if (k) k.textContent = 'bonus · do it for real, out in the world:';
    drawGoal(g);
  });
  return true;
}

/* ---------------------------------------------------------------- the shop */
const SHOP = [
  // his fits: one per slot
  ['hoodie', 'gold', 'Gold hoodie', 0], ['hoodie', 'teal', 'Teal hoodie', 40], ['hoodie', 'purple', 'Purple hoodie', 40], ['hoodie', 'red', 'Red hoodie', 40], ['hoodie', 'black', 'Black hoodie', 60, 1], ['hoodie', 'white', 'White hoodie', 60, 1], ['hoodie', 'coral', 'Reef hoodie', 0, 0, 'reef'],
  ['afro', 'classic', 'Classic fro', 0], ['afro', 'hightop', 'High-top', 60], ['afro', 'puffs', 'Puffs', 80, 1], ['afro', 'frohawk', 'Frohawk', 120, 1],
  ['eyes', 'none', 'No glasses', 0], ['eyes', 'shades', 'Shades', 30], ['eyes', 'specs', 'Gold specs', 40], ['eyes', 'stars', 'Star shades', 70, 1],
  ['neck', 'none', 'No chain', 0], ['neck', 'chain', 'Gold chain', 50], ['neck', 'ice', 'Iced chain', 150, 1],
  ['head', 'none', 'Nothing on top', 0], ['head', 'phones', 'Headphones', 50], ['head', 'crown', 'Crown', 200, 1],
  // his crib
  ['wall', 'warm', 'Warm walls', 0], ['wall', 'midnight', 'Midnight walls', 50], ['wall', 'teal', 'Teal walls', 50], ['wall', 'purple', 'Purple walls', 50], ['wall', 'gold', 'Gold walls', 80, 1],
  ['posters', 'planet', 'Planet poster', 30], ['posters', 'turn', 'OUR TURN poster', 30], ['posters', 'boom', 'Boombox poster', 40], ['posters', 'amari', 'Amari portrait', 60, 1],
  ['furn', 'bag', 'Bean bag', 60], ['furn', 'lamp', 'Floor lamp', 40], ['furn', 'lights', 'String lights', 50, 1], ['furn', 'arcade', 'Mini arcade', 150, 1]
];
const SLOT_NAME = { hoodie: 'Hoodie', afro: 'Hair', eyes: 'Glasses', neck: 'Chain', head: 'On top', wall: 'Walls', posters: 'Posters', furn: 'Furniture' };
const FITS = ['hoodie', 'afro', 'eyes', 'neck', 'head'], CRIB = ['wall', 'posters', 'furn'];
let shopTab = 'fits', shopMsg = '';
const owned = (slot, id) => !!(P().owned || {})[slot + '-' + id];
const wearing = (slot, id) => { const L = PL().lookNow(); return slot === 'posters' || slot === 'furn' ? !!L[slot][id] : L[slot] === id; };
function swatch(slot, id) {
  if (slot === 'hoodie') return `<i class="sh-sw" style="background:${PL().HOODIES[id]}"></i>`;
  if (slot === 'wall') return `<i class="sh-sw" style="background:linear-gradient(${PL().WALLS[id].join(',')})"></i>`;
  return `<i class="sh-ic">${{ classic: '◍', hightop: '▮', puffs: '◉◉', frohawk: '⌒', none: '·', shades: '▬▬', specs: '○○', stars: '★★', chain: '◡', ice: '◇', phones: '🎧', crown: '♛', planet: '🪐', turn: '✊', boom: '📻', amari: '👁', bag: '●', lamp: '💡', lights: '✧', arcade: '🕹' }[id] || '·'}</i>`;
}
function renderShop() {
  const box = D.getElementById('pd-shop'); if (!box || !PL()) return;
  const p = P(), L = PL().lookNow(), slots = shopTab === 'fits' ? FITS : CRIB;
  box.innerHTML = `<p class="pd-k">amari’s shop</p>
    <div class="sh-top"><div class="sh-pre">${PL().amariSVG('happy', L)}</div><div><span class="pd-dust big">✦ ${p.dust || 0}</span><p class="pd-pet-help">Missions drop rare fits and crib pieces. Stardust buys the rest.</p></div></div>
    <div class="sh-tabs"><button type="button" class="pd-g${shopTab === 'fits' ? ' on' : ''}" data-t="fits">Fits</button><button type="button" class="pd-g${shopTab === 'crib' ? ' on' : ''}" data-t="crib">Crib</button></div>
    ${shopMsg ? `<p class="sh-msg">${esc(shopMsg)}</p>` : ''}
    ${slots.map(slot => `<p class="pd-label">${SLOT_NAME[slot]}</p><div class="sh-grid">${SHOP.filter(x => x[0] === slot).map(([s, id, name, price, full, only]) => {
      const own = owned(s, id) || (price === 0 && !only), on = wearing(s, id);
      if (only && !own) return `<button type="button" class="sh-item lockd" data-s="${s}" data-id="${id}">${swatch(s, id)}<b>${esc(name)}</b><small>🪸 Prompt Reef only</small></button>`;
      const isNew = (p.newItems || []).includes(s + '-' + id);
      return `<button type="button" class="sh-item${on ? ' on' : ''}${own ? ' own' : ''}${isNew ? ' new' : ''}" data-s="${s}" data-id="${id}">${isNew ? '<em class="sh-new">NEW</em>' : ''}${swatch(s, id)}<b>${esc(name)}</b><small>${on ? (s === 'posters' || s === 'furn' ? 'In the crib ✓' : 'Wearing ✓') : own ? (s === 'posters' || s === 'furn' ? 'Owned · tap to put out' : 'Owned · tap to wear') : '✦ ' + price}</small>${full ? '<em>★ full ship</em>' : ''}</button>`;
    }).join('')}</div>`).join('')}
    <p class="pd-note">★ items will be part of the full ship later. Right now everything is open.</p>`;
  box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { shopTab = b.dataset.t; shopMsg = ''; sfx('pop'); renderShop(); });
  box.querySelectorAll('.sh-item').forEach(b => b.onclick = () => shopTap(b.dataset.s, b.dataset.id));
}
function shopTap(slot, id) {
  const p = P(), L = PL().lookNow(), item = SHOP.find(x => x[0] === slot && x[1] === id); if (!item) return;
  if (item[5] && !owned(slot, id)) { shopMsg = 'You can’t buy the ' + item[2].toLowerCase() + '. Restore Prompt Reef in the galaxy to earn it.'; sfx('wrong'); renderShop(); return; }
  const price = item[3], toggle = slot === 'posters' || slot === 'furn';
  if (!owned(slot, id) && price > 0) {
    if (locked(item[4])) { shopMsg = 'The ' + item[2].toLowerCase() + ' is part of the full ship. A grown-up can unlock it in “Back the build”.'; sfx('wrong'); renderShop(); return; }
    if ((p.dust || 0) < price) { shopMsg = 'You need ✦ ' + (price - (p.dust || 0)) + ' more for the ' + item[2].toLowerCase() + '. Run a mission.'; sfx('wrong'); renderShop(); return; }
    p.dust -= price; p.owned[slot + '-' + id] = 1; sfx('fanfare'); shopMsg = 'Copped the ' + item[2].toLowerCase() + '!';
    if (toggle) L[slot][id] = true; else L[slot] = id;
  } else {
    if (toggle) L[slot][id] = !L[slot][id]; else L[slot] = id;
    sfx('pop'); shopMsg = '';
  }
  p.newItems = (p.newItems || []).filter(x => x !== slot + '-' + id);
  PL().lookNow(); PL().save(); PL().changed(); renderShop(); drawHud(); PL().renderPet();
}


/* ---------------------------------------------------------------- free vs full ship
   GATE stays off until Stripe is wired up, so nobody gets locked out with no way in.
   When it's on: free = Amari, missions 1 and 5, the basic shop; full = everything else. */
const GATE = false;
const STRIPE_LINK = 'https://buy.stripe.com/cNiaEZgzz9Id0av3ux3Ru09';
const PORTAL = 'https://billing.stripe.com/p/login/9B6dRb3MN2fL3mH9SV3Ru00';
const isFull = () => !!P().full;
const locked = what => GATE && !isFull() && what;
async function checkFull() {
  const code = PL().code(); if (!code) return;
  try {
    const r = await PL().rpc('otai_ship_pet', { p_code: code }), f = !!(r && r.full);
    if (f !== !!P().full) { P().full = f; PL().save(); refreshBanners(); renderShop(); drawFull(); drawGiftBtn(); }
    if (f && r.no > 0 && r.dna != null) PL().setPet(r.no, r.dna);
  } catch (e) { }
}
function drawFull() {
  const st = D.getElementById('full-unlock'), gift = D.getElementById('full-gift'), help = D.getElementById('full-help'), buy = D.getElementById('full-buy');
  if (!st) return;
  const code = PL().code();
  st.innerHTML = isFull() ? '<p class="fu-on">✓ This ship is unlocked. Thank you for backing it. Paid with Stripe? <a href="' + PORTAL + '" target="_blank" rel="noopener noreferrer">Manage or cancel</a>.</p>' : code ? `<p class="fu-off">This ship (<b>${esc(code)}</b>) is on the free plan.</p>` : '';
  if (buy) buy.hidden = isFull();
  if (gift && !gift.dataset.on) {
    gift.dataset.on = 1;
    gift.innerHTML = `<details class="fu-box" open><summary>🎁 Have a gift code?</summary><div class="pd-row"><input class="pd-input" id="fu-gift-in" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GIFT-XXXX-XXXX" aria-label="Gift code"><button type="button" class="pd-btn small" id="fu-gift-go">Unlock</button></div><p class="pd-note" id="fu-gift-msg"></p></details>`;
    $('#fu-gift-go').onclick = () => redeem($('#fu-gift-in').value, $('#fu-gift-msg'));
  }
  if (help && !help.dataset.on) {
    help.dataset.on = 1;
    help.innerHTML = `<details class="fu-box"><summary>Can’t afford it? Ask for it free.</summary>
      <p class="pd-note"><b>For grown-ups only.</b> Money shouldn’t decide who gets to learn this. Tell us why $5.99 is a stretch right now, or what you or your kid will use it for. No proof, no paperwork. We’ll email you a free gift code.</p>
      <input class="pd-input" id="fu-help-mail" type="email" maxlength="254" autocomplete="email" placeholder="Your email, so we can send the code" aria-label="Your email">
      <textarea class="pd-input" id="fu-help-why" maxlength="500" rows="4" placeholder="Why it’s a stretch, or what you’ll use it for (500 characters max)" aria-label="Why, or what you’ll use it for"></textarea>
      <div class="pd-row"><button type="button" class="pd-btn small" id="fu-help-go">Send it</button><small id="fu-help-n">0/500</small></div>
      <p class="pd-note" id="fu-help-msg"></p>
      <p class="pd-note">We only use your email to send the code, and we delete your request once we answer it, or after 30 days.</p></details>`;
    const why = $('#fu-help-why'); why.oninput = () => { $('#fu-help-n').textContent = why.value.length + '/500'; };
    $('#fu-help-go').onclick = async () => {
      const msg = $('#fu-help-msg'), e = $('#fu-help-mail').value.trim(), w = why.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { msg.textContent = 'Add an email we can send the code to.'; return; }
      if (!w) { msg.textContent = 'Add a line about why, or what you’ll use it for.'; return; }
      msg.textContent = 'Sending…';
      let ok = false; try { ok = await PL().rpc('otai_help_submit', { p_email: e, p_reason: w }); } catch (x) { }
      msg.textContent = ok ? 'Got it. We read every one and we’ll email you back.' : 'That didn’t go through. Try again later.';
      if (ok) { $('#fu-help-go').disabled = true; sfx('pop'); }
    };
  }
}
// the pay button carries this ship's code to Stripe, so the payment unlocks the right ship
D.addEventListener('click', async e => {
  const a = e.target.closest('#full-buy'); if (!a) return;
  e.preventDefault();
  const c = (await PL().ensureCode().catch(() => null)) || PL().code();
  const url = STRIPE_LINK + (c ? '?client_reference_id=' + encodeURIComponent(c) : '');
  W.open(url, '_blank', 'noopener') || (location.href = url);
}, true);


/* ---------------------------------------------------------------- Builder missions: real things, built for real
   Step by step, with the real tools. Plain links, no tracking. Anything that needs an account or money says so,
   because those sites are for 13+ (GitHub) or 18+ (buying a domain, ElevenLabs, Stripe). */
const BUILDS = [
  { t: 'Build your first website', tools: 'Claude + GitHub', why: 'Every business, artist and team needs a home online. You can build one in an afternoon, free.',
    steps: [
      ['Pick what it’s about', 'One thing you love: your art, your team, your pet, your neighborhood. Keep it to one page.'],
      ['Have Claude write it', 'Go to claude.ai with a grown-up and paste the prompt below. Fill in the brackets.', 'Make me a one-page website about [my thing]. Use one HTML file with the styling inside it. Make it feel [colors and vibe]. Explain each part in simple words so I can change it myself.'],
      ['Open it on your computer', 'Copy the code into a file called index.html and double-click it. It opens in your browser. Now change one thing yourself: a color or a sentence.'],
      ['Put it on GitHub', 'GitHub is free, and you need to be 13 to have an account, so a grown-up can make it if you’re younger. Make a new repository and upload index.html.', '', 'grown-up if under 13'],
      ['Make it live', 'In the repository go to Settings, then Pages, pick “Deploy from a branch” and choose main. In a minute your site is live at yourname.github.io/your-repo.'],
      ['Check it on a phone', 'Open it on a phone. If anything looks off, ask Claude to fix it and upload the new file.', 'My website looks off on a phone: [what looks wrong]. Here is my code: [paste it]. Fix it and tell me what you changed.']
    ] },
  { t: 'Give it a real name', tools: 'Porkbun', why: 'A real domain like yourname.com makes it look legit. It’s the same thing Our Turn AI did.',
    steps: [
      ['Brainstorm names with Claude', 'Short, easy to spell, easy to say out loud.', 'Give me 10 short website names for [what my site is about]. Easy to spell, easy to say, no numbers or dashes.'],
      ['Check what’s free', 'Search your favorites at porkbun.com. Prices change, so look at the yearly price and the renewal price, not just the first year.'],
      ['A grown-up buys it', 'Buying a domain takes a card and an adult account. Usually it’s a yearly fee, so put a reminder on the calendar.', '', 'grown-up buys it'],
      ['Point it at your site', 'In Porkbun, open DNS for your domain. Ask Claude for the exact records for GitHub Pages, and check them against GitHub’s own help page.', 'Walk me step by step through pointing my Porkbun domain [name] at my GitHub Pages site [address]. Tell me exactly which DNS records to add.'],
      ['Turn on the lock', 'In GitHub, Settings, Pages, type your domain in “Custom domain”. When it lets you, tick “Enforce HTTPS”. It can take up to a day.']
    ] },
  { t: 'Give it a voice', tools: 'Claude + ElevenLabs', why: 'AI voices are everywhere now. Making one yourself shows you how they work, and how they can fool people.',
    steps: [
      ['Write a welcome', 'Two or three sentences that welcome people to your site. Write it with Claude, then make it sound like you.', 'Help me write a 3-sentence welcome for my website about [my thing]. Make it sound like a real [age] year old, not a robot.'],
      ['Make the audio', 'ElevenLabs accounts are for adults, so do this with a grown-up at elevenlabs.io. Pick a voice from their library, paste your welcome, download the MP3.', '', 'grown-up’s account'],
      ['The rule about voices', 'Never copy somebody’s voice without them saying yes. Not a friend, not a celebrity, not a parent. That’s how voice scams work.'],
      ['Put it on your site', 'Upload the MP3 to your GitHub repository, then ask Claude to add a play button.', 'Add a nice play button to my page that plays welcome.mp3 when you tap it. Here is my code: [paste it].']
    ] },
  { t: 'Open a little store', tools: 'Claude + Stripe', why: 'Real money comes from real people paying for something real. Start small and keep it honest.',
    steps: [
      ['Pick one real thing', 'Something you can actually make or do: stickers, drawings, a service for neighbors. Not a get-rich scheme.'],
      ['Price it for real', 'Add up what it costs you, then decide a fair price.', 'Help me price [my thing]. It costs me [costs] to make and takes [time]. What’s a fair price for people in my neighborhood? Show your math.'],
      ['Write the product page', 'Have Claude draft it, then rewrite it in your own words so it sounds like you.'],
      ['A grown-up sets up payments', 'Stripe accounts are for adults. A grown-up makes a Payment Link at stripe.com and you add a Buy button that opens it.', '', 'grown-up runs the money'],
      ['Store rules', 'Only sell what you can deliver. Keep your grown-up in every sale. Write down every sale and every cost.'],
      ['Get your first customer', 'Somebody you know. Deliver it, then ask them what to make better.']
    ] }
];
const LINKS = { 'claude.ai': 'https://claude.ai', 'GitHub': 'https://github.com', 'porkbun.com': 'https://porkbun.com', 'elevenlabs.io': 'https://elevenlabs.io', 'stripe.com': 'https://stripe.com' };
function linkify(t) { let h = esc(t); Object.entries(LINKS).forEach(([k, u]) => { h = h.replace(k, `<a href="${u}" target="_blank" rel="noopener noreferrer">${k}</a>`); }); return h; }
function renderBuilder() {
  const box = D.getElementById('builder-list'); if (!box || !PL()) return;
  const p = P(); p.build = p.build || {};
  box.innerHTML = BUILDS.map((b, i) => {
    const st = p.build['b' + i] || { s: [] }, done = b.steps.filter((_, j) => st.s[j]).length, all = done === b.steps.length;
    return `<details class="bd${st.done ? ' done' : ''}"${i === 0 ? ' open' : ''}><summary><span class="bd-n">B${i + 1}</span><span><b>${esc(b.t)}</b><small>${esc(b.tools)} · ${st.done ? '✓ built' : done + ' of ' + b.steps.length + ' steps'}</small></span></summary>
      <p class="bd-why">${esc(b.why)}</p>
      <ol class="bd-steps">${b.steps.map(([h, d, prompt, adult], j) => `<li class="${st.s[j] ? 'on' : ''}"><label><input type="checkbox" data-b="${i}" data-j="${j}"${st.s[j] ? ' checked' : ''}><b>${esc(h)}</b>${adult ? ` <em>${esc(adult)}</em>` : ''}</label><p>${linkify(d)}</p>${prompt ? `<div class="bd-prompt"><code>${esc(prompt)}</code><button type="button" class="pd-g" data-copy="${i}-${j}">Copy prompt</button></div>` : ''}</li>`).join('')}</ol>
      ${st.done ? '<p class="bd-done">✓ Built. Show somebody, then teach them how.</p>' : `<button type="button" class="pd-btn" data-built="${i}"${all ? '' : ' disabled'}>${all ? 'I built it! ✦ 100' : 'Tick every step to finish'}</button>`}
    </details>`;
  }).join('') + '<p class="pd-note">★ Builder missions will be part of the full ship. Right now they’re open to everybody. Links go straight to each site, no tracking.</p>';
  box.querySelectorAll('input[data-b]').forEach(c => c.onchange = () => { const k = 'b' + c.dataset.b; p.build[k] = p.build[k] || { s: [] }; p.build[k].s[+c.dataset.j] = c.checked; PL().save(); sfx('pop'); const open = [...box.querySelectorAll('details')].map(d => d.open); renderBuilder(); box.querySelectorAll('details').forEach((d, i) => d.open = open[i]); });
  box.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.copy.split('-').map(Number); try { navigator.clipboard.writeText(BUILDS[i].steps[j][2]); } catch (e) { } b.textContent = 'Copied'; sfx('pop'); });
  box.querySelectorAll('[data-built]').forEach(b => b.onclick = () => {
    const i = +b.dataset.built, k = 'b' + i; if (locked(true)) { PL().toast('Builder missions are part of the full ship.', '#b892ff'); return; }
    if (p.build[k].done) return; p.build[k].done = 1; PL().save();
    sfx('fanfare'); PL().toast('You built it for real! +100 ✦', '#ffd23f'); dust(100); grow(25, 15, 10); PL().addXP(60, 'build'); PL().badge('builder'); renderBuilder(); dropItem(true); dropSnack('cake'); showHaul('You built it for real');
  });
}

/* ---------------------------------------------------------------- gift codes: one popup, reachable from everywhere */
async function redeem(raw, msg) {
  const v = String(raw || '').trim().toUpperCase().replace(/\s+/g, ''); if (!v) { msg.textContent = 'Type the code first. It looks like GIFT-XXXX-XXXX.'; return false; }
  if (isFull()) { msg.textContent = 'This ship is already unlocked. Save the code for somebody else.'; return true; }
  msg.textContent = 'Checking…';
  const c = await PL().ensureCode(); if (!c) { msg.textContent = 'Couldn’t reach the ship. Try again in a minute.'; return false; }
  let r = 'bad'; try { r = await PL().rpc('otai_gift_redeem', { p_ship: c, p_gift: v }); } catch (e) { msg.textContent = 'Couldn’t reach the ship. Try again in a minute.'; return false; }
  if (r === 'ok') { P().full = true; PL().save(); setTimeout(checkFull, 300); sfx('fanfare'); PL().toast('Ship unlocked! 🎁', '#5eead4'); msg.innerHTML = '✓ Unlocked! Your ship code is <b>' + esc(c) + '</b>. Keep it, it’s how you get back in.'; drawFull(); refreshBanners(); renderShop(); drawGiftBtn(); return true; }
  msg.textContent = r === 'used' ? 'That gift code was already used on another ship.' : r === 'noship' ? 'Couldn’t find your ship. Try again in a minute.' : 'We read it as “' + v + '” and that’s not a code we have. Check each letter and try again. It looks like GIFT-AB23-CD45.';
  return false;
}
function giftOpen(pre) {
  sfx('pop'); let g = D.getElementById('otai-gift'); if (g) g.remove();
  g = D.createElement('div'); g.id = 'otai-gift'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Use a gift code');
  g.innerHTML = `<div class="gf-card"><button type="button" class="gf-x" aria-label="Close">✕</button><div class="gf-ico">🎁</div><h3>Got a gift code?</h3><p>Type it in and the whole ship unlocks. Free, forever.</p>
    <input class="pd-input" id="gf-in" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GIFT-XXXX-XXXX" aria-label="Gift code" value="${esc(pre || '')}">
    <button type="button" class="pd-btn" id="gf-go">Unlock my ship</button><p class="pd-note" id="gf-msg"></p></div>`;
  D.body.appendChild(g);
  const close = () => g.remove();
  $('.gf-x', g).onclick = close; g.onclick = e => { if (e.target === g) close(); };
  $('#gf-go', g).onclick = async () => { const ok = await redeem($('#gf-in', g).value, $('#gf-msg', g)); if (ok) setTimeout(close, 4500); };
  setTimeout(() => { const i = $('#gf-in', g); if (i && !pre) i.focus(); }, 60);
}
let giftBtn = null;
function drawGiftBtn() {
  if (!giftBtn) { giftBtn = D.createElement('button'); giftBtn.type = 'button'; giftBtn.id = 'otai-giftbtn'; giftBtn.textContent = '🎁 Gift code'; giftBtn.onclick = () => giftOpen(); D.body.appendChild(giftBtn); }
  const pan = D.getElementById('ship-panel'), chat = D.getElementById('ship-chat');
  giftBtn.hidden = isFull() || !D.documentElement.classList.contains('ship-on') || !!((pan && !pan.hidden) || (chat && !chat.hidden));
}
function giftFromLink() {
  // ourturnai.org/?gift=GIFT-XXXX-XXXX opens the popup with the code filled in, then cleans the address bar
  let q = ''; try { q = new URLSearchParams(location.search).get('gift') || ''; } catch (e) { }
  if (!q) return;
  try { const u = new URL(location.href); u.searchParams.delete('gift'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { }
  setTimeout(() => giftOpen(q.slice(0, 20)), 900);
}
D.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-gift]'); if (b) { e.preventDefault(); giftOpen(); } });

/* ---------------------------------------------------------------- daily mystery drop on Home: one a day, could be anything */
let dropBtn = null;
const dropReady = () => P().dropDay !== new Date().toDateString();
function drawDropBtn() {
  if (!dropBtn) { dropBtn = D.createElement('button'); dropBtn.type = 'button'; dropBtn.id = 'otai-drop'; dropBtn.innerHTML = '🎁 <b>Daily drop</b>'; dropBtn.onclick = openDrop; D.body.appendChild(dropBtn); }
  const pan = D.getElementById('ship-panel'), chat = D.getElementById('ship-chat');
  dropBtn.hidden = !dropReady() || !(W.OTAI_SHIP && W.OTAI_SHIP.isOn()) || !!((pan && !pan.hidden) || (chat && !chat.hidden));
}
function openDrop() {
  if (!dropReady()) return; P().dropDay = new Date().toDateString(); PL().save(); sfx('pop');
  const r = Math.random();
  if (r < .1) { dropItem(); dropSnack('cake'); } else if (r < .4) dropItem(); else { dropSnack(); if (Math.random() < .5) dropSnack(); }
  drawDropBtn(); showHaul('Today’s mystery drop');
}
/* ---------------------------------------------------------------- Missions: beaten games come back as Replay, for fun and loot */
function drawReplay() {
  const L = D.getElementById('lessons'); if (!L || !PL()) return;
  let box = D.getElementById('ms-replay');
  if (!box) { box = D.createElement('div'); box.id = 'ms-replay'; const list = D.getElementById('lesson-list'); if (!list) return; list.parentNode.insertBefore(box, list); }
  const won = MISSIONS.map((m, i) => ({ m, i })).filter(x => fixed(x.i));
  const games = PL().games || [];
  box.innerHTML = won.length ? `<p class="pd-label">🔁 Replay · win again for loot</p><div class="rp-row">${won.map(({ m }) => { const g = games.find(x => x.k === m.game) || { t: m.game, icon: '▶', c: '#5eead4' }; return `<button type="button" class="pa-game" data-rp="${m.game}" style="--c:${g.c}"><i>${g.icon}</i><small>${esc(g.t)}</small></button>`; }).join('')}</div><div class="rp-stage" hidden></div>`
    : `<p class="pd-note">Win a mission’s boss round and the game shows up here to replay any time.</p>`;
  box.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => {
    const k = b.dataset.rp, st = $('.rp-stage', box), g = games.find(x => x.k === k) || { t: k }; sfx('pop');
    st.hidden = false; st.innerHTML = `<div class="pa-gtop"><button type="button" class="pd-btn small ghost rp-x">‹ Close</button><b>${esc(g.t)}</b></div><div class="pd-play"></div>`;
    $('.rp-x', st).onclick = () => { st.hidden = true; st.innerHTML = ''; };
    PL().runGame(k, $('.pd-play', st)); st.scrollIntoView && st.scrollIntoView({ block: 'nearest' });
  });
}
/* ---------------------------------------------------------------- hatching your own */
function hatchInfo() {
  let g = D.getElementById('otai-hinfo'); if (g) g.remove();
  g = D.createElement('div'); g.id = 'otai-hinfo'; g.className = 'otai-modal'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Hatch your own Amari');
  g.innerHTML = `<div class="gf-card"><button type="button" class="gf-x" aria-label="Close">✕</button><div class="gf-ico">🥚</div><h3>Hatch your own Amari</h3>
    <p>Right now you’re raising a loaner. Unlock the ship and your egg hatches a one-of-a-kind Amari: a skin tone, eye color, marking and hairdo nobody else has, a personality, and a pet number. It’s yours on any phone with your ship code.</p>
    <button type="button" class="pd-btn" data-g>🎁 I have a gift code</button><button type="button" class="pd-btn ghost" data-b>Grown-ups: unlock the ship</button></div>`;
  D.body.appendChild(g);
  $('.gf-x', g).onclick = () => g.remove(); g.onclick = e => { if (e.target === g) g.remove(); };
  $('[data-g]', g).onclick = () => { g.remove(); giftOpen(); };
  $('[data-b]', g).onclick = () => { g.remove(); sfx('pop'); if (W.OTAI_SHIP && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.go('full'); else { const f = D.getElementById('full'); f && f.scrollIntoView({ behavior: 'smooth' }); } };
}
D.addEventListener('otai:hatched', e => {
  const pet = PL().pet(), q = PL().pr(); ['otai-gift', 'otai-hinfo'].forEach(id => { const x = D.getElementById(id); x && x.remove(); });
  const g = D.createElement('div'); g.id = 'otai-hatch'; g.className = 'otai-modal'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Your Amari hatched');
  g.innerHTML = `<div class="gf-card ev-card"><div class="ev-burst"></div><div class="ev-pets"><span class="ev-new">${PL().amariSVG('happy')}</span></div>
    <h3>Your Amari hatched!</h3><p><b>Amari ${PL().petNo(pet.no)}</b>. One of a kind. ${q.He} ${esc(pet.trait)}, and nobody else has ${q.his} look.</p><p>Run missions to earn food and fits for ${q.him}.</p><button type="button" class="pd-btn">Let’s go!</button></div>`;
  D.body.appendChild(g); sfx('fanfare'); setTimeout(() => sfx('level'), 700); PL().addSnack('cake', 1);
  $('button', g).onclick = () => { sfx('pop'); g.remove(); if (W.OTAI_SHIP && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.go('pet'); };
});
/* ---------------------------------------------------------------- boy or girl, picked the first time you board (kept on this device only) */
function kindPick() {
  if (D.getElementById('otai-kind')) return;
  const g = D.createElement('div'); g.id = 'otai-kind'; g.className = 'otai-modal'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Pick your Amari');
  const look = Object.assign({}, PL().lookNow(), { afro: 'classic' }), lookG = Object.assign({}, look, { afro: 'puffs' });
  g.innerHTML = `<div class="gf-card"><div class="gf-ico">🥚</div><h3>Your Amari is hatching!</h3><p>Who’s your Amari? You can switch any time in the crib.</p>
    <div class="kd-row"><button type="button" class="kd-pick" data-k="boy">${PL().amariSVG('happy', look, { stage: 0, kind: 'boy' })}<b>Boy</b></button><button type="button" class="kd-pick" data-k="girl">${PL().amariSVG('happy', lookG, { stage: 0, kind: 'girl' })}<b>Girl</b></button></div>
    <p class="pd-note">Raise them from a baby to all grown up. Keep the bars up, play missions, come back each day.</p></div>`;
  D.body.appendChild(g); sfx('pop');
  g.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { PL().setKind(b.dataset.k); sfx('fanfare'); g.remove(); PL().toast(b.dataset.k === 'girl' ? 'Say hi to baby Amari! 💜' : 'Say hi to baby Amari! 💛', '#5eead4'); if (W.OTAI_SHIP && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.go('pet'); });
}
let kindSeen = 0;
function kindCheck() {
  if (PL().kind()) return;
  if (!(W.OTAI_SHIP && W.OTAI_SHIP.isOn())) { kindSeen = 0; return; }
  const pan = D.getElementById('ship-panel'), chat = D.getElementById('ship-chat'); if ((pan && !pan.hidden) || (chat && !chat.hidden) || D.getElementById('otai-gift')) return;
  if (!kindSeen) kindSeen = Date.now(); else if (Date.now() - kindSeen > 2500) kindPick();
}
/* ---------------------------------------------------------------- growing up: the big moment */
D.addEventListener('otai:evolve', e => {
  const st = (e.detail && e.detail.stage) || 0, names = ['Baby', 'Kid', 'Teen', 'Grown'];
  let g = D.getElementById('otai-evolve'); if (g) g.remove();
  g = D.createElement('div'); g.id = 'otai-evolve'; g.className = 'otai-modal'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Amari grew up');
  const q = PL().pr();
  g.innerHTML = `<div class="gf-card ev-card"><div class="ev-burst"></div><div class="ev-pets"><span class="ev-old">${PL().amariSVG('ok', null, { stage: st - 1, kind: PL().kind() || 'boy' })}</span><span class="ev-arrow">›</span><span class="ev-new">${PL().amariSVG('happy', null, { stage: st, kind: PL().kind() || 'boy' })}</span></div>
    <h3>Amari grew up!</h3><p>${names[st - 1]} → <b>${names[st]}</b>. You raised ${q.him} right. ${st < 3 ? 'Keep it up and ' + q.he + ' keeps growing.' : q.Hes + ' all grown up now.'}</p><button type="button" class="pd-btn">Let’s go!</button></div>`;
  D.body.appendChild(g); sfx('fanfare'); setTimeout(() => sfx('level'), 700); dust(25 * st);
  $('button', g).onclick = () => { sfx('pop'); g.remove(); };
});

/* ---------------------------------------------------------------- the meters on screen while you're on the ship */
let hud = null;
function drawHud() {
  if (!PL()) return;
  if (!hud) {
    hud = D.createElement('button'); hud.type = 'button'; hud.id = 'otai-hud'; hud.setAttribute('aria-label', 'Amari’s meters. Tap to go to the crib.');
    hud.onclick = () => { sfx('pop'); hideTip(); if (W.OTAI_SHIP && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.go('pet'); };
    D.body.appendChild(hud);
  }
  const a = PL().amari(), m = a.mood, bar = (v, c) => `<span class="hb"><i style="width:${Math.max(4, Math.round(v))}%;background:${c}"></i></span>`;
  const brainPct = ((PL().amariNow().brain || 0) % PL().BRAIN_STEP) / PL().BRAIN_STEP * 100;
  hud.className = 'mood-' + m;
  hud.innerHTML = `<span class="hf">${PL().amariSVG(m)}</span><span class="hm">
    <span class="hr"><em>⚡</em>${bar(a.energy, a.energy < 25 ? '#ff6b5e' : '#5eead4')}</span>
    <span class="hr"><em>☺</em>${bar(a.fun, a.fun < 30 ? '#ff6b5e' : '#ff6bd5')}</span>
    <span class="hr"><em>🧠</em>${bar(brainPct, '#b892ff')}<b>${a.brain}</b></span></span>
    <span class="hd">✦ ${P().dust || 0}<small class="hstage">${PL().STAGES[PL().stage()].name}</small>${a.mess ? `<small>🗑 ${a.mess}</small>` : ''}</span>`;
}
let tipEl = null;
function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }
function showTip() {
  const p = P(); if (p.tutHud) return; p.tutHud = 1; PL().save();
  tipEl = D.createElement('div'); tipEl.className = 'otai-tip';
  const q = PL().pr(); tipEl.innerHTML = `<b>This is Amari. ${q.Hes} alive.</b> Keep ${q.his} bars up and ${q.he} grows up: baby, kid, teen, grown. Missions grow ${q.his} 🧠 brain, games keep ${q.him} hyped, and ${q.he} gets bored and messy if you leave. Earn ✦ stardust to dress ${q.him} and fix up the crib. <button type="button">Got it</button>`;
  $('button', tipEl).onclick = () => { sfx('pop'); hideTip(); };
  D.body.appendChild(tipEl); setTimeout(hideTip, 16000);
}
let shipSeen = 0;
setInterval(() => {
  if (!PL()) return;
  if (D.documentElement.classList.contains('ship-on')) { drawHud(); const pan = D.getElementById('ship-panel'), chat = D.getElementById('ship-chat'); hud.hidden = !!((pan && !pan.hidden) || (chat && !chat.hidden)); if (!shipSeen) shipSeen = Date.now(); if (hud.hidden) hideTip(); else if (Date.now() - shipSeen > 9000 && !P().tutHud) showTip(); }
  drawGiftBtn(); kindCheck(); drawDropBtn(); const sb = D.getElementById('ship-sub'); if (sb && PL().homeBadges) PL().homeBadges(sb);
}, 1000);

/* ---------------------------------------------------------------- start */
function daily() {
  const p = P(), d = new Date().toDateString();
  if (p.xp > 0 && p.dustDay !== d) { p.dustDay = d; setTimeout(() => { dust(10); PL().toast('You’re back! +10 ✦. Your daily mystery drop is waiting 🎁', '#e8b33a'); }, 2500); }
}
function boot() {
  if (!PL()) return setTimeout(boot, 200);
  PL().lookNow();
  if (!wireLessons()) setTimeout(wireLessons, 600);
  renderShop(); drawHud(); daily(); drawFull(); checkFull(); renderBuilder(); drawGiftBtn(); giftFromLink(); drawReplay();
  D.addEventListener('otai:amari', () => { drawHud(); });
  D.addEventListener('otai:restored', () => { P().full = false; renderShop(); refreshBanners(); drawFull(); checkFull(); });
}
boot();

W.OTAI_LIFE = { loot: from => { dropSnack(); if (Math.random() < .35) dropItem(); setTimeout(() => showHaul(from), 1400); }, gift: giftOpen, hatchInfo, showHaul, drawReplay, openDrop, renderBuilder, banner, dust, missions: MISSIONS, free: FREE_MISSIONS, renderShop, drawHud, isFull, gate: GATE, shop: SHOP };
