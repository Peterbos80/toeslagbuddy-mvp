// Kan iemand uit naam van toeslagbuddy.nl mailen? Dat voorkomen drie openbare regels in de DNS:
// SPF (wie mag versturen), DKIM (handtekening) en DMARC (wat een ontvanger met een nepmail doet).
export const DOMEIN = 'toeslagbuddy.nl';
const platte = (r) => r.map((x) => (Array.isArray(x) ? x.join('') : String(x)));

export async function mailDns(vraag, domein = DOMEIN) {
  const haal = async (n, t = 'TXT') => { try { return platte(await vraag(n, t)); } catch (e) { return e?.code === 'ENOTFOUND' || e?.code === 'ENODATA' ? [] : null; } };
  const [txt, dmarc] = await Promise.all([haal(domein), haal(`_dmarc.${domein}`)]);
  const dkim = await Promise.all(['brevo1', 'brevo2', 'mail'].map(async (s) => [...((await haal(`${s}._domainkey.${domein}`)) || []), ...((await haal(`${s}._domainkey.${domein}`, 'CNAME')) || [])]));
  if (txt === null || dmarc === null) return [{ wat: 'DNS', ok: null, uitleg: 'niet te lezen' }];
  const spf = txt.filter((r) => /^v=spf1/i.test(r)), beleid = dmarc.filter((r) => /^v=dmarc1/i.test(r)), p = beleid[0]?.match(/\bp=(\w+)/i)?.[1]?.toLowerCase();
  return [
    { wat: 'SPF', ok: spf.length === 1 && /spf\.brevo\.com|sendinblue/i.test(spf[0]) && /[~-]all/.test(spf[0]), uitleg: spf.length === 1 ? 'één regel' : `${spf.length} regels, moet er precies één zijn` },
    { wat: 'DKIM', ok: dkim.some((r) => r.length), uitleg: dkim.some((r) => r.length) ? 'handtekening van Brevo gevonden' : 'geen handtekening gevonden' },
    { wat: 'DMARC', ok: beleid.length === 1 && ['quarantine', 'reject'].includes(p), uitleg: beleid.length ? `p=${p}${p === 'none' ? ': een nepmail wordt nog niet tegengehouden' : ''}` : 'ontbreekt' },
  ];
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const { resolve } = (await import('node:dns')).promises;
  for (const r of await mailDns((n, t) => resolve(n, t))) console.log(`${r.ok === null ? '–' : r.ok ? '✓' : '✗'} Mail ${r.wat}: ${r.uitleg}`);
}
