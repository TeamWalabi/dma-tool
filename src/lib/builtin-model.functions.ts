import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// The built-in assessment models are served only to signed-in, invited users,
// so they never ship inside a publicly downloadable browser bundle.
// Returns a JSON array ordered from oldest to newest.
export const getBuiltinModels = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const permission = await context.supabase.rpc("is_allowed_dma_email", {
      _email: String(context.claims.email || ""),
    });
    if (permission.error || !permission.data) throw new Error("Geen toegang tot de DMA-tool.");
    const { loadBuiltinModels } = await import("@/legacy/models");
    return JSON.stringify(await loadBuiltinModels());
  });
