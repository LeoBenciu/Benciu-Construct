# Benciu Construct — site de prezentare

Landing page static (HTML, CSS, JS, fără build) pentru Benciu Construct: excavări, demolări, evacuare moloz.

```
index.html                         pagina principală
politica-de-confidentialitate.html politica GDPR
assets/site.css                    stiluri
assets/main.js                     cererea, calculul de pământ, pozele mărite, formularul
assets/fonts/archivo-ro*.woff2     fontul Archivo, găzduit local (fără cereri către Google)
assets/favicon.svg                 simbolul siglei, desenat pentru mărimi mici
brand/                             sigla, copertele, postările și ghidul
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

Cererile ajung pe email, cu poze, prin [FormSubmit](https://formsubmit.co) (adresa e în `data-endpoint`, în `index.html`). După publicare, trimiteți o cerere de probă și apăsați linkul de activare primit pe email. Dacă goliți `data-endpoint`, formularul deschide WhatsApp cu cererea scrisă gata.

Pozele sunt micșorate pe telefonul clientului înainte de trimitere (cel mult 1600 px), ca să încapă în email. Se trimit cel mult 8.

## 3. Cererea care se scrie singură

Tot ce alege clientul pe pagină (tipul lucrării, serviciile, pozele cu „+”, localitatea de pe hartă, dimensiunile săpăturii) intră într-un singur mesaj, folosit de toate butoanele de WhatsApp și de formular.

Calculul de pământ e în `assets/main.js`: lungime × lățime × adâncime, `T_M3` = 1,7 t pe m³, `T_TRUCK` = 3,5 t sarcină utilă pe drum, `MAX` = 2,7 m. Dacă schimbați utilajul sau basculanta, schimbați aici și în textul din `index.html`.

## 4. Fotografii

Pozele de pe pagină sunt în `assets/foto/lucrari/`. Secțiunea le prezintă ca lucrări ale echipei, deci puneți aici doar poze cu lucrările voastre. De confirmat: casa din cărămidă cu lucarnă (`casa-acoperis.webp`, `casa-decupata.webp`). Ca să schimbați una, păstrați același nume de fișier.

Fiecare poză are și o variantă mică, pentru telefon, cu `-mic` la sfârșit (760 px lățime). Schimbați-le pe amândouă. Casa de la începutul paginii e `casa-decupata.webp` (și `casa-decupata-mobil.webp`): poza `casa-acoperis.webp`, cu fundalul decupat.

În secțiunea „De la șanț la casă”, ce ați construit stă deasupra liniei terenului, iar ce ați săpat, turnat sau demolat stă sub ea. Pozele sunt de la lucrări diferite și pagina o spune.

Conturul județului de pe hartă vine din [@svg-maps/romania](https://www.npmjs.com/package/@svg-maps/romania), licență CC BY 4.0.

## 5. Publicare

Orice găzduire statică merge: GitHub Pages (Settings → Pages → Deploy from branch `main`), Netlify sau Cloudflare Pages. Apoi:

- legați domeniul;
- creați profilul **Google Business Profile** cu aceeași adresă și același telefon — contează mult pentru căutări precum „excavări [oraș]”;
- trimiteți `sitemap.xml` în Google Search Console.

## 6. Sigla

B-ul stă pe linia terenului. Deasupra ei, golul din literă e o casă. Sub ea, aceeași formă întoarsă e groapa săpată. Regulile sunt în `brand/benciu-ghid-sigla.pdf`.

| Pentru | Fișier |
|---|---|
| Tipografie, autocolant, banner | `brand/vectori/` (PDF și SVG, se măresc oricât) |
| Poza de profil (Facebook, Google, WhatsApp) | `brand/benciu-poza-profil.png` |
| Coperte | `brand/benciu-coperta-*.png` |
| Facturi, contracte, documente | `brand/benciu-logo-transparent.png` |
| Video, story, reel | `brand/animatie/` |

Toate se fac din nou cu `node brand/sursa/genereaza.js` (cere Playwright, iar pentru animație ffmpeg). Forma literelor și culorile sunt în `brand/sursa/sigla.js`. În `index.html` și în pagina de confidențialitate sigla e scrisă direct în cod, deci acolo se schimbă separat.

## Ce nu punem pe site

Recenzii inventate, nume de clienți, ani de experiență, număr de lucrări, certificări, poze de stoc prezentate ca lucrări proprii, prețuri sau termene fixe (în afară de „ofertă în 24 de ore”).
