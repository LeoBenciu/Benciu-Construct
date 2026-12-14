{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/* ---------- loader: once per visit ---------- */
const loader = $('#loader');
if (loader && !document.documentElement.classList.contains('loaded') && !reduce) {
  const count = $('#count'), t0 = performance.now(), DUR = 1100;
  const tick = (now) => {
    const t = clamp((now - t0) / DUR);
    count.textContent = Math.round(easeInOut(t) * 100);
    if (t < 1) requestAnimationFrame(tick);
    else {
      loader.classList.add('out');
      setTimeout(() => loader.remove(), 700);
      try { sessionStorage.setItem('bc-loaded', '1'); } catch (e) {}
    }
  };
  requestAnimationFrame(tick);
} else if (loader) loader.remove();

/* ---------- WhatsApp links ---------- */
const waNum = (document.body.dataset.wa || '').replace(/\D/g, '');
const waUrl = (text) => 'https://wa.me/' + waNum + (text ? '?text=' + encodeURIComponent(text) : '');
for (const a of $$('.wa-link')) {
  if (waNum) a.href = waUrl(a.dataset.msg || 'Bună ziua, aș dori o ofertă pentru o lucrare.');
  a.target = '_blank';
  a.rel = 'noopener';
}

const yr = $('#yr');
if (yr) yr.textContent = new Date().getFullYear();

/* ---------- menu ---------- */
const menu = $('#menu'), links = $('#links');
if (menu) {
  const set = (open) => {
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? 'Închide meniul' : 'Deschide meniul');
    links.classList.toggle('open', open);
  };
  menu.addEventListener('click', () => set(menu.getAttribute('aria-expanded') !== 'true'));
  for (const a of $$('a', links)) a.addEventListener('click', () => set(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && links.classList.contains('open')) { set(false); menu.focus(); } });
}

/* ---------- hero scene: the excavator comes forward, the page warms to yellow ---------- */
const nav = $('#nav'), dock = $('.dock');
const hero = $('#hero'), stage = hero && $('.stage', hero), word = $('#word'), exc = $('#exc'), intro = $('#intro');
const wide = matchMedia('(min-width: 60.001rem)');

const progress = (el) => {
  const r = el.getBoundingClientRect();
  const span = el.offsetHeight - innerHeight;
  return span > 0 ? clamp(-r.top / span) : 0;
};

const clearHero = () => {
  if (!hero) return;
  stage.style.removeProperty('--warm');
  for (const el of [word, exc, intro]) { el.style.transform = ''; el.style.opacity = ''; }
};

const render = () => {
  const y = scrollY;
  nav.classList.toggle('solid', y > 24);
  if (dock) dock.classList.toggle('show', y > innerHeight * 0.7);

  if (hero && !reduce && wide.matches) {
    const p = progress(hero), e = easeInOut(p);
    stage.style.setProperty('--warm', (e * 0.9).toFixed(3));
    word.style.transform = `translateY(${(-e * 14).toFixed(2)}svh) scale(${(1 - e * 0.1).toFixed(4)})`;
    word.style.opacity = (1 - clamp((p - 0.2) * 1.5)).toFixed(3);
    exc.style.transform = `translateX(${(-50 - e * 22).toFixed(2)}%) translateY(${(-e * 4).toFixed(2)}svh) scale(${(1 + e * 0.24).toFixed(4)})`;
    intro.style.transform = `translateY(${(-e * 3).toFixed(2)}svh)`;
  }
};
let queued = false;
const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
wide.addEventListener('change', () => { clearHero(); render(); });
render();

/* ---------- the one reveal, plus counting figures ---------- */
const countUp = (el) => {
  const end = +el.dataset.count, t0 = performance.now();
  const f = (now) => {
    const t = clamp((now - t0) / 1000);
    el.textContent = Math.round(easeOut(t) * end);
    if (t < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
};
const revealObs = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) {
    e.target.classList.add('in');
    if (!reduce) for (const c of $$('[data-count]', e.target)) countUp(c);
    revealObs.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -8% 0px' });
for (const el of $$('[data-reveal]')) revealObs.observe(el);

/* ---------- form ---------- */
const form = $('#quote'), status = $('#status'), fileNames = $('#fileNames');
if (form) {
  const files = form.elements.poze;
  files.addEventListener('change', () => {
    const n = files.files.length;
    fileNames.textContent = n === 0 ? 'Nicio poză aleasă' : n === 1 ? files.files[0].name : n + ' poze alese';
  });
  const say = (msg, cls) => { status.textContent = msg; status.className = 'status ' + (cls || ''); };

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (form.elements.website.value) return;           // capcană pentru spam
    let firstBad = null;
    for (const el of form.querySelectorAll('[required]')) {
      const bad = el.type === 'checkbox' ? !el.checked : !el.value.trim();
      el.classList.toggle('bad', bad);
      el.toggleAttribute('aria-invalid', bad);
      if (bad && !firstBad) firstBad = el;
    }
    if (firstBad) {
      say(firstBad.name === 'gdpr' ? 'Bifați acordul pentru prelucrarea datelor ca să putem răspunde.' : 'Completați numele, telefonul, localitatea și tipul lucrării.', 'err');
      firstBad.focus();
      return;
    }
    const f = form.elements, endpoint = form.dataset.endpoint, btn = form.querySelector('button[type=submit]');

    if (endpoint) {
      btn.disabled = true; btn.setAttribute('aria-busy', 'true'); say('Se trimite…');
      try {
        const fd = new FormData(form);
        fd.delete('website');
        const res = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        form.reset(); fileNames.textContent = 'Nicio poză aleasă';
        say('Mulțumim. Am primit cererea și revenim cu oferta în 48 de ore.', 'ok');
      } catch {
        say('Cererea nu a putut fi trimisă. Vă rugăm să ne sunați sau să ne scrieți pe WhatsApp.', 'err');
      } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); }
      return;
    }

    // Fără serviciu de formulare: cererea pleacă pe WhatsApp.
    if (!waNum) { say('Nimic nu a fost trimis: formularul nu este încă configurat. Vă rugăm să ne sunați.', 'err'); return; }
    const text = [
      'Bună ziua, aș dori o ofertă.',
      'Nume: ' + f.nume.value.trim(),
      'Telefon: ' + f.telefon.value.trim(),
      'Localitate: ' + f.localitate.value.trim(),
      'Lucrare: ' + f.lucrare.value,
      f.mesaj.value.trim() ? 'Detalii: ' + f.mesaj.value.trim() : ''
    ].filter(Boolean).join('\n');
    const w = window.open(waUrl(text), '_blank', 'noopener');
    if (!w) location.href = waUrl(text);
    say(files.files.length
      ? 'Se deschide WhatsApp cu cererea completată. Atașați pozele în conversație, apoi trimiteți mesajul.'
      : 'Se deschide WhatsApp cu cererea completată. Apăsați Trimite în WhatsApp.', 'ok');
  });
  form.addEventListener('input', (e) => { e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); });
}
}
