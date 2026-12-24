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
const req = { jobs: new Set(), place: '', dig: '' };
const jobBtns = $$('[data-job]'), places = $$('.place'), towns = $$('.town');
const word = Object.fromEntries($$('.job').map((b) => [b.dataset.job, b.dataset.word]));
let ownMsg = '', ownPlace = '';

function writeReq() {
  const jobs = [...req.jobs].map((j) => word[j]), has = !!(jobs.length || req.place || req.dig);
  const where = req.place ? (jobs.length ? ', în ' : ' în ') + req.place : '';
  const what = (jobs.length ? 'Am nevoie de: ' + jobs.join(', ') : 'Am o lucrare') + where + '.' + (req.dig ? ' Săpătura: ' + req.dig + '.' : '');
  const full = 'Bună ziua! ' + what + ' Vă trimit câteva poze.';
  for (const b of jobBtns) b.setAttribute('aria-pressed', req.jobs.has(b.dataset.job));
  for (const p of places) if (p !== document.activeElement) p.value = req.place;
  for (const t of towns) t.setAttribute('aria-pressed', t.dataset.town.toLowerCase() === req.place.toLowerCase());
  for (const t of $$('.req-text')) t.textContent = full;
  for (const a of $$('[data-req]')) a.href = waUrl(has ? full : a.dataset.msg);
  $('.req-short').textContent = (jobs.length ? jobs.join(', ') : 'Lucrare') + where + (req.dig ? '; ' + req.dig : '');
  dock.classList.toggle('has', has);
  // formularul preia cererea, cât timp nu a scris omul peste ea
  const m = form.elements.mesaj, l = form.elements.localitate;
  if (m.value === ownMsg) m.value = ownMsg = jobs.length || req.dig ? what.replace(where, '') : '';
  if (l.value === ownPlace) l.value = ownPlace = req.place;
}
for (const a of $$('.wa-link')) { a.target = '_blank'; a.rel = 'noopener'; }
for (const b of jobBtns) b.addEventListener('click', () => {
  const j = b.dataset.job;
  req.jobs.has(j) ? req.jobs.delete(j) : req.jobs.add(j);
  writeReq();
});
for (const p of places) p.addEventListener('input', () => { req.place = p.value.trim(); writeReq(); });
for (const t of towns) t.addEventListener('click', () => { req.place = t.getAttribute('aria-pressed') === 'true' ? '' : t.dataset.town; writeReq(); });
$('#reqClear').addEventListener('click', () => { req.jobs.clear(); req.place = req.dig = ''; writeReq(); digAdd.textContent = 'Adăugați la cerere'; });

/* ---------- miniexcavatorul, la scară: 1 unitate = 1 cm ---------- */
const MAX = 2.7, T_M3 = 1.7, T_TRUCK = 3.5, DENS = { L: $('#dL'), W: $('#dW'), D: $('#dD') };
const digAdd = $('#digAdd'), trucks = $('#trucks'), presets = $$('[data-dig]');
const FOOT = [168, -84], BOOM = 205, ARM = 125, BKT = 60;
const armG = $('#arm'), trench = $('#trench'), dimLine = $('#dimLine'), dimText = $('#dimText');
const deg = (r) => r * 180 / Math.PI;
function pose(depth) {
  const d = depth * 100, k = d / 270;
  const w = [400 - 94 * k ** 1.3, d - BKT - 2];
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
  for (let x = 560; x > 206; x -= 35.5) floor += `H${(x - 10).toFixed(1)}l-7 -9l-7 9`;
  trench.setAttribute('d', `M560 -2V${d}${floor}H205V-2Z`);
  dimLine.setAttribute('d', `M528 6V${d - 6}M517 17l11-11 11 11M517 ${d - 17}l11 11 11-11`);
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
let dims = '';
function calc() {
  const L = +DENS.L.value, W = +DENS.W.value, D = +DENS.D.value;
  const v = L * W * D, t = v * T_M3, n = Math.max(1, Math.ceil(t / T_TRUCK - 1e-9));
  for (const i of Object.values(DENS)) i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%');
  $('#oL').textContent = ro(L) + ' m'; $('#oW').textContent = ro(W) + ' m'; $('#oD').textContent = ro(D) + ' m';
  dimText.textContent = ro(D) + ' m';
  $('#rV').textContent = ro(v, v < 10 ? 1 : 0) + ' m³'; $('#rM').textContent = ro(t, t < 10 ? 1 : 0) + ' t'; $('#rT').textContent = drumuri(n);
  const show = Math.min(n, innerWidth > 900 ? 11 : 10), have = $$('svg', trucks).length, more = $('span', trucks);
  if (more) more.remove();
  for (let i = have; i > show; i--) trucks.lastElementChild.remove();
  for (let i = have; i < show; i++) { trucks.insertAdjacentHTML('beforeend', TRUCK); trucks.lastElementChild.style.animationDelay = (i - have) * 45 + 'ms'; }
  if (n > show) trucks.insertAdjacentHTML('beforeend', `<span>+${n - show}</span>`);
  dims = `${ro(L)} × ${ro(W)} × ${ro(D)} m, cam ${ro(v, v < 10 ? 1 : 0)} m³`;
  for (const p of presets) p.setAttribute('aria-pressed', p.dataset.dig === [L, W, D].join());
  if (req.dig) { req.dig = dims; writeReq(); }
  target = D; go();
}
for (const i of Object.values(DENS)) i.addEventListener('input', calc);
for (const p of presets) p.addEventListener('click', () => { [DENS.L.value, DENS.W.value, DENS.D.value] = p.dataset.dig.split(','); calc(); });
digAdd.addEventListener('click', () => {
  if (req.dig) { req.dig = ''; digAdd.textContent = 'Adăugați la cerere'; }
  else { req.dig = dims; digAdd.textContent = 'Adăugat. Scoateți din cerere'; }
  writeReq();
});
pose(1); shown = 1; calc();
if (!calm && 'IntersectionObserver' in window) {
  // prima dată când ajunge pe ecran, utilajul sapă de la suprafață
  shown = .3; pose(shown); cancelAnimationFrame(raf); raf = 0;
  const seeDig = new IntersectionObserver((es) => { if (es[0].isIntersecting) { seeDig.disconnect(); go(); } }, { threshold: .45 });
  seeDig.observe($('#scene'));
}

/* ---------- etapele casei: poza se ridică de jos în sus, odată cu derularea ---------- */
const build = $('.build'), frame = $('#stagePhotos'), photos = $$('img', frame), stages = $$('.stage');
const setStage = (t) => {
  let edge = 100, on = 0, cur = 0;
  photos.forEach((im, i) => {
    if (!i) return;
    const r = clamp((t - (i - 1)) * 1.9 - .55, 0, 1);
    im.style.setProperty('--cut', (1 - r) * 100 + '%');
    if (r > .5) cur = i;
    if (r > 0 && r < 1) { edge = (1 - r) * 100; on = 1; }
  });
  frame.style.setProperty('--edge', edge + '%'); frame.style.setProperty('--edge-on', on);
  stages.forEach((b, i) => { b.setAttribute('aria-pressed', i === cur); b.classList.toggle('done', i <= cur); });
};
if (calm) {
  setStage(0);
  stages.forEach((b, i) => b.addEventListener('click', () => setStage(i)));
} else {
  const room = () => build.offsetHeight - innerHeight, topOf = () => build.getBoundingClientRect().top + parseFloat(getComputedStyle(build).paddingTop);
  let tick = 0;
  const onScroll = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; setStage(clamp(-topOf() / (room() - parseFloat(getComputedStyle(build).paddingTop)), 0, 1) * (photos.length - 1)); }); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  stages.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: scrollY + topOf() + (room() - parseFloat(getComputedStyle(build).paddingTop)) * i / (photos.length - 1), behavior: 'smooth' })));
}

