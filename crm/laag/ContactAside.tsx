// Op een breed scherm staat onze toeslagencontrole boven de kolom van Atomic CRM.
import { ContactAside as Origineel } from "@/components/atomic-crm/contacts/ContactAside";
import { Toeslagen } from "./Toeslagen";

export const ContactAside = (props: Parameters<typeof Origineel>[0]) => (
  <div className="w-92 min-w-92">{props?.link === "show" ? null : <Toeslagen />}<Origineel {...props} /></div>
);
