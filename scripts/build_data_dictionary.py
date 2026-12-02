"""Builds docs/data_dictionary.md from the actual Parquet schemas of the Silver and Gold layers.
Types are read from the newest file of each topic; descriptions, units and source mappings are below.
Usage (repository root): python scripts/build_data_dictionary.py"""
import glob
from pathlib import Path

import pyarrow.parquet as pq

ROOT = Path(__file__).resolve().parents[1]

COMMON = {
    "station_name": ("-", "Monitoring point (one of 10 Andean cities, config/sources.yaml)", "request parameter"),
    "department": ("-", "Colombian department of the monitoring point", "config/sources.yaml"),
    "latitude": ("deg (WGS84)", "Latitude (grid cell returned by the API, or event location)", "API latitude / GLC latitude"),
    "longitude": ("deg (WGS84)", "Longitude", "API longitude / GLC longitude"),
    "elevation_m": ("m", "Elevation of the model grid cell", "Open-Meteo elevation"),
    "_bronze_source_file": ("-", "Bronze JSON file the row was built from (lineage)", "pipeline"),
    "_processed_at_utc": ("UTC", "Time the Silver task processed the row", "pipeline"),
    "_record_hash": ("-", "SHA-256 of the normalised row (change detection)", "pipeline"),
}
TOPICS = {
    "rainfall": ("Open-Meteo Forecast API, hourly; 10 points x 120 h per poll (2 past + 3 forecast days)", {
        "timestamp": ("UTC", "Hour of the value", "hourly.time"),
        "precipitation_mm": ("mm/h", "Total precipitation (rain + showers); required, 0-300", "hourly.precipitation"),
        "rain_mm": ("mm/h", "Large-scale rain only (informative)", "hourly.rain"),
        "soil_moisture_m3m3": ("m3/m3", "Soil moisture 0-1 cm; gaps <= 2 h interpolated", "hourly.soil_moisture_0_to_1cm"),
        "soil_moisture_imputed": ("bool", "True if the soil-moisture value was interpolated", "derived"),
        "precip_outlier_iqr": ("bool", "Wet-hour value above Q3 + 1.5 IQR of the station", "derived"),
        "precip_outlier_zscore": ("bool", "Wet-hour value with abs(z) > 3", "derived"),
        "precip_zscore": ("-", "Z-score of the wet-hour value within the station", "derived"),
    }),
    "rainfall_historical": ("Open-Meteo ERA5 archive, daily 2016-2025, same 10 points", {
        "date_utc": ("UTC date", "Day of the value", "daily.time"),
        "precip_24h_mm": ("mm/day", "Daily precipitation sum", "daily.precipitation_sum"),
        "precip_24h_missing": ("bool", "Daily value missing or negative (kept null)", "derived"),
        "precip_7d_mm": ("mm", "7-day rolling sum within the yearly file (recomputed across years in Gold)", "derived"),
        "year": ("-", "Calendar year", "derived"), "month": ("-", "Calendar month", "derived"),
    }),
    "landslides": ("NASA Global Landslide Catalog (CSV), events inside the Colombia bounding box", {
        "event_id": ("-", "GLC event identifier (natural key)", "event_id"),
        "event_date": ("local text", "Original date-time text (Colombian local time)", "event_date"),
        "event_date_parsed": ("local", "Parsed local date-time", "derived"),
        "timestamp_utc": ("UTC", "Event time converted to UTC (+5 h)", "derived"),
        "is_time_unknown": ("bool", "Event recorded at 00:00 (time of day unknown)", "derived"),
        "fatality_count": ("people", "Deaths; null when unknown (never filled with 0)", "fatality_count"),
        "injury_count": ("people", "Injuries; null when unknown", "injury_count"),
        "fatality_missing": ("bool", "Fatality count unknown", "derived"),
        "country_missing": ("bool", "Country empty in the GLC (e.g. Mocoa 2017)", "derived"),
        "landslide_trigger": ("category", "Trigger (rain, downpour, ...); unknown if empty", "landslide_trigger"),
        "landslide_size": ("category", "Size class (small ... catastrophic)", "landslide_size"),
        "raw_text_narrative": ("text", "Title + description + location concatenated", "derived"),
        "cleaned_text_nlp": ("text", "Lower-cased, accent-free, no URLs/stop words", "derived"),
        "tokens_nlp": ("list", "Tokens after cleaning", "derived"), "token_count": ("-", "Number of tokens", "derived"),
        "fatality_outlier_iqr": ("bool", "Known fatalities above Q3 + 1.5 IQR", "derived"),
        "fatality_outlier_zscore": ("bool", "Known fatalities with abs(z) > 3", "derived"),
        "fatality_zscore": ("-", "Z-score of known fatalities", "derived"),
    }),
    "lhasa_hazard": ("NASA LHASA nowcast: newest GeoTIFF read around each point (station rows); "
                     "when the raster cannot be read, only the portal listing is stored (listing rows)", {
        "nominal_issue_time": ("UTC", "Issue time parsed from the file name (YYYYMMDDTHHMM)", "file name"),
        "valid_pixel_count": ("pixels", "Non-NaN pixels in the window around the point", "raster"),
        "lhasa_max": ("0-1", "Maximum hazard in the window", "raster"),
        "lhasa_mean": ("0-1", "Mean hazard in the window", "raster"),
        "lhasa_p90": ("0-1", "90th percentile hazard (used as H_LHASA)", "raster"),
        "has_high_hazard": ("bool", "Any pixel >= 0.5", "derived"),
        "file_name": ("-", "Listing row: GeoTIFF file name", "HTML listing"), "url": ("-", "Listing row: file URL", "HTML listing"),
        "issue_code": ("-", "Listing row: issue code in the name", "HTML listing"),
        "context_text": ("-", "Listing row: text next to the link", "HTML listing"),
        "discovered_at_utc": ("UTC", "Listing row: time the scraper saw the file", "pipeline"),
        "content_length_bytes": ("bytes", "Listing row: HTTP HEAD size (3 newest only)", "HTTP header"),
        "etag": ("-", "Listing row: HTTP ETag", "HTTP header"), "last_modified": ("-", "Listing row: HTTP Last-Modified", "HTTP header"),
    }),
}
GOLD = {
    "governance": ("Data-quality KPIs (long format), one row per KPI x topic x field", {
        "kpi": "KPI name (null_rate, duplicate_rate_before/after, schema_compliance_rate, outlier_rate, flag_rate, "
               "volume_*, ingestion_compliance, freshness_hours, lhasa_station_coverage, anomalous_station_year, text_*)",
        "topic": "Silver topic", "field": "Column or rule the KPI refers to", "period": "Hour/day/year when relevant",
        "value": "KPI value", "unit": "Unit of value (%, rows, hours, ...)", "detail": "Human-readable evidence (counts)",
        "threshold": "Threshold used for the status", "threshold_rule": "Comparison (<=, >=)",
        "status": "OK / ALERT / MONITOR (informative field not used by the pipeline)", "computed_at_utc": "Gold run time (UTC)"}),
    "storytelling": ("Analytical aggregations for the functional dashboard (long format), one row per section x entity x metric", {
        "section": "Dashboard section (station_risk, risk_trend, hourly_rainfall, daily_rain_vs_history, source_comparison, "
                   "landslides_by_year/month/department/trigger/size, landslides_near_station, top_keywords, top_bigrams, narrative, ...)",
        "user_story": "Workshop #1 user story served (US-01 ... US-04)", "entity": "City, year, keyword, ...",
        "department": "Department of the entity", "latitude": "Latitude (map sections)", "longitude": "Longitude (map sections)",
        "period": "Time label (UTC)", "metric": "Metric name (score, p_ant_mm, ratio_vs_p90, h_lhasa, ...)",
        "value": "Metric value", "text": "Label or sentence (risk level, narrative)", "computed_at_utc": "Gold run time (UTC)"}),
}


