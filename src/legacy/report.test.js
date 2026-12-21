import { describe, it, expect } from "vitest";
import {
  buildReportModel,
  findPreviousAssessment,
  parseReportText,
  sectionsToText,
  reportContextForAI,
} from "./report-data";
import { buildReportDocument } from "./report-document";
import { buildDocx } from "./report-docx";
import { crc32 } from "./zip-store";

const option = (value, bullets, types) => ({
  value,
  title: `Niveau ${value}: L${value}`,
  bullets,
  bulletTypes: types,
});
const criterion = (id) => ({
  id,
  label: `Crit ${id}`,
  options: [
    option(1, ["c1", "b1", "b1b"], ["C", "B", "B"]),
    option(2, ["c2", "b2", "b2b"], ["C", "B", "B"]),
    option(3, ["c3a", "c3b", "b3"], ["C", "C", "B"]),
  ],
});
const definition = {
  id: "m",
  dimensions: [
    { id: "business_process", label: "Bedrijfsproces", criteria: [criterion("a"), criterion("b")] },
    { id: "people_culture", label: "Mensen en cultuur", criteria: [criterion("c")] },
    { id: "strategy", label: "Strategie", criteria: [criterion("d")] },
    { id: "digital_governance", label: "Digitale governance", criteria: [criterion("e")] },
    { id: "technology", label: "Technologie", criteria: [criterion("f")] },
    { id: "data_analysis", label: "Gegevens en analyses", criteria: [criterion("g")] },
    { id: "assessment_results", label: "Resultaten", criteria: [] },
  ],
};
const answer = (value, checks) => ({ value, checks });
const response = {
  _meta: { org: "Proeftuin", assessor: "A", startedAt: "2026-10-28T09:00:00.000Z" },
  business_process: {
    a: answer(2, { 1: [true, true, false], 2: [true, true, false] }),
    b: answer(3, { 1: [true, false, false], 2: [true, false, false], 3: [true, true, false] }),
  },
  people_culture: { c: answer(1, { 1: [true, true, false] }) },
};

describe("report model", () => {
  const model = buildReportModel({ definition, response, meta: response._meta, nl: true });
  it("uses the weakest criterion as dimension score and splits the groups", () => {
    expect(model.dimensions.map((d) => d.score)).toEqual([2, 1, 0, 0, 0, 0]);
    expect(model.organisational.map((d) => d.id)).toEqual([
      "business_process",
      "people_culture",
      "strategy",
    ]);
    expect(model.technical.map((d) => d.id)).toEqual([
      "digital_governance",
      "technology",
      "data_analysis",
    ]);
    expect(model.levels.map((l) => l.name)).toEqual(["L1", "L2", "L3"]);
  });
  it("lists the capabilities still missing for the next level", () => {
    const a = model.dimensions[0].criteria[0];
    expect(a.nextLevel.value).toBe(3);
    expect(a.missingForNext.map((s) => s.text)).toEqual(["c3a", "c3b"]);
    const c = model.dimensions[1].criteria[0];
    expect(c.missingForNext.map((s) => s.text)).toEqual(["c2"]);
  });
  it("produces AI context without statements of other organisations", () => {
    const ctx = JSON.parse(reportContextForAI(model));
    expect(ctx.organisation).toBe("Proeftuin");
    expect(ctx.dimensions[0].criteria[0].missingForNextLevel).toEqual(["c3a", "c3b"]);
  });
});

describe("previous assessment", () => {
  it("finds the latest earlier assessment of the same organisation", () => {
    const state = {
      assessmentsByDefinitionId: {
        old: [
          {
            id: 1,
            savedAt: Date.parse("2025-04-09"),
            meta: { org: "proeftuin " },
            resp: { business_process: { a: { value: 1 } } },
          },
        ],
        m: [
          {
            id: 2,
            savedAt: Date.parse("2026-10-28"),
            meta: { org: "Proeftuin", startedAt: "2026-10-28T09:00:00.000Z" },
            resp: response,
          },
          { id: 3, savedAt: Date.parse("2024-01-01"), meta: { org: "Other" }, resp: {} },
        ],
      },
    };
    const previous = findPreviousAssessment(state, {
      id: 2,
      org: "Proeftuin",
      startedAt: "2026-10-28T09:00:00.000Z",
    });
    expect(previous.definitionId).toBe("old");
    const model = buildReportModel({
      definition,
      response,
      meta: response._meta,
      previous,
      nl: true,
    });
    expect(model.previous.date).toBe("2025-04-09");
    expect(model.dimensions[0].criteria[0].previousScore).toBe(1);
    expect(model.dimensions[0].previousScore).toBe(1);
  });
});

