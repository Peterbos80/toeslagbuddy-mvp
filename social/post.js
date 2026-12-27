// Plaatst de post(s) van vandaag uit dist/social/kalender.json op Instagram en
// Facebook via de officiële Graph API van Meta (Content Publishing).
//
// Facebook heeft geen sleutel nodig: IFTTT leest social/feed.js. FB_PAGE_TOKEN is alleen extra, om
// op de pagina zelf mee te kijken; verloopt hij, dan gaat alles gewoon door (docs/instagram.md).
// De nummers van de pagina en het gekoppelde Instagram-account zoekt social/meta.js op.
// Ontbreekt een kanaal, dan wordt dat kanaal overgeslagen (proef: alleen tonen).
// Video-posts (type 'video') gaan als Reel; de rest als carrousel/fotobericht.
//
//   node social/post.js                → post van vandaag (Europe/Amsterdam)
//   node social/post.js --datum 2026-10-05
//   node social/post.js --controle     → alleen kijken of de koppeling werkt, niets plaatsen
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aangeboden, feedFouten, nietGeplaatst } from './feed.js';
import { API as adres, koppeling, laatsteBerichten, verslag, voorFacebook } from './meta.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = adres();
const alleenProef = process.argv.includes('--proef');
const meta = await koppeling();
const viaFeed = process.env.FACEBOOK_DIRECT !== 'ja';
for (const regel of verslag(meta)) console.log(viaFeed ? regel.replace(/^✗ Facebook: (.*)$/, '– Meekijken op de pagina kan niet ($1). Dat is niet nodig: IFTTT plaatst via de feed') : regel);
// Zonder sleutel: kloppen de feed en de foto's die IFTTT ophaalt? Zo niet, dan wordt deze run rood.
async function controleerFeed() {
  for (const b of aangeboden(kalender)) console.log(`– aangeboden aan IFTTT op ${b.tijd.slice(0, 10)}: ${b.tekst}`);
  const mis = await feedFouten(kalender, { url: 'https://www.toeslagbuddy.nl' });
  for (const m of mis) console.log(`✗ Facebook-feed: ${m}`);
  if (mis.length) process.exitCode = 1; else console.log("✓ Facebook-feed: berichten en foto's zijn op te halen");
}
// Met een werkende sleutel ook: staat alles uit de feed echt op de pagina? Zo niet, dan wordt deze run rood. De agents en
// de dagelijkse sessie zien dat, zodat een stille storing bij de koppeldienst niet blijft liggen.
const kalender = JSON.parse(readFileSync(join(ROOT, 'dist/social/kalender.json'), 'utf8'));
async function controleerFacebook() {
  if (!meta.pagina || process.env.FACEBOOK_DIRECT === 'ja') return;
  const b = await laatsteBerichten(meta.pagina).catch((e) => (console.log(`! Berichten lezen lukt niet: ${e.message}`), null));
  if (!b) return;
  console.log(`– ${b.length} bericht(en) op de pagina`);
  for (const x of b) console.log(`– ${x.tijd} | foto: ${x.foto ? 'ja' : 'nee'} | ${x.regels} alinea's | openbaar: ${x.openbaar ? 'ja' : 'nee'} | ${x.tekst}`);
  const mist = nietGeplaatst(kalender, b);
  for (const p of mist) console.log(`✗ Facebook: "${p.id}" van ${p.datum} staat in de feed maar niet op de pagina. Kijk op https://ifttt.com/activity`);
  if (mist.length) process.exitCode = 1;
}
if (viaFeed) await controleerFeed();
await controleerFacebook();
if (process.argv.includes('--controle')) process.exit(meta.fout && !viaFeed ? 1 : process.exitCode || 0);
const metInstagram = !!meta.instagram && !alleenProef;
// Zolang de app bij Meta niet openbaar is, ziet alleen de eigenaar wat we zo plaatsen. Daarom
// loopt Facebook via de feed (social/feed.js) en pas met FACEBOOK_DIRECT=ja rechtstreeks.
const metFacebook = !!meta.pagina && !alleenProef && process.env.FACEBOOK_DIRECT === 'ja';
const { id: IG_USER_ID, token: IG_ACCESS_TOKEN } = meta.instagram || {};
const { id: FB_PAGE_ID, token: FB_PAGE_TOKEN } = meta.pagina || {};
const proef = !metInstagram && !metFacebook;

