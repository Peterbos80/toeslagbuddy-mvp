// Browsers zonder color-mix() (iPhone tot en met iOS 16.1, Firefox tot 113) laten
// zo'n kleur helemaal weg: dan verdwijnen randen en achtergronden. Dit zet voor die
// browsers onderaan de stylesheet dezelfde regels met de kleur die het dichtst in de
// buurt komt. Een extra regel ervóór werkt niet, omdat er var() in staat.
const ARG = '(?:var\\((?:[^()]|\\([^()]*\\))*\\)|[^,()]+)';
const MIX = new RegExp(`color-mix\\(in srgb,(${ARG}) (\\d+)%,(${ARG})\\)`, 'g');
export const zonderMix = (w) => w.replace(MIX, (_, a, p, b) => (b === 'transparent' || Number(p) >= 50 ? a : b));

export function metTerugval(css) {
  const uit = [];
  // Loop door de regels; onthoud in welke @media we zitten
  const loop = (s, omhulsels) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open < 0) return;
      const kop = s.slice(i, open).replace(/^[;}]+/, '').split(';').pop();
      let diep = 1, j = open + 1;
      while (diep && j < s.length) { if (s[j] === '{') diep++; else if (s[j] === '}') diep--; j++; }
      const binnen = s.slice(open + 1, j - 1);
      if (/^@(media|supports)/.test(kop)) loop(binnen, [...omhulsels, kop]);
      else if (!kop.startsWith('@') && binnen.includes('color-mix(')) {
        const d = binnen.split(/;(?![^(]*\))/).filter((x) => x.includes('color-mix(')).map(zonderMix).join(';');
        uit.push(omhulsels.map((o) => `${o}{`).join('') + `${kop}{${d}}` + '}'.repeat(omhulsels.length));
      }
      i = j;
    }
  };
  loop(css, []);
  return uit.length ? `${css}@supports not (color:color-mix(in srgb,red 50%,blue)){${uit.join('')}}` : css;
}
