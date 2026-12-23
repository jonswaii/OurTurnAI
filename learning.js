/* Learning-first entry. Keeps six original lessons and guided exercises, without loading the game modules. */
var LESSONS = [
  {
    title: "What AI Actually Is",
    hook: "AI is not magic and it is not a person.",
    points: [
      ["It predicts patterns", "AI studies enormous amounts of text and images, then predicts what most likely comes next. That is the whole trick — pattern prediction, at machine speed."],
      ["Confidence is not correctness", "AI sounds sure of itself even when it is wrong. A smooth answer is not a true answer. Tone proves nothing."],
      ["Trust, then verify", "Use AI to get started fast, then check anything that matters against a real source before you act on it."]
    ],
    mission: "Ask AI to explain one thing you want to learn, with a 7-day, 20-minutes-a-day plan. Screenshot the plan. That is your first ship."
  },
  {
    title: "Stop Asking AI Like Google",
    hook: "A weak question gets a weak answer. A strong prompt gets real work done.",
    points: [
      ["Weak vs. strong prompts", "\u201CWrite a resume\u201D is weak. \u201CWrite three resume bullets for a warehouse worker with five years of forklift experience, in plain language\u201D is strong."],
      ["Role + goal + format", "Tell AI who to be, what you need, and what shape the answer should take: a list, a table, a script, a step-by-step plan."],
      ["Context and constraints", "Give it your situation, your limits, and your deadline. The more real context you give, the less generic the answer."]
    ],
    mission: "Take one question you actually need answered. Rewrite it three ways — weak, better, strong — and keep the best answer."
  },
  {
    title: "AI for School and Work",
    hook: "Study help, resumes, emails, and practice interviews — without cheating yourself.",
    points: [
      ["Study help", "Ask AI to quiz you, explain a hard idea three different ways, or turn your notes into flashcards. Learning faster is not cheating."],
      ["Resumes and emails", "Turn your real experience into clear, strong words. Draft the email, then read it out loud and make it sound like you."],
      ["Practice interviews", "Have AI play the interviewer and ask hard questions, so the real room feels like the second time, not the first."]
    ],
    mission: "Turn your experience into three strong resume bullets. Then rewrite them in your own words, and make every word true."
  },
  {
    title: "AI for Money and Business",
    hook: "Ideas, plans, content, and your first offer. No income promises — real work only.",
    points: [
      ["Ideas and plans", "Use AI to brainstorm offers from skills you already have, then pressure-test the plan: who pays, why, and what could go wrong."],
      ["Content that sounds like you", "Draft posts, flyers, and scripts faster — then edit until it sounds like a person, because your people can tell."],
      ["Your first offer", "One skill, one clear offer, one price you can defend, one real person to show it to. Small and real beats big and imaginary."]
    ],
    mission: "Draft one offer for one skill you already have. Show it to one real person today and write down exactly what they say."
  },
  {
    title: "Protect Yourself",
    hook: "Scams, deepfakes, and privacy. The machine is being used on us — learn to see it coming.",
    points: [
      ["Scams and deepfakes", "AI can copy a voice, fake a face, and write a perfect lie. Urgency plus secrecy plus a payment request means stop and check."],
      ["What never to type", "Never type passwords, bank details, your full address, or your child's school into any AI tool. Not once, not ever."],
      ["The 60-second check", "Before you believe or share anything: find the source, check the date, and confirm it with a second source. Sixty seconds saves real money."]
    ],
    mission: "Learn the 60-second check — source, date, second source — and teach it to one person today. Teaching it is how it sticks."
  },
  {
    title: "Build Your First Agent",
    hook: "One helper, for one real job, that works while you handle your life.",
    points: [
      ["One helper, one job", "Do not build a robot butler. Build one helper for one real job: answering common questions, drafting posts, tracking leads."],
      ["Role, rules, checklist", "Give your agent a clear role, firm rules it may never break, and a checklist it follows every single time."],
      ["A human approves", "You approve anything sent, spent, or promised. The agent drafts and prepares. The human decides. Always."]
    ],
    mission: "Design one agent on paper for your life or your business: its job, its rules, and its checklist. Paper first. Build second."
  }
];


