// 'Kantoor beheren' in het menu. In de demo is er geen kantoor, dan staat er niets.
import { useUserMenu } from "ra-core";
import { Building2 } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { staat } from "./staat";

export const KantoorMenu = () => {
  const menu = useUserMenu();
  return staat.kantoor ? <DropdownMenuItem onClick={() => { menu?.onClose(); staat.beheer(); }} className="cursor-pointer flex items-center gap-2"><Building2 />Kantoor beheren</DropdownMenuItem> : null;
};
export const KantoorKnop = () => (staat.kantoor ? <Button variant="outline" className="w-full h-11 cursor-pointer" onClick={() => staat.beheer()}><Building2 />Kantoor beheren</Button> : null);
