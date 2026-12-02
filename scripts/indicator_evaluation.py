"""Back-test and sensitivity analysis of the Landslide Risk Indicator (LRI) for the final report.

Back-test: every NASA GLC landslide (2016-2017, the overlap of the GLC with the ERA5 baseline) that
happened within 30 km of a monitoring point is matched to that point's ERA5 rainfall. The rainfall
part of the LRI on the event day is compared with the same point's distribution over all days.

Sensitivity: the latest Gold station_risk inputs are re-scored with alternative weights, a different
24-hour reference and different class thresholds, and the number of points that change level is counted.

Usage: python scripts/indicator_evaluation.py            (reads datalake_silver/ and datalake_gold/)
Outputs: docs/final/indicator_evaluation.json, docs/final/fig_backtest.png, docs/final/fig_sensitivity.png
"""
import glob
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "final"
OUT.mkdir(parents=True, exist_ok=True)

# Same parameters as src/gold/transformations.py
W_P24, W_PANT, W_LHASA, W_HIST = 0.35, 0.35, 0.20, 0.10
P24_REF_MM, HIST_REF_EVENTS, RADIUS_KM, ANT_DAYS = 75.0, 5.0, 30.0, 5
T_MED, T_HIGH = 0.40, 0.70


def haversine_km(lat1, lon1, lat2, lon2):
    r = 6371.0
    p1, p2 = np.radians(lat1), np.radians(lat2)
    dphi, dl = p2 - p1, np.radians(lon2 - lon1)
    a = np.sin(dphi / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2) ** 2
    return 2 * r * np.arcsin(np.sqrt(a))


def level(score, t_med=T_MED, t_high=T_HIGH):
    return np.where(score >= t_high, "HIGH", np.where(score >= t_med, "MEDIUM", "LOW"))


# ---------------------------------------------------------------- back-test (ERA5 x GLC)
hist = pd.concat(pd.read_parquet(f) for f in glob.glob(str(ROOT / "datalake_silver/rainfall_historical/*.parquet")))
hist = (hist.sort_values(["station_name", "date_utc"]).drop_duplicates(["station_name", "date_utc"], keep="last"))
hist["date"] = pd.to_datetime(hist["date_utc"]).dt.tz_convert("UTC").dt.normalize().dt.tz_localize(None)
hist["p_ant_mm"] = hist.groupby("station_name", observed=True)["precip_24h_mm"].transform(
    lambda s: s.rolling(ANT_DAYS, min_periods=ANT_DAYS).sum())
annual = hist.groupby(["station_name", "year"], observed=True)["precip_24h_mm"].sum().rename("annual").reset_index()
annual["median"] = annual.groupby("station_name", observed=True)["annual"].transform("median")
bad = annual[annual["annual"] > 2 * annual["median"]][["station_name", "year"]]
base = hist.merge(bad.assign(bad=True), on=["station_name", "year"], how="left")
base = base[base["bad"].isna()]
p90 = base.groupby(["station_name", "month"], observed=True)["p_ant_mm"].quantile(0.9).rename("p90").reset_index()
hist = hist.merge(p90, on=["station_name", "month"], how="left")
hist["rain_part"] = (W_P24 * np.minimum(1, hist["precip_24h_mm"] / P24_REF_MM)
                     + W_PANT * np.minimum(1, hist["p_ant_mm"] / hist["p90"])) / (W_P24 + W_PANT)
hist["pct_rank"] = hist.groupby("station_name", observed=True)["rain_part"].rank(pct=True)

ls = pd.concat(pd.read_parquet(f) for f in glob.glob(str(ROOT / "datalake_silver/landslides/*.parquet")))
ls["date"] = pd.to_datetime(ls["timestamp_utc"]).dt.tz_convert("America/Bogota").dt.normalize().dt.tz_localize(None)
stations = hist.groupby("station_name", observed=True)[["latitude", "longitude"]].first().reset_index()
pairs = ls[["event_id", "date", "latitude", "longitude", "landslide_trigger", "fatality_count"]].merge(
    stations.rename(columns={"latitude": "slat", "longitude": "slon"}), how="cross")
