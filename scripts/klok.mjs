// Zet de klok van Node vooruit, om te proeven of alles straks ook nog werkt:
//   TB_KLOK=2027-01-02T10:00:00Z node --import ./scripts/klok.mjs build.js
// Alleen voor tests (.github/workflows/jaarcheck.yml): bedragen gelden per
// jaar, en zo zien we een kalenderfout twee weken voordat hij echt optreedt.
// Zonder TB_KLOK doet dit bestand niets.
export function verschoven(Echt, doel) {
  const verschil = Echt.parse(doel) - Echt.now();
  if (Number.isNaN(verschil)) throw new Error(`TB_KLOK is geen datum: ${doel}`);
  return class extends Echt {
    constructor(...a) {
      if (a.length) super(...a);
      else super(Echt.now() + verschil);
    }
    static now() {
      return Echt.now() + verschil;
    }
  };
}

if (process.env.TB_KLOK) globalThis.Date = verschoven(globalThis.Date, process.env.TB_KLOK);
