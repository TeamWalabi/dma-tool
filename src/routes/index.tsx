import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DMA-tool | NXTGEN Hightech Agrifood" },
      {
        name: "description",
        content:
          "Beveiligde Digital Maturity Assessment-tool voor NXTGEN Hightech Agrifood.",
      },
      { property: "og:title", content: "DMA-tool | NXTGEN Hightech Agrifood" },
      {
        property: "og:description",
        content:
          "Beveiligde Digital Maturity Assessment-tool voor NXTGEN Hightech Agrifood.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() { return <AuthPage />; }
