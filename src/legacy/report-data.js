// Report model shared by the PDF and Word exports and by the AI prompt.
// Everything is derived from the active definition and the stored answers, so
// the report always matches the assessment and its scoring rule
// (src/legacy/level-status.js).
import { bulletType } from "./level-status";

export const ORGANISATIONAL_DIMENSIONS = ["business_process", "people_culture", "strategy"];
export const TECHNICAL_DIMENSIONS = ["digital_governance", "technology", "data_analysis"];
const RESULTS_IDS = new Set(["assessment_results", "results"]);

const LEVEL_DESCRIPTIONS = {
  nl: {
    "ad hoc": "geen structuur, processen zijn ongecoördineerd",
    beheerd: "eerste processen en regels zijn aanwezig, vaak lokaal of afdelingsgericht",
    geïntegreerd: "organisatiebrede coördinatie en gestandaardiseerde werkwijzen",
    voorspelbaar: "proactieve, datagedreven besluitvorming, ook met externe partijen",
    innovatief: "continue verbetering, externe samenwerking en innovatie centraal",
  },
  en: {
    "ad hoc": "no structure, processes are uncoordinated",
    managed: "first processes and rules are in place, often local or departmental",
    integrated: "organisation-wide coordination and standardised ways of working",
    predictable: "proactive, data-driven decision-making, also with external partners",
    innovative: "continuous improvement, external collaboration and innovation at the core",
  },
};
const LEVEL_ALIASES = {
  managed: "beheerd",
  integrated: "geïntegreerd",
  predictable: "voorspelbaar",
  innovative: "innovatief",
};

/** "Niveau 3: Geïntegreerd" -> "Geïntegreerd" */
export function levelName(title) {
  return String(title || "")
    .replace(/^\s*(niveau|level)\s*\d+\s*[:.\-–]\s*/i, "")
    .trim();
}

export function levelDescription(title, nl) {
  const key = levelName(title).toLowerCase();
  const table = LEVEL_DESCRIPTIONS[nl ? "nl" : "en"];
  if (table[key]) return table[key];
  const alias = nl
    ? LEVEL_ALIASES[key]
    : Object.keys(LEVEL_ALIASES).find((k) => LEVEL_ALIASES[k] === key);
  return (alias && table[alias]) || "";
}

export function assessedDimensions(definition) {
  return (definition?.dimensions || []).filter(
    (d) =>
      d &&
      !RESULTS_IDS.has(d.id) &&
      d.id !== definition?.resultsDimensionId &&
      Array.isArray(d.criteria) &&
      d.criteria.length,
  );
}

function sortedOptions(criterion) {
  return [...(criterion.options || [])].sort((a, b) => Number(a.value) - Number(b.value));
}

/** Levels of the model (taken from the first criterion), e.g. [{value: 1, title, name}]. */
export function modelLevels(definition) {
  const first = assessedDimensions(definition)[0]?.criteria?.[0];
  return first
    ? sortedOptions(first).map((o) => ({
        value: Number(o.value),
        title: o.title || "",
        name: levelName(o.title) || String(o.value),
      }))
    : [];
}

function minScore(values) {
  const answered = values.filter((v) => Number(v) > 0);
  return answered.length ? Math.min(...answered) : 0;
}

function criterionDetail(criterion, answer, previousAnswer, translate) {
  const options = sortedOptions(criterion);
  const score = Number(answer?.value) || 0;
  const checks = answer?.checks || {};
  const isChecked = (o, i) => !!(checks[o.value] && checks[o.value][i]);
  const statements = (filter) =>
    options.flatMap((o) =>
      (o.bullets || [])
        .map((text, i) => ({
          level: Number(o.value),
          text: translate(text),
          type: bulletType(o, i),
          checked: isChecked(o, i),
        }))
        .filter(filter),
    );
  const current = options.find((o) => Number(o.value) === score);
  const next = options.find((o) => Number(o.value) === score + 1);
  return {
    id: criterion.id,
    label: translate(criterion.label || criterion.id),
    score,
    levelTitle: current ? translate(current.title) : "",
    previousScore: previousAnswer ? Number(previousAnswer.value) || 0 : null,
    note: typeof answer?.note === "string" ? answer.note.trim() : "",
    uncertain: !!answer?.uncertain,
    // Evidence: what is in place up to the current level, and the barriers recognised.
    capabilitiesPresent: statements(
      (s) => s.type === "C" && s.checked && s.level <= Math.max(score, 1),
    ),
    barriersPresent: statements((s) => s.type === "B" && s.checked),
    // Steps to the next level: every capability up to and including the next level still unchecked.
    nextLevel: next ? { value: Number(next.value), title: translate(next.title) } : null,
    missingForNext: next
      ? statements((s) => s.type === "C" && !s.checked && s.level <= score + 1)
      : [],
  };
}

