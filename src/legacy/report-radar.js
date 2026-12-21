// Radar (spider) plot geometry shared by the PDF exporter (vector, jsPDF) and
// the Word exporter (PNG rendered on a canvas).

export const RADAR_COLORS = {
  grid: [205, 210, 215],
  axisText: [120, 120, 120],
  label: [50, 50, 50],
  current: [31, 78, 121],
  previous: [150, 150, 150],
};

/** Points and label anchors for a radar with n axes around (cx, cy). */
export function radarGeometry({ cx, cy, radius, count, max }) {
  const angles = Array.from(
    { length: count },
    (_, i) => ((-90 + (360 / count) * i) * Math.PI) / 180,
  );
  const point = (i, value) => {
    const d = (radius * Math.max(0, Math.min(max, Number(value) || 0))) / max;
    return [cx + d * Math.cos(angles[i]), cy + d * Math.sin(angles[i])];
  };
  const rings = Array.from({ length: max }, (_, k) => angles.map((_, i) => point(i, k + 1)));
  const spokes = angles.map((_, i) => point(i, max));
  const labelAnchor = (i, offset) => {
    const a = angles[i];
    const cos = Math.cos(a);
    return {
      x: cx + (radius + offset) * cos,
      y: cy + (radius + offset) * Math.sin(a),
      align: Math.abs(cos) < 0.2 ? "center" : cos > 0 ? "left" : "right",
      below: Math.sin(a) > 0.2,
    };
  };
  return { angles, point, rings, spokes, labelAnchor };
}

function rgb(c) {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Renders a radar to a PNG data URL (browser only). Returns { dataUrl, width, height } in pixels. */
export function radarToPng({
  labels,
  values,
  previous = null,
  seriesNames = null,
  max = 5,
  small = false,
}) {
  const scale = 2;
  const width = 900;
  const height = small ? 700 : 640;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  const radius = small ? 220 : 210;
  const cx = width / 2;
  const cy = (seriesNames ? height - 40 : height) / 2 + 4;
  const n = labels.length;
  if (n < 3) {
    ctx.fillStyle = rgb(RADAR_COLORS.label);
    ctx.font = "18px Arial, sans-serif";
    labels.forEach((l, i) => ctx.fillText(`${l}: ${values[i]}`, 40, 60 + i * 28));
    return { dataUrl: canvas.toDataURL("image/png"), width, height };
  }
  const g = radarGeometry({ cx, cy, radius, count: n, max });
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgb(RADAR_COLORS.grid);
  g.rings.forEach((ring) => {
    ctx.beginPath();
    ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  });
  g.spokes.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();
  });
  ctx.fillStyle = rgb(RADAR_COLORS.axisText);
  ctx.font = "13px Arial, sans-serif";
  ctx.textAlign = "left";
  for (let k = 0; k <= max; k++) ctx.fillText(String(k), cx + 4, cy - (radius * k) / max - 3);
  ctx.fillStyle = rgb(RADAR_COLORS.label);
  ctx.font = `${small ? 15 : 17}px Arial, sans-serif`;
  const lineH = small ? 18 : 20;
  labels.forEach((label, i) => {
    const a = g.labelAnchor(i, 14);
    ctx.textAlign = a.align;
    const lines = wrapCanvasText(ctx, label, small ? 170 : 190);
    const startY = a.below
      ? a.y + lineH * 0.8
      : a.align === "center"
        ? a.y - (lines.length - 1) * lineH - 4
        : a.y - ((lines.length - 1) * lineH) / 2 + 5;
    lines.forEach((ln, j) => ctx.fillText(ln, a.x, startY + j * lineH));
  });
  const series = (vals, color, dashed) => {
    const pts = vals.map((v, i) => g.point(i, v));
    ctx.strokeStyle = rgb(color);
    ctx.lineWidth = dashed ? 2 : 3;
    ctx.setLineDash(dashed ? [8, 6] : []);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    if (!dashed) {
      ctx.fillStyle = rgb(color);
      pts.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  };
  if (previous) series(previous, RADAR_COLORS.previous, true);
  series(values, RADAR_COLORS.current, false);
  if (seriesNames) {
    ctx.font = "15px Arial, sans-serif";
    ctx.textAlign = "left";
    const y = height - 20;
    const items = [
      [seriesNames[0], RADAR_COLORS.previous, true],
      [seriesNames[1], RADAR_COLORS.current, false],
    ];
    let x = cx - 110;
    for (const [name, color, dashed] of items) {
      ctx.strokeStyle = rgb(color);
      ctx.lineWidth = dashed ? 2 : 3;
      ctx.setLineDash(dashed ? [8, 6] : []);
      ctx.beginPath();
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x + 36, y - 5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = rgb(RADAR_COLORS.label);
      ctx.fillText(name, x + 44, y);
      x += 130;
    }
  }
  return { dataUrl: canvas.toDataURL("image/png"), width, height };
}
