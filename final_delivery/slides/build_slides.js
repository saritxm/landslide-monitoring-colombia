// Builds Final_Presentation_Team7.pptx. Numbers are read from ../numbers.tex (same source as the report and paper).
// Usage (from this folder): PPTX_SKILL=<pptx skill dir> node build_slides.js   (apply_theme.js colours the theme)
const fs = require("fs");
const path = require("path");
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
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pres.title = "Landslide Monitoring and Risk - Colombia (Team 7)";
pres.author = "Team 7";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: "DARK_TITLE",
  background: { color: HEX.dk1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.7, y: 2.0, w: 11.9, h: 1.6, fontSize: 42, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.7, y: 3.75, w: 11.9, h: 1.2, fontSize: 20, color: "CADCFC", valign: "top" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.lt1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontSize: 32, bold: true, color: C.text1, valign: "middle" }, text: "" } },
    { text: { text: "Landslide Monitoring and Risk — Colombia · Team 7", options: { x: 0.6, y: 7.05, w: 8, h: 0.3, fontSize: 10, color: "64748B", fontFace: "Calibri" } } },
  ],
  slideNumber: { x: 12.2, y: 7.05, w: 0.6, h: 0.3, fontSize: 10, color: "64748B", fontFace: "Calibri", align: "right" },
});

const T = (slide, text, opt) => slide.addText(text, { isTextBox: true, fontFace: "Calibri", fontSize: 15, color: C.text1, margin: 0, valign: "top", ...opt });
const card = (slide, x, y, w, h, fill = HEX.lt2) =>
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.12 });
const dot = (slide, x, y, color, label) => {
  slide.addShape(pres.shapes.OVAL, { x, y, w: 0.5, h: 0.5, fill: { color }, line: { color } });
  if (label) T(slide, label, { x, y, w: 0.5, h: 0.5, align: "center", valign: "middle", bold: true, color: "FFFFFF", fontSize: 16 });
};
const stat = (slide, x, y, w, big, small, color = HEX.dk1) => {
  T(slide, big, { x, y, w, h: 0.9, fontSize: 40, bold: true, color, fontFace: "Cambria" });
  T(slide, small, { x, y: y + 0.9, w, h: 0.7, fontSize: 14, color: "334155" });
};
const img = (slide, file, x, y, w, h, opts = {}) => slide.addImage({ path: file, x, y, w, h, ...opts });
const fit = (file, maxW, maxH) => {
  const { execSync } = require("child_process");
  const [pw, ph] = execSync(`python3 -c "from PIL import Image;im=Image.open('${file}');print(im.width,im.height)"`).toString().trim().split(" ").map(Number);
  const s = Math.min(maxW / pw, maxH / ph);
  return [pw * s, ph * s];
};

// ---------------------------------------------------------------- 1 Title
pres.addSection({ title: "Opening" });
let s = pres.addSlide({ masterName: "DARK_TITLE", sectionTitle: "Opening" });
s.addText("Landslide Monitoring and Risk — Colombia", { placeholder: "title" });
s.addText([
  { text: "Final project · Data Analysis Programming · Universidad Distrital Francisco José de Caldas · 2026-I", options: { breakLine: true } },
  { text: "Samuel Alberto Leal Saenz · Cristian Andres Gamez Nuñez · Sara Nicolle Martinez Moreno", options: { breakLine: true } },
  { text: "Prof. Carlos Andrés Sierra · github.com/saritxm/landslide-monitoring-colombia (v1.0-final)" },
], { placeholder: "body" });
dot(s, 0.7, 1.3, HEX.accent3); dot(s, 1.35, 1.3, HEX.accent1); dot(s, 2.0, 1.3, HEX.accent2);
s.addNotes("Introduce the team and the question: where should an emergency analyst watch for landslides now, and is the current rain unusual for the season? The three dots are the colours used for LOW, MEDIUM and HIGH risk throughout the project.");

