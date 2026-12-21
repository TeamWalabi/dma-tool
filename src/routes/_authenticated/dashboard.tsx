import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import LegacyApp from "@/components/LegacyApp";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Assessment | DMA-tool" },
    { name: "description", content: "Beoordeel digitale volwassenheid en maak een onderbouwde implementatieroadmap." },
    { property: "og:title", content: "Assessment | DMA-tool" },
    { property: "og:description", content: "Digital Maturity Assessment voor NXTGEN Hightech Agrifood." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <ClientOnly fallback={<div className="p-6 text-sm text-muted-foreground">Laden…</div>}><LegacyApp /></ClientOnly>,
});