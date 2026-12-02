// Builds Poster_Team7.pptx (A0 portrait, 33.11 x 46.81 in): academic poster on a strict row grid,
// 12 numbered sections in reading order with explanatory text. Numbers from ../numbers.tex.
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
const AS = (f) => A("final_delivery", "assets", f);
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

// ---------------------------------------------------------------- grid and helpers
const M = 0.9, GAP = 0.55, W = 33.11 - 2 * M, PAD = 0.5, BODY = 22, MUTED = "475569";
const col3 = (i) => ({ x: M + i * ((W - 2 * GAP) / 3 + GAP), w: (W - 2 * GAP) / 3 });
const T = (text, opt) => s.addText(text, { isTextBox: true, fontFace: "Calibri", fontSize: BODY, color: C.text1, margin: 0, valign: "top", ...opt });
const size = (f) => execSync(`python3 -c "from PIL import Image;im=Image.open('${f}');print(im.width,im.height)"`).toString().trim().split(" ").map(Number);
const pic = (f, x, y, maxW, maxH, center = true) => {
  const [pw, ph] = size(f); const k = Math.min(maxW / pw, maxH / ph); const w = pw * k, h = ph * k;
  const px = center ? x + (maxW - w) / 2 : x;
  s.addImage({ path: f, x: px, y, w, h });
  s.addShape(pres.shapes.RECTANGLE, { x: px, y, w, h, fill: { color: "FFFFFF", transparency: 100 }, line: { color: "CBD5E1", width: 1 } });
  return [w, h];
};
const section = (n, title, x, y, w, h, col = H.dk1) => {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: H.lt2 }, line: { color: H.lt2 }, rectRadius: 0.25 });
  s.addShape(pres.shapes.OVAL, { x: x + PAD, y: y + PAD, w: 0.85, h: 0.85, fill: { color: col }, line: { color: col } });
  T(String(n), { x: x + PAD, y: y + PAD, w: 0.85, h: 0.85, fontSize: 28, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
  T(title, { x: x + PAD + 1.1, y: y + PAD, w: w - 2 * PAD - 1.1, h: 0.85, fontSize: 36, bold: true, fontFace: "Cambria", valign: "middle" });
  return { x: x + PAD, y: y + PAD + 1.15, w: w - 2 * PAD, h: h - 2 * PAD - 1.15 };
};
const para = (text, x, y, w, h, opt = {}) => T(text, { x, y, w, h, paraSpaceAfter: 8, ...opt });
const rich = (items, x, y, w, h, opt = {}) => // [[bold lead, text], ...] as bullets
  T(items.flatMap(([b, t], i) => [{ text: b, options: { bold: true, bullet: true } }, { text: " " + t, options: { breakLine: i < items.length - 1 } }]),
    { x, y, w, h, paraSpaceAfter: 10, ...opt });
const stat = (x, y, w, big, small, col) => {
  T(big, { x, y, w, h: 1.0, fontSize: 48, bold: true, fontFace: "Cambria", color: col });
  T(small, { x, y: y + 1.05, w, h: 0.9, fontSize: 20, color: MUTED });
};

// ---------------------------------------------------------------- header
s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 33.11, h: 5.2, fill: { color: H.dk1 }, line: { color: H.dk1 } });
[H.accent3, H.accent1, H.accent2].forEach((c, i) => s.addShape(pres.shapes.OVAL, { x: M + i * 0.9, y: 0.65, w: 0.6, h: 0.6, fill: { color: c }, line: { color: c } }));
T("Landslide Monitoring and Risk — Colombia", { x: M, y: 1.4, w: W, h: 1.4, fontSize: 88, bold: true, fontFace: "Cambria", color: "FFFFFF" });
T("A medallion data platform that compares current rainfall with ten years of history to support landslide watch decisions in the Colombian Andes",
  { x: M, y: 2.85, w: W, h: 0.8, fontSize: 32, color: "CADCFC" });
