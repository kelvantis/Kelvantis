# KELVANTIS — DESIGN.md (de wet)

> Dit bestand is bindend. Elke component, pagina of animatie die hier niet doorheen komt, wordt niet gebouwd.
> Lees dit bestand aan het begin van élke Claude Code-sessie. Bij twijfel: kies de saaiste optie die aan deze regels voldoet.

Stijl in één zin: **neo-brutalisme op warm papier, aangedreven door een zichtbaar systeem.**
Merkessentie: geen hype, wel bewijs. De site vertelt niet dat het systeem werkt — je zíet het werken.

---

## 1. Tokens (ongewijzigd, bestaand)

```css
:root {
  /* Achtergronden (licht) */
  --paper: #F7F2E8;        /* standaard pagina-achtergrond */
  --paper-soft: #F1EADC;
  --paper-deep: #E8DFCB;
  --cream: #FDFAF3;        /* kaarten, nav, formulieren */

  /* Ink (tekst/borders) */
  --ink: #1F1814;          /* koppen, borders, schaduwen; ook dark-sectie bg */
  --ink-soft: #5A4F46;     /* bodytekst */
  --ink-faint: #8E8275;    /* subtiel, alleen decoratief */
  --rule: #DDD2BC;         /* hairlines */
  --rule-strong: #C8BCA0;

  /* Accent */
  --signal: #FF4D2E;       /* hét oranje: accenten, CTA's, accentwoorden */
  --signal-warm: #F26A3D;
  --signal-deep: #C8331C;  /* oranje TEKST op lichte bg (WCAG AA) */
  --moss: #6B7355;         /* zeldzaam secundair groen */

  /* Op donker */
  --dark: #1F1814;
  --on-dark: #FDFAF3;
  --on-dark-soft: rgba(253,250,243,0.62);

  /* Typografie */
  --font-display: 'Fraunces', Georgia, serif;           /* koppen, 500–600 */
  --font-body: 'Inter Tight', system-ui, sans-serif;    /* body 17px / lh 1.55 */
  --font-mono: 'JetBrains Mono', ui-monospace, monospace; /* labels/meta/systeem */

  /* Bouwstenen */
  --border-ink: 2px solid var(--ink);
  --shadow-hard: 4px 4px 0 var(--ink);
  --shadow-hard-sm: 3px 3px 0 var(--ink);
  --shadow-hard-lg: 6px 6px 0 var(--ink);
  --r-sm: 4px; --r-md: 8px; --r-lg: 10px; --r-pill: 999px;
  --maxw: 1280px; --pad: 48px;

  /* Beweging */
  --ease-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-stamp: cubic-bezier(0.34, 1.4, 0.64, 1);   /* overshoot: stempels */
  --ease-mech: cubic-bezier(0.7, 0, 0.2, 1);        /* mechanisch: feeds, tellers */
  --t-press: 120ms;   /* press-mechaniek */
  --t-stamp: 220ms;   /* stempel-landing */
  --t-feed: 420ms;    /* papier-doorvoer */
}
```

Fonts self-hosted (woff2, variable). **Geen Google Fonts CDN in productie** (AVG/CSP).

---

## 2. De signature-wetten

Dit zijn de enige plekken waar de site "durft". Al het andere blijft rustig.

### WET 1 — De Stempel (enige entrance-animatie)
Alles wat binnenkomt, **stempelt**. Badges, sectiekoppen, prijzen, bevestigingen, stickers.
- Beweging: `scale(1.14) → 1` + opacity `0 → 1`, duur `--t-stamp`, easing `--ease-stamp`.
- Zware elementen (koppen) zonder rotatie; stickers/badges landen met hun vaste tilt (−2° / 1.5°, afwisselend).
- Optioneel 1 frame "inktdruk": box-shadow flitst van `--shadow-hard-lg` naar `--shadow-hard`.
- **Verboden:** fade-only, slide-in van links/rechts, blur-in, zoom-out. Er bestaat maar één entrance.
- Stagger bij groepen: 70–80ms.
- **Uitzondering — teken-animaties:** een stroke-animatie die data tekent (zoals de hero-grafieklijn via `stroke-dashoffset`) is geen entrance maar het systeem dat zichtbaar werkt; die mag. Een fade die ondergeschikt is aan zo'n teken-animatie (het vlak dat onder de getekende lijn vult) mag mee, maar nooit als zelfstandige entrance van content.
- **Uitzondering — roterend hero-woord (homepage):** in de homepage-hero roteert één woord binnen een oranje pill ("Meer *[groei · klanten · omzet · zichtbaarheid · impact]* / Minder handwerk."). Dit is een bewuste, unieke signature-primitive — een letter-stagger slide/fade-loop met vloeiend meeschuivende pill-breedte — bedoeld als merk-uiting en conversie-anker boven de vouw. Het is de enige plek waar slide/fade én een doorlopende animatie zijn toegestaan; nergens anders na te bouwen. Onder `prefers-reduced-motion` staat het eerste woord statisch en loopt er niets. Implementatie: `.hero-stage`/`.pill`/`.ch` in `styles.css`, aangedreven door de `#kv-rot`-module in `js/site.js`.

