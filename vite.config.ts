import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig(({ command, mode }) => {
  // Make the variables from .env available to server functions during
  // development, as Docker does at runtime. Variables already set win.
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ""))) {
    process.env[key] ??= value;
  }
  // The browser needs the public Supabase URL and publishable key at build
  // time. Take them from SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY, so .env only
  // has to list them once.
  process.env["VITE_SUPABASE_URL"] ||= process.env["SUPABASE_URL"] ?? "";
  process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||= process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "";

  return {
    server: { host: "::", port: 8080 },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
    },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({
        // Our SSR error wrapper (src/server.ts) is the server entry.
        server: { entry: "server" },
        importProtection: {
          behavior: "error",
          client: { files: ["**/server/**"], specifiers: ["server-only"] },
        },
      }),
      // Build a plain Node server (.output/server/index.mjs). Override with NITRO_PRESET.
      ...(command === "build"
        ? [nitro({ preset: process.env["NITRO_PRESET"] || "node-server" })]
        : []),
      viteReact(),
    ],
  };
});
