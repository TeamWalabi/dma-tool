// Word (.docx) report: renders the format-neutral report blocks
// (report-document.js) as WordprocessingML with real Word styles (Title,
// Heading 1-4, Caption, lists, tables), so the document is easy to edit.
// Radar plots are embedded as PNG images.
import { zipStore } from "./zip-store";

const ACCENT = "1F4E79";
const PAGE_TEXT_WIDTH_EMU = 5760720; // 16 cm: A4 minus 2 x 2.5 cm margins
const EMU_PER_PX = 9525;

const esc = (s) =>
  String(s ?? "")
    // Characters XML 1.0 does not allow (control characters, lone surrogates)
    // would make Word refuse the file.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const run = (
  text,
  { bold = false, italic = false, color = null, highlight = null, size = null } = {},
) => {
  const props = [
    bold && "<w:b/>",
    italic && "<w:i/>",
    color && `<w:color w:val="${color}"/>`,
    size && `<w:sz w:val="${size}"/>`,
    highlight && `<w:highlight w:val="${highlight}"/>`,
  ]
    .filter(Boolean)
    .join("");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
};
const para = (
  runs,
  { style = null, numId = null, keepNext = false, align = null, spacingBefore = null } = {},
) => {
  const pPr = [
    style && `<w:pStyle w:val="${style}"/>`,
    keepNext && "<w:keepNext/>",
    numId && `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numId}"/></w:numPr>`,
    spacingBefore !== null && `<w:spacing w:before="${spacingBefore}"/>`,
    align && `<w:jc w:val="${align}"/>`,
  ]
    .filter(Boolean)
    .join("");
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ""}${runs}</w:p>`;
};

function imageXml(relId, index, widthPx, heightPx, name) {
  const cx = Math.min(PAGE_TEXT_WIDTH_EMU, widthPx * EMU_PER_PX);
  const cy = Math.round((cx * heightPx) / widthPx);
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${index}" name="${esc(name)}" descr="${esc(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${index}" name="${esc(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

function tableXml(block) {
  const cols = block.head.length;
  const total = 9070; // twips, 16 cm
  const widths = (block.widths || Array(cols).fill(1 / cols)).map((w) => Math.round(w * total));
  const align = block.align || [];
  const border =
    '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CDD2D7"/><w:left w:val="single" w:sz="4" w:color="CDD2D7"/><w:bottom w:val="single" w:sz="4" w:color="CDD2D7"/><w:right w:val="single" w:sz="4" w:color="CDD2D7"/><w:insideH w:val="single" w:sz="4" w:color="CDD2D7"/><w:insideV w:val="single" w:sz="4" w:color="CDD2D7"/></w:tblBorders>';
  const cell = (
    text,
    i,
    { fill = null, bold = false, color = null, span = 1, indent = false } = {},
  ) => {
    const w = span > 1 ? widths.reduce((a, b) => a + b, 0) : widths[i];
    const tcPr = `<w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ""}${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ""}</w:tcPr>`;
    const lines = String(text ?? "").split("\n");
    const pars = lines
      .map(
        (line) =>
          `<w:p><w:pPr><w:pStyle w:val="TableText"/>${indent ? '<w:ind w:left="284"/>' : ""}${align[i] && span === 1 ? `<w:jc w:val="${align[i] === "center" ? "center" : align[i]}"/>` : ""}</w:pPr>${run(line, { bold, color })}</w:p>`,
      )
      .join("");
    return `<w:tc>${tcPr}${pars}</w:tc>`;
  };
  const head = `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${block.head.map((h, i) => cell(h, i, { fill: ACCENT, bold: true, color: "FFFFFF" })).join("")}</w:tr>`;
  const rows = block.rows
    .map((r) =>
      r.group
        ? `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(r.group, 0, { fill: "EEF1F5", bold: true, color: ACCENT, span: cols })}</w:tr>`
        : `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.cells.map((c, i) => cell(c, i, { fill: r.strong ? "E8EEF4" : null, bold: !!r.strong, indent: i === 0 && r.indent })).join("")}</w:tr>`,
    )
    .join("");
  return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/>${border}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="85" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${head}${rows}</w:tbl>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="nl-NL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:jc w:val="both"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="2400" w:after="240"/><w:jc w:val="left"/></w:pPr><w:rPr><w:b/><w:color w:val="${ACCENT}"/><w:sz w:val="56"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="480"/><w:jc w:val="left"/></w:pPr><w:rPr><w:color w:val="404040"/><w:sz w:val="36"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:jc w:val="left"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:color w:val="${ACCENT}"/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:jc w:val="left"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:color w:val="${ACCENT}"/><w:sz w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="60"/><w:jc w:val="left"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:color w:val="2E4A6B"/><w:sz w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading4"><w:name w:val="heading 4"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="40"/><w:jc w:val="left"/><w:outlineLvl w:val="3"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="120"/><w:jc w:val="left"/></w:pPr><w:rPr><w:i/><w:color w:val="595959"/><w:sz w:val="18"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="60"/><w:ind w:left="720"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="TableText"><w:name w:val="Table Text"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/></w:pPr><w:rPr><w:sz w:val="19"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Figure"><w:name w:val="Figure"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="0"/><w:jc w:val="center"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:tabs><w:tab w:val="right" w:pos="9070"/></w:tabs><w:spacing w:after="0"/></w:pPr><w:rPr><w:color w:val="808080"/><w:sz w:val="16"/></w:rPr></w:style>
</w:styles>`;

