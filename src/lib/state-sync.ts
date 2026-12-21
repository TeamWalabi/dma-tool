import { supabase } from "@/integrations/supabase/client";

// Keys that stay device-local (UI preferences / transient flags).
const LOCAL_ONLY = new Set([
  "theme",
  "theme_variant",
  "lang",
  "screen",
  "autoResultsTab",
  "autoSearchFromAssessment",
]);

const shouldSync = (key: string) => !LOCAL_ONLY.has(key) && !key.startsWith('sb-') && !key.startsWith('lovable');

let patched = false;
let activeUserId: string | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function pushValue(key: string, value: string | null) {
  const userId = activeUserId;
  if (!userId) return;
  const existing = timers.get(key);
  if (existing) clearTimeout(existing);
  timers.set(
    key,
    setTimeout(async () => {
      timers.delete(key);
      try {
        if (value === null) {
          if (activeUserId !== userId) return;
          await supabase.from("user_state").delete().eq("user_id", userId).eq("key", key);
        } else {
          if (activeUserId !== userId) return;
          await supabase
            .from("user_state")
            .upsert({ user_id: userId, key, value: { raw: value } }, { onConflict: "user_id,key" });
        }
      } catch (err) {
        console.error("state-sync push failed", key, err);
      }
    }, 400),
  );
}

/** Confirm critical model saves before reporting success in the import form. */
export async function persistStateValue(key: string, value: string) {
  const userId = activeUserId;
  if (!userId) throw new Error('Je bent niet ingelogd.');
  const timer = timers.get(key);
  if (timer) clearTimeout(timer);
  timers.delete(key);
  const { error } = await supabase.from('user_state').upsert(
    { user_id: userId, key, value: { raw: value } },
    { onConflict: 'user_id,key' },
  );
  if (error) throw error;
}

/** Load the signed-in user's state into localStorage, then mirror future writes back. */
export async function hydrateFromServer() {
  if (typeof window === "undefined") return;
  activeUserId = null;
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw authError ?? new Error("Not signed in");
    const { error: bootstrapError } = await supabase.rpc("bootstrap_dma_account");
    if (bootstrapError) throw bootstrapError;
    const { data, error } = await supabase.from("user_state").select("key, value").eq("user_id", authData.user.id);
    if (error) throw error;
    // A browser cache must never expose a previous user's private workspace.
    for (const key of Object.keys(window.localStorage)) {
      if (shouldSync(key) && !key.startsWith("sb-") && !key.startsWith("lovable")) {
        window.localStorage.removeItem(key);
      }
    }
    for (const row of data ?? []) {
      const raw = (row.value as { raw?: unknown } | null)?.raw;
      if (typeof raw === "string") {
        window.localStorage.setItem(row.key, raw);
      }
    }
    activeUserId = authData.user.id;
  } catch (err) {
    console.error("state-sync hydrate failed", err);
    activeUserId = null;
    throw new Error("Je account heeft geen toegang of je gegevens konden niet worden geladen.");
  }

  if (patched) return;
  patched = true;

  const proto = window.localStorage;
  const origSet = proto.setItem.bind(proto);
  const origRemove = proto.removeItem.bind(proto);
  const origClear = proto.clear.bind(proto);

  window.localStorage.setItem = (key: string, value: string) => {
    origSet(key, value);
    if (shouldSync(key)) pushValue(key, value);
  };
  window.localStorage.removeItem = (key: string) => {
    origRemove(key);
    if (shouldSync(key)) pushValue(key, null);
  };
  window.localStorage.clear = () => {
    const keys = Object.keys(proto);
    origClear();
    keys.filter(shouldSync).forEach((k) => pushValue(k, null));
  };
}
