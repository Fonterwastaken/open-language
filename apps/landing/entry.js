// Preserve old deep links without redirecting the public marketing homepage.
// Existing accounts, IndexedDB, localStorage and service worker stay on this origin.
(() => {
  const p = new URLSearchParams(location.search);
  const routes = new Set(['learn', 'progress', 'explore', 'settings', 'library', 'situations', 'dialogue', 'lab', 'sync', 'stories', 'speaking', 'course', 'check', 'credits']);
  if ((location.pathname === '/' || location.pathname === '/index.html') && (p.has('language') || p.has('study') || p.has('start') || routes.has(location.hash.slice(1)))) {
    location.replace('/learn' + location.search + location.hash);
    return;
  }

  // A short illustration of how one missing word changes what comes next.
  const body = document.getElementById('demo-body');
  const target = document.getElementById('demo-target');
  const reset = document.getElementById('demo-reset');
  const first = body?.innerHTML ?? '';
  const choices = '<div class="demo-choices" role="group" aria-label="Choose an answer">'
    + '<button type="button" class="choice" data-choice="wrong"><b lang="zh-Hans">我喝茶</b><span>I drink tea</span></button>'
    + '<button type="button" class="choice" data-choice="right"><b lang="zh-Hans">我想喝茶</b><span>I want to drink tea</span></button></div>';

  function show(state) {
    if (!body || !target || !reset) return;
    target.className = state === 'gap' ? 'gap' : state === 'done' ? 'done' : '';
    reset.hidden = state === 'start';
    body.innerHTML = state === 'start' ? first
      : state === 'gap' ? '<p class="demo-note gap"><strong>想 is missing.</strong> 我喝茶 means “I drink tea”, so the next exercise practises 想.</p>' + choices
      : '<p class="demo-note done"><strong>That’s it.</strong> 想 comes back later, to check that it stayed.</p><a class="cta" href="/learn">Try a real lesson</a>';
    bind();
    body.querySelector('button, a')?.focus({preventScroll: true});
  }

  function bind() {
    body?.querySelectorAll('[data-choice]').forEach(btn => {
      btn.addEventListener('click', () => show(btn.getAttribute('data-choice') === 'right' ? 'done' : 'gap'));
    });
  }

  bind();
  reset?.addEventListener('click', () => show('start'));

  // Live public contributor queue counts (no fabricated data).
  fetch('https://mcp.openlang.app/progress', { mode: 'cors' })
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (!data || !data.statuses) return;
      const s = data.statuses;
      const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
      if (Number.isSafeInteger(s.available)) {
        set('live-available', String(s.available));
      }
      if (Number.isSafeInteger(s.leased)) set('live-leased', String(s.leased));
      if (Number.isSafeInteger(s.review)) set('live-review', String(s.review));
      if (Number.isSafeInteger(s.accepted)) {
        set('live-accepted', String(s.accepted));
      }
      if (Number.isSafeInteger(data.activeContributors)) set('live-agents', String(data.activeContributors));
    })
    .catch(() => { /* Keep truthful static labels if offline. */ });
})();