// ---------------------------------------------------------------- 2 Problem
pres.addSection({ title: "Problem" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Problem" });
s.addText("Rain triggers most deadly landslides in the Andes", { placeholder: "title" });
card(s, 0.6, 1.5, 4.0, 5.1, HEX.lt2);
stat(s, 0.9, 1.8, 3.5, "329", "deaths in the Mocoa debris flow, 31 March 2017 (local time: night of 31 March / 1 April)".replace(/ \(.*\)/, ""), HEX.accent2);
T(s, "Infiltrating rain raises pore-water pressure and lowers the strength that holds a slope.", { x: 0.9, y: 3.6, w: 3.5, h: 1.2, fontSize: 15 });
T(s, "Two rainy seasons per year: April–May and October–December.", { x: 0.9, y: 4.9, w: 3.5, h: 1.0, fontSize: 15 });
T(s, "Our user: an operations analyst in the UNGRD national crisis room", { x: 5.0, y: 1.5, w: 7.7, h: 0.5, fontSize: 20, bold: true, fontFace: "Cambria" });
const qs = [["1", "Where should we issue a landslide watch now?", HEX.accent2],
            ["2", "Is the rain falling there unusual for this time of year?", HEX.accent1],
            ["3", "Has that place had deadly landslides before?", HEX.accent3]];
qs.forEach(([n, q, c], i) => { dot(s, 5.0, 2.35 + i * 1.05, c, n); T(s, q, { x: 5.7, y: 2.35 + i * 1.05, w: 7.0, h: 0.5, valign: "middle", fontSize: 18 }); });
T(s, "The data exists, but it is scattered over a forecast API, a reanalysis archive, a satellite nowcast portal and a historical catalogue — each with its own format, time zone and quality problems.",
  { x: 5.0, y: 5.6, w: 7.7, h: 1.0, fontSize: 15, color: "334155" });
s.addNotes("Mocoa 2017 is the reference event: 329 deaths after a few hours of intense rain. Our functional user is the UNGRD analyst; the secondary user is the data engineer who must trust the data first (US-06).");

// ---------------------------------------------------------------- 3 Sources
pres.addSection({ title: "Data and pipeline" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Data and pipeline" });
s.addText("Four open sources, four access patterns", { placeholder: "title" });
const src = [
  ["Open-Meteo Forecast", "REST API · hourly poll", `${N.rowsRain} hourly values`, "10 cities × 120 h (2 past + 3 forecast days)", HEX.accent4],
  ["Open-Meteo ERA5", "REST API · backfill", `${N.rowsEra} station-days`, "Daily rain 2016–2025, baseline for percentiles", HEX.accent6],
  ["NASA LHASA", "Web scraping + GeoTIFF", `${N.rowsLhasa} station windows`, "Daily satellite landslide hazard (0–1)", HEX.accent5],
  ["NASA Global Landslide Catalog", "CSV export (S3)", `${N.rowsGlc} events`, "Landslides 2007–2017 in the Colombia box", HEX.accent1],
];
src.forEach(([name, how, n, what, col], i) => {
  const x = 0.6 + i * 3.08;
  card(s, x, 1.5, 2.85, 4.6);
  dot(s, x + 0.3, 1.8, col);
  T(s, name, { x: x + 0.3, y: 2.5, w: 2.35, h: 0.8, fontSize: 18, bold: true, fontFace: "Cambria" });
  T(s, how, { x: x + 0.3, y: 3.3, w: 2.35, h: 0.5, fontSize: 14, color: "475569" });
  T(s, n, { x: x + 0.3, y: 3.9, w: 2.35, h: 0.6, fontSize: 20, bold: true, color: col === HEX.accent6 ? HEX.accent4 : col });
  T(s, what, { x: x + 0.3, y: 4.6, w: 2.35, h: 1.3, fontSize: 14 });
});
T(s, "All open (CC BY 4.0 / NASA open data), no credentials. Rows are Silver rows in the final run.", { x: 0.6, y: 6.35, w: 12.1, h: 0.4, fontSize: 12, color: "64748B" });
s.addNotes("Two historical sources (ERA5, GLC) and two incremental ones (forecast, LHASA), with four different access patterns: REST, bulk backfill, HTML scraping plus raster range reads, and a CSV that redirects to a pre-signed S3 URL.");

// ---------------------------------------------------------------- 4 Architecture
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Data and pipeline" });
s.addText("Medallion pipeline in Docker with Apache Airflow", { placeholder: "title" });
let [w, h] = fit(A("docs/final/architecture_final.png"), 12.1, 2.4);
img(s, A("docs/final/architecture_final.png"), 0.6 + (12.1 - w) / 2, 1.4, w, h);
const layers = [["Bronze", "Raw JSON + metadata (time, HTTP status, SHA-256); unchanged payloads skipped; _READY.flag", "8B5A2B"],
                ["Silver", "FileSensor → pandas/PyArrow; typed, UTC, flagged Parquet per topic with lineage", "475569"],
                ["Gold", "PySpark: governance KPIs + storytelling aggregations (long format)", "B8860B"],
                ["Dash", "Two apps read only Gold: :8050 governance, :8051 risk monitor", HEX.accent3]];
layers.forEach(([n, d, col], i) => {
  const x = 0.6 + i * 3.08;
  card(s, x, 4.2, 2.85, 2.5);
  T(s, n, { x: x + 0.25, y: 4.4, w: 2.4, h: 0.5, fontSize: 20, bold: true, color: col, fontFace: "Cambria" });
  T(s, d, { x: x + 0.25, y: 5.0, w: 2.4, h: 1.6, fontSize: 14 });
});
s.addNotes("Docker Compose: PostgreSQL for Airflow metadata, webserver, scheduler, triggerer. bronze_ingestion_dag hourly, backfill DAG manual, silver_processing_dag waits on the flag with a FileSensor, gold_processing_dag runs PySpark local[*] daily at 00:30 UTC or manually.");

// ---------------------------------------------------------------- 5 Never invent
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Data and pipeline" });
s.addText("Silver never invents a value", { placeholder: "title" });
const rules = [["Missing", "kept null + flag", "Unknown deaths are not 0; unknown country is not \"Colombia\"", HEX.accent4],
               ["Impossible", "rejected + counted", "Rain outside 0–300 mm/h never reaches Silver", HEX.accent2],
               ["Extreme", "flagged, never removed", "Per-station IQR / Z-score on wet hours — extreme rain is what we monitor", HEX.accent1]];
rules.forEach(([a, b, c, col], i) => {
  const y = 1.5 + i * 1.25;
  dot(s, 0.6, y + 0.1, col, String(i + 1));
  T(s, [{ text: a + ": ", options: { bold: true } }, { text: b }], { x: 1.3, y, w: 5.2, h: 0.45, fontSize: 18 });
  T(s, c, { x: 1.3, y: y + 0.5, w: 5.2, h: 0.6, fontSize: 14, color: "475569" });
});
T(s, "Idempotent by design", { x: 7.0, y: 1.5, w: 5.7, h: 0.5, fontSize: 20, bold: true, fontFace: "Cambria" });
T(s, [
  { text: "Bronze skips a payload identical to the last one (SHA-256)", options: { bullet: true, breakLine: true } },
  { text: "Silver manifest: a Bronze file is processed only once", options: { bullet: true, breakLine: true } },
  { text: "Atomic writer, one Silver run at a time", options: { bullet: true, breakLine: true } },
  { text: "Forecasts revise the past 48 h → Gold keeps the latest poll per station-hour", options: { bullet: true, breakLine: true } },
  { text: "Two Gold runs on the same Silver → identical outputs (except run-time freshness)", options: { bullet: true } },
], { x: 7.0, y: 2.1, w: 5.7, h: 3.0, fontSize: 15, paraSpaceAfter: 8 });
card(s, 7.0, 5.3, 5.7, 1.4, "FDF1D8");
T(s, "Retries with exponential backoff (2, 4, 8, 16 s), 60 s timeouts, and no offline fallback: if a source is down, the task fails and retries.", { x: 7.25, y: 5.45, w: 5.2, h: 1.1, fontSize: 14 });
s.addNotes("The first version of Workshop 2 filled unknown deaths with 0 and missing rain with 0 mm. That looks clean and is wrong; it was corrected and every later KPI became honest.");

// ---------------------------------------------------------------- 6 DQ issues
pres.addSection({ title: "Quality and governance" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Quality and governance" });
s.addText("Real data-quality issues we found and fixed", { placeholder: "title" });
const hdr = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: HEX.dk1 } } });
const rows = [
  [hdr("Issue"), hdr("Evidence"), hdr("Handling")],
  ["GLC country empty", "Mocoa 2017 has no country", "Filter by bounding box, flag"],
  ["GLC time unknown", "64% of events at 00:00", "Flag, daily resolution"],
  ["Forecast revisions", "89% of rows repeat a station-hour", "Latest poll wins in Gold"],
  ["ERA5 anomalies", "Pereira 2016 = 14,500 mm/year", "Excluded from the P90 baseline"],
  ["Five-hour time shift", "Spark used the machine time zone", "All formatting inside Spark (UTC)"],
  ["LHASA raster unreadable", `Station values only in ${N.lhasaCov}% of scrapes`, "Coverage KPI in ALERT"],
  ["Concurrent Silver runs", "Two runs after a Docker restart", "max_active_runs = 1"],
];
s.addTable(rows, { x: 0.6, y: 1.45, w: 12.1, colW: [3.4, 4.5, 4.2], fontFace: "Calibri", fontSize: 14, color: "14213D",
  border: { type: "solid", pt: 0.5, color: "CBD5E1" }, rowH: 0.62, valign: "middle", margin: [0, 0.12, 0, 0.12] });
s.addNotes("Several of these appeared only when real files reached Spark or the dashboards. Each fix is covered by an automated test (20 offline tests with recorded fixtures).");

// ---------------------------------------------------------------- 7 Governance dashboard
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Quality and governance" });
s.addText("Governance observatory (port 8050)", { placeholder: "title" });
[w, h] = fit(A("final_delivery/assets/gov_top.jpg"), 8.3, 5.4);
img(s, A("final_delivery/assets/gov_top.jpg"), 0.6, 1.4, w, h);
stat(s, 9.3, 1.4, 3.4, N.silverRows, "Silver rows audited from " + N.bronzeFiles + " Bronze files");
stat(s, 9.3, 3.15, 3.4, N.nullMean + " %", "mean null rate of fields in use", HEX.accent3);
stat(s, 9.3, 4.9, 3.4, N.alerts + " alerts", "all real: polling gaps, stale LHASA, two anomalous ERA5 years", HEX.accent2);
s.addNotes("Every KPI has a threshold and a status computed in Gold: OK, ALERT, or MONITOR for informative catalogue fields. Duplicates go from " + N.dupMean + "% to 0%; schema compliance is " + N.schemaMean + "%.");

// ---------------------------------------------------------------- 8 Indicator
pres.addSection({ title: "Risk indicator" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Risk indicator" });
s.addText("Landslide Risk Indicator: transparent and parameterised", { placeholder: "title" });
const parts = [["0.35", "24 h rain", "min(1, P24h / 75 mm)", HEX.accent4],
               ["0.35", "5-day rain vs. history", "min(1, P5d / P90 of the same month)", HEX.accent6],
               ["0.20", "Satellite hazard", "NASA LHASA, 0–1", HEX.accent5],
               ["0.10", "Local history", "min(1, landslides within 30 km / 5)", HEX.accent1]];
parts.forEach(([wt, n, f, col], i) => {
  const x = 0.6 + i * 3.08;
  card(s, x, 1.5, 2.85, 2.6);
  T(s, wt, { x: x + 0.25, y: 1.65, w: 2.4, h: 0.8, fontSize: 36, bold: true, color: col === HEX.accent6 ? HEX.accent4 : col, fontFace: "Cambria" });
  T(s, n, { x: x + 0.25, y: 2.5, w: 2.4, h: 0.5, fontSize: 17, bold: true });
  T(s, f, { x: x + 0.25, y: 3.05, w: 2.4, h: 0.9, fontSize: 14, color: "475569" });
});
const bands = [["LOW", "S < 0.40", HEX.accent3], ["MEDIUM", "0.40 ≤ S < 0.70", HEX.accent1], ["HIGH", "S ≥ 0.70", HEX.accent2]];
bands.forEach(([l, r, col], i) => {
  const x = 0.6 + i * 4.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.45, w: 3.9, h: 0.9, fill: { color: col }, line: { color: col }, rectRadius: 0.12 });
  T(s, [{ text: l + "  ", options: { bold: true } }, { text: r }], { x: x + 0.25, y: 4.45, w: 3.5, h: 0.9, valign: "middle", fontSize: 18, color: "FFFFFF" });
});
T(s, "Dividing by the local monthly P90 makes wet Manizales and dry Bogotá comparable. All parameters are constants at the top of src/gold/transformations.py.",
  { x: 0.6, y: 5.7, w: 12.1, h: 0.8, fontSize: 15, color: "334155" });
s.addNotes("S = 0.35 min(1, P24h/75) + 0.35 min(1, P5d/P90) + 0.20 H_LHASA + 0.10 min(1, D30/5). It is a watch aid that ranks places for attention; it does not predict slope failure.");

// ---------------------------------------------------------------- 9 Current situation
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Risk indicator" });
s.addText("What the analyst sees now (port 8051)", { placeholder: "title" });
[w, h] = fit(A("final_delivery/assets/story_top.jpg"), 8.3, 5.4);
img(s, A("final_delivery/assets/story_top.jpg"), 0.6, 1.4, w, h);
stat(s, 9.3, 1.4, 3.4, N.topCity + " " + N.topScore, "highest score, " + N.topLevel + " — no city is HIGH", HEX.accent1);
stat(s, 9.3, 3.15, 3.4, N.topPant + " mm", "in five days at " + N.topCity + " = " + N.topRatio + "% of its December P90", HEX.accent4);
stat(s, 9.3, 4.9, 3.4, N.nMedium + " MEDIUM", N.nLow + " LOW and 0 HIGH among 10 cities (forecast " + N.pollLabel + ")", HEX.dk1);
s.addNotes("The page opens with one sentence written in Gold in everyday language: " + N.plainSummary.replace(/\\/g, "") + " Then filters, the donut, the map with historical landslides within 30 km, and charts for rain and history.");

// ---------------------------------------------------------------- 10 Risk over time
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Risk indicator" });
s.addText("Risk over time: which cities are rising", { placeholder: "title" });
[w, h] = fit(A("final_delivery/assets/story_trend.jpg"), 12.1, 5.3);
[w, h] = fit(A("final_delivery/assets/story_trend.jpg"), 12.1, 4.6);
img(s, A("final_delivery/assets/story_trend.jpg"), 0.6 + (12.1 - w) / 2, 1.35, w, h);
T(s, "Most cities jumped with the 1 December polls, when the December rains entered the 5-day window; " + N.topCity + " kept rising and is the one to watch.",
  { x: 0.6, y: 6.15, w: 12.1, h: 0.6, fontSize: 16, color: "334155" });
s.addNotes("One line per city across " + N.nPolls + " forecast polls, on LOW/MEDIUM/HIGH bands. Polls are irregular (hours apart, then a 10-day pause), so they are plotted as ordered categories instead of a time axis that would draw lines across days without data.");

// ---------------------------------------------------------------- 11 Back-test
pres.addSection({ title: "Evaluation" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Evaluation" });
s.addText("Back-test: right direction, one important miss", { placeholder: "title" });
[w, h] = fit(A("docs/final/fig_backtest.png"), 7.6, 4.6);
img(s, A("docs/final/fig_backtest.png"), 0.6, 1.6, w, h);
stat(s, 8.6, 1.4, 4.1, N.btMedHigh + "% vs " + N.btDaysMedHigh + "%", "of landslide days vs. ordinary days rated MEDIUM or HIGH (" + N.btN + " events, 2016–2017)", HEX.accent3);
card(s, 8.6, 3.5, 4.1, 3.0, "FBE4D8");
T(s, "Mocoa 2017 is missed", { x: 8.85, y: 3.7, w: 3.6, h: 0.5, fontSize: 18, bold: true, color: HEX.accent2 });
T(s, "ERA5 shows " + N.btMocoaPant + " mm in five days (P90 " + N.btMocoaPninety + " mm). The disaster followed a few hours of local convective rain that a 31 km reanalysis cell averages away.",
  { x: 8.85, y: 4.25, w: 3.6, h: 2.1, fontSize: 14 });
s.addNotes("Only " + N.btN + " GLC events within 30 km overlap the ERA5 window, so this is evidence of direction, not statistics. " + N.btShareEv + "% had 5-day rain above the monthly P90, against " + N.btShareDays + "% of all days. Fatal events: " + N.btFatalMedHigh + "%, just below the 80% target set in Workshop 1.");

// ---------------------------------------------------------------- 12 Sensitivity
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Evaluation" });
s.addText("Sensitivity: the ranking holds, the thresholds matter", { placeholder: "title" });
[w, h] = fit(A("docs/final/fig_sensitivity.png"), 7.6, 5.2);
img(s, A("docs/final/fig_sensitivity.png"), 0.6, 1.4, w, h);
stat(s, 8.6, 1.4, 4.1, N.sensMaxChanged + " of 10", "cities change level at most, across " + N.sensScenarios + " alternative settings", HEX.dk1);
stat(s, 8.6, 3.15, 4.1, N.topCity + " first", "in every scenario (score " + N.sensTopMin + "–" + N.sensTopMax + ")", HEX.accent1);
T(s, "Rain-only weights or a 50 mm reference push " + N.topCity + " into HIGH; thresholds need calibration with more events.", { x: 8.6, y: 4.95, w: 4.1, h: 1.4, fontSize: 15, color: "334155" });
s.addNotes("Scenarios: rain-only weights, antecedent-heavy, LHASA-heavy, 24 h reference of 50 and 100 mm, thresholds 0.35/0.60 and 0.45/0.75. Produced by scripts/indicator_evaluation.py.");

// ---------------------------------------------------------------- 13 Limits & lessons
pres.addSection({ title: "Closing" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Closing" });
s.addText("Limitations and lessons learned", { placeholder: "title" });
card(s, 0.6, 1.5, 5.9, 5.1);
T(s, "Limitations", { x: 0.9, y: 1.7, w: 5.3, h: 0.5, fontSize: 20, bold: true, fontFace: "Cambria", color: HEX.accent2 });
T(s, [
  { text: "10 cities and 31 km cells miss storms of 1–3 km", options: { bullet: true, breakLine: true } },
  { text: "10-year baseline; GLC ends in 2017 → few validation events", options: { bullet: true, breakLine: true } },
  { text: "LHASA reads can fail; values may be stale", options: { bullet: true, breakLine: true } },
  { text: "Hourly polls only while Docker is on (" + N.ingComp + "% compliance)", options: { bullet: true, breakLine: true } },
  { text: "Correlation for attention, not prediction", options: { bullet: true } },
], { x: 0.9, y: 2.45, w: 5.3, h: 4.0, fontSize: 18, paraSpaceAfter: 14 });
card(s, 6.8, 1.5, 5.9, 5.1);
T(s, "Lessons", { x: 7.1, y: 1.7, w: 5.3, h: 0.5, fontSize: 20, bold: true, fontFace: "Cambria", color: HEX.accent3 });
T(s, [
  { text: "Never fill gaps with plausible values", options: { bullet: true, breakLine: true } },
  { text: "Real outputs are the best test: time zones, timestamp precision and misleading KPIs only appeared with real files", options: { bullet: true, breakLine: true } },
  { text: "Every number in the reports is generated from the Gold files", options: { bullet: true, breakLine: true } },
  { text: "Orchestration details (sensors, catch-up, concurrency) failed more often than analytics", options: { bullet: true } },
], { x: 7.1, y: 2.45, w: 5.3, h: 4.0, fontSize: 18, paraSpaceAfter: 14 });
s.addNotes("Future work: 0.25 degree grid, satellite or radar rainfall for convective storms, calibration with the national SIMMA inventory, automatic bulletins (US-05), always-on deployment.");

// ---------------------------------------------------------------- 14 Demo
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Closing" });
s.addText("Live demonstration", { placeholder: "title" });
const steps = [["docker compose up -d", "Airflow at localhost:8080 (admin / admin)"],
               ["Historical load", "bronze_historical_backfill_dag (2016–2025): existing years are skipped"],
               ["Incremental run", "bronze_ingestion_dag → new forecast file → FileSensor starts Silver"],
               ["Gold", "gold_processing_dag: check inputs → build → validate"],
               ["Dashboards", "python dashboard/governance_app.py (:8050) · storytelling_app.py (:8051)"]];
steps.forEach(([a, b], i) => {
  const y = 1.5 + i * 1.0;
  dot(s, 0.6, y, i < 4 ? HEX.dk1 : HEX.accent3, String(i + 1));
  T(s, a, { x: 1.3, y, w: 3.6, h: 0.5, valign: "middle", fontSize: 18, bold: true });
  T(s, b, { x: 5.0, y, w: 7.7, h: 0.5, valign: "middle", fontSize: 15, color: "334155" });
});
T(s, "Tests: pytest tests (20 offline tests) · Evaluation: python scripts/indicator_evaluation.py", { x: 0.6, y: 6.5, w: 12.1, h: 0.4, fontSize: 13, color: "64748B" });
s.addNotes("During the demo, show a new Bronze file appearing in datalake_bronze, the Silver run triggered by the flag, the new Gold file, and the Refresh Gold Data button in the dashboards.");

// ---------------------------------------------------------------- 15 Close
s = pres.addSlide({ masterName: "DARK_TITLE", sectionTitle: "Closing" });
s.addText("Thank you — questions?", { placeholder: "title" });
s.addText("github.com/saritxm/landslide-monitoring-colombia · tag v1.0-final", { placeholder: "body" });
dot(s, 0.7, 1.3, HEX.accent3); dot(s, 1.35, 1.3, HEX.accent1); dot(s, 2.0, 1.3, HEX.accent2);

(async () => {
  const out = path.join(__dirname, "..", "Final_Presentation_Team7.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
