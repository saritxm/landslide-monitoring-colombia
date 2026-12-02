// Builds Final_Presentation_Team7.pptx (20 slides, 16:9). Numbers are read from ../numbers.tex,
// the same source as the report, paper and poster.
// Usage (from this folder): PPTX_SKILL=<pptx skill dir> node build_slides.js   (apply_theme.js colours the theme)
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
const MUTED = "475569";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pres.title = "Landslide Monitoring and Risk - Colombia (Team 7)";
pres.author = "Team 7";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: "DARK",
  background: { color: H.dk1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.7, y: 2.3, w: 6.6, h: 1.9, fontSize: 38, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.7, y: 4.35, w: 6.6, h: 2.2, fontSize: 16, color: "CADCFC", valign: "top", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: H.lt1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.3, w: 12.1, h: 0.7, fontSize: 28, bold: true, color: C.text1, valign: "middle", align: "left" }, text: "" } },
    { text: { text: "Landslide Monitoring and Risk — Colombia · Team 7 · Universidad Distrital", options: { x: 0.6, y: 7.08, w: 8, h: 0.28, fontSize: 10, color: "64748B", fontFace: "Calibri" } } },
  ],
  slideNumber: { x: 12.2, y: 7.08, w: 0.6, h: 0.28, fontSize: 10, color: "64748B", fontFace: "Calibri", align: "right" },
});

let s;
const T = (text, opt) => s.addText(text, { isTextBox: true, fontFace: "Calibri", fontSize: 15, color: C.text1, margin: 0, valign: "top", ...opt });
const msg = (text) => T(text, { x: 0.6, y: 1.0, w: 12.1, h: 0.45, fontSize: 16, italic: true, color: MUTED });
const card = (x, y, w, h, fill = H.lt2) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.1 });
const dot = (x, y, color, label, d = 0.45) => {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color }, line: { color } });
  if (label) T(label, { x, y, w: d, h: d, align: "center", valign: "middle", bold: true, color: "FFFFFF", fontSize: 14 });
};
const bullets = (items, opt) =>
  T(items.map((t, i) => (typeof t === "string" ? { text: t, options: { bullet: true, breakLine: i < items.length - 1 } }
                                              : { text: t[0], options: { bullet: { indent: 18 }, indentLevel: 1, breakLine: i < items.length - 1 } })),
    { fontSize: 15, paraSpaceAfter: 6, ...opt });
const size = (f) => execSync(`python3 -c "from PIL import Image;im=Image.open('${f}');print(im.width,im.height)"`).toString().trim().split(" ").map(Number);
// picture fitted inside a box, with a thin frame; returns [w, h]
const pic = (f, x, y, maxW, maxH, align = "center") => {
  const [pw, ph] = size(f); const k = Math.min(maxW / pw, maxH / ph); const w = pw * k, h = ph * k;
  const px = align === "center" ? x + (maxW - w) / 2 : x;
  s.addImage({ path: f, x: px, y, w, h });
  s.addShape(pres.shapes.RECTANGLE, { x: px, y, w, h, fill: { color: "FFFFFF", transparency: 100 }, line: { color: "CBD5E1", width: 0.75 } });
  return [w, h];
};
const cap = (text, x, y, w) => T(text, { x, y, w, h: 0.3, fontSize: 11, color: "64748B" });
const stat = (x, y, w, big, small, col = H.dk1) => {
  T(big, { x, y, w, h: 0.75, fontSize: 34, bold: true, color: col, fontFace: "Cambria" });
  T(small, { x, y: y + 0.75, w, h: 0.6, fontSize: 13, color: MUTED });
};
const content = (title, message, section) => {
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  if (message) msg(message);
};

