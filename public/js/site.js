// Scripts voor elke pagina: mobiel menu, voorlezen en meten van partnerklikken.
import { lokaleStem, bijStemmen } from './stem.js';
import { CONFIG } from './config.js';

// Los geladen: een adblocker die de teller tegenhoudt, mag de rest van de site nooit stilleggen
import('./teller.js').then((t) => t.startTeller({ url: CONFIG.supabaseUrl, sleutel: CONFIG.supabaseAnonKey })).catch(() => {});

// Meldingen met een laatste dag (data-tot="2026-12-31") verdwijnen de dag erna, ook als de site die ochtend nog niet opnieuw is gebouwd
const vandaag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
document.querySelectorAll('[data-tot]').forEach((e) => { if (e.dataset.tot < vandaag) e.hidden = true; });

// Wachtrij voor Plausible-events tot het script geladen is (voorheen inline)
window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };

// Advertentieblokken vullen, alleen onze eigen lege blokken. AdSense zet zelf ook een verborgen <ins> op de
// pagina en geeft dan een fout; die mag de rest van dit script (menu, foto's, Helder) nooit stilleggen.
document.querySelectorAll('.advertentie ins.adsbygoogle:not([data-adsbygoogle-status])').forEach(() => {
  try {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  } catch {
    /* geen advertentie: de pagina werkt gewoon door */
  }
});

// Donkere weergave: alleen als de bezoeker dat zelf kiest (thema.js past het toe)
document.querySelectorAll('.thema-knop').forEach((k) => {
  const html = document.documentElement;
  k.setAttribute('aria-pressed', String(html.dataset.thema === 'donker'));
  k.addEventListener('click', () => {
    const donker = html.dataset.thema !== 'donker';
    if (donker) html.dataset.thema = 'donker';
    else delete html.dataset.thema;
    k.setAttribute('aria-pressed', String(donker));
    try {
      localStorage.setItem('tb-thema', donker ? 'donker' : 'licht');
    } catch {
      /* opslag uit */
    }
  });
});

// Groter lezen: grotere letters op de hele site, onthouden op dit apparaat
const groterKnoppen = [...document.querySelectorAll('.groter-knop')];
const zetGroot = (aan) => {
  document.documentElement.classList.toggle('groot', aan);
  groterKnoppen.forEach((k) => k.setAttribute('aria-pressed', String(aan)));
};
try {
  zetGroot(localStorage.getItem('tb-groot') === '1');
} catch {
  /* opslag uit */
}
groterKnoppen.forEach((k) => k.addEventListener('click', () => {
  const aan = !document.documentElement.classList.contains('groot');
  zetGroot(aan);
  try {
    localStorage.setItem('tb-groot', aan ? '1' : '0');
  } catch {
    /* opslag uit */
  }
}));

// Verhuisde onderdelen (december 2026): een oud adres dat niet meer bestaat,
// gaat vanaf de 404-pagina naar de pagina die ervoor in de plaats kwam.
if (document.querySelector('[data-niet-gevonden]')) {
  const pad = location.pathname;
  const naar = pad.startsWith('/deals/') ? '/besparen/' : /^\/(en\/)?pro\//.test(pad) ? '/hulpverleners/' : pad.startsWith('/familie/') ? '/familie/' : '';
  if (naar) location.replace(naar);
}

// Eerder een uitslag gehad? Dan ben je op elke pagina met één tik terug bij je overzicht
try {
  if (document.documentElement.lang === 'nl' && !document.querySelector('[data-radar]') && (sessionStorage.getItem('tb-radar-bezig') || localStorage.getItem('toeslagbuddy-radar-v1'))) import('./overzicht.js').then((m) => m.zetBalk()).catch(() => {});
} catch { /* opslag uit: dan is er ook geen overzicht */ }

// Van Helder naar de ToeslagenRadar: antwoorden gaan mee na een klik, alleen op
// dit apparaat (sessionStorage); de Radar wist ze zodra hij ze heeft gelezen.
document.addEventListener('click', (e) => {
  const mee = e.target.closest?.('[data-radar-mee]');
  if (!mee) return;
  try { sessionStorage.setItem('tb-radar-mee', mee.dataset.radarMee); } catch { /* opslag uit */ }
});

