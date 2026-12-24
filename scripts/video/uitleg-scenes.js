// Uitlegvideo's (motion graphics in de huisstijl, geen pratende hoofden).
// Elke scène heeft een gesproken tekst (voice-over + ondertitel) en een beeld
// in HTML met CSS-animaties. scripts/video/uitleg.js zet de animaties per
// frame stil en maakt er een MP4 van. Alle namen en bedragen in beeld zijn
// verzonnen voorbeelden, behalve officiële bedragen met een bron op de site.

const ico = (naam) => `<svg class="i"><use href="/img/iconen.svg#${naam}"/></svg>`;

// Bouwstenen
const kaart = (inhoud, extra = '') => `<div class="kaart ${extra}">${inhoud}</div>`;
const regel = (icoon, kleur, titel, sub, pil = '', vertraging = 0) =>
  `<div class="regel in" style="animation-delay:${vertraging}s"><span class="stip ${kleur}">${ico(icoon)}</span><span><b>${titel}</b><small>${sub}</small></span>${pil ? `<span class="pil ${kleur}">${pil}</span>` : ''}</div>`;

export const VIDEOS = [
  {
    id: 'toeslagen',
    titel: 'Mis je toeslag?',
    kleur: '#ffc83d',
    scenes: [
      {
        tekst: 'Veel mensen krijgen geen toeslag, terwijl ze er wel recht op hebben. Jaar na jaar.',
        film: 'A Dutch woman in her thirties sits at a kitchen table in the evening with a laptop and a small pile of paper bills, she rubs her forehead and looks worried at the bills, warm lamp light, medium shot from the side, natural candid moment.',
        stock: ['woman bill', 'stress paperwork', 'woman worried laptop', 'woman paperwork'],
        beeld: `<div class="titel"><p class="etiket in">ToeslagBuddy</p><h1 class="in" style="animation-delay:.3s">Mis je <em>geld</em> waar je recht op hebt?</h1></div>`,
      },
      {
        tekst: 'Bereken in twee minuten je zorgtoeslag, huurtoeslag, kindgebonden budget en kinderopvangtoeslag. Gratis, en zonder in te loggen.',
        beeld: `<div class="tegels">${[['zorg', 'Zorgtoeslag'], ['huis', 'Huurtoeslag'], ['familie', 'Kindgebonden budget'], ['hart', 'Kinderopvangtoeslag']].map(([i, n], k) => `<div class="tegel in" style="animation-delay:${0.3 + k * 0.3}s">${ico(i)}<b>${n}</b></div>`).join('')}</div>`,
      },
      {
        tekst: 'Binnen twee minuten zie je waar je recht op hebt. Soms is dat meer dan je dacht.',
        film: 'The same Dutch woman in her thirties types on her laptop at the kitchen table, reads the screen, then her face lights up with a relieved, genuinely happy smile, she leans back in her chair and lets out a breath of relief, medium shot from the side, natural candid moment, warm lamp light.',
        stock: ['woman laptop happy', 'woman laptop smiling', 'happy laptop', 'woman laptop success'],
        beeld: `<div class="uitkomst-pil in" style="animation-delay:1.6s">${ico('vink')}<span><small>Zorgtoeslag en huurtoeslag</small><b>+ € 1.540 per jaar</b></span></div><p class="voorbeeld in" style="animation-delay:1.8s">Voorbeeld, verzonnen bedrag</p>`,
      },
      {
        tekst: 'Je ziet ook of je moet terugbetalen. Zo pas je je voorschot op tijd aan.',
        film: 'Top-down close-up of a hand ticking boxes on a paper checklist with a pen, next to a calculator and a cup of coffee, slow rotation.',
        stock: ['paying bills calculator', 'checklist pen calculator', 'budget planning at table'],
        beeld: `<div class="twee"><div class="tekstblok"><p class="etiket in">Op tijd</p><h2 class="in" style="animation-delay:.2s">Geen <em>verrassing</em> achteraf</h2></div>
${kaart(`${regel('vink', 'groen', 'Zorgtoeslag', 'je voorschot klopt', '', 0.5)}
${regel('waarschuwing', 'rood', 'Huurtoeslag', 'voorschot te hoog: pas het aan', '', 1.0)}`)}</div>`,
      },
      {
        tekst: 'Begin op toeslagbuddy punt n l.',
        ondertitel: 'Begin op toeslagbuddy.nl',
        beeld: `<div class="slot"><span class="logo in">€</span><h2 class="in" style="animation-delay:.25s">Bereken het in <em>2 minuten</em></h2><p class="url in" style="animation-delay:.6s">toeslagbuddy.nl</p></div>`,
      },
    ],
  },
  {
    id: 'pro',
    titel: 'Mist je cliënt geld, of dreigt een terugbetaling?',
    kleur: '#1f63b5',
    kleurTekst: '#1f63b5',
    scenes: [
      {
        tekst: 'Je cliënt gaat meer verdienen, of verhuist. Klopt de toeslag dan nog? Als bewindvoerder of budgetcoach wil je dat zeker weten.',
        film: 'An office desk of a Dutch financial counsellor with stacks of client folders, a laptop and a cup of coffee, late afternoon light, slow dolly-in.',
        stock: ['office paperwork', 'office desk document', 'office folder', 'office desk'],
        beeld: `<div class="titel smal"><p class="etiket in">Voor hulpverleners</p><h1 class="in" style="animation-delay:.3s">Mist je cliënt geld, of dreigt een <em>terugbetaling</em>?</h1></div>`,
      },
      {
        tekst: 'Vul de situatie van je cliënt in. Dat gebeurt in je eigen browser, dus de gegevens blijven bij jou.',
        film: 'A professional woman at an office desk uploading a spreadsheet on her laptop, seen from the side, natural light, slow push-in.',
        stock: ['woman laptop office', 'office computer woman', 'office laptop'],
        beeld: `<div class="twee"><div class="tekstblok"><p class="etiket in">Privé</p><h2 class="in" style="animation-delay:.2s">Gegevens blijven <em>bij jou</em></h2></div>
${kaart(`<p class="kop">Controleer je cliënt</p>
${regel('gebruiker', 'blauw', 'Gezin met twee kinderen', 'Inkomen steeg naar € 47.000', '', 0.5)}
${regel('slot', 'groen', 'Controle in je eigen browser', 'Er gaat niets naar een server', '', 1.0)}`)}</div>`,
      },
      {
        tekst: 'Je ziet meteen of je cliënt geld mist, of juist te veel krijgt. En ook wat je moet doen. De notitie voor het dossier staat al klaar.',
        film: 'Close-up of hands holding a printed report with charts next to a laptop on an office desk, shallow depth of field, slow drift.',
        stock: ['report office', 'document laptop', 'business report', 'chart paper'],
        beeld: `<div class="twee"><div class="tekstblok"><p class="etiket in">De uitkomst</p><h2 class="in" style="animation-delay:.2s">Dit moet er <em>nu</em> gebeuren</h2></div>
${kaart(`${regel('waarschuwing', 'rood', 'Krijgt € 378 per maand te veel', 'Terugbetaling dreigt', 'actie', 0.5)}
${regel('taak', 'goud', 'Geef het nieuwe inkomen door', 'Binnen 4 weken', 'actie', 0.9)}
${regel('document', 'groen', 'Notitie voor het dossier', 'Klaar om te kopiëren', '', 1.3)}`)}</div>`,
      },
      {
        tekst: 'Heb je een hele lijst? Die controleer je in één keer. Gratis, op toeslagbuddy punt n l, schuine streep hulpverleners.',
        ondertitel: 'Heb je een hele lijst? Die controleer je in één keer. Gratis, op toeslagbuddy.nl/hulpverleners',
        beeld: `<div class="slot"><span class="logo in">€</span><h2 class="in" style="animation-delay:.25s"><em>Gratis</em> voor hulpverleners</h2><p class="url in" style="animation-delay:.6s">toeslagbuddy.nl/hulpverleners</p></div>`,
      },
    ],
  },
  {
    id: 'zzp',
    titel: 'Toeslagbewaker voor zzp’ers',
    kleur: '#1f63b5',
    kleurTekst: '#1f63b5',
    scenes: [
      {
        tekst: 'Heb je een eigen bedrijf? Dan schommelt je winst, en daarmee je toeslag. Een te hoog voorschot merk je pas als je moet terugbetalen.',
        film: 'A freelance designer working at a home office desk by a window with a laptop and sketches, natural daylight, slow push-in, seen from the side.',
        stock: ['freelancer laptop', 'home office man', 'man working laptop', 'man laptop home'],
        beeld: `<div class="titel smal"><p class="etiket in">Toeslagbewaker</p><h1 class="in" style="animation-delay:.3s">Wisselend inkomen, <em>zeker</em> van je toeslag</h1></div>`,
      },
      {
        tekst: 'Vul je winst tot nu toe in. Je ziet meteen of je voorschot nog klopt, en welk jaarinkomen je beter kunt opgeven.',
        film: 'Close-up of a freelancer typing numbers on a laptop next to an invoice and a calculator, warm light, shallow depth of field.',
        stock: ['laptop calculator', 'invoice laptop', 'calculator desk', 'typing laptop'],
        beeld: `<div class="twee"><div class="tekstblok"><p class="etiket in">Per maand</p><h2 class="in" style="animation-delay:.2s">Klopt je voorschot <em>nog</em>?</h2></div>
${kaart(`<p class="kop">Voorbeeld</p>
<div class="rij in" style="animation-delay:.5s"><span>Winst tot nu toe</span><b>€ 31.200</b></div>
<div class="rij in" style="animation-delay:.8s"><span>Opgegeven jaarinkomen</span><b>€ 30.000</b></div>
<div class="rij som in" style="animation-delay:1.1s"><span>Advies</span><b>Pas aan</b></div>
<p class="klein in" style="animation-delay:1.5s">${ico('info')} Verzonnen voorbeeld</p>`)}</div>`,
      },
      {
        tekst: 'Zo voorkom je een terugvordering, en houd je geen geld op de plank liggen. Probeer het gratis op toeslagbuddy punt n l.',
        ondertitel: 'Zo voorkom je een terugvordering. Probeer het gratis op toeslagbuddy.nl/zzp-toeslagen',
        beeld: `<div class="slot"><span class="logo in">€</span><h2 class="in" style="animation-delay:.25s">Geen <em>verrassing</em> achteraf</h2><p class="url in" style="animation-delay:.6s">toeslagbuddy.nl/zzp-toeslagen</p></div>`,
      },
    ],
  },
  {
    id: 'zorgtoeslag',
    titel: 'Zorgtoeslag in 1 minuut',
    kleur: '#ffc83d',
    kleurTekst: '#6f4e00',
    scenes: [
      {
        tekst: 'Heb je een zorgverzekering en een niet te hoog inkomen? Dan krijg je misschien zorgtoeslag.',
        film: 'A young man in a small Dutch apartment holding a health insurance letter and looking thoughtful, natural window light, medium shot from the side.',
        stock: ['man reading letter', 'man reading paper', 'reading mail', 'man letter'],
        beeld: `<div class="titel smal"><p class="etiket in">Zorgtoeslag</p><h1 class="in" style="animation-delay:.3s">Recht op <em>zorgtoeslag</em>?</h1></div>`,
      },
      {
        tekst: 'Vul je inkomen en je situatie in. In een minuut zie je wat je per maand krijgt, en wat je moet doen om het aan te vragen.',
        film: 'A young man sitting on a sofa using a laptop, then smiling with relief at the screen, natural light, medium shot from the side, candid moment.',
        stock: ['man laptop happy', 'man laptop smiling', 'happy laptop sofa', 'man laptop success'],
        beeld: `<div class="uitkomst-pil in" style="animation-delay:1.4s">${ico('zorg')}<span><small>Zorgtoeslag</small><b>Bereken het in 1 minuut</b></span></div>`,
      },
      {
        tekst: 'Gratis, zonder inloggen, met de bedragen van dit jaar. Op toeslagbuddy punt n l.',
        ondertitel: 'Gratis en zonder inloggen. Op toeslagbuddy.nl/zorgtoeslag-berekenen',
        beeld: `<div class="slot"><span class="logo in">€</span><h2 class="in" style="animation-delay:.25s">Bereken je <em>zorgtoeslag</em></h2><p class="url in" style="animation-delay:.6s">toeslagbuddy.nl/zorgtoeslag-berekenen</p></div>`,
      },
    ],
  },
  {
    id: 'verpleeghuis',
    titel: 'Wat kost het verpleeghuis?',
    kleur: '#d4532c',
    kleurTekst: '#a63d1a',
    scenes: [
      {
        tekst: 'Gaat je vader of moeder naar een verpleeghuis? Dan betaalt hij of zij een eigen bijdrage aan het CAK. Hoe hoog, hangt af van inkomen en vermogen.',
        film: 'An adult daughter holding her elderly mother\'s hand at a table in a bright care home lounge, faces not in focus, warm gentle light, slow push-in.',
        stock: ['elderly woman hand', 'nursing home', 'senior woman daughter', 'elderly care'],
        beeld: `<div class="titel smal"><p class="etiket in">Ouders en zorg</p><h1 class="in" style="animation-delay:.3s">Wat kost het <em>verpleeghuis</em>?</h1></div>`,
      },
      {
        tekst: 'Onze rekenhulp gebruikt de rekenmethode van het CAK. In 2026 is de lage eigen bijdrage minimaal 212 euro 60 per maand, en maximaal 1.115 euro 80.',
        ondertitel: 'Onze rekenhulp gebruikt de rekenmethode van het CAK. In 2026 is de lage eigen bijdrage minimaal € 212,60 en maximaal € 1.115,80 per maand.',
        film: 'Close-up of hands writing figures in a notebook next to a laptop at a kitchen table, warm light, shallow depth of field.',
        stock: ['writing notebook', 'budget calculator', 'calculator notebook', 'writing hand'],
        beeld: `<div class="twee"><div class="tekstblok"><p class="etiket in">2026</p><h2 class="in" style="animation-delay:.2s">Lage eigen <em>bijdrage</em></h2></div>
${kaart(`<div class="rij in" style="animation-delay:.5s"><span>Minimaal</span><b>€ 212,60</b></div>
<div class="rij in" style="animation-delay:.8s"><span>Maximaal</span><b>€ 1.115,80</b></div>
<p class="klein in" style="animation-delay:1.2s">${ico('bron')} Bron: CAK, gecontroleerd november 2026</p>`)}</div>`,
      },
      {
        tekst: 'Je ziet stap voor stap hoe het bedrag is berekend. Het CAK stelt de bijdrage uiteindelijk zelf vast. Reken het na op toeslagbuddy punt n l, schuine streep familie.',
        ondertitel: 'Je ziet stap voor stap hoe het is berekend. Het CAK stelt de bijdrage vast. Reken het na op toeslagbuddy.nl/familie',
        beeld: `<div class="slot"><span class="logo in">€</span><h2 class="in" style="animation-delay:.25s">Reken het <em>zelf</em> na</h2><p class="url in" style="animation-delay:.6s">toeslagbuddy.nl/familie</p></div>`,
      },
    ],
  },
  {
    id: 'na-overlijden',
    titel: 'Na een overlijden: wat moet er geregeld?',
    kleur: '#d4532c',
    kleurTekst: '#a63d1a',
    scenes: [
      {
        tekst: 'Als een ouder overlijdt, komt er veel tegelijk op je af. En sommige dingen hebben een termijn.',
        film: 'A quiet, sunlit Dutch living room with a vase of white flowers on the table and an empty armchair by the window, peaceful and respectful, very slow pan.',
        stock: ['white flower vase', 'flower vase window', 'white flower', 'candle flower'],
        beeld: `<div class="titel smal"><p class="etiket in">Ouders en zorg</p><h1 class="in" style="animation-delay:.3s">Na een overlijden: <em>rust</em> en overzicht</h1></div>`,
      },
      {
        tekst: 'De checklist zet alles op volgorde: van de uitvaart tot de aangifte erfbelasting. Die moet binnen twintig maanden na het overlijden.',
        ondertitel: 'De checklist zet alles op volgorde, tot en met de aangifte erfbelasting: binnen 20 maanden na het overlijden.',
        film: 'Close-up of a hand ticking items on a paper checklist with a pen at a wooden table, soft daylight, slow motion.',
        stock: ['to do list', 'writing paper pen', 'notepad pen', 'checklist paper'],
        beeld: `<div class="twee"><div class="tekstblok"><p class="etiket in">Stappenplan</p><h2 class="in" style="animation-delay:.2s">Alles op <em>volgorde</em></h2></div>
${kaart(`${['Overlijden aangeven bij de gemeente', 'Uitvaart regelen', 'Contracten opzeggen of overzetten', 'Aangifte erfbelasting: 20 maanden'].map((t, i) => `<div class="vink in" style="animation-delay:${0.5 + i * 0.4}s"><span class="${i < 2 ? 'aan' : ''}">${i < 2 ? ico('vink') : ''}</span>${t}</div>`).join('')}`, 'rustig')}</div>`,
      },
      {
        tekst: 'Vink af wat klaar is, stap voor stap. Gratis, op toeslagbuddy punt n l, schuine streep familie.',
        ondertitel: 'Vink af wat klaar is, stap voor stap. Gratis op toeslagbuddy.nl/familie',
        beeld: `<div class="slot"><span class="logo in">€</span><h2 class="in" style="animation-delay:.25s">Rustig, <em>stap voor stap</em></h2><p class="url in" style="animation-delay:.6s">toeslagbuddy.nl/familie</p></div>`,
      },
    ],
  },
];
// Vaste aanvulling op elke filmprompt (scripts/video/ai-beelden.js)
export const FILM_STIJL = 'Photorealistic live-action footage, cinematic 35mm film look, shallow depth of field, natural warm colour grading, smooth steady camera, set in the Netherlands. No on-screen text, no logos, no subtitles.';
export const NEGATIEF = 'text, letters, words, captions, subtitles, watermark, logo, brand names, government emblem, flags, police, person talking to camera, looking into the camera, plastic skin, distorted hands, extra fingers, deformed bodies, cartoon, illustration, 3d render, low quality';