T("Samuel Alberto Leal Saenz · Cristian Andres Gamez Nuñez · Sara Nicolle Martinez Moreno   |   Team 7 · Data Analysis Programming 2026-I · Prof. Carlos Andrés Sierra · Universidad Distrital Francisco José de Caldas",
  { x: M, y: 3.95, w: W, h: 0.9, fontSize: 24, color: "FFFFFF" });

// ================================================================ ROW A
let y = 5.7, h = 6.6, b;
b = section(1, "Introduction", col3(0).x, y, col3(0).w, h, H.accent2);
para("Rain is the main trigger of landslides in Colombia. Infiltrating water raises pore-water pressure and weakens steep Andean slopes; the 2017 Mocoa debris flow killed 329 people after a few hours of intense rain.",
     b.x, b.y, b.w, 2.4);
para("The information needed to decide where to watch is scattered: a weather forecast API, a reanalysis archive, a satellite nowcast portal and a historical event catalogue, each with its own format, time zone and quality problems.",
     b.x, b.y + 1.75, b.w, 2.4, { color: "334155" });

b = section(2, "Objectives and user", col3(1).x, y, col3(1).w, h, H.accent4);
para("Users: the functional user is a UNGRD risk-management officer (dashboard 8051); the Data Steward checks data quality and governance (dashboard 8050).", b.x, b.y, b.w, 1.0, { bold: true });
rich([["Integrate", "four heterogeneous public sources in one reproducible, auditable pipeline (Airflow + Docker)."],
      ["Compare", "current rain with a 10-year baseline for the same city and month."],
      ["Communicate", "risk per city in plain language (US-01 to US-04) and data quality for the Data Steward (US-06)."],
      ["Evaluate", "the indicator against real historical landslides."]], b.x, b.y + 1.45, b.w, 3.0);

b = section(3, "Data sources", col3(2).x, y, col3(2).w, h, H.accent1);
[["Open-Meteo Forecast · REST API", "Hourly rain for 10 cities, 2 past + 3 forecast days per poll (" + N.rowsRain + " rows)", H.accent4],
 ["Open-Meteo ERA5 · REST backfill", "Daily rain 2016–2025, baseline for percentiles (" + N.rowsEra + " rows)", H.accent6],
 ["NASA LHASA · web scraping", "HTML listing + window of the newest hazard GeoTIFF per city", H.accent5],
 ["NASA Landslide Catalog · CSV", "Rain-triggered landslides 2007–2017 in Colombia (" + N.rowsGlc + " events)", H.accent1]].forEach(([n, d, c], i) => {
  const yy = b.y + i * 1.25;
  s.addShape(pres.shapes.OVAL, { x: b.x, y: yy + 0.08, w: 0.45, h: 0.45, fill: { color: c }, line: { color: c } });
  T(n, { x: b.x + 0.7, y: yy, w: b.w - 0.7, h: 0.5, fontSize: 23, bold: true });
  T(d, { x: b.x + 0.7, y: yy + 0.5, w: b.w - 0.7, h: 0.7, fontSize: 20, color: MUTED });
});

// ================================================================ ROW B: methodology
y += h + GAP; h = 8.2;
b = section(4, "Methodology: medallion pipeline orchestrated by Apache Airflow in Docker", M, y, W, h, H.dk1);
const [, ah] = pic(A("docs/final/architecture_final.png"), b.x, b.y, b.w, 3.4);
const lw = (b.w - 3 * 0.5) / 4;
[["Bronze", "Raw JSON exactly as received, with query time, HTTP status and SHA-256. Unchanged payloads are skipped; a flag file announces new data.", "8B5A2B"],
 ["Silver", "A FileSensor starts pandas processing: types, UTC times, flags and deduplication. One Parquet file per topic and run, with lineage to its Bronze file.", "475569"],
 ["Gold", "PySpark reads every Silver folder and writes two tables: governance KPIs with thresholds, and analytical aggregations for the dashboards.", "B8860B"],
 ["Dashboards", "Two Plotly Dash apps read only the newest Gold file: a governance observatory for the Data Steward (8050) and a risk monitor for the functional user (8051).", H.accent3]].forEach(([n, d, c], i) => {
  const x = b.x + i * (lw + 0.5), yy = b.y + ah + 0.35;
  T(n, { x, y: yy, w: lw, h: 0.55, fontSize: 26, bold: true, fontFace: "Cambria", color: c });
  T(d, { x, y: yy + 0.6, w: lw, h: 1.9, fontSize: 20 });
});

