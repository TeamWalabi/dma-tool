import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listDmaInvitations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("list_dma_invitations");
    if (error) throw new Error("Geen toegang tot uitnodigingen.");
    return data ?? [];
  });

export const inviteDmaEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ email: z.string().trim().email().max(254) }).parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("invite_dma_email", { _email: data.email });
    if (error) throw new Error("Uitnodiging kon niet worden opgeslagen.");
    return { ok: true };
  });