// When an assessment took place: its start date, else its creation id (a
// Date.now() timestamp), and only as a last resort its last save.
function assessmentTime(item, meta) {
  const started = Date.parse(meta?.startedAt || "");
  if (started) return started;
  if (typeof item?.id === "number" && item.id > 1e12) return item.id;
  return Number(item?.savedAt) || 0;
}

function answeredCount(resp) {
  let n = 0;
  for (const [key, dim] of Object.entries(resp || {})) {
    if (key === "_meta" || !dim || typeof dim !== "object") continue;
    for (const answer of Object.values(dim)) if (answer && Number(answer.value) > 0) n += 1;
  }
  return n;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Finds the most recent earlier assessment of the same organisation (any model)
 * to compare with. Ignores drafts that were barely filled in and records from
 * the same day (restarted or duplicate drafts).
 */
export function findPreviousAssessment(state, current, { minAnswered = 1 } = {}) {
  const norm = (v) =>
    String(v || "")
      .trim()
      .toLowerCase();
  const org = norm(current?.org);
  if (!org) return null;
  const currentTime = Date.parse(current?.startedAt || "") || Date.now();
  let best = null;
  for (const [definitionId, list] of Object.entries(state?.assessmentsByDefinitionId || {})) {
    for (const item of list || []) {
      if (!item || (current?.id != null && item.id === current.id)) continue;
      const meta = item.meta || item.resp?._meta || {};
      if (norm(meta.org) !== org) continue;
      const time = assessmentTime(item, meta);
      if (!time || currentTime - time < DAY) continue;
      if (item.status !== "completed" && answeredCount(item.resp) < minAnswered) continue;
      if (!best || time > best.time) best = { time, definitionId, resp: item.resp || {}, meta };
    }
  }
  return best;
}

/**
 * Builds the complete report model.
 * previous: optional { time, resp, meta } from findPreviousAssessment.
 */
export function buildReportModel({
  definition,
  response = {},
  meta = {},
  previous = null,
  nl = true,
  translate = (s) => s,
  modelName = "",
  systems = [],
}) {
  const prevResp = previous?.resp || null;
  const dims = assessedDimensions(definition).map((dim) => {
    const criteria = dim.criteria.map((c) =>
      criterionDetail(
        c,
        response?.[dim.id]?.[c.id],
        prevResp ? prevResp?.[dim.id]?.[c.id] : null,
        translate,
      ),
    );
    const score = minScore(criteria.map((c) => c.score));
    const hasPrevious = prevResp && criteria.some((c) => c.previousScore !== null);
    return {
      id: dim.id,
      label: translate(dim.label || dim.id),
      rawLabel: dim.label || dim.id,
      score,
      previousScore: hasPrevious ? minScore(criteria.map((c) => c.previousScore || 0)) : null,
      criteria,
    };
  });
  const levels = modelLevels(definition);
  const levelOf = (value) => levels.find((l) => l.value === value) || null;
  const known = (ids) => dims.filter((d) => ids.includes(d.id));
  let organisational = known(ORGANISATIONAL_DIMENSIONS);
  let technical = known(TECHNICAL_DIMENSIONS);
  if (!organisational.length && !technical.length) {
    const half = Math.ceil(dims.length / 2);
    organisational = dims.slice(0, half);
    technical = dims.slice(half);
  }
  const previousRecommendations = previous?.resp?._meta?.reportText
    ? parseReportText(previous.resp._meta.reportText, { dimensions: [] }, nl).recommendations.map(
        (r) => r.title,
      )
    : [];
  return {
    nl,
    organisation: String(meta.org || "").trim(),
    assessor: String(meta.assessor || "").trim(),
    role: String(meta.role || "").trim(),
    date: (meta.startedAt || new Date().toISOString()).slice(0, 10),
    modelName,
    levels,
    maxLevel: Math.max(1, ...levels.map((l) => l.value)),
    levelOf,
    dimensions: dims,
    organisational,
    technical,
    overall: minScore(dims.map((d) => d.score)),
    previous:
      previous && dims.some((d) => d.previousScore !== null)
        ? {
            date: new Date(previous.time).toISOString().slice(0, 10),
            recommendations: previousRecommendations,
          }
        : null,
    systems: (systems || [])
      .filter((s) => s && s.name)
      .map((s) => ({
        name: String(s.name),
        purpose: String(s.purpose || ""),
        integrations: String(s.integrations || ""),
      })),
  };
}

/**
 * Compact, factual input for the AI writer (no personal data beyond the
 * organisation name). Shrinks the detail step by step so the result always
 * stays valid JSON within maxLength characters.
 */
export function reportContextForAI(model, maxLength = 59000) {
  const levels = [
    { note: 800, inPlace: 4, barriers: 4, missing: 6 },
    { note: 400, inPlace: 2, barriers: 2, missing: 4 },
    { note: 200, inPlace: 0, barriers: 0, missing: 3 },
    { note: 0, inPlace: 0, barriers: 0, missing: 2 },
  ];
  let out = "";
  for (const lim of levels) {
    out = JSON.stringify({
      organisation: model.organisation,
      assessmentDate: model.date,
      previousAssessmentDate: model.previous?.date || null,
      previousRecommendations: model.previous?.recommendations || [],
      levels: model.levels.map((l) => ({ value: l.value, name: l.name })),
      systems: model.systems.length ? model.systems : undefined,
      dimensions: model.dimensions.map((d) => ({
        id: d.id,
        dimension: d.label,
        group: model.organisational.includes(d) ? "organisational" : "technical",
        level: d.score,
        previousLevel: d.previousScore,
        criteria: d.criteria.map((c) => ({
          criterion: c.label,
          level: c.score,
          previousLevel: c.previousScore,
          uncertain: c.uncertain || undefined,
          assessorNote: c.note && lim.note ? c.note.slice(0, lim.note) : undefined,
          inPlace: lim.inPlace
            ? c.capabilitiesPresent.slice(-lim.inPlace).map((s) => s.text)
            : undefined,
          barriers: lim.barriers
            ? c.barriersPresent.slice(0, lim.barriers).map((s) => s.text)
            : undefined,
          missingForNextLevel: c.missingForNext.slice(0, lim.missing).map((s) => s.text),
        })),
      })),
    });
    if (out.length <= maxLength) return out;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Editable report text. The AI result is stored as plain text with "## "
// section headings so assessors can edit it before exporting. The exporters
// parse it back into sections; anything missing falls back to generated text.

export function reportHeadings(nl) {
  return nl
    ? {
        summary: "Samenvatting",
        context: "Bedrijfsprocessen en software",
        followUp: "Opvolging eerdere aanbevelingen",
        recommendations: "Aanbevelingen",
      }
    : {
        summary: "Summary",
        context: "Business processes and software",
        followUp: "Follow-up of previous recommendations",
        recommendations: "Recommendations",
      };
}

export function sectionsToText(sections, model, nl) {
  const h = reportHeadings(nl);
  const out = [];
  const add = (heading, text) => {
    if (text && String(text).trim()) out.push(`## ${heading}\n${String(text).trim()}`);
  };
  add(h.summary, sections.summary);
  add(h.context, sections.context);
  for (const d of model.dimensions) add(d.label, sections.dimensions?.[d.id]);
  add(h.followUp, sections.followUp);
  const recs = (sections.recommendations || []).filter((r) => r && (r.title || r.text));
  if (recs.length)
    out.push(
      `## ${h.recommendations}\n${recs.map((r) => `### ${String(r.title || "").trim()}\n${String(r.text || "").trim()}`).join("\n\n")}`,
    );
  return out.join("\n\n");
}

export function parseReportText(text, model, nl) {
  const h = reportHeadings(nl);
  const result = {
    summary: "",
    context: "",
    followUp: "",
    dimensions: {},
    recommendations: [],
    extra: [],
  };
  const raw = String(text || "")
    .replace(/\r\n/g, "\n")
    .trim();
  if (!raw) return result;
  if (!/^##\s/m.test(raw)) {
    result.summary = raw;
    return result;
  }
  const norm = (s) =>
    String(s || "")
      .trim()
      .toLowerCase()
      .replace(/[:.]$/, "");
  const byHeading = new Map();
  const alt = reportHeadings(!nl);
  // Dimensions match on their label in either language and on their id; the
  // fixed report sections take precedence when a label would collide.
  for (const d of model.dimensions || []) {
    for (const name of [d.id, d.rawLabel, d.label])
      if (name) byHeading.set(norm(name), `dim:${d.id}`);
  }
  for (const key of ["summary", "context", "followUp", "recommendations"]) {
    byHeading.set(norm(h[key]), key);
    byHeading.set(norm(alt[key]), key);
  }
  const parts = raw.split(/^##\s+/m).filter((p) => p.trim());
  for (const part of parts) {
    const [headingLine, ...rest] = part.split("\n");
    const body = rest.join("\n").trim();
    const key = byHeading.get(norm(headingLine));
    if (key === "recommendations") {
      const items = body.split(/^###[ \t]*/m).filter((x) => x.trim());
      const startsWithItem = /^###/.test(body);
      items.forEach((item, idx) => {
        if (idx === 0 && !startsWithItem) {
          if (item.trim()) result.recommendations.push({ title: "", text: item.trim() });
          return;
        }
        const [title, ...lines] = item.split("\n");
        result.recommendations.push({ title: title.trim(), text: lines.join("\n").trim() });
      });
    } else if (key && key.startsWith("dim:")) {
      result.dimensions[key.slice(4)] = body;
    } else if (key) {
      result[key] = body;
    } else if (headingLine.trim() || body) {
      result.extra.push({ heading: headingLine.trim(), text: body });
    }
  }
  return result;
}
