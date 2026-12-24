{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ro = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('ro-RO');

/* ---------- cererea: se scrie din ce alegeți pe pagină ---------- */
const waNum = (document.body.dataset.wa || '').replace(/\D/g, '');
const waUrl = (text) => 'https://wa.me/' + waNum + (text ? '?text=' + encodeURIComponent(text) : '');
const form = $('#quote'), dock = $('#dock');
const req = { jobs: new Set(), place: '', dig: null };
const jobBtns = $$('[data-job]'), places = $$('.place'), towns = $$('[data-town]');
const word = Object.fromEntries($$('.job').map((b) => [b.dataset.job, b.dataset.word]));
let ownMsg = '', ownPlace = '', summary = '';

function writeReq() {
  const jobs = [...req.jobs].map((j) => word[j]), has = !!(jobs.length || req.place || req.dig);
  const list = jobs.length > 1 ? jobs.slice(0, -1).join(', ') + ' și ' + jobs.at(-1) : jobs[0] || (req.dig ? 'o săpătură' : 'o lucrare');
  const where = req.place ? ', în ' + req.place : '', dig = req.dig ? ` ${req.dig.noun} are cam ${req.dig.size}.` : '';
  const what = 'Aș vrea o ofertă pentru ' + list + where + '.' + dig;
  const full = 'Bună ziua! ' + what + ' Vă trimit câteva poze.';
  for (const b of jobBtns) b.setAttribute('aria-pressed', req.jobs.has(b.dataset.job));
  for (const p of places) if (p !== document.activeElement) p.value = req.place;
  for (const t of towns) t.setAttribute('aria-pressed', t.dataset.town.toLowerCase() === req.place.toLowerCase());
  for (const t of $$('.req-text')) t.textContent = full;
  for (const a of $$('[data-req]')) a.href = waUrl(full);
  $('.req-short').textContent = list.replace(/^o lucrare$/, 'Lucrare') + where + (req.dig ? '. ' + req.dig.size : '');
  dock.classList.toggle('has', has);
  // formularul preia cererea, cât timp nu a scris omul peste ea
  const m = form.elements.mesaj, l = form.elements.localitate;
  if (m.value === ownMsg) m.value = ownMsg = jobs.length || req.dig ? what.replace(where, '') : '';
  summary = jobs.length || req.dig ? what : '';
  if (l.value === ownPlace) l.value = ownPlace = req.place;
}
for (const a of $$('.wa-link')) { a.target = '_blank'; a.rel = 'noopener'; }
for (const b of jobBtns) b.addEventListener('click', () => {
  const j = b.dataset.job;
  req.jobs.has(j) ? req.jobs.delete(j) : req.jobs.add(j);
  writeReq();
});
for (const p of places) p.addEventListener('input', () => { req.place = p.value.trim(); writeReq(); });
for (const t of towns) t.addEventListener('click', () => { req.place = t.getAttribute('aria-pressed') === 'true' ? '' : t.dataset.town; for (const p of places) p.value = req.place; writeReq(); });
function clearReq() { req.jobs.clear(); req.place = ''; req.dig = null; digAdd.textContent = 'Adăugați la cerere'; for (const p of places) p.value = ''; writeReq(); }
$('#reqClear').addEventListener('click', clearReq);
// pe telefon localitățile se aleg din butoane mari; harta rămâne doar desen
const small = matchMedia('(max-width: 700px)'), map = $('#map'), mapMode = () => { map.inert = small.matches; };
small.addEventListener('change', mapMode); mapMode();

/* ---------- miniexcavatorul, la scară: 1 unitate = 1 cm ---------- */
const MAX = 2.7, T_M3 = 1.7, T_TRUCK = 3.5, DENS = { L: $('#dL'), W: $('#dW'), D: $('#dD') };
const digAdd = $('#digAdd'), trucks = $('#trucks'), presets = $$('[data-dig]');
const FOOT = [168, -84], BOOM = 205, ARM = 125, BKT = 60;
const armG = $('#arm'), trench = $('#trench'), dimLine = $('#dimLine'), dimText = $('#dimText'), plan = $('#plan');
const deg = (r) => r * 180 / Math.PI;
let length = 40;
function pose(depth) {
  const d = depth * 100, k = d / 270, whole = length <= 3.5, end = whole ? 205 + length * 100 : 560;
  const w = [Math.min(376 - 70 * k ** 1.3, end - 60), d - BKT - 2];
  const dx = w[0] - FOOT[0], dy = w[1] - FOOT[1], D = Math.min(Math.hypot(dx, dy), BOOM + ARM - 1);
  const a = Math.atan2(dy, dx) - Math.acos(clamp((BOOM * BOOM + D * D - ARM * ARM) / (2 * BOOM * D), -1, 1));
  const e = [FOOT[0] + BOOM * Math.cos(a), FOOT[1] + BOOM * Math.sin(a)];
  const b = Math.atan2(w[1] - e[1], w[0] - e[0]);
  const at = (o, r, x, y) => [o[0] + x * Math.cos(r) - y * Math.sin(r), o[1] + x * Math.sin(r) + y * Math.cos(r)];
  const line = (p, q, c, s) => `<path d="M${p} L${q}" stroke="${c}" stroke-width="${s}" stroke-linecap="round"/>`;
  const h1 = at(e, b, -26, -8), h0 = at(FOOT, a, 92, -44), c0 = [FOOT[0] + 4, FOOT[1] + 36], c1 = at(FOOT, a, 92, -14), k0 = at(e, b, 18, -22), k1 = at(w, 0, 16, -10);
  armG.innerHTML =
    line(k0, k1, '#8b8f91', 6) + line(k0, [(k0[0] + k1[0]) / 2, (k0[1] + k1[1]) / 2], '#35393b', 11) +
    `<path transform="translate(${w})" d="M-11 -8H14C50 2 50 50 12 58L-28 60L-17 46L-22 20Z" fill="#3c4144"/><path transform="translate(${w})" d="M-28 60L-17 46L-6 59Z" fill="#c9cdce"/>` +
    `<path transform="translate(${e}) rotate(${deg(b)})" d="M-30 -13L0 -17L${ARM + 4} -9V9L0 12L-30 0Z" fill="#d3b300"/>` +
    line(c0, c1, '#8b8f91', 7) + line(c0, [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2], '#35393b', 13) +
    `<path transform="translate(${FOOT}) rotate(${deg(a)})" d="M-6 -14L70 -46Q92 -54 118 -46L${BOOM + 8} -11V11L118 -14Q92 -22 74 -14L-6 14Z" fill="#f5d000"/>` +
    line(h0, h1, '#8b8f91', 7) + line(h0, [(h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2], '#35393b', 13) +
    [FOOT, e, w].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="8" fill="#35393b"/>`).join('');
  let floor = '';
  const n = Math.round((end - 205) / 35), st = (end - 205) / n;
  for (let i = 0; i < n; i++) floor += `H${(end - i * st - st / 2 + 7).toFixed(1)}l-7 -9l-7 9`;
  // un șanț mai lung decât desenul se termină cu o linie frântă, ca în planuri
  let wall = '';
  if (whole) wall = `V${d}`; else for (let y = 0, s = 1; y < d; y += 15, s = -s) wall += `L${end + 9 * s} ${Math.min(d, y + 7.5)}`;
  trench.setAttribute('d', `M${end} -2${wall}L${end} ${d}${floor}H205V-2Z`);
  const ax = end - 30, tip = d < 60 ? '' : `M${ax - 11} 17l11-11 11 11M${ax - 11} ${d - 17}l11 11 11-11`;
  dimLine.setAttribute('d', `M${ax} 6V${d - 6}${tip}`);
  const beside = end < 480;
  dimText.setAttribute('x', beside ? end + 14 : 582); dimText.setAttribute('text-anchor', beside ? 'start' : 'end');
  plan.setAttribute('y', d + 42); plan.setAttribute('x', whole ? Math.max(355, (205 + end) / 2) : 382);
}
let shown = MAX, target = 1, raf = 0;
function dig(now) {
  const step = target - shown;
  shown = Math.abs(step) < .004 ? target : shown + step * .13;
  pose(shown);
  raf = shown === target ? 0 : requestAnimationFrame(dig);
}
const go = () => { if (calm) { shown = target; pose(shown); } else if (!raf) raf = requestAnimationFrame(dig); };
const TRUCK = '<svg viewBox="0 0 84 44"><path d="M8 12Q18 3 28 8T48 9L52 12Z" fill="#8d5a3d"/><path d="M2 12H54L50 32H8Z" fill="#f5d000"/><path d="M57 13H69Q72 13 73 16L78 25Q80 26 80 29V35H57Z" fill="#fff"/><path d="M62 17H69L73 25H62Z" fill="#11100c"/><path d="M8 33H80V37H8Z" fill="#8b8f91"/><g fill="#35393b" stroke="#fff" stroke-width="2.500"><circle cx="20" cy="37" r="5.700"/><circle cx="69" cy="37" r="5.700"/></g></svg>';
const drumuri = (n) => n === 1 ? '1 drum' : n + (n % 100 >= 20 || (n >= 20 && n % 100 === 0) ? ' de drumuri' : ' drumuri');
let dims = '', noun = 'Fundația';
function calc() {
  const L = +DENS.L.value, W = +DENS.W.value, D = +DENS.D.value;
  const v = L * W * D, t = v * T_M3, n = Math.max(1, Math.ceil(t / T_TRUCK - 1e-9));
  for (const i of Object.values(DENS)) i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%');
  $('#oL').textContent = ro(L) + ' m'; $('#oW').textContent = ro(W) + ' m'; $('#oD').textContent = ro(D) + ' m';
  dimText.textContent = ro(D) + ' m';
  $('#rV').textContent = ro(v, v < 10 ? 1 : 0) + ' m³'; $('#rM').textContent = ro(t, t < 10 ? 1 : 0) + ' t'; 
  const trips = n > 30 ? 'Peste 30 de drumuri' : 'Cam ' + drumuri(n);
  $('#rT').textContent = $('#lT').textContent = trips; $('#lV').textContent = $('#rV').textContent + ' de pământ, ' + $('#rM').textContent;
  plan.textContent = `${ro(L)} m lungime, ${ro(W)} m lățime`; length = L;
  const show = Math.min(n, innerWidth > 900 ? 11 : 10), have = $$('svg', trucks).length, more = $('span', trucks);
  if (more) more.remove();
  for (let i = have; i > show; i--) trucks.lastElementChild.remove();
  for (let i = have; i < show; i++) { trucks.insertAdjacentHTML('beforeend', TRUCK); trucks.lastElementChild.style.animationDelay = (i - have) * 45 + 'ms'; }
  if (n > 30) trucks.insertAdjacentHTML('beforeend', '<span>…</span>');
  else if (n > show) trucks.insertAdjacentHTML('beforeend', `<span>+${n - show}</span>`);
  dims = `${ro(L)} × ${ro(W)} × ${ro(D)} m, adică ${ro(v, v < 10 ? 1 : 0)} m³`;
  for (const p of presets) p.setAttribute('aria-pressed', p.dataset.noun === noun);
  if (req.dig) { req.dig = { noun, size: dims }; writeReq(); }
  target = D; if (calm || !raf) pose(shown); go();
}
for (const i of Object.values(DENS)) i.addEventListener('input', calc);
for (const p of presets) p.addEventListener('click', () => { noun = p.dataset.noun; if (p.dataset.dig) [DENS.L.value, DENS.W.value, DENS.D.value] = p.dataset.dig.split(','); calc(); });
digAdd.addEventListener('click', () => {
  if (req.dig) { req.dig = null; digAdd.textContent = 'Adăugați la cerere'; }
  else { req.dig = { noun, size: dims }; digAdd.textContent = 'Adăugat. Scoateți din cerere'; }
  writeReq();
});
pose(1); shown = 1; calc();
if (!calm && 'IntersectionObserver' in window) {
  // prima dată când ajunge pe ecran, utilajul sapă de la suprafață
  shown = .3; pose(shown); cancelAnimationFrame(raf); raf = 0;
  const seeDig = new IntersectionObserver((es) => { if (es[0].isIntersecting) { seeDig.disconnect(); go(); } }, { threshold: .45 });
  seeDig.observe($('#scene'));
}

/* ---------- poze mărite ---------- */
const zoom = $('#zoom'), zooms = $$('[data-zoom]');
if (zoom && zoom.showModal) {
  let at = 0;
  const show = (i) => { at = (i + zooms.length) % zooms.length; const a = zooms[at], im = $('img', zoom); im.src = a.href; im.alt = $('img', a).alt; $('p', zoom).textContent = $('b', a.parentElement).textContent; };
  zooms.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); show(i); zoom.showModal(); history.pushState({ zoom: 1 }, ''); }));
  // butonul Înapoi al telefonului închide poza, nu pagina
  addEventListener('popstate', () => { if (zoom.open) zoom.close(); });
  zoom.addEventListener('close', () => { if (history.state && history.state.zoom) history.back(); });
  $('[data-prev]', zoom).addEventListener('click', () => show(at - 1));
  $('[data-next]', zoom).addEventListener('click', () => show(at + 1));
  $('[data-close]', zoom).addEventListener('click', () => zoom.close());
  zoom.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
}

/* ---------- bara de jos: apare oricând nu se vede alt buton de contact ---------- */
if ('IntersectionObserver' in window) {
  const watch = [$('.hero-cta'), $('.ask .btn'), $('#contact'), $('.foot')], seen = new Set(watch.slice(0, 2));
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    dock.classList.toggle('show', !seen.size);
  });
  for (const w of watch) io.observe(w);
}

/* ---------- formularul ---------- */
const status = $('#status'), fileNames = $('#fileNames'), thumbs = $('#thumbs'), MAX_FILES = 8, MAX_BYTES = 9.5e6;
let picked = [];
const say = (msg, cls) => { status.textContent = msg; status.className = 'status ' + (cls || ''); };

/** Pozele de pe telefon au 3-8 MB. Le micșorăm înainte de trimitere, ca să încapă în email. */
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', .82));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}
function drawThumbs() {
  for (const im of $$('img', thumbs)) URL.revokeObjectURL(im.src);
  thumbs.replaceChildren(...picked.map((f, i) => {
    const li = document.createElement('li'), im = new Image(), x = document.createElement('button');
    im.src = URL.createObjectURL(f); im.alt = 'Poza ' + (i + 1);
    x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Scoateți poza ' + (i + 1));
    x.addEventListener('click', () => { picked.splice(i, 1); drawThumbs(); });
    li.append(im, x); return li;
  }));
  fileNames.textContent = !picked.length ? 'Alegeți pozele' : picked.length < MAX_FILES ? 'Mai adăugați poze' : 'Ați ales ' + MAX_FILES + ' poze, numărul maxim';
}
form.elements.poze.addEventListener('change', (e) => {
  picked = [...picked, ...e.target.files].slice(0, MAX_FILES);
  e.target.value = ''; drawThumbs();
});

const NEED = { nume: 'Scrieți numele.', telefon: 'Scrieți un număr la care vă putem suna.', localitate: 'Scrieți localitatea.', mesaj: 'Scrieți pe scurt ce e de făcut.', gdpr: 'Avem nevoie de acord ca să vă putem răspunde.' };
/** Mesajul de eroare stă lângă câmpul lui, ca să se vadă și pe telefon. */
function fieldError(el, msg) {
  const id = 'err-' + el.name;
  let m = $('#' + id);
  if (!msg) { if (m) m.remove(); el.removeAttribute('aria-describedby'); return; }
  if (!m) { m = document.createElement('small'); m.id = id; m.className = 'err-msg'; el.closest('label').insertAdjacentElement('beforeend', m); if (el.name === 'gdpr') el.closest('label').after(m); }
  m.textContent = msg; el.setAttribute('aria-describedby', id);
}
/** Cererea din formular, scrisă pentru WhatsApp. */
const formText = () => {
  const f = form.elements;
  return ['Bună ziua, aș vrea o ofertă.', 'Nume: ' + f.nume.value.trim(), 'Telefon: ' + f.telefon.value.trim(), 'Localitate: ' + f.localitate.value.trim(), 'Lucrare: ' + f.mesaj.value.trim()].join('\n');
};

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (form.elements.website.value) return;           // capcană pentru spam
  let firstBad = null;
  for (const el of form.querySelectorAll('[required]')) {
    const bad = el.type === 'checkbox' ? !el.checked : !el.value.trim() || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 9);
    el.classList.toggle('bad', bad);
    bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    fieldError(el, !bad ? '' : el.name === 'telefon' && el.value.trim() ? 'Numărul pare incomplet.' : NEED[el.name]);
    if (bad && !firstBad) firstBad = el;
  }
  if (firstBad) {
    say(''); firstBad.focus();
    return;
  }
  const endpoint = form.dataset.endpoint, btn = form.querySelector('button[type=submit]');

  if (endpoint) {
    btn.disabled = true; btn.setAttribute('aria-busy', 'true'); say(picked.length ? 'Se pregătesc pozele…' : 'Se trimite…');
    try {
      const fd = new FormData(form);
      fd.delete('website'); fd.delete('poze');
      if (summary && form.elements.mesaj.value !== ownMsg) fd.append('alese_pe_pagina', summary);
      const small = await Promise.all(picked.map(shrink));
      if (small.reduce((s, x) => s + x.size, 0) > MAX_BYTES) { say('Pozele sunt prea mari împreună. Scoateți câteva sau trimiteți-le pe WhatsApp.', 'err'); return; }
      small.forEach((x, i) => fd.append('poza_' + (i + 1), x));
      say('Se trimite…');
      const res = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      const out = await res.json().catch(() => ({}));
      if (String(out.success) === 'false') throw new Error(out.message || 'refuzat');
      form.reset(); ownMsg = ownPlace = ''; picked = []; drawThumbs(); clearReq();
      say('Mulțumim. Am primit cererea și revenim cu oferta în 24 de ore.', 'ok');
    } catch {
      say('Cererea nu a plecat. O puteți trimite pe WhatsApp, e scrisă deja' + (picked.length ? '; atașați acolo și pozele.' : '.'), 'err');
      const a = document.createElement('a');
      a.className = 'btn btn--k'; a.href = waUrl(formText()); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Trimiteți pe WhatsApp';
      status.append(a);
    } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); }
    return;
  }

  // Fără serviciu de formulare: cererea pleacă pe WhatsApp.
  if (!waNum) { say('Nimic nu a fost trimis: formularul nu este încă configurat. Vă rugăm să ne sunați.', 'err'); return; }
  const text = formText();
  const w = window.open(waUrl(text), '_blank', 'noopener');
  if (!w) location.href = waUrl(text);
  say(picked.length
    ? 'Se deschide WhatsApp cu cererea completată. Atașați pozele în conversație, apoi trimiteți mesajul.'
    : 'Se deschide WhatsApp cu cererea completată. Apăsați Trimite în WhatsApp.', 'ok');
});
form.addEventListener('input', (e) => { e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); if (e.target.required) fieldError(e.target, ''); if (status.classList.contains('err')) say(''); });

writeReq();
}
