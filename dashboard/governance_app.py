"""Governance Dashboard (localhost:8050) — Workshop #4.

Audience: Data Steward — data quality, metadata and governance (User Story US-06).
Data Source: Exclusively `datalake_gold/governance_*.parquet` via `pd.read_parquet()`.
"""

from __future__ import annotations

import dash
from dash import Input, Output, dash_table, dcc, html
import dash_bootstrap_components as dbc
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go

from utils import (
    PALETTE,
    TOPIC_COLORS,
    TOPIC_LABELS,
    build_footer,
    build_header,
    load_latest_gold,
    style_figure,
)

app = dash.Dash(
    __name__,
    external_stylesheets=[dbc.themes.FLATLY],
    title="Governance Dashboard · Landslide Monitoring Colombia",
)


def _kpi_card(title: str, value: str, subtitle: str, accent: str) -> dbc.Col:
    return dbc.Col(
        dbc.Card(
            dbc.CardBody(
                [
                    html.Div(title, className="text-muted text-uppercase small fw-semibold mb-1"),
                    html.H3(value, className="fw-bold mb-1", style={"color": accent}),
                    html.Div(subtitle, className="text-muted small"),
                ]
            ),
            style={
                "borderTop": f"4px solid {accent}",
                "borderRadius": "0.5rem",
            },
            className="shadow-sm h-100",
        ),
        xl=3,
        md=6,
        sm=12,
        className="mb-3",
    )


def _empty_figure(title: str, message: str, source_note: str) -> go.Figure:
    fig = go.Figure()
    fig.add_annotation(
        text=message,
        xref="paper",
        yref="paper",
        x=0.5,
        y=0.5,
        showarrow=False,
        font=dict(size=12, color=PALETTE["slate"]),
    )
    return style_figure(fig, title=title, source_note=source_note, show_legend=False)


def _build_layout() -> dbc.Container:
    df, fname, updated = load_latest_gold("governance")
    topics = sorted(df["topic"].dropna().unique().tolist())
    topic_options = [{"label": "All Sources / Topics", "value": "ALL"}] + [
        {"label": f"{TOPIC_LABELS.get(t, t)} ({t})", "value": t} for t in topics
    ]

    return dbc.Container(
        [
            dcc.Interval(id="gov-auto-refresh", interval=60_000, n_intervals=0),
            html.Div(
                id="gov-header-container",
                children=build_header(
                    dashboard_title="Data Governance & Quality Observatory",
                    topic_angle="Rainfall-Triggered Landslide Risk Monitoring in Colombia (Medallion Gold Layer · US-06)",
                    audience_badge="DATA STEWARD · PORT 8050",
                    last_updated=updated,
                    source_file=fname,
                    refresh_button_id="gov-refresh-btn",
                ),
            ),
            # Filter bar
            dbc.Card(
                dbc.CardBody(
                    dbc.Row(
                        [
                            dbc.Col(
                                [
                                    html.Label(
                                        "Filter by Pipeline Topic / Source:",
                                        className="fw-semibold small mb-1",
                                    ),
                                    dcc.Dropdown(
                                        id="gov-topic-filter",
                                        options=topic_options,
                                        value="ALL",
                                        clearable=False,
                                    ),
                                ],
                                md=5,
                            ),
                            dbc.Col(
                                html.Div(
                                    [
                                        html.Span("Scope & Contract: ", className="fw-semibold small"),
                                        html.Span(
                                            "Audits completeness (null rates), uniqueness (key deduplication), "
                                            "validity (schema & physical bounds), accuracy (IQR/Z-score outliers), "
                                            "and timeliness (ingestion compliance & freshness).",
                                            className="text-muted small",
                                        ),
                                    ],
                                    className="mt-2 mt-md-4",
                                ),
                                md=7,
                            ),
                        ],
                        align="center",
                    )
                ),
                className="shadow-sm mb-3 border-0",
            ),
            # Row 1: KPI Summary Cards
            dbc.Row(id="gov-kpi-cards"),
            # Row 2: Null Rate + Volume Over Time
            dbc.Row(
                [
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="gov-null-chart", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="gov-volume-chart", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                ]
            ),
            # Row 3: Outlier & Flag Rate + SLA / Ingestion & Freshness
            dbc.Row(
                [
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="gov-outlier-chart", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="gov-sla-chart", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                ]
            ),
            # Row 4: Data Quality Summary Table
            dbc.Card(
                dbc.CardBody(
                    [
                        html.H5(
                            "Data Quality Summary Table (KPIs vs. Governance Thresholds)",
                            className="fw-bold mb-1",
                            style={"color": PALETTE["primary"]},
                        ),
                        html.P(
                            "All governance KPIs computed in PySpark from the Silver layer and persisted in Gold Parquet.",
                            className="text-muted small mb-3",
                        ),
                        html.Div(id="gov-summary-table"),
                    ]
                ),
                className="shadow-sm border-0 mb-3",
            ),
            build_footer(),
        ],
        fluid=True,
        style={"backgroundColor": PALETTE["bg"], "minHeight": "100vh", "padding": "18px 24px"},
    )


