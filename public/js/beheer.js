// Beheeromgeving /beheer/: cijfers, organisaties en berichten.
// Toegang: code per e-mail plus een code uit een authenticator-app (MFA,
// AAL2). De database eist dat zelf ook (private.is_beheerder), dus dit
// scherm is alleen gemak, geen beveiliging.
// Alles uit de database komt van gebruikers en wordt daarom alleen als tekst
// getoond (textContent via dom.js), nooit als HTML (spec §9 B4).
import { zetMeetellen } from './teller.js';
import { CONFIG } from './config.js';
import { supabaseAdapter, heeftServer, foutTekst } from './pro-server.js';
import { demoAdapter } from './pro-demo.js';
import { el, tabel, scrollVak, datumNl, euroNl, melding } from './dom.js';
import { DELEN, TITEL, VERSIE, afdruk, tekst } from './overeenkomst.js';

const DEMO = new URLSearchParams(location.search).has('demo');
const adapter = DEMO ? demoAdapter({ beheer: true }) : heeftServer() ? supabaseAdapter() : null;
const PRIJS = CONFIG.pro?.prijzen || { klein: 9, kantoor: 19 };
const $ = (s, basis = document) => basis.querySelector(s);
const $$ = (s, basis = document) => [...basis.querySelectorAll(s)];
const status = $('[data-beheer-status]');
let email = '';
let factorId = null;

const STATUS = {
  proef: ['Proef', 'badge-blauw'],
  pilot: ['Pilot', 'badge-geel'],
  actief: ['Actief (betaald)', 'badge-groen'],
  opgezegd: ['Opgezegd', 'badge-grijs'],
  verlopen: ['Verlopen', 'badge-rood'],
};

function toon(scherm) {
  $$('[data-beheer-scherm]').forEach((s) => (s.hidden = s.dataset.beheerScherm !== scherm));
  $('[data-beheer-laden]').hidden = true;
}

async function start() {
  if (!adapter) return toon('niet-actief');
  if (DEMO) $('[data-beheer-demo]').hidden = false;
  const s = await adapter.sessie().catch(() => null);
  if (!s) return toon('inloggen');
  email = s.email;
  await naLogin();
}

// Na stap 1: tweede stap (MFA) koppelen of controleren
async function naLogin() {
  try {
    const { huidig, volgend } = await adapter.aal();
    if (huidig === 'aal2') return dashboard();
    if (volgend === 'aal2') {
      factorId = await adapter.factorId();
      toon('mfa');
      return $('#bh-mfa2').focus();
    }
    // Nog geen factor: alleen iemand uit de beheerderslijst mag er een koppelen
    const omg = await adapter.rpc('mijn_omgeving');
    if (!omg.beheerder) return toon('geen-toegang');
    const f = await adapter.inschrijven();
    factorId = f.factorId;
    const qr = $('[data-beheer-qr]');
    if (f.qr) {
      qr.src = f.qr;
      qr.hidden = false;
    }
    $('[data-beheer-geheim]').textContent = f.geheim;
    toon('mfa-inschrijven');
  } catch (e) {
    melding(status, foutTekst(e), 'fout');
    toon(e.netwerk ? 'inloggen' : 'geen-toegang');
  }
}

function formulier(sel, actie) {
  const f = $(sel);
  f?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      melding(status, 'Even geduld…', 'bezig');
      await actie(f);
    } catch (err) {
      melding(status, foutTekst(err), 'fout');
    }
  });
}

formulier('form[data-beheer-email]', async (f) => {
  email = $('[name=email]', f).value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return melding(status, 'Vul een geldig e-mailadres in.', 'fout');
  await adapter.codeSturen(email, {});
  melding(status, `We hebben een code gestuurd naar ${email}.${DEMO ? ' Demo: de code is 123456.' : ''}`, 'ok');
  f.hidden = true;
  $('form[data-beheer-code]').hidden = false;
  $('#bh-code').focus();
});
formulier('form[data-beheer-code]', async (f) => {
  await adapter.codeControleren(email, $('[name=code]', f).value.trim());
  melding(status, '', 'ok');
  await naLogin();
});
const mfa = async (f) => {
  await adapter.verifieren(factorId, $('[name=code]', f).value.trim());
  melding(status, '', 'ok');
  await dashboard();
};
formulier('form[data-beheer-mfa-inschrijven]', mfa);
formulier('form[data-beheer-mfa]', mfa);

async function dashboard() {
  try {
    const stat = await adapter.rpc('beheer_statistieken');
    zetMeetellen(false); // de eigenaar is geen bezoeker: dit apparaat telt vanaf nu niet meer mee
    const [orgs, berichten, beoordelingen, agents, controle, post, standaard] = await Promise.all([adapter.rpc('beheer_organisaties'), adapter.rpc('beheer_berichten'), adapter.rpc('beheer_beoordelingen'), adapter.rpc('beheer_agents').catch(() => null), adapter.rpc('beheer_controle').catch(() => null), adapter.rpc('beheer_post').catch(() => null), adapter.rpc('beheer_overeenkomst_tekst').catch(() => false)]);
    $('[data-beheer-wie]').textContent = email;
    renderPost(post);
    renderControle(controle);
    renderAgents(agents);
    renderCijfers(stat, orgs);
    renderOvereenkomst(standaard);
    renderOrganisaties(orgs);
    renderBerichten(berichten);
    renderBeoordelingen(beoordelingen);
    toon('dashboard');
  } catch (e) {
    melding(status, foutTekst(e), 'fout');
    toon(e.code === 'geen_beheerder' ? 'geen-toegang' : 'inloggen');
  }
}

const procent = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '–');

function renderCijfers(s, orgs) {
  const mrr = orgs.filter((o) => o.status === 'actief').reduce((n, o) => n + (o.wil_plan === 'klein' ? PRIJS.klein : PRIJS.kantoor), 0);
  const tegels = [
    ['proeven', 'Lopende proeven', s.proeven],
    ['pilots', 'Pilots', s.pilots],
    ['actief', 'Betaald (actief)', s.actief],
    ['opgezegd', 'Opgezegd', s.opgezegd],
    ['verlopen', 'Verlopen zonder omzetting', s.verlopen],
    ['activatie', 'Activatie (eerste controle)', procent(s.geactiveerd, s.organisaties)],
    ['omzetting', 'Omzetting naar betaald', procent(s.actief, s.organisaties)],
    ['mrr', 'Afgesproken per maand (nog geen betaling)', euroNl(mrr)],
    ['binnenkort', 'Verloopt binnen 3 dagen', s.verloopt_binnenkort],
    ['berichten', 'Nieuwe berichten (7 dagen)', s.berichten_nieuw],
    ['niet-doorgestuurd', 'Berichten niet doorgestuurd', s.berichten_niet_doorgestuurd],
  ];
  $('[data-beheer-tegels]').replaceChildren(
    ...tegels.map(([k, label, waarde]) =>
      el('div', { class: `tegel${k === 'niet-doorgestuurd' && waarde > 0 ? ' rood' : ''}`, 'data-beheer-tegel': k }, el('span', {}, label), el('strong', {}, String(waarde ?? 0))),
    ),
  );
  const weken = s.controles_per_week || [];
  $('[data-beheer-weken]').replaceChildren(
    weken.length ? tabel(['Week van', 'Controles'], weken.map((w) => [datumNl(w.week), String(w.aantal)]), 'Controles per week') : el('p', { class: 'subtiel' }, 'Nog geen controles in de laatste 8 weken.'),
  );
}

