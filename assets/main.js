{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/* ---------- loader ---------- */
const loader = $('#loader');
if (loader && !document.documentElement.classList.contains('loaded') && !reduce) {
  const count = $('#count'), t0 = performance.now(), DUR = 1400;
  const tick = (now) => {
    const t = clamp((now - t0) / DUR);
    count.textContent = Math.round(easeInOut(t) * 100);
    if (t < 1) requestAnimationFrame(tick);
    else {
      loader.classList.add('out');
      setTimeout(() => loader.remove(), 1000);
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
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', open);
    links.classList.toggle('open', open);
  });
  for (const a of $$('a', links)) a.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', 'false');
    links.classList.remove('open');
  });
}

/* ---------- scroll scenes ---------- */
const nav = $('#nav'), dock = $('.dock');
const hero = $('#hero'), stage = $('.stage', hero), word = $('#word'), exc = $('#exc'), intro = $('#intro'), chip = $('#chip48');
const proc = $('#cum-lucram'), roll = $('#roll'), stepEls = $$('#steps li'), dots = $$('.dots i');
let lastStep = -1;

const progress = (el) => {
  const r = el.getBoundingClientRect();
  const span = el.offsetHeight - innerHeight;
  return span > 0 ? clamp(-r.top / span) : 0;
};

const render = () => {
  const y = scrollY;
  nav.classList.toggle('solid', y > 30);
  if (dock) dock.classList.toggle('show', y > innerHeight * 0.8);

  if (hero && !reduce && innerWidth > 960) {
    const p = progress(hero), e = easeInOut(p);
    stage.style.setProperty('--warm', (e * 0.85).toFixed(3));
    word.style.transform = `translateY(${-e * 22}vh) scale(${1 - e * 0.12})`;
    word.style.opacity = (1 - clamp((p - 0.15) * 1.6)).toFixed(3);
    exc.style.transform = `translateX(-50%) translateY(${-e * 8}vh) scale(${1 + e * 0.22})`;
    intro.style.transform = `translateY(${-e * 4}vh)`;
    chip.style.transform = `translateY(${-e * 10}vh)`;
  }

  if (proc && innerWidth > 860) {
    const i = Math.min(2, Math.floor(progress(proc) * 3));
    if (i !== lastStep) {
      lastStep = i;
      roll.style.transform = `translateY(${-i * 33.3333}%)`;
      stepEls.forEach((li, k) => li.classList.toggle('on', k === i));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
    }
  }
};
let queued = false;
const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
render();

/* ---------- reveal + counters ---------- */
const countUp = (el) => {
  const end = +el.dataset.count, t0 = performance.now();
  const f = (now) => {
    const t = clamp((now - t0) / 1200);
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
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
for (const el of $$('.reveal')) revealObs.observe(el);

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
      if (bad && !firstBad) firstBad = el;
    }
    if (firstBad) {
      say(firstBad.name === 'gdpr' ? 'Bifați acordul pentru prelucrarea datelor ca să putem răspunde.' : 'Completați numele, telefonul, localitatea și tipul lucrării.', 'err');
      firstBad.focus();
      return;
    }
    const f = form.elements, endpoint = form.dataset.endpoint, btn = form.querySelector('button[type=submit]');

    if (endpoint) {
      btn.disabled = true; say('Se trimite…');
      try {
        const fd = new FormData(form);
        fd.delete('website');
        const res = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        form.reset(); fileNames.textContent = 'Nicio poză aleasă';
        say('Mulțumim! Am primit cererea și revenim cu oferta în 48 de ore.', 'ok');
      } catch {
        say('Cererea nu a putut fi trimisă. Vă rugăm să ne sunați sau să ne scrieți pe WhatsApp.', 'err');
      } finally { btn.disabled = false; }
      return;
    }

    // Fără serviciu de formulare: cererea pleacă pe WhatsApp.
    if (!waNum) { say('Formularul nu este încă configurat. Vă rugăm să ne sunați.', 'err'); return; }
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
  form.addEventListener('input', (e) => e.target.classList.remove('bad'));
}
}
