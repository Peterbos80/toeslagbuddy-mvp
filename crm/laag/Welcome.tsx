// Links op het overzicht: hoeveel laten je cliënten samen liggen?
import { useGetList } from "ra-core";
import { Link } from "react-router";
import { Card, CardContent } from "@/components/ui/card";
import { controleer } from "./controle";
import type { Client } from "./Toeslagen";

export const Welcome = () => {
  const { data } = useGetList<Client>("contacts", { pagination: { page: 1, perPage: 1000 } });
  const mist = (data || []).map((c) => ({ c, bedrag: controleer(c.title, c.toeslag)?.gemistPerJaar || 0 })).filter((x) => x.bedrag > 0).sort((a, b) => b.bedrag - a.bedrag);
  const totaal = mist.reduce((s, x) => s + x.bedrag, 0);
  return (
    <>
      {data ? (
        <Card className="py-4" data-gemist={totaal}>
          <CardContent className="px-4">
            <h2 className="text-lg font-semibold">Toeslagen die ontbreken</h2>
            <p className="mt-2 text-3xl font-bold text-[#0b7a5e] dark:text-emerald-300">€ {totaal.toLocaleString("nl-NL")}</p>
            <p className="text-sm text-muted-foreground">per jaar, bij {mist.length} van je {data.length} cliënten</p>
            <ul className="mt-3 text-sm">{mist.slice(0, 5).map(({ c, bedrag }) => (
              <li key={c.id} className="border-t"><Link to={`/contacts/${c.id}/show`} className="flex justify-between gap-2 py-2 hover:underline"><span>{c.first_name} {c.last_name}</span><span className="whitespace-nowrap">€ {Math.round(bedrag).toLocaleString("nl-NL")}</span></Link></li>
            ))}</ul>
          </CardContent>
        </Card>
      ) : null}
      <Card className="py-4 bg-[#ddf5ea] text-[#075a45] border-0">
        <CardContent className="px-4 text-sm space-y-2">
          <p><strong>Demo met verzonnen cliënten.</strong> Probeer alles uit. Vernieuw je de pagina, dan begint alles opnieuw.</p>
          <p>Begin met een cliënt: klik op <strong>Laat … het invullen</strong> en speel zelf de cliënt.</p>
          <p><a className="underline" href="/crm/kantoor/">Hiermee werken met je eigen kantoor? Maak een account.</a></p>
          <p><a className="underline" href="./LICENTIE-ATOMIC-CRM.txt">Gebouwd op Atomic CRM (open source)</a></p>
        </CardContent>
      </Card>
    </>
  );
};
