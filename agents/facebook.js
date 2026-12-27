// Wat staat er op de Facebook-pagina? Voor het dagverslag: volgers, de laatste berichten,
// wat ontbreekt en wat er als volgende komt. Alleen lezen; dit bestand plaatst nooit iets.
import { kalender } from '../social/content.js';
import { fbTekst, inFeed, nietGeplaatst } from '../social/feed.js';
import { koppeling, laatsteBerichten, volgers } from '../social/meta.js';

const iso = (d) => new Date(d).toISOString().slice(0, 10);
const kop = (p) => fbTekst(p).split('\n')[0];

/** → null (niet gekoppeld), { fout } of { volgers, berichten, mist, volgende, let } */
export async function facebookStand({ env = process.env, haal = fetch, nu = new Date(), start, url }) {
  if (!env.FB_PAGE_TOKEN) return null;
  try {
    const k = await koppeling(env, haal);
    if (!k.pagina) return { fout: k.fout || 'de pagina is niet gevonden' };
    const berichten = await laatsteBerichten(k.pagina, env, haal), t = +new Date(nu);
    const posts = kalender(start, { van: iso(t - 7 * 864e5), tot: iso(t + 14 * 864e5), url });
    const staat = (p) => berichten.some((b) => b.tekst.length > 9 && kop(p).startsWith(b.tekst.slice(0, 40)) && Date.parse(b.tijd) > t - 7 * 864e5);
    const volgende = posts.find((p) => p.datum > iso(t) && inFeed(p) && !staat(p));
    return {
      volgers: await volgers(k.pagina, env, haal).catch(() => null),
      berichten: berichten.slice(0, 5).map((b) => ({ dag: b.tijd.slice(0, 10), tekst: b.tekst || 'Foto zonder tekst', openbaar: b.openbaar })),
      mist: nietGeplaatst(posts, berichten, t).map((p) => ({ dag: p.datum, tekst: kop(p) })),
      volgende: volgende ? { dag: volgende.datum, tekst: kop(volgende) } : null,
    };
  } catch (e) {
    return { fout: String(e.message).replace(/EAA\w+/g, '…').slice(0, 120) };
  }
}
