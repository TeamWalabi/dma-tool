export type SaStatement = { id: string; dimension: string; code?: string | null; reverse_scored?: boolean | null };
export type SaScores = { criteria?: { name: string; score: number }[]; dimensions: { name: string; score: number }[]; organisational: number | null; technical: number | null; total: number | null };

const ORG = ["bedrijfsproces", "mensen en cultuur", "strategie", "business process", "people & culture", "strategy"];
const TECH = ["digitale governance", "technologie", "gegevens en analyses", "governance", "technology", "data & analysis"];
const r1 = (n: number) => Math.round(n * 10) / 10;
const avg = (a: number[]) => (a.length ? r1(a.reduce((x, y) => x + y, 0) / a.length) : null);

/** Barrier statements are reverse scored: 'strongly agree' (5) counts as 1. */
export function statementScore(answer: number, reverse?: boolean | null) {
  return reverse ? 6 - answer : answer;
}

export function computeSelfAssessmentScores(statements: SaStatement[], answers: Record<string, number>): SaScores {
  const by = new Map<string, number[]>();
  const crit = new Map<string, number[]>();
  for (const s of statements) {
    const v = answers[s.id];
    if (!v) continue;
    const key = s.dimension || "";
    const ck = String(s.code || "").split("-")[0];
    if (ck) crit.set(ck, [...(crit.get(ck) ?? []), statementScore(v, s.reverse_scored)]);
    by.set(key, [...(by.get(key) ?? []), statementScore(v, s.reverse_scored)]);
  }
  const dimensions = [...by].map(([name, v]) => ({ name, score: avg(v) as number }));
  const pick = (list: string[]) => avg(dimensions.filter(d => list.includes(d.name.toLowerCase())).map(d => d.score));
  const criteria = [...crit].map(([name, v]) => ({ name, score: avg(v) as number }));
  return { criteria, dimensions, organisational: pick(ORG), technical: pick(TECH), total: avg(dimensions.map(d => d.score)) };
}

/** Average several respondents' scores per dimension. */
export function averageScores(list: SaScores[]): SaScores {
  const names = [...new Set(list.flatMap(s => s.dimensions.map(d => d.name)))];
  const dimensions = names.map(name => ({ name, score: avg(list.flatMap(s => s.dimensions.filter(d => d.name === name).map(d => d.score))) as number }));
  const cn = [...new Set(list.flatMap(s => (s.criteria ?? []).map(d => d.name)))];
  const criteria = cn.map(name => ({ name, score: avg(list.flatMap(s => (s.criteria ?? []).filter(d => d.name === name).map(d => d.score))) as number }));
  const f = (k: "organisational" | "technical") => avg(list.map(s => s[k]).filter((x): x is number => x != null));
  return { criteria, dimensions, organisational: f("organisational"), technical: f("technical"), total: avg(dimensions.map(d => d.score)) };
}