// Sectiemenu: het onderdeel waar je bent staat altijd volledig in beeld
const plekInMenu = document.querySelector('nav.sub [aria-current]');
if (plekInMenu) {
  const rij = plekInMenu.parentElement;
  const midden = (el) => { rij.scrollLeft = el.offsetLeft - (rij.clientWidth - el.offsetWidth) / 2; };
  if (plekInMenu.offsetLeft + plekInMenu.offsetWidth > rij.clientWidth - 60) midden(plekInMenu);
  rij.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) midden(e.target); }); // met Tab: niet half achter de rand
}

// Mobiel menu
const knop = document.querySelector('.menu-knop');
const menu = document.getElementById('hoofdmenu');
if (knop && menu) {
  const zetMenu = (open) => {
    knop.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('open', open);
  };
  const isOpen = () => knop.getAttribute('aria-expanded') === 'true';
  knop.addEventListener('click', () => zetMenu(!isOpen()));
  // Met het toetsenbord: Escape sluit het menu, en het gaat dicht als je er voorbij bent (het ligt over de pagina)
  const kop = knop.closest('header');
  kop.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { zetMenu(false); knop.focus(); } });
  kop.addEventListener('focusout', (e) => { if (isOpen() && e.relatedTarget && !kop.contains(e.relatedTarget)) zetMenu(false); });
}

// Voorlezen (Web Speech API) – helpt mensen die moeite hebben met lezen.
// Alleen met een stem op het apparaat zelf; anders blijft de knop verborgen.
// Taal uit <html lang>; de knopteksten staan in de pagina (data-stop).
const lees = document.querySelector('.voorlees');
if (lees) {
  const spraak = document.documentElement.lang === 'en' ? 'en-GB' : 'nl-NL';
  const leesTekst = lees.textContent;
  const stopTekst = lees.dataset.stop || leesTekst;
  bijStemmen(() => {
    lees.hidden = !lokaleStem(spraak);
  });
  lees.addEventListener('click', () => {
    if (speechSynthesis.speaking) {
      speechSynthesis.cancel();
      lees.setAttribute('aria-pressed', 'false');
      lees.textContent = leesTekst;
      return;
    }
    const stem = lokaleStem(spraak);
    if (!stem) {
      lees.hidden = true;
      return;
    }
    const delen = [...document.querySelectorAll('main h1, main .intro, main .uitkomst, main .inhoud > h2, main .inhoud > p, main .inhoud > ul li')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => el.innerText.trim())
      .filter(Boolean);
    const u = new SpeechSynthesisUtterance(delen.join('. '));
    u.lang = spraak;
    u.rate = 0.95;
    u.voice = stem;
    u.onend = () => {
      lees.setAttribute('aria-pressed', 'false');
      lees.textContent = leesTekst;
    };
    speechSynthesis.speak(u);
    lees.setAttribute('aria-pressed', 'true');
    lees.textContent = stopTekst;
  });
}

// Partnerklikken meten (Plausible / GoatCounter), zonder cookies
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[rel~="sponsored"], a[data-partner-intern]');
  if (!a) return;
  const blok = a.closest('[data-partner]');
  const naam = (blok?.dataset.partner || a.hostname).trim();
  const plek = blok?.dataset.plek || 'pagina';
  try {
    if (window.plausible) window.plausible('Partnerklik', { props: { partner: naam, plek, pagina: location.pathname } });
    // Per partner, plek en pagina: zo zien we welke plek het best werkt
    if (window.goatcounter?.count) window.goatcounter.count({ path: `partner-${naam}-${plek}${location.pathname.replace(/\/$/, '').replace(/\//g, '-')}`, title: `Partnerklik ${naam}`, event: true });
  } catch {
    /* meten mag de link nooit blokkeren */
  }
});

// Welkomstvideo van Buddy op de homepage
const intro = document.querySelector('[data-intro]');
if (intro) import('./persona.js').then((m) => m.introSpeler(intro));

