// Builds Poster_Team7.pptx (A0 portrait, 33.11 x 46.81 in). Numbers from ../numbers.tex.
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

const T = (text, opt) => s.addText(text, { isTextBox: true, fontFace: "Calibri", fontSize: 26, color: C.text1, margin: 0, valign: "top", ...opt });
const card = (x, y, w, h, fill = H.lt2) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.35 });
const head = (x, y, w, text, col = H.dk1) => {
  s.addShape(pres.shapes.OVAL, { x, y: y + 0.12, w: 0.7, h: 0.7, fill: { color: col }, line: { color: col } });
  T(text, { x: x + 1.0, y, w: w - 1.0, h: 0.95, fontSize: 44, bold: true, fontFace: "Cambria", valign: "middle" });
};
const size = (f) => execSync(`python3 -c "from PIL import Image;im=Image.open('${f}');print(im.width,im.height)"`).toString().trim().split(" ").map(Number);
const pic = (f, x, y, maxW, maxH) => { const [pw, ph] = size(f); const k = Math.min(maxW / pw, maxH / ph); s.addImage({ path: f, x, y, w: pw * k, h: ph * k }); return ph * k; };
const stat = (x, y, w, big, small, col) => {
  T(big, { x, y, w, h: 1.4, fontSize: 64, bold: true, fontFace: "Cambria", color: col });
  T(small, { x, y: y + 1.45, w, h: 1.2, fontSize: 24, color: "334155" });
};

// Header
s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 33.11, h: 6.4, fill: { color: H.dk1 }, line: { color: H.dk1 } });
[H.accent3, H.accent1, H.accent2].forEach((c, i) => s.addShape(pres.shapes.OVAL, { x: 1.0 + i * 1.1, y: 0.9, w: 0.8, h: 0.8, fill: { color: c }, line: { color: c } }));
T("Landslide Monitoring and Risk — Colombia", { x: 1.0, y: 1.9, w: 31.1, h: 1.6, fontSize: 96, bold: true, fontFace: "Cambria", color: "FFFFFF" });
T("A medallion data platform that compares current rainfall with ten years of history to support landslide watch decisions in the Colombian Andes",
  { x: 1.0, y: 3.55, w: 31.1, h: 1.0, fontSize: 36, color: "CADCFC" });
T("Samuel Alberto Leal Saenz · Cristian Andres Gamez Nuñez · Sara Nicolle Martinez Moreno — Team 7 · Data Analysis Programming 2026-I · Prof. Carlos Andrés Sierra · Universidad Distrital Francisco José de Caldas",
  { x: 1.0, y: 4.75, w: 31.1, h: 1.2, fontSize: 28, color: "FFFFFF" });

// Architecture band
const archH = pic(A("docs/final/architecture_final.png"), 1.0, 7.0, 31.1, 5.6);
const y0 = 7.0 + archH + 0.8;
const CW = 9.9, G = 0.7, X = [1.0, 1.0 + CW + G, 1.0 + 2 * (CW + G)];

// ---------------- Column 1
let y = y0;
head(X[0], y, CW, "The question", H.accent2); y += 1.3;
card(X[0], y, CW, 5.6);
stat(X[0] + 0.5, y + 0.4, CW - 1.0, "329", "deaths in the Mocoa debris flow (2017), after a few hours of intense local rain", H.accent2);
T("An analyst in the UNGRD national crisis room must decide where to issue a landslide watch now, and whether the current rain is unusual for the season.",
  { x: X[0] + 0.5, y: y + 3.2, w: CW - 1.0, h: 2.3, fontSize: 26 });
y += 6.3;
head(X[0], y, CW, "Four open sources", H.accent4); y += 1.3;
const src = [["Open-Meteo Forecast", "REST, hourly · " + N.rowsRain + " rows", H.accent4],
             ["Open-Meteo ERA5", "REST backfill 2016–2025 · " + N.rowsEra + " rows", H.accent6],
             ["NASA LHASA", "HTML scraping + GeoTIFF window · " + N.rowsLhasa + " rows", H.accent5],
             ["NASA Global Landslide Catalog", "CSV (S3) 2007–2017 · " + N.rowsGlc + " events", H.accent1]];
