{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';

/* ---------- WhatsApp links ---------- */
const waNum = (document.body.dataset.wa || '').replace(/\D/g, '');
const waUrl = (text) => 'https://wa.me/' + waNum + (text ? '?text=' + encodeURIComponent(text) : '');
const defaultMsg = 'Bună ziua, aș dori o ofertă pentru o lucrare.';
for (const a of $$('.wa-link')) {
  if (waNum) a.href = waUrl(a.dataset.msg || defaultMsg);
  a.target = '_blank';
  a.rel = 'noopener';
}

/* ---------- year ---------- */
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

/* ---------- scroll: progress, nav, dock, parallax ---------- */
const bar = $('.progress span'), nav = $('#nav'), dock = $('.dock'), far = $('#far'), heroText = $('.hero-text');
let ticking = false;
const onScroll = () => {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  if (bar) bar.style.setProperty('--p', h > 0 ? y / h : 0);
  if (nav) nav.classList.toggle('solid', y > 40);
  if (dock) dock.classList.toggle('show', y > innerHeight * 0.6);
  if (!reduce && y < innerHeight * 1.2) {
    if (far) far.setAttribute('transform', `translate(${-y * 0.12},${y * 0.08})`);
    if (heroText) { heroText.style.transform = `translateY(${y * 0.25}px)`; heroText.style.opacity = Math.max(0, 1 - y / (innerHeight * 0.8)); }
  }
  ticking = false;
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* ---------- reveal on scroll ---------- */
const revealObs = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); }
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
for (const el of $$('.reveal')) revealObs.observe(el);

const steps = $('#steps');
if (steps) {
  const stepsObs = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { steps.style.setProperty('--s', 1); stepsObs.disconnect(); }
  }, { threshold: 0.4 });
  stepsObs.observe(steps);
}

/* ---------- excavator ---------- */
const P = { boom: [430, 322], arm: [598, 194], bucket: [650, 332] };
const TIP = [612, 400];
// [time 0..1, boom°, arm°, bucket°, loaded]
const K = [
  [0.00, -6, -22, -30, 0],
  [0.18, 13, -24, -40, 0],
  [0.40, 11, 14, -10, 0],
  [0.52, 11, 16, 55, 1],
  [0.72, -14, -12, 60, 1],
  [0.82, -16, -34, 58, 1],
  [0.90, -16, -34, -55, 0],
  [1.00, -6, -22, -30, 0]
];
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const pose = (t) => {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], k = ease((t - a[0]) / (b[0] - a[0]));
  return { boom: a[1] + (b[1] - a[1]) * k, arm: a[2] + (b[2] - a[2]) * k, bucket: a[3] + (b[3] - a[3]) * k, load: a[4] };
};
const rot = ([x, y], [cx, cy], deg) => {
  const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};
const boom = $('#boom'), arm = $('#arm'), bucket = $('#bucket'), load = $('#load'), fx = $('#fx');
const apply = (p) => {
  boom.setAttribute('transform', `rotate(${p.boom} ${P.boom})`);
  arm.setAttribute('transform', `rotate(${p.arm} ${P.arm})`);
  bucket.setAttribute('transform', `rotate(${p.bucket} ${P.bucket})`);
  load.setAttribute('opacity', p.load);
};
const world = (pt, p) => rot(rot(rot(pt, P.bucket, p.bucket), P.arm, p.arm), P.boom, p.boom);

const parts = [];
const spawn = (x, y, n, spread, up) => {
  for (let i = 0; i < n && parts.length < 90; i++) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', (1.5 + Math.random() * 3.5).toFixed(1));
    c.setAttribute('fill', Math.random() < 0.5 ? '#6b4a2f' : '#8a6440');
    fx.appendChild(c);
    parts.push({ c, x, y, vx: (Math.random() - 0.5) * spread, vy: -Math.random() * up, life: 1 });
  }
};
const stepParts = (dt) => {
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i];
    q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt * 0.9;
    if (q.y > 404 && q.x > 740) q.y = 404, q.vx *= 0.3, q.vy = 0;
    if (q.y > 476 && q.x > 560 && q.x < 700) q.y = 476, q.vy = 0, q.vx = 0;
    if (q.life <= 0) { q.c.remove(); parts.splice(i, 1); continue; }
    q.c.setAttribute('cx', q.x.toFixed(1)); q.c.setAttribute('cy', q.y.toFixed(1)); q.c.setAttribute('opacity', Math.min(1, q.life * 1.5).toFixed(2));
  }
};