// =============================================================== 1 Title
pres.addSection({ title: "Introduction" });
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Introduction" });
s.addText("Landslide Monitoring and Risk — Colombia", { placeholder: "title" });
s.addText([
  { text: "A medallion data platform that compares current rainfall with ten years of history to support landslide watch decisions", options: { breakLine: true } },
  { text: " ", options: { breakLine: true } },
  { text: "Samuel Alberto Leal Saenz · Cristian Andres Gamez Nuñez · Sara Nicolle Martinez Moreno", options: { breakLine: true } },
  { text: "Team 7 · Data Analysis Programming 2026-I · Prof. Carlos Andrés Sierra" },
], { placeholder: "body" });
[H.accent3, H.accent1, H.accent2].forEach((c, i) => dot(0.7 + i * 0.6, 1.5, c));
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.75, y: 0.9, w: 5.0, h: 5.7, fill: { color: "FFFFFF" }, line: { color: "FFFFFF" }, rectRadius: 0.12 });
pic(AS("story_map.jpg"), 7.9, 1.05, 4.7, 2.6);
pic(AS("story_months.jpg"), 7.9, 3.8, 4.7, 2.65);
s.addNotes("Introduce the team. The project answers one question for a disaster risk-management officer: where should we watch for landslides now, and is the current rain unusual for this time of year? On the right: the risk map of the ten monitored cities and the months when landslides happen in Colombia.");

// =============================================================== 2 Agenda
content("Agenda", "From the problem to a working, tested product", "Introduction");
const agenda = [["Context and problem", "why rain-triggered landslides, who needs the information"],
                ["Data sources", "four open sources with four access patterns"],
                ["Architecture", "Airflow, Bronze → Silver → Gold, two dashboards"],
                ["Data quality and governance", "real issues found and how they were handled"],
                ["Landslide Risk Indicator", "definition, current results, dashboards"],
                ["Evaluation", "back-test with historical landslides and sensitivity"],
                ["Conclusions and live demo", "limits, lessons learned, future work"]];
agenda.forEach(([a, b], i) => {
  const y = 1.65 + i * 0.72;
  dot(0.6, y, i % 2 ? H.accent4 : H.dk1, String(i + 1));
  T(a, { x: 1.25, y: y - 0.02, w: 4.6, h: 0.5, fontSize: 18, bold: true, valign: "middle" });
  T(b, { x: 1.25, y: y + 0.32, w: 5.2, h: 0.35, fontSize: 13, color: MUTED });
});
pic(AS("story_top.jpg"), 6.8, 1.65, 5.9, 4.6);
cap("The risk monitor built in Workshop #4 (port 8051)", 6.8, 5.5, 5.9);

// =============================================================== 3 Context
content("Rain triggers most deadly landslides in Colombia", "Steep Andean slopes, weathered soils and two rainy seasons per year", "Introduction");
card(0.6, 1.65, 3.6, 4.95);
stat(0.85, 1.85, 3.2, "329", "deaths in the Mocoa debris flow (2017) after a few hours of intense local rain", H.accent2);
T("When rain infiltrates a slope, pore-water pressure rises and the effective stress that keeps the soil in place falls. Once the factor of safety drops below 1, the slope fails.",
  { x: 0.85, y: 3.35, w: 3.15, h: 2.0, fontSize: 14 });
T("Two patterns matter: short intense downpours (shallow slides, debris flows) and long antecedent rain that saturates deep soil.",
  { x: 0.85, y: 5.2, w: 3.15, h: 1.3, fontSize: 14, color: MUTED });
pic(AS("story_months.jpg"), 4.5, 1.65, 4.0, 3.0);
cap("Catalogued landslides per month (NASA GLC, 2007–2017)", 4.5, 4.7, 4.0);
pic(AS("story_years.jpg"), 8.75, 1.65, 3.95, 3.0);
cap("Landslides per year: La Niña 2010–2011 peak", 8.75, 4.7, 3.95);
T("Most events fall in the rainy seasons (April–May and October–December). December, the current month, is one of the most active.",
  { x: 4.5, y: 5.2, w: 8.2, h: 1.0, fontSize: 15 });
s.addNotes("Landslides in Colombia are mostly triggered by rain. The monthly chart shows the two rainy seasons; the yearly chart shows the 2010-2011 La Niña peak. Mocoa 2017 is the reference disaster and, as we will see, the hardest case for our indicator.");

