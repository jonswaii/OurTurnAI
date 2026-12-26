(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const root = id('path-root');
  const start = root.firstElementChild;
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

  const puzzles = [
    ['A snack mix-up', 'You have 3 apples and get 2 more. AI says you have 6. What did it miss?',
      ['It added wrong. I count 5.', 'It sounds sure, so 6 is fine.'], 0,
      'Count three fingers, then two more. AI can sound sure and still make a mistake.',
      'Hold up three fingers. Add two more. Count them all.'],
    ['The tiny storyteller', 'A prompt is what you ask AI to do. Which prompt gets a short story about a flying turtle?',
      ['Tell me something fun.', 'Write a funny four-line story about a turtle that flies.'], 1,
      'You gave the story a star, a mood and a length. Those clues help AI.',
      'That could get you a joke about socks! Which choice names the animal?'],
    ['The mixed-up map', 'AI wrote “Penguins live at the North Pole.” How could you check?',
      ['Ask it to say that louder.', 'Check a wildlife book with a grown-up.'], 1,
      'Wild penguins live mostly south of the equator. A second source helps catch a mix-up.',
      'Louder is still the same answer. Try a different source.'],
    ['Keep a secret', 'You want AI to invent a superhero. Which detail is safe to use?',
      ['A cape made of clouds', 'Your home address'], 0,
      'A made-up detail makes a good story. Keep real names and addresses private.',
      'An address tells people where you live. Pick a pretend detail.'],
    ['The missing rule', 'You asked for a poem with no letter B. AI wrote “Blue fish swim.” What would help?',
      ['Change Blue to Red.', 'Change fish to birds.'], 0,
      'Red fish swim. You tested the rule and fixed the answer yourself.',
      'Look at the first letter of Blue. Which change removes it?'],
    ['Design a helper', 'A robot gets one instruction at a time. Which plan makes sense for planting a seed?',
      ['Water the pot, then find a pot.', 'Get a pot, add soil, plant the seed, then water.'], 1,
      'You broke a big job into steps and checked their order. That is how you guide a helper.',
      'What would the water land in? Start with an empty pot.']
  ];

  function kids() {
    const solved = scores('kids', puzzles.length);
    const trail = id('trail');
    const next = id('next');
    const hint = id('hint');
    const marks = puzzles.map(([title], i) => button(trail, i + 1, () => show(i, true)));
    function update(i) {
      id('solved').textContent = solved.filter(Boolean).length + ' / ' + solved.length + ' solved';
      marks.forEach((b, j) => {
        b.textContent = (j + 1) + (solved[j] ? ' ✓' : '');
        b.setAttribute('aria-label', puzzles[j][0] + (solved[j] ? ', solved' : ''));
        b.setAttribute('aria-pressed', String(i === j));
      });
    }
    function show(i, focus) {
      const [title, clue, choices, right, why, tryAgain] = puzzles[i];
      update(i);
      id('riddle').textContent = title;
      id('clue').textContent = clue;
      if (focus) id('riddle').focus();
      hint.textContent = '';
      next.hidden = true;
      id('answers').replaceChildren();
      choices.forEach((label, j) => button(id('answers'), label, () => {
        const ok = right === j;
        hint.textContent = ok ? 'You got it! ' + why : 'Try again. ' + tryAgain;
        next.hidden = !ok;
        if (!ok) return;
        record('kids', solved, i);
        update(i);
        const left = solved.indexOf(false);
        next.textContent = left < 0 ? 'All six solved! Play again →' : 'Next puzzle →';
        next.onclick = () => show(left < 0 ? (i + 1) % solved.length : left, true);
      }));
    }
    show(Math.max(0, solved.indexOf(false)), false);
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

  let adultView;
  function open(path, initial = false) {
    if (!initial) {
      save('mode', path);
      history.replaceState(null, '', location.pathname);
    }
    if (path === 'adults') {
      const first = !adultView;
      if (first) {
        adultView = document.createElement('div');
        adultView.append(id('grown').content.cloneNode(true));
      }
      root.replaceChildren(adultView);
      if (first) {
        workshop();
        const swap = adultView.querySelector('.swap');
        swap.disabled = true;
        const ready = () => { swap.disabled = false; };
        setTimeout(ready, 6000);
        const lesson = document.createElement('script');
        lesson.src = 'learning.js?v=2';
        lesson.onerror = ready;
        lesson.onload = () => {
          if (!adultView.isConnected) return;
          const chat = document.createElement('script');
          chat.onload = chat.onerror = ready;
          chat.type = 'module';
          chat.src = 'amari-chat.js?v=9';
          document.head.append(chat);
        };
        document.head.append(lesson);
      }
    } else if (path === 'kids') {
      root.replaceChildren(id('puzzles').content.cloneNode(true));
      kids();
    } else root.replaceChildren(start);
    if (!initial) {
      window.scrollTo(0, 0);
      root.querySelector('h1').focus({preventScroll:true});
    }
  }
  root.addEventListener('click', e => {
    const choice = e.target.closest('[data-path]');
    if (!choice) return;
    if (choice.dataset.path !== 'adults') {
      open(choice.dataset.path);
      return;
    }
    id('stay').textContent = root.querySelector('.kids') ? 'Stay in Kids' : 'Go back';
    id('adult-check').showModal();
    id('stay').focus();
  });
  id('stay').onclick = () => id('adult-check').close();
  id('confirm-adult').onclick = () => {
    id('adult-check').close();
    open('adults');
  };
  // A shared browser may switch to Kids in another tab.
  function syncKids() {
    if (read('mode') !== 'kids') return;
    id('adult-check').close();
    if (!root.querySelector('.kids')) open('kids', true);
  }
  window.addEventListener('pageshow', syncKids);
  window.addEventListener('storage', event => {
    if (event.key === 'otai-path-mode') syncKids();
  });
  open(read('mode'), true);
})();