// De standaardovereenkomst: één keer tekenen, daarna tekent elk kantoor zelf in het CRM (src/calc/overeenkomst.js)
async function renderOvereenkomst(stand) {
  const vak = $('[data-beheer-overeenkomst]');
  if (stand === false) return vak.replaceChildren(el('p', { class: 'subtiel' }, 'De database kent de overeenkomst nog niet.'));
  const klopt = stand && stand.afdruk === (await afdruk());
  const doe = async (f, args, klaar) => {
    try { await renderOvereenkomst(await adapter.rpc(f, args)); melding(status, klaar, 'ok'); } catch (e) { melding(status, foutTekst(e), 'fout'); }
  };
  const lezen = el('details', {}, el('summary', {}, 'Lees de overeenkomst'), el('div', { class: 'rekenkaart' }, el('h3', {}, `${TITEL}, versie ${VERSIE}`), ...DELEN.flatMap(([kop, a]) => [el('h4', {}, kop), ...a.map((t) => el('p', {}, t))])));
  if (klopt) {
    return vak.replaceChildren(
      el('p', { class: 'let-op', 'data-soort': 'ok' }, `Getekend door ${stand.naam} op ${datumNl(stand.getekend)}. Nieuwe kantoren tekenen zelf en kunnen meteen beginnen. Jij hoeft niets te doen.`), lezen,
      el('p', {}, el('button', { type: 'button', class: 'knop-licht', 'data-overeenkomst': 'intrekken', onclick: () => window.confirm('Geen nieuwe kantoren meer toelaten? Kantoren die al tekenden, werken gewoon door.') && doe('beheer_overeenkomst_intrekken', {}, 'Ingetrokken. Nieuwe kantoren wachten tot je weer tekent.') }, 'Geen nieuwe kantoren meer')),
    );
  }
  const naam = el('input', { type: 'text', id: 'bh-ov-naam', name: 'naam', required: '', minlength: '3', maxlength: '120', autocomplete: 'name' });
  const akkoord = el('input', { type: 'checkbox', id: 'bh-ov-ja', required: '' });
  const form = el('form', { 'data-overeenkomst-form': '' },
    el('div', { class: 'veld' }, el('label', { for: 'bh-ov-naam' }, 'Je naam'), naam),
    el('p', {}, akkoord, ' ', el('label', { for: 'bh-ov-ja' }, 'Ik heb de overeenkomst gelezen en teken hem voor elk kantoor dat zich aanmeldt.')),
    el('button', { type: 'submit', class: 'knop' }, 'Ik teken'));
  form.addEventListener('submit', (e) => { e.preventDefault(); doe('beheer_overeenkomst_tekenen', { p_versie: VERSIE, p_tekst: tekst(), p_naam: naam.value }, 'Getekend. Kantoren kunnen nu zelf beginnen.'); });
  return vak.replaceChildren(
    el('p', { class: 'let-op' }, stand ? 'De tekst is vernieuwd. Lees hem en teken opnieuw; tot die tijd wachten nieuwe kantoren.' : 'Nog niet getekend. Tot die tijd kunnen kantoren wel een account maken, maar het CRM blijft dicht.'),
    el('p', {}, 'Je tekent als persoon. Je bent dus zelf verantwoordelijk voor wat erin staat. Lees vooral punt 8 (een datalek) en punt 11 (hoogstens € 500 schade zolang het gratis is). Een jurist heeft de tekst niet nagekeken.'), lezen, form);
}

function renderOrganisaties(orgs) {
  if (!orgs.length) return $('[data-beheer-organisaties]').replaceChildren(el('p', { class: 'subtiel' }, 'Nog geen organisaties.'));
  const knop = (o, soort, tekst) =>
    el('button', { type: 'button', class: 'knop-licht', 'data-beheer-actie': soort, 'aria-label': `${tekst}: ${o.naam}`, onclick: () => actie(o, soort) }, tekst);
  const rij = (o) => {
    const [naam, kleur] = STATUS[o.status] || [o.status, 'badge-grijs'];
    return el(
      'tr',
      { 'data-org': o.id, 'data-status': o.status },
      el('td', {}, el('strong', {}, o.naam), o.overeenkomst_op ? el('span', { class: 'subtiel' }, ` CRM sinds ${datumNl(o.overeenkomst_op)}${o.wil_door ? ', wil doorgaan' : ''}`) : null),
      el('td', {}, el('span', { class: `badge ${kleur}` }, naam)),
      el('td', {}, ['proef', 'pilot', 'verlopen'].includes(o.status) ? datumNl(o.proef_eind) : '–'),
      el('td', {}, String(o.leden)),
      el('td', {}, String(o.controles)),
      el('td', {}, datumNl(o.laatste_controle)),
      el('td', {}, o.eigenaar || '–'),
      el('td', {}, o.kvk || '–'),
      el(
        'td',
        {},
        el(
          'span',
          { class: 'pro-knoppen' },
          'overeenkomst_op' in o && !o.overeenkomst_op ? knop(o, 'getekend', 'Overeenkomst getekend') : null,
          o.status !== 'actief' ? knop(o, 'pilot', 'Pilot 30 dagen') : null,
          o.status !== 'actief' ? knop(o, 'actief', 'Actief') : null,
          o.status !== 'opgezegd' ? knop(o, 'opgezegd', 'Opgezegd') : null,
        ),
      ),
    );
  };
  $('[data-beheer-organisaties]').replaceChildren(
    scrollVak(
      'Organisaties',
      el(
        'table',
        {},
        el('thead', {}, el('tr', {}, ['Organisatie', 'Status', 'Proef tot', 'Leden', 'Controles', 'Laatste controle', 'Eigenaar', 'KvK', 'Acties'].map((k) => el('th', { scope: 'col' }, k)))),
        el('tbody', {}, orgs.map(rij)),
      ),
    ),
  );
}

