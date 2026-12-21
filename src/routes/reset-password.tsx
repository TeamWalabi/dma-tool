import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Nieuw wachtwoord | DMA-tool" },
    { name: "description", content: "Stel een nieuw wachtwoord in voor de DMA-tool." },
    { property: "og:title", content: "Nieuw wachtwoord | DMA-tool" },
    { property: "og:description", content: "Beveiligde wachtwoordherstelpagina voor de DMA-tool." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const recovery = typeof window !== "undefined" && (window.location.hash.includes("type=recovery") || window.location.search.includes("type=recovery"));
  async function submit(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setMessage(error.message);
    else await navigate({ to: "/dashboard" });
  }
  return <main className="auth-shell"><section className="auth-card"><div className="auth-brand"><strong>DMA</strong><span>Nieuw wachtwoord</span></div><form onSubmit={submit} className="auth-form"><h1>Wachtwoord instellen</h1>{!recovery && <p className="auth-message">Open deze pagina via de link in je e-mail.</p>}<div className="space-y-2"><Label htmlFor="new-password">Nieuw wachtwoord</Label><Input id="new-password" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>{message && <p className="auth-message">{message}</p>}<Button className="w-full" size="lg" disabled={!recovery}>Opslaan</Button></form></section></main>;
}