"""Writes numbers.tex (LaTeX macros) from the latest Gold Parquet files, so every figure quoted
in the Workshop #4 report comes from the same Gold run shown in the dashboard captures.
Usage: python workshop_4/report/gold_numbers.py [DATALAKE_ROOT]"""
import sys
from pathlib import Path
import pandas as pd

root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2])
gold = root / "datalake_gold"
gfile = sorted(gold.glob("governance_*.parquet"))[-1]
sfile = sorted(gold.glob("storytelling_*.parquet"))[-1]
g, s = pd.read_parquet(gfile), pd.read_parquet(sfile)


def kv(kpi, topic=None, field=None):
    d = g[g.kpi == kpi]
    if topic: d = d[d.topic == topic]
    d = d[d.field.isna()] if field is None else d[d.field == field]
    return d.iloc[0]


m = {}
m["govFile"] = gfile.name.replace("_", r"\_")
m["storyFile"] = sfile.name.replace("_", r"\_")
m["goldTime"] = pd.Timestamp(g.computed_at_utc.iloc[0]).strftime("%Y-%m-%d %H:%M")
m["govRows"] = f"{len(g)}"
m["storyRows"] = f"{len(s):,}"
m["silverRows"] = f"{int(g[g.kpi == 'volume_rows'].value.sum()):,}"
m["bronzeFiles"] = f"{int(g[g.kpi == 'volume_bronze_files'].value.sum())}"
for t, k in [("rainfall", "Rain"), ("rainfall_historical", "Era"), ("landslides", "Glc"), ("lhasa_hazard", "Lhasa")]:
    m[f"rows{k}"] = f"{int(kv('volume_rows', t).value):,}"
    m[f"files{k}"] = f"{int(kv('volume_bronze_files', t).value)}"
inuse = g[(g.kpi == "null_rate") & (g.status != "MONITOR")]
m["nullMean"] = f"{inuse.value.mean():.2f}"
w = inuse.sort_values("value").iloc[-1]
m["nullWorst"] = f"{w.topic}.{w.field}".replace("_", r"\_")
m["nullWorstVal"] = f"{w.value:.1f}"
dup = g[g.kpi == "duplicate_rate_before"]
m["dupMean"] = f"{dup.value.mean():.1f}"
m["dupRain"] = f"{kv('duplicate_rate_before', 'rainfall', 'station_name+timestamp').value:.1f}"
m["schemaMean"] = f"{g[g.kpi == 'schema_compliance_rate'].value.mean():.1f}"
m["alerts"] = f"{(g.status == 'ALERT').sum()}"
m["oks"] = f"{(g.status == 'OK').sum()}"
ic = kv("ingestion_compliance", "rainfall"); m["ingComp"] = f"{ic.value:.1f}"; m["ingDetail"] = ic.detail
ic24 = kv("ingestion_compliance", "rainfall", "last_24h"); m["ingCompDay"] = f"{ic24.value:.1f}"; m["ingDetailDay"] = ic24.detail
cov = kv("lhasa_station_coverage", "lhasa_hazard"); m["lhasaCov"] = f"{cov.value:.0f}"; m["lhasaCovDetail"] = cov.detail
m["lhasaFresh"] = f"{kv('freshness_hours', 'lhasa_hazard').value:.0f}"
m["rainFresh"] = f"{kv('freshness_hours', 'rainfall').value:.1f}"
for f, k in [("precip_outlier_iqr", "OutRain"), ("fatality_outlier_iqr", "OutFat")]:
    m[k] = f"{g[(g.kpi == 'outlier_rate') & (g.field == f)].value.iloc[0]:.1f}"
m["timeUnknown"] = f"{g[(g.kpi == 'flag_rate') & (g.field == 'is_time_unknown')].value.iloc[0]:.1f}"

st = s[s.section == "station_risk"].pivot_table(index="entity", columns="metric", values="value", aggfunc="first")
lvl = s[s.section == "station_risk"].drop_duplicates("entity").set_index("entity")["text"]
top = st.score.idxmax()
m["topCity"], m["topScore"], m["topLevel"] = top, f"{st.score.max():.2f}", lvl[top]
m["topPant"], m["topRatio"] = f"{st.loc[top, 'p_ant_mm']:.0f}", f"{100 * st.loc[top, 'ratio_vs_p90']:.0f}"
m["topPday"], m["topEvents"] = f"{st.loc[top, 'p24h_mm']:.1f}", f"{int(st.loc[top, 'events_30km'])}"
for L in ["LOW", "MEDIUM", "HIGH"]:
    m[f"n{L.capitalize()}"] = f"{(lvl == L).sum()}"
m["pollLabel"] = s[s.section == "station_risk"].period.iloc[0]
m["nPolls"] = f"{s[s.section == 'risk_trend'].period.nunique()}"
nar = s[s.section == "narrative"].set_index("entity").text
m["plainSummary"] = nar["plain_summary"].replace("%", r"\%")
m["nearEvents"] = f"{len(s[s.section == 'landslides_near_station'])}"
sc = s[(s.section == "source_comparison") & (s.entity == top)].set_index("metric").value
m["topRainSig"], m["topLhasaSig"] = f"{sc['rain_signal']:.2f}", f"{sc['lhasa_signal']:.2f}"

out = Path(__file__).with_name("numbers.tex")
out.write_text("".join(f"\\newcommand{{\\{k}}}{{{v}}}\n" for k, v in m.items()), encoding="utf-8")
print(out.read_text())