// Stijl van de scènes (1280 × 720). Kleuren en lettertypen van de site.
export const STIJL = `
@font-face { font-family: Fraunces; src: url(/fonts/fraunces-latin-soft-normal.woff2) format('woff2'); font-weight: 100 900; }
@font-face { font-family: Figtree; src: url(/fonts/figtree-latin-wght-normal.woff2) format('woff2'); font-weight: 300 900; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1280px; height: 720px; overflow: hidden; }
body { background: #f0f7fd; color: #12283c; font-family: Figtree, sans-serif; position: relative; }
.decor { position: absolute; width: 640px; height: 640px; border-radius: 42% 58% 55% 45% / 48% 42% 58% 52%; right: -180px; top: -220px; background: var(--k); opacity: .14; animation: draai 30s linear both; }
.decor.twee { left: -260px; right: auto; top: auto; bottom: -340px; background: #0b7a5e; opacity: .1; }
@keyframes draai { to { transform: rotate(40deg); } }
.scene { position: absolute; inset: 0; padding: 64px 80px 120px; display: flex; align-items: center; animation: scene-in .6s cubic-bezier(.2,.8,.2,1) both; }
@keyframes scene-in { from { opacity: 0; transform: translateY(18px); } }
.in { animation: in .7s cubic-bezier(.2,.8,.2,1) both; }
@keyframes in { from { opacity: 0; transform: translateY(22px); } }
em { font-style: normal; background: linear-gradient(transparent 64%, #ffd968 64% 92%, transparent 92%); }
h1 { font-family: Fraunces, serif; font-variation-settings: 'SOFT' 100; font-weight: 560; font-size: 72px; line-height: 1.04; letter-spacing: -.025em; max-width: 900px; }
h2 { font-family: Fraunces, serif; font-variation-settings: 'SOFT' 100; font-weight: 560; font-size: 54px; line-height: 1.06; letter-spacing: -.02em; }
.etiket { font-size: 17px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--kt); margin-bottom: 18px; }
.titel { width: 100%; }
.titel.smal h1 { max-width: 600px; }
.twee { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; width: 100%; }
.tekstblok h2 { max-width: 520px; }
.kaart { background: #fff; border: 1px solid #d9e7f2; border-radius: 28px; padding: 28px; box-shadow: 0 2px 4px rgb(18 60 100 / 5%), 0 28px 60px -28px rgb(18 60 100 / 32%); animation: in .8s cubic-bezier(.2,.8,.2,1) .3s both; }
.kaart.zweef { animation: in .8s cubic-bezier(.2,.8,.2,1) .3s both, zweef 6s ease-in-out 1.1s infinite alternate; }
@keyframes zweef { to { transform: translateY(-8px); } }
.kaart .kop { font-size: 14px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: #3f5367; margin-bottom: 14px; }
.regel { display: grid; grid-template-columns: 48px 1fr auto; gap: 14px; align-items: center; padding: 12px 0; border-top: 1px solid #e3eef7; }
.regel:first-of-type { border-top: 0; }
.regel b { display: block; font-size: 19px; } .regel small { display: block; color: #3f5367; font-size: 15px; margin-top: 2px; }
.stip { width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; }
.i { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.rood { background: #fde8e6; color: #b42318; } .blauw { background: #e3f1fd; color: #1f63b5; } .groen { background: #e0f5e8; color: #1b7242; } .goud { background: #fff5d9; color: #6f4e00; }
.pil { font-size: 14px; font-weight: 700; border-radius: 99px; padding: 5px 12px; }
.avatars { display: flex; margin-top: 30px; } .avatars span { width: 62px; height: 62px; border-radius: 50%; border: 4px solid #f0f7fd; margin-right: -14px; color: #fff; font-weight: 800; font-size: 24px; display: grid; place-items: center; }
.stapel { position: absolute; right: 90px; top: 190px; width: 360px; height: 380px; }
.brief { position: absolute; inset: 0 0 auto 0; height: 220px; background: #fff; border: 1px solid #d9e7f2; border-radius: 18px; padding: 24px; transform: rotate(var(--r)); box-shadow: 0 20px 40px -24px rgb(18 60 100 / 40%); }
.brief b { display: block; font-size: 22px; margin: 10px 0 18px; } .brief .i { color: #d4532c; width: 32px; height: 32px; }
.brief i { display: block; height: 10px; border-radius: 6px; background: #e3eef7; margin-bottom: 12px; } .brief i.kort { width: 60%; }
.val { animation: val .7s cubic-bezier(.2,.8,.2,1) both; }
@keyframes val { from { opacity: 0; transform: translateY(-120px) rotate(calc(var(--r) * 3)); } }
.papier { background: #fff; border: 1px solid #d9e7f2; border-radius: 18px; padding: 30px; font-size: 20px; line-height: 1.5; box-shadow: 0 20px 40px -24px rgb(18 60 100 / 40%); }
.papier p { margin-top: 10px; } .papier .i { color: #d4532c; width: 34px; height: 34px; }
mark { background: #fff5d9; color: inherit; border-radius: 4px; padding: 0 4px; }
.lak { text-decoration: none; background: #12283c; color: #12283c; border-radius: 4px; letter-spacing: .1em; }
.knop { margin-top: 18px; display: inline-flex; gap: 10px; align-items: center; background: #0b7a5e; color: #fff; font-weight: 700; font-size: 19px; border-radius: 99px; padding: 14px 24px; }
.knop .i { width: 22px; height: 22px; }
.rij { display: flex; justify-content: space-between; align-items: baseline; padding: 13px 0; border-top: 1px solid #e3eef7; font-size: 20px; }
.rij small { display: block; color: #3f5367; font-size: 14px; } .rij.som { border-top: 2px solid #12283c; font-weight: 800; }
.rij b.groen { background: none; }
.vink { display: flex; align-items: center; gap: 14px; font-size: 21px; padding: 11px 0; }
.vink span { width: 32px; height: 32px; border-radius: 10px; border: 2px solid #a3b7c9; display: grid; place-items: center; }
.vink span.aan { background: #0b7a5e; border-color: #0b7a5e; color: #fff; } .vink .i { width: 20px; height: 20px; stroke-width: 2.6; }
.slot { width: 100%; text-align: center; display: flex; flex-direction: column; align-items: center; }
.slot .logo { width: 88px; height: 88px; border-radius: 26px; background: #0b7a5e; color: #fff; font-weight: 800; font-size: 50px; display: grid; place-items: center; margin-bottom: 28px; }
.slot h2 { font-size: 64px; } .url { font-size: 30px; font-weight: 700; color: #0b7a5e; margin-top: 18px; }
.slot ul { list-style: none; padding: 0; display: flex; gap: 14px; margin-top: 30px; }
.slot li { display: flex; gap: 8px; align-items: center; font-size: 19px; font-weight: 600; border: 1.5px solid #d9e7f2; background: #fff; border-radius: 99px; padding: 10px 18px; }
.slot li .i { width: 22px; height: 22px; color: #0b7a5e; }
.sticker { display: inline-flex; gap: 18px; align-items: center; margin-top: 40px; background: #fff; border: 1px solid #d9e7f2; border-radius: 22px; padding: 18px 26px; font-size: 34px; }
.sticker s { color: #3f5367; } .sticker b { font-size: 44px; } .sticker span { background: #b42318; color: #fff; font-weight: 800; border-radius: 12px; padding: 4px 12px; }
.grafiek { width: 100%; height: auto; }
.grafiek .lijn { fill: none; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 900; animation: teken 2.4s ease-out .6s both; }
.grafiek .lijn.a { stroke: #7a3f8f; } .grafiek .lijn.b { stroke: #d4532c; animation-delay: 1s; }
@keyframes teken { from { stroke-dashoffset: 900; } to { stroke-dashoffset: 0; } }
.grafiek .gangbaar { stroke: #0b7a5e; stroke-width: 3; stroke-dasharray: 10 8; }
.grafiek .piek { stroke: #b42318; stroke-width: 2; stroke-dasharray: 4 6; animation: in .5s 2.6s both; }
.grafiek .lab { font: 700 18px Figtree, sans-serif; fill: #0b7a5e; } .grafiek .lab.rood { fill: #b42318; animation: in .5s 2.8s both; }
.klein { font-size: 15px; color: #3f5367; margin-top: 14px; display: flex; gap: 8px; align-items: center; } .klein .i { width: 18px; height: 18px; }
.tegels { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; width: 100%; }
.tegel { background: #fff; border: 1px solid #d9e7f2; border-radius: 24px; padding: 30px 24px; box-shadow: 0 20px 40px -24px rgb(18 60 100 / 30%); }
.tegel .i { width: 44px; height: 44px; color: #0b7a5e; } .tegel b { display: block; font-size: 24px; margin-top: 18px; line-height: 1.15; }
.ondertitel { position: absolute; left: 50%; bottom: 34px; transform: translateX(-50%); max-width: 1040px; text-align: center; background: rgb(20 33 30 / 88%); color: #fff; font-size: 25px; line-height: 1.35; font-weight: 600; border-radius: 14px; padding: 10px 20px; }
.merk { position: absolute; left: 80px; top: 34px; display: flex; gap: 10px; align-items: center; font-family: Fraunces, serif; font-size: 22px; font-weight: 600; }
.merk span { width: 34px; height: 34px; border-radius: 10px; background: #0b7a5e; color: #fff; font-family: Figtree, sans-serif; font-weight: 800; display: grid; place-items: center; font-size: 19px; position: relative; }
.merk span::after { content: ''; position: absolute; right: -4px; top: -4px; width: 12px; height: 12px; border-radius: 50%; background: #ffc83d; border: 2px solid #fff; }
`;

