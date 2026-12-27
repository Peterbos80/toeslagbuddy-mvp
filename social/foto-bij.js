// Welke foto (data/foto-opdrachten.json) hoort bij welk bericht op Instagram en Facebook.
// Is een foto nog niet gekozen, dan krijgt het bericht zijn gewone vormgeving.
import { FOTOS } from '../src/site/fotos.js';

export const FOTO_BIJ = {
  student: 'student-kamer', 'alleenstaande-ouder': 'eenouder-telefoon', 'jong-gezin': 'gezin-opvang', aow: 'ouderen-tafel', flex: 'zzp-werkplaats',
  'huur-geen-max': 'huurder-woning', 'zorgtoeslag-max': 'gezin-keukentafel', 'alo-kop': 'eenouder-verandering', 'opvang-96': 'gezin-opvang', terugbetalen: 'werkende-loonstrook', 'opa-oma': 'ouderen-tafel',
  'seizoen-overstappen': 'zorgverzekering-avond', 'seizoen-voorschot': 'werkende-pauze', 'seizoen-aangifte': 'werkende-loonstrook', 'seizoen-31december': 'huurder-brief',
  // Uitlegvideo's: op Facebook een foto met de titel
  'video-toeslagen': 'radar-ontdekking', 'video-zorgtoeslag': 'zorgverzekering-avond', 'video-zzp': 'zzp-werkplaats', 'video-verpleeghuis': 'familie-dochter-vader', 'video-pro': 'hulpverlener-gesprek',
  'video-na-overlijden': 'familie-dochter-vader',
  // Berichten met een standpunt (social/meningen.js)
  'mening-vanzelf': 'mislopen-gang', 'mening-eenvoudiger': 'aanvragen-opa', 'mening-miljard': 'besparen-tafel', 'mening-premie': 'zorg-ontbijt', 'mening-recht': 'huurder-woning',
  'mening-opvang': 'gezin-opvang', 'mening-brieven': 'huurder-brief', 'mening-zzp': 'zzp-werkplaats', 'mening-doorgeven': 'werkende-loonstrook',
};
export const fotoVoorPost = (post) => FOTOS.find((x) => x.id === (FOTO_BIJ[post.id.replace(/-\d{4}$/, '')] || FOTO_BIJ[post.persona])) || null;
