import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthPage";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Inloggen | DMA-tool" },
    { name: "description", content: "Log in op de beveiligde Digital Maturity Assessment-tool." },
    { property: "og:title", content: "Inloggen | DMA-tool" },
    { property: "og:description", content: "Beveiligde toegang tot de Digital Maturity Assessment-tool." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});