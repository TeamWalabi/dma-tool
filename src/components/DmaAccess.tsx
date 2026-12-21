import { useEffect, useState, type FormEvent } from "react";
import { Settings, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { inviteDmaEmail, listDmaInvitations } from "@/lib/access.functions";
import { DmaAdminOverview } from "@/components/DmaAdminOverview";

export function DmaAccess({ language = "nl", collapsed = false, onOpenAdmin }: { language?: string; collapsed?: boolean; onOpenAdmin?: () => void }) {
  const nl = language === "nl";
  const [admin, setAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [rows, setRows] = useState<Array<{ email: string }>>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const result = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
      if (active) setAdmin(result.data === true);
    });
    return () => { active = false; };
  }, []);
  async function show() {
    setOpen(true); setMessage("");
    try { setRows(await listDmaInvitations()); }
    catch { setMessage(nl ? "Uitnodigingen laden is niet gelukt." : "Could not load invitations."); }
  }
  async function invite(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      await inviteDmaEmail({ data: { email } });
      setRows(await listDmaInvitations()); setEmail("");
      setMessage(nl ? "Toegang verleend. Deze persoon kan nu een account activeren op de inlogpagina. Er is geen e-mail verstuurd." : "Access granted. This person can now activate an account on the sign-in page. No email was sent.");
    } catch { setMessage(nl ? "Toegang verlenen is niet gelukt." : "Could not grant access."); }
    finally { setBusy(false); }
  }
  if (!admin) return null;
  return <>
    {onOpenAdmin && <Button variant="ghost" className="dma-sidebar-link" title={nl ? "Beheer" : "Admin"} onClick={onOpenAdmin}>
      <Settings className="h-5 w-5" />{!collapsed && <span>{nl ? "Beheer" : "Admin"}</span>}
    </Button>}
    <DmaAdminOverview language={language} collapsed={collapsed} />
    <Button variant="ghost" className="dma-sidebar-link" title={nl ? "Uitnodigingen" : "Invitations"} onClick={show}>
      <UserPlus className="h-5 w-5" />{!collapsed && <span>{nl ? "Uitnodigingen" : "Invitations"}</span>}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{nl ? "Uitnodigingen" : "Invitations"}</DialogTitle></DialogHeader>
      <form onSubmit={invite} className="grid gap-3">
        <Label htmlFor="invite-email">{nl ? "E-mailadres" : "Email address"}</Label>
        <Input id="invite-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" />
        <Button disabled={busy}><UserPlus className="h-4 w-4" />{nl ? "Toegang verlenen" : "Grant access"}</Button>
      </form>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
      <ul className="max-h-64 overflow-y-auto divide-y divide-border">{rows.map(row => <li className="py-2 text-sm break-all" key={row.email}>{row.email}</li>)}</ul>
    </DialogContent></Dialog>
  </>;
}