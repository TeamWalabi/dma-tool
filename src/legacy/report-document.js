// Builds the report as a list of format-neutral blocks. The PDF and Word
// exporters render the same blocks, so both downloads have identical content.
//
// Structure (follows the established maturity report layout):
//   title page · introduction (method, levels, criteria table) · business
//   processes and software · maturity assessment (score table + dimension
//   radar) · organisational maturity (radar + text per dimension) · technical
//   maturity (idem) · follow-up of previous recommendations · recommendations
import { levelDescription, parseReportText, reportHeadings } from "./report-data";

// Labels for the previous and current measurement: years, or full dates when
// both fall in the same year.
function measurementLabels(model) {
  const a = model.previous.date;
  const b = model.date;
  return a.slice(0, 4) === b.slice(0, 4) ? [a, b] : [a.slice(0, 4), b.slice(0, 4)];
}

function levelLabel(model, value) {
  const level = model.levelOf(value);
  return level ? level.name : "";
}

function fallbackDimensionText(model, dim) {
  const nl = model.nl;
  if (!dim.score) {
    return {
      text: nl
        ? `De dimensie ${dim.label.toLowerCase()} is nog niet (volledig) beoordeeld.`
        : `The dimension ${dim.label.toLowerCase()} has not been (fully) assessed yet.`,
      bullets: [],
    };
  }
  const name = levelLabel(model, dim.score);
  const parts = [];
  parts.push(
    nl
      ? `De organisatie bevindt zich op niveau ${dim.score}${name ? ` (${name})` : ""} voor de dimensie ${dim.label.toLowerCase()}.`
      : `The organisation is at level ${dim.score}${name ? ` (${name})` : ""} for the dimension ${dim.label.toLowerCase()}.`,
  );
  parts.push(
    dim.criteria.map((c) => `${c.label}: ${nl ? "niveau" : "level"} ${c.score}`).join("; ") + ".",
  );
  if (dim.previousScore !== null && dim.previousScore !== undefined) {
    const diff = dim.score - dim.previousScore;
    parts.push(
      nl
        ? diff === 0
          ? "De dimensiescore is gelijk aan de vorige meting."
          : `De dimensiescore is ${diff > 0 ? "gestegen" : "gedaald"} ten opzichte van de vorige meting (niveau ${dim.previousScore}).`
        : diff === 0
          ? "The dimension score is unchanged since the previous assessment."
          : `The dimension score has ${diff > 0 ? "increased" : "decreased"} since the previous assessment (level ${dim.previousScore}).`,
    );
  }
  const weakest = dim.criteria.filter((c) => c.score === dim.score && c.nextLevel);
  const bullets = weakest.flatMap((c) =>
    c.missingForNext.slice(0, 3).map((s) => `${c.label}: ${s.text}`),
  );
  if (bullets.length) {
    const nextName = levelLabel(model, dim.score + 1);
    parts.push(
      nl
        ? `Om door te groeien naar niveau ${dim.score + 1}${nextName ? ` (${nextName})` : ""} ontbreken nog onder meer de volgende capabilities:`
        : `To grow to level ${dim.score + 1}${nextName ? ` (${nextName})` : ""}, the following capabilities are still missing, among others:`,
    );
  }
  return { text: parts.join(" "), bullets };
}

function fallbackSummary(model) {
  const nl = model.nl;
  const scored = model.dimensions.filter((d) => d.score > 0);
  if (!scored.length)
    return nl ? "Er zijn nog geen dimensies beoordeeld." : "No dimensions have been assessed yet.";
  const max = Math.max(...scored.map((d) => d.score));
  const min = Math.min(...scored.map((d) => d.score));
  const list = (ds) => ds.map((d) => d.label.toLowerCase()).join(", ");
  const highest = scored.filter((d) => d.score === max);
  const lowest = scored.filter((d) => d.score === min);
  return nl
    ? `De organisatie scoort het hoogst op ${list(highest)} (niveau ${max}) en het laagst op ${list(lowest)} (niveau ${min}). Volgens het zwakste-schakelprincipe bepaalt het laagst scorende criterium de dimensiescore.`
    : `The organisation scores highest on ${list(highest)} (level ${max}) and lowest on ${list(lowest)} (level ${min}). Following the weakest-link principle, the lowest criterion determines the dimension score.`;
}

