// Kleine bouwstenen voor het dossier: velden, bedragen, en een tekst die je kunt kopiëren, printen of bewaren.
import { useId, useState, type ReactNode } from "react";
import { useNotify } from "ra-core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getal, type Stuk } from "./dossier";

export const KEUZE = "h-10 w-full rounded-md border bg-background px-3 text-sm";
export const Kop = ({ children }: { children: ReactNode }) => <h3 className="text-base font-semibold">{children}</h3>;
export const Zacht = ({ children }: { children: ReactNode }) => <p className="text-muted-foreground">{children}</p>;
export const Melding = ({ soort = "let", children }: { soort?: "goed" | "let" | "fout" | "info"; children: ReactNode }) => (
  <p className={`rounded-xl p-3 ${{ goed: "bg-[#ddf5ea] text-[#075a45]", let: "bg-[#fff5d9] text-[#6f4e00]", fout: "bg-[#fde8e6] text-[#8c1c13]", info: "bg-[#e3f1fd] text-[#12283c]" }[soort]}`}>{children}</p>
);
export const Bron = ({ bron }: { bron?: [string, string] }) => (bron ? <a className="underline" href={bron[1]} target="_blank" rel="noopener noreferrer">{bron[0]}</a> : null);

type VeldProps = { naam: string; label: string; waarde?: string | number; soort?: "tekst" | "geld" | "datum" | "lang"; verplicht?: boolean; opVerander?: (w: string) => void; hint?: string };
export function Veld({ naam, label, waarde = "", soort = "tekst", verplicht, opVerander, hint }: VeldProps) {
  const id = useId(), hulp = hint ? `${id}h` : undefined;
  const deel = { id, name: naam, required: verplicht, "aria-describedby": hulp, ...(opVerander ? { value: waarde, onChange: (e: { target: { value: string } }) => opVerander(e.target.value) } : { defaultValue: waarde }) };
  return (
    <div className="space-y-1 min-w-0">
      <Label htmlFor={id}>{label}</Label>
      {soort === "lang" ? <Textarea {...deel} rows={4} /> : <Input {...deel} type={soort === "datum" ? "date" : "text"} inputMode={soort === "geld" ? "decimal" : undefined} autoComplete="off" className="h-10" />}
      {hint ? <p id={hulp} className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
export function Kies({ naam, label, waarde, opties, opVerander, stil }: { naam: string; label: string; waarde?: string; opties: [string, string][] | [string, [string, string][]][]; opVerander?: (w: string) => void; stil?: boolean }) {
  const id = useId(), groep = Array.isArray(opties[0]?.[1]);
  const lijst = (l: [string, string][]) => l.map(([w, t]) => <option key={w} value={w}>{t}</option>);
  return (
    <div className="space-y-1 min-w-0">
      {stil ? null : <Label htmlFor={id}>{label}</Label>}
      <select id={id} name={naam} aria-label={stil ? label : undefined} className={KEUZE} {...(opVerander ? { value: waarde ?? "", onChange: (e) => opVerander(e.target.value) } : { defaultValue: waarde })}>
        {groep ? (opties as [string, [string, string][]][]).map(([g, l]) => (g ? <optgroup key={g} label={g}>{lijst(l)}</optgroup> : lijst(l))) : lijst(opties as [string, string][])}
      </select>
    </div>
  );
}
export const formulier = (f: HTMLFormElement) => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()])) as Record<string, string>;

/** Hetzelfde, maar een bedrag als 1.285,40 wordt een getal waar de brieven en stukken mee kunnen rekenen. */
export const metBedragen = (f: HTMLFormElement, velden: Record<string, [string, string]>) => Object.fromEntries(Object.entries(formulier(f)).map(([k, v]) => [k, velden[k]?.[1] === "geld" && v ? String(getal(v)) : v]));

const veilig = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Een brief of stuk: eerst zelf nalezen en aanpassen, dan kopiëren, printen of bewaren. */
export function Tekst({ stuk, naam }: { stuk: Stuk; naam: string }) {
  const [tekst, zet] = useState(stuk.tekst), meld = useNotify(), id = useId();
  const print = () => {
    const vak = document.createElement("div"); vak.id = "tb-print"; vak.textContent = tekst; document.body.append(vak);
    window.addEventListener("afterprint", () => vak.remove(), { once: true }); window.print();
  };
  // Een lange brief past niet in een maillink: dan staat hij klaar om te plakken
  const mail = () => {
    const kort = `mailto:?subject=${encodeURIComponent(stuk.titel)}`, heel = `${kort}&body=${encodeURIComponent(tekst.replace(/\n/g, "\r\n"))}`;
    if (heel.length < 1900) { location.href = heel; return; }
    navigator.clipboard.writeText(tekst).then(() => { meld("De brief is gekopieerd. Plak hem in de mail.", { type: "success" }); location.href = kort; }, () => meld("Kopiëren lukt niet. Selecteer de tekst en kopieer hem zelf.", { type: "error" }));
  };
  const bewaar = () => {
    const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>${veilig(stuk.titel)}</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt">${tekst.split("\n").map((r) => `<p style="margin:0">${veilig(r) || "&nbsp;"}</p>`).join("")}</body></html>`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff", html], { type: "application/msword" })); a.download = `${naam}.doc`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return (
    <div className="space-y-2" data-stuk={naam}>
      <Label htmlFor={id}>{stuk.titel}: lees na en pas aan</Label>
      <Textarea id={id} value={tekst} onChange={(e) => zet(e.target.value)} rows={16} className="text-sm leading-relaxed" />
      {/\[[^\]]+\]/.test(tekst) ? <p className="text-muted-foreground">Vul zelf nog in wat tussen [haken] staat.</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => navigator.clipboard.writeText(tekst).then(() => meld("Gekopieerd.", { type: "success" }), () => meld("Kopiëren lukt niet. Selecteer de tekst en kopieer hem zelf.", { type: "error" }))}>Kopieer</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={mail}>Mail</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={print}>Print of maak pdf</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={bewaar}>Download voor Word</Button>
      </div>
      {stuk.bron ? <p className="text-xs text-muted-foreground">Bron: <Bron bron={stuk.bron} /></p> : null}
    </div>
  );
}
