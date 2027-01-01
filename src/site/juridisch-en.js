// English legal pages: a translation of the privacy statement. The Dutch texts in juridisch.js are binding; keep both in step
// when one changes (docs/i18n.md). Not legal advice: have a lawyer check them.
import { VERSIE_JURIDISCH } from './juridisch.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mail = (adres) => `<a href="mailto:${adres}">${adres}</a>`;
const PRIVACY_MAIL = 'privacy@toeslagbuddy.nl';
const SECURITY_MAIL = 'security@toeslagbuddy.nl';
const nl = (href, titel) => `<a href="${href}" hreflang="nl" lang="nl">${titel}</a>`;

// Company details; empty fields show 'to follow' so the owner sees what is missing
function gegevensLijst(config) {
  const b = config.bedrijf || {};
  const naam = b.naam || b.handelsnaam || config.naam;
  const handelsnaam = b.handelsnaam || config.naam;
  const plaats = b.adres || b.vestigingsplaats || '';
  const rij = (k, v) => `<li><strong>${k}:</strong> ${v ? esc(v) : '<em>to follow</em>'}</li>`;
  return `<ul>
${rij('Name', naam)}
${handelsnaam !== naam ? rij('Trade name', handelsnaam) : ''}
${rij(b.adres ? 'Business address' : 'Place of business', plaats)}
${rij('Chamber of Commerce (KvK) number', b.kvk || '')}
${rij('VAT identification number', b.btwId || '')}
<li><strong>Email:</strong> ${mail(b.email || 'info@toeslagbuddy.nl')}</li>
<li><strong>Privacy questions:</strong> ${mail(PRIVACY_MAIL)}</li>
<li><strong>Report a security problem:</strong> ${mail(SECURITY_MAIL)}</li>
</ul>`;
}

const tabel = (koppen, rijen, label) =>
  `<div class="tabel-scroll" tabindex="0" role="region" aria-label="${label}"><table class="juridisch-tabel"><thead><tr>${koppen.map((k) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${rijen
    .map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;

// ───────────────────────────── PRIVACY (translation) ─────────────────────────────
export function privacyBodyEn({ config }) {
  const a = config.analytics;
  const stats = a.plausibleDomain ? 'Plausible Insights (Estonia; servers in Germany)' : a.goatcounterCode ? 'GoatCounter (EU)' : '';
  const web3forms = !!config.formulieren?.accessKey;
  const hosting =
    config.hosting === 'transip'
      ? ['TransIP (the Netherlands)', 'Data stays in the Netherlands.']
      : ['GitHub Pages (GitHub Inc., United States)', 'GitHub is covered by the EU-US Data Privacy Framework.'];
  const naam = (config.bedrijf && (config.bedrijf.naam || config.bedrijf.handelsnaam)) || config.naam;

  const rijen = [
    ['Calculators and allowances check', 'What you enter: income, rent, assets, children and age', 'Making the calculation', 'Nobody. The calculation happens on your own device. We do not receive this data', 'Not with us'],
    ['Allowance guard for the self-employed', 'Your saved checks (profit, income, date)', 'Your own overview, only if you click ‘Bewaar’ (save)', 'Nobody. It is only stored in your own browser', 'Until you delete it'],
    ['Mijn Buddy', 'What you tick: whether you rent, receive an allowance or have a varying income, birth month and nickname of your children, end dates of your contracts and what you have ticked off', 'Making your own timeline and calendar file', 'Nobody. It is stored only in your own browser', 'Until you delete it'],
    ['Client list (for social workers)', 'The client data a social worker loads', 'The check for the social worker', 'Nobody. The check runs in the social worker’s browser and nothing is sent. The social worker is responsible for this data', 'Not with us'],
    [
      'Messages through the contact form',
      'Name, email address and your message',
      'Answering your question. Legal basis: legitimate interest (f)',
      web3forms
        ? 'Web3Forms (Web3Creative, India). Please note: according to the EU, India does not have an adequate level of protection. We therefore use standard contractual clauses. We are moving to a service in the EU'
        : 'Supabase (Frankfurt) and Brevo (France), which forwards the message to our mailbox',
      'In the database 90 days. In our mailbox as long as needed to handle your question, up to 12 months',
    ],
    ['Email to info@, privacy@ or security@', 'Your email address and your message', 'Answering your question. Legal basis: legitimate interest (f)', 'Our email provider (forwarding to our mailbox)', 'Up to 12 months'],
    ['Visiting the website (hosting)', 'IP address, requested page, browser and time in the server log', 'Keeping the website running safely. Legal basis: legitimate interest (f)', `${hosting[0]}. ${hosting[1]}`, 'Decided by the hosting provider; we do not use these logs'],
    ...(config.pro?.supabaseUrl
      ? [['Our own visitor counter', 'Daily totals only: page viewed, the website you came from (domain only), phone or computer, whether a calculator was started and finished, loading speed, errors, whether a partner link came into view and clicks on partner links. Never what you enter. On the page for social workers: only the visit, that the check or example was used and that a form was sent, never the number of clients or anything from a list. No cookies and no recognition of individuals', 'Seeing what helps visitors and improving the site. Legal basis: legitimate interest (f)', 'Supabase (Frankfurt). Your IP address is technically needed for the connection; we do not store it with the totals. Not on the admin page', 'Totals: 400 days']]
      : []),
    [
      'Visitor statistics',
      stats ? 'Anonymous totals: page visited, referring site, country, type of device. No cookies, no IP address stored' : '–',
      stats ? 'Seeing which pages help. Legal basis: legitimate interest (f)' : 'We currently do not use statistics',
      stats ? `${stats}. Not on the page for social workers and the admin page` : '–',
      stats ? 'Totals only' : '–',
    ],
    [
      'Advertising',
      config.adsense.client ? 'Cookies and advertising IDs, only if you give permission' : '–',
      config.adsense.client ? 'Showing adverts. Legal basis: consent (a)' : 'We currently do not show third-party adverts',
      config.adsense.client ? 'Google Ireland / Google LLC (US, Data Privacy Framework). Not on the page for social workers and the admin page' : '–',
      config.adsense.client ? 'See Google’s privacy policy; you can withdraw your consent at any time' : '–',
    ],
    ...(config.nieuwsbrief.formAction ? [['Newsletter', 'Email address', 'Sending you the newsletter. Legal basis: consent (a)', 'Our newsletter service', 'Until you unsubscribe']] : []),
  ];

  return `