// =============================================================== 4 Problem & user
content("Users and the questions we answer", "Functional user: UNGRD risk-management officer (port 8051) · Data Steward: data quality and governance (port 8050)", "Introduction");
const hdr = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: H.dk1 } } });
s.addTable([
  [hdr("ID"), hdr("User story (Workshop #1)"), hdr("Answered by")],
  ["US-01", "See which Andean areas are at landslide risk right now", "Summary sentence, risk map, risk over time"],
  ["US-02", "Inspect 24 h and multi-day rain for a selected place", "Hourly observed vs. forecast rain"],
  ["US-03", "Compare current rain with historical percentiles for the month", "Daily rain vs. 10-year P90; P90 ratio in the indicator"],
  ["US-04", "Know whether a place has had landslides before", "Landslides within 30 km, by year and month"],
  ["US-06", "Data Steward: monitor data quality, freshness and rejected data", "Governance observatory with thresholds"],
], { x: 0.6, y: 1.65, w: 8.0, colW: [0.9, 3.8, 3.3], fontFace: "Calibri", fontSize: 13, color: H.dk1,
     border: { type: "solid", pt: 0.5, color: "CBD5E1" }, rowH: 0.62, valign: "middle", margin: [0, 0.1, 0, 0.1] });
card(8.9, 1.65, 3.8, 4.95);
T("The problem", { x: 9.15, y: 1.85, w: 3.3, h: 0.45, fontSize: 18, bold: true, fontFace: "Cambria" });
T("The data exists but is scattered over a forecast API, a reanalysis archive, a satellite nowcast portal and a historical catalogue. Each one has its own format, cadence, time zone and quality problems.",
  { x: 9.15, y: 2.4, w: 3.3, h: 2.4, fontSize: 14 });
T("Our goal: one reproducible, auditable platform that turns them into a clear picture of now vs. before.", { x: 9.15, y: 4.75, w: 3.3, h: 1.6, fontSize: 14, bold: true, color: H.accent4 });
s.addNotes("US-05 (daily bulletin export) was a Could-have and is future work. The second audience is the Data Steward, the role responsible for data quality, metadata and governance: the functional user can only trust the risk view if the data is correct, which is why governance has its own dashboard.");

// =============================================================== 5 Objectives
content("Objectives", "Engineering and analytical goals of the project", "Introduction");
card(0.6, 1.65, 5.95, 4.95);
T("Engineering", { x: 0.85, y: 1.85, w: 5.5, h: 0.45, fontSize: 20, bold: true, fontFace: "Cambria", color: H.accent4 });
bullets(["Ingest four heterogeneous sources automatically: REST APIs, HTML scraping, rasters, CSV",
         "Orchestrate the pipeline with Apache Airflow in Docker, reproducible from a clean clone",
         "Guarantee idempotency, lineage and recovery after failures",
         "Measure data quality with explicit KPIs and thresholds"], { x: 0.85, y: 2.45, w: 5.45, h: 4.0, fontSize: 15 });
card(6.8, 1.65, 5.9, 4.95);
T("Analytics", { x: 7.05, y: 1.85, w: 5.4, h: 0.45, fontSize: 20, bold: true, fontFace: "Cambria", color: H.accent3 });
bullets(["Compare current rainfall with a 10-year ERA5 baseline per city and month",
         "Combine rain, satellite hazard and landslide history into one transparent indicator",
         "Communicate the situation in plain language to a non-technical functional user",
         "Evaluate the indicator against real historical landslides"], { x: 7.05, y: 2.45, w: 5.4, h: 4.0, fontSize: 15 });

