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

/* ---------- început: lucrarea aleasă schimbă poza și mesajul ---------- */
const ask = $('#ask'), heroPhotos = $('#heroPhotos');
if (ask && heroPhotos) {
  const pills = $$('.pill', ask), place = $('#askPlace'), text = $('#askText'), send = $('#askSend');
  const slides = [...heroPhotos.children];
  const load = (s) => { const i = $('img[data-src]', s); if (i) { i.src = i.dataset.src; i.removeAttribute('data-src'); } };
  const write = () => {
    const picked = pills.filter((p) => p.getAttribute('aria-pressed') === 'true').map((p) => p.textContent.toLowerCase());
    const where = place.value.trim();
    const msg = 'Bună ziua! ' + (picked.length ? 'Am nevoie de: ' + picked.join(', ') : 'Am o lucrare') + (where ? ', în ' + where : '') + '. Vă trimit câteva poze.';
    text.textContent = msg;
    send.href = waUrl(msg);
  };
  for (const p of pills) p.addEventListener('click', () => {
    const on = p.getAttribute('aria-pressed') !== 'true';
    p.setAttribute('aria-pressed', on);
    if (on) {
      const next = slides[+p.dataset.photo];
      load(next);
      for (const s of slides) s.classList.toggle('on', s === next);
    }
    write();
  });
  place.addEventListener('input', write);
  addEventListener('load', () => slides.forEach(load));
  write();
}

/* ---------- etapele casei ---------- */
const stagePhotos = $$('#stagePhotos img'), stageBtns = $$('.stage-btn');
for (const b of stageBtns) b.addEventListener('click', () => {
  for (const x of stageBtns) x.setAttribute('aria-pressed', x === b);
  stagePhotos.forEach((im, i) => im.classList.toggle('on', i === +b.dataset.stage));
});

/* ---------- bara de jos, pe telefon: apare după început, dispare la formular ---------- */
const dock = $('.dock'), hero = $('.hero'), contact = $('#contact');
if (dock && 'IntersectionObserver' in window) {
  const seen = new Set([hero]);
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    dock.classList.toggle('show', !seen.size);
  });
  io.observe(hero); io.observe(contact);
}

/* ---------- form ---------- */
const form = $('#quote'), status = $('#status'), fileNames = $('#fileNames');
if (form) {
  const files = form.elements.poze;
  files.addEventListener('change', () => {
    const n = files.files.length;
    fileNames.textContent = n === 0 ? 'Alegeți pozele' : n === 1 ? files.files[0].name : n + ' poze alese';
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
      say(firstBad.name === 'gdpr' ? 'Bifați acordul pentru prelucrarea datelor ca să putem răspunde.' : 'Completați numele, telefonul, localitatea și ce trebuie făcut.', 'err');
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
        const out = await res.json().catch(() => ({}));
        if (String(out.success) === 'false') throw new Error(out.message || 'refuzat');
        form.reset(); fileNames.textContent = 'Alegeți pozele';
        say('Mulțumim. Am primit cererea și revenim cu oferta în 24 de ore.', 'ok');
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
      'Lucrare: ' + f.mesaj.value.trim()
    ].join('\n');
    const w = window.open(waUrl(text), '_blank', 'noopener');
    if (!w) location.href = waUrl(text);
    say(files.files.length
      ? 'Se deschide WhatsApp cu cererea completată. Atașați pozele în conversație, apoi trimiteți mesajul.'
      : 'Se deschide WhatsApp cu cererea completată. Apăsați Trimite în WhatsApp.', 'ok');
  });
  form.addEventListener('input', (e) => { e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); });
}
}
