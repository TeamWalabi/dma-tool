import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AdminCriterion = { dimension: string; criterion: string; level: number; uncertain: boolean; note: string };
export type AdminAssessment = { id: string; org: string; assessor: string; role: string; status: string; savedAt: number | null; items: AdminCriterion[] };
export type AdminUser = { userId: string; email: string; name: string; assessments: AdminAssessment[] };

type Dim = { id: string; label?: string; criteria?: Array<{ id: string; label?: string }> };
type Answer = { value?: number; uncertain?: boolean; note?: string };

function parse(raw: unknown): any {
  if (!raw || typeof raw !== "object") return null;
  const r = (raw as { raw?: unknown }).raw;
  if (typeof r !== "string") return null;
  try { return JSON.parse(r); } catch { return null; }
}

function toItems(resp: Record<string, Record<string, Answer>> | undefined, dims: Dim[]): AdminCriterion[] {
  const items: AdminCriterion[] = [];
  if (!resp) return items;
  for (const d of dims) {
    for (const c of d.criteria ?? []) {
      const a = resp[d.id]?.[c.id];
      if (!a) continue;
      items.push({ dimension: d.label ?? d.id, criterion: c.label ?? c.id, level: Number(a.value) || 0, uncertain: !!a.uncertain, note: typeof a.note === "string" ? a.note : "" });
    }
  }
  return items;
}

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (isAdmin !== true) throw new Error("Geen toegang.");
    const invited = await context.supabase.rpc("is_allowed_dma_email", { _email: String(context.claims.email || "") });
    if (invited.error || invited.data !== true) throw new Error("Geen toegang.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profiles }, { data: states }] = await Promise.all([
      supabaseAdmin.from("profiles").select("id, email, display_name"),
      supabaseAdmin.from("user_state").select("user_id, key, value").in("key", ["dma_state_v2", "assessment_all_v1"]),
    ]);
    const users: AdminUser[] = (profiles ?? []).map((p) => {
      const mine = (states ?? []).filter((s) => s.user_id === p.id);
      const state = parse(mine.find((s) => s.key === "dma_state_v2")?.value);
      const assessments: AdminAssessment[] = [];
      if (state?.assessmentsByDefinitionId) {
        for (const [defId, list] of Object.entries(state.assessmentsByDefinitionId as Record<string, any[]>)) {
          const dims: Dim[] = state.definitionsById?.[defId]?.dimensions ?? [];
          for (const a of list ?? []) {
            const meta = a?.meta ?? a?.resp?._meta ?? {};
            assessments.push({ id: `${defId}-${a?.id}`, org: meta.org || "—", assessor: meta.assessor || "", role: meta.role || "", status: a?.status || "saved", savedAt: typeof a?.savedAt === "number" ? a.savedAt : null, items: toItems(a?.resp, dims) });
          }
        }
      }
      return { userId: p.id, email: p.email, name: p.display_name, assessments: assessments.sort((x, y) => (y.savedAt ?? 0) - (x.savedAt ?? 0)) };
    });
    return users.sort((a, b) => a.email.localeCompare(b.email));
  });
