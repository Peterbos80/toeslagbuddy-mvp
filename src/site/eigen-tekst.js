// Hoeveel eigen tekst heeft een pagina? Google toont alleen advertenties op pagina's met
// genoeg eigen inhoud (Publisher Policies: 'screens without publisher-content' en
// 'replicated content'). Een zin die op meer dan twee pagina's staat, is geen eigen tekst;
// een formulier, menu of script ook niet. Gebruikt bij het bouwen en in de proefkeuring.
export const MIN_ADVERTENTIE = 400; // woorden eigen tekst

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', euro: '€' };
const kaal = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&(\w+|#\d+);/g, (m, e) => ENT[e] ?? (e[0] === '#' ? String.fromCodePoint(Number(e.slice(1))) : ' ')).replace(/\s+/g, ' ').trim();
const woorden = (z) => z.split(' ').length;

export function zinnen(html) {
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
  const tekst = main.replace(/<(script|style|noscript|svg|form|nav|template|aside|q)\b[\s\S]*?<\/\1>/g, ' ');
  return tekst.split(/<\/(?:p|li|h\d|td|th|dd|dt|summary|figcaption|div)>/).flatMap((d) => kaal(d).split(/(?<=[.?!]) /)).filter((z) => woorden(z) >= 4);
}

/** { slug: { eigen, totaal } } voor alle pagina's samen; pagina's = { slug: html }. */
export function eigenTekst(paginas) {
  const per = Object.entries(paginas).map(([slug, html]) => [slug, zinnen(html)]);
  const op = new Map();
  for (const [, z] of per) for (const x of new Set(z)) op.set(x, (op.get(x) || 0) + 1);
  return Object.fromEntries(per.map(([slug, z]) => [slug, {
    eigen: z.reduce((s, x) => s + (op.get(x) <= 2 ? woorden(x) : 0), 0),
    totaal: z.reduce((s, x) => s + woorden(x), 0),
  }]));
}

const ADCODE = /<script async src="https:\/\/pagead2\.googlesyndication\.com[^>]*><\/script>\n?/g;
const ADBLOK = /<div class="advertentie">[\s\S]*?<\/ins><\/div>/g;
export const heeftAdvertentie = (html) => html.includes('pagead2.googlesyndication.com/pagead/js');
export const zonderAdvertentie = (html) => html.replace(ADCODE, '').replace(ADBLOK, '');
