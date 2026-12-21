import { computeSelfAssessmentScores } from "@/lib/self-assessment-score";
import { createServerFn } from "@tanstack/react-start";

// Public endpoints for the company-facing self assessment. Access is granted
// only by an unguessable, non-revoked link token, verified in every handler.
const TOKEN = /^[a-f0-9]{48}$/;

async function findLink(token: string) {
  if (!TOKEN.test(token)) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("self_assessment_links").select("id, organisation, revoked").eq("token", token).maybeSingle();
  return data && !data.revoked ? { admin: supabaseAdmin, link: data } : null;
}

export const getSelfAssessment = createServerFn({ method: "POST" })
  .inputValidator((input: { token: string }) => ({ token: String(input?.token ?? "") }))
  .handler(async ({ data }) => {
    const found = await findLink(data.token);
    if (!found) return { ok: false as const, organisation: "", statements: [] };
    const { data: statements } = await found.admin.from("self_assessment_statements").select("id, text_nl, text_en, dimension").order("position");
    return { ok: true as const, organisation: found.link.organisation, statements: statements ?? [] };
  });

export const submitSelfAssessment = createServerFn({ method: "POST" })
  .inputValidator((input: { token: string; name: string; role: string; answers: Record<string, number> }) => {
    const answers: Record<string, number> = {};
    for (const [k, v] of Object.entries(input?.answers ?? {}).slice(0, 500)) {
      const n = Number(v);
      if (/^[0-9a-f-]{36}$/.test(k) && Number.isInteger(n) && n >= 1 && n <= 5) answers[k] = n;
    }
    return { token: String(input?.token ?? ""), name: String(input?.name ?? "").slice(0, 120), role: String(input?.role ?? "").slice(0, 120), answers };
  })
  .handler(async ({ data }) => {
    const found = await findLink(data.token);
    if (!found) return { ok: false, scores: null };
    const { data: st } = await found.admin.from("self_assessment_statements").select("id, code, dimension, reverse_scored");
    const scores = computeSelfAssessmentScores(st ?? [], data.answers);
    const { error } = await found.admin.from("self_assessment_responses").insert({ link_id: found.link.id, respondent_name: data.name, respondent_role: data.role, answers: data.answers });
    if (error) { console.error("self assessment submit failed", error); return { ok: false, scores: null }; }
    return { ok: true, scores };
  });