// Filter op de pagina met alle regelingen
const lijst = document.querySelector('[data-filter-lijst]');
if (lijst) {
  const zoek = document.querySelector('[data-filter-zoek]');
  const teller = document.querySelector('[data-filter-teller]');
  let groep = 'alle';
  const pas = () => {
    const q = (zoek.value || '').trim().toLowerCase();
    let n = 0;
    lijst.querySelectorAll('.regeling').forEach((el) => {
      const ok = (groep === 'alle' || el.dataset.doelgroepen.split(' ').includes(groep)) && (!q || el.dataset.zoek.includes(q));
      el.hidden = !ok;
      if (ok) n++;
    });
    teller.textContent = n;
  };
  document.querySelectorAll('[data-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      groep = b.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      pas();
    }),
  );
  zoek.addEventListener('input', pas);
}

// Chat met Helder: knop rechtsonder op elke pagina (niet waar Helder al groot op de pagina staat)
const VERSIE = new URL(import.meta.url).searchParams.get('v') || '';
// Wat Helder op deze pagina als eerste aanbiedt: [pad, zin in het ballonnetje, doel]
const HELDER_TIP = [
  [/brief|bezwaar|terugbetalen/, 'Brief gekregen? Ik zeg wat je moet doen en vóór wanneer.', 'brief'],
  [/warmterekening|noodfonds|laag-inkomen/, 'Lukt betalen niet? Ik zoek samen met je uit wat kan.', 'betalen'],
  [/hoger-inkomen|verhuizen|toeslagpartner|alleenstaande|toetsingsinkomen/, 'Verandert er iets? Ik reken uit wat dat met je toeslag doet.', 'verandert'],
  [/gemeente|subsidie/, 'Geef me je postcode, dan zoek ik de hulp van je gemeente.', 'gemeente'],
  [/besparen|verzekering|abonnementen|eigen-risico|salderen|laadpaal/, 'Zal ik helpen om je vaste lasten te verlagen?', 'lager'],
  [/toeslag|budget|kinderbijslag|kansen|regelingen|inkomensgrens|vermogensgrens/, 'Zal ik uitzoeken waar je recht op hebt? Je krijgt een paar korte vragen.', 'recht'],
].find(([re]) => re.test(location.pathname));
if (document.documentElement.lang === 'nl' && !document.querySelector('[data-vraagbaak]:not([data-compact])') && !location.pathname.startsWith('/beheer/') && !document.body.classList.contains('zonder-chat')) {
  const chatKnop = document.createElement('button');
  chatKnop.type = 'button';
  chatKnop.className = 'chat-knop';
  chatKnop.setAttribute('aria-haspopup', 'dialog');
  chatKnop.setAttribute('aria-expanded', 'false');
  chatKnop.setAttribute('aria-controls', 'chat-paneel');
  chatKnop.innerHTML = '<img src="/img/helder.svg" alt="" width="40" height="40"><span>Vraag het Helder</span>';
  document.body.append(chatKnop);
  // Na een stukje scrollen alleen het gezicht: de knop mag niet over de tekst heen staan
  const krapte = document.querySelector('.hero-check') || window.matchMedia('(max-width: 700px)').matches; // daar zou hij over de vragen heen staan
  let voorgesteld = !!krapte;   // na vijf tellen weet je dat hij er is
  const krimp = () => chatKnop.classList.toggle('klein', voorgesteld || window.scrollY > 240);
  setTimeout(() => { voorgesteld = true; krimp(); }, 5000);
  window.addEventListener('scroll', krimp, { passive: true });
  krimp();
  let bezig = false;
  let tip = null;
  // De knop en het ballonnetje liggen nooit over een vraag, veld, knop of antwoord: ligt er zoiets
  // onder, dan schuift de knop als smal lipje naar de rand (naast de kaarten) en wacht het ballonnetje.
  const KNOPPEN = 'a, button, label, summary, legend, input, select, textarea';
  const NODIG = `${KNOPPEN}, main :is(form, table, fieldset, [aria-live], .uitkomst, .rd, [data-radar-uit], .bu-app, .bm-app, [data-mijn-buddy]) *`;
  const botst = (b, h, rechts, onder, wat = NODIG) => {
    const W = document.documentElement.clientWidth, H = window.innerHeight;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      const el = document.elementsFromPoint(W - rechts - 1 - ((b - 2) * i) / 4, H - onder - 1 - ((h - 2) * j) / 4).find((x) => !chatKnop.contains(x) && !tip?.contains(x));
      if (el?.matches(wat) || el?.closest(KNOPPEN)) return true;
    }
    return false;
  };
  const wijk = () => {
    const rand = window.matchMedia('(max-width: 600px)').matches ? 12 : 20;
    chatKnop.classList.remove('rand');
    chatKnop.style.bottom = '';
    const lipje = botst(chatKnop.offsetWidth, chatKnop.offsetHeight, rand, rand);
    chatKnop.classList.toggle('rand', lipje);
    // Loopt een link door tot de kantlijn, dan staat het lipje een regel hoger
    const plek = lipje && [0, 30, 60, 90, 120, 150].find((y) => !botst(34, 48, 0, rand + y, KNOPPEN));
    if (plek) chatKnop.style.bottom = `${rand + plek}px`;
    if (tip) tip.hidden = botst(Math.min(300, window.innerWidth - 40), 90, rand, rand + 64);
  };
  let straks;
  const kijk = () => { clearTimeout(straks); straks = setTimeout(wijk, 120); };
  for (const e of ['scroll', 'resize', 'load']) window.addEventListener(e, kijk, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(kijk).observe(document.body);
  wijk();
  const wegMetTip = () => {
    tip?.remove();
    tip = null;
    try { sessionStorage.setItem('tb-helder-tip', '1'); } catch { /* opslag uit */ }
  };
  const chat = async (opties = {}) => {
    if (bezig) return;
    bezig = true;
    const terug = tip?.contains(document.activeElement) ? chatKnop : document.activeElement; // daar ga je na sluiten verder
    wegMetTip();
    try {
      const { wissel } = await import(`./chat.js?v=${VERSIE}`);
      await wissel(chatKnop, { doel: HELDER_TIP?.[2] || 'recht', terug, ...opties });
    } finally {
      bezig = false;
    }
  };
  chatKnop.addEventListener('click', () => chat());
  // Links naar Helder op logische plekken (onder veelgestelde vragen, bij een uitkomst,
  // op de contactpagina): openen het gesprek hier; zonder JavaScript gaan ze naar /vraag/
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-helder]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    chat(a.dataset.helder ? { doel: a.dataset.helder, begin: true } : { blijf: true });
  });
  // Eén keer per bezoek een klein ballonnetje met wat Helder hier voor je kan doen
  let gezien = !HELDER_TIP;
  try { gezien ||= sessionStorage.getItem('tb-helder-tip') === '1'; } catch { /* opslag uit */ }
  if (!gezien) {
    setTimeout(() => {
      if (bezig || document.documentElement.classList.contains('chat-open') || document.activeElement?.matches('input, select, textarea')) return;
      tip = document.createElement('div');
      tip.className = 'chat-tip';
      tip.innerHTML = `<button type="button" class="chat-tip-tekst">${HELDER_TIP[1]}</button><button type="button" class="chat-tip-weg" aria-label="Sluit deze tip"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="m6 6 12 12M18 6 6 18"/></svg></button>`;
      tip.querySelector('.chat-tip-tekst').addEventListener('click', () => chat({ begin: true }));
      tip.querySelector('.chat-tip-weg').addEventListener('click', wegMetTip);
      chatKnop.before(tip);
      wijk();
    }, 9000);
  }
}

