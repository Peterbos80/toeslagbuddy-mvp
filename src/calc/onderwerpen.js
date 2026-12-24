// Vaste lijst onderwerpen. Kan Helder een vraag niet beantwoorden, dan telt de
// site alleen welke woorden uit déze lijst erin stonden (bijvoorbeeld
// "thuisbatterij"). De vraag zelf verlaat het apparaat nooit. De
// behoeftescanner (scripts/behoefte.js) ziet zo waar antwoorden ontbreken.
export const ONDERWERPEN = new Set(`
zorgtoeslag huurtoeslag kinderopvangtoeslag kindgebonden kinderbijslag toeslag toeslagen toeslagpartner partner
voorschot definitieve terugbetalen terugvordering betalingsregeling aanmaning dwangbevel herinnering verrekenen
bezwaar herziening ingebrekestelling beschikking brief boete rente uitstel
vermogen spaargeld vermogensgrens erfenis schenking inkomen toetsingsinkomen jaaropgaaf loon salaris bonus vakantiegeld
student studiefinanciering stufi scheiding samenwonen trouwen overlijden zwanger baby geboorte verhuizen kamer studentenhuis
aow pensioen bijstand uitkering ww wajong wia zzp ondernemer werkloos ziek arbeidsongeschikt
mantelzorg pgb wmo verpleeghuis zorgkosten risico zorgverzekering premie
energie thuisbatterij salderen zonnepanelen warmtepomp isolatie internet mobiel
warmtenet stadsverwarming blokverwarming warmterekening noodfonds laadpaal thuisladen ere subsidie isde warmtefonds energiecoach
gemeente postcode stadspas kindpakket pensioenverhoging indexatie minimumloon
huurverhoging huurcontract servicekosten kale huurprijs medebewoner onderhuur
buitenland emigreren emigratie nieuwkomer statushouder verblijfsvergunning nationaliteit
alimentatie kinderalimentatie coouderschap pleegkind gastouder bso kinderdagverblijf opvang
schulden schuldhulp beslag kwijtschelding toeslagenaffaire herstel compensatie energietoeslag inkomenstoeslag
belastingaangifte aangifte heffingskorting teruggave box3
2026 2027 2028 2029
`.trim().split(/\s+/));

/** Woorden uit de vaste lijst die in een tekst voorkomen (hoogstens `max`). */
export function onderwerpenIn(tekst, max = 2) {
  const woorden = String(tekst || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
  return [...new Set(woorden.filter((w) => ONDERWERPEN.has(w)))].slice(0, max);
}