// =============================================================== 6 Sources
pres.addSection({ title: "Data and architecture" });
content("Four open sources, four access patterns", "Two historical and two incremental sources; no credentials, open licences", "Data and architecture");
const src = [
  ["Open-Meteo Forecast", "Incremental · REST API", "Hourly rain and soil moisture for 10 cities: 2 past + 3 forecast days per poll.", `${N.rowsRain} rows`, H.accent4],
  ["Open-Meteo ERA5", "Historical · REST backfill", "Daily rain 2016–2025 for the same cities: the baseline for monthly percentiles.", `${N.rowsEra} rows`, H.accent6],
  ["NASA LHASA", "Incremental · Web scraping", "HTML listing scraped with BeautifulSoup; window of the newest hazard GeoTIFF read per city.", `${N.rowsLhasa} station windows`, H.accent5],
  ["NASA Landslide Catalog", "Historical · CSV (S3)", "Global catalogue of rain-triggered landslides; events inside the Colombia box, 2007–2017.", `${N.rowsGlc} events`, H.accent1],
];
src.forEach(([name, role, what, n, col], i) => {
  const x = 0.6 + i * 3.08;
  card(x, 1.65, 2.85, 4.5);
  dot(x + 0.25, 1.9, col);
  T(name, { x: x + 0.25, y: 2.5, w: 2.4, h: 0.65, fontSize: 17, bold: true, fontFace: "Cambria" });
  T(role, { x: x + 0.25, y: 3.15, w: 2.4, h: 0.35, fontSize: 13, color: MUTED });
  T(what, { x: x + 0.25, y: 3.55, w: 2.4, h: 1.7, fontSize: 14 });
  T(n, { x: x + 0.25, y: 5.4, w: 2.4, h: 0.5, fontSize: 18, bold: true, color: col === H.accent6 ? H.accent4 : col });
});
T("Licences: Open-Meteo and ERA5 under CC BY 4.0 (Copernicus/ECMWF); NASA GLC and LHASA as NASA open data. Row counts are Silver rows in the final run.",
  { x: 0.6, y: 6.35, w: 12.1, h: 0.45, fontSize: 12, color: "64748B" });

// =============================================================== 7 Architecture
content("Architecture: a medallion pipeline orchestrated by Airflow", "Docker Compose with PostgreSQL (metadata), webserver, scheduler and triggerer; Airflow 2.9.2, PySpark 3.5.1", "Data and architecture");
pic(A("docs/final/architecture_final.png"), 0.6, 1.6, 12.1, 2.2);
const layers = [["Bronze", "Raw JSON exactly as received, wrapped with query time, HTTP status and SHA-256. Unchanged payloads are skipped; a _READY.flag announces new data.", "8B5A2B"],
                ["Silver", "A FileSensor waits for the flag. pandas types, converts to UTC, flags and deduplicates; one Parquet file per topic and run, with lineage.", "475569"],
                ["Gold", "PySpark reads all Silver folders and writes two long tables: governance KPIs with thresholds, and storytelling aggregations.", "B8860B"],
                ["Dashboards", "Two Plotly Dash apps read only the newest Gold file: governance on port 8050, risk monitor on port 8051.", H.accent3]];
layers.forEach(([n, d, col], i) => {
  const x = 0.6 + i * 3.08;
  card(x, 4.1, 2.85, 2.7);
  T(n, { x: x + 0.22, y: 4.25, w: 2.45, h: 0.45, fontSize: 18, bold: true, color: col, fontFace: "Cambria" });
  T(d, { x: x + 0.22, y: 4.75, w: 2.45, h: 2.0, fontSize: 13 });
});
s.addNotes("Four DAGs: bronze_ingestion_dag (hourly), bronze_historical_backfill_dag (manual, per year), silver_processing_dag (FileSensor), gold_processing_dag (daily 00:30 UTC or manual). Code and data folders are mounted as volumes, so a code change needs no image rebuild.");

// =============================================================== 8 Execution evidence
content("End-to-end execution in Docker", "Final run on a team member's Windows machine: four DAGs, no failed runs", "Data and architecture");
pic(A("workshop_4/img/airflow_dags.png"), 0.6, 1.6, 7.2, 3.0);
cap("Airflow DAG list: bronze, backfill, silver and gold DAGs active", 0.6, 4.7, 7.2);
pic(A("workshop_4/img/gold_graph.png"), 8.1, 1.6, 4.6, 3.0);
cap("gold_processing_dag: check → build → validate", 8.1, 4.7, 4.6);
bullets([`${N.bronzeFiles} Bronze payloads → ${N.silverRows} Silver rows → ${N.govRows} governance KPIs and ${N.storyRows} storytelling rows`,
         "Re-running is safe: the Silver manifest skips processed files; two Gold runs on the same Silver give identical results",
         "After a Docker restart two Silver runs collided on one file; fixed with max_active_runs = 1 and unique temporary names"],
        { x: 0.6, y: 5.15, w: 12.1, h: 1.8, fontSize: 14 });

