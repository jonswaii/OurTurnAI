/* Prompt Reef: the four locals and their problems. Everybody on the reef uses AI, and it keeps getting them wrong
   because they ask it badly. You fix it by asking better. The "AI" answers here are written ahead of time, so nothing
   anybody taps leaves the phone. */
const D = document, W = window;
const $ = (s, r = D) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PL = () => W.OTAI_PLAY, LF = () => W.OTAI_LIFE;
const sfx = k => W.OTAI_SOUND && W.OTAI_SOUND.sfx(k);

const WHO = {
  coral: { name: 'Coral', role: 'runs the Kelp Café', face: '🐠', col: '#ff8a7a' },
  shellby: { name: 'Old Shellby', role: 'oldest turtle on the reef', face: '🐢', col: '#7ec46a' },
  pinch: { name: 'Pinch', role: 'crab kid, shell trader', face: '🦀', col: '#ff6b5e' },
  luma: { name: 'Luma', role: 'keeps the lighthouse', face: '🪼', col: '#b892ff' }
};

function sheet(k) {
  let g = D.getElementById('reef-talk'); if (g) g.remove();
  const w = WHO[k];
  g = D.createElement('div'); g.id = 'reef-talk'; g.className = 'otai-modal'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Talking with ' + w.name);
  g.innerHTML = `<div class="gf-card rf-card" style="--c:${w.col}"><button type="button" class="gf-x" aria-label="Close">✕</button>
    <div class="rf-who"><i>${w.face}</i><span><b>${w.name}</b><small>${w.role}</small></span></div><div class="rf-body"></div></div>`;
  D.body.appendChild(g); $('.gf-x', g).onclick = () => g.remove();
  return { g, body: $('.rf-body', g) };
}
const said = (who, text) => `<p class="rf-say"><b>${esc(who)}:</b> ${text}</p>`;
const amari = text => `<p class="rf-say rf-amari"><b>Amari:</b> ${text}</p>`;
const aiBox = (text, good) => `<div class="rf-ai${good ? ' good' : ''}"><small>🤖 What the AI wrote</small><p>${text}</p></div>`;

/* ---------- 1. Coral: her menu sign. Build the prompt piece by piece and watch the answer get better. */
function coral(done) {
  const { g, body } = sheet('coral');
  const CHIPS = [
    { k: 'who', t: 'It’s for kids coming back from surfing', good: 1 },
    { k: 'what', t: 'Write a menu sign for my café', good: 1 },
    { k: 'details', t: 'Three snacks: kelp chips 2 shells, sea smoothie 3, coral cookies 1', good: 1 },
    { k: 'vibe', t: 'Make it fun, with ocean jokes', good: 1 },
    { k: 'x1', t: 'Make it good', good: 0 },
    { k: 'x2', t: 'Do it fast', good: 0 }
  ];
  const OUT = [
    'FOOD. EAT.',
    'MENU: food and drinks are available here.',
    'KELP CAFÉ MENU. Kelp chips, sea smoothie, coral cookies.',
    'KELP CAFÉ, after-surf snacks! Kelp chips (2 shells), Sea smoothie (3), Coral cookies (1).',
    '🌊 KELP CAFÉ: FIN-TASTIC AFTER-SURF SNACKS! 🌊 Kelp Chips, 2 shells, crunchy enough to make a shark jealous. Sea Smoothie, 3 shells, it’s un-BUBBLE-lievable. Coral Cookies, 1 shell, best deal on the reef!'
  ];
  const got = new Set();
  const draw = msg => {
    const n = got.size;
    body.innerHTML = said('Coral', 'My sign AI keeps writing trash. I typed “make a sign” and look at this. The after-surf rush is in ten minutes!')
      + aiBox(esc(OUT[n]), n === 4)
      + `<p class="rf-tt">Give the AI what it needs. Tap the pieces that help.</p><div class="rf-chips">${CHIPS.map(c => `<button type="button" class="rf-chip${got.has(c.k) ? ' on' : ''}" data-c="${c.k}">${esc(c.t)}</button>`).join('')}</div>`
      + (msg ? amari(msg) : amari('Every good piece tells the AI something new: who it’s for, what you want, the details, and the vibe.'))
      + (n === 4 ? `<button type="button" class="pd-btn rf-go">Hang the sign up 🎉</button>` : '');
    body.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const c = CHIPS.find(x => x.k === b.dataset.c); if (got.has(c.k)) return;
      if (!c.good) { sfx('wrong'); draw('“' + c.t + '” doesn’t tell the AI anything new. It already thinks it’s doing good!'); return; }
      got.add(c.k); sfx('right'); draw(got.size === 4 ? 'Look at that! Same AI, way better ask.' : ['Better!', 'Now it knows more.', 'Keep stacking.'][got.size - 1]);
    });
    const go = $('.rf-go', body); if (go) go.onclick = () => finish('coral', g, done, 'The rush is here and they LOVE the sign! You taught me something: the AI isn’t dumb, it just needs the whole picture.');
  };
  draw();
}

