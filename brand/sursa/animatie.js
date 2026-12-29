// Animația siglei: pământul urcă până la linia terenului, literele ies din ea în sus și în jos, casa se ridică, groapa se sapă.
const fs = require('fs'), path = require('path');
const FPS = 30, SEC = 4.6;
module.exports = async ({ p, page, s, out, spawn }) => {
  const make = (w, h, k, y) => {
    const x = (w - s.W * k) / 2, g = y + 50 * k;
    const letters = [`<path d="${s.B_BODY}"/>`, ...s.REST.map(([, lx, d]) => `<path transform="translate(${lx} 0)" d="${d}"/>`)];
    const half = (side, c, c2) => `<g clip-path="url(#${side})" ${side === 'dn' ? 'class="dn"' : ''}><g transform="translate(${x} ${y}) scale(${k})" fill="${c}">${letters.map(l => `<g class="l" data-s="${side}">${l}</g>`).join('')}
      <svg y="${side === 'up' ? 10 : 58}" width="90" height="32" viewBox="0 ${side === 'up' ? 10 : 58} 90 32"><path class="hole" data-s="${side}" fill="${c2}" d="${side === 'up' ? s.HOUSE : s.PIT}"/></svg></g></g>`;
    return s.svg(`0 0 ${w} ${h}`, `<clipPath id="up"><rect width="${w}" height="${g}"/></clipPath><clipPath id="dn"><rect y="${g}" width="${w}" height="${h}"/></clipPath><clipPath id="cw"><rect id="wipe" y="110" width="0" height="50"/></clipPath>
      <rect width="${w}" height="${h}" fill="${s.Y}"/><rect id="soil" y="${g}" width="${w}" height="${h}" fill="${s.INK}"/>${half('up', s.INK, s.Y)}${half('dn', s.Y, s.INK)}
      <g transform="translate(${x} ${y}) scale(${k})" fill="${s.Y}"><g clip-path="url(#cw)">${s.construct}</g></g>`, ` width="${w}" height="${h}"`)
      + `<script>const E=t=>{t=Math.min(1,Math.max(0,t));return 1-Math.pow(1-t,4)};
      window.draw=t=>{soil.setAttribute('transform','translate(0 '+(1-E(t/.6))*${h - g}+')');
        document.querySelectorAll('.l').forEach((e,i)=>{const v=(1-E((t-.55-(i%6)*.08)/.7))*52;e.setAttribute('transform','translate(0 '+(e.dataset.s==='up'?v:-v)+')')});
        document.querySelectorAll('.hole').forEach(e=>{const v=(1-E((t-1.5)/.7))*33;e.setAttribute('transform','translate(0 '+(e.dataset.s==='up'?v:-v)+')')});
        wipe.setAttribute('width',${s.W}*E((t-1.9)/.8))};draw(0)</script>`;
  };
  const one = async (f, w, h, k, y) => {
    const q = await p.context().browser().newPage({ viewport: { width: w, height: h } });
    await q.setContent(page(make(w, h, k, y)).replace('<base href="/">', '').replace(/@font-face\{[^}]*\}/g, ''));
    fs.mkdirSync(path.dirname(out(f)), { recursive: true });
    const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out(f)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((r, j) => { ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()); ff.on('error', j); });
    let last, still = Math.ceil(2.8 * FPS);
    for (let i = 0; i < FPS * SEC; i++) { // după 2,8 s imaginea stă pe loc
      if (i <= still) { await q.evaluate(t => draw(t), i / FPS); last = await q.screenshot(); }
      if (!ff.stdin.write(last)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await done; await q.close();
  };
  await Promise.all([one('brand/animatie/benciu-animatie-patrat.mp4', 1080, 1080, 1.8, 450), one('brand/animatie/benciu-animatie-lat.mp4', 1920, 1080, 2.8, 400)]);
};