var list=document.getElementById('lesson-list');
var KEY='otai-learning-progress-v1';
function readJSON(key,fallback){try{var raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw);}catch(e){return fallback;}}
function normalizeProgress(input,awarded){
  var p=input && typeof input==='object'?input:{};
  var complete=LESSONS.map(function(_,i){return Array.isArray(p.complete)&&p.complete[i]===true;});
  var seen=LESSONS.map(function(_,i){return Array.isArray(p.legacySeen)&&p.legacySeen[i]===true;});
  LESSONS.forEach(function(_,i){if(awarded&&awarded['m'+i]&&!seen[i]){complete[i]=true;seen[i]=true;}});
  return {complete:complete,legacySeen:seen};
}
var legacy=readJSON('otai-progress',{})||{};
var progress=normalizeProgress(readJSON(KEY,null),legacy.awarded||{});
var done=progress.complete;
function saveProgress(){
  try{localStorage.setItem(KEY,JSON.stringify(progress));return true;}catch(e){document.getElementById('storage-note').textContent='Progress could not be saved on this browser. It lasts only in this visit.';return false;}
}
function setComplete(i,value){
  if(!Number.isInteger(i)||i<0||i>=LESSONS.length)return;
  done[i]=value===true;
  var article=list.children[i];
  if(article){
    article.classList.toggle('done',done[i]);
    var b=article.querySelector('.done-btn');
    b.setAttribute('aria-pressed',String(done[i]));
    b.textContent=done[i]?'Completed ✓ (undo)':'Mark lesson complete';
    article.querySelector('.lesson-sys').textContent=done[i]?'Completed':'Not completed';
  }
  saveProgress();updateShipBar();
}
function make(tag,cls,text){var el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
LESSONS.forEach(function(lesson,i){
  var article=make('article','lesson'+(done[i]?' done':''));article.id='lesson-'+(i+1);
  var head=make('button','lesson-head');head.type='button';head.setAttribute('aria-expanded','false');head.setAttribute('aria-controls','lesson-body-'+i);
  var n=make('span','lesson-num',String(i+1).padStart(2,'0'));head.appendChild(n);
  var info=make('span','lesson-info');info.appendChild(make('span','lesson-sys',done[i]?'Completed':'Not completed'));info.appendChild(make('span','lesson-title',lesson.title));info.appendChild(make('span','lesson-hook',lesson.hook));head.appendChild(info);var chevron=make('span','chev','+');chevron.setAttribute('aria-hidden','true');head.appendChild(chevron);article.appendChild(head);
  var body=make('div','lesson-body');body.id='lesson-body-'+i;var points=make('ul','points');
  lesson.points.forEach(function(p){var li=make('li');li.appendChild(make('b','',p[0]));li.appendChild(make('span','',p[1]));points.appendChild(li);});body.appendChild(points);
  var ex=make('div','exercise');ex.appendChild(make('p','eyebrow','Put it into practice'));ex.appendChild(make('p','',lesson.mission));
  var actions=make('div','mission-actions');var complete=make('button','btn btn-primary btn-small done-btn',done[i]?'Completed ✓ (undo)':'Mark lesson complete');complete.type='button';complete.setAttribute('aria-pressed',String(done[i]));complete.setAttribute('aria-label',done[i]?'Undo completion of '+lesson.title:'Mark '+lesson.title+' complete');complete.addEventListener('click',function(){setComplete(i,!done[i]);complete.setAttribute('aria-label',done[i]?'Undo completion of '+lesson.title:'Mark '+lesson.title+' complete');showToast(done[i]?'Lesson complete. Your progress has been updated.':'Lesson marked incomplete.');});
  var copy=make('button','btn btn-secondary btn-small copy-btn','Copy exercise');copy.type='button';copy.addEventListener('click',function(){copyText('Our Turn AI — Lesson '+(i+1)+': '+lesson.title+'\nExercise: '+lesson.mission,'Exercise copied.');});
  actions.appendChild(complete);actions.appendChild(copy);ex.appendChild(actions);body.appendChild(ex);article.appendChild(body);
  head.addEventListener('click',function(){var open=article.classList.toggle('open');head.setAttribute('aria-expanded',String(open));chevron.textContent=open?'−':'+';});list.appendChild(article);
});
window.OTAI_LESSON={done:function(i){setComplete(i,true);}};
function updateShipBar(){
  var count=done.filter(Boolean).length;
  document.getElementById('ship-count').textContent=count;
  document.getElementById('ship-meter').style.width=(count/LESSONS.length*100)+'%';
  document.getElementById('progress-meter').setAttribute('aria-valuenow',String(count));
  var next=done.findIndex(function(v){return !v;});
  document.getElementById('ship-message').textContent=next<0?'All six lessons complete. Revisit anything or build a project.':count===0?'Start with the basics. No prior experience needed.':'Next up: '+LESSONS[next].title+'.';
  var resume=document.getElementById('resume-lesson');resume.textContent=next<0?'Review the lessons':count===0?'Start lesson 1':'Continue lesson '+(next+1);resume.dataset.lesson=String(next<0?0:next);
  document.querySelectorAll('[data-progress-lesson]').forEach(function(el){var i=+el.dataset.progressLesson;el.classList.toggle('complete',done[i]);el.textContent=(done[i]?'✓ ':'')+(i+1)+'. '+LESSONS[i].title;});
  list.querySelectorAll('.done-btn').forEach(function(el,i){el.setAttribute('aria-label',done[i]?'Undo completion of '+LESSONS[i].title:'Mark '+LESSONS[i].title+' complete');});
}
document.getElementById('resume-lesson').addEventListener('click',function(){openLesson(+this.dataset.lesson);});
document.querySelectorAll('[data-progress-lesson]').forEach(function(el){el.addEventListener('click',function(){openLesson(+el.dataset.progressLesson);});});
function openLesson(i){var a=list.children[i];if(!a)return;if(!a.classList.contains('open'))a.querySelector('.lesson-head').click();a.scrollIntoView({behavior:'smooth',block:'start'});a.querySelector('.lesson-head').focus({preventScroll:true});}
saveProgress();updateShipBar();
/* ---------- guided teacher (free, in-page; answers live only in this visit) ---------- */
var T_GOALS = {
  school: { label:"School", sub:"Understand it, study smarter, pass the class", lesson:2, next:1,
    why:"school is where AI either helps you learn or helps you cheat yourself. We use it to understand, never to fake it.",
    prompt:"Act like a patient tutor. I am studying [subject]. Explain [the topic] in plain language, give me one example from real life, then quiz me with three questions, one at a time. Do not do my homework for me. Help me understand it well enough to explain it back.",
    mission:"Make five flashcards from what you just learned, then explain the topic out loud in your own words, like you are teaching a cousin.",
    safety:"If you cannot explain it without the AI open, you do not know it yet. That is the test." },
  work: { label:"Work and getting hired", sub:"Resumes, emails, interviews, a better job", lesson:2, next:1,
    why:"your experience is real. AI just helps you say it in words a hiring manager cannot ignore.",
    prompt:"Help me write three strong resume bullets. My job: [job title]. Years of experience: [number]. What I actually did: [your real tasks]. Use plain, strong language. Every word must be true. Do not invent anything I did not tell you.",
    mission:"Turn your experience into three strong resume bullets. Read them out loud. Make every word true, and make it sound like you.",
    safety:"Never let AI invent experience for you. A lie on paper becomes a problem in the room." },
  money: { label:"Money and business", sub:"An idea, an offer, content, your first customer", lesson:3, next:4,
    why:"you already have skills people pay for. We turn one skill into one clear offer you can show a real person today.",
    prompt:"Help me build one clear offer. My skill: [your skill]. Who it helps: [the kind of person]. Ask me questions first, then draft the offer: what they get, what it costs, and why it is worth it. Also tell me what could go wrong. No income promises, no hype.",
    mission:"Draft one offer for one skill you already have. Show it to one real person today and write down exactly what they say.",
    safety:"Anybody promising guaranteed money from AI is selling you something. Real work, real people, real feedback." },
  protect: { label:"Protect myself and my family", sub:"Scams, deepfakes, privacy, what not to share", lesson:4, next:0,
    why:"the machine is already being used on us — fake voices, fake faces, perfect lies. You learn to see it coming before it costs you.",
    prompt:"Teach me how to spot an AI scam. Show me a made-up example of a scam message, then walk me through the warning signs one by one. End with a simple check I can teach my family. Do not ask me for any personal information.",
    mission:"Learn the 60-second check — source, date, second source — and teach it to one person today. Teaching it is how it sticks.",
    safety:"Urgency plus secrecy plus a payment request means stop. Call the person back on a number you already trust." },
  art: { label:"Art and content", sub:"Posts, scripts, ideas — in your own voice", lesson:1, next:3,
    why:"AI can draft fast, but your voice is the whole point. We use the machine for speed and keep the soul yours.",
    prompt:"Help me plan one piece of content. My idea: [your idea]. My voice is [three words that sound like you]. Give me three opening hooks and a short outline. Keep it plain and real. I will write the final words myself.",
    mission:"Draft one post or script from your idea, rewrite it until it sounds like you, then share it with one real person or post it.",
    safety:"Your people can tell when it does not sound like you. Draft with the machine. Decide like a human." },
  understand: { label:"Just understand this thing", sub:"Starting at zero, and that is fine here", lesson:0, next:1,
    why:"nobody handed you the manual, so we start at the beginning — what this machine actually is, in plain words.",
    prompt:"Explain what AI actually is, in plain language, like we are sitting at a kitchen table. No jargon. Then give me a simple 7-day plan to learn it, a little each day, using only my phone.",
    mission:"Screenshot your 7-day plan, then do day one today. That is your first ship. Twenty minutes is enough.",
    safety:"AI sounds confident even when it is wrong. A smooth answer is not a true answer. Trust, then verify." }
};
var T_TIMES = {
  "10": { label:"10 minutes", sub:"Small and true beats big and never", scale:"Ten-minute version: do the smallest true version. One prompt, one small output. Done beats perfect." },
  "20": { label:"20 minutes", sub:"Enough to learn it and ship it", scale:"Twenty minutes is the sweet spot: learn the idea, run the prompt, ship the mission." },
  "60": { label:"A full hour", sub:"Go deeper and get feedback", scale:"Full-hour version: do the mission, get feedback from one real person, then improve it once before you call it done." }
};
var T_LEVELS = {
  never: { label:"Never used it", sub:"Starting at zero. No shame here", note:"We start plain. Every hard word gets explained. Starting at zero is the normal place to start." },
  tried: { label:"Tried it a little", sub:"Played with it, want real skills now", note:"You have touched the machine. Now we make it do real work for your actual life." },
  regular: { label:"I use it already", sub:"Make me sharper and safer", note:"You already use it, so we raise the standard: stronger prompts, verify everything, ship real work." }
};
var teacher = { name:"", goal:null, time:null, level:null, phase:"intro", walk:0 };
var tStage = document.getElementById('teacher-stage');

function tEsc(text){
  return String(text).replace(/[&<>"']/g, function(c){
    return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
  });
}
function tName(){ return teacher.name ? tEsc(teacher.name) : "friend"; }
function tGoal(){ return T_GOALS[teacher.goal]; }
function tLesson(){ return LESSONS[tGoal().lesson]; }
function tDots(doneCount){
  var out = '<div class="t-dots" aria-hidden="true">';
  for (var i = 0; i < 3; i++) out += '<i class="' + (i < doneCount ? 'on' : '') + '"></i>';
  return out + '</div>';
}
function tOpts(field, data, two){
  return '<div class="t-opts' + (two ? ' two' : '') + '">' + Object.keys(data).map(function(key){
    return '<button type="button" class="t-opt" data-field="' + field + '" data-value="' + key + '">' +
      '<b>' + data[key].label + '</b><span>' + data[key].sub + '</span></button>';
  }).join('') + '</div>';
}
function tPlanText(){
  var g = tGoal(), lesson = tLesson();
  return "Our Turn AI — my session" +
    (teacher.name ? "\nName: " + teacher.name : "") +
    "\nGoal: " + g.label +
    "\nTime today: " + T_TIMES[teacher.time].label +
    "\nStarting point: " + T_LEVELS[teacher.level].label +
    "\nToday: Lesson " + (g.lesson + 1) + " — " + lesson.title +
    "\nNext: Lesson " + (g.next + 1) + " — " + LESSONS[g.next].title +
    "\n\nMy prompt — fill in the brackets:\n" + g.prompt +
    "\n\nPractice today: " + g.mission +
    "\n" + T_TIMES[teacher.time].scale +
    "\n\nStay safe: " + g.safety +
    "\nNever type passwords, bank details, your full address, or your child's school into any AI tool." +
    "\nBring somebody with you.";
}

function renderTeacher(focus){
  var html = "";
  if (teacher.phase === "intro") {
    html =
      '<p class="t-say">I\'m Amari. We learn out loud here.</p>' +
      '<h3 class="t-q" tabindex="-1">I will teach you one real thing today.</h3>' +
      '<p class="t-help">Three questions, then we build your practice plan around your life. Learn one idea, run one strong prompt, and create one useful thing. No shame, no jargon, no talking down — ever.</p>' +
      '<div class="t-name"><label for="t-name-input">Your first name <span class="hint">(optional — so I can talk to you like a person)</span></label>' +
      '<input type="text" id="t-name-input" autocomplete="given-name" placeholder="Your first name" value="' + tEsc(teacher.name) + '"></div>' +
      '<div class="t-actions"><button type="button" class="btn btn-dark" data-action="start">Start my session</button></div>';
  } else if (teacher.phase === "goal") {
    html = '<p class="t-progress">Question 1 of 3</p>' + tDots(0) +
      '<h3 class="t-q" tabindex="-1">What do you want AI to help you do, ' + tName() + '?</h3>' +
      '<p class="t-help">Pick the one that matters most right now. You can come back for the rest.</p>' +
      tOpts("goal", T_GOALS, true) +
      '<div class="t-actions"><button type="button" class="t-back" data-action="back-intro">← back</button></div>';
  } else if (teacher.phase === "time") {
    html = '<p class="t-progress">Question 2 of 3</p>' + tDots(1) +
      '<h3 class="t-q" tabindex="-1">How much time you got today?</h3>' +
      '<p class="t-help">Be honest. The session sizes itself to your real day, not a perfect one.</p>' +
      tOpts("time", T_TIMES, false) +
      '<div class="t-actions"><button type="button" class="t-back" data-action="back-goal">← back</button></div>';
  } else if (teacher.phase === "level") {
    html = '<p class="t-progress">Question 3 of 3</p>' + tDots(2) +
      '<h3 class="t-q" tabindex="-1">Where are you starting from?</h3>' +
      '<p class="t-help">No wrong answer. This just sets how plain I talk and how hard I push.</p>' +
      tOpts("level", T_LEVELS, false) +
      '<div class="t-actions"><button type="button" class="t-back" data-action="back-time">← back</button></div>';
  } else if (teacher.phase === "plan") {
    var g = tGoal(), lesson = tLesson();
    html = '<p class="t-say">Alright, ' + tName() + '. Here is your move.</p>' +
      '<h3 class="t-q" tabindex="-1">Lesson ' + (g.lesson + 1) + ': ' + lesson.title + '</h3>' +
      '<div class="t-plan">' +
        '<div><small>Your goal</small><b>' + g.label + '</b></div>' +
        '<div><small>Your time today</small><b>' + T_TIMES[teacher.time].label + '</b></div>' +
        '<div><small>Then next</small><b>Lesson ' + (g.next + 1) + ': ' + LESSONS[g.next].title + '</b></div>' +
      '</div>' +
      '<p class="t-why">Why this one: <b>' + g.why + '</b></p>' +
      '<p class="t-note">' + T_LEVELS[teacher.level].note + ' ' + T_TIMES[teacher.time].scale + '</p>' +
      '<div class="t-actions">' +
        '<button type="button" class="btn btn-dark" data-action="walk">Walk me through it</button>' +
        '<button type="button" class="btn btn-outline-dark" data-action="open-lesson">Open the full lesson</button>' +
        '<button type="button" class="btn btn-outline-dark" data-action="copy-plan">Copy my plan</button><button type="button" class="btn btn-outline-dark" data-action="download-plan">Download my plan</button>' +
        '<button type="button" class="t-back" data-action="restart">change my answers</button>' +
      '</div>';
  } else if (teacher.phase === "walk") {
    html = renderWalk();
  } else if (teacher.phase === "done") {
    var g2 = tGoal();
    html = '<p class="t-say">That is real progress, ' + tName() + '.</p>' +
      '<h3 class="t-q" tabindex="-1">You learned it. You put it to work.</h3>' +
      '<p class="t-help">Today you worked on <b>' + g2.label.toLowerCase() + '</b> through Lesson ' + (g2.lesson + 1) + ': ' + tLesson().title + '. Next time, Lesson ' + (g2.next + 1) + ': ' + LESSONS[g2.next].title + ' is waiting for you.</p>' +
      '<p class="t-bring">bring somebody with you.</p>' +
      '<div class="t-actions">' +
        '<button type="button" class="btn btn-dark" data-action="open-next">Open my next mission</button>' +
        '<button type="button" class="btn btn-outline-dark" data-action="copy-plan">Copy my plan</button><button type="button" class="btn btn-outline-dark" data-action="download-plan">Download my plan</button>' +
        '<button type="button" class="t-back" data-action="restart">start a new session</button>' +
      '</div>';
  }
  tStage.innerHTML = html;
  if (focus) {
    var head = tStage.querySelector('.t-q');
    if (head) head.focus({ preventScroll: true });
  }
}

function renderWalk(){
  var g = tGoal(), lesson = tLesson();
  var steps = ["Learn it", "Try it", "Ship it", "Check it"];
  var head = '<p class="t-progress">Step ' + (teacher.walk + 1) + ' of 4 — ' + steps[teacher.walk] +
    ' · Lesson ' + (g.lesson + 1) + ': ' + lesson.title + '</p>';
  var nav = '<div class="t-actions">' +
    (teacher.walk > 0 ? '<button type="button" class="t-back" data-action="walk-back">← back</button>' : '<button type="button" class="t-back" data-action="back-plan">← my plan</button>') +
    (teacher.walk < 3
      ? '<button type="button" class="btn btn-dark" data-action="walk-next">' + ["I got it — let me try", "I ran it — what do I build?", "I did it. Check me"][teacher.walk] + '</button>'
      : '<button type="button" class="btn btn-dark" data-action="finish">Finish my session</button>') +
    '</div>';

  if (teacher.walk === 0) {
    var points = lesson.points.map(function(p){
      return '<li><b>' + p[0] + '</b><span>' + p[1] + '</span></li>';
    }).join('');
    return head +
      '<p class="t-say">' + lesson.hook + '</p>' +
      '<h3 class="t-q" tabindex="-1">First, the idea. Plain and simple.</h3>' +
      '<ul class="t-points">' + points + '</ul>' +
      '<p class="t-note">' + T_LEVELS[teacher.level].note + '</p>' + nav;
  }
  if (teacher.walk === 1) {
    return head +
      '<h3 class="t-q" tabindex="-1">Now make the machine work.</h3>' +
      '<p class="t-help">Copy this prompt, fill in the brackets with your real life, and paste it into any free AI chat you already use. A strong prompt gets real work done.</p>' +
      '<div class="t-prompt"><small>Your prompt — built for ' + g.label.toLowerCase() + '</small><p>' + tEsc(g.prompt) + '</p></div>' +
      '<p class="t-note"><b>Before you paste:</b> never type passwords, bank details, your full address, or your child\u2019s school into any AI tool. Not once, not ever.</p>' +
      '<div class="t-actions"><button type="button" class="btn btn-outline-dark" data-action="copy-prompt">Copy my prompt</button></div>' + nav;
  }
  if (teacher.walk === 2) {
    var shipped = done[g.lesson];
    return head +
      '<h3 class="t-q" tabindex="-1">Watching is not learning. Practice is.</h3>' +
      '<div class="t-mission"><small>your mission:</small><p>' + g.mission + '</p></div>' +
      '<p class="t-note">' + T_TIMES[teacher.time].scale + '</p>' +
      '<div class="t-actions"><button type="button" class="btn btn-outline-dark" data-action="mark-shipped" aria-pressed="' + shipped + '">' +
        (shipped ? '✓ Lesson complete' : 'Mark lesson complete') + '</button>' +
        '<button type="button" class="btn btn-outline-dark" data-action="copy-mission">Copy mission</button></div>' + nav;
  }
  return head +
    '<h3 class="t-q" tabindex="-1">Last step. Protect yourself.</h3>' +
    '<ul class="t-check">' +
      '<li><span><b>Find the source.</b> Where did this answer come from? If there is no source, treat it as a draft, not a fact.</span></li>' +
      '<li><span><b>Check the date.</b> Old information in a confident voice is still old information.</span></li>' +
      '<li><span><b>Get a second source</b> before you act on anything that touches your money, your health, or your family.</span></li>' +
      '<li><span><b>Make it yours.</b> ' + g.safety + '</span></li>' +
    '</ul>' +
    '<p class="t-bring">then teach one person what you just did.</p>' + nav;
}

function tOpenLesson(index){
  var article = list.children[index];
  if (!article) return;
  if (!article.classList.contains('open')) article.querySelector('.lesson-head').click();
  article.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

tStage.addEventListener('click', function(e){
  var opt = e.target.closest('.t-opt');
  if (opt) {
    var field = opt.getAttribute('data-field');
    teacher[field] = opt.getAttribute('data-value');
    teacher.phase = field === 'goal' ? 'time' : field === 'time' ? 'level' : 'plan';
    renderTeacher(true);
    return;
  }
  var btn = e.target.closest('[data-action]');
  if (!btn) return;
  var action = btn.getAttribute('data-action');
  if (action === 'start') {
    var input = document.getElementById('t-name-input');
    teacher.name = input ? input.value.trim().slice(0, 30) : '';
    teacher.phase = 'goal'; renderTeacher(true);
  }
  else if (action === 'back-intro') { teacher.phase = 'intro'; renderTeacher(true); }
  else if (action === 'back-goal') { teacher.phase = 'goal'; renderTeacher(true); }
  else if (action === 'back-time') { teacher.phase = 'time'; renderTeacher(true); }
  else if (action === 'back-plan') { teacher.phase = 'plan'; renderTeacher(true); }
  else if (action === 'restart') {
    teacher.goal = null; teacher.time = null; teacher.level = null; teacher.walk = 0;
    teacher.phase = 'intro'; renderTeacher(true);
  }
  else if (action === 'walk') { teacher.walk = 0; teacher.phase = 'walk'; renderTeacher(true); }
  else if (action === 'walk-next') { teacher.walk = Math.min(3, teacher.walk + 1); renderTeacher(true); }
  else if (action === 'walk-back') { teacher.walk = Math.max(0, teacher.walk - 1); renderTeacher(true); }
  else if (action === 'finish') { teacher.phase = 'done'; renderTeacher(true); showToast('Lesson done. Bring somebody with you.'); }
  else if (action === 'open-lesson') { tOpenLesson(tGoal().lesson); }
  else if (action === 'open-next') { tOpenLesson(tGoal().next); }
  else if (action === 'copy-plan') { copyText(tPlanText(), 'Your plan is copied. Go ship it.'); }
  else if (action === 'download-plan') {
    var blob = new Blob([tPlanText()], { type: 'text/plain' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'our-turn-ai-my-plan.txt';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    showToast('Plan downloaded. That is yours to keep.');
  }
  else if (action === 'copy-prompt') { copyText(tGoal().prompt, 'Prompt copied. Fill in the brackets and paste it.'); }
  else if (action === 'copy-mission') { copyText('Our Turn AI — your mission: ' + tGoal().mission + '\nBring somebody with you.', 'Lesson copied. Go ship it.'); }
  else if (action === 'mark-shipped') {
    var i = tGoal().lesson;
    if (!done[i]) {
      setComplete(i, true);
      showToast('Lesson complete. Keep practicing.');
    }
    renderTeacher(false);
  }
});
renderTeacher(false);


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

var builderKey='otai-learning-builder-v1';
var storedBuilder=readJSON(builderKey,null), builderState=storedBuilder&&typeof storedBuilder==='object'?storedBuilder:{};
if(!storedBuilder&&legacy.build){BUILDS.forEach(function(_,i){var old=legacy.build['b'+i];if(old&&Array.isArray(old.s))builderState['b'+i]=old.s.map(Boolean);});}
function storeBuilder(){try{localStorage.setItem(builderKey,JSON.stringify(builderState));}catch(e){document.getElementById('storage-note').textContent='Progress could not be saved on this browser. It lasts only in this visit.';}}
var builder=document.getElementById('builder-list');
BUILDS.forEach(function(b,i){
  var key='b'+i, steps=Array.isArray(builderState[key])?builderState[key]:[];builderState[key]=steps;
  var detail=make('details','builder-card');detail.open=false;
  var summary=make('summary');summary.appendChild(make('b','',b.t));var status=make('span','builder-count');summary.appendChild(status);detail.appendChild(summary);
  detail.appendChild(make('p','builder-intro',b.why+' Tools: '+b.tools+'.'));var ol=make('ol','builder-steps');
  function builderStatus(){var n=b.steps.filter(function(_,j){return steps[j]===true;}).length;status.textContent=n+' / '+b.steps.length+' complete';detail.classList.toggle('completed',n===b.steps.length);}
  b.steps.forEach(function(step,j){
    var li=make('li');var lab=make('label','builder-check');var c=make('input');c.type='checkbox';c.checked=steps[j]===true;c.addEventListener('change',function(){steps[j]=c.checked;storeBuilder();builderStatus();});lab.appendChild(c);lab.appendChild(make('strong','',step[0]));li.appendChild(lab);if(step[3])li.appendChild(make('p','builder-adult',step[3]));li.appendChild(make('p','',step[1]));
    if(step[2]){var prompt=make('pre','builder-prompt',step[2]);li.appendChild(prompt);var btn=make('button','btn btn-secondary btn-small','Copy prompt');btn.type='button';btn.addEventListener('click',function(){copyText(step[2],'Prompt copied.');});li.appendChild(btn);}
    ol.appendChild(li);
  });detail.appendChild(ol);builder.appendChild(detail);builderStatus();
});
storeBuilder();
var toast=document.getElementById('toast'),toastTimer;
function showToast(text){toast.textContent=text;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(function(){toast.classList.remove('show');},3000);}
function copyText(text,message){function fallback(){var t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{if(document.execCommand('copy'))showToast(message);else showToast('Copy unavailable; select and copy the text instead.');}catch(e){showToast('Copy unavailable; select and copy the text instead.');}t.remove();}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(function(){showToast(message);},fallback);else fallback();
}
