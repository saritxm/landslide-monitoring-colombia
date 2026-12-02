// Builds Poster_Team7.pptx (A0 portrait, 33.11 x 46.81 in) on a strict row grid:
// numbered sections in reading order, equal cards per row, aligned edges. Numbers from ../numbers.tex.
// Usage (from this folder): PPTX_SKILL=<pptx skill dir> node build_poster.js
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const N = {};
for (const m of fs.readFileSync(path.join(__dirname, "..", "numbers.tex"), "utf8").matchAll(/\\newcommand\{\\(\w+)\}\{(.*)\}/g)) {
  N[m[1]] = m[2].replace(/\\%/g, "%").replace(/\\_/g, "_");
}
const A = (...p) => path.join(__dirname, "..", "..", ...p);
const THEME = {
  name: "Andes Watch", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "14213D", lt1: "FFFFFF", dk2: "334155", lt2: "EEF2F6",
            accent1: "E69F00", accent2: "D55E00", accent3: "009E73", accent4: "0072B2", accent5: "CC79A7", accent6: "56B4E9",
            hlink: "0072B2", folHlink: "6D28D9" },
};
const H = THEME.colors;
const pres = new pptxgen();
pres.defineLayout({ name: "A0P", width: 33.11, height: 46.81 });
pres.layout = "A0P";
pres.author = "Team 7";
pres.title = "Poster - Landslide Monitoring and Risk - Colombia (Team 7)";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const s = pres.addSlide();
s.background = { color: "FFFFFF" };

// ---------------------------------------------------------------- grid
const M = 1.0, GAP = 0.7, W = 33.11 - 2 * M, PAD = 0.55;
const col3 = (i) => ({ x: M + i * ((W - 2 * GAP) / 3 + GAP), w: (W - 2 * GAP) / 3 });
const BODY = 26, MUTED = "475569";

const T = (text, opt) => s.addText(text, { isTextBox: true, fontFace: "Calibri", fontSize: BODY, color: C.text1, margin: 0, valign: "top", ...opt });
const size = (f) => execSync(`python3 -c "from PIL import Image;im=Image.open('${f}');print(im.width,im.height)"`).toString().trim().split(" ").map(Number);
const pic = (f, x, y, maxW, maxH, center = true) => {
  const [pw, ph] = size(f); const k = Math.min(maxW / pw, maxH / ph);
  const w = pw * k, h = ph * k;
  s.addImage({ path: f, x: center ? x + (maxW - w) / 2 : x, y, w, h });
  return h;
};
// A section card: tinted rounded box, numbered badge and title; returns the content box
const section = (n, title, x, y, w, h, col = H.dk1) => {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: H.lt2 }, line: { color: H.lt2 }, rectRadius: 0.3 });
  s.addShape(pres.shapes.OVAL, { x: x + PAD, y: y + PAD, w: 0.95, h: 0.95, fill: { color: col }, line: { color: col } });
  T(String(n), { x: x + PAD, y: y + PAD, w: 0.95, h: 0.95, fontSize: 30, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
  T(title, { x: x + PAD + 1.25, y: y + PAD, w: w - 2 * PAD - 1.25, h: 0.95, fontSize: 40, bold: true, fontFace: "Cambria", valign: "middle" });
  return { x: x + PAD, y: y + PAD + 1.35, w: w - 2 * PAD, h: h - 2 * PAD - 1.35 };
};
const stat = (x, y, w, big, small, col) => {
  T(big, { x, y, w, h: 1.3, fontSize: 60, bold: true, fontFace: "Cambria", color: col });
  T(small, { x, y: y + 1.35, w, h: 1.1, fontSize: 24, color: MUTED });
};
const bullets = (items, x, y, w, h, size = BODY) =>
  T(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })), { x, y, w, h, fontSize: size, paraSpaceAfter: 14 });

// ---------------------------------------------------------------- header
s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 33.11, h: 6.0, fill: { color: H.dk1 }, line: { color: H.dk1 } });
[H.accent3, H.accent1, H.accent2].forEach((c, i) => s.addShape(pres.shapes.OVAL, { x: M + i * 1.0, y: 0.8, w: 0.7, h: 0.7, fill: { color: c }, line: { color: c } }));
T("Landslide Monitoring and Risk — Colombia", { x: M, y: 1.7, w: W, h: 1.5, fontSize: 96, bold: true, fontFace: "Cambria", color: "FFFFFF" });
T("Comparing current rainfall with ten years of history to support landslide watch decisions in the Colombian Andes",
  { x: M, y: 3.3, w: W, h: 0.8, fontSize: 36, color: "CADCFC" });
