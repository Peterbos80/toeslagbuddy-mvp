// Chief AI Orchestrator: één run van de hele agentorganisatie.
//   1. slot pakken, vastgelopen werk vrijgeven, afgerond werk van Claude afvinken
//   2. besluiten van de eigenaar verwerken
//   3. bepalen wat aan de beurt is, op volgorde van waarde, kans, tijd en risico
//   4. taken uitvoeren, keuren, opslaan en vervolgtaken aan andere agents geven
//   5. op maandag het weekrapport, daarna het openbare opdrachtenbord (zonder namen)
import { TAKEN } from './register.js';
import { aanDeBeurt, nieuwRitme, prioriteit, wachttijd, magZelf, keurLead, keurUitkomst, week } from './kern.js';
import { maakRapport } from './rapport.js';
import * as markt from './taken/markt.js';
import * as leads from './taken/leads.js';
import * as groei from './taken/groei.js';
import * as verkoop from './taken/verkoop.js';
import * as partners from './taken/partners.js';
import * as meten from './taken/cijfers.js';
import { inzichten } from './taken/inzichten.js';
import * as product from './taken/product.js';
import * as techniek from './taken/techniek.js';

const cijfers = { ...meten, inzichten };

const MODULES = { markt, leads, groei, verkoop, partners, cijfers, product, techniek };
export const uitvoerderVan = (soort) => { const [a, t] = soort.split('.'); return MODULES[a]?.[t]; };
const VERZAMELEN = ['leads.zoeken', 'leads.verrijken', 'leads.actualiseren'];

/** Vervolgtaken aanvullen met prioriteit en afzender. */
const vervolgen = (lijst, van) => lijst.map((v) => ({ ...v, van, prioriteit: v.prioriteit ?? prioriteit(TAKEN[v.soort] || { waarde: 5, kans: 0.5, minuten: 2 }) }));

export async function voerUit(taak, ctx) {
  const { opslag } = ctx;
  const t = TAKEN[taak.soort], doe = uitvoerderVan(taak.soort);
  if (!t || !doe) throw new Error(`onbekende taak ${taak.soort}`);
  if (t.agent !== taak.agent) throw new Error(`${taak.soort} hoort bij ${t.agent}, niet bij ${taak.agent}`);
  if (!magZelf(t.actie)) throw new Error(`${taak.soort} heeft toestemming van de eigenaar nodig`);
  const u = await doe(ctx, taak.invoer || {});
  // Kwaliteitspoort: afgekeurde leads worden geteld, niet opgeslagen
  const goed = [], afgekeurd = {};
  for (const l of u.leads || []) { const f = keurLead(l); if (f.length) f.forEach((x) => (afgekeurd[x] = (afgekeurd[x] || 0) + 1)); else goed.push(l); }
  const r = await opslag.leads(goed);
  const uitkomst = { samenvatting: u.samenvatting, nieuw: u.nieuw ?? r.nieuw, bronnen: u.bronnen || [], let_op: [u.let_op, Object.keys(afgekeurd).length ? `Afgekeurd: ${Object.entries(afgekeurd).map(([k, n]) => `${n}× ${k}`).join(', ')}.` : ''].filter(Boolean).join(' ') };
  const fout = keurUitkomst({ ...u, ...uitkomst });
  if (fout.length) throw new Error(`afgekeurd: ${fout.join(', ')}`);
  uitkomst.leads = r;
  uitkomst.gemeten = await opslag.meet(u.metingen || []);
  uitkomst.vervolg = await opslag.taken(vervolgen(u.vervolg || [], taak.agent));
  uitkomst.besluiten = await opslag.besluiten(u.besluiten || []);
  return uitkomst;
}