const argDatum = process.argv.indexOf('--datum');
const vandaag =
  argDatum > -1
    ? process.argv[argDatum + 1]
    : new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());

const posts = kalender.filter((p) => p.datum === vandaag);
if (!posts.length) {
  console.log(`Geen post gepland voor ${vandaag}.`);
  process.exit(process.exitCode || 0);
}

async function api(pad, params, token = IG_ACCESS_TOKEN) {
  const res = await fetch(`${API}/${pad}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...params, access_token: token }),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(`${pad}: ${JSON.stringify(data.error || data)}`);
  return data;
}

async function wachtTotKlaar(id) {
  for (let i = 0; i < 60; i++) { // video's (Reels) hebben soms een paar minuten nodig
    const res = await fetch(`${API}/${id}?fields=status_code`, { headers: { Authorization: `Bearer ${IG_ACCESS_TOKEN}` } });
    const { status_code } = await res.json();
    if (status_code === 'FINISHED') return;
    if (status_code === 'ERROR') throw new Error(`Container ${id} gaf een fout`);
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error(`Container ${id} niet op tijd klaar`);
}

// Facebook-pagina: video als Reel-achtige video, anders foto('s) in één bericht
async function naarFacebook(post) {
  const fb = (pad, params) => api(pad, params, FB_PAGE_TOKEN);
  if (post.type === 'video') {
    const v = await fb(`${FB_PAGE_ID}/videos`, { file_url: post.video, description: voorFacebook(post.caption) });
    return v.id;
  }
  const fotos = [];
  for (const url of post.afbeeldingen) fotos.push((await fb(`${FB_PAGE_ID}/photos`, { url, published: 'false' })).id);
  const bericht = { message: voorFacebook(post.caption) };
  fotos.forEach((id, i) => (bericht[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id })));
  return (await fb(`${FB_PAGE_ID}/feed`, bericht)).id;
}

async function naarInstagram(post) {
  let container;
  const alsReel = post.type === 'video' || ((process.env.IG_FORMAT || 'carrousel') === 'reel' && post.video);
  if (alsReel) {
    container = await api(`${IG_USER_ID}/media`, { media_type: 'REELS', video_url: post.video, caption: post.caption, share_to_feed: 'true' });
  } else if (post.afbeeldingen.length === 1) {
    container = await api(`${IG_USER_ID}/media`, { image_url: post.afbeeldingen[0], caption: post.caption });
  } else {
    const kinderen = [];
    for (const url of post.afbeeldingen) {
      const c = await api(`${IG_USER_ID}/media`, { image_url: url, is_carousel_item: 'true' });
      kinderen.push(c.id);
    }
    for (const id of kinderen) await wachtTotKlaar(id);
    container = await api(`${IG_USER_ID}/media`, { media_type: 'CAROUSEL', children: kinderen.join(','), caption: post.caption });
  }
  await wachtTotKlaar(container.id);
  return (await api(`${IG_USER_ID}/media_publish`, { creation_id: container.id })).id;
}

let fouten = 0;
for (const post of posts) {
  console.log(`\n📅 ${post.datum} – ${post.id} (${post.type === 'video' ? 'video' : `${post.afbeeldingen.length} afbeeldingen`})`);
  if (proef) {
    console.log('Proefmodus: niets geplaatst.', post.type === 'video' ? post.video : post.afbeeldingen.join(', '));
    console.log(post.caption);
    continue;
  }
  // Controleer eerst of alles online staat
  for (const url of post.type === 'video' ? [post.video] : post.afbeeldingen) {
    const r = await fetch(url, { method: 'HEAD' });
    if (!r.ok) throw new Error(`Niet bereikbaar (${r.status}): ${url}. Is de site gedeployed?`);
  }
  for (const [naam, aan, doe] of [['Instagram', metInstagram, naarInstagram], ['Facebook', metFacebook, naarFacebook]]) {
    if (!aan) {
      console.log(`– ${naam}: niet gekoppeld, overgeslagen`);
      continue;
    }
    try {
      console.log(`✓ Geplaatst op ${naam} (id ${await doe(post)})`);
    } catch (e) {
      fouten++;
      console.log(`✗ ${naam}: ${e.message}`);
    }
  }
}
if (fouten) process.exitCode = 1;