T("Samuel Alberto Leal Saenz · Cristian Andres Gamez Nuñez · Sara Nicolle Martinez Moreno   |   Team 7 · Data Analysis Programming 2026-I · Prof. Carlos Andrés Sierra · Universidad Distrital Francisco José de Caldas",
  { x: M, y: 4.4, w: W, h: 1.1, fontSize: 26, color: "FFFFFF" });

// ---------------------------------------------------------------- row A: 1 question · 2 sources · 3 quality policy
let y = 6.6, h = 7.4;
let b = section(1, "The question", col3(0).x, y, col3(0).w, h, H.accent2);
stat(b.x, b.y, b.w, "329 deaths", "Mocoa debris flow, 2017, after a few hours of intense local rain", H.accent2);
T("An analyst in the UNGRD national crisis room must decide where to issue a landslide watch now, and whether the current rain is unusual for the season.",
  { x: b.x, y: b.y + 2.8, w: b.w, h: 3.0 });

b = section(2, "Four open sources", col3(1).x, y, col3(1).w, h, H.accent4);
[["Open-Meteo Forecast", "REST API, hourly · " + N.rowsRain + " rows", H.accent4],
 ["Open-Meteo ERA5", "REST backfill 2016–2025 · " + N.rowsEra + " rows", H.accent6],
 ["NASA LHASA", "Web scraping + GeoTIFF window", H.accent5],
 ["NASA Landslide Catalog", "CSV 2007–2017 · " + N.rowsGlc + " events", H.accent1]].forEach(([n, d, c], i) => {
  const yy = b.y + i * 1.25;
  s.addShape(pres.shapes.OVAL, { x: b.x, y: yy + 0.12, w: 0.55, h: 0.55, fill: { color: c }, line: { color: c } });
  T(n, { x: b.x + 0.85, y: yy, w: b.w - 0.85, h: 0.6, fontSize: 28, bold: true });
  T(d, { x: b.x + 0.85, y: yy + 0.62, w: b.w - 0.85, h: 0.6, fontSize: 24, color: MUTED });
});

b = section(3, "Never invent a value", col3(2).x, y, col3(2).w, h, H.accent3);
bullets(["Missing → kept null and flagged (unknown deaths are not 0)",
         "Impossible → rejected and counted (rain outside 0–300 mm/h)",
         "Extreme → flagged, never removed",
         "Idempotent: unchanged payloads skipped, each file processed once, latest forecast poll wins"],
        b.x, b.y, b.w, b.h);

// ---------------------------------------------------------------- row B: 4 architecture (full width)
y += h + GAP; h = 6.9;
b = section(4, "Medallion pipeline: Airflow in Docker, Bronze JSON, Silver Parquet, Gold with PySpark, Dash", M, y, W, h, H.dk1);
pic(A("docs/final/architecture_final.png"), b.x, b.y, b.w, b.h);

// ---------------------------------------------------------------- row C: 5 what the analyst sees (2/3) · 6 indicator (1/3)
y += h + GAP; h = 9.2;
const wide = col3(0).w * 2 + GAP;
b = section(5, "What the analyst sees now (dashboard, port 8051)", M, y, wide, h, H.accent3);
const imgW = b.w * 0.58;
pic(A("final_delivery/assets/story_top.jpg"), b.x, b.y, imgW, b.h, false);
const rx = b.x + imgW + 0.6, rw = b.w - imgW - 0.6;
stat(rx, b.y, rw / 2 - 0.2, N.topScore, N.topCity + ": highest score (MEDIUM); no city is HIGH", H.accent1);
stat(rx + rw / 2 + 0.2, b.y, rw / 2 - 0.2, N.topRatio + "%", "of its December 5-day P90 (" + N.topPant + " mm)", H.accent4);
T("“" + N.plainSummary.replace(/\\/g, "") + "”", { x: rx, y: b.y + 2.8, w: rw, h: b.h - 2.8, fontSize: 25, italic: true, color: "334155" });