// ================================================================ ROW C: quality · indicator · governance
y += h + GAP; h = 7.8;
b = section(5, "Data quality: never invent a value", col3(0).x, y, col3(0).w, h, H.accent3);
rich([["Missing", "values stay null and flagged: unknown deaths are not 0."],
      ["Impossible", "values are rejected and counted (rain outside 0–300 mm/h)."],
      ["Extremes", "are flagged per city, never removed."],
      ["Revisions:", "each forecast poll rewrites the last 48 h, so Gold keeps the newest poll (89% of rows were repeats)."],
      ["Found and fixed:", "Mocoa 2017 has no country in the catalogue; a 5-hour time-zone shift in Spark; anomalous ERA5 years (Pereira 2016: 14,500 mm)."]],
     b.x, b.y, b.w, b.h, { fontSize: 21 });

b = section(6, "Landslide Risk Indicator", col3(1).x, y, col3(1).w, h, H.accent1);
[["0.35", "24-hour rain ÷ 75 mm"], ["0.35", "5-day rain ÷ monthly P90 (ERA5)"], ["0.20", "NASA LHASA satellite hazard"], ["0.10", "landslides within 30 km ÷ 5"]].forEach(([wt, d], i) => {
  T(wt, { x: b.x, y: b.y + i * 0.82, w: 1.6, h: 0.75, fontSize: 32, bold: true, fontFace: "Cambria" });
  T(d, { x: b.x + 1.7, y: b.y + 0.1 + i * 0.82, w: b.w - 1.7, h: 0.7, fontSize: 22 });
});
const bw = (b.w - 0.4) / 3;
[["LOW", "< 0.40", H.accent3], ["MEDIUM", "0.40–0.70", H.accent1], ["HIGH", "≥ 0.70", H.accent2]].forEach(([l, r, c], i) => {
  const x = b.x + i * (bw + 0.2);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: b.y + 3.45, w: bw, h: 1.0, fill: { color: c }, line: { color: c }, rectRadius: 0.15 });
  T(l + "  " + r, { x, y: b.y + 3.45, w: bw, h: 1.0, fontSize: 20, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
});
para("Each part is capped at 1. Dividing by the city's own monthly percentile makes wet and dry cities comparable. The score ranks places for attention; it does not predict slope failure.",
     b.x, b.y + 4.65, b.w, 1.6, { fontSize: 20, color: "334155" });

b = section(7, "Data Steward view (8050)", col3(2).x, y, col3(2).w, h, H.dk1);
const [, gh] = pic(AS("gov_top.jpg"), b.x, b.y, b.w, 3.4);
const sw = b.w / 3;
stat(b.x, b.y + gh + 0.25, sw - 0.15, N.nullMean + "%", "null rate, fields in use", H.accent3);
stat(b.x + sw, b.y + gh + 0.25, sw - 0.15, "0%", "duplicates after Gold", H.dk1);
stat(b.x + 2 * sw, b.y + gh + 0.25, sw - 0.15, N.alerts, "real alerts", H.accent2);
para("Alerts: polling gaps (" + N.ingComp + "% of hourly polls), stale LHASA data and two anomalous ERA5 years.", b.x, b.y + gh + 2.25, b.w, 0.9, { fontSize: 20, color: MUTED });