pairs["d_km"] = haversine_km(pairs["latitude"], pairs["longitude"], pairs["slat"], pairs["slon"])
near = pairs[pairs["d_km"] <= RADIUS_KM].sort_values("d_km").drop_duplicates("event_id")
near_any = near.copy()          # all GLC years: the D_hist term counts every documented event
near_all = len(near)
near = near[(near["date"] >= hist["date"].min()) & (near["date"] <= hist["date"].max())]
# Historical LRI without the LHASA term (no nowcast before 2025, H = 0): what the indicator would have said that day
d30 = near_any.groupby("station_name").size().rename("events_30km")
hist = hist.merge(d30, on="station_name", how="left").fillna({"events_30km": 0})
hist["lri_hist"] = (W_P24 * np.minimum(1, hist["precip_24h_mm"] / P24_REF_MM) + W_PANT * np.minimum(1, hist["p_ant_mm"] / hist["p90"])
                    + W_HIST * np.minimum(1, hist["events_30km"] / HIST_REF_EVENTS))
hist["lri_level"] = level(hist["lri_hist"])
ev = near.merge(hist[["station_name", "date", "precip_24h_mm", "p_ant_mm", "p90", "rain_part", "pct_rank", "lri_hist", "lri_level"]],
                on=["station_name", "date"], how="inner").dropna(subset=["p_ant_mm"])
valid = hist.dropna(subset=["rain_part"])
backtest = {
    "events_within_30km_any_year": int(near_all),
    "events_in_era5_window": int(len(ev)),
    "event_years": sorted(ev["date"].dt.year.unique().tolist()),
    "share_events_p5d_ge_p90": round(float((ev["p_ant_mm"] >= ev["p90"]).mean()), 3) if len(ev) else None,
    "share_days_p5d_ge_p90": round(float((valid["p_ant_mm"] >= valid["p90"]).mean()), 3),
    "median_pct_rank_event_days": round(float(ev["pct_rank"].median()), 3) if len(ev) else None,
    "mean_p5d_event_mm": round(float(ev["p_ant_mm"].mean()), 1) if len(ev) else None,
    "mean_p5d_all_days_mm": round(float(valid["p_ant_mm"].mean()), 1),
    "share_events_medium_or_high": round(float((ev["lri_level"] != "LOW").mean()), 3) if len(ev) else None,
    "share_fatal_events_medium_or_high": round(float((ev[ev["fatality_count"] > 0]["lri_level"] != "LOW").mean()), 3),
    "n_fatal_events": int((ev["fatality_count"] > 0).sum()),
    "share_days_medium_or_high": round(float((valid["lri_level"] != "LOW").mean()), 3),
    "events": ev[["event_id", "date", "station_name", "d_km", "precip_24h_mm", "p_ant_mm", "p90", "pct_rank",
                  "lri_hist", "lri_level", "landslide_trigger", "fatality_count"]]
              .assign(date=lambda d: d["date"].dt.strftime("%Y-%m-%d"), d_km=lambda d: d["d_km"].round(1),
                      p90=lambda d: d["p90"].round(1), pct_rank=lambda d: d["pct_rank"].round(3), lri_hist=lambda d: d["lri_hist"].round(3))
              .to_dict("records"),
}

# ---------------------------------------------------------------- sensitivity (latest Gold)
gold = sorted(glob.glob(str(ROOT / "datalake_gold/storytelling_*.parquet")))[-1]
s = pd.read_parquet(gold)
st = s[s.section == "station_risk"].pivot_table(index="entity", columns="metric", values="value", aggfunc="first")
st = st.fillna({"events_30km": 0, "h_lhasa": 0})


def score(df, w=(W_P24, W_PANT, W_LHASA, W_HIST), p24_ref=P24_REF_MM, hist_ref=HIST_REF_EVENTS):
    return (w[0] * np.minimum(1, df["p24h_mm"] / p24_ref) + w[1] * np.minimum(1, df["ratio_vs_p90"])
            + w[2] * df["h_lhasa"] + w[3] * np.minimum(1, df["events_30km"] / hist_ref))


