{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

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

/* ---------- the 3D hero did not start: show the photo instead ---------- */
addEventListener('load', () => setTimeout(() => {
  const s = $('#excStage');
  if (s && !s.classList.contains('ready')) s.classList.add('failed');
}, 2500));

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

/* ---------- nav and mobile dock follow the scroll ---------- */
const nav = $('#nav'), dock = $('.dock');
let queued = false;
const render = () => {
  queued = false;
  nav.classList.toggle('solid', scrollY > 24);
  if (dock) dock.classList.toggle('show', scrollY > innerHeight * 0.7);
};
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(render); } }, { passive: true });
render();

/* ---------- night motion: sections focus in, a light line fills down the page ---------- */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const parts = $$('.sec .head, .rows li, .equip .photo, .equip .container > div, .facts h2, .figs > div, .steps li, .pro .container > div, .faq-sec h2, .faq details, .contact .container > div, .form');
if (!still && 'IntersectionObserver' in window) {
  for (const el of parts) {
    const sib = [...el.parentElement.children].filter((c) => parts.includes(c));
    el.style.setProperty('--i', Math.min(sib.indexOf(el), 5));
    el.classList.add('reveal');
  }
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  for (const el of parts) io.observe(el);
} else {
  for (const el of parts) el.classList.add('in');
}
const line = $('.line');
const fill = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (line) line.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
};
addEventListener('scroll', () => requestAnimationFrame(fill), { passive: true });
addEventListener('resize', fill);
fill();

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