export async function draai(ctx, { maxTaken = 24, maxMs = 12 * 60000, rapport = null, klok = Date.now } = {}) {
  const { opslag, lees, nu } = ctx;
  const start = klok();
  const stand = { gedaan: [], mislukt: [], rapport: null, bord: null };
  if (!(await opslag.slot(ctx.wie || 'handmatig'))) return { ...stand, bezet: true };
  try {
    await opslag.vrijgeven();
    await opslag.afvinken(lees('data/agents/klaar.json')?.klaar || []);
    await opslag.sql(`update agents.besluiten set verwerkt = now() where verwerkt is null and antwoord in ('ja', 'nee') returning id`);

    const ritmes = await opslag.geheugen('ritmes', {});
    const gewichten = (await opslag.geheugen('geleerd', {})).gewichten || {};
    await opslag.taken(aanDeBeurt(ritmes, nu, gewichten));

    while (stand.gedaan.length + stand.mislukt.length < maxTaken && klok() - start < maxMs) {
      const pauze = (await opslag.geheugen('pauze', {})).verzamelen;
      const taak = await opslag.pak(pauze ? VERZAMELEN : []);
      if (!taak) break;
      const t0 = klok();
      try {
        const u = await voerUit(taak, ctx);
        await opslag.klaar(taak.id, u);
        await opslag.log(taak.agent, u.samenvatting + (u.let_op ? ` Let op: ${u.let_op}` : ''), { taak: taak.id, niveau: u.let_op ? 'let-op' : 'info', ms: klok() - t0 });
        if (taak.sleutel === taak.soort) ritmes[taak.soort] = { laatst: nu.toISOString(), dagen: nieuwRitme(TAKEN[taak.soort], ritmes[taak.soort]?.dagen, u.nieuw) };
        stand.gedaan.push({ soort: taak.soort, nieuw: u.nieuw, let_op: Boolean(u.let_op) });
      } catch (e) {
        const uren = wachttijd(Number(taak.pogingen));
        await opslag.mislukt(taak.id, e.message, uren);
        await opslag.log(taak.agent, `${taak.soort} mislukt: ${e.message}`, { taak: taak.id, niveau: 'fout', ms: klok() - t0 });
        // Een terugkerende taak die definitief mislukt, komt pas in het volgende ritme terug
        if (uren === null && taak.sleutel === taak.soort) ritmes[taak.soort] = { laatst: nu.toISOString(), dagen: TAKEN[taak.soort]?.elk || 7 };
        stand.mislukt.push({ soort: taak.soort });
      }
      await opslag.onthoud('ritmes', ritmes);
    }

    // Weekrapport: op maandag, één keer per week (of als erom gevraagd wordt)
    const w = week(nu);
    const bestaat = (await opslag.sql(`select 1 as x from agents.rapporten where week = '${w}'`)).length > 0;
    if (rapport === true || (rapport === null && nu.getUTCDay() === 1 && !bestaat)) stand.rapport = await maakRapport(ctx, { week: w, mail: !bestaat });
    stand.bord = await opslag.takenOver('claude');
    return stand;
  } finally {
    await opslag.vrij();
  }
}

/** Openbaar opdrachtenbord: alleen aantallen en opdrachten zonder namen van organisaties. */
export function bordMarkdown(stand, nu) {
  const regel = (t) => `- [ ] \`${t.sleutel}\` **${String(t.invoer?.titel || t.soort).replace(/[<>]/g, '')}**${t.invoer?.reden ? ` (${String(t.invoer.reden).replace(/[<>]/g, '')})` : ''}${/^https:\/\/github\.com\//.test(t.invoer?.link || '') ? ` [run](${t.invoer.link})` : ''}`;
  return `Automatisch bijgewerkt door de orkestrator op ${nu.toISOString().slice(0, 16).replace('T', ' ')} UTC. Uitleg: \`docs/agents.md\`.

Laatste run: ${stand.gedaan.length} taken klaar, ${stand.mislukt.length} mislukt.

## Opdrachten voor de dagelijkse werksessie
${(stand.bord || []).map(regel).join('\n') || '_Geen._'}

Klaar? Zet in \`data/agents/klaar.json\` de sleutel, bij een verbetering als \`{ "sleutel", "commit", "wat" }\`; de volgende run vinkt hem af. Leads, omzet en rapporten staan alleen in /beheer/.`;
}