base_score = score(st)
base_level = level(base_score)
scenarios = {
    "baseline (0.35/0.35/0.20/0.10, 75 mm, 0.40/0.70)": (base_score, T_MED, T_HIGH),
    "rain-only weights (0.50/0.50/0/0)": (score(st, (0.5, 0.5, 0, 0)), T_MED, T_HIGH),
    "antecedent-heavy (0.25/0.45/0.20/0.10)": (score(st, (0.25, 0.45, 0.20, 0.10)), T_MED, T_HIGH),
    "LHASA-heavy (0.30/0.30/0.30/0.10)": (score(st, (0.30, 0.30, 0.30, 0.10)), T_MED, T_HIGH),
    "24 h reference 50 mm": (score(st, p24_ref=50.0), T_MED, T_HIGH),
    "24 h reference 100 mm": (score(st, p24_ref=100.0), T_MED, T_HIGH),
    "thresholds 0.35/0.60": (base_score, 0.35, 0.60),
    "thresholds 0.45/0.75": (base_score, 0.45, 0.75),
}
sens = []
for name, (sc, tm, th) in scenarios.items():
    lv = level(sc, tm, th)
    sens.append({"scenario": name, "changed": int((lv != base_level).sum()),
                 "high": int((lv == "HIGH").sum()), "medium": int((lv == "MEDIUM").sum()), "low": int((lv == "LOW").sum()),
                 "top": sc.idxmax(), "top_score": round(float(sc.max()), 3),
                 "scores": {k: round(float(v), 3) for k, v in sc.items()}})

result = {"gold_file": Path(gold).name, "backtest": backtest, "sensitivity": sens}
(OUT / "indicator_evaluation.json").write_text(json.dumps(result, indent=2, default=str), encoding="utf-8")

# ---------------------------------------------------------------- figures (Okabe-Ito)
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

plt.rcParams.update({"font.size": 9, "axes.spines.top": False, "axes.spines.right": False})
fig, ax = plt.subplots(figsize=(6.2, 2.4))
evp = ev.sort_values("pct_rank")
labels = [f"{r.station_name} {r.date:%Y-%m-%d} ({'?' if pd.isna(r.fatality_count) else int(r.fatality_count)} deaths)"
          for r in evp.itertuples()]
ax.barh(labels, evp["pct_rank"], color=["#D55E00" if v >= 0.9 else "#E69F00" if v >= 0.5 else "#0072B2"
                                         for v in evp["pct_rank"]])
ax.axvline(0.9, color="#000000", ls="--", lw=1)
ax.text(0.895, 0.0, "wettest 10% of days", fontsize=7.5, ha="right", va="center")
for y, v in enumerate(evp["pct_rank"]):
    ax.text(v + 0.01, y, f"{v:.2f}", va="center", fontsize=7.5)
ax.set_xlim(0, 1.08)
ax.set_xlabel("Event-day percentile of the LRI rainfall part (station days 2016-2025)")
fig.tight_layout()
fig.savefig(OUT / "fig_backtest.png", dpi=220, bbox_inches="tight")

fig, ax = plt.subplots(figsize=(6.2, 3.0))
order = base_score.sort_values().index
for i, sc in enumerate(sens):
    vals = [sc["scores"][c] for c in order]
    ax.plot(vals, range(len(order)), "o" if i else "D", ms=3.2 if i else 5, alpha=0.75 if i else 1, zorder=3 if i else 4,
            color="#000000" if i == 0 else plt.cm.tab10(i), label=sc["scenario"] if i < 6 else None)
ax.axvspan(0.40, 0.70, color="#E69F00", alpha=0.10)
ax.axvspan(0.70, 1.0, color="#D55E00", alpha=0.10)
ax.set_yticks(range(len(order)), order)
ax.set_xlabel("LRI score under each weighting (shaded: MEDIUM and HIGH bands)")
ax.set_xlim(0, 1)
ax.legend(frameon=False, fontsize=6.5, loc="lower right")
fig.tight_layout()
fig.savefig(OUT / "fig_sensitivity.png", dpi=220, bbox_inches="tight")
print(json.dumps({k: v for k, v in backtest.items() if k != "events"}, indent=1))
for x in sens:
    print(x["scenario"], x["changed"], x["high"], x["medium"], x["low"], x["top"], x["top_score"])