def newest(pattern):
    files = sorted(glob.glob(str(ROOT / pattern)))
    return files[-1] if files else None


lines = ["# Data Dictionary — Landslide Monitoring Colombia (Team 7)", "",
         "Generated by `scripts/build_data_dictionary.py` from the real Parquet schemas. "
         "All timestamps are UTC (`timestamp[us, tz=UTC]` in Silver). Nulls are never replaced by invented values; "
         "they are kept null and flagged.", "",
         "Bronze (`datalake_bronze/<source>_YYYYMMDD_HHMMSS.json`) keeps each API/scraping payload unchanged inside an "
         "envelope `{metadata: {source_id, query_timestamp_utc, http_status_code, payload_sha256, ...}, data: [...]}`.", ""]
for topic, (src, desc) in TOPICS.items():
    seen = {}
    for f in sorted(glob.glob(str(ROOT / f"datalake_silver/{topic}/*.parquet"))):
        sch = pq.read_schema(f)
        for n in sch.names:
            seen.setdefault(n, str(sch.field(n).type).replace("dictionary<values=string, indices=int32, ordered=0>", "category"))
    lines += [f"## Silver · `{topic}`", "", f"Source: {src}.", "",
              "| Column | Type | Unit | Description | Source field |", "|---|---|---|---|---|"]
    for n, t in seen.items():
        unit, d, sf = desc.get(n) or COMMON.get(n) or ("-", "GLC attribute kept as published", n)
        lines.append(f"| `{n}` | {t} | {unit} | {d} | {sf} |")
    lines.append("")
for name, (d, cols) in GOLD.items():
    f = newest(f"datalake_gold/{name}_*.parquet")
    sch = pq.read_schema(f)
    lines += [f"## Gold · `{name}_YYYYMMDD_HHMMSS.parquet`", "", d + ".", "", "| Column | Type | Description |", "|---|---|---|"]
    lines += [f"| `{n}` | {sch.field(n).type} | {cols.get(n, '')} |" for n in sch.names]
    lines.append("")
(ROOT / "docs" / "data_dictionary.md").write_text("\n".join(lines), encoding="utf-8")
print("docs/data_dictionary.md", len(lines), "lines")