// WordPress-plugin gedownload (alleen het aantal)
document.querySelectorAll('[data-plugin]').forEach((a) => a.addEventListener('click', () => window.goatcounter?.count?.({ path: 'plugin-gedownload', title: 'WordPress-plugin', event: true })));
// Kopieerknoppen: <button data-kopieer-van="id"> kopieert de tekst van dat element
document.addEventListener('click', (e) => {
  const knop = e.target.closest('[data-kopieer-van]');
  if (!knop) return;
  const bron = document.getElementById(knop.dataset.kopieerVan);
  if (!bron) return;
  // Neemt een organisatie de code van de rekenhulp mee? (alleen dat het gebeurt)
  if (bron.textContent.includes('/widget/')) window.goatcounter?.count?.({ path: 'code-gekopieerd', title: 'Code rekenhulp', event: true });
  const klaar = () => {
    const oud = knop.textContent;
    knop.textContent = 'Gekopieerd';
    setTimeout(() => { knop.textContent = oud; }, 2000);
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(bron.textContent).then(klaar, () => {});
  else {
    const r = document.createRange();
    r.selectNodeContents(bron);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  }
});

// Formulieren (contact, pilot, wachtlijst)
if (document.querySelector('form[data-formulier]')) import('./formulier.js');
if (document.querySelector('[data-beeld]')) import('./beeld.js');
if (document.querySelector('[data-schuif]')) import('./inkomensschuif.js');
// Voorbeeldplaatje van een uitlegvideo pas laden als je er bijna bent (scheelt zo'n 25 kB per pagina)
const films = document.querySelectorAll('video[data-poster]'), toonFilm = (v) => { v.poster = v.dataset.poster; };
if (films.length && 'IntersectionObserver' in window) {
  const nabij = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { nabij.unobserve(x.target); toonFilm(x.target); } }), { rootMargin: '700px 0px' });
  films.forEach((v) => nabij.observe(v));
} else films.forEach(toonFilm);

