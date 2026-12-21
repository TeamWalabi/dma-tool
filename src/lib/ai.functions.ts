import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// AI runs only on the server, through any OpenAI-compatible chat completions
// API (OpenAI, Azure OpenAI, a LiteLLM gateway, a local Ollama, ...). Configure
// with AI_API_KEY, AI_BASE_URL and AI_MODEL (see .env.example). Assessment data
// never goes from the browser to the provider directly.

const requestSchema = z.object({
  mode: z.enum(["report", "chat"]),
  language: z.enum(["nl", "en"]),
  question: z.string().max(2000).optional(),
  context: z.string().max(60000),
});

// Lenient parsing: models often return null for empty parts; treat that as "".
const text = z
  .string()
  .nullish()
  .catch("")
  .transform((v) => v ?? "");
const reportSchema = z.object({
  summary: text,
  context: text,
  dimensions: z
    .record(text)
    .nullish()
    .catch({})
    .transform((v) => v ?? {}),
  followUp: text,
  recommendations: z
    .array(z.object({ title: text, text: text }).catch({ title: "", text: "" }))
    .nullish()
    .catch([])
    .transform((v) => (v ?? []).filter((r) => r.title || r.text)),
});
export type AiReportSections = z.infer<typeof reportSchema>;

function gatewayConfig() {
  const apiKey = process.env["AI_API_KEY"];
  const model = (process.env["AI_MODEL"] || "").trim();
  if (!apiKey || !model) throw new Error("AI is not configured: set AI_API_KEY and AI_MODEL.");
  let base = (process.env["AI_BASE_URL"] || "https://api.openai.com/v1").trim().replace(/\/+$/, "");
  if (!base.endsWith("/v1")) base += "/v1";
  return { apiKey, url: `${base}/chat/completions`, model };
}

async function chatCompletion(
  messages: Array<{ role: "system" | "user"; content: string }>,
  json: boolean,
): Promise<string> {
  const { apiKey, url, model } = gatewayConfig();
  const send = (withFormat: boolean) =>
    fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        ...(withFormat ? { response_format: { type: "json_object" } } : {}),
      }),
    });
  let response = await send(json);
  // Some gateway models reject response_format; retry once without it.
  if (!response.ok && json && response.status === 400) response = await send(false);
  if (!response.ok) {
    console.error("AI provider error", response.status, (await response.text()).slice(0, 500));
    throw new Error("AI generation failed");
  }
  const result = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return result.choices?.[0]?.message?.content ?? "";
}

function parseJsonObject(text: string): unknown {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  return JSON.parse(start >= 0 && end > start ? trimmed.slice(start, end + 1) : trimmed);
}

function reportPrompt(language: "nl" | "en") {
  const lang = language === "nl" ? "Dutch" : "English";
  return `You write the narrative parts of a short digital maturity assessment report in ${lang}, for the assessed organisation itself.
The input is JSON with the organisation, the maturity levels, and per dimension the achieved level, the previous level (if there was an earlier assessment), and per criterion: level, previous level, statements in place ("inPlace"), recognised barriers, capabilities missing for the next level ("missingForNextLevel") and the assessor's interview notes.

Return ONLY a JSON object with these keys:
- "summary": one paragraph (60-120 words) on the overall picture: which dimensions are strongest and weakest, and (only if previous levels exist) what changed since the previous assessment and why, based on the notes.
- "context": one or two paragraphs describing the main business processes and the software/systems that support them, based ONLY on the assessor notes. Return "" if they contain too little information.
- "dimensions": an object keyed by dimension id. For every dimension with level > 0 write one paragraph (80-160 words) in this pattern: state the level and its name; explain per criterion how the score came about, citing concrete facts from the notes and statements; mention changes versus the previous level when available; end with what is needed to grow to the next level, phrased as concrete steps derived from "missingForNextLevel" of the lowest-scoring criteria.
- "followUp": only if "previousRecommendations" is non-empty: per previous recommendation one or two sentences on what was done, based on the notes. Otherwise "".
- "recommendations": 3 to 5 items {"title", "text"}. Title: short imperative sentence. Text: 2-4 sentences, concrete and practical, grounded in the missing capabilities and the notes; start with the weakest dimensions.

Rules: never invent facts, systems, numbers or events that are not in the input; if information is missing, write less instead of guessing. Use plain, factual language without marketing tone, no bullet lists inside paragraphs, no markdown, and refer to the organisation as "de organisatie"/"the organisation" or by its name.`;
}

export const generateDmaText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => requestSchema.parse(data))
  .handler(async ({ data, context }) => {
    const permission = await context.supabase.rpc("is_allowed_dma_email", {
      _email: String(context.claims.email || ""),
    });
    if (permission.error || !permission.data) throw new Error("Geen toegang tot de DMA-tool.");
    if (data.mode === "report") {
      const content = await chatCompletion(
        [
          {
            role: "system",
            content:
              "You are a careful digital maturity assessment analyst. Never fabricate facts, scores, sources or interventions. Output valid JSON only.",
          },
          { role: "user", content: `${reportPrompt(data.language)}\n\nINPUT\n${data.context}` },
        ],
        true,
      );
      let sections: AiReportSections;
      try {
        sections = reportSchema.parse(parseJsonObject(content));
      } catch {
        // Fall back to the raw text as summary rather than losing the answer.
        sections = reportSchema.parse({ summary: content });
      }
      return { text: "", sections };
    }
    const language = data.language === "nl" ? "Dutch" : "English";
    const text = await chatCompletion(
      [
        {
          role: "system",
          content:
            "You are a careful digital maturity assessment analyst. Never fabricate facts, scores, sources, or interventions.",
        },
        {
          role: "user",
          content: `Answer the assessor's question in ${language}, using only the supplied assessment and roadmap context. If the answer is not supported, say that clearly. Question: ${data.question ?? ""}\n\nCONTEXT\n${data.context}`,
        },
      ],
      false,
    );
    return { text, sections: null };
  });