// ================================================================ ROW D: results
y += h + GAP; h = 7.4;
const wide = col3(0).w * 2 + GAP;
b = section(8, "Results: what the functional user sees now (8051)", M, y, wide, h, H.accent3);
const [iw] = pic(AS("story_top.jpg"), b.x, b.y, b.w * 0.55, b.h, false);
const rx = b.x + iw + 0.5, rw = b.w - iw - 0.5;
stat(rx, b.y, rw / 2 - 0.15, N.topScore, N.topCity + ": highest score (MEDIUM)", H.accent1);
stat(rx + rw / 2 + 0.15, b.y, rw / 2 - 0.15, N.nMedium + " / " + N.nLow + " / " + N.nHigh, "cities MEDIUM / LOW / HIGH", H.dk1);
para("“" + N.plainSummary.replace(/\\/g, "") + "”", rx, b.y + 2.1, rw, 2.6, { fontSize: 21, italic: true, color: "334155" });
para("Final end-to-end run in Docker (Gold " + N.goldTime + " UTC): " + N.bronzeFiles + " Bronze payloads, " + N.silverRows + " Silver rows.", rx, b.y + 4.75, rw, 0.9, { fontSize: 19, color: MUTED });

b = section(9, "Is the rain unusual?", col3(2).x, y, col3(2).w, h, H.accent4);
const [, dh] = pic(AS("story_daily.jpg"), b.x, b.y, b.w, 3.5);
para(N.topCity + " has " + N.topPant + " mm in five days, " + N.topRatio + "% of its December 5-day P90, and two forecast days above its daily P90. Most cities rose when December rain entered the 5-day window.",
     b.x, b.y + dh + 0.3, b.w, b.h - dh - 0.3, { fontSize: 21 });

// ================================================================ ROW E: validation · sensitivity · conclusions
y += h + GAP; h = 7.6;
b = section(10, "Validation: back-test", col3(0).x, y, col3(0).w, h, H.accent2);
const [, bh] = pic(A("docs/final/fig_backtest.png"), b.x, b.y, b.w, 3.4);
para([{ text: N.btMedHigh + "% vs " + N.btDaysMedHigh + "%: ", options: { bold: true, color: H.accent3 } },
      { text: "landslide days vs. ordinary days rated MEDIUM or HIGH (" + N.btN + " catalogued events, 2016–2017). The miss is Mocoa 2017: a local storm that a 31 km reanalysis cell averages away." }],
     b.x, b.y + bh + 0.3, b.w, b.h - bh - 0.3, { fontSize: 21 });

b = section(11, "Sensitivity", col3(1).x, y, col3(1).w, h, H.dk1);
const [, sh] = pic(A("docs/final/fig_sensitivity.png"), b.x, b.y, b.w, 3.6);
para("Across " + N.sensScenarios + " alternative weights, references and thresholds, at most " + N.sensMaxChanged + " of 10 cities change level and " + N.topCity +
     " is always first. The ranking is robust; the class thresholds need calibration with more events.", b.x, b.y + sh + 0.3, b.w, b.h - sh - 0.3, { fontSize: 21 });

b = section(12, "Conclusions", col3(2).x, y, col3(2).w, h, H.accent3);
rich([["Integrated:", "four messy public sources become one traceable Gold layer, reproducible from a clean clone."],
      ["Useful:", "a plain-language risk view for the functional user and quality KPIs for the Data Steward."],
      ["Honest:", "the indicator points in the right direction and fails where coarse rain data is expected to fail."],
      ["Next:", "0.25° grid, satellite or radar rain for convective storms, calibration with a national inventory, daily bulletins."]],
     b.x, b.y, b.w, b.h, { fontSize: 21 });

// ---------------------------------------------------------------- footer: references
T("References: Kirschbaum et al. (2010) Nat. Hazards 52; Kirschbaum et al. (2015) Geomorphology 249; Stanley & Kirschbaum (2017) Nat. Hazards 87; Hersbach et al. (2020) QJRMS 146 (ERA5); Caine (1980) Geogr. Ann. 62; Open-Meteo.com (CC BY 4.0).   " +
  "Repository: github.com/saritxm/landslide-monitoring-colombia (tag v1.0-final)",
  { x: M, y: y + h + 0.25, w: W, h: 0.75, fontSize: 17, color: "64748B" });

(async () => {
  const out = path.join(__dirname, "..", "Poster_Team7.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out, "bottom", (y + h).toFixed(2));
})();