// Meetplan (businessplan, hoofdstuk 10): elke stap van de klantreis één keer
// per bezoek tellen, anoniem en zonder cookies. Nooit ingevulde gegevens.
const gemeten = new Set();
function meet(stap) {
  if (gemeten.has(stap)) return;
  gemeten.add(stap);
  try {
    if (window.goatcounter?.count) window.goatcounter.count({ path: `funnel-${stap}`, title: `Stap ${stap}`, event: true });
  } catch {
    /* meten mag nooit iets blokkeren */
  }
}
window.tbMeet = meet;
const STAPPEN = [
  ['[data-bm-print], [data-bm-kopieer], [data-bm-download]', 'brief-gemaakt'],
  ['[data-mb-ics]', 'buddy-agenda'],
  ['[data-bu-ics], [data-bh-ics], [data-bm-ics], a[href*="calendar.google.com"]', 'agenda'],
  ['[data-sc-verder], a[href="#check"]', 'check-verder'],
  ['a[href^="/brief-uitleggen/"]', 'naar-briefbuddy'],
  ['a[href^="/toeslagenradar/"]', 'naar-radar'],
];
document.addEventListener('click', (e) => {
  for (const [sel, stap] of STAPPEN) if (e.target.closest(sel)) meet(stap);
});
document.querySelector('.hero-check form')?.addEventListener('change', () => meet('snelcheck-start'), { once: true });

// Met het toetsenbord: Safari legt een link of veld soms onder de vaste balk bovenaan. Dan schuiven we het in beeld
let toets = false; // kwam je hier met het toetsenbord?
addEventListener('keydown', (e) => { toets = /^(Tab|Enter| )$/.test(e.key); }, true);
for (const s of ['mousedown', 'touchstart', 'wheel']) addEventListener(s, () => { toets = false; }, { capture: true, passive: true });
document.addEventListener('focusin', ({ target: t }) => {
  if (!t.matches?.(':focus-visible') || t.closest('header.site, dialog, [role="dialog"]')) return;
  const bij = () => {
    if (document.activeElement !== t) return;
    const kop = document.querySelector('header.site')?.getBoundingClientRect().bottom || 0;
    const b = (/^(radio|checkbox)$/.test(t.type) && t.labels?.[0] ? t.labels[0] : t).getBoundingClientRect();
    if (!b.height || b.height > innerHeight - kop - 40) return;
    if (!toets && (b.bottom <= 0 || b.top >= innerHeight)) return; // je bent zelf al verder gescrold: niet terugspringen
    const op = b.top < kop ? b.top - kop - 16 : b.bottom > innerHeight ? b.bottom - innerHeight + 16 : 0;
    if (op) scrollBy({ top: op, behavior: 'instant' });
  };
  setTimeout(bij, 60);
  setTimeout(bij, 300); // Safari schuift een tekstveld pas later zelf
});