async function actie(o, soort) {
  if (soort === 'getekend' && !window.confirm(`Heb je de verwerkersovereenkomst van ${o.naam} getekend terug? Dan gaat het CRM open en begint de gratis maand.`)) return;
  try {
    const lijst =
      soort === 'getekend' ? await adapter.rpc('beheer_overeenkomst', { org: o.id, getekend: true }) : soort === 'pilot' ? await adapter.rpc('beheer_verlengen_pilot', { org: o.id }) : await adapter.rpc('beheer_abonnement_zetten', { org: o.id, status: soort });
    renderOrganisaties(lijst);
    renderCijfers(await adapter.rpc('beheer_statistieken'), lijst);
    const nieuw = lijst.find((x) => x.id === o.id);
    melding(status, `Opgeslagen: ${o.naam} is nu ${(STATUS[nieuw?.status] || [nieuw?.status])[0].toLowerCase()}.`, 'ok');
  } catch (e) {
    melding(status, foutTekst(e), 'fout');
  }
}

function renderBerichten(lijst) {
  if (!lijst.length) return $('[data-beheer-berichten]').replaceChildren(el('p', { class: 'subtiel' }, 'Geen berichten.'));
  $('[data-beheer-berichten]').replaceChildren(
    ...lijst.map((b) =>
      el(
        'article',
        { class: 'client', 'data-bericht': b.id, 'data-doorgestuurd': String(Boolean(b.doorgestuurd)) },
        el(
          'header',
          {},
          el('h3', {}, b.onderwerp),
          b.doorgestuurd ? el('span', { class: 'badge badge-groen' }, 'Doorgestuurd') : el('span', { class: 'badge badge-rood' }, `Niet doorgestuurd${b.pogingen ? ` (${b.pogingen} pogingen)` : ''}`),
        ),
        el('p', { class: 'subtiel' }, [datumNl(b.aangemaakt, true), b.soort, b.naam || 'geen naam', b.email].join(' · ')),
        el('p', { class: 'bericht-tekst' }, b.tekst || '(geen tekst)'),
      ),
    ),
  );
}

// ── Noodstop en eigen post (docs/agents.md) ──
const POST_KLASSE = { nieuws: 'Nieuwsbericht', reactie: 'Ons antwoord', onbestelbaar: 'Kwam niet aan', automatisch: 'Automatisch bericht', afmelden: 'Wil geen mail', telefoon: 'Wil bellen', geplaatst: 'Heeft het geplaatst', gebruik: 'Wil het gebruiken', bron: 'Vraagt naar de bron', anders: 'Vraag, de werksessie antwoordt' };
const STOP = { alles: ['alle agents', 'Alles stoppen', 'Agents weer starten'], mail: ['alle mail van de agents', 'Alleen mail stoppen', 'Mail weer aanzetten'] };
async function noodstop(wat, stoppen) {
  if (!window.confirm(stoppen ? `Wil je ${STOP[wat][0]} nu stoppen? Alleen jij kunt het weer aanzetten.` : `Wil je ${STOP[wat][0]} weer aanzetten?`)) return;
  try {
    renderPost(await adapter.rpc('beheer_noodstop', { wat, stoppen }));
    melding(status, stoppen ? 'Gestopt.' : 'Staat weer aan.', 'ok');
  } catch (e) { melding(status, foutTekst(e), 'fout'); }
}
function renderPost(d) {
  const vak = $('[data-beheer-post]');
  if (!d) return vak.replaceChildren(el('p', { class: 'subtiel' }, 'De noodstop en de post zijn nog niet geïnstalleerd.'));
  const c = d.contacten || {}, dicht = d.schakelaars.filter((s) => s.dicht);
  vak.replaceChildren(
    el('p', {}, el('span', { class: `badge ${dicht.length ? 'badge-geel' : 'badge-groen'}`, 'data-noodstop': dicht.length ? 'dicht' : 'open' }, dicht.length ? `Gestopt: ${dicht.map((s) => STOP[s.naam][0]).join(' en ')}` : 'De agents en de mail staan aan'), dicht[0]?.reden ? ` ${dicht[0].reden}` : ''),
    el('p', { class: 'pro-knoppen' }, ...d.schakelaars.map((s) => el('button', { type: 'button', class: 'knop-licht', onclick: () => noodstop(s.naam, !s.dicht) }, STOP[s.naam][s.dicht ? 2 : 1]))),
    el('p', { class: 'subtiel' }, `Redacties die zelf om nieuws vragen: ${(c.klaar || 0) + (c.benaderd || 0) + (c.antwoord || 0)}. Hoogstens 10 nieuwe berichten per dag. Wie 'stop' antwoordt, krijgt nooit meer iets.`),
    d.post.length ? el('details', {}, el('summary', {}, `Laatste berichten (${d.post.length})`), ...d.post.map((p) => el('details', {}, el('summary', {}, `${new Date(p.op).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}: ${p.richting === 'uit' ? 'naar' : 'van'} ${p.naam}, ${POST_KLASSE[p.klasse] || p.klasse}${p.status === 'mislukt' ? ' (mislukt)' : ''}`),
      p.tekst ? el('p', { style: 'white-space:pre-line' }, `${p.onderwerp}\n\n${p.tekst}`) : el('p', { class: 'subtiel' }, 'De tekst staat alleen in het postvak.'),
      veiligeUrl(p.bewijs) ? el('p', {}, el('a', { href: p.bewijs, rel: 'noopener' }, 'Hier vragen ze om nieuws')) : ''))) : '');
}