b = section(6, "Landslide Risk Indicator", col3(2).x, y, col3(2).w, h, H.accent1);
[["0.35", "24 h rain ÷ 75 mm"], ["0.35", "5-day rain ÷ monthly P90"], ["0.20", "NASA LHASA hazard"], ["0.10", "landslides within 30 km ÷ 5"]].forEach(([wt, d], i) => {
  T(wt, { x: b.x, y: b.y + i * 1.05, w: 1.9, h: 1.0, fontSize: 40, bold: true, fontFace: "Cambria" });
  T(d, { x: b.x + 2.0, y: b.y + 0.12 + i * 1.05, w: b.w - 2.0, h: 0.9, fontSize: 26 });
});
const bw = (b.w - 0.4) / 3;
[["LOW", "< 0.40", H.accent3], ["MEDIUM", "0.40–0.70", H.accent1], ["HIGH", "≥ 0.70", H.accent2]].forEach(([l, r, c], i) => {
  const x = b.x + i * (bw + 0.2);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: b.y + 4.35, w: bw, h: 1.5, fill: { color: c }, line: { color: c }, rectRadius: 0.2 });
  T([{ text: l, options: { bold: true, breakLine: true } }, { text: r }], { x, y: b.y + 4.35, w: bw, h: 1.5, fontSize: 24, color: "FFFFFF", align: "center", valign: "middle" });
});
T("Each part is capped at 1; parameters live in src/gold/transformations.py.", { x: b.x, y: b.y + 6.05, w: b.w, h: 0.7, fontSize: 22, color: MUTED });

// ---------------------------------------------------------------- row D: 7 governance · 8 back-test · 9 sensitivity
y += h + GAP; h = 10.5;
b = section(7, "Data governance (port 8050)", col3(0).x, y, col3(0).w, h, H.dk1);
let used = pic(A("final_delivery/assets/gov_top.jpg"), b.x, b.y, b.w, 5.5);
const sw = b.w / 3;
stat(b.x, b.y + used + 0.4, sw - 0.15, N.nullMean + "%", "null rate, fields in use", H.accent3);
stat(b.x + sw, b.y + used + 0.4, sw - 0.15, "0%", "duplicates after (" + N.dupMean + "% before)", H.dk1);
stat(b.x + 2 * sw, b.y + used + 0.4, sw - 0.15, N.alerts, "real alerts (polling gaps, stale LHASA)", H.accent2);

b = section(8, "Back-test 2016–2017", col3(1).x, y, col3(1).w, h, H.accent2);
used = pic(A("docs/final/fig_backtest.png"), b.x, b.y, b.w, 4.2);
T([{ text: N.btMedHigh + "% vs " + N.btDaysMedHigh + "%", options: { bold: true, color: H.accent3 } },
   { text: " of landslide days vs. ordinary days rated MEDIUM or HIGH (" + N.btN + " events)." }],
  { x: b.x, y: b.y + used + 0.4, w: b.w, h: 1.7 });
T("Missed: Mocoa 2017, a local storm that a 31 km reanalysis cell averages away.", { x: b.x, y: b.y + used + 2.2, w: b.w, h: 1.7, color: H.accent2 });

b = section(9, "Sensitivity", col3(2).x, y, col3(2).w, h, H.dk1);
used = pic(A("docs/final/fig_sensitivity.png"), b.x, b.y, b.w, 4.6);
T("Across " + N.sensScenarios + " alternative weightings, at most " + N.sensMaxChanged + " of 10 cities change level and " + N.topCity +
  " stays first: the ranking is robust; the thresholds need calibration.", { x: b.x, y: b.y + used + 0.4, w: b.w, h: 2.4 });

// ---------------------------------------------------------------- row E: conclusions (dark band)
y += h + GAP; h = 2.3;
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y, w: W, h, fill: { color: H.dk1 }, line: { color: H.dk1 }, rectRadius: 0.3 });
[["Result", "Four messy public sources become one traceable Gold layer and two dashboards."],
 ["Limit", "Ranks places for attention; it does not predict slope failure."],
 ["Next", "0.25° grid, satellite/radar rain for convective storms, more events to calibrate."]].forEach(([k, v], i) => {
  const c = col3(i);
  T([{ text: k + "  ", options: { bold: true, color: [H.accent3, H.accent1, H.accent6][i] } }, { text: v, options: { color: "FFFFFF" } }],
    { x: c.x + PAD, y: y + 0.4, w: c.w - 2 * PAD, h: h - 0.8, fontSize: 26, valign: "middle" });
});

// ---------------------------------------------------------------- footer
T("github.com/saritxm/landslide-monitoring-colombia · tag v1.0-final · Data: Open-Meteo.com (CC BY 4.0), ERA5 (Copernicus/ECMWF), NASA GLC (Kirschbaum et al. 2010, 2015), NASA LHASA (Stanley & Kirschbaum 2017)",
  { x: M, y: y + h + 0.25, w: W, h: 0.6, fontSize: 22, color: "64748B" });

(async () => {
  const out = path.join(__dirname, "..", "Poster_Team7.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out, "bottom", (y + h).toFixed(2));
})();