### WET 3 — Fraunces spreekt, Mono antwoordt (dialoogregel)
Typografie is een gesprek tussen mens en machine:
- **Fraunces** = de mens: koppen, beloftes, verhaal. Accentwoord: `font-style: italic; color: var(--signal)` (op licht in lopende tekst: `--signal-deep`).
- **JetBrains Mono** = het systeem: labels, meta, data, statussen, timestamps, bronvermeldingen. Altijd 11–12px, uppercase, letter-spacing 0.12–0.14em (in datablokken/kaartmeta: normale case toegestaan).
- **Inter Tight** = neutrale drager (body). Nooit voor kop óf systeemtekst.
- Regel: elke sectie bevat beide stemmen. Een Fraunces-belofte zonder mono-bewijsregel eronder is onaf; een mono-datablok zonder menselijke kop is kil.

### WET 4 — De Feed (enige paginatransitie)
Pagina- en state-wissels bewegen als papier door een machine: horizontale doorvoer.
- Uitgaand: content schuift `translateX(-24px)` + fade uit; inkomend: van `translateX(32px)` naar 0. Duur `--t-feed`, easing `--ease-mech`. Implementatie: View Transitions API met klasse-fallback.
- **Verboden:** crossfade, verticale slides, scale-transities.
- Binnen een pagina geldt de feed voor tab-/stapwissels (bijv. prijzen-toggle, configurator-stappen).

### Vervallen (niet terugbouwen)
- **WET 2 — Het Bonnetje** (sessie 9, juli 2026): het bonnetje-concept (perforatierand, mono-regels met leaders, print-animatie, stempelmark) is in productie getest en volledig afgevoerd wegens leesbaarheid en begrijpelijkheid — conversie en leesbaarheid winnen van conceptueel design. Systeemoutput (prijzen, bevestigingen, cases, foutmeldingen) wordt een **gewone kaart in de bestaande huisstijl** met een mono-metaregel waar passend. Geen enkele toekomstige sessie bouwt het bonnetje terug; ook geen "bonnetje-light".
- **Ink→Signal-morph** (sessie 9, juli 2026): het teken-voor-teken omklappen van een herowoord naar mono is afgevoerd. De dialoogregel van WET 3 (Fraunces spreekt, Mono antwoordt) blijft onverkort van kracht — alleen de morph-animatie vervalt.

---

## 3. Bestaande mechanieken (blijven van kracht)

### Homepage-intro — expliciet verzoek oprichter, 5 november 2026

Een uitzondering op WET 1, WET 4 en §4.7: de vier oorspronkelijke SVG-paden van het logo slaan in vier stappen op hun plek. Het donkere scherm opent vervolgens diagonaal langs de verbindingslijn van het logo, met een versnellende zoom door het logo. Op verzoek van de oprichter aangescherpt: vier scherpe inslagen van 190 ms, met 360 ms tussen de landingen zodat iedere klap afzonderlijk voelbaar is; compressie en afzonderlijke terugslag blijven behouden. Na de vierde inslag en terugslag blijft het volledige logo 350 ms stil staan; daarna volgt dezelfde snelle zoom en split. Totale sequentie circa 2,18 seconden; de diagonale opening duurt 360 ms. De intro gebruikt hiervoor eigen versnellende easing-curves als uitzondering op §4.1. Alleen op de homepage, eenmaal per sessie; een footerknop kan de intro opnieuw afspelen. Geen geluid. Op verzoek van de oprichter geen zichtbare overslaanknop; Escape of Tab geeft direct toegang tot de website; reduced-motion en geen JavaScript geven direct de website. Directe ankerlinks slaan de intro over. Cookiebanner en hero-woordrotatie wachten tot de intro klaar is. Implementatie: `intro.css`, `js/intro.js` en de homepage-markup. De overige pagina-animaties blijven ongewijzigd.

