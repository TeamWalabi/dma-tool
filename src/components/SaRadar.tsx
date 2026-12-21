import type { SaScores } from "@/lib/self-assessment-score";

export function SaRadar({ scores, items }: { scores: SaScores; items?: { name: string; score: number }[] }) {
  const d = items ?? scores.dimensions, n = d.length, c = 160, R = 110;
  if (n < 3) return null;
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [c + Math.cos(a) * R * v / 5, c + Math.sin(a) * R * v / 5]; };
  const poly = (f: (i: number) => number) => d.map((_, i) => pt(i, f(i)).join(",")).join(" ");
  return <svg viewBox="0 0 320 320" className="mx-auto w-full max-w-sm" role="img" aria-label="Radar">
    {[1, 2, 3, 4, 5].map(l => <polygon key={l} points={poly(() => l)} fill="none" className="stroke-border" />)}
    {d.map((_, i) => { const [x, y] = pt(i, 5); return <line key={i} x1={c} y1={c} x2={x} y2={y} className="stroke-border" />; })}
    <polygon points={poly(i => d[i]?.score ?? 0)} className="fill-primary/30 stroke-primary" strokeWidth={2} />
    {d.map((x, i) => { const [px, py] = pt(i, 6); return <text key={x.name} x={px} y={py} textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-[10px]">{x.name}</text>; })}
  </svg>;
}

export function SaScoreSummary({ scores, nl }: { scores: SaScores; nl: boolean }) {
  const f = (v: number | null) => (v == null ? "–" : v.toFixed(1));
  return <div className="space-y-4">
    <div className="grid gap-2 sm:grid-cols-3">
      {[[nl ? "Totaal" : "Total", scores.total], [nl ? "Organisatorisch" : "Organisational", scores.organisational], [nl ? "Technisch" : "Technical", scores.technical]].map(([l, v]) =>
        <div key={l as string} className="rounded-lg border border-border bg-card p-3 text-center"><div className="text-xs text-muted-foreground">{l}</div><div className="text-2xl font-bold">{f(v as number | null)}<span className="text-sm font-normal text-muted-foreground"> / 5</span></div></div>)}
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <div><h3 className="text-center text-sm font-semibold">{nl ? "Hoofddimensies" : "Main dimensions"}</h3><SaRadar scores={scores} /></div>
      {(scores.criteria?.length ?? 0) >= 3 && <div><h3 className="text-center text-sm font-semibold">{nl ? "Alle criteria" : "All criteria"}</h3><SaRadar scores={scores} items={scores.criteria ?? []} /></div>}
    </div>
    <table className="w-full text-sm"><tbody>{scores.dimensions.map(x => <tr key={x.name} className="border-b border-border"><td className="py-1">{x.name}</td><td className="py-1 text-right font-semibold">{f(x.score)}</td></tr>)}</tbody></table>
    <p className="text-xs text-muted-foreground">{nl ? "Schaal 1 (laag) tot 5 (hoog). Bij belemmerende stellingen telt 'eens' als lage score." : "Scale 1 (low) to 5 (high). For barrier statements, agreeing counts as a low score."}</p>
  </div>;
}
