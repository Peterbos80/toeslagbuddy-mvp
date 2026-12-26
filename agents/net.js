// Verkeer naar buiten, zonder iets van Node: werkt in GitHub Actions én in de Edge Function.

/** Openbare pagina ophalen: met tijdslimiet, maximale grootte en een neutrale naam. */
export async function haal(url, { ms = 20000, max = 3e6 } = {}) {
  try {
    if (!/^https?:\/\//.test(url)) return { status: 0, tekst: '', fout: 'geen webadres' };
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; bronnencheck/1.0)', 'accept-language': 'nl' }, redirect: 'follow', signal: AbortSignal.timeout(ms) });
    if (Number(r.headers.get('content-length')) > max) return { status: 413, tekst: '', url: r.url };
    const buf = new Uint8Array(await r.arrayBuffer());
    const soort = r.headers.get('content-type') || '';
    return { status: r.status, tekst: new TextDecoder(/iso-8859-1|windows-1252/i.test(soort) ? 'windows-1252' : 'utf-8').decode(buf.subarray(0, max)), url: r.url };
  } catch (e) { return { status: 0, tekst: '', fout: e.name === 'TimeoutError' ? 'duurde te lang' : (e.cause?.code || e.message) }; }
}

/** Mail via Brevo: platte tekst, namens de eigenaar, met een afmeldkop voor mailprogramma's. */
export function maakVerstuurder(sleutel, haalFn = fetch) {
  if (!sleutel) return null;
  return async ({ adres, onderwerp, tekst, html, afmelden, tags = ['organisaties'], van = 'Peter Bos (ToeslagBuddy)' }) => {
    try {
      const r = await haalFn('https://api.brevo.com/v3/smtp/email', {
        method: 'POST', headers: { 'api-key': sleutel, 'content-type': 'application/json', accept: 'application/json' }, signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ sender: { name: van, email: 'info@toeslagbuddy.nl' }, replyTo: { email: 'info@toeslagbuddy.nl' }, to: [{ email: adres }], subject: onderwerp, textContent: tekst, ...(html ? { htmlContent: html } : {}), ...(afmelden ? { headers: { 'List-Unsubscribe': `<${afmelden}>` } } : {}), tags }),
      });
      return r.ok ? 'ok' : 'geweigerd';
    } catch { return 'onzeker'; }
  };
}
