# Project rules

Rules for everyone changing this code, people and coding agents alike.

- Keep all private DMA state in authenticated per-user database rows; the legacy localStorage layer is only a browser cache.
- Keep AI access inside authenticated TanStack server functions so company assessment data never goes to the provider directly from the browser. AI runs only through the OpenAI-compatible API configured with AI_API_KEY, AI_BASE_URL and AI_MODEL in src/lib/ai.functions.ts.
- Use DmaBrand for the workspace and sign-in wordmark, keeping brand styling centralized without altering exported report assets.
- Treat every started assessment as a resumable per-user draft in the same assessment collection used by the companies view.
- Resolve email admission from the server-managed invitation list and require server-validated admin roles for granting access; new invitees receive assessor roles only.
- Keep report exports (PDF and Word) definition-driven and company-scoped, with vector radar plots in the PDF and paginated editable report text so downloaded reports match the active assessment.
- Keep the active model in the single DMA state, persist every state change, and confirm model imports in per-user storage before reporting success; switching must preserve model-scoped drafts.
- Statement scoring uses src/legacy/level-status.js (capability/barrier types per statement, with a text-based proposal when a model has no type) so UI, stored levels and tests share one rule.
- The company self assessment is reachable only through unguessable per-link tokens validated server-side in src/lib/self-assessment.functions.ts; respondents never get database access.
- Self-assessment display ordering uses a browser-safe helper that preserves statement IDs and within-dimension order, so presentation changes never alter stored answers or scoring.
- The report is built once as format-neutral blocks in src/legacy/report-document.js (data from src/legacy/report-data.js) and rendered by src/legacy/report-pdf.js (PDF) and src/legacy/report-docx.js (Word, no extra dependency). Editable AI text uses "## section" headings that the exporters map back to report sections.
- Built-in models live in src/legacy/models/ (oldest to newest in index.ts) and are served only after sign-in; new assessments use the newest built-in model unless the user picks another one in Settings, and started drafts keep their own model.
- Database changes go in a new SQL file in drizzle/migrations/ (next number); never edit a migration that has been released. `docker compose run --rm db-setup` applies new files.
- Configuration lives in .env (ignored by git and Docker); .env.example documents every variable. Never commit secrets.