// Filmmodus: een filmbeeld eronder. Achtergrond doorzichtig, donkere tekst op
// een lichte verloop-laag, net als de lichte huisstijl van de site.
export const STIJL_FILM = `
body.film { background: transparent; color: #12283c; }
body.film .decor { display: none; }
body.film .scrim { position: absolute; inset: 0; background: linear-gradient(90deg, rgb(240 247 253 / 97%) 0%, rgb(240 247 253 / 92%) 38%, rgb(240 247 253 / 45%) 58%, rgb(240 247 253 / 0%) 78%); }
body.film h1, body.film h2, body.film .tekstblok, body.film .titel { color: #12283c; }
body.film .etiket { color: #075a45; }
body.film .merk { color: #12283c; }
body.film .avatars span { border-color: rgb(255 255 255 / 85%); }
body.film .sticker, body.film .kaart, body.film .papier, body.film .tegel, body.film .brief { color: #12283c; }
body.film .ondertitel { background: rgb(13 40 60 / 84%); }
body.film .ai-label:not(:empty) { display: block; }
.ai-label { display: none; position: absolute; right: 28px; top: 34px; font-size: 13px; font-weight: 700; letter-spacing: .06em; color: rgb(255 255 255 / 88%); background: rgb(0 0 0 / 38%); border-radius: 99px; padding: 6px 12px; }
body:not(.film) .scrim { display: none; }
.uitkomst-pil { position: absolute; left: 80px; bottom: 150px; display: flex; gap: 14px; align-items: center; background: #fff; color: #12283c; border-radius: 22px; padding: 16px 22px; box-shadow: 0 24px 50px -20px rgb(0 0 0 / 50%); }
.uitkomst-pil .i { width: 34px; height: 34px; color: #1b7242; background: #e0f5e8; border-radius: 12px; padding: 6px; }
.uitkomst-pil small { display: block; color: #3f5367; font-size: 15px; } .uitkomst-pil b { font-size: 30px; }
.voorbeeld { position: absolute; left: 82px; bottom: 124px; font-size: 13px; color: #3f5367; }
`;