<p class="let-op"><strong>Translation.</strong> This is an English translation of our ${nl('/privacy/', 'privacyverklaring')}. If the two differ, the Dutch version is binding.</p>
<p class="subtiel">Translation of the Dutch version of ${esc(VERSIE_JURIDISCH)}.</p>
<h2>In short</h2>
<ul>
<li><strong>What you enter in the calculators stays on your own device.</strong> We do not receive it.</li>
<li><strong>You do not need an account.</strong> Mijn Buddy and the check for social workers also store everything only on your own device.</li>
<li><strong>We do process messages</strong> you send us through the contact form or by email. That data is stored in the EU.</li>
<li><strong>No tracking cookies of our own.</strong> No third-party scripts run on the page for social workers and the admin page.</li>
</ul>

<h2>Who are we?</h2>
<p>${esc(naam)} is responsible for processing personal data on this website, as described in this privacy statement.</p>
${gegevensLijst(config)}

<h2>Which data, why and for how long?</h2>
${tabel(['Part', 'Which data', 'Why (purpose and legal basis)', 'Who helps us (where)', 'How long'], rijen, 'Which data we process')}

<h2>Storage on your own device</h2>
<p>We do not use tracking cookies. Some parts do store something in your browser’s storage (<code>localStorage</code>). This is needed to make those parts work, so we do not ask for permission. It stays on your device.</p>
<ul>
<li><strong>Allowance guard:</strong> your saved checks, only if you click ‘Bewaar’ (save). Delete them with ‘Alles wissen’ (delete all).</li>
<li><strong>ToeslagenRadar:</strong> your answers and what you ticked off, only if you click ‘Bewaar op dit apparaat’ (save on this device). Delete it with ‘Wis mijn lijst’ (delete my list).</li>
<li><strong>Mijn Buddy:</strong> what you ticked and what you ticked off. Delete it with ‘Wis alles’ (delete all).</li>
<li><strong>Checklist after a death:</strong> which steps you ticked off.</li>
<li><strong>Larger text:</strong> whether you turned on the larger letters.</li>
</ul>

<h2>Not being counted</h2>
<p>We only count totals and do not recognise anyone. Do you not want to be counted? Switch it off on this device. Your browser only remembers that choice.</p>
<div data-meetellen hidden><p role="status"></p><p><button type="button" class="knop-licht">Do not count this device</button></p></div>

<h2>Reading aloud and videos</h2>
<p>The read-aloud button and the explanation by a persona only use a voice that runs on your own device. If there is none, you only see the subtitles. That way no text with your amounts goes to a speech service. The AI videos (Dutch only) were made in advance with HeyGen. Your data does not go to HeyGen: your personal amounts are only in the subtitles on your own device.</p>

<h2>Partner links</h2>
<p>Some links to comparison websites are partner links. If you click one and sign up for something, we may receive a fee. You do not pay anything extra. After you click, the privacy rules of that website apply.</p>

<h2>Data outside the EU</h2>
<p>Our database is in the EU (Frankfurt). Supabase is an American company, so the standard contractual clauses of the European Commission apply. ${config.hosting === 'transip' ? '' : 'GitHub (hosting of the website) is covered by the EU-US Data Privacy Framework. '}We never sell your data and we do not use it for profiling or automated decisions.</p>

<h2>Client data of social workers</h2>
<p>Do you check a client list as a financial administrator, budget coach or debt counsellor on the ${nl('/hulpverleners/', 'page for social workers')} (in Dutch)? Then you remain responsible for your clients’ data. The check runs in your own browser and nothing is sent to us. Columns with a name, BSN, date of birth, address, IBAN, email address or phone number are removed automatically. Because client data does not reach us, we are not a processor for it.</p>

<h2>Your rights</h2>
<p>You may ask us:</p>
<ul>
<li>which data we hold about you (access), and for a copy;</li>
<li>to correct or complete your data;</li>
<li>to delete your data;</li>
<li>to do less with your data (restriction);</li>
<li>to give you your data in a file, so you can use it elsewhere (portability).</li>
</ul>
<p>Do we use your data on the basis of legitimate interest? Then you may object. Did you give consent? Then you can always withdraw it.</p>
<p>Want to use one of these rights? Email us: ${mail(PRIVACY_MAIL)}, in English or Dutch. We reply within one month. Sometimes we ask you to show that the data is yours.</p>
<p><strong>Complaint?</strong> Please tell us first, so we can look for a solution together. You may also always complain to the Dutch Data Protection Authority, the <a href="https://autoriteitpersoonsgegevens.nl/en" rel="noopener">Autoriteit Persoonsgegevens</a>.</p>

<h2>Security and data breaches</h2>
<p>We protect data with appropriate measures, such as encrypted connections, strict access rules in the database and two-factor authentication for administrators. If something does go wrong, we report a data breach to the Autoriteit Persoonsgegevens within 72 hours where required, and we inform you if the risk to you is high.</p>

<h2>Changes</h2>
<p>If anything changes in how we handle data, we update this statement. The date of the latest version is at the top.</p>`;
}