app.layout = _build_layout


@app.callback(
    Output("gov-header-container", "children"),
    Output("gov-kpi-cards", "children"),
    Output("gov-null-chart", "figure"),
    Output("gov-volume-chart", "figure"),
    Output("gov-outlier-chart", "figure"),
    Output("gov-sla-chart", "figure"),
    Output("gov-summary-table", "children"),
    Input("gov-topic-filter", "value"),
    Input("gov-refresh-btn", "n_clicks"),
    Input("gov-auto-refresh", "n_intervals"),
)
def update_governance(selected_topic: str, _n_clicks: int, _n_intervals: int):
    df, fname, updated = load_latest_gold("governance")
    source_note = f"Source: Gold Layer Parquet ({fname}) · PySpark Governance Audit"

    header = build_header(
        dashboard_title="Data Governance & Quality Observatory",
        topic_angle="Rainfall-Triggered Landslide Risk Monitoring in Colombia (Medallion Gold Layer · US-06)",
        audience_badge="DATA STEWARD · PORT 8050",
        last_updated=updated,
        source_file=fname,
        refresh_button_id="gov-refresh-btn",
    )

    sub = df if selected_topic == "ALL" else df[df["topic"] == selected_topic]

    # --- 1. KPI Summary Cards ---
    total_rows = sub[sub["kpi"] == "volume_rows"]["value"].sum()
    n_files = sub[sub["kpi"] == "volume_bronze_files"]["value"].sum()

    null_df = sub[sub["kpi"] == "null_rate"]
    # Only the fields the pipeline uses (Gold gives them a threshold); informative catalog columns such
    # as storm_name or photo_link are 100% empty by nature and would exaggerate the problem.
    used_nulls = null_df[null_df["status"] != "MONITOR"] if "status" in null_df else null_df
    avg_null = used_nulls["value"].mean() if not used_nulls.empty else 0.0
    worst = used_nulls.sort_values("value").iloc[-1] if not used_nulls.empty else None
    n_alerts = int((sub["status"] == "ALERT").sum()) if "status" in sub else 0

    dup_before = sub[sub["kpi"] == "duplicate_rate_before"]["value"].mean()
    dup_after = sub[sub["kpi"] == "duplicate_rate_after"]["value"].mean()
    dup_before = 0.0 if pd.isna(dup_before) else dup_before
    dup_after = 0.0 if pd.isna(dup_after) else dup_after

    comp_df = sub[sub["kpi"] == "schema_compliance_rate"]
    schema_comp = comp_df["value"].mean() if not comp_df.empty else 100.0

    cards = [
        _kpi_card(
            "Total Silver Records",
            f"{int(total_rows):,}",
            f"Across {int(n_files):,} ingested Bronze files",
            PALETTE["blue"],
        ),
        _kpi_card(
            "Mean Null Rate (Fields in Use)",
            f"{avg_null:.2f} %",
            (f"Worst: {worst.topic}.{worst.field} {worst.value:.1f} %" if worst is not None else "—")
            + f" · {n_alerts} KPI(s) in alert",
            PALETTE["amber"] if avg_null > 5 else PALETTE["teal"],
        ),
        _kpi_card(
            "Duplicate Rate (Before → After)",
            f"{dup_before:.1f}% → {dup_after:.1f}%",
            "Deduplicated on natural keys in Gold",
            PALETTE["teal"] if dup_after == 0 else PALETTE["red"],
        ),
        _kpi_card(
            "Schema Compliance Rate",
            f"{schema_comp:.1f} %",
            "Required non-null & physical range checks",
            PALETTE["teal"] if schema_comp >= 99 else PALETTE["red"],
        ),
    ]

    # --- 2. Null Rate Horizontal Bar Chart (ordered by severity) ---
    null_plot = null_df[null_df["value"] > 0].copy()
    if null_plot.empty:
        null_plot = null_df.copy()
    null_plot["label"] = null_plot["topic"] + " · " + null_plot["field"].fillna("unknown")
    null_plot = null_plot.sort_values("value", ascending=True).tail(15)
    null_plot["Threshold status"] = null_plot["status"].map(
        {"OK": "Field in use — within threshold", "ALERT": "Field in use — above threshold",
         "MONITOR": "Informative field (not used by the pipeline)"})

    if not null_plot.empty:
        fig_null = px.bar(
            null_plot,
            x="value",
            y="label",
            color="Threshold status",
            orientation="h",
            text=null_plot["value"].map(lambda v: f"{v:.1f}%"),
            color_discrete_map={"Field in use — within threshold": PALETTE["teal"],
                                "Field in use — above threshold": PALETTE["red"],
                                "Informative field (not used by the pipeline)": PALETTE["slate"]},
            hover_data={"threshold_rule": True, "detail": True},
        )
        fig_null.update_traces(textposition="outside", cliponaxis=False)
        fig_null.update_xaxes(range=[0, max(112, null_plot["value"].max() * 1.15)])
        fig_null = style_figure(
            fig_null,
            title="Null Rate per Field Ordered by Severity (Top 15)",
            xaxis_title="Null / Empty Rate (%)",
            yaxis_title="Topic · Field",
            source_note=source_note,
        )
    else:
        fig_null = _empty_figure("Null Rate per Field", "No null records available.", source_note)

    # --- 3. Volume Over Time Chart ---
    vol_df = sub[sub["kpi"] == "volume_rows_per_ingestion_hour"].dropna(subset=["period"]).copy()
    if not vol_df.empty:
        vol_df["hour"] = pd.to_datetime(vol_df["period"])
        vol_df["Source"] = vol_df["topic"].map(TOPIC_LABELS)
        vol_df = vol_df.sort_values("hour")
        # Ingestion hours as ordered categories: the runs are days apart, so on a time axis
        # every bar would be a thin line.
        vol_df["hour_label"] = vol_df["hour"].dt.strftime("%b %d %H:00")
        fig_vol = px.bar(
            vol_df,
            x="hour_label",
            y="value",
            color="Source",
            barmode="group",
            log_y=True,
            hover_data={"detail": True, "hour_label": False},
            color_discrete_map={TOPIC_LABELS[k]: v for k, v in TOPIC_COLORS.items()},
            category_orders={"hour_label": list(dict.fromkeys(vol_df["hour_label"]))},
        )
        fig_vol.update_xaxes(type="category", tickangle=-35)
        fig_vol = style_figure(
            fig_vol,
            title="Records Ingested per Hour and Source (Bronze extraction time)",
            xaxis_title="Ingestion hour (UTC)",
            yaxis_title="Records (log scale)",
            source_note=source_note,
        )
        fig_vol.update_layout(margin=dict(b=115))
        fig_vol.layout.annotations[-1].update(y=-0.52)   # source note below the angled hour labels
    else:
        fig_vol = _empty_figure("Volume Over Time", "No ingestion volume rows found.", source_note)

    # --- 4. Outlier & Quality Flag Rate Chart ---
    out_df = sub[sub["kpi"].isin(["outlier_rate", "flag_rate"])].copy()
    if not out_df.empty:
        out_df["metric_type"] = out_df["kpi"].map(
            {"outlier_rate": "Statistical Outlier (IQR / Z-score)", "flag_rate": "Domain Quality Flag"}
        )
        out_df["label"] = out_df["topic"] + " · " + out_df["field"].fillna("")
        out_df = out_df.sort_values("value", ascending=True)
        fig_out = px.bar(
            out_df,
            x="value",
            y="label",
            color="metric_type",
            orientation="h",
            text=out_df["value"].map(lambda v: f"{v:.1f}%"),
            color_discrete_map={
                "Statistical Outlier (IQR / Z-score)": PALETTE["red"],
                "Domain Quality Flag": PALETTE["amber"],
            },
        )
        fig_out.add_vline(x=10, line_dash="dash", line_color=PALETTE["red"],
                          annotation_text="10% threshold", annotation_position="bottom right")
        fig_out.update_traces(textposition="outside", cliponaxis=False)
        fig_out.update_xaxes(range=[0, max(20, out_df["value"].max() * 1.18)])
        fig_out = style_figure(
            fig_out,
            title="Outlier Rates & Domain Quality Flag Rates per Field",
            xaxis_title="Affected Records (%)",
            yaxis_title="Topic · Flag Field",
            source_note=source_note,
        )
    else:
        fig_out = _empty_figure("Outlier Rate Chart", "No outlier metrics for selected filter.", source_note)

    # --- 5. Ingestion Compliance & Freshness Chart ---
    sla_df = sub[sub["kpi"].isin(["ingestion_compliance", "schema_compliance_rate"])].copy()
    if not sla_df.empty:
        sla_df["kpi_label"] = sla_df["kpi"].map(
            {
                "ingestion_compliance": "Ingestion Schedule Compliance (%)",
                "schema_compliance_rate": "Schema & Bounds Compliance (%)",
            }
        )
        sla_df.loc[sla_df["field"] == "last_24h", "kpi_label"] = "Ingestion Compliance, Last 24 h (%)"
        fig_sla = px.bar(
            sla_df,
            x="topic",
            y="value",
            color="kpi_label",
            barmode="group",
            text=sla_df["value"].map(lambda v: f"{v:.1f}%"),
            color_discrete_map={
                "Ingestion Schedule Compliance (%)": PALETTE["blue"],
                "Ingestion Compliance, Last 24 h (%)": PALETTE["sky"],
                "Schema & Bounds Compliance (%)": PALETTE["teal"],
            },
        )
        fig_sla.add_hline(
            y=90,
            line_dash="dash",
            line_color=PALETTE["red"],
            annotation_text="90% SLA Target",
            annotation_position="top right",
        )
        fig_sla.update_traces(textposition="outside", cliponaxis=False)
        fig_sla.update_yaxes(range=[0, 115])
        fig_sla = style_figure(
            fig_sla,
            title="Pipeline Ingestion & Schema Compliance by Source",
            xaxis_title="Data Source Topic",
            yaxis_title="Compliance Rate (%)",
            source_note=source_note,
        )
    else:
        fig_sla = _empty_figure("Compliance Chart", "No compliance rows available.", source_note)

    # --- 6. Data Quality Summary Table ---
    table_df = sub[sub["kpi"] != "volume_rows_per_ingestion_hour"].copy()
    # Thresholds and status are computed in the Gold layer (src/gold/transformations.py, THRESHOLDS)
    table_df["Threshold"] = table_df["threshold_rule"].fillna("monitor")
    table_df["Status"] = table_df["status"].map({"OK": "PASS", "ALERT": "ALERT", "MONITOR": "MONITOR"})
    table_df = table_df.sort_values("Status", key=lambda c: c.map({"ALERT": 0, "PASS": 1, "MONITOR": 2}))
    table_df["Field / Period"] = table_df["field"].fillna(table_df["period"]).fillna("—")
    table_df["Current Value"] = table_df.apply(
        lambda r: f"{r['value']:,.2f} {r['unit']}" if pd.notna(r["value"]) else "—", axis=1
    )
    table_df["Detail"] = table_df["detail"].fillna("—")

    display_cols = ["kpi", "topic", "Field / Period", "Current Value", "Threshold", "Status", "Detail"]
    rename_map = {"kpi": "Governance KPI", "topic": "Topic"}
    table_clean = table_df[display_cols].rename(columns=rename_map)

    summary_table = dash_table.DataTable(
        data=table_clean.to_dict("records"),
        columns=[{"name": c, "id": c} for c in table_clean.columns],
        page_size=12,
        sort_action="native",
        filter_action="native",
        style_table={"overflowX": "auto"},
        style_header={
            "backgroundColor": PALETTE["primary"],
            "color": "white",
            "fontWeight": "bold",
            "fontSize": "12px",
        },
        style_cell={
            "textAlign": "left",
            "padding": "8px 10px",
            "fontSize": "12px",
            "fontFamily": "Inter, Segoe UI, sans-serif",
            "whiteSpace": "normal",
            "height": "auto",
        },
        style_data_conditional=[
            {"if": {"filter_query": '{Status} = "PASS"'}, "backgroundColor": "#E8F6F1", "color": "#0B5345"},
            {"if": {"filter_query": '{Status} = "MONITOR"'}, "backgroundColor": "#F4F6F9", "color": "#5C6B73"},
            {"if": {"filter_query": '{Status} = "ALERT"'}, "backgroundColor": "#FDEDEC", "color": "#78281F"},
        ],
    )

    return header, cards, fig_null, fig_volume_fix(fig_vol), fig_out, fig_sla, summary_table


def fig_volume_fix(fig: go.Figure) -> go.Figure:
    return fig


if __name__ == "__main__":
    app.run(debug=False, host="0.0.0.0", port=8050)