// Verticale opmaak (9:16) voor Instagram Reels en TikTok: dezelfde scènes,
// andere schikking. De pagina is 720 × 1280 CSS-pixels en wordt met
// schaal 1,5 vastgelegd: 1080 × 1920 beeldpunten, scherpe letters.
// Veilige zones: bovenaan ruimte voor het merk, onderaan (±380 px) en
// rechts (±110 px) zitten de knoppen en het bijschrift van de app; daar staat
// geen tekst. Ondertitels staan erboven. In filmscènes staat de clip in volle
// breedte bovenin (geen uitvergroot middenstuk) met een vervaagde kopie als
// achtergrond; de tekst staat eronder.
// Staat los van STIJL zodat de liggende video's hier niet door veranderen
// (hun vingerafdruk blijft gelijk en ze worden niet opnieuw gemaakt).
export const STIJL_VERTICAAL = `
html.verticaal, html.verticaal body { width: 720px; height: 1280px; }
.verticaal .decor { width: 560px; height: 560px; right: -220px; top: -160px; }
.verticaal .decor.twee { left: -260px; right: auto; top: auto; bottom: -200px; }
.verticaal .merk { left: 48px; top: 52px; font-size: 26px; }
.verticaal .merk span { width: 40px; height: 40px; font-size: 22px; }
.verticaal .ai-label { right: 48px; top: 58px; max-width: 360px; font-size: 14px; text-align: right; }
.verticaal .scene { padding: 140px 72px 430px 48px; flex-direction: column; justify-content: center; align-items: stretch; }
.verticaal em { padding-right: .07em; }
.verticaal h1 { font-size: 66px; max-width: none; }
.verticaal h2 { font-size: 54px; }
.verticaal .etiket { font-size: 19px; }
.verticaal .titel.smal h1, .verticaal .tekstblok h2 { max-width: none; }
.verticaal .twee { grid-template-columns: 1fr; gap: 34px; align-items: stretch; }
.verticaal .kaart { padding: 26px 26px; border-radius: 26px; }
.verticaal .kaart .kop { font-size: 16px; }
.verticaal .regel { grid-template-columns: 52px 1fr auto; padding: 13px 0; }
.verticaal .regel b { font-size: 23px; } .verticaal .regel small { font-size: 18px; }
.verticaal .stip { width: 52px; height: 52px; }
.verticaal .pil { font-size: 16px; }
.verticaal .rij { font-size: 24px; } .verticaal .rij small { font-size: 17px; }
.verticaal .vink { font-size: 24px; }
.verticaal .klein { font-size: 17px; }
.verticaal .knop { font-size: 22px; }
.verticaal .papier { font-size: 21px; padding: 26px; }
.verticaal .avatars { margin-top: 22px; }
.verticaal .stapel { position: relative; right: auto; top: auto; width: 340px; height: 250px; margin: 70px auto 0; flex: none; }
.verticaal .brief { height: 200px; }
.verticaal .tegels { grid-template-columns: 1fr 1fr; gap: 18px; }
.verticaal .tegel { padding: 26px 22px; } .verticaal .tegel b { font-size: 24px; }
.verticaal .slot h2 { font-size: 58px; } .verticaal .url { font-size: 28px; overflow-wrap: anywhere; }
.verticaal .slot ul { flex-direction: column; align-items: center; gap: 12px; }
.verticaal .slot li { font-size: 22px; }
.verticaal .sticker { font-size: 30px; } .verticaal .sticker b { font-size: 40px; }
.verticaal .uitkomst-pil { left: 48px; right: 72px; bottom: 470px; }
.verticaal .uitkomst-pil b { font-size: 30px; }
.verticaal .voorbeeld { left: 50px; bottom: 440px; font-size: 15px; }
.verticaal .ondertitel { left: 48px; right: 72px; bottom: 250px; transform: none; width: fit-content; max-width: none; margin: 0 auto; font-size: 31px; line-height: 1.32; padding: 12px 20px; }
.verticaal body.film .scene { justify-content: flex-end; padding-top: 420px; }
.verticaal body.film .scrim { background: linear-gradient(180deg, rgb(240 247 253 / 78%) 0%, rgb(240 247 253 / 0%) 13%, rgb(240 247 253 / 0%) 30%, rgb(240 247 253 / 93%) 43%, rgb(240 247 253 / 97%) 100%); }
`;