if (boom) {
  const PERIOD = 6.5;
  if (reduce) apply(pose(0.05));
  else {
    let run = true, t0 = performance.now(), last = t0, prevT = 0;
    const loop = (now) => {
      if (!run) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = ((now - t0) / 1000 / PERIOD) % 1;
      const p = pose(t);
      apply(p);
      const tip = world(TIP, p);
      if (t > 0.2 && t < 0.5 && Math.random() < 0.35) spawn(tip[0], tip[1], 2, 120, 160);
      if (t > 0.84 && t < 0.92) spawn(tip[0] + 20, tip[1] - 10, 3, 70, 30);
      if (prevT > t) for (const q of parts) q.life = Math.min(q.life, 0.5);
      prevT = t;
      stepParts(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    const heroObs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !run) { run = true; last = performance.now(); requestAnimationFrame(loop); }
      else if (!e.isIntersecting) run = false;
    });
    heroObs.observe($('#scene'));
  }
}

/* ---------- line-art copy of the excavator for the equipment card ---------- */
const excArt = $('#excArt'), machine = $('#machine');
if (excArt && machine) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '140 130 580 290');
  svg.classList.add('draw');
  const g = machine.cloneNode(true);
  for (const el of [g, ...g.querySelectorAll('[id]')]) el.removeAttribute('id');
  g.querySelector('.load')?.remove();
  const gBoom = g.querySelector('g'), gArm = gBoom.querySelector('g'), gBucket = gArm.querySelector('g');
  gBoom.setAttribute('transform', `rotate(-10 ${P.boom})`);
  gArm.setAttribute('transform', `rotate(-6 ${P.arm})`);
  gBucket.setAttribute('transform', `rotate(10 ${P.bucket})`);
  const ground = document.createElementNS(NS, 'path');
  ground.setAttribute('d', 'M120,401 H720');
  ground.setAttribute('stroke', '#5d4029');
  svg.append(ground, g);
  excArt.appendChild(svg);
}

/* ---------- draw-on + truck tipping ---------- */
const drawEls = $$('.draw');
for (const svg of drawEls) for (const el of svg.querySelectorAll('path,rect,circle,line')) if (!el.classList.contains('tread')) el.setAttribute('pathLength', '1');
const truck = $('#truck');
const tipTruck = () => {
  const bed = $('#bed', truck), ram = $('#ram', truck), tload = $('#tload', truck), tpile = $('#tpile', truck);
  const PIV = [812, 262];
  let t0 = null;
  const frame = (now) => {
    if (t0 === null) t0 = now;
    const t = ((now - t0) / 1000) % 7;      // 7 s cycle
    let a = 0;
    if (t < 1.6) a = ease(t / 1.6) * 32;
    else if (t < 3.4) a = 32;
    else if (t < 5) a = (1 - ease((t - 3.4) / 1.6)) * 32;
    bed.setAttribute('transform', `rotate(${a.toFixed(2)} ${PIV})`);
    const [x, y] = rot([470, 252], PIV, a);
    ram.setAttribute('x2', x.toFixed(1)); ram.setAttribute('y2', y.toFixed(1));
    const out = t < 1 ? 0 : t < 3 ? (t - 1) / 2 : t < 6.5 ? 1 : 1 - (t - 6.5) / 0.5;
    tload.setAttribute('transform', `translate(${(Math.min(1, out) * 140).toFixed(1)},0)`);
    tload.style.opacity = (1 - Math.min(1, out)).toFixed(2);
    const h = Math.min(1, out) * 38;
    tpile.setAttribute('d', `M826,330 Q${860},${330 - h * 2} 900,${330 - h * 0.6} L900,330 Z`);
    tpile.style.opacity = t < 6.5 ? 1 : 1 - (t - 6.5) / 0.5;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
const drawObs = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) {
    e.target.classList.add('on');
    drawObs.unobserve(e.target);
    if (e.target === truck && !reduce) setTimeout(tipTruck, 2400);
  }
}, { threshold: 0.35 });
for (const svg of drawEls) drawObs.observe(svg);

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
    if (form.elements.website.value) return;           // spam trap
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
    const f = form.elements;
    const endpoint = form.dataset.endpoint;
    const btn = form.querySelector('button[type=submit]');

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

    // Fără serviciu de formulare: trimitem cererea pe WhatsApp.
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