// ── De losse controleur en het beslislogboek ──
function renderControle(d) {
  const vak = $('[data-beheer-controle]');
  if (!d) return vak.replaceChildren(el('p', { class: 'subtiel' }, 'De controleur is nog niet geïnstalleerd.'));
  const open = d.bevindingen.filter((b) => !b.opgelost), klaar = d.bevindingen.filter((b) => b.opgelost);
  const wanneer = (t) => datumNl(t, true);
  vak.replaceChildren(
    el('p', {}, el('span', { class: `badge ${!d.laatst ? 'badge-grijs' : open.length ? 'badge-rood' : 'badge-groen'}`, 'data-controle': open.length ? 'mis' : 'goed' }, !d.laatst ? 'Nog niet gestart' : open.length ? `${open.length} niet in orde` : 'Alles klopt'),
      d.laatst ? ` ${d.controles} controles, laatst op ${wanneer(d.laatst)}` : ''),
    ...open.map((b) => el('article', { class: 'client', 'data-bevinding': b.sleutel }, el('header', {}, el('h3', {}, b.wat), el('span', { class: `badge ${b.ernst === 'kritiek' ? 'badge-rood' : 'badge-geel'}` }, b.ernst === 'kritiek' ? 'Ernstig' : 'Let op')),
      el('p', {}, `${b.bewijs}. Sinds ${wanneer(b.eerst)}. Dit verdwijnt pas als het echt is opgelost.`),
      b.gelezen ? el('p', { class: 'subtiel' }, `Gelezen op ${wanneer(b.gelezen)}`) : el('p', { class: 'pro-knoppen' }, el('button', { type: 'button', class: 'knop-licht', 'aria-label': `Gelezen: ${b.wat}`, onclick: async () => {
        try { renderControle(await adapter.rpc('beheer_bevinding_gelezen', { bevinding: b.sleutel })); melding(status, 'Gemarkeerd als gelezen.', 'ok'); } catch (e) { melding(status, foutTekst(e), 'fout'); }
      } }, 'Ik heb dit gelezen')))),
    klaar.length ? el('details', {}, el('summary', {}, `Opgelost in de laatste 30 dagen (${klaar.length})`), el('ul', {}, ...klaar.map((b) => el('li', {}, `${b.wat}: opgelost op ${wanneer(b.opgelost)}`)))) : '',
    el('p', {}, el('strong', {}, `Vaste inkomsten: ${euroNl(d.inkomsten.betaald)} per maand`), ` (doel ${euroNl(d.inkomsten.doel)}). ${d.inkomsten.uitleg} Voor hulpverleners, laatste 90 dagen: ${d.pro.bewaard} keer een controle bewaard, ${d.pro.tweede} keer een tweede ronde.`),
    d.besluiten.length ? el('details', {}, el('summary', {}, `Besluiten van de agents (${d.besluiten.length})`), ...d.besluiten.map((b) => el('details', {}, el('summary', {}, `${b.besluit}${b.beoordeeld ? b.gelukt ? ' (gelukt)' : b.gelukt === false ? ' (niet gelukt)' : ' (niet te meten)' : ` (tot ${datumNl(b.deadline)})`}`),
      el('p', {}, `Waarom: ${b.reden}`), el('p', {}, `Verwacht: ${b.verwacht}. Klaar als: ${b.klaar_als}. Risico: ${b.risico}.`), b.uitkomst ? el('p', {}, `Uitkomst: ${b.uitkomst}.${b.vervolg ? ` Daarna: ${b.vervolg}.` : ''}`) : ''))) : '');
}

// ── Agents: weekrapport, besluiten en leads (docs/agents.md) ──
const LEAD_STATUS = {
  nieuw: ['Nieuw', 'badge-grijs'], gekwalificeerd: ['Klaar om te bellen', 'badge-blauw'], benaderd: ['Benaderd', 'badge-geel'], interesse: ['Interesse', 'badge-groen'],
  demo: ['Demo', 'badge-groen'], pilot: ['Pilot', 'badge-groen'], klant: ['Klant', 'badge-groen'],
};
const AGENT_NAAM = { orkestrator: 'Orkestrator', markt: 'Markt', leads: 'Leads', groei: 'Groei', verkoop: 'Verkoop', partners: 'Partners', cijfers: 'Cijfers', product: 'Product', techniek: 'Techniek' };
const LEAD_ACTIES = [['benaderd', 'Gebeld of geschreven'], ['interesse', 'Interesse'], ['pilot', 'Doet mee'], ['klant', 'Klant'], ['afgevallen', 'Geen interesse'], ['uitgeschreven', 'Niet meer benaderen']];
const centen = (n) => `€ ${Number(n || 0).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const veiligeUrl = (u) => (/^https?:\/\//.test(u || '') ? u : null);

async function agentsActie(rpc, args, tekst) {
  try {
    renderAgents(await adapter.rpc(rpc, args));
    melding(status, tekst, 'ok');
  } catch (e) {
    melding(status, foutTekst(e), 'fout');
  }
}

function renderAgents(d) {
  const vak = $('[data-beheer-agents]');
  if (!d) return vak.replaceChildren(el('p', { class: 'subtiel' }, 'De agents zijn nog niet geïnstalleerd.'));
  const knop = (tekst, doe, data = {}) => el('button', { type: 'button', class: 'knop-licht', onclick: doe, ...data }, tekst);
  const besluiten = d.besluiten.map((b) =>
    el('article', { class: 'client', 'data-besluit': b.id }, el('h3', {}, b.vraag), b.toelichting ? el('p', {}, b.toelichting) : null,
      el('p', { class: 'pro-knoppen' }, ...[['ja', 'Ja'], ['nee', 'Nee'], ['later', 'Later']].map(([w, t]) => knop(t, () => agentsActie('beheer_agents_besluit', { besluit: b.id, antwoord: w }, `Besluit opgeslagen: ${t.toLowerCase()}.`), { 'data-antwoord': w, 'aria-label': `${t}: ${b.vraag}` })))));
  const lead = (l) => {
    const [naam, kleur] = LEAD_STATUS[l.status] || [l.status, 'badge-grijs'];
    const links = [[l.website, 'Website'], [l.contactroute, 'Contactpagina']].filter(([u]) => veiligeUrl(u)).map(([u, t]) => el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t} van ${l.organisatie} (nieuw venster)` }, t));
    const mailen = ['zelf_contact', 'gegeven'].includes(l.toestemming)
      ? el('p', { class: 'subtiel' }, `Mails gaan automatisch: ${Number(l.mails) || 0} van 3 verstuurd.`)
      : el('details', {}, el('summary', {}, 'Ze willen de link per mail'), el('form', {
        class: 'pro-knoppen', 'data-lead-mail': l.id, onsubmit: (e) => {
          e.preventDefault();
          agentsActie('beheer_lead_mag_mailen', { lead: l.id, adres: e.target.elements.adres.value.trim() }, `Opgeslagen. ${l.organisatie} krijgt bij de volgende ronde mail.`);
        },
      }, el('label', { for: `mail-${l.id}` }, 'Mailadres (alleen als ze ja zeiden)'), el('input', { id: `mail-${l.id}`, name: 'adres', type: 'email', required: '', autocomplete: 'off' }), el('button', { type: 'submit', class: 'knop-licht' }, 'Mag mailen')));
    return el('article', { class: 'client', 'data-lead': l.id, 'data-status': l.status },
      el('header', {}, el('h3', {}, l.organisatie), el('span', { class: `badge ${kleur}` }, naam)),
      el('p', { class: 'subtiel' }, `${l.segment} · score ${l.score}${l.waarde_per_jaar ? ` · mogelijk ${euroNl(l.waarde_per_jaar)} per jaar (aanname)` : ''}`),
      l.behoefte ? el('p', {}, l.behoefte) : null,
      links.length ? el('p', { class: 'pro-knoppen' }, ...links) : null,
      l.voorstel ? el('details', {}, el('summary', {}, 'Belbriefje en brief'), el('p', { class: 'bericht-tekst' }, l.voorstel)) : null,
      mailen,
      el('p', { class: 'pro-knoppen' }, ...LEAD_ACTIES.filter(([w]) => w !== l.status).map(([w, t]) => knop(t, () => agentsActie('beheer_lead_zetten', { lead: l.id, status: w, notitie: null }, `Opgeslagen: ${l.organisatie}.`), { 'data-lead-actie': w, 'aria-label': `${t}: ${l.organisatie}` })),
        knop('Gegevens wissen', () => { if (window.confirm(`Alles van ${l.organisatie} wissen, ook uit de reservekopie? De organisatie komt dan nooit meer in de lijst.`)) agentsActie('beheer_lead_wissen', { lead: l.id }, 'De gegevens zijn gewist.'); }, { 'data-lead-actie': 'wissen', 'aria-label': `Gegevens wissen van ${l.organisatie}` })));
  };
  const eerst = d.leads.filter((l) => l.voorstel || ['interesse', 'demo', 'pilot', 'benaderd', 'klant'].includes(l.status));
  const totaal = Object.values(d.aantallen || {}).reduce((a, n) => a + Number(n), 0);
  const b = d.bezoek;
  const top = (kop, r, naam) => scrollVak(kop, tabel([kop, '30 dagen'], r.map((x) => [naam(x.naam), String(x.n)]), kop));
  const bezoek = !b?.sinds ? el('p', { class: 'subtiel' }, 'De bezoekersteller heeft nog niets geteld.') : el('div', { 'data-beheer-bezoek': '' },
    el('div', { class: 'tegels' }, ...[['Bezoeken vandaag', b.vandaag], ['Gisteren', b.gisteren], ['7 dagen', b.week], ['30 dagen', b.maand], ['Partnerkliks (30 dagen)', b.partnerkliks]].map(([t, n]) => el('div', { class: 'tegel' }, el('span', {}, t), el('strong', {}, String(n))))),
    el('p', { class: 'subtiel' }, `Eigen teller, sinds ${datumNl(b.sinds)}. Eén bezoek is één keer binnenkomen; bekende robots tellen niet mee (vanaf 25 december 2026). Een robot die zich voordoet als mens zien we niet.`),
    el('details', {}, el('summary', {}, 'Meest bekeken en waar bezoekers vandaan komen'), top('Pagina', b.paginas, (n) => n), top('Herkomst', b.bronnen, (n) => n)));
  vak.replaceChildren(
    ...organisatie(d.stand),
    bezoek,
    verbeterlus(d.verbeteren),
    ...besluiten,
    d.rapport ? el('details', { open: '' }, el('summary', {}, `Weekrapport ${d.rapport.week}`), el('p', { class: 'bericht-tekst', 'data-weekrapport': '' }, d.rapport.tekst)) : el('p', { class: 'subtiel' }, 'Het eerste weekrapport komt maandag.'),
    el('p', {}, `${totaal} organisaties in de administratie. Hieronder staan de ${eerst.length} waar nu iets mee kan.`),
    ...(eerst.length ? eerst.map(lead) : [el('p', { class: 'subtiel' }, 'Nog geen leads met een voorstel.')]),
    d.agents.length ? scrollVak('Agents', tabel(['Agent', 'Klaar (7 dagen)', 'Mislukt', 'Open', 'Laatst'], d.agents.map((a) => [a.agent, String(a.klaar), String(a.mislukt), String(a.open), a.laatst ? datumNl(a.laatst, true) : '–']), 'Werk per agent')) : null,
  );
}