src.forEach(([n, d, c], i) => {
  const yy = y + i * 1.55;
  s.addShape(pres.shapes.OVAL, { x: X[0], y: yy + 0.15, w: 0.6, h: 0.6, fill: { color: c }, line: { color: c } });
  T(n, { x: X[0] + 0.9, y: yy, w: CW - 0.9, h: 0.6, fontSize: 28, bold: true });
  T(d, { x: X[0] + 0.9, y: yy + 0.65, w: CW - 0.9, h: 0.6, fontSize: 24, color: "475569" });
});
y += 6.5;
head(X[0], y, CW, "Silver never invents a value", H.accent3); y += 1.3;
T([
  { text: "Missing → kept null + flagged (unknown deaths are not 0)", options: { bullet: true, breakLine: true } },
  { text: "Impossible → rejected and counted (rain outside 0–300 mm/h)", options: { bullet: true, breakLine: true } },
  { text: "Extreme → flagged, never removed (per-station IQR / Z-score)", options: { bullet: true, breakLine: true } },
  { text: "Idempotent: SHA-256 skip, Silver manifest, latest forecast poll wins, one Silver run at a time", options: { bullet: true, breakLine: true } },
  { text: "All times UTC; every row keeps its Bronze file (lineage)", options: { bullet: true } },
], { x: X[0], y, w: CW, h: 7.0, fontSize: 26, paraSpaceAfter: 12 });
y += 7.4;
head(X[0], y, CW, "Issues we found", H.dk1); y += 1.3;
T([
  { text: "Mocoa 2017 has no country in the catalogue → filter by bounding box", options: { bullet: true, breakLine: true } },
  { text: "89% of forecast rows repeat a station-hour; past hours are revised", options: { bullet: true, breakLine: true } },
  { text: "Pereira 2016 ERA5 = 14,500 mm → excluded from the P90", options: { bullet: true, breakLine: true } },
  { text: "Spark shifted labels by 5 h → all formatting in UTC inside Spark", options: { bullet: true, breakLine: true } },
  { text: "LHASA raster read failed → coverage KPI (" + N.lhasaCov + "%) in ALERT", options: { bullet: true } },
], { x: X[0], y, w: CW, h: 7.2, fontSize: 26, paraSpaceAfter: 12 });

// ---------------- Column 2
y = y0;
head(X[1], y, CW, "Landslide Risk Indicator", H.accent1); y += 1.3;
card(X[1], y, CW, 6.9);
const parts = [["0.35", "24 h rain / 75 mm"], ["0.35", "5-day rain / monthly P90 (ERA5)"], ["0.20", "NASA LHASA hazard (0–1)"], ["0.10", "landslides within 30 km / 5"]];
parts.forEach(([wt, d], i) => {
  T(wt, { x: X[1] + 0.5, y: y + 0.4 + i * 1.15, w: 2.0, h: 1.0, fontSize: 44, bold: true, fontFace: "Cambria", color: H.dk1 });
  T(d, { x: X[1] + 2.6, y: y + 0.55 + i * 1.15, w: CW - 3.0, h: 0.9, fontSize: 26 });
});
[["LOW < 0.40", H.accent3], ["MEDIUM", H.accent1], ["HIGH ≥ 0.70", H.accent2]].forEach(([l, c], i) => {
  const w3 = (CW - 1.0 - 0.4) / 3;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: X[1] + 0.5 + i * (w3 + 0.2), y: y + 5.3, w: w3, h: 1.1, fill: { color: c }, line: { color: c }, rectRadius: 0.2 });
  T(l, { x: X[1] + 0.5 + i * (w3 + 0.2), y: y + 5.3, w: w3, h: 1.1, fontSize: 24, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
});
y += 7.6;
head(X[1], y, CW, "What the analyst sees now", H.accent3); y += 1.3;
y += pic(A("final_delivery/assets/story_top.jpg"), X[1], y, CW, 7.0) + 0.5;
T("“" + N.plainSummary.replace(/\\/g, "") + "”", { x: X[1], y, w: CW, h: 3.4, fontSize: 26, italic: true, color: "334155" });
y += 3.7;
stat(X[1], y, CW / 2 - 0.2, N.topCity + " " + N.topScore, "highest score (MEDIUM); no city HIGH", H.accent1);
stat(X[1] + CW / 2 + 0.2, y, CW / 2 - 0.2, N.topRatio + "%", "of its December 5-day P90 (" + N.topPant + " mm)", H.accent4);
y += 3.1;
y += pic(A("final_delivery/assets/story_trend.jpg"), X[1], y, CW, 4.8) + 0.3;
T("Risk of every city across " + N.nPolls + " forecast polls: " + N.topCity + " keeps rising.", { x: X[1], y, w: CW, h: 0.9, fontSize: 24, color: "475569" });

