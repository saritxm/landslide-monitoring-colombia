"""Parquet Writer with PyArrow Schema Enforcement and Lineage Metadata."""

from datetime import datetime, timezone
import json
import os
import logging
from pathlib import Path
from typing import Any, Dict, Optional
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

logger = logging.getLogger(__name__)

SILVER_DIR = Path("datalake_silver")


def write_dataframe_to_silver_parquet(
    df: pd.DataFrame,
    topic: str,
    output_dir: Optional[Path] = None,
    custom_metadata: Optional[Dict[str, Any]] = None,
    timestamp: Optional[datetime] = None,
) -> Path:
    """Writes a Pandas DataFrame to a Parquet file with timestamped naming and metadata.

    Filename format: {topic}_{YYYYMMDD_HHMMSS}.parquet

    Args:
        df: The DataFrame to persist.
        topic: Topic or entity name (e.g. 'rainfall', 'landslides', 'lhasa_hazard').
        output_dir: Target directory (defaults to datalake_silver).
        custom_metadata: Dict with metadata to embed in Parquet schema.
        timestamp: Timestamp for filename (defaults to current UTC).

    Returns:
        Path of written Parquet file.
    """
    # Workshop #3: one sub-folder per topic, so that each topic can be read as a single
    # folder with one consistent schema: spark.read.parquet("datalake_silver/<topic>/")
    dest_dir = (output_dir or SILVER_DIR) / topic
    dest_dir.mkdir(parents=True, exist_ok=True)

    ts = timestamp or datetime.now(timezone.utc)
    ts_str = ts.strftime("%Y%m%d_%H%M%S")
    filename = f"{topic}_{ts_str}.parquet"
    target_path = dest_dir / filename
    if target_path.exists():
        # Never silently overwrite an existing Silver file
        raise FileExistsError(f"Silver file already exists: {target_path}")

    # Convert DataFrame to PyArrow Table
    table = pa.Table.from_pandas(df, preserve_index=False)

    # Embed custom metadata
    meta = custom_metadata or {}
    meta["topic"] = topic
    meta["created_at_utc"] = ts.isoformat()
    meta["row_count"] = str(len(df))
    meta["column_count"] = str(len(df.columns))

    existing_meta = table.schema.metadata or {}
    new_meta = {**existing_meta, **{k.encode("utf-8"): str(v).encode("utf-8") for k, v in meta.items()}}
    table = table.replace_schema_metadata(new_meta)

    # Write Parquet with Snappy compression
    # Atomic write: a half-written file is never visible under the final name
    tmp_path = target_path.with_name(f"{target_path.name}.{os.getpid()}.tmp")   # unique per process
    pq.write_table(
        table,
        tmp_path,
        compression="snappy",
        version="2.6",
        # Workshop #3: Spark 3.5 cannot read nanosecond timestamps (TIMESTAMP(NANOS));
        # every source has at most second precision, so microseconds lose nothing.
        coerce_timestamps="us",
        allow_truncated_timestamps=True,
    )
    os.replace(tmp_path, target_path)
    logger.info("Persisted Silver Parquet file: %s (%d rows)", target_path, len(df))
    return target_path
