// Het eigen postvak van de saleshunter: versturen en antwoorden lezen (Gmail met app-wachtwoord).
// Apart van Brevo, want Brevo staat geen mail toe naar adressen die van websites komen.
//   node agents/postvak.js      kan ik inloggen, versturen en lezen? Verstuurt niets.
// Het log is openbaar: geen adressen, geen onderwerpen en geen inhoud. Ook niets over het wachtwoord, zoals de lengte.
export const MAX_PER_DAG = 10;

/** Leest de geheimen. Spaties in het app-wachtwoord mogen; een gewoon wachtwoord herkennen we. */
export function gegevens(env = process.env) {
  const adres = String(env.MAIL_ADRES || '').trim().toLowerCase(), wachtwoord = String(env.MAIL_WACHTWOORD || '').replace(/\s+/g, '');
  if (!adres && !wachtwoord) return { fout: 'MAIL_ADRES en MAIL_WACHTWOORD staan nog niet in GitHub.' };
  if (!adres) return { fout: 'MAIL_ADRES ontbreekt in GitHub.' };
  if (!wachtwoord) return { fout: 'MAIL_WACHTWOORD ontbreekt in GitHub.' };
  if (!/^[^@\s]+@(gmail|googlemail)\.com$/.test(adres)) return { fout: 'MAIL_ADRES is geen Gmail-adres.' };
  if (!/^[a-z]{16}$/i.test(wachtwoord)) return { fout: 'MAIL_WACHTWOORD is geen app-wachtwoord van Google: dat zijn precies 16 letters.' };
  return { adres, wachtwoord };
}

/** Waarom ging het mis? In gewone taal, zonder iets uit de melding van de server over te nemen. */
export const uitleg = (e) => (/auth|535|534|credentials|login/i.test(`${e?.code} ${e?.responseCode} ${e?.message} ${e?.responseText || ''}`) || e?.authenticationFailed
  ? 'Google weigert de inlog. Maak een nieuw app-wachtwoord in het account van MAIL_ADRES.'
  : /timeout|TIMEDOUT|ECONN|ENOTFOUND|EAI/i.test(`${e?.code} ${e?.message}`) ? 'Geen verbinding met Gmail; later opnieuw proberen.' : 'Onbekende fout.');

export async function verzender(g) {
  const { createTransport } = (await import('nodemailer')).default;
  return createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: g.adres, pass: g.wachtwoord }, connectionTimeout: 20000, greetingTimeout: 20000, socketTimeout: 30000 });
}
export async function lezer(g) {
  const { ImapFlow } = await import('imapflow');
  return new ImapFlow({ host: 'imap.gmail.com', port: 993, secure: true, auth: { user: g.adres, pass: g.wachtwoord }, logger: false });
}

export async function proef({ env = process.env, maakVerzender = verzender, maakLezer = lezer } = {}) {
  const g = gegevens(env);
  if (g.fout) return { klaar: false, regels: [`– Postvak: ${g.fout}`] };
  const regels = [];
  let goed = 0;
  try { const t = await maakVerzender(g); await t.verify(); t.close?.(); regels.push('✓ Postvak: versturen mag'); goed++; } catch (e) { regels.push(`✗ Postvak, versturen: ${uitleg(e)}`); }
  try {
    const l = await maakLezer(g);
    l.on?.('error', () => {});
    await l.connect(); await l.mailboxOpen('INBOX', { readOnly: true }); await l.logout();
    regels.push('✓ Postvak: antwoorden lezen mag'); goed++;
  } catch (e) { regels.push(`✗ Postvak, lezen: ${uitleg(e)}`); }
  return { klaar: goed === 2, regels };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await proef();
  console.log(r.regels.join('\n'));
}
