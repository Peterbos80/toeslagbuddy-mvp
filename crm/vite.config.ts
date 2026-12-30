// Bouwt onze laag samen met de vastgezette versie van Atomic CRM (zie scripts/crm-bouwen.js).
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

const hier = import.meta.dirname, laag = path.join(hier, "tb"), delen = path.join(hier, "src/components"), crm = path.join(delen, "atomic-crm");
// Deze bestanden van Atomic CRM vervangen we door de onze
const VERVANG: Record<string, string> = {
  "login/StartPage.tsx": "StartPage.tsx", "dashboard/Welcome.tsx": "Welcome.tsx", "contacts/ContactAside.tsx": "ContactAside.tsx", "root/defaultConfiguration.ts": "instellingen.ts",
  "providers/commons/getContactAvatar.ts": "geenAfbeeldingen.ts", "providers/commons/getCompanyAvatar.ts": "geenAfbeeldingen.ts", "providers/commons/getFaviconUrl.ts": "geenAfbeeldingen.ts",
  "providers/commons/i18nProvider.ts": "nl.ts", "providers/fakerest/dataGenerator/index.ts": "gegevens.ts", "providers/fakerest/authProvider.ts": "inlog.ts", "providers/supabase/index.ts": "geenServer.ts",
  "misc/ChangelogPage.tsx": "GeenVersienieuws.tsx", "dataImport/DataImportButton.tsx": "LijstKnop.tsx", "contacts/contacts_export.csv?raw": "voorbeeld.csv?raw",
};
const vervangen = (): Plugin => ({
  name: "tb-vervangen", enforce: "pre",
  async resolveId(bron, van, opties) {
    if (!van || van.startsWith(laag)) return null;
    const r = await this.resolve(bron, van, { ...opties, skipSelf: true });
    const naam = r && r.id.startsWith(crm + path.sep) ? path.relative(crm, r.id) : "";
    return VERVANG[naam] ? path.join(laag, VERVANG[naam]) : r;
  },
});
// Kleine aanpassingen in de tekst van een bestand. Past er één niet meer, dan stopt de bouw.
const BEDRAG: [string, string][] = [['notation: "compact",\n', "maximumFractionDigits: 0,\n"], ["minimumSignificantDigits: 3,", ""]];
const AANPASSEN: Record<string, [string, string][]> = {
  // Leeg scherm van een nieuw kantoor: het plaatje van Atomic zit niet in onze map
  "atomic-crm/contacts/ContactEmpty.tsx": [['src="./img/empty.svg"', 'src="/crm/logo.svg" width={72} height={72}']],
  "atomic-crm/companies/CompanyEmpty.tsx": [['src="./img/empty.svg"', 'src="/crm/logo.svg" width={72} height={72}']],
  "atomic-crm/deals/DealEmpty.tsx": [['src="./img/empty.svg"', 'src="/crm/logo.svg" width={72} height={72}']],
  "atomic-crm/contacts/ContactInputs.tsx": [
    ['      <TextInput\n        source="linkedin_url"\n        helperText={false}\n        validate={isLinkedinUrl}\n      />\n', ""],
    ['      <BooleanInput source="has_newsletter" helperText={false} />\n', ""],
    // Niemand is vanzelf 'hij': de aanhef blijft leeg tot je hem kiest
    ["defaultValue={contactGender[0].value}", "defaultValue={null}"],
  ],
  // Op de telefoon staat onze controle bovenaan bij 'Gegevens'
  "atomic-crm/contacts/ContactShow.tsx": [
    ['import { useState } from "react";\n', 'import { useState } from "react";\nimport { Toeslagen } from "/tb/Toeslagen.tsx";\nimport { Dossier } from "/tb/Dossier.tsx";\n'],
    ['<TabsContent value="details" className="mt-4">\n', '<TabsContent value="details" className="mt-4">\n<Toeslagen />\n<Dossier />\n'],
    ['    <div className="mt-2 mb-2 flex gap-8">\n      <div className="flex-1">\n', '    <div className="mt-2 mb-2 flex gap-8">\n      <div className="flex-1 min-w-0">\n<Dossier />\n'],
  ],
  "atomic-crm/misc/RelativeDate.tsx": [['import { enUS, fr } from "date-fns/locale";', 'import { nl } from "date-fns/locale";'], ['locale.startsWith("fr") ? fr : enUS', "locale ? nl : nl"]],
  "atomic-crm/tasks/Task.tsx": [["showDate showTime />", "showDate />"], ["          <Checkbox\n            id={labelId}\n", "          <Checkbox\n            id={labelId}\n            aria-label={`Klaar: ${task.text}`}\n"]],
  // Op het bord wil je zien om wie het gaat, niet dat het bij Dienst Toeslagen hoort
  "atomic-crm/deals/DealCard.tsx": [...BEDRAG, ['                  source="company_id"\n                  reference="companies"\n                  link={false}\n                />\n                {deal.company_id != null && " - "}', '                  source="contact_ids[0]"\n                  reference="contacts"\n                  link={false}\n                />\n                {deal.contact_ids?.length ? ": " : ""}']],
  "atomic-crm/deals/DealShow.tsx": [...BEDRAG, ['toLocaleString("en-US"', 'toLocaleString("nl-NL"']],
  "atomic-crm/deals/DealColumn.tsx": [...BEDRAG, ['toLocaleString("en-US"', 'toLocaleString("nl-NL"']],
  "atomic-crm/companies/CompanyShow.tsx": [...BEDRAG, ['toLocaleString("en-US"', 'toLocaleString("nl-NL"']],
  "atomic-crm/dashboard/DealsPipeline.tsx": [...BEDRAG, ['toLocaleString("en-US"', 'toLocaleString("nl-NL"']],
  "atomic-crm/dashboard/DealsChart.tsx": [["acceptedLanguages.at(0) ?? DEFAULT_LOCALE", '"nl-NL"'], ["legend: lostLabel,", 'legend: "",'], ["<ResponsiveBar\n", '<ResponsiveBar\n          ariaLabel="Toegekende en lopende toeslagen per maand, in euro per jaar"\n'], ["legend: wonLabel,", 'legend: "",']],
  // Elke wijziging gaat eerst naar de server van het kantoor (in de demo is er geen)
  "atomic-crm/providers/fakerest/dataProvider.ts": [
    ['import fakeRestDataProvider from "ra-data-fakerest";\n', 'import fakeRestDataProvider from "ra-data-fakerest";\nimport { omhul } from "/tb/bewaar.ts";\n'],
    ["const baseDataProvider = fakeRestDataProvider(db, !silent, latency);", "const baseDataProvider = omhul(fakeRestDataProvider(db, !silent, latency));"],
  ],
  // Het pakket bewaart op de telefoon alle opgehaalde gegevens leesbaar in de browser. Dat willen we nooit.
  "atomic-crm/root/CRM.tsx": [["    storage: localStorage,\n", "    storage: undefined,\n"], ["const queryClient = new QueryClient({", "const queryClient = props.queryClient ?? new QueryClient({"]],
  // De lijst met versies van het pakket zegt een kantoor niets; daar komt 'Kantoor beheren'
  "atomic-crm/layout/Header.tsx": [["                  <ChangelogMenuItem />\n", "                  <KantoorMenu />\n"], ['import { UserMenu } from "@/components/admin/user-menu";\n', 'import { UserMenu } from "@/components/admin/user-menu";\nimport { KantoorMenu } from "/tb/KantoorMenu.tsx";\n']],
  "atomic-crm/dashboard/Dashboard.tsx": [
    ['import { Welcome } from "./Welcome";\n', 'import { Welcome } from "./Welcome";\nimport { Aandacht } from "/tb/Aandacht.tsx";\n'],
    ['        <div className="flex flex-col gap-6">\n', '        <div className="flex flex-col gap-6">\n          <Aandacht />\n'],
  ],
  "atomic-crm/dashboard/MobileDashboard.tsx": [
    ['import { Welcome } from "./Welcome";\n', 'import { Welcome } from "./Welcome";\nimport { Aandacht } from "/tb/Aandacht.tsx";\n'],
    ["      <DashboardActivityLog />\n", '      <div className="mb-6"><Aandacht /></div>\n      <DashboardActivityLog />\n'],
  ],
  // Bijlagen passen niet versleuteld in de gratis opslag. Dan bieden we ze ook niet aan: anders raak je ze kwijt.
  "atomic-crm/notes/NoteInputs.tsx": [
    ['        <FileInput\n          source="attachments"\n          label="resources.notes.fields.attachments"\n          multiple\n        >\n          <AttachmentField source="src" title="title" target="_blank" />\n        </FileInput>\n', ""],
    ['import { FileInput } from "@/components/admin/file-input";\n', ""], ['import { AttachmentField } from "./AttachmentField";\n', ""],
  ],
  "atomic-crm/notes/NoteInputsMobile.tsx": [['        <AttachmentPreviewsMobile />\n        <AttachButton />\n', ""]],
  "atomic-crm/dashboard/DashboardStepper.tsx": [["<Progress ", '<Progress aria-label="Zo ver ben je" ']],
  // Knoppen en velden zonder naam: een schermlezer moet weten wat ze doen
  "atomic-crm/tags/TagChip.tsx": [['className="transition-colors p-0 ml-1 cursor-pointer"', 'className="transition-colors p-0 ml-1 cursor-pointer" aria-label={`Label ${tag.name} weghalen`}']],
  "atomic-crm/contacts/ContactListContent.tsx": [["        <Checkbox\n          className=\"cursor-pointer\"\n", "        <Checkbox\n          aria-label={`${contact.first_name} ${contact.last_name} kiezen`}\n          className=\"cursor-pointer\"\n"]],
  "atomic-crm/settings/SettingsPage.tsx": [['      type="color"\n', '      type="color"\n      aria-label="Kleur"\n'], ["              label={false}\n              choices={currencyChoices}", '              label="crm.settings.deals.currency"\n              choices={currencyChoices}']],
  "admin/number-field.tsx": [["  locales,\n", '  locales = "nl-NL",\n']],
  "admin/date-field.tsx": [["    locales,\n", '    locales = "nl-NL",\n']],
  "admin/list-pagination.tsx": [['<SelectTrigger className="h-8 w-fit">', '<SelectTrigger className="h-8 w-fit" aria-label="Aantal per pagina">']],
  "admin/select-input.tsx": [["aria-labelledby={labelId}", 'aria-labelledby={props.label === false ? undefined : labelId} aria-label={props.label === false ? "Soort" : undefined}']],
  "atomic-crm/notes/StatusSelector.tsx": [['<SelectTrigger className={cn("w-32", triggerClassName)}>', '<SelectTrigger aria-label="Status" className={cn("w-40", triggerClassName)}>']],
  "admin/refresh-button.tsx": [['      size="icon"\n', '      size="icon"\n      aria-label="Vernieuwen"\n']],
  "atomic-crm/settings/SettingsPageMobile.tsx": [["        <Item\n          size=\"sm\"\n          className=\"cursor-pointer\"\n          render={<Link to={ChangelogPage.path} />}\n        >\n          <ItemContent>\n            <ItemTitle className=\"font-normal\">\n              {translate(\"crm.changelog.title\")}\n            </ItemTitle>\n          </ItemContent>\n          <ItemActions>\n            <ChevronRight className=\"size-4 text-muted-foreground\" />\n          </ItemActions>\n        </Item>\n", "        <KantoorKnop />\n"], ['import { Link } from "react-router";\n', 'import { Link } from "react-router";\nimport { KantoorKnop } from "/tb/KantoorMenu.tsx";\n']],
  "admin/user-menu.tsx": [['              className="relative h-8 w-8 ml-2 rounded-full"\n', '              className="relative h-8 w-8 ml-2 rounded-full"\n              aria-label="Mijn account"\n']],
  "admin/theme-mode-toggle.tsx": [["Toggle theme", "Licht of donker"]],
  "admin/simple-form-iterator.tsx": [["              onClick={() => remove()}\n", "              onClick={() => remove()}\n              aria-label={`${translate(\"ra.action.remove\")} ${index + 1}`}\n"], ['<Button type="button" variant="ghost" size="icon" {...props} />', '<Button type="button" variant="ghost" size="icon" aria-label={translate("ra.action.clear_array_input")} {...props} />']],
  "admin/text-input.tsx": [
    ["<Textarea {...rest} {...field} className={inputClassName} />", "<Textarea {...(label === false ? NAAM(source, rest) : {})} {...rest} {...field} className={inputClassName} />"],
    ["<Input {...rest} {...field} className={inputClassName} />", "<Input {...(label === false ? NAAM(source, rest) : {})} {...rest} {...field} className={inputClassName} />"],
    ["export const TextInput = ", 'const NAAM = (source: string, rest: { placeholder?: string }) => ({ "aria-label": rest.placeholder || ({ label: "Naam", email: "E-mail", number: "Telefoonnummer", text: "Tekst" } as Record<string, string>)[source.split(".").pop() || ""] || source });\nexport const TextInput = '],
  ],
};
const aanpassen = (): Plugin => ({
  name: "tb-aanpassen", enforce: "pre",
  transform(code, id) {
    // De makers tellen waar hun pakket draait. Dat adres gaat er overal uit, ook uit de pakketten zelf.
    const schoon = code.replace(/https:\/\/[a-z-]+-telemetry\.marmelab\.com\/[a-z-]+\?domain=\$\{[^}]*\}/g, "");
    const lijst = id.startsWith(delen + path.sep) && AANPASSEN[path.relative(delen, id)];
    if (!lijst) return schoon === code ? null : { code: schoon, map: null };
    code = schoon;
    for (const [a, b] of lijst) {
      if (code.split(a).length !== 2) this.error(`Past niet meer: ${id}: ${a.trim().slice(0, 60)}`);
      code = code.replace(a, b);
    }
    return { code, map: null };
  },
});

// De rekenregels komen van de site zelf (/js/pro.js). Zo rekent het CRM altijd met dezelfde, actuele bedragen.
const rekenmotor: Plugin = { name: "tb-rekenmotor", enforce: "pre", resolveId: (id) => (id.startsWith("@calc/") ? { id: id.replace("@calc/", "/js/"), external: true } : null) };

export default defineConfig({
  mode: "production", base: "./", publicDir: "tb-publiek",
  plugins: [rekenmotor, vervangen(), aanpassen(), react(), tailwindcss()],
  build: { rollupOptions: { input: { demo: path.join(hier, "index.html"), kantoor: path.join(hier, "kantoor/index.html") } }, outDir: "uit", emptyOutDir: true, sourcemap: false, target: "es2022", chunkSizeWarningLimit: 3000 },
  resolve: { preserveSymlinks: true, dedupe: ["react-router", "react-router-dom"], alias: { "/tb": laag, "@": path.join(hier, "src") } },
});
