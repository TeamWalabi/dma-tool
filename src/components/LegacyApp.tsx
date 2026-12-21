import { useEffect, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { installLegacyGlobals } from "@/legacy/bootstrap";
import { hydrateFromServer } from "@/lib/state-sync";
import { getBuiltinModels } from "@/lib/builtin-model.functions";
import { Button } from "@/components/ui/button";

type Loaded = {
  App: ComponentType;
  ErrorBoundary: ComponentType<{ children?: ReactNode }>;
};

export default function LegacyApp() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    installLegacyGlobals();
    (async () => {
      // Pull the shared server state into localStorage before the legacy app
      // reads it synchronously during its first render.
      await hydrateFromServer();
      (window as unknown as { __DMA_BUILTIN_MODELS__?: unknown }).__DMA_BUILTIN_MODELS__ = JSON.parse(await getBuiltinModels());
      const m = await import("@/legacy/app.jsx");
      window.dispatchEvent(new CustomEvent("dma-auth-ready"));
      if (!cancelled) setLoaded({ App: m.App, ErrorBoundary: m.ErrorBoundary });
    })().catch(() => { if (!cancelled) setError("Je account heeft geen toegang of je gegevens konden niet worden geladen."); });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <div className="p-6 space-y-3"><p role="alert">{error}</p><Button onClick={() => window.location.reload()}>Opnieuw proberen</Button></div>;
  if (!loaded) return <div className="p-6 text-sm text-muted-foreground">Laden…</div>;
  const { App, ErrorBoundary } = loaded;
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
