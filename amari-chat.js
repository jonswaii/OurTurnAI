/* Our Turn AI: talk to Amari.
   The live brain runs in a Supabase edge function (amari) that calls Claude Haiku 5.5,
   with a daily free cap per visitor and a hard monthly spend limit.
   Works in the simple page and inside the 3D ship (ship.js moves this section into the ship).

   Lines Amari says out loud are Jon's recordings (voice/amari-<id>.mp3, see ship.js VOICE).
   Live answers are text, and Amari's mouth moves while they show. */

const API = 'https://kwtdqggywbiysgsfmgtj.supabase.co/functions/v1/amari';

const SAY = {
  'chat-hello': "Talk to me. Ask me anything about AI, or pick a lesson and we'll practice it together.",
  'chat-limit': "That's all my free answers for today. Come back tomorrow and we'll pick it right back up.",
  'chat-warming': "I'm still warming up my brain. Try me again a little later.",
  'chat-resting': "I've answered a lot this month, so I'm resting till next month. The lessons still work.",
  'lesson-1': "Lesson one: what AI actually is. It's not magic, and it's not a person. Tell me one thing you want to learn, and we'll build a plan together.",
  'lesson-2': "Lesson two: stop asking AI like Google. Give me a question you really need answered, and we'll make it strong together.",
  'lesson-3': "Lesson three: AI for school and work. Tell me one job or class you've done, and we'll turn it into something that shows what you can do.",
  'lesson-4': "Lesson four: AI for money and business. What's one skill you already have? We'll turn it into a real offer. No get-rich stuff.",
  'lesson-5': "Lesson five: protect yourself. I'm gonna show you the sixty-second check, so nobody plays you with fake stuff.",
  'lesson-6': "Lesson six: build your first agent. Think of one job you wish a helper could handle for you. Tell me what it is."
};
const LESSON_NAMES = ['What AI Actually Is', 'Stop Asking AI Like Google', 'AI for School and Work', 'AI for Money and Business', 'Protect Yourself', 'Build Your First Agent'];
const STARTERS = ['What even is AI?', 'How do I ask AI better questions?', 'How do I spot a fake video?', 'Can AI help me with a resume?'];

const D = document, W = window;
const $ = s => D.querySelector(s);
const el = {
  sec: $('#amari-talk'), log: $('#at-log'), form: $('#at-form'), input: $('#at-input'), send: $('#at-send'),
  mic: $('#at-mic'), chips: $('#at-chips'), lesson: $('#at-lesson'), lessonName: $('#at-lesson-name'), lessonExit: $('#at-lesson-exit'), left: $('#at-left')
};

let visitor = '';
try { visitor = localStorage.getItem('otai-visitor') || ''; if (!visitor) { visitor = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); localStorage.setItem('otai-visitor', visitor); } } catch (e) { visitor = 'anon' + Math.random(); }

const state = { lesson: -1, history: [], busy: false, listeners: [] };
try { const s = JSON.parse(sessionStorage.getItem('otai-chat') || 'null'); if (s && Array.isArray(s.history)) { state.history = s.history.slice(-30); state.lesson = Number.isInteger(s.lesson) ? s.lesson : -1; } } catch (e) { }
function save() { try { sessionStorage.setItem('otai-chat', JSON.stringify({ history: state.history.slice(-30), lesson: state.lesson })); } catch (e) { } }

function bubble(role, text, cls) {
  const b = D.createElement('div'); b.className = 'at-msg ' + (role === 'user' ? 'me' : 'amari') + (cls ? ' ' + cls : '');
  if (role !== 'user') { const n = D.createElement('span'); n.className = 'at-who'; n.textContent = 'Amari'; b.appendChild(n); }
  const p = D.createElement('p'); p.textContent = text; b.appendChild(p);
  el.log.appendChild(b); el.log.scrollTop = el.log.scrollHeight; return b;
}
function render() {
  el.log.innerHTML = '';
  if (!state.history.length && state.lesson < 0) bubble('assistant', SAY['chat-hello']);
  state.history.forEach(m => bubble(m.role, m.content));
  el.chips.hidden = state.history.length > 0 || state.lesson >= 0;
  el.lesson.hidden = state.lesson < 0;
  if (state.lesson >= 0) el.lessonName.textContent = 'Lesson ' + (state.lesson + 1) + ': ' + LESSON_NAMES[state.lesson];
}
// Amari speaks: tell whoever is listening (the 3D ship moves his mouth, plays Jon's recording if there is one)
function speak(text, id) { state.listeners.forEach(f => { try { f(text, id); } catch (e) { } }); }

function amariSays(id, keep) {
  const text = SAY[id]; if (!text) return;
  if (keep) { state.history.push({ role: 'assistant', content: text }); save(); bubble('assistant', text); }
  else bubble('assistant', text, 'note');
  speak(text, id);
}