describe("previous assessment filters", () => {
  const item = (id, startedAt, resp, extra = {}) => ({
    id,
    meta: { org: "Proeftuin", startedAt },
    resp,
    ...extra,
  });
  const current = { id: 9, org: "Proeftuin", startedAt: "2026-10-28T09:00:00.000Z" };
  const filled = { business_process: { a: { value: 2 }, b: { value: 1 } } };
  it("ignores drafts from the same day and barely filled drafts", () => {
    const state = {
      assessmentsByDefinitionId: {
        m: [
          item(1, "2026-10-28T08:00:00.000Z", filled),
          item(2, "2026-05-01T08:00:00.000Z", { business_process: { a: { value: 1 } } }),
        ],
      },
    };
    expect(findPreviousAssessment(state, current, { minAnswered: 2 })).toBeNull();
  });
  it("accepts completed assessments regardless of how much was answered", () => {
    const state = {
      assessmentsByDefinitionId: {
        m: [
          item(
            2,
            "2026-05-01T08:00:00.000Z",
            { business_process: { a: { value: 1 } } },
            {
              status: "completed",
            },
          ),
          item(3, "2025-05-01T08:00:00.000Z", filled),
        ],
      },
    };
    expect(findPreviousAssessment(state, current, { minAnswered: 2 }).meta.startedAt).toBe(
      "2026-05-01T08:00:00.000Z",
    );
  });
  it("uses the start date, not the last save, to order assessments", () => {
    const state = {
      assessmentsByDefinitionId: {
        m: [
          item(2, "2025-03-01T08:00:00.000Z", filled, { savedAt: Date.parse("2026-10-27") }),
          item(3, "2025-09-01T08:00:00.000Z", filled, { savedAt: Date.parse("2025-09-02") }),
        ],
      },
    };
    expect(findPreviousAssessment(state, current).meta.startedAt).toBe("2025-09-01T08:00:00.000Z");
  });
});

describe("editable report text", () => {
  const model = buildReportModel({ definition, response, meta: response._meta, nl: true });
  it("round-trips sections through the editable text", () => {
    const sections = {
      summary: "Sum.",
      context: "Ctx.",
      dimensions: { business_process: "BP text", technology: "Tech text" },
      followUp: "",
      recommendations: [
        { title: "Doe X", text: "Omdat Y." },
        { title: "Doe Z", text: "Want W." },
      ],
    };
    const text = sectionsToText(sections, model, true);
    expect(text).toContain("## Bedrijfsproces");
    const parsed = parseReportText(text, model, true);
    expect(parsed.summary).toBe("Sum.");
    expect(parsed.dimensions.technology).toBe("Tech text");
    expect(parsed.recommendations).toEqual(sections.recommendations);
  });
  it("matches dimension headings by id or label and keeps fixed sections first", () => {
    const parsed = parseReportText(
      "## technology\nTech\n\n## Business process\nBP\n\n## Summary\nS\n\n## Onbekend\nX",
      {
        ...model,
        dimensions: model.dimensions.map((d, i) =>
          i === 0 ? { ...d, rawLabel: "Business process" } : d,
        ),
      },
      true,
    );
    expect(parsed.dimensions.technology).toBe("Tech");
    expect(parsed.dimensions.business_process).toBe("BP");
    expect(parsed.summary).toBe("S");
    expect(parsed.extra).toEqual([{ heading: "Onbekend", text: "X" }]);
    const clash = parseReportText(
      "## Aanbevelingen\n### A\nB",
      {
        ...model,
        dimensions: [{ id: "x", label: "Aanbevelingen", rawLabel: "Aanbevelingen" }],
      },
      true,
    );
    expect(clash.recommendations).toEqual([{ title: "A", text: "B" }]);
    expect(clash.dimensions).toEqual({});
  });
  it("keeps a recommendation with an empty title", () => {
    const text = sectionsToText(
      {
        recommendations: [
          { title: "", text: "Alleen tekst." },
          { title: "T", text: "U" },
        ],
      },
      model,
      true,
    );
    expect(parseReportText(text, model, true).recommendations).toEqual([
      { title: "", text: "Alleen tekst." },
      { title: "T", text: "U" },
    ]);
  });
  it("keeps the AI context valid JSON within the size limit", () => {
    const long = { ...response, _meta: response._meta };
    long.business_process = {
      a: { ...response.business_process.a, note: "x".repeat(5000) },
      b: { ...response.business_process.b, note: "y".repeat(5000) },
    };
    const big = buildReportModel({ definition, response: long, meta: long._meta, nl: true });
    const context = reportContextForAI(big, 3000);
    expect(context.length).toBeLessThanOrEqual(3000);
    expect(() => JSON.parse(context)).not.toThrow();
  });
  it("treats old free text as summary", () => {
    expect(parseReportText("Vrije tekst", model, true).summary).toBe("Vrije tekst");
  });
});

describe("report document and docx", () => {
  it("builds the expected sections and a valid zip package", () => {
    const model = buildReportModel({
      definition,
      response,
      meta: response._meta,
      nl: true,
      modelName: "Test",
    });
    const report = buildReportDocument(model, "");
    const headings = report.blocks
      .filter((b) => b.type === "h1" || b.type === "h2")
      .map((b) => b.text);
    expect(headings).toEqual([
      "Introductie",
      "Bedrijfsprocessen en software",
      "Beoordeling volwassenheid",
      "Organisatievolwassenheid",
      "Technische volwassenheid",
      "Aanbevelingen",
    ]);
    expect(report.blocks.filter((b) => b.type === "radar")).toHaveLength(3);
    const bytes = buildDocx(report, {
      renderRadar: () => ({ bytes: new Uint8Array([137, 80, 78, 71]), width: 900, height: 640 }),
    });
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(bytes.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(bytes.length - 22 + 10, true)).toBe(12);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain("word/media/radar3.png");
    expect(text).toContain('<w:pStyle w:val="Heading1"/>');
  });
  it("strips characters that are invalid in XML", () => {
    const model = buildReportModel({
      definition,
      response,
      meta: { ...response._meta, org: "Bad\u0001Org\uD800" },
      nl: true,
    });
    const bytes = buildDocx(buildReportDocument(model, ""), {
      renderRadar: () => ({ bytes: new Uint8Array([1]), width: 10, height: 10 }),
    });
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain("BadOrg");
    expect(text).not.toContain("Bad\u0001");
  });
  it("computes standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });
});