// =============================================================== 9 Silver rules
pres.addSection({ title: "Quality and governance" });
content("Silver never invents a value", "Every cleaning rule answers a problem observed in the real data", "Quality and governance");
const rules = [["Missing → kept null and flagged", "Unknown deaths are not 0 and an unknown country is not \"Colombia\". The first version of Workshop #2 did that; it was corrected.", H.accent4],
               ["Impossible → rejected and counted", "Rain below 0 or above 300 mm/h never reaches Silver; the task reports how many rows were rejected.", H.accent2],
               ["Extreme → flagged, never removed", "IQR and Z-score per city on wet hours only. Extreme rain is exactly what the platform monitors.", H.accent1],
               ["Duplicates → latest poll wins", "Each forecast poll repeats and revises the last 48 h; Gold keeps the newest value per city-hour.", H.accent3]];
rules.forEach(([a, b, col], i) => {
  const x = i % 2 ? 6.8 : 0.6, y = 1.7 + Math.floor(i / 2) * 2.55;
  card(x, y, 5.9, 2.3);
  dot(x + 0.25, y + 0.25, col, String(i + 1));
  T(a, { x: x + 0.9, y: y + 0.25, w: 4.8, h: 0.5, fontSize: 18, bold: true, valign: "middle" });
  T(b, { x: x + 0.9, y: y + 0.85, w: 4.8, h: 1.35, fontSize: 14 });
});

// =============================================================== 10 Issues found
content("Real data-quality issues we found and fixed", "Several appeared only when real files reached Spark or the dashboards", "Quality and governance");
s.addTable([
  [hdr("Issue"), hdr("Evidence"), hdr("Handling")],
  ["Catalogue country empty", "Mocoa 2017 (329 deaths) has no country", "Filter by bounding box; keep null + flag"],
  ["Time of day unknown", "64% of catalogue events recorded at 00:00", "Flag; analyse at daily resolution"],
  ["Forecast revisions", "89% of rows repeat a city-hour; 37% change value", "Latest poll per city-hour in Gold"],
  ["Reanalysis anomalies", "Pereira 2016 = 14,500 mm; Manizales 2016 = 17,122 mm", "Excluded from the P90 baseline"],
  ["Five-hour time shift", "Spark converted UTC to the machine time zone", "All formatting inside Spark in UTC; tested"],
  ["LHASA raster unreadable", `Only ${N.lhasaCov}% of scrapes returned city values`, "Coverage and freshness KPIs in ALERT"],
  ["Polling gaps", `${N.ingComp}% of expected hourly polls present`, "Ingestion-compliance KPI in ALERT"],
], { x: 0.6, y: 1.65, w: 12.1, colW: [3.0, 4.9, 4.2], fontFace: "Calibri", fontSize: 13, color: H.dk1,
     border: { type: "solid", pt: 0.5, color: "CBD5E1" }, rowH: 0.6, valign: "middle", margin: [0, 0.12, 0, 0.12] });
s.addNotes("Every fix is covered by automated tests: 20 offline tests with recorded fixtures, no live API calls.");

// =============================================================== 11 Governance
content("Data Steward view: governance observatory (port 8050)", "Data quality, metadata and governance: every KPI has a threshold and an OK / ALERT / MONITOR status", "Quality and governance");
pic(AS("gov_top.jpg"), 0.6, 1.6, 7.6, 5.2, "left");
stat(8.6, 1.6, 4.1, N.nullMean + "%", "mean null rate of the fields the pipeline uses", H.accent3);
stat(8.6, 3.0, 4.1, "0%", "duplicate rows after Gold (" + N.dupMean + "% before)", H.dk1);
stat(8.6, 4.4, 4.1, N.alerts + " alerts", "all real findings, not errors", H.accent2);
T("Alerts: polling gaps, stale LHASA data (" + N.lhasaFresh + " h old) and two anomalous ERA5 station-years.", { x: 8.6, y: 5.85, w: 4.1, h: 0.9, fontSize: 13, color: MUTED });