/* ---------- poze mărite ---------- */
const zoom = $('#zoom'), zooms = $$('[data-zoom]');
if (zoom && zoom.showModal) {
  let at = 0;
  const show = (i) => { at = (i + zooms.length) % zooms.length; const a = zooms[at], im = $('img', zoom); im.src = a.href; im.alt = $('img', a).alt; $('p', zoom).textContent = a.parentElement.querySelector('figcaption').textContent; };
  zooms.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); show(i); zoom.showModal(); }));
  $('[data-prev]', zoom).addEventListener('click', () => show(at - 1));
  $('[data-next]', zoom).addEventListener('click', () => show(at + 1));
  $('[data-close]', zoom).addEventListener('click', () => zoom.close());
  zoom.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
}

/* ---------- bara de jos: apare după început, dispare la formular ---------- */
if ('IntersectionObserver' in window) {
  const hero = $('.hero'), seen = new Set([hero]);
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    dock.classList.toggle('show', !seen.size);
  });
  io.observe(hero); io.observe($('#contact')); io.observe($('.foot'));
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

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (form.elements.website.value) return;           // capcană pentru spam
  let firstBad = null;
  for (const el of form.querySelectorAll('[required]')) {
    const bad = el.type === 'checkbox' ? !el.checked : !el.value.trim() || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 9);
    el.classList.toggle('bad', bad);
    bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    if (bad && !firstBad) firstBad = el;
  }
  if (firstBad) {
    say(firstBad.name === 'gdpr' ? 'Bifați acordul pentru prelucrarea datelor ca să putem răspunde.'
      : firstBad.name === 'telefon' && firstBad.value.trim() ? 'Verificați numărul de telefon: pare incomplet.'
      : 'Completați numele, telefonul, localitatea și ce trebuie făcut.', 'err');
    firstBad.focus();
    return;
  }
  const f = form.elements, endpoint = form.dataset.endpoint, btn = form.querySelector('button[type=submit]');

  if (endpoint) {
    btn.disabled = true; btn.setAttribute('aria-busy', 'true'); say(picked.length ? 'Se pregătesc pozele…' : 'Se trimite…');
    try {
      const fd = new FormData(form);
      fd.delete('website'); fd.delete('poze');
      const small = await Promise.all(picked.map(shrink));
      if (small.reduce((s, x) => s + x.size, 0) > MAX_BYTES) { say('Pozele sunt prea mari împreună. Scoateți câteva sau trimiteți-le pe WhatsApp.', 'err'); return; }
      small.forEach((x, i) => fd.append('poza_' + (i + 1), x));
      say('Se trimite…');
      const res = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      const out = await res.json().catch(() => ({}));
      if (String(out.success) === 'false') throw new Error(out.message || 'refuzat');
      form.reset(); ownMsg = ownPlace = ''; picked = []; drawThumbs();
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
  say(picked.length
    ? 'Se deschide WhatsApp cu cererea completată. Atașați pozele în conversație, apoi trimiteți mesajul.'
    : 'Se deschide WhatsApp cu cererea completată. Apăsați Trimite în WhatsApp.', 'ok');
});
form.addEventListener('input', (e) => { e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); if (status.classList.contains('err')) say(''); });

writeReq();
}
