import { useEffect, useState, type FormEvent } from "react";
import { ClipboardList, Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SaScoreSummary } from "@/components/SaRadar";
import { averageScores, computeSelfAssessmentScores } from "@/lib/self-assessment-score";
import { supabase } from "@/integrations/supabase/client";

type Link = { id: string; token: string; organisation: string; revoked: boolean; created_at: string; owner_id: string };
type Resp = { id: string; link_id: string; respondent_name: string; respondent_role: string; answers: Record<string, number>; submitted_at: string };
type Statement = { id: string; position: number; text_nl: string; text_en: string; code: string; dimension: string; statement_type: string; reverse_scored: boolean };

export function SelfAssessmentPanel({ language = "nl", collapsed = false }: { language?: string; collapsed?: boolean }) {
  const nl = language === "nl";
  const [open, setOpen] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [userId, setUserId] = useState("");
  const [links, setLinks] = useState<Link[]>([]);
  const [responses, setResponses] = useState<Resp[]>([]);
  const [statements, setStatements] = useState<Statement[]>([]);
  const [org, setOrg] = useState("");
  const [newNl, setNewNl] = useState("");
  const [newEn, setNewEn] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    setUserId(u.user.id);
    const role = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
    setAdmin(role.data === true);
    const [l, r, s] = await Promise.all([
      supabase.from("self_assessment_links").select("*").order("created_at", { ascending: false }),
      supabase.from("self_assessment_responses").select("*").order("submitted_at", { ascending: false }),
      supabase.from("self_assessment_statements").select("*").order("position"),
    ]);
    if (l.error || r.error || s.error) setMessage(nl ? "Gegevens laden is niet gelukt." : "Could not load data.");
    setLinks((l.data ?? []) as Link[]); setResponses((r.data ?? []) as Resp[]); setStatements((s.data ?? []) as Statement[]);
  }
  useEffect(() => { if (open) { setMessage(""); load(); } }, [open]);

  const url = (token: string) => `${window.location.origin}/self-assessment/${token}`;
  async function createLink(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("self_assessment_links").insert({ organisation: org.trim(), owner_id: userId });
    if (error) return setMessage(nl ? "Link maken is niet gelukt." : "Could not create link.");
    setOrg(""); setMessage(nl ? "Link gemaakt. Kopieer hem en stuur hem naar het bedrijf." : "Link created. Copy it and send it to the company.");
    load();
  }
  async function revoke(id: string) {
    await supabase.from("self_assessment_links").update({ revoked: true }).eq("id", id);
    load();
  }
  async function addStatement(e: FormEvent) {
    e.preventDefault();
    const position = (statements.at(-1)?.position ?? 0) + 1;
    const { error } = await supabase.from("self_assessment_statements").insert({ text_nl: newNl.trim(), text_en: newEn.trim(), position });
    if (error) return setMessage(nl ? "Stelling toevoegen is niet gelukt." : "Could not add statement.");
    setNewNl(""); setNewEn(""); load();
  }
  async function removeStatement(id: string) {
    await supabase.from("self_assessment_statements").delete().eq("id", id);
    load();
  }
  const text = (id: string) => { const s = statements.find(x => x.id === id); return s ? (nl ? s.text_nl : s.text_en || s.text_nl) : id; };
  const scale = nl ? ["Helemaal oneens", "Oneens", "Neutraal", "Eens", "Helemaal eens"] : ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"];

  return <>
    <Button variant="ghost" className="dma-sidebar-link" title={nl ? "Zelfscan" : "Self assessment"} onClick={() => setOpen(true)}>
      <ClipboardList className="h-5 w-5" />{!collapsed && <span>{nl ? "Zelfscan" : "Self assessment"}</span>}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{nl ? "Zelfscan voor bedrijven" : "Company self assessment"}</DialogTitle></DialogHeader>
      <Tabs defaultValue="links">
        <TabsList><TabsTrigger value="links">{nl ? "Links" : "Links"}</TabsTrigger><TabsTrigger value="responses">{nl ? "Antwoorden" : "Responses"} ({responses.length})</TabsTrigger>{admin && <TabsTrigger value="statements">{nl ? "Stellingen" : "Statements"}</TabsTrigger>}</TabsList>
        <TabsContent value="links" className="space-y-4">
          <form onSubmit={createLink} className="flex flex-wrap items-end gap-2">
            <div className="grow"><Label htmlFor="sa-org">{nl ? "Organisatie" : "Organisation"}</Label><Input id="sa-org" required value={org} onChange={e => setOrg(e.target.value)} placeholder={nl ? "bijv. Melkveebedrijf De Hoeve" : "e.g. De Hoeve dairy farm"} /></div>
            <Button>{nl ? "Link maken" : "Create link"}</Button>
          </form>
          <ul className="divide-y divide-border">{links.filter(l => l.owner_id === userId).map(l => <li key={l.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="font-medium grow">{l.organisation}</span>
            {l.revoked ? <span className="text-muted-foreground">{nl ? "Ingetrokken" : "Revoked"}</span> : <>
              <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(url(l.token)); setMessage(nl ? "Link gekopieerd." : "Link copied."); }}><Copy className="h-4 w-4" />{nl ? "Kopieer link" : "Copy link"}</Button>
              <Button size="sm" variant="ghost" onClick={() => revoke(l.id)}>{nl ? "Intrekken" : "Revoke"}</Button>
            </>}
          </li>)}</ul>
        </TabsContent>
        <TabsContent value="responses" className="space-y-3">
          {responses.length === 0 && <p className="text-sm text-muted-foreground">{nl ? "Nog geen antwoorden ontvangen." : "No responses yet."}</p>}
          {[...new Set(responses.map(r => r.link_id))].map(lid => { const rs = responses.filter(r => r.link_id === lid); return <details key={lid} open className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm font-semibold">{links.find(l => l.id === lid)?.organisation} · {nl ? "gemiddelde van" : "average of"} {rs.length}</summary><div className="mt-3"><SaScoreSummary nl={nl} scores={averageScores(rs.map(r => computeSelfAssessmentScores(statements, r.answers || {})))} /></div></details>; })}
          {responses.map(r => <details key={r.id} className="rounded-lg border border-border p-3">
            <summary className="cursor-pointer text-sm font-medium">{links.find(l => l.id === r.link_id)?.organisation} · {r.respondent_name || (nl ? "Anoniem" : "Anonymous")}{r.respondent_role ? ` (${r.respondent_role})` : ""} · {new Date(r.submitted_at).toLocaleDateString()}</summary>
            <div className="mt-3"><SaScoreSummary nl={nl} scores={computeSelfAssessmentScores(statements, r.answers || {})} /></div><ul className="mt-2 space-y-1 text-sm">{Object.entries(r.answers || {}).map(([id, v]) => <li key={id}><span className="text-muted-foreground">{statements.find(x => x.id === id)?.code} {text(id)}</span> — <strong>{scale[v - 1]}</strong> ({nl ? "score" : "score"} {statements.find(x => x.id === id)?.reverse_scored ? 6 - v : v})</li>)}</ul>
          </details>)}
        </TabsContent>
        {admin && <TabsContent value="statements" className="space-y-3">
          <ol className="space-y-2">{statements.map(s => <li key={s.id} className="flex items-start gap-2 text-sm"><span className="grow"><span className="mr-1 font-mono text-xs text-muted-foreground">{s.code} [{s.statement_type}]</span>{s.text_nl}{s.text_en && <span className="block text-muted-foreground">{s.text_en}</span>}</span><Button size="icon" variant="ghost" aria-label={nl ? "Verwijderen" : "Delete"} onClick={() => removeStatement(s.id)}><Trash2 className="h-4 w-4" /></Button></li>)}</ol>
          <form onSubmit={addStatement} className="grid gap-2">
            <Label htmlFor="sa-nl">{nl ? "Nieuwe stelling (NL)" : "New statement (NL)"}</Label><Input id="sa-nl" required value={newNl} onChange={e => setNewNl(e.target.value)} />
            <Label htmlFor="sa-en">{nl ? "Vertaling (EN)" : "Translation (EN)"}</Label><Input id="sa-en" value={newEn} onChange={e => setNewEn(e.target.value)} />
            <Button className="justify-self-start">{nl ? "Toevoegen" : "Add"}</Button>
          </form>
        </TabsContent>}
      </Tabs>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    </DialogContent></Dialog>
  </>;
}
