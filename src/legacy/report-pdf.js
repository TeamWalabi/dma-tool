// PDF report: renders the format-neutral report blocks (report-document.js)
// with jsPDF. Radar plots are drawn as vectors. Neutral layout, no branding.
import { radarGeometry, RADAR_COLORS } from "./report-radar";

const ACCENT = [31, 78, 121];
const MARGIN = 20;

// jsPDF's standard fonts use WinAnsi; map characters outside it.
const clean = (s) =>
  String(s ?? "")
    .replace(/[\u2010-\u2012\u2212]/g, "-")
    .replace(/[\u2192]/g, "->")
    .replace(/[\u00A0\u202F]/g, " ");

/** Renders the report and returns the jsPDF document (used by tests). */
export function renderReportPDF({ jsPDF, document: report }) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const width = pageW - 2 * MARGIN;
  const bottom = pageH - 18;
  let y = MARGIN;

  const setFont = (style = "normal", size = 10, color = [30, 30, 30]) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  const newPage = () => {
    doc.addPage();
    y = MARGIN;
  };
  const need = (h) => {
    if (y + h > bottom) newPage();
  };

  // Writes segments [{text, bold}] as a wrapped paragraph; returns nothing, advances y.
  const writeRich = (
    segments,
    { x = MARGIN, w = width, size = 10, lineH = 5, prefix = null } = {},
  ) => {
    const words = [];
    segments.forEach((seg) =>
      clean(seg.text)
        .split(/(\s+)/)
        .forEach((part) => {
          if (part) words.push({ text: part, bold: !!seg.bold });
        }),
    );
    const lines = [];
    let line = [];
    let lineW = 0;
    const measure = (wd) => {
      setFont(wd.bold ? "bold" : "normal", size);
      return doc.getTextWidth(wd.text);
    };
    for (const wd of words) {
      const ww = measure(wd);
      if (/^\s+$/.test(wd.text)) {
        if (line.length) {
          line.push(wd);
          lineW += ww;
        }
        continue;
      }
      if (lineW + ww > w && line.length) {
        while (line.length && /^\s+$/.test(line[line.length - 1].text)) line.pop();
        lines.push(line);
        line = [];
        lineW = 0;
      }
      line.push(wd);
      lineW += ww;
    }
    if (line.length) lines.push(line);
    lines.forEach((ln, idx) => {
      need(lineH);
      if (idx === 0 && prefix) {
        setFont("normal", size);
        doc.text(prefix, x - 5, y);
      }
      // Draw runs of the same style as one string (better kerning and text extraction).
      const runs = [];
      for (const wd of ln) {
        const last = runs[runs.length - 1];
        if (last && last.bold === wd.bold) last.text += wd.text;
        else runs.push({ text: wd.text, bold: wd.bold });
      }
      let cx = x;
      for (const r of runs) {
        setFont(r.bold ? "bold" : "normal", size);
        doc.text(r.text, cx, y);
        cx += doc.getTextWidth(r.text);
      }
      y += lineH;
    });
  };

  const drawRadar = (block) => {
    const n = block.labels.length;
    const height = block.small ? 112 : 100;
    need(height + 14);
    setFont("bold", 11, [40, 40, 40]);
    doc.text(clean(block.title), pageW / 2, y + 2, { align: "center" });
    const radius = block.small ? 36 : 34;
    const cx = pageW / 2;
    const cy = y + 10 + height / 2 - (block.seriesNames ? 6 : 2);
    if (n < 3) {
      setFont("normal", 10);
      block.labels.forEach((l, i) =>
        doc.text(clean(`${l}: ${block.values[i]}`), MARGIN, y + 12 + i * 6),
      );
      y += height;
      return;
    }
    const g = radarGeometry({ cx, cy, radius, count: n, max: block.max });
    doc.setDrawColor(...RADAR_COLORS.grid);
    doc.setLineWidth(0.2);
    g.rings.forEach((ring) => ring.forEach((p, i) => doc.line(...p, ...ring[(i + 1) % n])));
    g.spokes.forEach((p) => doc.line(cx, cy, ...p));
    setFont("normal", 6.5, RADAR_COLORS.axisText);
    for (let k = 0; k <= block.max; k++)
      doc.text(String(k), cx + 1, cy - (radius * k) / block.max - 0.8);
    const fontSize = block.small ? 7 : 8;
    setFont("normal", fontSize, RADAR_COLORS.label);
    const lineH = fontSize * 0.42;
    block.labels.forEach((label, i) => {
      const a = g.labelAnchor(i, 4);
      const lines = doc.splitTextToSize(clean(label), block.small ? 36 : 40);
      const startY = a.below
        ? a.y + lineH
        : a.align === "center"
          ? a.y - (lines.length - 1) * lineH - 1
          : a.y - ((lines.length - 1) * lineH) / 2 + 1;
      lines.forEach((ln, j) => doc.text(ln, a.x, startY + j * lineH, { align: a.align }));
    });
    const series = (vals, color, dashed) => {
      const pts = vals.map((v, i) => g.point(i, v));
      doc.setDrawColor(...color);
      doc.setLineWidth(dashed ? 0.45 : 0.7);
      if (dashed) doc.setLineDashPattern([1.6, 1.2], 0);
      pts.forEach((p, i) => doc.line(...p, ...pts[(i + 1) % n]));
      if (dashed) doc.setLineDashPattern([], 0);
      if (!dashed) {
        doc.setFillColor(...color);
        pts.forEach((p) => doc.circle(...p, 0.9, "F"));
      }
    };
    if (block.previous) series(block.previous, RADAR_COLORS.previous, true);
    series(block.values, RADAR_COLORS.current, false);
    if (block.seriesNames) {
      const ly = y + height + 2;
      let lx = cx - 26;
      [
        [block.seriesNames[0], RADAR_COLORS.previous, true],
        [block.seriesNames[1], RADAR_COLORS.current, false],
      ].forEach(([name, color, dashed]) => {
        doc.setDrawColor(...color);
        doc.setLineWidth(dashed ? 0.45 : 0.7);
        if (dashed) doc.setLineDashPattern([1.6, 1.2], 0);
        doc.line(lx, ly - 1, lx + 8, ly - 1);
        doc.setLineDashPattern([], 0);
        setFont("normal", 8, RADAR_COLORS.label);
        doc.text(clean(name), lx + 10, ly);
        lx += 30;
      });
      y += 6;
    }
    y += height + 4;
  };

  // Headings wrap when they are longer than the text width.
  const heading = (text, size, color, before, offset, after) => {
    y += before;
    setFont("bold", size, color);
    const lines = doc.splitTextToSize(clean(text), width);
    const lineH = size * 0.45;
    lines.forEach((line, i) => doc.text(line, MARGIN, y + offset + i * lineH));
    y += offset + (lines.length - 1) * lineH + after;
  };

  const caption = (text) => {
    need(6);
    setFont("italic", 8.5, [90, 90, 90]);
    doc.splitTextToSize(clean(text), width).forEach((l) => {
      doc.text(l, MARGIN, y);
      y += 4;
    });
    y += 3;
  };

  // Space a block needs to stay together with the heading above it.
  const keepWithNext = (next) => {
    if (!next) return 0;
    if (next.type === "radar") return (next.small ? 112 : 100) + 16 + (next.seriesNames ? 6 : 0);
    if (next.type === "table") return 30;
    return 16;
  };
  report.blocks.forEach((block, index) => {
    if (["h1", "h2", "h3", "h4"].includes(block.type))
      need(12 + keepWithNext(report.blocks[index + 1]));
    switch (block.type) {
      case "title": {
        setFont("bold", 26, ACCENT);
        doc.text(clean(block.title), MARGIN, 95);
        setFont("normal", 18, [40, 40, 40]);
        doc
          .splitTextToSize(clean(block.subtitle), width)
          .forEach((l, i) => doc.text(l, MARGIN, 108 + i * 8));
        doc.setDrawColor(...ACCENT);
        doc.setLineWidth(0.8);
        doc.line(MARGIN, 122, MARGIN + 40, 122);
        setFont("normal", 11, [60, 60, 60]);
        block.lines.forEach((l, i) => doc.text(clean(l), MARGIN, 134 + i * 7));
        break;
      }
      case "pagebreak":
        newPage();
        break;
      case "h1":
        heading(block.text, 16, ACCENT, 2, 4, 7);
        break;
      case "h2":
        heading(block.text, 14, ACCENT, 1, 3, 6);
        break;
      case "h3":
        heading(block.text, 11.5, [40, 60, 90], 1, 2, 5);
        break;
      case "h4":
        heading(block.text, 10.5, [30, 30, 30], 2, 2, 5);
        break;
      case "p":
        writeRich([{ text: block.text }], {});
        if (block.placeholder) doc.setTextColor(30, 30, 30);
        y += 2.5;
        break;
      case "bullets":
        block.items.forEach((item) =>
          writeRich([{ text: item }], { x: MARGIN + 6, w: width - 6, prefix: "\u2022" }),
        );
        y += 2.5;
        break;
      case "numbered":
        block.items.forEach((segs, i) =>
          writeRich(segs, { x: MARGIN + 6, w: width - 6, prefix: `${i + 1}.` }),
        );
        y += 2.5;
        break;
      case "table": {
        need(20);
        caption(block.caption);
        const cols = block.head.length;
        const columnStyles = {};
        (block.widths || []).forEach((w, i) => {
          columnStyles[i] = { cellWidth: w * width, halign: (block.align || [])[i] || "left" };
        });
        doc.autoTable({
          startY: y,
          margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: 20 },
          head: [block.head.map(clean)],
          body: block.rows.map((r) =>
            r.group
              ? [
                  {
                    content: clean(r.group),
                    colSpan: cols,
                    styles: { fontStyle: "bold", fillColor: [238, 241, 245], textColor: ACCENT },
                  },
                ]
              : r.cells.map((c, i) => ({
                  content: clean(i === 0 && r.indent ? `    ${c}` : c),
                  styles: r.strong ? { fontStyle: "bold", fillColor: [232, 238, 244] } : {},
                })),
          ),
          theme: "grid",
          styles: {
            font: "helvetica",
            fontSize: 9,
            cellPadding: 1.8,
            valign: "top",
            lineColor: [205, 210, 215],
            lineWidth: 0.2,
            textColor: [30, 30, 30],
          },
          headStyles: { fillColor: ACCENT, textColor: [255, 255, 255], fontStyle: "bold" },
          columnStyles,
          rowPageBreak: "avoid",
          showHead: "everyPage",
        });
        y = doc.lastAutoTable.finalY + 6;
        break;
      }
      case "radar":
        drawRadar(block);
        caption(block.caption);
        break;
      default:
        break;
    }
  });

  const total = doc.getNumberOfPages();
  const footerLeft = clean(report.blocks.find((b) => b.type === "title")?.subtitle || "");
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    setFont("normal", 8, [130, 130, 130]);
    doc.text(footerLeft, MARGIN, pageH - 8);
    doc.text(`${i} / ${total}`, pageW - MARGIN, pageH - 8, { align: "right" });
  }
  return doc;
}

export function exportReportPDF({ jsPDF, document: report }) {
  renderReportPDF({ jsPDF, document: report }).save(`${clean(report.fileBase)}.pdf`);
}
