import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DmaBrand } from "@/components/DmaBrand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SaScoreSummary } from "@/components/SaRadar";
import type { SaScores } from "@/lib/self-assessment-score";
import { getSelfAssessment, submitSelfAssessment } from "@/lib/self-assessment.functions";
import { orderSelfAssessmentStatements } from "@/lib/self-assessment-order";

export const Route = createFileRoute("/self-assessment/$token")({
  head: () => ({ meta: [
    { title: "Zelfscan digitale volwassenheid | WALABI DMA" },
    { name: "description", content: "Vul de zelfscan digitale volwassenheid voor je organisatie in." },
    { property: "og:title", content: "Zelfscan digitale volwassenheid | WALABI DMA" },
    { property: "og:description", content: "Korte zelfscan naar de digitale volwassenheid van je organisatie." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: SelfAssessmentPage,
});

const SCALE = {
  nl: ["Helemaal oneens", "Oneens", "Neutraal", "Eens", "Helemaal eens"],
  en: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
};

function SelfAssessmentPage() {
  const { token } = Route.useParams();
  const [lang, setLang] = useState<"nl" | "en">("nl");
  const [state, setState] = useState<{ ok: boolean; organisation: string; statements: Array<{ id: string; text_nl: string; text_en: string; dimension: string }> } | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [scores, setScores] = useState<SaScores | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "error">("idle");
  const nl = lang === "nl";
  useEffect(() => { getSelfAssessment({ data: { token } }).then(result => setState({ ...result, statements: orderSelfAssessmentStatements(result.statements) })).catch(() => setState({ ok: false, organisation: "", statements: [] })); }, [token]);

  async function submit() {
    setStatus("busy");
    try { const r = await submitSelfAssessment({ data: { token, name, role, answers } }); setScores(r.scores); setStatus(r.ok ? "done" : "error"); }
    catch { setStatus("error"); }
  }

  return <main className="min-h-screen bg-background text-foreground">
    <header className="flex items-center justify-between border-b border-border px-6 py-4">
      <DmaBrand />
      <div className="flex gap-1">{(["nl", "en"] as const).map(c => <Button key={c} size="sm" variant={lang === c ? "default" : "ghost"} onClick={() => setLang(c)}>{c.toUpperCase()}</Button>)}</div>
    </header>
    <section className="mx-auto max-w-3xl px-6 py-10">
      {!state ? <p className="text-muted-foreground">{nl ? "Laden…" : "Loading…"}</p>
      : !state.ok ? <p role="alert">{nl ? "Deze link is ongeldig of niet meer actief." : "This link is invalid or no longer active."}</p>
      : status === "done" ? <div className="rounded-xl border border-border bg-card p-6"><h1 className="text-2xl font-bold">{nl ? "Bedankt!" : "Thank you!"}</h1><p className="mt-2 text-muted-foreground">{nl ? "Je antwoorden zijn verstuurd. Zo sta je ervoor:" : "Your answers have been sent. This is where you stand:"}</p>{scores && <div className="mt-6"><SaScoreSummary scores={scores} nl={nl} /></div>}</div>
      : <>
        <h1 className="text-3xl font-bold">{nl ? "Zelfscan digitale volwassenheid" : "Digital maturity self assessment"}</h1>
        <p className="mt-2 text-muted-foreground">{state.organisation}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="sa-name">{nl ? "Je naam" : "Your name"}</Label><Input id="sa-name" value={name} onChange={e => setName(e.target.value)} /></div>
          <div><Label htmlFor="sa-role">{nl ? "Functie" : "Role"}</Label><Input id="sa-role" value={role} onChange={e => setRole(e.target.value)} /></div>
        </div>
        {state.statements.length === 0 ? <p className="mt-8 text-muted-foreground">{nl ? "Er zijn nog geen stellingen beschikbaar." : "No statements are available yet."}</p>
        : <ol className="mt-8 space-y-4">{state.statements.map((s, i) => <li key={s.id} className="space-y-3">
            {s.dimension && s.dimension !== state.statements[i - 1]?.dimension && <h2 className="pt-4 text-xl font-semibold">{s.dimension}</h2>}
            <div className="rounded-xl border border-border bg-card p-4">
            <p className="font-medium">{i + 1}. {nl ? s.text_nl : (s.text_en || s.text_nl)}</p>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={nl ? s.text_nl : s.text_en}>
              {SCALE[lang].map((label, idx) => <Button key={label} type="button" size="sm" role="radio" aria-checked={answers[s.id] === idx + 1} variant={answers[s.id] === idx + 1 ? "default" : "outline"} onClick={() => setAnswers(a => ({ ...a, [s.id]: idx + 1 }))}>{label}</Button>)}
            </div>
            </div>
          </li>)}</ol>}
        {status === "error" && <p role="alert" className="mt-4 text-destructive">{nl ? "Versturen is niet gelukt. Probeer het opnieuw." : "Sending failed. Please try again."}</p>}
        <Button className="mt-8" disabled={status === "busy" || Object.keys(answers).length < state.statements.length || state.statements.length === 0} onClick={submit}>{nl ? "Versturen" : "Submit"}</Button>
      </>}
    </section>
  </main>;
}
