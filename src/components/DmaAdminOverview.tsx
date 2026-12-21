import { useState } from "react";
import { ShieldCheck, MessageSquare, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getAdminOverview, type AdminUser } from "@/lib/admin.functions";

export function DmaAdminOverview({ language = "nl", collapsed = false }: { language?: string; collapsed?: boolean }) {
  const nl = language === "nl";
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState("");
  const [onlyNotes, setOnlyNotes] = useState(false);

  async function show() {
    setOpen(true); setError(""); setUsers(null);
    try { setUsers(await getAdminOverview()); }
    catch { setError(nl ? "Overzicht laden is niet gelukt." : "Could not load overview."); }
  }
  const label = nl ? "Beheerdersoverzicht" : "Admin overview";
  const fmt = (ms: number | null) => ms ? new Date(ms).toLocaleString(nl ? "nl-NL" : "en-GB", { dateStyle: "medium", timeStyle: "short" }) : "";

  return <>
    <Button variant="ghost" className="dma-sidebar-link" title={label} onClick={show}>
      <ShieldCheck className="h-5 w-5" />{!collapsed && <span>{label}</span>}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{label}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{nl ? "Alle assessments en notities van collega's. Alleen zichtbaar voor beheerders." : "All colleagues' assessments and notes. Visible to admins only."}</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyNotes} onChange={e => setOnlyNotes(e.target.checked)} />{nl ? "Alleen onderdelen met notities of twijfel tonen" : "Only show items with notes or uncertainty"}</label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!users && !error && <p className="text-sm text-muted-foreground">{nl ? "Laden…" : "Loading…"}</p>}
        <div className="grid gap-4">
          {users?.map(u => <section key={u.userId} className="rounded-lg border border-border p-4">
            <h3 className="font-semibold">{u.name || u.email} <span className="text-sm font-normal text-muted-foreground">{u.email}</span></h3>
            {u.assessments.length === 0 && <p className="text-sm text-muted-foreground mt-1">{nl ? "Nog geen assessments." : "No assessments yet."}</p>}
            {u.assessments.map(a => {
              const items = onlyNotes ? a.items.filter(i => i.note.trim() || i.uncertain) : a.items;
              const notes = a.items.filter(i => i.note.trim()).length;
              return <details key={a.id} className="mt-3 rounded-md bg-muted/40 p-3">
                <summary className="cursor-pointer text-sm">
                  <span className="font-medium">{a.org}</span>
                  <span className="text-muted-foreground"> · {a.status === "draft" ? (nl ? "concept" : "draft") : (nl ? "afgerond" : "completed")} · {fmt(a.savedAt)}</span>
                  {notes > 0 && <span className="ml-2 inline-flex items-center gap-1 text-primary"><MessageSquare className="h-3.5 w-3.5" />{notes}</span>}
                </summary>
                {(a.assessor || a.role) && <p className="mt-2 text-xs text-muted-foreground">{nl ? "Beoordelaar" : "Assessor"}: {a.assessor}{a.role ? ` (${a.role})` : ""}</p>}
                {items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{nl ? "Niets te tonen." : "Nothing to show."}</p> :
                <table className="mt-2 w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-1 pr-2">{nl ? "Dimensie" : "Dimension"}</th><th className="pr-2">{nl ? "Criterium" : "Criterion"}</th><th className="pr-2">{nl ? "Niveau" : "Level"}</th><th>{nl ? "Notitie" : "Note"}</th></tr></thead>
                  <tbody>{items.map((i, n) => <tr key={n} className="border-t border-border align-top">
                    <td className="py-1 pr-2">{i.dimension}</td><td className="pr-2">{i.criterion}</td>
                    <td className="pr-2 whitespace-nowrap">{i.level || "–"}{i.uncertain && <AlertTriangle className="ml-1 inline h-3.5 w-3.5 text-destructive" aria-label="twijfel" />}</td>
                    <td className="whitespace-pre-wrap">{i.note}</td></tr>)}</tbody></table>}
              </details>;
            })}
          </section>)}
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
