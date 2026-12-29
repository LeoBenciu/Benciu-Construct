// Face din nou toate fișierele cu sigla: node brand/sursa/genereaza.js [vectori|png|coperte|postari|animatie|ghid]
// Are nevoie de Playwright (Chromium). Pentru animație, și de ffmpeg cu libx264: FFMPEG=/cale/ffmpeg.
const fs = require('fs'), path = require('path'), http = require('http'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const s = require('./sigla.js'), { INK, Y, CREAM } = s;
const root = path.join(__dirname, '../..'), out = f => path.join(root, f);
const only = process.argv[2], want = k => !only || only === k;
const write = (f, d) => { fs.mkdirSync(path.dirname(out(f)), { recursive: true }); fs.writeFileSync(out(f), d); };
const size = (x, w, h) => x.replace('<svg', `<svg width="${w}"${h ? ` height="${h}"` : ''}`);
const wa = fs.readFileSync(path.join(__dirname, 'whatsapp.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
const waIcon = n => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="currentColor"><path d="${wa}"/></svg>`;

const css = `<style>
@font-face{font-family:Archivo;font-weight:400 900;font-stretch:100% 125%;src:url(/assets/fonts/archivo-ro-ext.woff2);unicode-range:U+0102-0103,U+0218-021B}
@font-face{font-family:Archivo;font-weight:400 900;font-stretch:100% 125%;src:url(/assets/fonts/archivo-ro.woff2);unicode-range:U+0020-007E,U+00A0-00FF,U+2010-2026,U+2212}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Archivo;color:${INK};-webkit-font-smoothing:antialiased}svg,img{display:block}.abs{position:absolute}
.st{font-weight:800;font-stretch:122%;letter-spacing:-.02em}</style>`;
const page = b => `<!doctype html><meta charset="utf-8"><base href="/">${css}<body>${b}</body>`;

// Sigla pe linia terenului, într-un câmp de w x h, cu CONSTRUCT dedesubt.
const field = (w, h, x, y, k, extra = '', r = 0) => s.svg(`0 0 ${w} ${h}`, s.ground(w, h, x, y, k, s.benciu, `<g fill="${Y}" transform="translate(${x} ${y}) scale(${k})">${s.construct}</g>${extra}`, r), ` width="${w}" height="${h}"`);

(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/_') { r.setHeader('content-type', 'text/html'); return r.end(current); }
    fs.readFile(path.join(root, path.normalize(u)), (e, d) => {
      if (e) { r.statusCode = 404; return r.end(); }
      r.setHeader('content-type', { '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' }[path.extname(u)] || 'application/octet-stream'); r.end(d);
    });
  }).listen(0);
  let current = '';
  const base = `http://localhost:${srv.address().port}/_`;
  const b = await chromium.launch(), p = await b.newPage();
  const load = async (html, w, h) => { current = html; await p.setViewportSize({ width: w, height: h }); await p.goto(base, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); };
  const shot = async (html, w, h, f, o = {}) => { await load(page(html), w, h); fs.mkdirSync(path.dirname(out(f)), { recursive: true }); return p.screenshot({ path: f && out(f), omitBackground: !!o.alpha, ...(f.endsWith('.jpg') ? { type: 'jpeg', quality: 86 } : {}) }); };
  const center = (inner, w, h, bg) => `<div style="width:${w}px;height:${h}px;display:grid;place-items:center;${bg ? 'background:' + bg : ''}">${inner}</div>`;

  const linie = field(1200, 640, 129, 130, 2);
  const vec = {
    'benciu-logo-negru': s.logo(INK), 'benciu-logo-alb': s.logo('#ffffff'), 'benciu-logo-fundal-inchis': s.logo(CREAM, Y),
    'benciu-linia-terenului': linie, 'benciu-simbol': s.symbol(), 'benciu-simbol-patrat': s.symbol(0, .6), 'benciu-simbol-negru': s.mono(INK), 'benciu-simbol-alb': s.mono('#ffffff'),
  };

  if (want('vectori')) {
    write('assets/favicon.svg', s.micro()); write('assets/logo-mark.svg', s.symbol());
    for (const [k, v] of Object.entries(vec)) write(`brand/vectori/${k}.svg`, v);
    for (const k of ['benciu-logo-negru', 'benciu-linia-terenului', 'benciu-simbol']) { // PDF vectorial, pentru tipografie
      const [, , vw, vh] = vec[k].match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), w = 800, h = Math.round(w * vh / vw);
      await load(page(size(vec[k].replace(/ width="\d+" height="\d+"/, ''), w, h) + `<style>@page{margin:0}</style>`), w, h);
      await p.pdf({ path: out(`brand/vectori/${k}.pdf`), width: w + 'px', height: h + 'px', printBackground: true, pageRanges: '1' });
    }
  }

  if (want('png')) {
    const L = (c, c2, w) => size(s.logo(c, c2), w);
    await shot(center(L(INK, INK, 1000), 1296, 520, '#fff'), 1296, 520, 'brand/benciu-logo-fundal-alb.png');
    await shot(center(L(CREAM, Y, 1000), 1296, 520, INK), 1296, 520, 'brand/benciu-logo-fundal-negru.png');
    await shot(center(L(INK, INK, 1000), 1296, 520, Y), 1296, 520, 'brand/benciu-logo-fundal-galben.png');
    await shot(size(s.logo(INK), 1884, 620), 1884, 620, 'brand/benciu-logo-transparent.png', { alpha: 1 });
    await shot(size(s.logo('#ffffff'), 1884, 620), 1884, 620, 'brand/benciu-logo-alb-transparent.png', { alpha: 1 });
    await shot(field(2400, 1280, 258, 260, 4), 2400, 1280, 'brand/benciu-linia-terenului.png');
    await shot(field(1080, 1080, 138, 455, 1.7, '', 0), 1080, 1080, 'brand/benciu-logo-patrat.png');
    await shot(size(s.symbol(0, .6), 1080), 1080, 1080, 'brand/benciu-poza-profil.png');
    await shot(size(s.symbol(), 1024), 1024, 1024, 'brand/benciu-simbol-transparent.png', { alpha: 1 });
    await shot(size(s.symbol(), 1024), 1024, 1024, 'assets/logo.png', { alpha: 1 });
    await shot(size(s.symbol(0, .64), 180), 180, 180, 'assets/apple-touch-icon.png');
    const ico = [];
    for (const n of [16, 32, 48]) { await load(page(size(s.micro(), n, n)), n, n); ico.push([n, await p.screenshot({ omitBackground: true })]); }
    const head = Buffer.alloc(6 + 16 * ico.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
    let at = head.length;
    ico.forEach(([n, d], i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = n; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(d.length, o + 8); head.writeUInt32LE(at, o + 12); at += d.length; });
    write('favicon.ico', Buffer.concat([head, ...ico.map(x => x[1])]));
  }

  const t = (x, y, fs, txt, c, more = '') => `<div class="abs" style="left:${x}px;top:${y}px;font-size:${fs}px;line-height:1.2;color:${c};white-space:nowrap;font-weight:700;font-stretch:112%;${more}">${txt}</div>`;
  if (want('coperte')) {
    // Deasupra liniei: ce construim. Sub ea: ce săpăm.
    const stacked = (w, h, k, y, f, fs) => { const x = Math.round((w - s.W * k) / 2); return shot(field(w, h, x, y, k)
      + t(x, y - fs * 2.1, fs, 'Case, zidărie, acoperișuri', INK) + t(x, y + s.H * k + fs * .8, fs, 'Săpături, fundații, demolări', '#fff') + `<div class="abs st" style="right:${x}px;top:${y + s.H * k + fs * .72}px;font-size:${fs * 1.15}px;line-height:1.2;color:${Y}">0725 176 707</div>`, w, h, f); };
    await stacked(1640, 624, 2, 146, 'brand/benciu-coperta-facebook.png', 34);
    await stacked(1080, 608, 1.8, 156, 'brand/benciu-coperta-google.png', 30);
    // YouTube arată pe telefon doar mijlocul, 1546 x 423. Tot ce contează stă acolo.
    await shot(field(2560, 1440, 540, 670, 2) + t(1560, 678, 42, 'Case, zidărie,<br>acoperișuri', INK, 'line-height:1.15;top:662px') + t(1560, 790, 42, 'Săpături, fundații,<br>demolări', '#fff', 'line-height:1.15')
      + `<div class="abs st" style="left:1560px;top:920px;font-size:58px;line-height:1;color:${Y}">0725 176 707</div>`, 2560, 1440, 'brand/benciu-coperta-linkedin-youtube.png');
    const houses = `<div class="abs" style="left:0;right:0;top:441px;height:20px;background:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 54 18'%3E%3Cpath fill='%231c1815' d='M16 18V11L27 0 38 11V18z'/%3E%3C/svg%3E&quot;) 0 0/60px 20px repeat-x"></div>`;
    await shot(`<div style="position:relative;width:1200px;height:630px;background:${Y};overflow:hidden"><div class="abs" style="left:0;right:0;top:460px;bottom:0;background:${INK}"></div>${houses}
      <div class="abs" style="left:56px;top:32px">${size(s.logo(INK), 206)}</div>
      <div class="abs st" style="left:52px;top:134px;font-size:79px;line-height:.93;letter-spacing:-.04em">Excavări,<br>demolări<br>și case<br>în Bacău</div>
      <div class="abs" style="left:512px;top:98px;width:690px"><img src="assets/foto/lucrari/casa-decupata.webp" width="690"><div class="abs" style="inset:84% 0 0;background:linear-gradient(transparent,${INK} 96%)"></div></div>
      <div class="abs st" style="left:54px;top:492px;font-size:58px;line-height:1;color:${Y}">0725 176 707</div>${t(56, 562, 24, 'Ofertă în 24 de ore', '#fff', 'font-weight:500;font-stretch:100%')}</div>`, 1200, 630, 'assets/og.jpg');
  }

  if (want('postari')) {
    const post = `<style>.p{position:relative;width:1080px;height:1350px;background:${INK};overflow:hidden;color:${CREAM}}.p .lg{position:absolute;left:72px;top:72px}.p h1{position:absolute;left:70px;top:236px;font-weight:900;font-stretch:122%;font-size:86px;line-height:1.02;letter-spacing:-.015em}.p h1 em{font-style:normal;color:${Y}}
      .cap{position:absolute;font-weight:700;font-stretch:110%;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap}.tel{position:absolute;display:flex;align-items:center;gap:18px;height:80px;padding:0 30px;border-radius:12px;background:${Y};color:${INK};font-weight:800;font-stretch:115%;font-size:42px;white-space:nowrap}
      .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style>`;
    const lg = `<div class="lg">${size(s.logo(CREAM, Y), 330)}</div>`;
    await shot(post + `<div class="p"><img class="bg" src="assets/foto/hero-noapte.jpg" style="object-position:47% 50%"><div class="bg" style="background:linear-gradient(${INK}f2 0,${INK}b0 34%,${INK}00 52%,${INK}40 66%,${INK}f5 86%)"></div>${lg}
      <h1>EXCAVĂRI ȘI<br>DEMOLĂRI<br><em>ÎN BACĂU</em></h1><div class="cap" style="left:72px;top:994px;font-size:29px;line-height:48px">Săpături fundații · Demolări<br>Evacuare moloz · Transport</div>
      <div class="tel" style="left:72px;top:1120px">${waIcon(36)}0725 176 707</div><div class="cap" style="left:72px;top:1260px;font-size:21px">Ofertă în 24 de ore</div><div class="cap" style="right:72px;top:1260px;font-size:21px">Bacău și tot județul</div></div>`, 1080, 1350, 'brand/postari/postare-1-prezentare.png');
    const card = (x, y, img, a, c) => `<div class="abs" style="left:${x}px;top:${y}px;width:459px;height:326px;border-radius:14px;overflow:hidden"><img class="bg" src="assets/foto/servicii/${img}.webp"><div class="bg" style="background:linear-gradient(transparent 45%,${INK}ee 92%)"></div><div class="abs" style="left:24px;bottom:20px"><b style="display:block;font-weight:900;font-stretch:122%;font-size:34px;line-height:1.15">${a}</b><span style="font-size:22px">${c}</span></div></div>`;
    await shot(post + `<div class="p">${lg}<h1>CE FACEM<br><em>PENTRU TINE</em></h1>${card(72, 460, 'sapaturi', 'SĂPĂTURI', 'Fundații, bazine, terasamente')}${card(549, 460, 'demolari', 'DEMOLĂRI', 'Case vechi, anexe, garduri')}${card(72, 804, 'moloz', 'MOLOZ', 'Încărcat și dus din curte')}${card(549, 804, 'transport', 'TRANSPORT', 'Nisip, pietriș, balast')}
      <div class="cap" style="left:72px;top:1208px;font-size:24px;line-height:34px">+ Nivelare teren<br>+ Șanțuri utilități</div><div class="tel" style="right:72px;top:1202px">${waIcon(36)}0725 176 707</div></div>`, 1080, 1350, 'brand/postari/postare-2-servicii.png');
    const step = (n, a, c) => `<div style="display:flex;align-items:center;gap:30px;height:148px;padding:0 34px;border-radius:14px;background:#2b2520"><div style="width:84px;height:84px;border-radius:12px;background:${Y};color:${INK};display:grid;place-items:center;font-weight:900;font-stretch:122%;font-size:50px">${n}</div><div><b style="display:block;font-size:40px;line-height:1.15">${a}</b><span style="font-size:27px;color:#d8cfc2">${c}</span></div></div>`;
    await shot(post + `<div class="p">${lg}<h1>OFERTĂ ÎN<br><em>24 DE ORE</em></h1><div class="abs" style="left:72px;right:72px;top:470px;display:grid;gap:24px">${step(1, 'Trimiți poze și adresa', 'Pe WhatsApp, la 0725 176 707')}${step(2, 'Primești oferta în 24 de ore', 'Dacă e nevoie, te sunăm noi')}${step(3, 'Venim cu utilajele', 'Miniexcavator și basculantă proprii')}</div>
      <div class="tel" style="left:72px;top:1030px">${waIcon(36)}0725 176 707</div><div class="cap" style="left:540px;top:1034px;font-size:25px;line-height:37px">Scrie-ne<br>pe WhatsApp</div><div class="cap" style="left:72px;top:1260px;font-size:21px">Fără drumuri inutile</div><div class="cap" style="right:72px;top:1260px;font-size:21px">Bacău și tot județul</div></div>`, 1080, 1350, 'brand/postari/postare-3-oferta.png');
  }

  if (want('animatie')) await require('./animatie.js')({ p, load, page, s, out, spawn });
  if (want('ghid')) await require('./ghid.js')({ p, load, page, s, out, size, field, waIcon });
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
