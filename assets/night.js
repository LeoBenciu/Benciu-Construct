/*
 * The hero photo at night: dust drifting through the work-lamp beams.
 * Each beam is set on the photo with data-beams on #night, in percent of the photo:
 *   "lampX,lampY,aimX,aimY,spreadDeg; ..."
 * A mote only shows while it is inside a beam, so the dust lives in the light.
 * Paused off screen; nothing moves under prefers-reduced-motion.
 */
(() => {
  const box = document.getElementById('night');
  const cv = box && box.querySelector('canvas');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = cv.getContext('2d');
  const img = box.querySelector('img');
  const beams = (box.dataset.beams || '').split(';').map((s) => s.split(',').map(Number)).filter((b) => b.length === 5);
  if (!beams.length) return;

  let W = 0, H = 0, dpr = 1, motes = [], raf = 0, on = true, last = 0;
  // where the photo actually sits inside the box (object-fit: cover)
  let ox = 0, oy = 0, pw = 1, ph = 1;
  const place = () => {
    const r = box.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const iw = img.naturalWidth || 16, ih = img.naturalHeight || 9;
    const s = Math.max(W / iw, H / ih);
    pw = iw * s; ph = ih * s;
    const pos = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    ox = (W - pw) * (isNaN(pos[0]) ? 0.5 : pos[0]);
    oy = (H - ph) * (isNaN(pos[1]) ? 0.5 : pos[1]);
    const n = Math.round(Math.min(260, (W * H) / 5200));
    motes = Array.from({ length: n }, () => spawn(true));
  };
  const P = (x, y) => [ox + (x / 100) * pw, oy + (y / 100) * ph];
  const spawn = (anywhere) => {
    const b = beams[(Math.random() * beams.length) | 0];
    const [lx, ly] = P(b[0], b[1]), [ax, ay] = P(b[2], b[3]);
    const t = anywhere ? Math.random() : Math.random() * 0.3;
    const spread = Math.tan((b[4] * Math.PI) / 180) * Math.hypot(ax - lx, ay - ly) * t;
    const nx = -(ay - ly), ny = ax - lx, nl = Math.hypot(nx, ny) || 1;
    const o = (Math.random() * 2 - 1) * spread * 1.3;
    return {
      x: lx + (ax - lx) * t + (nx / nl) * o, y: ly + (ay - ly) * t + (ny / nl) * o,
      vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 7,
      r: 0.5 + Math.random() * 1.6, ph: Math.random() * 6.283, life: 0, max: 6 + Math.random() * 10,
    };
  };
  // how much of a beam's light reaches this point, 0 to 1
  const light = (x, y) => {
    let v = 0;
    for (const b of beams) {
      const [lx, ly] = P(b[0], b[1]), [ax, ay] = P(b[2], b[3]);
      const dx = ax - lx, dy = ay - ly, L = Math.hypot(dx, dy);
      const px = x - lx, py = y - ly, d = Math.hypot(px, py);
      if (d < 2) continue;
      const cos = (px * dx + py * dy) / (d * L);
      const edge = Math.cos((b[4] * Math.PI) / 180);
      const inCone = Math.max(0, Math.min(1, (cos - edge) / (1 - edge) * 2.2));
      v += inCone * Math.max(0, 1 - d / (L * 1.25));
    }
    return Math.min(1, v);
  };
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.life += dt; m.ph += dt * 1.4;
      m.x += (m.vx + Math.sin(m.ph) * 4) * dt; m.y += m.vy * dt;
      if (m.life > m.max || m.x < -10 || m.x > W + 10 || m.y < -10) { motes[i] = spawn(false); continue; }
      const fade = Math.min(1, m.life / 1.5, (m.max - m.life) / 1.5);
      const a = light(m.x, m.y) * fade * (0.55 + 0.45 * Math.sin(m.ph * 1.7));
      if (a < 0.02) continue;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.4);
      g.addColorStop(0, `rgba(255,236,190,${0.85 * a})`);
      g.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 2.4, 0, 6.283); ctx.fill();
    }
    raf = on ? requestAnimationFrame(frame) : 0;
  };
  const start = () => { if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const ready = () => { place(); start(); };
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready, { once: true });
  new ResizeObserver(() => { if (img.naturalWidth) place(); }).observe(box);
  new IntersectionObserver((es) => { on = es[0].isIntersecting; if (on) start(); }).observe(box);
})();