// Verwacht en werkelijk per maand: het pad van de eigenaar naast wat er echt is goedgekeurd
const STAND = { 'op-koers': 'Op koers', achter: 'Achter', aanloop: 'Aanloop', komt: 'Komt nog', 'niet-gemeten': 'Niet gemeten' };
function prognose(e) {
  if (!e?.maanden?.length) return null;
  const n = (x) => (x === null || x === undefined ? '–' : x.toLocaleString('nl-NL'));
  const maand = (m) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' });
  const nu = e.maanden.find((m) => m.loopt);
  return el('details', { 'data-prognose': '', open: '' }, el('summary', {}, `Verwacht en werkelijk: op weg naar ${euroNl(e.maanddoel)} per maand`),
    nu ? el('p', {}, el('strong', {}, 'Deze maand: '), `werkelijk ${nu.omzet === null ? 'nog niet gemeten' : centen(nu.omzet)}, verwacht ${nu.verwacht === null ? 'nog niets (aanloop)' : euroNl(nu.verwacht)}. Bezoeken: ${n(nu.bezoek)}${nu.bezoekVerwacht === null ? '' : ` van ${n(nu.bezoekVerwacht)} nodig`}.`) : null,
    scrollVak('Verwacht en werkelijk', tabel(['Maand', 'Verwacht', 'Werkelijk', 'Wacht op goedkeuring', 'Verschil', 'Bezoeken nodig', 'Bezoeken', 'Stand'], e.maanden.map((m) => [maand(m.maand), m.verwacht === null ? '–' : euroNl(m.verwacht), m.omzet === null ? '–' : centen(m.omzet), m.wacht === null ? '–' : centen(m.wacht), m.verschil === null ? '–' : centen(m.verschil), n(m.bezoekVerwacht), n(m.bezoek), `${STAND[m.stand] || m.stand}${m.loopt ? ' (loopt)' : ''}`]), 'Verwacht en werkelijk per maand')),
    el('p', { class: 'subtiel' }, 'Verwacht is een plan, geen voorspelling. Werkelijk is alleen wat een partnernetwerk heeft goedgekeurd. Advertenties van Google zitten er nog niet in. Bezoeken nodig is gerekend met het realistische scenario hieronder.'));
}

