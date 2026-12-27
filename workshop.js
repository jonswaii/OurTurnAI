(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const cache = new Map();
  function read(key) {
    try { return localStorage.getItem('otai-path-' + key); }
    catch { return cache.get(key); }
  }
  function save(key, value) {
    cache.set(key, value);
    try { localStorage.setItem('otai-path-' + key, value); }
    catch { id('memory').textContent = 'Storage unavailable. Changes may disappear when you leave.'; }
  }
  function scores(key, count) {
    const digits = read(key) || '';
    return Array.from({ length: count }, (_, i) => digits[i] === '1');
  }
  function record(key, flags, i) {
    flags[i] = true;
    save(key, flags.map(Number).join(''));
  }
  function button(parent, label, action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
    return b;
  }

  const jobs = [
    ['Work email', 'A deadline just moved.', 'The client expects a draft today. It will be ready Friday. What does your prompt need?',
      'Write an email about a delay.',
      ['Make it sound impressive.', 'Give the new date and offer a next step.'], 1,
      'The reader needs a date and a way forward. Tone alone leaves them guessing.',
      'Write a brief email to a client. Take responsibility for missing today’s deadline, offer the draft Friday and ask if they need an outline today. Use a warm tone and include a subject line. Stay under 90 words.'],
    ['Job interview', 'Rehearse under pressure.', 'You have ten minutes to prepare for a customer service interview. How should AI coach you?',
      'Help me get ready for an interview.',
      ['Ask one question, wait, then critique my answer.', 'Write the perfect answer for me.'], 0,
      'A rehearsal needs your voice and a chance to revise. Ask for feedback on one specific skill.',
      'Act as a customer service interviewer. Ask me one question about an upset customer. Wait for my reply. Then point out one strength and one detail I could make more specific. Never invent experience for me.'],
    ['Plan a task', 'Make 30 minutes count.', 'You need to organize a crowded desk before a call. Which constraint changes the plan?',
      'Give me a plan to tidy my desk.',
      ['Be as thorough as possible.', 'Use three timed steps and stop before the call.'], 1,
      'A time budget gives you a way to judge whether the plan will fit.',
      'Plan a desk reset in three ten-minute blocks using only supplies already on the desk. Prioritize clearing space for a laptop. Include a stopping point for each block and one thing to leave for later.'],
    ['Fact check', 'Would you forward it?', 'A post says city buses will be free next month. How do you avoid spreading a rumor?',
      'Tell me if this bus post is true.',
      ['Ask for a source and a date I can verify.', 'Ask how confident the AI feels.'], 0,
      'Confidence is no substitute for evidence. Open the transit agency’s notice and check dates before sharing.',
      'Help me check the claim “City buses will be free next month.” Ask which city and month first. List the official transit sources to check and what dates and exceptions to look for. Flag missing evidence and never invent a link.']
  ];

  function workshop() {
    const flags = scores('work', jobs.length);
    const draft = id('draft');
    const status = id('copied');
    const tasks = jobs.map(([label], i) => button(id('tasks'), label, () => show(i)));
    function update(i) {
      id('crafted').textContent = flags.filter(Boolean).length + ' / 4 solved';
      tasks.forEach((b, j) => {
        b.setAttribute('aria-pressed', String(i === j));
        b.textContent = jobs[j][0] + (flags[j] ? ' ✓' : '');
      });
    }
    function show(i) {
      const [, title, problem, starter, answers, right, tip, output] = jobs[i];
      update(i);
      id('brief').textContent = title;
      id('problem').textContent = problem;
      draft.value = starter;
      status.textContent = id('coach').textContent = '';
      id('options').replaceChildren();
      answers.forEach((label, j) => button(id('options'), label, () => {
        const ok = j === right;
        id('coach').textContent = (ok ? 'That works. ' : 'Try another approach. ') + tip;
        status.textContent = '';
        draft.value = ok ? output : starter + ' ' + label;
        if (ok) { record('work', flags, i); update(i); }
      }));
    }
    draft.oninput = () => { status.textContent = ''; };
    id('copy').onclick = async () => {
      try { await navigator.clipboard.writeText(draft.value); status.textContent = 'Copied.'; }
      catch { draft.select(); status.textContent = 'Text selected. Use your device’s Copy command.'; }
    };
    show(Math.max(0, flags.indexOf(false)));
  }

  workshop();
})();
