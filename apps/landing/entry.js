// Preserve old deep links without redirecting the public marketing homepage.
// Existing accounts, IndexedDB, localStorage and service worker stay on this origin.
(() => {
  const p = new URLSearchParams(location.search);
  const routes = new Set(['learn', 'progress', 'explore', 'settings', 'library', 'situations', 'dialogue', 'lab', 'sync']);
  if ((location.pathname === '/' || location.pathname === '/index.html') && (p.has('language') || p.has('study') || p.has('start') || routes.has(location.hash.slice(1)))) {
    location.replace('/learn' + location.search + location.hash);
    return;
  }

  // Interactive adaptive-engine demonstration (illustrative simulation).
  const body = document.getElementById('demo-body');
  const phase = document.getElementById('demo-phase');
  const reset = document.getElementById('demo-reset');
  const status = document.getElementById('graph-status');
  const nXiang = document.getElementById('n-xiang');
  const nSentence = document.getElementById('n-sentence');
  const eXiang = document.getElementById('e-xiang');
  const eHe = document.getElementById('e-he');
  const eCha = document.getElementById('e-cha');
  const sentenceSub = document.getElementById('sentence-sub');

  function setGraph(state) {
    if (!nXiang || !nSentence || !eXiang || !status) return;
    nXiang.setAttribute('class', 'node ' + (state === 'gap' ? 'is-gap' : state === 'done' ? 'is-ok' : 'is-idle'));
    nSentence.setAttribute('class', 'node ' + (state === 'done' ? 'is-ok' : 'is-target'));
    eXiang.setAttribute('class', 'edge ' + (state === 'gap' ? 'is-gap' : state === 'done' ? 'is-ok' : ''));
    eHe.setAttribute('class', 'edge ' + (state === 'done' ? 'is-ok' : ''));
    eCha.setAttribute('class', 'edge ' + (state === 'done' ? 'is-ok' : ''));
    status.className = 'wb-status' + (state === 'gap' ? ' is-gap' : '');
    status.textContent = state === 'gap' ? 'Gap: modal 想' : state === 'done' ? 'Demonstrated' : 'Waiting for recall';
    if (sentenceSub) sentenceSub.textContent = state === 'done' ? 'demonstrated' : 'target utterance';
  }

  function renderInitial() {
    if (!body || !phase || !reset) return;
    phase.textContent = 'Mandarin · Independent recall';
    reset.hidden = true;
    setGraph('idle');
    body.innerHTML =
      '<p class="wb-prompt">Say <strong>“I want to drink tea.”</strong></p>' +
      '<div class="wb-choices" role="group" aria-label="Try an answer">' +
      '<button type="button" class="choice" data-choice="wrong"><span class="hz" lang="zh-Hans">我喝茶</span><span class="py">wǒ hē chá</span></button>' +
      '<button type="button" class="choice" data-choice="right"><span class="hz" lang="zh-Hans">我想喝茶</span><span class="py">wǒ xiǎng hē chá</span></button>' +
      '</div>' +
      '<p class="wb-hint">Pick an answer to watch the competency graph and next exercise adapt.</p>';
    bindChoices();
  }

  function renderRepair() {
    phase.textContent = 'Targeted repair · Contrast';
    reset.hidden = false;
    setGraph('gap');
    body.innerHTML =
      '<div class="diagnosis-box"><strong>我喝茶</strong> means “I drink tea.” Missing modal <strong>想 (xiǎng)</strong> — routed to contrast repair before advancing.</div>' +
      '<p class="wb-prompt">Which one expresses desire?</p>' +
      '<div class="wb-choices" role="group" aria-label="Contrast repair">' +
      '<button type="button" class="choice" data-choice="repair-wrong"><span class="hz" lang="zh-Hans">我喝茶</span><span class="py">habitual action</span></button>' +
      '<button type="button" class="choice" data-choice="right"><span class="hz" lang="zh-Hans">我想喝茶</span><span class="py">want to drink tea</span></button>' +
      '</div>';
    bindChoices();
  }

  function renderDone() {
    phase.textContent = 'Path updated · Moving forward';
    reset.hidden = false;
    setGraph('done');
    body.innerHTML =
      '<div class="success-box"><strong>我想喝茶</strong> recalled independently. <strong>想 (want)</strong> is updated in your graph and the next exercise unlocks.</div>' +
      '<a class="wb-btn" href="/learn" style="text-decoration:none">Practice in the live app →</a>';
  }

  function bindChoices() {
    body?.querySelectorAll('[data-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const kind = btn.getAttribute('data-choice');
        if (kind === 'right') renderDone();
        else renderRepair();
      });
    });
  }

  if (body) bindChoices();
  if (reset) reset.addEventListener('click', renderInitial);

  // Live public contributor queue counts (no fabricated data).
  fetch('https://mcp.openlang.app/progress', { mode: 'cors' })
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (!data || !data.statuses) return;
      const s = data.statuses;
      const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
      if (Number.isSafeInteger(s.available)) set('live-available', s.available + ' available');
      if (Number.isSafeInteger(s.leased) && s.leased > 0) set('live-leased', s.leased + ' leased');
      if (Number.isSafeInteger(s.review) && s.review > 0) set('live-review', s.review + ' in review');
      if (Number.isSafeInteger(s.accepted) && s.accepted > 0) set('live-accepted', s.accepted + ' staged');
    })
    .catch(() => { /* Keep truthful static labels if offline. */ });
})();