/* ---------- 2. Old Shellby: pick the better ask, three times. */
function shellby(done) {
  const { g, body } = sheet('shellby');
  const ROUNDS = [
    { a: 'Tell me about the ocean.', b: 'Which tide pools near the reef are safe for small turtles, and why?', good: 'b',
      ans: 'The north pools are calm and shallow, so they’re safest. Skip the east pools at high tide, the waves get strong.', bad: 'The ocean covers about 70 percent of Earth and has five major basins… (four more pages)' },
    { a: 'Explain in three short lines, for turtle kids age 6: why we wear shell-screen.', b: 'Shell-screen?', good: 'a',
      ans: 'The sun is strong, even under water. Shell-screen keeps your shell from burning. Put it on before you swim!', bad: 'Shell-screen could refer to many things. Can you tell me more?' },
    { a: 'Plan a birthday.', b: 'Plan a 1-hour birthday party for 8 turtle kids at the north pool: 3 games and a snack.', good: 'b',
      ans: '1. Shell race (15 min). 2. Bubble tag (15 min). 3. Treasure hunt for shiny pebbles (20 min). Snack: sea grape cupcakes. 10 minutes to sing!', bad: 'Here are 50 birthday ideas for all ages… (it never stops)' }
  ];
  let i = 0, score = 0;
  const draw = (fb) => {
    if (i >= ROUNDS.length) {
      body.innerHTML = said('Old Shellby', 'Heh! In my day we just shouted at the sea. My grandkids are going to love that party.') + amari('Notice the pattern? The good ask says who it’s for, what exactly you want, and how big the answer should be.') + `<button type="button" class="pd-btn rf-go">Help Shellby ✓</button>`;
      $('.rf-go', body).onclick = () => finish('shellby', g, done, 'Shellby says I’m the smartest alien he’s ever met. I’m telling everybody.');
      return;
    }
    const r = ROUNDS[i];
    body.innerHTML = said('Old Shellby', i === 0 ? 'I asked the AI about the ocean and it wrote me a whole book! I just want to keep my grandkids safe. Which of these should I ask?' : 'Okay, okay. What about this one?')
      + (fb || '')
      + `<p class="rf-tt">Which ask gets Shellby what he needs? (${i + 1} of 3)</p><div class="rf-ab"><button type="button" class="rf-chip" data-p="a">“${esc(r.a)}”</button><button type="button" class="rf-chip" data-p="b">“${esc(r.b)}”</button></div>`;
    body.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      const ok = b.dataset.p === r.good; sfx(ok ? 'right' : 'wrong'); if (ok) score++;
      const fb2 = aiBox(esc(ok ? r.ans : r.bad), ok) + amari(ok ? 'Yes! Specific ask, useful answer.' : 'See how vague that came out? The other one tells the AI exactly what Shellby needs.');
      i++; draw(fb2);
    });
  };
  draw();
}

