// Alle teksten die we vooraf inspreken: de video's en vaste zinnen op de site.
//   node scripts/video/zinnen.js --video /tmp/video.json --site /tmp/site.json --alles /tmp/alles.json
// Alleen teksten zonder bedragen van een bezoeker: die blijven op het apparaat en worden nooit ingesproken.
import { writeFileSync } from 'node:fs';
import { VIDEOS } from './uitleg-scenes.js';
import nl from '../../src/i18n/nl.js';

export const videoZinnen = () => Object.fromEntries(VIDEOS.flatMap((v) => v.scenes.map((s, i) => [`${v.id}-${i + 1}`, s.tekst])));
export const siteZinnen = () => Object.fromEntries(nl.uitleg.intro.map((t, i) => [`site-intro-${i + 1}`, t]));

if (import.meta.url === `file://${process.argv[1]}`) {
  const naar = (vlag) => { const i = process.argv.indexOf(vlag); return i > 0 ? process.argv[i + 1] : null; };
  for (const [vlag, zinnen] of [['--video', videoZinnen()], ['--site', siteZinnen()], ['--alles', { ...videoZinnen(), ...siteZinnen() }]]) {
    if (!naar(vlag)) continue;
    writeFileSync(naar(vlag), JSON.stringify(zinnen, null, 1));
    console.log(`${Object.keys(zinnen).length} teksten → ${naar(vlag)}`);
  }
}
