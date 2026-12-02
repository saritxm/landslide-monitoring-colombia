"""Writes final_delivery/numbers.tex: every figure quoted in the final report and the IEEE paper.
Gold numbers come from workshop_4/report/gold_numbers.py (latest Gold files); indicator back-test and
sensitivity numbers from docs/final/indicator_evaluation.json (scripts/indicator_evaluation.py).
Usage (repository root): python final_delivery/build_numbers.py"""
import json
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.argv = ["gold_numbers.py", str(ROOT)]
runpy.run_path(str(ROOT / "workshop_4" / "report" / "gold_numbers.py"), run_name="__main__")
gold_tex = (ROOT / "workshop_4" / "report" / "numbers.tex").read_text(encoding="utf-8")

ev = json.loads((ROOT / "docs" / "final" / "indicator_evaluation.json").read_text(encoding="utf-8"))
bt, sens = ev["backtest"], ev["sensitivity"]
m = {
    "btNear": bt["events_within_30km_any_year"],
    "btN": bt["events_in_era5_window"],
    "btShareEv": f"{100 * bt['share_events_p5d_ge_p90']:.0f}",
    "btShareDays": f"{100 * bt['share_days_p5d_ge_p90']:.1f}",
    "btMedRank": f"{bt['median_pct_rank_event_days']:.2f}",
    "btMeanEv": f"{bt['mean_p5d_event_mm']:.0f}",
    "btMeanAll": f"{bt['mean_p5d_all_days_mm']:.0f}",
    "btMedHigh": f"{100 * bt['share_events_medium_or_high']:.0f}",
    "btFatalMedHigh": f"{100 * bt['share_fatal_events_medium_or_high']:.0f}",
    "btNFatal": bt["n_fatal_events"],
    "btDaysMedHigh": f"{100 * bt['share_days_medium_or_high']:.1f}",
    "sensMaxChanged": max(s["changed"] for s in sens),
    "sensScenarios": len(sens) - 1,
    "sensTopMin": f"{min(s['scores'][s['top']] for s in sens):.2f}",
    "sensTopMax": f"{max(s['top_score'] for s in sens):.2f}",
}
for s in sens:
    if s["scenario"].startswith("rain-only"):
        m["sensRainOnlyChanged"] = s["changed"]
    if s["scenario"].startswith("LHASA-heavy"):
        m["sensLhasaChanged"] = s["changed"]
moc = [e for e in bt["events"] if e["station_name"] == "Mocoa"]
if moc:
    m["btMocoaRank"] = f"{moc[0]['pct_rank']:.2f}"
    m["btMocoaPant"] = f"{moc[0]['p_ant_mm']:.0f}"
    m["btMocoaPninety"] = f"{moc[0]['p90']:.0f}"
out = ROOT / "final_delivery" / "numbers.tex"
out.write_text(gold_tex + "".join(f"\\newcommand{{\\{k}}}{{{v}}}\n" for k, v in m.items()), encoding="utf-8")
print(out.read_text(encoding="utf-8")[-900:])
