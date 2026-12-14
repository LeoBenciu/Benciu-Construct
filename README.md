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
<form class="form reveal" id="quote" data-endpoint="https://formspree.io/f/XXXXXXX" novalidate>
```

Atenție: atașarea pozelor poate necesita un plan plătit la unele servicii. Treceți serviciul ales în politica de confidențialitate.

## 3. Fotografii

`assets/foto/pc20mr.webp` (decupată) și `assets/foto/pc20mr-lucru.jpg` sunt fotografii de prezentare Komatsu, marcate pe site cu „foto: Komatsu”. Drepturile asupra lor sunt ale Komatsu: cereți acordul dealerului sau înlocuiți-le cu poze proprii cu utilajul vostru (aceeași denumire de fișier, fundal simplu, din lateral).

Pentru basculantă: puneți o poză din lateral în `assets/foto/` și înlocuiți blocul `<div class="mimg empty" …>` din secțiunea Utilaje.


În secțiunile „Lucrări” și „Cine suntem” sunt locuri marcate pentru fotografii. Puneți doar poze făcute de voi. Salvați-le în `assets/lucrari/` (JPG, max. ~1600 px lățime) și înlocuiți fiecare bloc `<div class="ph …">…</div>` cu:

```html
<figure class="reveal"><img src="assets/lucrari/sapatura-fundatie.jpg" alt="Săpătură pentru fundație în [localitate]" loading="lazy"><figcaption>Săpătură fundație, [localitate]</figcaption></figure>
```

Păstrați clasa `wide` pe figurile care ocupă două coloane.

## 4. Publicare

Orice găzduire statică merge: GitHub Pages (Settings → Pages → Deploy from branch `main`), Netlify sau Cloudflare Pages. Apoi:

- legați domeniul;
- creați profilul **Google Business Profile** cu aceeași adresă și același telefon — contează mult pentru căutări precum „excavări [oraș]”;
- trimiteți `sitemap.xml` în Google Search Console.

## Ce nu punem pe site

Recenzii inventate, nume de clienți, ani de experiență, număr de lucrări, certificări, poze de stoc prezentate ca lucrări proprii, prețuri sau termene fixe (în afară de „ofertă în 48 de ore”).