// Eén overzicht van de agentorganisatie: loopt alles, wat levert het op, waar zit het lek
// Kosten en opbrengst: drie scenario's naar het jaardoel, wat echt gemeten is en hoe het werk loopt
const TREDE = { verondersteld: 'Vermoeden', onderbouwd: 'Behoefte onderbouwd', interesse: 'Interesse getoond', betalingsbereid: 'Heeft betaald', omzet: 'Blijft betalen' };
function economie(e, tegel, pct) {
  if (!e?.scenarios) return null;
  const n = (x) => (x === null || x === undefined ? 'niet haalbaar' : x.toLocaleString('nl-NL')), w = e.werkelijk, k = e.werk;
  const rij = (naam, f) => [naam, ...e.scenarios.map(f)];
  return el('details', { 'data-economie': '', open: '' }, el('summary', {}, `Wat is er nodig voor ${euroNl(e.doel)} per jaar?`),
    scrollVak('Scenario\'s', tabel(['', ...e.scenarios.map((s) => s.naam[0].toUpperCase() + s.naam.slice(1))], [
      rij('Opbrengst per 1.000 bezoeken', (s) => centen(s.per1000)), rij('Alleen bezoekers, per maand', (s) => n(s.alleenBezoek)), rij('Of alleen betalende organisaties', (s) => n(s.alleenOrganisaties)),
      rij('Of samen', (s) => `${n(s.mix.organisaties)} organisaties en ${n(s.mix.bezoek)} bezoeken`), rij('Waarde van één klant (LTV)', (s) => euroNl(s.ltv)), rij('Werving per klant (CAC)', (s) => `€ 0 en ${String(s.cac.uren).replace('.', ',')} uur`), rij('Opbrengst per uur van jou', (s) => euroNl(s.perUur)),
    ], 'Scenario\'s naar het jaardoel')),
    el('p', { class: 'subtiel' }, `${e.aannames} van deze waarden zijn aannames, ${Object.keys(e.gemeten || {}).length} zijn gemeten.${e.nu ? ` Het bezoek van nu zou ${centen(e.nu.laag)} tot ${centen(e.nu.hoog)} per maand opleveren (hypothese).` : ' Voor een schatting met het bezoek van nu zijn zeven dagen tellingen nodig.'}`),
    el('div', { class: 'tegels' }, tegel('Nettoresultaat (12 maanden)', centen(w.netto), `omzet ${centen(w.omzet)}, kosten ${centen(w.kosten)}`), tegel('Betalende organisaties', String(w.klanten), w.churn === null ? 'opzeggen: nog niet te meten' : `${pct(w.churn)} stopte`),
      tegel('Werk dat lukt (28 dagen)', pct(k.succes), `${k.klaar} klaar, ${k.mislukt} mislukt`), tegel('Beschikbaar', pct(k.beschikbaar), 'geplande starts die lukten'), tegel('Jouw hulp nodig', `${k.antwoorden}×`, `${k.vragen} ${k.vragen === 1 ? 'vraag' : 'vragen'} open`)),
    k.agents?.length ? scrollVak('Bijdrage per agent', tabel(['Agent', 'Klaar', 'Mislukt', 'Minuten', 'Levert op'], k.agents.map((a) => [AGENT_NAAM[a.agent] || a.agent, String(a.klaar), String(a.mislukt), String(a.minuten ?? 0).replace('.', ','), a.bijdrage === null ? a.wat : `${a.bijdrage} ${a.wat}`]), 'Bijdrage per agent in 28 dagen')) : null);
}
// Groei: worden we gevonden, komen er meer mensen, doen ze iets en levert het iets op?
function groei(s, tegel, pct) {
  const b = s.bereik;
  if (!b?.bereik) return null;
  const n = (x) => (x === null || x === undefined ? '–' : Number(x).toLocaleString('nl-NL'));
  const was = (p) => (!p ? 'nog niet gekoppeld' : p.voor === null || p.voor === undefined ? 'vergelijken kan na 50 dagen tellen' : `was ${n(p.voor)}`);
  const t = (naam, p, uitleg) => tegel(naam, p ? n(p.nu) : '–', uitleg || was(p)), v = b.vindbaar, i = b.betrokken, c = b.commercieel;
  const blok = (naam, ...tegels) => [el('h4', {}, naam), el('div', { class: 'tegels' }, ...tegels)];
  const mis = (s.controles || []).filter((x) => !x.ok);
  return el('details', { 'data-groei': '', open: '' }, el('summary', {}, 'Groei: vinden mensen ons?'),
    el('p', { class: 'subtiel' }, `Laatste 28 dagen tegen de 28 dagen ervoor. Bijgewerkt op ${datumNl(b.op)}.`),
    b.zelf?.length ? el('div', { 'data-zelf': '' }, el('h4', {}, 'Dit kun alleen jij'), el('ul', {}, ...b.zelf.map((x) => el('li', {}, veiligeUrl(x.waar) ? el('a', { href: x.waar, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${x.wat} (nieuw venster)` }, x.wat) : x.wat, `. ${x.hoe} ${x.waarom}`)))) : null,
    ...blok('Bereik', t('Bezoeken', b.bereik.bezoek), t('Getoond in Google en Bing', b.bereik.vertoningen), tegel('Websites die naar ons linken', n(b.bereik.sites), b.bereik.nieuweSites?.length ? `${b.bereik.nieuweSites.length} nieuw` : 'in 56 dagen'), t('Uit sociale media', b.bereik.social)),
    ...blok('Vindbaarheid', t('Klikken uit zoekmachines', v.klikken), tegel('Gemiddelde plek in Google', v.positie === null ? '–' : String(v.positie).replace('.', ','), v.top10 === null ? 'nog niet gekoppeld' : `${n(v.top10)} zoekvragen in de top 10`), tegel('Pagina\'s in Google', v.index ? `${n(v.index.goed)} van ${n(v.index.totaal)}` : '–', v.index ? 'elke week nagekeken' : 'nog niet gekoppeld'), t('Bezoek uit AI-zoekmachines', v.ai, v.aiGoogle ? `${n(v.aiGoogle.vertoningen)} keer in AI-antwoorden van Google` : null), tegel('Controles op de site', v.controles ? `${v.controles.goed} van ${v.controles.totaal}` : '–', mis.length ? mis.map((x) => x.wat.toLowerCase()).join(', ') : 'alles goed')),
    ...blok('Betrokkenheid', tegel('Pagina\'s per bezoek', i.perBezoek === null ? '–' : String(i.perBezoek).replace('.', ',')), t('Echt gelezen', i.gelezen), t('Rekenhulp begonnen', i.starten), t('Terug via mail, agenda of delen', i.terug), tegel('Snel geladen', pct(i.snel), i.snel === null ? 'te weinig metingen' : 'binnen 2,5 seconde')),
    ...(b.radar ? blok('ToeslagenRadar (28 dagen)', tegel('Bekeken', n(b.radar.bekeken)), tegel('Begonnen', n(b.radar.begonnen)), tegel('Uitslag gezien', n(b.radar.klaar), b.radar.begonnen ? `${pct(b.radar.klaar / b.radar.begonnen)} van wie begon` : ''), tegel('Zag een nieuwe kans', n(b.radar.kans), b.radar.klaar ? `${pct(b.radar.kans / b.radar.klaar)} van de uitslagen` : 'het belangrijkste cijfer'), tegel('Ging verder', n(b.radar.verder), 'naar aanvragen of uitleg'), tegel('Door naar vaste lasten', n(b.radar.besparen), 'daar staan de partners'), tegel('Kwam terug', n(b.radar.terug), b.radar.hercheck ? `${n(b.radar.hercheck)} pasten iets aan` : 'met bewaarde antwoorden'), tegel('Meeste uitval', b.radar.grootste ? `vraag ${b.radar.grootste.vraag}` : '–', b.radar.grootste ? `${pct(b.radar.grootste.weg)} stopt hier` : 'vanaf 30 mensen')) : []),
    b.radar?.kanalen?.length ? tabel(['Kwam binnen via', 'Uitslag gezien', 'Nieuwe kans'], b.radar.kanalen.map((k) => [k.naam, n(k.klaar), n(k.kans)]), 'ToeslagenRadar per kanaal') : null,
    b.radar?.vanaf?.length ? el('p', { 'data-radar-vanaf': '' }, `Naar de Radar vanaf: ${b.radar.vanaf.map((x) => `${x.pagina} (${n(x.n)})`).join(', ')}.`) : null,
    b.beelden?.length ? tabel(['Foto of plaatje', 'Gezien', 'Knop gebruikt', 'Gedeeld', 'Overgenomen'], b.beelden.map((x) => [x.beeld, n(x.gezien), x.deelKlik === null ? n(x.klik) : `${n(x.klik)} (${pct(x.deelKlik)})`, n(x.deel), n(x.code)]), 'Welke beelden werken') : null,
    ...blok('Opbrengst', t('Klikken op partners', c.partner), tegel('Verkopen', n(c.conversies)), tegel('Commissie', centen(c.commissie.nu), `was ${centen(c.commissie.voor)}`)),
    b.groepen?.length ? tabel(['Herkomst', 'Bezoek', 'Ervoor', 'Rekent', 'Partnerklik'], b.groepen.map((g) => [g.naam, n(g.nu), n(g.voor), n(g.rekent), n(g.partner)]), 'Waar bezoekers vandaan komen') : null,
    s.zoekvragen?.length ? scrollVak('Zoekvragen', tabel(['Zoekvraag', 'Pagina', 'Getoond', 'Klikken', 'Plek'], s.zoekvragen.map((z) => [z.zoekvraag, z.pagina || '–', n(z.vertoningen), n(z.klikken), z.positie === null ? '–' : String(z.positie).replace('.', ',')]), 'Meest getoonde zoekvragen')) : null,
    s.zoekkansen?.length ? scrollVak('Zoekkansen', tabel(['Kans', 'Waarom', 'Score', 'Zekerheid'], s.zoekkansen.map((k) => [k.titel, k.reden, String(k.totaal), k.aanname ? 'aanname' : 'gemeten']), 'Kansen op volgorde: half dringend, half gewogen op zeven punten')) : null,
    v.index?.niet?.length ? el('p', {}, `Nog niet in Google: ${v.index.niet.map((x) => x.pagina).join(', ')}.`) : null,
    b.groeit?.length || b.daalt?.length ? el('p', {}, `${b.groeit?.length ? `Groeit: ${b.groeit.map((x) => x.pagina).join(', ')}. ` : ''}${b.daalt?.length ? `Daalt: ${b.daalt.map((x) => x.pagina).join(', ')}.` : ''}`) : null);
}
function organisatie(s) {
  if (!s) return [];
  const uur = (t) => (t ? (Date.now() - new Date(t)) / 3600000 : null);
  const slag = (t) => { const u = uur(t); return u === null ? 'nog niet' : u < 1 ? 'net' : u < 48 ? `${Math.round(u)} uur geleden` : `${Math.round(u / 24)} dagen geleden`; };
  const db = uur(s.hartslag?.database), goed = !s.storing && db !== null && db < 4;
  const o = s.omzet, t = s.trechter, k = s.kwaliteit, exp = s.experimenten || [];
  const tegel = (naam, waarde, uitleg) => el('div', { class: 'tegel' }, el('span', {}, naam), el('strong', {}, waarde), uitleg ? el('small', {}, uitleg) : null);
  const pct = (x) => (x === null || x === undefined ? '–' : `${Math.round(x * 100)}%`);
  const komma = (n) => String(n ?? '–').replace('.', ',');
  return [el('div', { 'data-beheer-organisatie': '' },
    el('p', {}, el('span', { class: `badge ${s.storing ? 'badge-geel' : goed ? 'badge-groen' : 'badge-grijs'}`, 'data-agents-stand': s.storing ? 'storing' : goed ? 'goed' : 'wacht' }, s.storing ? 'Agents staan stil' : goed ? 'Agents werken' : 'Agents starten nog'),
      ` ${s.storing ? s.storing.waarom : `Klantwerk ${slag(s.hartslag?.database)}, zwaar werk ${slag(s.hartslag?.github)}, reservekopie ${slag(s.kopie)}.`}`),
    o ? el('div', { class: 'tegels' }, tegel('Gerealiseerd (12 maanden)', centen(o.gerealiseerd?.jaar), `goedgekeurd${s.economie?.doel ? `, van ${euroNl(s.economie.doel)}` : ''}`), tegel('In afwachting', centen(o.wacht?.bedrag), 'een deel valt nog af'),
      tegel('Verwacht per jaar', o.verwacht?.soort === 'hypothese' ? `${euroNl(o.verwacht.laag)} – ${euroNl(o.verwacht.hoog)}` : 'te vroeg', o.verwacht?.soort === 'hypothese' ? 'hypothese' : 'te weinig gegevens'), k ? tegel('Organisatie', `${komma(k.organisatie)} van 10`, 'techniek en veiligheid') : null, k ? tegel('Commercieel', `${komma(k.commercieel)} van 10`, 'klanten en omzet') : null) : null,
    s.strategie ? el('p', { 'data-koers': '' }, el('strong', {}, `Koers: ${s.strategie.koers}. `), s.strategie.waarom) : null,
    t?.fasen ? el('details', {}, el('summary', {}, 'Van kans tot klant'), tabel(['Fase', 'Aantal', 'Gaat door', 'Streven', 'Zekerheid'], t.fasen.map((f) => [f.naam, String(f.aantal), pct(f.conversie), pct(f.norm), f.soort || '–']), 'Van kans tot klant')) : null,
    groei(s, tegel, pct),
    prognose(s.economie),
    economie(s.economie, tegel, pct),
    s.betalen?.length ? el('details', { 'data-betalen': '' }, el('summary', {}, 'Betaalt iemand hiervoor?'), tabel(['Doelgroep', 'Zekerheid', 'Waarom'], s.betalen.map((b) => [b.naam, TREDE[b.trede] || b.trede, b.waarom]), 'Betalingsbereidheid per doelgroep')) : null,
    s.kanalen?.length ? el('details', { 'data-kanalen': '' }, el('summary', {}, `Kanalen (${s.kanalen.filter((x) => x.stand === 'aan').length} aan)`), scrollVak('Kanalen', tabel(['Kanaal', 'Bezoek (28 dagen)', 'Rekent', 'Partnerklik', 'Verwacht per maand', 'Jouw tijd', 'Mag dit?', 'Oordeel'], s.kanalen.map((x) => [x.naam, String(x.bezoek), String(x.gebruikt), String(x.partner), x.stand === 'nee' ? '–' : `${centen(x.perMaand)} (aanname)`, x.uren ? `${x.uren} uur per maand` : 'geen', x.recht, x.oordeel]), 'Bezoek en waarde per kanaal'))) : null,
    s.kansen?.length ? el('details', {}, el('summary', {}, `Beste marktkansen (${s.kansen.length})`), el('ul', {}, ...s.kansen.map((x) => el('li', {}, el('strong', {}, x.titel), `${x.klantwaarde ? ` · ${euroNl(x.klantwaarde)} per jaar (${x.waarde_soort})` : ''}. ${x.onderbouwing} `, veiligeUrl(x.bron) ? el('a', { href: x.bron, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Bron van ${x.titel} (nieuw venster)` }, 'Bron') : null, el('br'), `Volgende stap: ${x.vervolgstap}.`)))) : null,
    s.lopend?.length || s.gedaan?.length ? el('details', {}, el('summary', {}, 'Wat de agents nu doen'),
      s.lopend?.length ? tabel(['Werk', 'Wie', 'Stand'], s.lopend.map((x) => [x.wat, x.uitvoerder === 'claude' ? 'Dagelijkse werksessie' : AGENT_NAAM[x.agent] || x.agent, x.status === 'bezig' ? 'bezig' : x.deadline ? `vóór ${datumNl(x.deadline)}` : 'wacht']), 'Lopend werk') : null,
      s.gedaan?.length ? tabel(['Wanneer', 'Wie', 'Resultaat'], s.gedaan.map((x) => [datumNl(x.op, true), AGENT_NAAM[x.agent] || x.agent, x.tekst]), 'Laatst gedaan') : null) : null,
    exp.length ? el('details', {}, el('summary', {}, `Experimenten (${exp.length})`), tabel(['Vraag', 'Hypothese', 'Dag', 'Resultaat', 'Conclusie'], exp.map((e) => [e.vraag, e.hypothese || '–', `${e.dag ?? 0} van ${e.looptijd ?? '–'}`, e.resultaat || '–', e.conclusie || 'loopt nog']), 'Experimenten')) : null,
    k?.themas ? el('details', {}, el('summary', {}, 'Kwaliteit per thema'), tabel(['Thema', 'Soort', 'Score', 'Bewijs'], k.themas.map((x) => [x.naam, x.soort || '–', x.score === null ? '–' : String(x.score), x.controles.map((c) => `${c.ok === true ? '✓' : c.ok === false ? '✗' : '–'} ${c.wat}: ${c.bewijs}`).join('. ')]), 'Kwaliteit per thema')) : null)];
}

