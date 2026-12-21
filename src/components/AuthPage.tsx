import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { DmaBrand } from "@/components/DmaBrand";

export function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    setBusy(true);
    setMessage("");
    const result = mode === "login"
      ? await supabase.auth.signInWithPassword({ email: normalized, password })
      : await supabase.auth.signUp({ email: normalized, password, options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim() } } });
    setBusy(false);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    if (mode === "signup" && !result.data.session) {
      setMessage("Controleer je e-mail en bevestig je account voordat je inlogt.");
      return;
    }
    const permission = await supabase.rpc("is_allowed_dma_email", { _email: normalized });
    if (permission.error || !permission.data) {
      await supabase.auth.signOut();
      setMessage("Dit e-mailadres heeft geen toegang tot de DMA-tool.");
      return;
    }
    await navigate({ to: "/dashboard" });
  }

  async function forgotPassword() {
    if (!email.trim()) {
      setMessage("Vul eerst het e-mailadres van je uitnodiging in.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setMessage(error ? error.message : "Als dit adres is uitgenodigd, is er een herstel-link per e-mail verstuurd.");
  }

  return <main className="auth-shell">
    <section className="auth-card">
      <div className="auth-brand"><DmaBrand /></div>
      <form onSubmit={submit} className="auth-form">
        <div><h1>{mode === "login" ? "Welkom terug" : "Account activeren"}</h1><p>WUR · NXTGEN Hightech Agrifood</p></div>
        {mode === "signup" && <div className="space-y-2"><Label htmlFor="name">Naam</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></div>}
        <div className="space-y-2"><Label htmlFor="email">E-mailadres</Label><Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></div>
        <div className="space-y-2"><Label htmlFor="password">Wachtwoord</Label><Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} required /></div>
        {message && <p className="auth-message" role="status">{message}</p>}
        <Button className="w-full" size="lg" disabled={busy}>{busy ? "Even geduld…" : mode === "login" ? "Inloggen" : "Account aanmaken"}</Button>
      </form>
      <div className="auth-actions">
        {mode === "login" && <Button variant="link" type="button" onClick={forgotPassword}>Wachtwoord vergeten?</Button>}
        <Button variant="link" type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}>{mode === "login" ? "Uitgenodigd? Activeer je account" : "Terug naar inloggen"}</Button>
      </div>
    </section>
  </main>;
}