function fallbackRecommendations(model) {
  const nl = model.nl;
  const scored = model.dimensions.filter((d) => d.score > 0);
  if (!scored.length) return [];
  const min = Math.min(...scored.map((d) => d.score));
  return scored
    .filter((d) => d.score === min)
    .slice(0, 3)
    .map((d) => {
      const caps = d.criteria
        .filter((c) => c.score === d.score)
        .flatMap((c) =>
          c.missingForNext
            .filter((s) => s.level === d.score + 1)
            .slice(0, 2)
            .map((s) => s.text),
        );
      return {
        title: nl ? `Versterk ${d.label.toLowerCase()}` : `Strengthen ${d.label.toLowerCase()}`,
        text: caps.length ? (nl ? "Richt je op: " : "Focus on: ") + caps.join(" ") : "",
      };
    });
}

/** Returns { blocks, fileBase } for the exporters. */
export function buildReportDocument(model, reportText) {
  const nl = model.nl;
  const H = reportHeadings(nl);
  const s = parseReportText(reportText, model, nl);
  const blocks = [];
  let table = 0;
  let figure = 0;
  const p = (text, opts = {}) => {
    if (text && String(text).trim())
      String(text)
        .trim()
        .split(/\n{2,}/)
        .forEach((par) =>
          blocks.push({ type: "p", text: par.replace(/\n/g, " ").trim(), ...opts }),
        );
  };
  const richText = (text) => {
    // Paragraphs, with lines starting with "- " rendered as bullets.
    String(text || "")
      .trim()
      .split(/\n{2,}/)
      .forEach((chunk) => {
        const lines = chunk.split("\n");
        if (lines.every((l) => /^\s*[-•*]\s+/.test(l)))
          blocks.push({ type: "bullets", items: lines.map((l) => l.replace(/^\s*[-•*]\s+/, "")) });
        else p(chunk);
      });
  };
  const hasPrev = !!model.previous;

  // Title page
  blocks.push({
    type: "title",
    title: nl ? "Digitale volwassenheidstest" : "Digital maturity assessment",
    subtitle: model.organisation || (nl ? "Organisatie" : "Organisation"),
    lines: [
      `${nl ? "Datum beoordeling" : "Assessment date"}: ${model.date}`,
      model.assessor
        ? `${nl ? "Beoordelaar" : "Assessor"}: ${model.assessor}${model.role ? ` (${model.role})` : ""}`
        : "",
      model.modelName ? `${nl ? "Beoordelingsmodel" : "Assessment model"}: ${model.modelName}` : "",
      `${nl ? "Versie" : "Version"}: ${nl ? "concept" : "draft"}, ${new Date().toISOString().slice(0, 10)}`,
    ].filter(Boolean),
  });
  blocks.push({ type: "pagebreak" });

  // Introduction
  blocks.push({ type: "h1", text: nl ? "Introductie" : "Introduction" });
  p(
    nl
      ? `Dit rapport beschrijft de digitale volwassenheid van ${model.organisation || "de organisatie"}, vastgesteld op ${model.date} met een digitale volwassenheidstest. Doel van de test is in kaart te brengen waar de organisatie staat op de digitale ontwikkelingsladder en waar de belangrijkste kansen en knelpunten liggen voor verdere digitalisering.${hasPrev ? ` Omdat er op ${model.previous.date} een eerdere meting is gedaan, maakt dit rapport ook de voortgang sinds die meting zichtbaar.` : ""} De beoordeling is uitgevoerd in een semigestructureerd interview.`
      : `This report describes the digital maturity of ${model.organisation || "the organisation"}, assessed on ${model.date} with a digital maturity assessment. The aim is to show where the organisation stands on the digital development ladder and where the main opportunities and bottlenecks for further digitalisation lie.${hasPrev ? ` Because an earlier assessment took place on ${model.previous.date}, this report also shows the progress since then.` : ""} The assessment was carried out in a semi-structured interview.`,
  );
  p(
    nl
      ? `De test maakt onderscheid tussen organisatievolwassenheid en technische volwassenheid en werkt met ${model.levels.length} volwassenheidsniveaus:`
      : `The assessment distinguishes organisational maturity from technical maturity and uses ${model.levels.length} maturity levels:`,
  );
  blocks.push({
    type: "numbered",
    items: model.levels.map((l) => {
      const d = levelDescription(l.title, nl);
      return d
        ? [{ text: l.name, bold: true }, { text: `: ${d}` }]
        : [{ text: l.name, bold: true }];
    }),
  });
  p(
    nl
      ? `Elke dimensie bestaat uit een aantal criteria (Tabel ${table + 1}). Voor ieder criterium zijn per niveau stellingen geformuleerd. Een stelling beschrijft een capability (iets wat de organisatie heeft of doet) of een kenmerkende beperking van dat niveau. Een niveau is behaald als minstens de helft van de stellingen van dat niveau van toepassing is én alle capabilities van de onderliggende niveaus aanwezig zijn. De dimensiescore is gelijk aan het laagst behaalde criterium binnen die dimensie, het zogenoemde zwakste-schakelprincipe.`
      : `Each dimension consists of a number of criteria (Table ${table + 1}). For every criterion, statements are formulated per level. A statement describes either a capability (something the organisation has or does) or a typical limitation of that level. A level is achieved when at least half of its statements apply and all capabilities of the levels below are present. The dimension score equals the lowest criterion score within that dimension: the weakest-link principle.`,
  );
  table += 1;
  blocks.push({
    type: "table",
    caption: nl
      ? `Tabel ${table}: Dimensies en criteria`
      : `Table ${table}: Dimensions and criteria`,
    head: [nl ? "Dimensie" : "Dimension", nl ? "Criteria" : "Criteria"],
    widths: [0.3, 0.7],
    rows: [
      ...(model.organisational.length
        ? [{ group: nl ? "Organisatievolwassenheid" : "Organisational maturity" }]
        : []),
      ...model.organisational.map((d) => ({
        cells: [d.label, d.criteria.map((c) => c.label).join("\n")],
      })),
      ...(model.technical.length
        ? [{ group: nl ? "Technische volwassenheid" : "Technical maturity" }]
        : []),
      ...model.technical.map((d) => ({
        cells: [d.label, d.criteria.map((c) => c.label).join("\n")],
      })),
    ],
  });

  // Business processes and software
  blocks.push({ type: "h1", text: H.context });
  if (s.context) richText(s.context);
  else if (model.systems.length) {
    p(
      nl
        ? "Tijdens de beoordeling zijn de volgende informatiesystemen genoemd:"
        : "The following information systems were mentioned during the assessment:",
    );
    blocks.push({
      type: "bullets",
      items: model.systems.map(
        (x) =>
          `${x.name}${x.purpose ? `: ${x.purpose}` : ""}${x.integrations ? ` (${nl ? "koppelingen" : "integrations"}: ${x.integrations})` : ""}`,
      ),
    });
  } else {
    p(
      nl
        ? "[Beschrijf hier de belangrijkste bedrijfsprocessen van de organisatie en de software die deze ondersteunt.]"
        : "[Describe the main business processes of the organisation and the software that supports them.]",
      { placeholder: true },
    );
  }

  // Maturity assessment
  blocks.push({ type: "h1", text: nl ? "Beoordeling volwassenheid" : "Maturity assessment" });
  table += 1;
  figure += 1;
  p(
    nl
      ? `Het overzicht van de digitale volwassenheid staat in Tabel ${table} en Figuur ${figure}. In de volgende paragrafen wordt per dimensie toegelicht hoe de score tot stand is gekomen en welke stappen nodig zijn om door te groeien naar het volgende niveau. Deze stappen zijn afgeleid van de capabilities die voor het volgende niveau nog ontbreken.`
      : `Table ${table} and Figure ${figure} give an overview of the digital maturity. The following sections explain per dimension how the score came about and which steps are needed to grow to the next level. These steps are derived from the capabilities still missing for the next level.`,
  );
  const diff = (a, b) =>
    a === null || a === undefined || b === null || b === undefined
      ? ""
      : a - b > 0
        ? `+${a - b}`
        : String(a - b);
  const scoreHead = hasPrev
    ? [
        nl ? "Dimensie / criterium" : "Dimension / criterion",
        ...measurementLabels(model),
        nl ? "Verschil" : "Change",
      ]
    : [nl ? "Dimensie / criterium" : "Dimension / criterion", nl ? "Niveau" : "Level"];
  blocks.push({
    type: "table",
    caption: nl
      ? `Tabel ${table}: Scores per dimensie en criterium`
      : `Table ${table}: Scores per dimension and criterion`,
    head: scoreHead,
    widths: hasPrev ? [0.64, 0.12, 0.12, 0.12] : [0.82, 0.18],
    align: hasPrev ? ["left", "center", "center", "center"] : ["left", "center"],
    rows: model.dimensions
      .flatMap((d) => [
        {
          strong: true,
          cells: hasPrev
            ? [d.label, d.previousScore ?? "-", d.score, diff(d.score, d.previousScore)]
            : [d.label, d.score],
        },
        ...d.criteria.map((c) => ({
          indent: true,
          cells: hasPrev
            ? [c.label, c.previousScore ?? "-", c.score, diff(c.score, c.previousScore)]
            : [c.label, c.score],
        })),
      ])
      .map((r) => ({ ...r, cells: r.cells.map(String) })),
  });
  blocks.push({
    type: "radar",
    title: nl ? "Volwassenheidsdimensies" : "Maturity dimensions",
    labels: model.dimensions.map((d) => d.label),
    values: model.dimensions.map((d) => d.score),
    previous: hasPrev ? model.dimensions.map((d) => d.previousScore || 0) : null,
    seriesNames: hasPrev ? measurementLabels(model) : null,
    max: model.maxLevel,
    caption: nl
      ? `Figuur ${figure}: Volwassenheid per dimensie${hasPrev ? " bij de vorige en de huidige meting" : ""}`
      : `Figure ${figure}: Maturity per dimension${hasPrev ? " in the previous and current assessment" : ""}`,
  });
  richText(s.summary || fallbackSummary(model));

  // Organisational and technical maturity
  const groupSection = (title, dims) => {
    if (!dims.length) return;
    blocks.push({ type: "h2", text: title });
    figure += 1;
    const crit = dims.flatMap((d) => d.criteria);
    blocks.push({
      type: "radar",
      title,
      labels: crit.map((c) => c.label),
      values: crit.map((c) => c.score),
      previous: hasPrev ? crit.map((c) => c.previousScore || 0) : null,
      seriesNames: hasPrev ? measurementLabels(model) : null,
      max: model.maxLevel,
      small: true,
      caption: nl
        ? `Figuur ${figure}: ${title} per criterium`
        : `Figure ${figure}: ${title} per criterion`,
    });
    for (const d of dims) {
      const name = levelLabel(model, d.score);
      blocks.push({
        type: "h3",
        text: `${d.label}: ${nl ? "Niveau" : "Level"} ${d.score}${name ? ` (${name})` : ""}`,
      });
      if (s.dimensions[d.id]) richText(s.dimensions[d.id]);
      else {
        const fb = fallbackDimensionText(model, d);
        p(fb.text);
        if (fb.bullets.length) blocks.push({ type: "bullets", items: fb.bullets });
      }
    }
  };
  groupSection(nl ? "Organisatievolwassenheid" : "Organisational maturity", model.organisational);
  groupSection(nl ? "Technische volwassenheid" : "Technical maturity", model.technical);

  for (const extra of s.extra) {
    blocks.push({ type: "h1", text: extra.heading });
    richText(extra.text);
  }

  if (s.followUp) {
    blocks.push({ type: "h1", text: H.followUp });
    richText(s.followUp);
  }

  const recs = s.recommendations.length ? s.recommendations : fallbackRecommendations(model);
  if (recs.length) {
    blocks.push({ type: "h1", text: H.recommendations });
    p(
      nl
        ? "Hieronder staan de aanbevelingen die het meest in het oog springen en kunnen bijdragen aan een hoger niveau van digitale volwassenheid. Ze zijn gebaseerd op de stappen om door te groeien per dimensie en op het interview."
        : "Below are the most prominent recommendations that can contribute to a higher level of digital maturity. They are based on the steps to grow per dimension and on the interview.",
    );
    for (const r of recs) {
      if (r.title) blocks.push({ type: "h4", text: r.title });
      if (r.text) richText(r.text);
    }
  }

  const safe = String(model.organisation || "DMA")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .trim();
  return {
    blocks,
    fileBase: `${safe} ${nl ? "digitale volwassenheid" : "digital maturity"} ${model.date}`,
  };
}