async function ask(text) {
  text = (text || '').trim(); if (!text || state.busy) return;
  state.busy = true; el.send.disabled = true; el.chips.hidden = true;
  state.history.push({ role: 'user', content: text.slice(0, 600) }); save(); bubble('user', text);
  const wait = bubble('assistant', '…', 'typing');
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ visitor, lesson: state.lesson >= 0 ? state.lesson : null, messages: state.history.slice(-12) }) });
    const j = await r.json().catch(() => ({}));
    wait.remove();
    if (j.reply) {
      state.history.push({ role: 'assistant', content: j.reply }); save(); bubble('assistant', j.reply); speak(j.reply, null);
      if (typeof j.left === 'number') showLeft(j.left);
    } else {
      state.history.pop(); save(); // nothing was answered, let them send it again later
      if (j.limit) { showLeft(0); amariSays('chat-limit'); }
      else if (j.resting) amariSays('chat-resting');
      else if (j.warming) amariSays('chat-warming');
      else { bubble('assistant', 'My signal dropped for a sec. Send that again?', 'note'); speak('My signal dropped for a sec. Send that again?', null); }
    }
  } catch (e) {
    wait.remove(); state.history.pop(); save();
    bubble('assistant', 'My signal dropped for a sec. Send that again?', 'note');
  }
  state.busy = false; el.send.disabled = false;
}
function showLeft(n) { el.left.hidden = false; el.left.textContent = n > 0 ? n + ' free answer' + (n === 1 ? '' : 's') + ' left today' : 'Free answers are done for today'; }

function setLesson(i, quiet) {
  const n = Number.isInteger(i) && i >= 0 && i < LESSON_NAMES.length ? i : -1;
  if (n !== state.lesson) { state.lesson = n; state.history = []; save(); }
  render();
  if (n >= 0 && !quiet && !state.history.length) amariSays('lesson-' + (n + 1), true);
}

/* talk instead of type, where the browser can turn speech into text */
const SR = W.SpeechRecognition || W.webkitSpeechRecognition;
let rec = null, listening = false;
if (!SR) el.mic.hidden = true;
el.mic.addEventListener('click', () => {
  if (!SR) return;
  if (listening) { rec && rec.stop(); return; }
  rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1;
  let finalText = '';
  rec.onresult = e => { let t = ''; for (let k = 0; k < e.results.length; k++) { t += e.results[k][0].transcript; if (e.results[k].isFinal) finalText = t; } el.input.value = t; };
  rec.onend = () => { listening = false; el.mic.classList.remove('on'); el.mic.setAttribute('aria-pressed', 'false'); const t = (finalText || el.input.value).trim(); if (t) { el.input.value = ''; ask(t); } };
  rec.onerror = () => { listening = false; el.mic.classList.remove('on'); };
  try { rec.start(); listening = true; el.mic.classList.add('on'); el.mic.setAttribute('aria-pressed', 'true'); } catch (e) { listening = false; }
});

el.form.addEventListener('submit', e => { e.preventDefault(); const t = el.input.value; el.input.value = ''; ask(t); });
el.input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el.form.requestSubmit ? el.form.requestSubmit() : el.form.dispatchEvent(new Event('submit')); } });
STARTERS.forEach(s => { const b = D.createElement('button'); b.type = 'button'; b.textContent = s; b.onclick = () => ask(s); el.chips.appendChild(b); });
el.lessonExit.addEventListener('click', () => setLesson(-1));

// "Practice with Amari" on every lesson
function addPracticeButtons() {
  D.querySelectorAll('#lesson-list article').forEach((a, i) => {
    if (a.querySelector('.practice-btn')) return;
    const row = a.querySelector('.done-btn') ? a.querySelector('.done-btn').parentNode : a;
    const b = D.createElement('button'); b.type = 'button'; b.className = 'practice-btn'; b.textContent = 'Practice with Amari ›'; b.dataset.lesson = i;
    row.insertBefore(b, row.firstChild);
  });
}
addPracticeButtons();
const ll = $('#lesson-list'); if (ll && W.MutationObserver) new MutationObserver(addPracticeButtons).observe(ll, { childList: true, subtree: true });
D.addEventListener('click', e => {
  const b = e.target.closest('.practice-btn'); if (!b) return;
  const i = +b.dataset.lesson;
  if (W.OTAI_SHIP && W.OTAI_SHIP.isOn && W.OTAI_SHIP.isOn()) W.OTAI_SHIP.chat(i);
  else { setLesson(i); el.sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => el.input.focus({ preventScroll: true }), 500); }
});

render();
W.AMARI_CHAT = { setLesson, ask, onSpeak: f => state.listeners.push(f), focus: () => el.input.focus({ preventScroll: true }), lines: SAY, lesson: () => state.lesson };