/* ---------- 3. Pinch: the AI got his homework wrong. Add the lines that make it show its work and check itself. */
function pinch(done) {
  const { g, body } = sheet('pinch');
  const LINES = [
    { k: 'steps', t: 'Show your steps.', good: 1 },
    { k: 'check', t: 'Check your answer before you tell me.', good: 1 },
    { k: 'x1', t: 'Just give me the answer.', good: 0 },
    { k: 'x2', t: 'Be really confident.', good: 0 }
  ];
  const got = new Set();
  const draw = msg => {
    const n = got.size;
    const out = n === 0 ? '7 × 8 = 54' : n === 1 ? (got.has('steps') ? '7 × 8: 7 + 7 = 14, 14 + 14 = 28, 28 + 28 = 54… so 54.' : 'Checking… 7 × 8 = 54. Yes, 54.') : 'Steps: 7 × 8 is 7 × 4 doubled. 7 × 4 = 28. 28 × 2 = 56. Check: 56 ÷ 8 = 7 ✓. Answer: 56. (I said 54 before. That was wrong, sorry!)';
    body.innerHTML = said('Pinch', 'I’m selling 7 bags of shells, 8 in each. The AI said that’s 54 and I almost sold them all for 54! My grandma says AI can be wrong. How do I make it be careful?')
      + `<div class="rf-prompt"><small>Pinch’s ask</small><p>How many shells in 7 bags of 8? ${[...got].map(k => esc(LINES.find(x => x.k === k).t)).join(' ')}</p></div>`
      + aiBox(esc(out), n === 2)
      + `<p class="rf-tt">Add the lines that make the AI careful.</p><div class="rf-chips">${LINES.map(c => `<button type="button" class="rf-chip${got.has(c.k) ? ' on' : ''}" data-c="${c.k}">${esc(c.t)}</button>`).join('')}</div>`
      + amari(msg || 'AI sounds sure even when it’s wrong. Making it show steps and check itself catches a lot of mistakes.')
      + (n === 2 ? `<button type="button" class="pd-btn rf-go">Save Pinch’s sale ✓</button>` : '');
    body.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const c = LINES.find(x => x.k === b.dataset.c); if (got.has(c.k)) return;
      if (!c.good) { sfx('wrong'); draw('Nope! “' + c.t + '” makes mistakes MORE likely.'); return; }
      got.add(c.k); sfx('right'); draw(got.size === 2 ? 'It caught its own mistake! And still: always double-check the important stuff yourself.' : 'Good. Now it has to show its work. One more.');
    });
    const go = $('.rf-go', body); if (go) go.onclick = () => finish('pinch', g, done, 'Pinch got paid for all 56 shells! He says he’s making the AI show its work from now on.');
  };
  draw();
}

