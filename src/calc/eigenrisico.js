// Vrijwillig eigen risico: loont de premiekorting tegen het extra risico?
// Bron: rijksoverheid.nl (eigen risico zorgverzekering), gecontroleerd op
// 23 december 2026: verplicht eigen risico 2027 € 400; vrijwillig extra
// € 100, € 200, € 300, € 400 of € 500. Kinderen tot 18 jaar: geen eigen risico.

export const VERPLICHT = 400;
export const JAAR_ER = 2027;
export const VRIJWILLIG = [100, 200, 300, 400, 500];

// zorgkosten: wat je dit jaar verwacht aan zorg die onder het eigen risico valt
// extra: gekozen vrijwillig eigen risico; kortingPerMaand: premiekorting daarvoor
export function eigenRisico({ zorgkosten, extra, kortingPerMaand }) {
  const z = Math.max(0, Number(zorgkosten) || 0);
  const v = Number(extra);
  const k = Math.max(0, Number(kortingPerMaand) || 0);
  if (!VRIJWILLIG.includes(v)) return { fout: 'Kies hoeveel vrijwillig eigen risico je overweegt.' };
  if (!(Number(kortingPerMaand) > 0)) return { fout: 'Vul de korting per maand in die je verzekeraar geeft. Die staat op de site van je verzekeraar of in een vergelijker.' };
  if (k * 12 >= v) return { fout: `Bij € ${v} vrijwillig eigen risico kan de korting geen ${String(k).replace('.', ',')} euro per maand zijn: dat is meer dan € ${v} per jaar. Vul de korting in die bij € ${v} hoort.` };
  const korting = Math.round(k * 12 * 100) / 100;
  const zonder = Math.min(z, VERPLICHT);
  const met = Math.min(z, VERPLICHT + v);
  const verschil = Math.round((met - zonder - korting) * 100) / 100; // > 0: vrijwillig kost je geld
  return {
    zorgkosten: z,
    extra: v,
    korting,
    eigenRisicoZonder: zonder,
    eigenRisicoMet: met,
    verschil,
    voordeel: verschil < 0,
    omslagpunt: Math.round((VERPLICHT + korting) * 100) / 100, // boven deze zorgkosten verlies je
    maxWinst: korting,
    maxVerlies: Math.round((v - korting) * 100) / 100,
    maxBetalen: VERPLICHT + v,
  };
}