function numberingXml(numberedCount) {
  const bullet = `<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="\u2022"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr></w:lvl></w:abstractNum>`;
  const decimal = `<w:abstractNum w:abstractNumId="2"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`;
  // numId 1 = bullets; numId 2.. = one restarting instance per numbered list.
  const nums = ['<w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num>'];
  for (let i = 0; i < numberedCount; i++)
    nums.push(
      `<w:num w:numId="${i + 2}"><w:abstractNumId w:val="2"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`,
    );
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${bullet}${decimal}${nums.join("")}</w:numbering>`;
}

/**
 * Builds the .docx bytes. renderRadar(block) must return { bytes: Uint8Array, width, height }
 * (PNG); the browser exporter uses a canvas, tests can pass a stub.
 */
export function buildDocx(report, { renderRadar, language = "nl-NL" }) {
  const images = [];
  const body = [];
  let numbered = 0;
  for (const block of report.blocks) {
    switch (block.type) {
      case "title":
        body.push(para(run(block.title), { style: "Title" }));
        body.push(para(run(block.subtitle), { style: "Subtitle" }));
        block.lines.forEach((l) => body.push(para(run(l, { color: "404040" }), { align: "left" })));
        break;
      case "pagebreak":
        body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
        break;
      case "h1":
        body.push(para(run(block.text), { style: "Heading1" }));
        break;
      case "h2":
        body.push(para(run(block.text), { style: "Heading2" }));
        break;
      case "h3":
        body.push(para(run(block.text), { style: "Heading3" }));
        break;
      case "h4":
        body.push(para(run(block.text), { style: "Heading4" }));
        break;
      case "p":
        body.push(
          para(run(block.text, block.placeholder ? { italic: true, highlight: "yellow" } : {})),
        );
        break;
      case "bullets":
        block.items.forEach((item) =>
          body.push(para(run(item), { style: "ListParagraph", numId: 1 })),
        );
        break;
      case "numbered": {
        numbered += 1;
        block.items.forEach((segs) =>
          body.push(
            para(segs.map((sg) => run(sg.text, { bold: !!sg.bold })).join(""), {
              style: "ListParagraph",
              numId: numbered + 1,
            }),
          ),
        );
        break;
      }
      case "table":
        body.push(para(run(block.caption), { style: "Caption" }));
        body.push(tableXml(block));
        body.push(para("", { spacingBefore: 0 }));
        break;
      case "radar": {
        const img = renderRadar(block);
        const index = images.length + 1;
        images.push({
          name: `word/media/radar${index}.png`,
          data: img.bytes,
          relId: `rIdImg${index}`,
        });
        body.push(
          para(imageXml(`rIdImg${index}`, index, img.width, img.height, block.title), {
            style: "Figure",
          }),
        );
        body.push(para(run(block.caption), { style: "Caption" }));
        break;
      }
      default:
        break;
    }
  }

  const footerText = report.blocks.find((b) => b.type === "title")?.subtitle || "";
  const sectPr = `<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr>`;
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body.join("")}${sectPr}</w:body></w:document>`;
  const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr>${run(footerText)}<w:r><w:tab/></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdNumbering" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${images.map((i) => `<Relationship Id="${i.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${i.name.replace("word/", "")}"/>`).join("")}</Relationships>`;
  const settings = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="709"/><w:updateFields w:val="false"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
  const title = report.blocks.find((b) => b.type === "title");
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title ? `${title.title} - ${title.subtitle}` : "Report")}</dc:title><dc:language>${esc(language)}</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</dcterms:created></cp:coreProperties>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;

  return zipStore([
    { name: "[Content_Types].xml", data: contentTypes },
    { name: "_rels/.rels", data: rootRels },
    { name: "docProps/core.xml", data: core },
    { name: "word/document.xml", data: document },
    { name: "word/styles.xml", data: STYLES.replace('w:val="nl-NL"', `w:val="${esc(language)}"`) },
    { name: "word/numbering.xml", data: numberingXml(numbered) },
    { name: "word/settings.xml", data: settings },
    { name: "word/footer1.xml", data: footer },
    { name: "word/_rels/document.xml.rels", data: docRels },
    ...images.map((i) => ({ name: i.name, data: i.bytes || i.data })),
  ]);
}

function dataUrlToBytes(dataUrl) {
  const b64 = dataUrl.split(",")[1] || "";
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Browser download. radarToPng comes from report-radar.js. */
export function exportReportDocx({ document: report, radarToPng, nl = true }) {
  const bytes = buildDocx(report, {
    language: nl ? "nl-NL" : "en-GB",
    renderRadar: (block) => {
      const png = radarToPng(block);
      return { bytes: dataUrlToBytes(png.dataUrl), width: png.width, height: png.height };
    },
  });
  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  const url = URL.createObjectURL(blob);
  const a = window.document.createElement("a");
  a.href = url;
  a.download = `${report.fileBase}.docx`;
  window.document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