/* ---------- 4. Luma: the lighthouse. Build a full prompt, one slot at a time. */
function luma(done) {
  const s = PL().reef(); if (Object.keys(s.done).filter(k => k !== 'luma').length < 3 && !s.done.luma) {
    const { g, body } = sheet('luma');
    body.innerHTML = said('Luma', 'The lighthouse is dark and boats are coming tonight. I need somebody who really knows how to talk to AI… help the others first, then come back to me.') + amari('Let’s help Coral, Shellby and Pinch first. Then we’ll be ready.') + `<button type="button" class="pd-btn rf-ok">Got it</button>`;
    $('.rf-ok', body).onclick = () => g.remove(); return;
  }
  const { g, body } = sheet('luma');
  const SLOTS = [
    { k: 'role', t: 'Who should the AI be?', opts: [['You are a lighthouse helper.', 1], ['You are a pirate.', 0], ['(say nothing)', 0]] },
    { k: 'task', t: 'What’s the job?', opts: [['Do the lights.', 0], ['Make a beacon schedule for tonight.', 1], ['Be helpful.', 0]] },
    { k: 'details', t: 'What details does it need?', opts: [['Three boats arrive at 6, 7 and 9 pm. Flash twice for each.', 1], ['Some boats are coming.', 0], ['It’s dark.', 0]] },
    { k: 'format', t: 'How should the answer look?', opts: [['However you want.', 0], ['A short list with times.', 1], ['A long story.', 0]] }
  ];
  const pick = {};
  const draw = msg => {
    const all = SLOTS.every(x => pick[x.k] != null), good = SLOTS.every(x => pick[x.k] === 1);
    const prompt = SLOTS.map(x => pick[x.k + 't'] ? esc(pick[x.k + 't']) : '<em>…</em>').join(' ');
    body.innerHTML = said('Luma', 'The beacon runs on AI, but nobody ever told it what to do, so it just sits there. Boats come tonight. Build the ask with me, one piece at a time.')
      + `<div class="rf-prompt"><small>The beacon’s ask</small><p>${prompt}</p></div>`
      + SLOTS.map(x => `<p class="rf-tt">${x.t}</p><div class="rf-chips">${x.opts.map(([t, v]) => `<button type="button" class="rf-chip${pick[x.k + 't'] === t ? ' on' : ''}" data-s="${x.k}" data-v="${v}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`).join('')
      + (all ? aiBox(good ? '6:00 pm: flash flash (boat 1)<br>7:00 pm: flash flash (boat 2)<br>9:00 pm: flash flash (boat 3)<br>Between boats: slow glow.' : 'Arrr! Lights be lit whenever, matey. Maybe.', good) : '')
      + amari(msg || 'A full ask has four parts: who the AI should be, the job, the details, and what the answer should look like.')
      + (good ? `<button type="button" class="pd-btn rf-go">Light the beacon 🔆</button>` : '');
    body.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
      pick[b.dataset.s] = +b.dataset.v; pick[b.dataset.s + 't'] = b.dataset.t; sfx(+b.dataset.v ? 'right' : 'pop');
      const done4 = SLOTS.every(x => pick[x.k] != null), ok = SLOTS.every(x => pick[x.k] === 1);
      draw(done4 ? (ok ? 'That’s a perfect ask. Who, what, details, format. Light it up!' : 'Close! One of those pieces is off. Look at what the AI wrote.') : null);
    });
    const go = $('.rf-go', body); if (go) go.onclick = () => finish('luma', g, done, 'The beacon’s on! Every boat made it home. We did that with one good ask.');
  };
  draw();
}

function finish(k, g, done, line) {
  g.remove(); sfx('fanfare');
  const s = PL().reefDone(k);
  if (W.OTAI_SHIP && W.OTAI_SHIP.quip) W.OTAI_SHIP.quip(line);
  if (done) done();
  if (s.clearedNow) setTimeout(() => cleared(), 900);
}
function cleared() {
  const q = PL().pr(), st = PL().stage();
  let g = D.getElementById('reef-clear'); if (g) g.remove();
  g = D.createElement('div'); g.id = 'reef-clear'; g.className = 'otai-modal'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Prompt Reef restored');
  g.innerHTML = `<div class="gf-card ev-card"><div class="ev-burst"></div><div class="gf-ico">🪸</div><h3>Prompt Reef restored!</h3>
    <p>You helped all four locals. Amari learned <b>Prompt Power</b>: asking AI the right way. ${q.He} can use it on the next planet.</p>
    <div class="er-list"><div class="er-row rare"><i>🪸</i><span><b>Reef hoodie</b><small>only from Prompt Reef</small></span></div><div class="er-row rare"><i>⚡</i><span><b>Prompt Power</b><small>new ability</small></span></div><div class="er-row"><i>🌱</i><span><b>${st >= 3 ? 'Already all grown up' : 'Amari grows up a stage'}</b><small>from the journey</small></span></div></div>
    <button type="button" class="pd-btn">Let’s go!</button></div>`;
  D.body.appendChild(g); setTimeout(() => sfx('level'), 600);
  $('button', g).onclick = () => { sfx('pop'); g.remove(); PL().reefReward(); };
}

function talk(k, done) { sfx('pop'); ({ coral, shellby, pinch, luma })[k] ? ({ coral, shellby, pinch, luma })[k](done) : null; }
W.OTAI_REEF = { talk };