// De zelfverbeterende lus: hoe doet elke functie het, wat loopt er en wat hielp
const FUNCTIE_STATUS = { groeit: ['Groeit', 'badge-groen'], houden: ['Goed', 'badge-groen'], verbeteren: ['Verbeteren', 'badge-geel'], krimpt: ['Krimpt', 'badge-geel'], sluimert: ['Sluimert', 'badge-geel'], 'te-vroeg': ['Te vroeg', 'badge-grijs'] };
const UITSLAG = { beter: 'Hielp', slechter: 'Slechter, teruggedraaid', 'geen-verschil': 'Geen verschil', 'te-weinig': 'Te weinig bezoek' };
function verbeterlus(v) {
  if (!v?.functies?.kaart?.length) return el('p', { class: 'subtiel' }, 'De verbeterlus heeft nog geen functies beoordeeld.');
  const kaart = v.functies.kaart, bezig = v.bezig || [], effecten = v.effecten || [];
  return el('details', { 'data-verbeterlus': '' },
    el('summary', {}, `Verbeterlus: ${kaart.length} functies, ${bezig.length} ${bezig.length === 1 ? 'opdracht' : 'opdrachten'} open`),
    v.lus ? el('p', {}, `Tempo: ${v.lus.perWeek} per week. ${v.lus.reden}`) : null,
    scrollVak('Functies', tabel(['Functie', 'Oordeel', 'Weergaven (28 dagen)', 'Gebruikt', 'Waarom'], kaart.map((f) => [f.naam, (FUNCTIE_STATUS[f.status] || [f.status])[0], String(f.bezoek), f.gebruik === null ? '–' : String(f.gebruik), f.reden]), 'Oordeel per functie')),
    bezig.length ? el('ul', {}, ...bezig.map((b) => el('li', {}, el('strong', {}, b.titel), ` ${b.reden || ''}`))) : null,
    effecten.length ? scrollVak('Uitslagen', tabel(['Pagina', 'Aanpak', 'Uitslag', 'Dagen gemeten'], effecten.map((e) => [e.pagina, e.aanpak || '–', UITSLAG[e.uitkomst] || e.uitkomst, String(e.dagen || '–')]), 'Uitslagen van verbeteringen')) : null);
}