// Ondertitel in stukjes van maximaal ~90 tekens (of `max`), verdeeld over de
// duur van de scène. De verticale video's gebruiken kortere stukjes.
export function ondertitels(tekst, duur, { max = 90 } = {}) {
  // Zinnen splitsen na . ! ? gevolgd door een spatie (niet in 'toeslagbuddy.nl');
  // korte zinnen samen in één regel als dat past
  const zinnen = [];
  for (const z of tekst.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean)) {
    const vorige = zinnen.at(-1);
    if (vorige && (vorige.length < 28 || z.length < 24) && vorige.length + z.length < max - 12) zinnen[zinnen.length - 1] = `${vorige} ${z}`;
    else zinnen.push(z);
  }
  const stukken = [];
  for (const z of zinnen) {
    if (z.length <= max) { stukken.push(z); continue; }
    // Lange zin: in gelijke delen, bij voorkeur na een komma
    const delen = Math.ceil(z.length / (max - 10));
    const doel = z.length / delen;
    const woorden = z.split(' ');
    let huidig = '';
    let gemaakt = 0;
    for (const w of woorden) {
      const nieuw = (huidig + ' ' + w).trim();
      const vol = huidig.length >= doel * 0.75 && (/,$/.test(huidig) || nieuw.length > doel * 1.1);
      if (vol && gemaakt < delen - 1) { stukken.push(huidig); gemaakt++; huidig = w; } else huidig = nieuw;
    }
    if (huidig) stukken.push(huidig);
  }
  const totaal = stukken.reduce((s, x) => s + x.length, 0);
  let t = 0;
  return stukken.map((x) => {
    const d = (x.length / totaal) * duur;
    const r = { van: t, tot: t + d, tekst: x };
    t += d;
    return r;
  });
}

// Geschatte duur zonder stem: rustig spreektempo plus een pauze
export const schatDuur = (tekst) => Math.max(3.5, tekst.split(/\s+/).length / 2.5 + 1.2);