// =============================================================== 12 Indicator
pres.addSection({ title: "Risk indicator" });
content("Landslide Risk Indicator (LRI)", "A transparent weighted score per city; every part is capped at 1", "Risk indicator");
const parts = [["0.35", "24-hour rain", "min(1, P24h ÷ 75 mm)", "Intense downpours", H.accent4],
               ["0.35", "5-day rain vs. history", "min(1, P5d ÷ monthly P90)", "Unusual wetness for this city and month", H.accent6],
               ["0.20", "Satellite hazard", "NASA LHASA nowcast, 0–1", "Slope, geology and satellite rain", H.accent5],
               ["0.10", "Local history", "min(1, landslides within 30 km ÷ 5)", "Places that failed before", H.accent1]];
parts.forEach(([wt, n, f, why, col], i) => {
  const x = 0.6 + i * 3.08;
  card(x, 1.65, 2.85, 2.95);
  T(wt, { x: x + 0.22, y: 1.8, w: 2.4, h: 0.7, fontSize: 32, bold: true, color: col === H.accent6 ? H.accent4 : col, fontFace: "Cambria" });
  T(n, { x: x + 0.22, y: 2.5, w: 2.4, h: 0.45, fontSize: 16, bold: true });
  T(f, { x: x + 0.22, y: 2.95, w: 2.4, h: 0.65, fontSize: 13, color: MUTED });
  T(why, { x: x + 0.22, y: 3.7, w: 2.4, h: 0.8, fontSize: 13, italic: true });
});
[["LOW", "S < 0.40", H.accent3], ["MEDIUM", "0.40 ≤ S < 0.70", H.accent1], ["HIGH", "S ≥ 0.70", H.accent2]].forEach(([l, r, col], i) => {
  const x = 0.6 + i * 4.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.85, w: 3.9, h: 0.8, fill: { color: col }, line: { color: col }, rectRadius: 0.1 });
  T([{ text: l + "   ", options: { bold: true } }, { text: r }], { x: x + 0.25, y: 4.85, w: 3.5, h: 0.8, valign: "middle", fontSize: 17, color: "FFFFFF" });
});
T("Dividing by the local monthly P90 makes wet Manizales and dry Bogotá comparable. Parameters are constants in src/gold/transformations.py. The score ranks places for attention; it does not predict slope failure.",
  { x: 0.6, y: 5.9, w: 12.1, h: 0.9, fontSize: 14, color: "334155" });

// =============================================================== 13 Current situation
content("What the functional user sees now (port 8051)", "The page opens with one plain-language sentence generated in Gold", "Risk indicator");
pic(AS("story_top.jpg"), 0.6, 1.6, 7.6, 5.2, "left");
stat(8.6, 1.6, 4.1, N.topCity + " " + N.topScore, "highest score, MEDIUM; no city is HIGH", H.accent1);
stat(8.6, 3.0, 4.1, N.topPant + " mm", "in five days at " + N.topCity + " = " + N.topRatio + "% of its December P90", H.accent4);
T("“" + N.plainSummary.replace(/\\/g, "") + "”", { x: 8.6, y: 4.45, w: 4.1, h: 2.4, fontSize: 13, italic: true, color: "334155" });

// =============================================================== 14 Trend + rain
content("Is it getting worse, and is the rain unusual?", "Risk history of every city and the focus city's rain against its 10-year P90", "Risk indicator");
let [, th] = pic(AS("story_trend.jpg"), 0.6, 1.6, 7.6, 3.2, "left");
cap("Risk score of each city across " + N.nPolls + " forecast polls", 0.6, 1.7 + th, 7.6);
[, th] = pic(AS("story_daily.jpg"), 8.4, 1.6, 4.3, 3.2);
cap("Daily rain at " + N.topCity + " vs. the December P90", 8.4, 1.7 + th, 4.3);
bullets(["Most cities jumped with the 1 December polls, when December rain entered the 5-day window",
         N.topCity + " kept rising: " + N.topPday + " mm in the last 24 h and two forecast days above its daily P90",
         "Irregular polls are drawn as ordered categories, so days without data are not shown as flat lines"],
        { x: 0.6, y: 4.9, w: 12.1, h: 1.8, fontSize: 16 });

