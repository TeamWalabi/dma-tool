#!/usr/bin/env node
// Converts an assessment model workbook (sheets Meta, Levels, Dimensions,
// Criteria, Bullets — the same template the in-app Excel import accepts) into
// the JSON format used for built-in models in src/legacy/models/.
//
// Usage:
//   node scripts/excel-to-model.mjs <workbook.xlsx> <output.json> [--id <id>] [--name <display name>] [--updated <ISO date>] [--order <dimId,dimId,...>]
//
// --id / --name / --updated override the values from the Meta sheet, which is
// useful when a workbook is a revision of an earlier model but must be added
// as a separate model. --order puts the listed dimensions first, in that order.
import fs from "node:fs";
import * as XLSX from "xlsx";

const args = process.argv.slice(2);
const positional = [];
const flags = {};
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith("--")) flags[args[i].slice(2)] = args[++i];
  else positional.push(args[i]);
}
const [input, output] = positional;
if (!input || !output) {
  console.error(
    "Usage: node scripts/excel-to-model.mjs <workbook.xlsx> <output.json> [--id <id>] [--name <name>] [--updated <ISO date>]",
  );
  process.exit(1);
}

const str = (v) => (v == null ? "" : String(v)).trim();
const num = (v) => {
  const n = Number(str(v));
  return str(v) !== "" && Number.isFinite(n) ? n : null;
};
const pick = (row, ...keys) => {
  for (const k of keys) if (row[k] !== undefined && row[k] !== "") return row[k];
  return "";
};

const wb = XLSX.read(fs.readFileSync(input));
const required = ["Meta", "Levels", "Dimensions", "Criteria", "Bullets"];
const missing = required.filter((n) => !wb.Sheets[n]);
if (missing.length) throw new Error(`Missing sheet(s): ${missing.join(", ")}`);
const rows = (name) => XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: "", raw: false });

const metaRow = rows("Meta")[0] || {};
const levels = rows("Levels")
  .map((r) => ({
    value: num(pick(r, "value", "Value", "levelValue", "level")),
    title: str(pick(r, "title", "Title", "label", "Label")),
  }))
  .filter((l) => l.value != null)
  .sort((a, b) => a.value - b.value);
if (!levels.length) throw new Error("Levels sheet has no numeric levels.");

const dimensions = rows("Dimensions")
  .map((r, i) => ({
    id: str(pick(r, "dimensionId", "DimensionId", "id", "Id")),
    label: str(pick(r, "name", "Name", "label", "Label")),
    tooltip: str(pick(r, "tooltip", "Tooltip")),
    order: num(pick(r, "order", "Order")) ?? i,
    criteria: [],
  }))
  .filter((d) => d.id && d.label)
  .sort((a, b) => a.order - b.order);
if (flags.order) {
  const wanted = flags.order
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const rank = (d) =>
    wanted.includes(d.id) ? wanted.indexOf(d.id) : wanted.length + dimensions.indexOf(d);
  dimensions.sort((a, b) => rank(a) - rank(b));
}
const dimById = Object.fromEntries(dimensions.map((d) => [d.id, d]));

const critById = {};
rows("Criteria")
  .map((r, i) => ({
    id: str(pick(r, "criterionId", "CriterionId", "id", "Id")),
    dimensionId: str(pick(r, "dimensionId", "DimensionId")),
    label: str(pick(r, "name", "Name", "label", "Label")),
    question: str(pick(r, "question", "Question")),
    tooltip: str(pick(r, "tooltip", "Tooltip")),
    order: num(pick(r, "order", "Order")) ?? i,
  }))
  .filter((c) => c.id && c.dimensionId && c.label)
  .sort((a, b) => a.order - b.order)
  .forEach((c) => {
    if (critById[c.id]) throw new Error(`Duplicate criterionId: ${c.id}`);
    const dim = dimById[c.dimensionId];
    if (!dim) throw new Error(`Criterion ${c.id} references unknown dimension ${c.dimensionId}`);
    const crit = {
      id: c.id,
      label: c.label,
      question: c.question,
      tooltip: c.tooltip,
      options: levels.map((l) => ({
        value: l.value,
        title: l.title,
        bullets: [],
        bulletTypes: [],
      })),
    };
    critById[c.id] = crit;
    dim.criteria.push(crit);
  });

rows("Bullets")
  .map((r, i) => ({ ...r, _order: num(pick(r, "order", "Order")) ?? i }))
  .sort((a, b) => a._order - b._order)
  .forEach((r) => {
    const crit = critById[str(pick(r, "criterionId", "CriterionId", "id", "Id"))];
    const level = num(pick(r, "levelValue", "LevelValue", "value", "Value", "level", "Level"));
    const text = str(pick(r, "bullet", "Bullet", "text", "Text"));
    if (!text) return;
    if (!crit) throw new Error(`Bullet references unknown criterion: ${JSON.stringify(r)}`);
    const opt = crit.options.find((o) => o.value === level);
    if (!opt) throw new Error(`Bullet references unknown level ${level} for ${crit.id}`);
    opt.bullets.push(text);
    opt.bulletTypes.push(/^b/i.test(str(pick(r, "type", "Type", "kind"))) ? "B" : "C");
  });

const model = {
  definition: {
    id: flags.id || str(pick(metaRow, "id", "definitionId")) || "imported_definition",
    dimensions: dimensions.map(({ order, ...d }) => d),
  },
  meta: {
    displayName: flags.name || str(pick(metaRow, "name", "displayName")),
    purpose: str(pick(metaRow, "purpose", "Purpose")),
    updatedAt: flags.updated || str(pick(metaRow, "updatedAt", "date")) || new Date().toISOString(),
  },
};

fs.writeFileSync(output, JSON.stringify(model) + "\n");
const count = Object.values(critById).reduce(
  (n, c) => n + c.options.reduce((m, o) => m + o.bullets.length, 0),
  0,
);
console.log(
  `${output}: ${model.definition.id} "${model.meta.displayName}" — ${dimensions.length} dimensions, ${Object.keys(critById).length} criteria, ${count} statements`,
);