const BO_STATUS = { zichtbaar: ['Zichtbaar', 'badge-groen'], wacht: ['Wacht op lezen', 'badge-geel'], verborgen: ['Tekst verborgen', 'badge-grijs'] };
function renderBeoordelingen(lijst) {
  const vak = $('[data-beheer-beoordelingen]');
  if (!lijst.length) return vak.replaceChildren(el('p', { class: 'subtiel' }, 'Nog geen beoordelingen.'));
  const knop = (b, actie, tekst) => el('button', { type: 'button', class: 'knop-licht', 'data-bo-actie': actie, 'aria-label': `${tekst}: ${b.sterren} sterren, ${datumNl(b.aangemaakt)}`, onclick: () => beoordelingZetten(b, actie) }, tekst);
  vak.replaceChildren(
    ...lijst.map((b) =>
      el(
        'article',
        { class: 'client', 'data-beoordeling': b.id, 'data-status': b.status },
        el('header', {}, el('h3', {}, `${b.sterren} van 5 sterren`), b.tekst ? el('span', { class: `badge ${BO_STATUS[b.status][1]}` }, BO_STATUS[b.status][0]) : null),
        el('p', { class: 'subtiel' }, [datumNl(b.aangemaakt, true), b.onderdeel, b.voornaam || 'geen naam'].join(' · ')),
        el('p', { class: 'bericht-tekst' }, b.tekst || '(alleen sterren)'),
        el(
          'p',
          { class: 'pro-knoppen' },
          b.tekst && b.status !== 'zichtbaar' ? knop(b, 'zichtbaar', 'Zet op de site') : null,
          b.tekst && b.status !== 'verborgen' ? knop(b, 'verborgen', 'Verberg tekst') : null,
          knop(b, 'verwijderen', 'Verwijder (nep of misbruik)'),
        ),
      ),
    ),
  );
}

async function beoordelingZetten(b, actie) {
  if (actie === 'verwijderen' && !confirm('Deze beoordeling helemaal verwijderen, ook de score? Doe dit alleen bij nep of misbruik.')) return;
  try {
    renderBeoordelingen(await adapter.rpc('beheer_beoordeling_zetten', { beoordeling: b.id, actie }));
    melding(status, { zichtbaar: 'De tekst komt morgenochtend op de site.', verborgen: 'De tekst is verborgen. De score telt nog mee.', verwijderen: 'De beoordeling is verwijderd.' }[actie], 'ok');
  } catch (e) {
    melding(status, foutTekst(e), 'fout');
  }
}

$$('[data-beheer-uitloggen]').forEach((k) =>
  k.addEventListener('click', async () => {
    await adapter?.uitloggen();
    location.reload();
  }),
);
$('[data-beheer-vernieuwen]')?.addEventListener('click', () => dashboard());

if ($('[data-beheer]')) start();