- **Press-mechaniek** (knoppen/kaarten): hover `translate(2px,2px)` + schaduw 2px; active `translate(4px,4px)` + geen schaduw; transition `--t-press`.
- **Kaart:** paper/cream + `--border-ink` + `--shadow-hard`, radius `--r-md`.
- **Sticker:** ink-blok, cream mono-tekst uppercase, radius 3px, vaste tilt; nummers in `--signal`.
- **Live-indicatoren:** pulse-dot + mono-timestamp. Alles wat "live" heet, moet ook echt ticken (zie §5).
- **Sectieritme homepage:** paper → cream → dark → paper → signal-CTA-blok → dark footer. Sectielabels "§ 01 /".
- **Op donker:** borders/schaduwen in `--on-dark`; op het oranje CTA-blok: ondersteunende tekst in `--ink`.

---

## 4. Verboden (hard)

1. Geen ease-in-out-gezweef; alleen `--ease-soft`, `--ease-stamp`, `--ease-mech`.
2. Geen andere entrance dan de stempel; geen andere transitie dan de feed.
3. Oranje is **signaal**, geen decoratie: alleen accentwoorden, CTA's, nummers, statussen en het ene CTA-blok. Nooit grote vlakken elders, nooit oranje borders "voor de sier".
4. Geen pure-wit/pure-zwart; geen blur, glassmorphism, gradients, paars/blauw AI-look.
5. Geen borders < 2px op kaarten (hairlines `--rule` alleen als scheidingslijn).
6. Geen verzonnen cijfers, testimonials of klantnamen. Demo-data is altijd zichtbaar gelabeld `VOORBEELD` / `DEMO` in mono.
7. Geen animatie langer dan 600ms; geen animatie die interactie blokkeert. **Uitzondering:** het roterende hero-woord (WET 1) mag doorlopend animeren; het blokkeert geen interactie en respecteert `prefers-reduced-motion`.
8. Geen nieuwe kleuren, fonts of schaduwstijlen zonder wijziging van dít bestand.

> **Homepage-hero (juli 2026):** de vorige hero (badge "Geen hype · Alleen groei" + het "Live · zelf gemeten" dashboard) is vervangen door de gecentreerde hero met roterend woord. Het zelf-gemeten dashboard is echt bewijsmateriaal en kan elders op de homepage terugkeren.

---

## 5. Kwaliteitsvloer (elke PR)

- [ ] `prefers-reduced-motion: reduce`: álle beweging uit, eindstaat direct zichtbaar (stempel = gewoon zichtbaar; feed = directe wissel; tellers = eindwaarde).
- [ ] Werkt zonder JS: content zichtbaar en bruikbaar (progressive enhancement; animaties zijn opt-in via JS-klasse `.js`).
- [ ] Toetsenbord: zichtbare focusring — 2px `--signal` outline met 2px offset ("inkt-focusring"), nooit `outline: none` zonder vervanging.
- [ ] Contrast AA: oranje lopende tekst op licht = `--signal-deep`; witte tekst op `--signal` alleen voor korte knop-/koplabels.
- [ ] Responsief tot 360px; touch-targets ≥ 44px.
- [ ] "Live"-elementen ticken echt (timestamp/rotatie), anders het woord "live" niet gebruiken.
- [ ] Copy: Nederlands, je-vorm, geen hype-woorden; cijfers met bron in mono-voetnoot.
- [ ] Performance: animaties alleen `transform`/`opacity`/`clip-path`; geen layout-thrash; fonts preloaded.

---

## 6. Definition of 10/10

Een component is pas klaar als:
1. Je hem herkent als Kelvantis **zonder logo** (stempel/dialoog/feed aanwezig waar relevant);
2. Hij de kwaliteitsvloer haalt (§5, alle vinkjes);
3. Er niets aan zit dat je niet kunt verantwoorden ("Chanel-regel": haal één accessoire weg vóór oplevering);
4. Hij iets **bewijst** in plaats van beweert (demo-data gelabeld, bron vermeld, of echt live).
