// Vervangt de startpagina van Atomic CRM: inloggen met een gebruikersnaam, in onze stijl.
import { useState, type FormEvent } from "react";
import { useLogin, useTranslate } from "ra-core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const StartPage = () => {
  const login = useLogin(), translate = useTranslate();
  const [bezig, setBezig] = useState(false), [fout, setFout] = useState("");
  const verstuur = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = new FormData(e.currentTarget);
    setBezig(true); setFout("");
    try { await login({ username: v.get("naam"), password: v.get("wachtwoord") }); } catch (x) { setFout(translate((x as Error).message, { _: translate("ra.auth.sign_in_error") })); }
    setBezig(false);
  };
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#e3f1fd] dark:bg-background">
      <div className="w-full max-w-md rounded-[20px] bg-card p-6 sm:p-10 shadow-lg">
        <img src="/crm/logo.svg" alt="" className="size-12 mb-4" />
        <h1 className="text-3xl font-bold tracking-tight">ToeslagBuddy CRM</h1>
        <p className="mt-2 text-muted-foreground">Al je cliënten, taken en toeslagen op één plek.</p>
        <div className="mt-6 rounded-xl bg-[#ddf5ea] text-[#075a45] p-4 text-sm">
          <p><strong>Dit is de demo.</strong> Log in met gebruikersnaam <strong>test</strong> en wachtwoord <strong>test</strong>.</p>
          <p className="mt-1">De cliënten zijn verzonnen. Vul geen echte gegevens in.</p>
        </div>
        <form className="mt-6 space-y-4" onSubmit={verstuur}>
          <div className="space-y-2"><Label htmlFor="naam">{translate("ra.auth.username")}</Label><Input id="naam" name="naam" autoComplete="username" autoCapitalize="none" required className="h-11 text-base" /></div>
          <div className="space-y-2"><Label htmlFor="wachtwoord">{translate("ra.auth.password")}</Label><Input id="wachtwoord" name="wachtwoord" type="password" autoComplete="current-password" required className="h-11 text-base" /></div>
          {fout ? <p role="alert" className="text-sm text-destructive">{fout}</p> : null}
          <Button type="submit" size="lg" className="w-full h-11 text-base cursor-pointer" disabled={bezig}>{translate("ra.auth.sign_in")}</Button>
        </form>
        <p className="mt-6 text-sm"><a className="underline" href="/hulpverleners/">Terug naar ToeslagBuddy voor hulpverleners</a></p>
      </div>
    </main>
  );
};
