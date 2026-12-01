"""Gold-layer tests (PySpark). Skipped when PySpark or Java are not installed."""

from datetime import datetime, timezone
import json
import shutil
from pathlib import Path

import pandas as pd
import pyarrow.parquet as pq
import pytest

pytest.importorskip("pyspark")
if shutil.which("java") is None:
    pytest.skip("Java is required by PySpark", allow_module_level=True)

from src.gold import transformations as gold  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
RUN = datetime(2026, 11, 30, 12, 0, 0, tzinfo=timezone.utc)


@pytest.fixture(scope="module")
def outputs(tmp_path_factory):
    out = tmp_path_factory.mktemp("gold")
    spark = gold.get_spark("gold-tests")
    try:
        frames = gold.read_silver(spark)
        g = gold.write_gold(gold.build_governance(spark, frames, RUN), "governance", RUN, out)
        s = gold.write_gold(gold.build_storytelling(spark, frames, RUN), "storytelling", RUN, out)
    finally:
        spark.stop()
    return pd.read_parquet(g), pd.read_parquet(s)


def latest_poll_label():
    polls = []
    for f in (ROOT / "datalake_silver" / "rainfall").glob("*.parquet"):
        polls += json.loads(pq.read_schema(f).metadata[b"bronze_source_files"])
    stamp = max(p.rsplit("_", 2)[-2] + p.rsplit("_", 2)[-1][:6] for p in polls)   # YYYYMMDDHHMMSS
    return f"{stamp[:4]}-{stamp[4:6]}-{stamp[6:8]} {stamp[8:10]}:{stamp[10:12]} UTC"


def test_times_are_utc_not_shifted(outputs):
    gov, story = outputs
    assert pd.Timestamp(gov.computed_at_utc.iloc[0]) == pd.Timestamp("2026-11-30 12:00:00")
    assert pd.Timestamp(story.computed_at_utc.iloc[0]) == pd.Timestamp("2026-11-30 12:00:00")
    # The label of the latest forecast poll must match the Bronze file stamp (no -5 h shift)
    assert story[story.section == "station_risk"].period.iloc[0] == latest_poll_label()


def test_governance_has_thresholds_and_status(outputs):
    gov, _ = outputs
    assert set(gov.status) <= {"OK", "ALERT", "MONITOR"}
    req = gov[(gov.kpi == "null_rate") & (gov.field == "precipitation_mm")]
    assert (req.threshold_rule == "<= 0").all() and (req.status == "OK").all()
    assert (gov.kpi == "volume_rows_per_ingestion_hour").any()


def test_storytelling_sections_for_the_dashboard(outputs):
    _, story = outputs
    for section in ["station_risk", "risk_trend", "risk_level_distribution", "source_comparison",
                    "top_keywords", "landslides_by_year", "landslides_by_month", "narrative"]:
        assert (story.section == section).any(), section
    trend = story[(story.section == "risk_trend") & (story.metric == "score")]
    assert trend.groupby("period").entity.nunique().eq(10).all()           # 10 points per poll
    assert set(story[story.section == "top_keywords"].text.str.extract(r"severity: (\w+)")[0]) <= {"low", "medium", "high"}
    assert (story[story.section == "narrative"].entity == "plain_summary").any()


def test_lhasa_listing_rows_do_not_count_as_station_nulls(outputs):
    gov, _ = outputs
    lh = gov[gov.topic == "lhasa_hazard"]
    # Listing-only scrapes (no raster values) are excluded from the station-level KPIs ...
    assert lh[(lh.kpi == "null_rate") & (lh.field == "station_name")].value.iloc[0] == 0.0
    assert "file_name" not in set(lh.field.dropna())
    # ... and reported instead as the share of scrapes that returned station hazard values
    cov = lh[lh.kpi == "lhasa_station_coverage"]
    assert len(cov) == 1 and 0.0 <= cov.value.iloc[0] <= 100.0