// =============================================================== 15 Back-test
pres.addSection({ title: "Evaluation" });
content("Back-test: right direction, one important miss", `GLC landslides within 30 km of a city that overlap the ERA5 window (${N.btN} events, 2016–2017)`, "Evaluation");
pic(A("docs/final/fig_backtest.png"), 0.6, 1.65, 7.4, 3.6, "left");
cap("Percentile of the indicator's rain part on each event day, among all days of that city", 0.6, 5.3, 7.4);
stat(8.4, 1.6, 4.3, N.btMedHigh + "% vs " + N.btDaysMedHigh + "%", "landslide days vs. ordinary days rated MEDIUM or HIGH", H.accent3);
stat(8.4, 3.0, 4.3, N.btShareEv + "% vs " + N.btShareDays + "%", "with 5-day rain above the monthly P90", H.dk1);
card(8.4, 4.45, 4.3, 2.35, "FBE4D8");
T("Mocoa 2017 is missed", { x: 8.6, y: 4.6, w: 3.9, h: 0.4, fontSize: 16, bold: true, color: H.accent2 });
T("ERA5 shows " + N.btMocoaPant + " mm in five days (P90 " + N.btMocoaPninety + " mm). The disaster followed a few hours of local convective rain that a 31 km reanalysis cell averages away.",
  { x: 8.6, y: 5.05, w: 3.9, h: 1.7, fontSize: 13 });
T("Five events are evidence of direction, not statistics.", { x: 0.6, y: 5.75, w: 7.4, h: 0.4, fontSize: 14, italic: true, color: MUTED });

// =============================================================== 16 Sensitivity
content("Sensitivity: the ranking holds, the thresholds matter", `${N.sensScenarios} alternative weights, 24-hour references and thresholds applied to the final run`, "Evaluation");
pic(A("docs/final/fig_sensitivity.png"), 0.6, 1.6, 7.4, 4.9, "left");
stat(8.4, 1.6, 4.3, N.sensMaxChanged + " of 10", "cities change level at most", H.dk1);
stat(8.4, 3.0, 4.3, N.topCity + " first", "in every scenario (score " + N.sensTopMin + "–" + N.sensTopMax + ")", H.accent1);
bullets(["Rain-only weights or a 50 mm reference push " + N.topCity + " into HIGH",
         "A heavier LHASA weight lowers every score because LHASA data was stale",
         "Thresholds should be calibrated with more events before operational use"],
        { x: 8.4, y: 4.45, w: 4.3, h: 2.4, fontSize: 14 });

// =============================================================== 17 Limitations & lessons
pres.addSection({ title: "Closing" });
content("Limitations and lessons learned", "What the platform cannot do, and what the project taught us", "Closing");
card(0.6, 1.65, 5.95, 5.1);
T("Limitations", { x: 0.85, y: 1.85, w: 5.4, h: 0.45, fontSize: 20, bold: true, fontFace: "Cambria", color: H.accent2 });
bullets(["10 cities and 31 km cells cannot see storms of 1–3 km",
         "10-year baseline; the catalogue ends in 2017, so few validation events",
         "LHASA raster reads can fail, leaving stale hazard values",
         "Hourly polls only while Docker is on (" + N.ingComp + "% compliance)",
         "Correlation for attention, not slope-failure prediction"], { x: 0.85, y: 2.45, w: 5.45, h: 4.2, fontSize: 15 });
card(6.8, 1.65, 5.9, 5.1);
T("Lessons", { x: 7.05, y: 1.85, w: 5.4, h: 0.45, fontSize: 20, bold: true, fontFace: "Cambria", color: H.accent3 });
bullets(["Never fill gaps with plausible values: keep nulls and flags",
         "Real outputs are the best test: time zones, timestamp precision and misleading KPIs only appeared with real files",
         "Every number in reports and slides is generated from the Gold files",
         "Orchestration details (sensors, catch-up runs, concurrency) failed more often than analytics"], { x: 7.05, y: 2.45, w: 5.4, h: 4.2, fontSize: 15 });

