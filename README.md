# Benciu Construct — site de prezentare

Landing page static (HTML, CSS, JS, fără build) pentru Benciu Construct: excavări, demolări, evacuare moloz.

```
index.html                         pagina principală
politica-de-confidentialitate.html politica GDPR
assets/style.css                   stiluri
assets/main.js                     animații, meniu, formular
assets/fonts/                      fontul Archivo, găzduit local (fără cereri către Google)
assets/favicon.svg
robots.txt, sitemap.xml
```

## 1. Completați datele

Toate locurile de completat sunt între paranteze drepte. Folosiți „Find and replace” în editor, în **toate fișierele**:

| De înlocuit | Cu ce |
|---|---|
| `[ORAȘ]`, `[JUDEȚ]` | orașul și județul (ex. `Pitești`, `Argeș`) |
| `[X]` | raza în km (ex. `40`) |
| `[LOCALITATE 1]` … `[LOCALITATE 6]` | localitățile principale din zonă |
| `[TELEFON]` | numărul, ex. `0722 123 456` (în `href="tel:…"` puneți `+40722123456`) |
| `[WHATSAPP]` | numărul în format internațional, doar cifre: `40722123456` |
| `[EMAIL]` | adresa de email |
| `[SRL/PFA]`, `[CUI]` (în subsol: `[cod]` după „Cod unic de înregistrare”), `[NR. REG. COM.]`, `[ADRESĂ]` | datele firmei |
| `[LUNA]` | luna de la care sunteți disponibili pentru constructori |
| `[MODEL]`, `[CAPACITATE]`, `[spate / trilaterală]`, `[simplă / dublă]` | basculanta |
| `[ADÂNCIME]`, `[LĂȚIMI CUPE]` | date din fișa Komatsu PC20MR a utilajului vostru |
| `[DOMENIU]` | domeniul site-ului, ex. `benciuconstruct.ro` |
| `[DATA]`, `[12]`, `[FURNIZOR …]`, `[SERVICIU FORMULARE …]` | în politica de confidențialitate |

După înlocuire, căutați `[` în fișiere ca să vedeți dacă a rămas ceva necompletat.

## 2. Formularul de ofertă

Fără configurare, formularul deschide WhatsApp cu cererea scrisă gata (pozele se atașează în WhatsApp).

Ca să primiți cererile pe email, cu poze, creați un formular la un serviciu precum [Formspree](https://formspree.io) sau [Web3Forms](https://web3forms.com) și puneți adresa primită în `index.html`:

```html
<form class="form" id="quote" data-endpoint="https://formspree.io/f/XXXXXXX" novalidate>
```

Atenție: atașarea pozelor poate necesita un plan plătit la unele servicii. Treceți serviciul ales în politica de confidențialitate.

## 3. Fotografii

`assets/foto/pc20mr-lucru.jpg` (secțiunea Utilaje) și `assets/foto/pc20mr.webp` (afișată în hero doar dacă modelul 3D nu poate porni, de exemplu într-un browser fără WebGL) sunt fotografii de prezentare Komatsu, marcate pe site cu „Foto: Komatsu”. Drepturile asupra lor sunt ale Komatsu: cereți acordul dealerului sau înlocuiți-le cu poze proprii, cu același nume de fișier.

Cu o poză proprie în secțiunea Utilaje, schimbați și textul de sub ea („același model cu al nostru. Foto: Komatsu”) și rândul din subsol „Fotografiile Komatsu PC20MR: Komatsu.”

Puneți pe site doar poze făcute de voi, cu lucrările voastre.

Excavatorul din hero este un model 3D desenat în cod (`assets/excavator3d.js`), cu biblioteca three.js (licență MIT, în `assets/vendor/three/`). Culoarea vopselei, a cabinei și a șenilelor se schimbă din primele rânduri ale fișierului, la „materials”.

## 4. Publicare

Orice găzduire statică merge: GitHub Pages (Settings → Pages → Deploy from branch `main`), Netlify sau Cloudflare Pages. Apoi:

- legați domeniul;
- creați profilul **Google Business Profile** cu aceeași adresă și același telefon — contează mult pentru căutări precum „excavări [oraș]”;
- trimiteți `sitemap.xml` în Google Search Console.

## Ce nu punem pe site

Recenzii inventate, nume de clienți, ani de experiență, număr de lucrări, certificări, poze de stoc prezentate ca lucrări proprii, prețuri sau termene fixe (în afară de „ofertă în 48 de ore”).