// ---------------- Column 3
y = y0;
head(X[2], y, CW, "Data governance (port 8050)", H.dk1); y += 1.3;
y += pic(A("final_delivery/assets/gov_top.jpg"), X[2], y, CW, 6.5) + 0.4;
stat(X[2], y, CW / 3 - 0.2, N.nullMean + "%", "mean null rate, fields in use", H.accent3);
stat(X[2] + CW / 3, y, CW / 3 - 0.2, "0%", "duplicates after Gold (" + N.dupMean + "% before)", H.dk1);
stat(X[2] + 2 * CW / 3, y, CW / 3 - 0.2, N.alerts, "real alerts (gaps, stale LHASA)", H.accent2);
y += 3.2;
head(X[2], y, CW, "Back-test 2016–2017", H.accent2); y += 1.3;
y += pic(A("docs/final/fig_backtest.png"), X[2], y, CW, 4.2) + 0.3;
T(N.btMedHigh + "% of landslide days rated MEDIUM/HIGH vs " + N.btDaysMedHigh + "% of ordinary days (" + N.btN + " events). The miss is Mocoa 2017: a local convective storm that a 31 km reanalysis cell averages away.",
  { x: X[2], y, w: CW, h: 2.8, fontSize: 25 });
y += 3.1;
head(X[2], y, CW, "Sensitivity", H.dk1); y += 1.3;
y += pic(A("docs/final/fig_sensitivity.png"), X[2], y, CW, 4.6) + 0.3;
T("Across " + N.sensScenarios + " alternative weightings, at most " + N.sensMaxChanged + " of 10 cities change level and " + N.topCity + " stays first: the ranking is robust, the thresholds need calibration.",
  { x: X[2], y, w: CW, h: 2.2, fontSize: 25 });
y += 2.5;
card(X[2], y, CW, 46.81 - 2.4 - y, "FDF1D8");
T("Takeaway", { x: X[2] + 0.5, y: y + 0.35, w: CW - 1.0, h: 0.8, fontSize: 32, bold: true, fontFace: "Cambria" });
T("Four messy public sources become one traceable Gold layer. The indicator ranks places for attention; it is not a slope-failure prediction.",
  { x: X[2] + 0.5, y: y + 1.2, w: CW - 1.0, h: 2.6, fontSize: 26 });

// Footer
T("github.com/saritxm/landslide-monitoring-colombia · tag v1.0-final · Data: Open-Meteo.com (CC BY 4.0), ERA5 (Copernicus/ECMWF), NASA GLC (Kirschbaum et al. 2010, 2015), NASA LHASA (Stanley & Kirschbaum 2017)",
  { x: 1.0, y: 45.4, w: 31.1, h: 0.9, fontSize: 22, color: "64748B" });

(async () => {
  const out = path.join(__dirname, "..", "Poster_Team7.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out, "last y", y.toFixed(2));
})();