// =============================================================== 18 Conclusions & future
content("Conclusions and future work", null, "Closing");
const concl = [["Integrated", "Four messy public sources are now one governed, traceable Gold layer, reproducible from a clean clone with Docker.", H.accent4],
               ["Useful", "The functional user gets a plain-language situation, a map, history and rain-vs-normal views; the Data Steward gets quality KPIs with thresholds.", H.accent3],
               ["Honest", "The indicator points in the right direction on historical events and fails where coarse rain data is expected to fail.", H.accent1]];
concl.forEach(([k, v, col], i) => {
  const y = 1.25 + i * 1.25;
  dot(0.6, y + 0.1, col);
  T(k, { x: 1.25, y, w: 2.2, h: 0.6, fontSize: 20, bold: true, fontFace: "Cambria", valign: "middle" });
  T(v, { x: 3.5, y, w: 9.2, h: 1.0, fontSize: 15, valign: "middle" });
});
card(0.6, 5.05, 12.1, 1.75);
T("Future work", { x: 0.85, y: 5.2, w: 3, h: 0.4, fontSize: 17, bold: true, fontFace: "Cambria" });
T("0.25° grid instead of 10 cities · satellite or radar rain for convective storms · calibration with the national SIMMA inventory · automatic daily bulletins (US-05) · always-on deployment",
  { x: 0.85, y: 5.7, w: 11.6, h: 1.0, fontSize: 15 });

// =============================================================== 19 Demo
content("Live demonstration", "Historical load, an incremental run that brings new data, and the dashboards", "Closing");
const steps = [["Start the stack", "docker compose up -d → Airflow at localhost:8080 (admin / admin)"],
               ["Historical load", "bronze_historical_backfill_dag (2016–2025): years already loaded are skipped"],
               ["Incremental run", "bronze_ingestion_dag writes a new forecast file and the flag; the FileSensor starts Silver"],
               ["Gold", "gold_processing_dag: check inputs → build Gold with PySpark → validate"],
               ["Dashboards", "governance_app.py (:8050) and storytelling_app.py (:8051); Refresh Gold Data shows the new run"]];
steps.forEach(([a, b], i) => {
  const y = 1.7 + i * 0.95;
  dot(0.6, y, i < 4 ? H.dk1 : H.accent3, String(i + 1));
  T(a, { x: 1.25, y, w: 3.0, h: 0.45, valign: "middle", fontSize: 17, bold: true });
  T(b, { x: 4.3, y, w: 8.4, h: 0.45, valign: "middle", fontSize: 14, color: "334155" });
});
T("Also available: pytest tests (20 offline tests) · python scripts/indicator_evaluation.py (back-test and sensitivity)", { x: 0.6, y: 6.55, w: 12.1, h: 0.35, fontSize: 12, color: "64748B" });

// =============================================================== 20 Close
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Closing" });
s.addText("Thank you — questions?", { placeholder: "title" });
s.addText([
  { text: "Repository: github.com/saritxm/landslide-monitoring-colombia (tag v1.0-final)", options: { breakLine: true } },
  { text: " ", options: { breakLine: true } },
  { text: "Data: Open-Meteo.com (CC BY 4.0), ERA5 (Copernicus/ECMWF), NASA Global Landslide Catalog, NASA LHASA" },
], { placeholder: "body" });
[H.accent3, H.accent1, H.accent2].forEach((c, i) => dot(0.7 + i * 0.6, 1.5, c));
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.75, y: 2.1, w: 5.0, h: 3.3, fill: { color: "FFFFFF" }, line: { color: "FFFFFF" }, rectRadius: 0.12 });
pic(AS("story_top.jpg"), 7.9, 2.25, 4.7, 3.0);

(async () => {
  const out = path.join(__dirname, "..", "Final_Presentation_Team7.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
