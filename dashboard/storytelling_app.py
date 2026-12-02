"""Storytelling Dashboard (localhost:8051) — Workshop #4.

Audience: Functional user — UNGRD risk-management officer (User Stories US-01 to US-04).
Data Source: Exclusively `datalake_gold/storytelling_*.parquet` via `pd.read_parquet()`.
"""

from __future__ import annotations

import dash
from dash import Input, Output, dcc, html
import dash_bootstrap_components as dbc
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go

from utils import (
    PALETTE,
    RISK_COLORS,
    build_footer,
    build_header,
    load_latest_gold,
    style_figure,
)

app = dash.Dash(
    __name__,
    external_stylesheets=[dbc.themes.FLATLY],
    title="Landslide Risk Storytelling · Colombia UNGRD",
)


def _extract_station_table(df: pd.DataFrame) -> pd.DataFrame:
    """Pivots `station_risk` rows into one wide row per Andean monitoring point."""
    sr = df[df["section"] == "station_risk"].copy()
    if sr.empty:
        return pd.DataFrame()
    piv = sr.pivot_table(
        index=["entity", "department", "latitude", "longitude", "period"],
        columns="metric",
        values="value",
        aggfunc="first",
    ).reset_index()
    levels = (
        sr[sr["metric"] == "score"][["entity", "text"]]
        .drop_duplicates("entity")
        .rename(columns={"text": "risk_level"})
    )
    piv = piv.merge(levels, on="entity", how="left")
    return piv.sort_values("score", ascending=False)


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
    df, fname, updated = load_latest_gold("storytelling")
    st_df = _extract_station_table(df)

    departments = sorted(st_df["department"].dropna().unique().tolist()) if not st_df.empty else []
    stations = st_df["entity"].tolist() if not st_df.empty else []

    return dbc.Container(
        [
            html.Div(
                id="story-header-container",
                children=build_header(
                    dashboard_title="Andean Landslide Risk Monitor — Colombia",
                    topic_angle="Operational Decision Support for UNGRD Risk-Management Officers: Current Rainfall vs. 10-Year Climatology & Historical Landslides",
                    audience_badge="FUNCTIONAL USER · UNGRD RISK OFFICER · PORT 8051",
                    last_updated=updated,
                    source_file=fname,
                    refresh_button_id="story-refresh-btn",
                ),
            ),
            # Narrative Summary Card (Key Insight for Functional User)
            dbc.Card(
                dbc.CardBody(
                    dbc.Row(
                        [
                            dbc.Col(
                                [
                                    dbc.Badge(
                                        "KEY OPERATIONAL INSIGHT (US-01)",
                                        color="warning",
                                        className="mb-2 fw-bold",
                                        style={"color": "#1E293B"},
                                    ),
                                    html.H5(
                                        "Current Situation Summary",
                                        className="fw-bold mb-1",
                                        style={"color": PALETTE["primary"]},
                                    ),
                                    html.P(
                                        id="story-narrative-text",
                                        className="mb-1 fs-5",
                                        style={"color": "#1E293B"},
                                    ),
                                    html.P(
                                        id="story-narrative-detail",
                                        className="mb-0 small text-muted",
                                    ),
                                ],
                                md=12,
                            )
                        ]
                    )
                ),
                style={
                    "borderLeft": f"6px solid {PALETTE['amber']}",
                    "backgroundColor": "#FFFDF7",
                },
                className="shadow-sm mb-3 rounded-3",
            ),
            # Interactive Controls
            dbc.Card(
                dbc.CardBody(
                    dbc.Row(
                        [
                            dbc.Col(
                                [
                                    html.Label("Department:", className="fw-semibold small mb-1"),
                                    dcc.Dropdown(
                                        id="story-dept-filter",
                                        options=[{"label": "All Departments", "value": "ALL"}]
                                        + [{"label": d, "value": d} for d in departments],
                                        value="ALL",
                                        clearable=False,
                                    ),
                                ],
                                md=4,
                            ),
                            dbc.Col(
                                [
                                    html.Label("Alert Level:", className="fw-semibold small mb-1"),
                                    dcc.Dropdown(
                                        id="story-risk-filter",
                                        options=[
                                            {"label": "All Alert Levels", "value": "ALL"},
                                            {"label": "LOW (Green · < 0.40)", "value": "LOW"},
                                            {"label": "MEDIUM (Amber · 0.40–0.69)", "value": "MEDIUM"},
                                            {"label": "HIGH (Red · >= 0.70)", "value": "HIGH"},
                                        ],
                                        value="ALL",
                                        clearable=False,
                                    ),
                                ],
                                md=4,
                            ),
                            dbc.Col(
                                [
                                    html.Label(
                                        "Focus Station (Rainfall Timeline):",
                                        className="fw-semibold small mb-1",
                                    ),
                                    dcc.Dropdown(
                                        id="story-station-filter",
                                        options=[{"label": s, "value": s} for s in stations],
                                        value=stations[0] if stations else None,
                                        clearable=False,
                                    ),
                                ],
                                md=4,
                            ),
                        ]
                    )
                ),
                className="shadow-sm mb-3 border-0",
            ),
            # Row 1: Risk Level Donut Chart + Interactive Spatial Map
            dbc.Row(
                [
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-risk-donut", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=4,
                        md=12,
                        className="mb-3",
                    ),
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-risk-map", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=8,
                        md=12,
                        className="mb-3",
                    ),
                ]
            ),
            # Row 1b: Landslide risk over time (one line per city, one point per forecast run)
            dbc.Row(
                dbc.Col(
                    dbc.Card(
                        dbc.CardBody(dcc.Graph(id="story-risk-trend", config={"displayModeBar": "hover", "displaylogo": False})),
                        className="shadow-sm border-0",
                    ),
                    className="mb-3",
                )
            ),
            # Row 2: Hourly Rainfall Trend + Daily Rainfall vs Historical P90
            dbc.Row(
                [
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-hourly-trend", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-daily-history", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                ]
            ),
            # Row 3: Multi-Source Comparison (API vs Scraping vs Catalog) + Top Keywords by Severity
            dbc.Row(
                [
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-source-comparison", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-keywords-bar", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=6,
                        md=12,
                        className="mb-3",
                    ),
                ]
            ),
            # Row 4: Historical Landslide Volume Activity Over Time + Trigger Breakdown
            dbc.Row(
                [
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-volume-activity", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=7,
                        md=12,
                        className="mb-3",
                    ),
                    dbc.Col(
                        dbc.Card(
                            dbc.CardBody(dcc.Graph(id="story-trigger-chart", config={"displayModeBar": "hover", "displaylogo": False})),
                            className="shadow-sm border-0 h-100",
                        ),
                        lg=5,
                        md=12,
                        className="mb-3",
                    ),
                ]
            ),
            build_footer(),
        ],
        fluid=True,
        style={"backgroundColor": PALETTE["bg"], "minHeight": "100vh", "padding": "18px 24px"},
    )


app.layout = _build_layout


@app.callback(
    Output("story-header-container", "children"),
    Output("story-narrative-text", "children"),
    Output("story-narrative-detail", "children"),
    Output("story-risk-trend", "figure"),
    Output("story-risk-donut", "figure"),
    Output("story-risk-map", "figure"),
    Output("story-hourly-trend", "figure"),
    Output("story-daily-history", "figure"),
    Output("story-source-comparison", "figure"),
    Output("story-keywords-bar", "figure"),
    Output("story-volume-activity", "figure"),
    Output("story-trigger-chart", "figure"),
    Input("story-dept-filter", "value"),
    Input("story-risk-filter", "value"),
    Input("story-station-filter", "value"),
    Input("story-refresh-btn", "n_clicks"),
)
def update_storytelling(dept: str, risk_lvl: str, focus_station: str, _n_clicks: int):
    df, fname, updated = load_latest_gold("storytelling")
    source_note = f"Source: Gold Layer Parquet ({fname}) · Open-Meteo, NASA LHASA & NASA GLC"

    header = build_header(
        dashboard_title="Andean Landslide Risk Monitor — Colombia",
        topic_angle="Operational Decision Support for UNGRD Risk-Management Officers: Current Rainfall vs. 10-Year Climatology & Historical Landslides",
        audience_badge="FUNCTIONAL USER · UNGRD RISK OFFICER · PORT 8051",
        last_updated=updated,
        source_file=fname,
        refresh_button_id="story-refresh-btn",
    )

    st_df = _extract_station_table(df)
    if dept != "ALL" and not st_df.empty:
        st_df = st_df[st_df["department"] == dept]
    if risk_lvl != "ALL" and not st_df.empty:
        st_df = st_df[st_df["risk_level"] == risk_lvl]

    active_stations = st_df["entity"].tolist() if not st_df.empty else []
    if focus_station not in active_stations and active_stations:
        focus_station = active_stations[0]

    # --- 1. Narrative Summary Card: plain language first (functional user), technical detail second ---
    narr_rows = df[df["section"] == "narrative"].set_index("entity")["text"]
    narrative = narr_rows.get("plain_summary", narr_rows.get("key_insight", "No narrative insight available."))
    detail = narr_rows.get("key_insight", "")
    if not st_df.empty and (dept != "ALL" or risk_lvl != "ALL"):
        top_row = st_df.iloc[0]
        detail = (
            f"In the current selection ({len(st_df)} cit{'y' if len(st_df) == 1 else 'ies'}), the highest risk is "
            f"{top_row['entity']} ({top_row['department']}): {top_row['risk_level'].lower()} risk, "
            f"{top_row['p24h_mm']:.0f} mm of rain expected in the next 24 h, "
            f"{int(top_row['events_30km'])} past landslides within 30 km."
        )
    elif st_df.empty:
        detail = "No city matches the selected department and alert level."

    # --- 1b. Risk over time (analogue of the sentiment trend) ---
    tr = df[(df["section"] == "risk_trend") & (df["metric"] == "score")].copy()
    if active_stations:
        tr = tr[tr["entity"].isin(active_stations)]
    if not tr.empty:
        tr["period"] = pd.to_datetime(tr["period"])
        tr = tr.sort_values("period")
        # Forecast runs as ordered categories: polls are irregular (hours, then a 10-day pause),
        # and a time axis would draw long straight lines across the days without data.
        tr["run"] = tr["period"].dt.strftime("%b %d %H:%M")
        run_order = list(dict.fromkeys(tr["run"]))
        fig_trend = px.line(
            tr, x="run", y="value", color="entity", markers=True,
            labels={"value": "Risk score", "run": "Forecast run (UTC)", "entity": "City"},
            hover_data={"text": True},
            category_orders={"run": run_order},
        )
        fig_trend.update_xaxes(type="category", tickangle=-35)
        fig_trend.add_hrect(y0=0.70, y1=1.0, fillcolor=RISK_COLORS["HIGH"], opacity=0.08, line_width=0)
        fig_trend.add_hrect(y0=0.40, y1=0.70, fillcolor=RISK_COLORS["MEDIUM"], opacity=0.10, line_width=0)
        fig_trend.add_hrect(y0=0.0, y1=0.40, fillcolor=RISK_COLORS["LOW"], opacity=0.06, line_width=0)
        fig_trend.add_hline(y=0.40, line_dash="dot", line_color=RISK_COLORS["MEDIUM"],
                            annotation_text="Medium risk from 0.40", annotation_position="top left")
        fig_trend.add_hline(y=0.70, line_dash="dot", line_color=RISK_COLORS["HIGH"],
                            annotation_text="High risk from 0.70", annotation_position="top left")
        fig_trend.update_yaxes(range=[0, 1])
        fig_trend = style_figure(
            fig_trend,
            title="How the Landslide Risk Has Changed with Each Forecast Update (US-01)",
            xaxis_title="Forecast run (UTC)",
            yaxis_title="Risk score (0 = none, 1 = maximum)",
            source_note=source_note,
            height=440,
        )
        fig_trend.update_layout(margin=dict(b=120))
        fig_trend.layout.annotations[-1].update(y=-0.45)   # source note below the angled run labels
    else:
        fig_trend = _empty_figure("Risk over time", "No risk history in the Gold file.", source_note)

    # --- 2. Risk Level Distribution Donut Chart (Green=LOW, Amber=MEDIUM, Red=HIGH) ---
    if not st_df.empty:
        dist = (
            st_df["risk_level"]
            .value_counts()
            .reindex(["LOW", "MEDIUM", "HIGH"], fill_value=0)
            .reset_index()
        )
        dist.columns = ["Risk Level", "Stations"]
        fig_donut = px.pie(
            dist,
            names="Risk Level",
            values="Stations",
            hole=0.52,
            color="Risk Level",
            color_discrete_map=RISK_COLORS,
        )
        fig_donut.update_traces(textinfo="label+value+percent", textposition="outside")
        fig_donut = style_figure(
            fig_donut,
            title="Alert Level Distribution Across Monitoring Points (US-01)",
            source_note=source_note,
        )
    else:
        fig_donut = _empty_figure("Alert Level Distribution", "No stations in current filter.", source_note)

    # --- 3. Interactive Map of Monitoring Points + Historical Landslides within 30 km ---
    if not st_df.empty:
        fig_map = px.scatter_map(
            st_df,
            lat="latitude",
            lon="longitude",
            color="risk_level",
            size="score",
            size_max=22,
            hover_name="entity",
            hover_data={
                "department": True,
                "score": ":.2f",
                "p24h_mm": ":.1f",
                "p_ant_mm": ":.1f",
                "h_lhasa": ":.2f",
                "events_30km": True,
                "latitude": ":.3f",
                "longitude": ":.3f",
            },
            color_discrete_map=RISK_COLORS,
            # centred on the points shown, so every city (Pasto/Mocoa in the south too) is in view
            zoom=4.3 if len(st_df) > 1 else 7,
            center={"lat": float(st_df["latitude"].mean()), "lon": float(st_df["longitude"].mean())},
        )
        near = df[
            (df["section"] == "landslides_near_station")
            & (df["entity"].isin(active_stations))
        ].dropna(subset=["latitude", "longitude"])
        if not near.empty:
            fig_map.add_trace(
                go.Scattermap(
                    lat=near["latitude"],
                    lon=near["longitude"],
                    mode="markers",
                    marker=dict(size=6, color="#2C3E50", opacity=0.55),
                    name="Historical Landslides (<=30 km)",
                    text=near["period"].fillna("").astype(str) + " · " + near["text"].fillna("").astype(str),
                    hoverinfo="text",
                )
            )
        fig_map.update_layout(map_style="open-street-map")
        fig_map = style_figure(
            fig_map,
            title="Spatial Risk Map: Andean Monitoring Points & Nearby Landslides (US-01 / US-04)",
            source_note=source_note,
        )
    else:
        fig_map = _empty_figure("Spatial Risk Map", "No coordinates to display.", source_note)

    # --- 4. Hourly Rainfall Trend Line Chart (Observed vs Forecast) ---
    hr_df = df[(df["section"] == "hourly_rainfall") & (df["entity"] == focus_station)].copy()
    hr_df = hr_df.sort_values("period")
    if not hr_df.empty:
        hr_df["Series"] = hr_df["text"].str.capitalize()
        fig_hr = px.line(
            hr_df,
            x="period",
            y="value",
            color="Series",
            markers=True,
            color_discrete_map={"Observed": PALETTE["blue"], "Forecast": PALETTE["red"]},
        )
        fig_hr = style_figure(
            fig_hr,
            title=f"Hourly Rainfall Trend (Observed vs. Forecast) — {focus_station} (US-02)",
            xaxis_title="Timestamp (UTC)",
            yaxis_title="Precipitation (mm/h)",
            source_note=source_note,
        )
        fig_hr.update_layout(margin=dict(b=100))
        fig_hr.layout.annotations[-1].update(y=-0.34)
    else:
        fig_hr = _empty_figure("Hourly Rainfall Trend", "No hourly data for selected station.", source_note)

    # --- 5. Daily Rainfall vs Historical 90th Percentile ---
    daily_df = df[(df["section"] == "daily_rain_vs_history") & (df["entity"] == focus_station)].copy()
    daily_df = daily_df.sort_values("period")
    if not daily_df.empty:
        p90_txt = daily_df["text"].iloc[0] if "text" in daily_df.columns else ""
        p90_val = None
        if ":" in str(p90_txt):
            try:
                p90_val = float(str(p90_txt).split(":")[1].replace("mm", "").strip())
            except ValueError:
                p90_val = None

        daily_df["period"] = pd.to_datetime(daily_df["period"]).dt.strftime("%b %d")
        fig_daily = px.bar(
            daily_df,
            x="period",
            y="value",
            text=daily_df["value"].map(lambda v: f"{v:.1f} mm"),
            color_discrete_sequence=[PALETTE["sky"]],
        )
        fig_daily.update_traces(textposition="outside", cliponaxis=False, name="Daily Total (mm)")
        if p90_val is not None:
            fig_daily.add_hline(
                y=p90_val,
                line_dash="dash",
                line_color=PALETTE["red"],
                annotation_text=f"Historical Monthly P90 ({p90_val:.1f} mm/day)",
                annotation_position="top left",
            )
        fig_daily = style_figure(
            fig_daily,
            title=f"Daily Rainfall vs. 10-Year Historical P90 — {focus_station} (US-03)",
            xaxis_title="Date (UTC)",
            yaxis_title="Daily Precipitation (mm/day)",
            source_note=source_note,
            show_legend=False,
        )
    else:
        fig_daily = _empty_figure("Daily Rainfall vs. History", "No daily comparison data.", source_note)

    # --- 6. Source Comparison Chart (API Rainfall Ratio vs Scraping LHASA Hazard) ---
    comp_long = df[(df["section"] == "source_comparison") & (df["entity"].isin(active_stations))].rename(
        columns={"text": "Data Source Signal", "value": "Normalized Signal"})
    if not comp_long.empty:
        fig_src = px.bar(
            comp_long,
            x="entity",
            y="Normalized Signal",
            color="Data Source Signal",
            barmode="group",
            color_discrete_map={
                "Open-Meteo API (rainfall)": PALETTE["blue"],
                "NASA LHASA (web scraping)": PALETTE["purple"],
            },
        )
        fig_src.update_xaxes(tickangle=-30)
        fig_src.update_yaxes(range=[0, 1])
        fig_src = style_figure(
            fig_src,
            title="Do the Two Live Sources Agree? Rainfall API vs. NASA Hazard Map (US-01)",
            xaxis_title="City",
            yaxis_title="Danger signal (0 = none, 1 = maximum)",
            source_note=source_note,
        )
    else:
        fig_src = _empty_figure("Source Comparison", "No stations in active filter.", source_note)

    # --- 7. Top Keywords Horizontal Bar Chart Colored by Associated Severity ---
    kw_df = df[df["section"] == "top_keywords"].copy()
    if not kw_df.empty:
        kw_piv = kw_df.pivot_table(index="entity", columns="metric", values="value", aggfunc="first").reset_index()
        kw_piv = kw_piv.sort_values("freq", ascending=False).head(12).sort_values("freq", ascending=True)
        kw_piv["avg_fatalities"] = kw_piv["avg_fatalities"].fillna(0.0)
        sev = kw_df[kw_df["metric"] == "freq"].set_index("entity")["text"].str.extract(r"severity: (\w+)")[0]
        kw_piv["Severity"] = kw_piv["entity"].map(sev).map(
            {"low": "Low (< 3 deaths per event)", "medium": "Medium (3–10)", "high": "High (≥ 10)"})
        fig_kw = px.bar(
            kw_piv,
            x="freq",
            y="entity",
            orientation="h",
            color="Severity",
            text=kw_piv["freq"].map(lambda v: f"{int(v)}"),
            color_discrete_map={"Low (< 3 deaths per event)": RISK_COLORS["LOW"], "Medium (3–10)": RISK_COLORS["MEDIUM"],
                                "High (≥ 10)": RISK_COLORS["HIGH"]},
            hover_data={"avg_fatalities": ":.1f"},
            labels={"avg_fatalities": "Mean deaths per event", "freq": "Mentions", "entity": "Word"},
        )
        fig_kw.update_traces(textposition="outside", cliponaxis=False)
        fig_kw.update_yaxes(categoryorder="total ascending")   # keep frequency order across colours
        fig_kw = style_figure(
            fig_kw,
            title="Words Most Used to Describe Past Landslides, by How Deadly Those Events Were (US-04)",
            xaxis_title="Mentions in the landslide reports (count)",
            yaxis_title="Word",
            source_note=source_note,
            show_legend=True,
        )
    else:
        fig_kw = _empty_figure("Top Keywords", "No keyword aggregations found.", source_note)

    # --- 8. Volume Activity Chart (Historical Landslides per Year) ---
    yr_df = df[(df["section"] == "landslides_by_year") & (df["metric"] == "events")].copy()
    yr_df = yr_df.dropna(subset=["entity"]).sort_values("entity")
    if not yr_df.empty:
        fig_yr = px.bar(
            yr_df,
            x="entity",
            y="value",
            text=yr_df["value"].map(lambda v: f"{int(v)}"),
            color_discrete_sequence=[PALETTE["primary"]],
        )
        fig_yr.update_traces(textposition="outside", cliponaxis=False)
        fig_yr = style_figure(
            fig_yr,
            title="Historical Landslide Activity Over Time in Colombia (2007–2017 · US-04)",
            xaxis_title="Year",
            yaxis_title="Recorded Landslide Events (count)",
            source_note=source_note,
            show_legend=False,
        )
    else:
        fig_yr = _empty_figure("Historical Landslide Activity", "No yearly data available.", source_note)

    # --- 9. Landslides by Trigger ---
    mo_df = df[(df["section"] == "landslides_by_month") & (df["metric"] == "events")].copy()
    if not mo_df.empty:
        months = {f"{i:02d}": m for i, m in enumerate(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
                                                         "Sep", "Oct", "Nov", "Dec"], start=1)}
        mo_df = mo_df.set_index("entity").reindex(list(months)).fillna({"value": 0}).reset_index()
        mo_df["Month"] = mo_df["entity"].map(months)
        mo_df["Season"] = mo_df["entity"].isin(["04", "05", "10", "11", "12"]).map(
            {True: "Rainy seasons (Apr–May, Oct–Dec)", False: "Other months"})
        fig_tr = px.bar(
            mo_df, x="Month", y="value", color="Season", text=mo_df["value"].map(lambda v: f"{int(v)}"),
            color_discrete_map={"Rainy seasons (Apr–May, Oct–Dec)": PALETTE["blue"], "Other months": PALETTE["slate"]},
            category_orders={"Month": list(months.values())},
        )
        fig_tr.update_traces(textposition="outside", cliponaxis=False)
        fig_tr = style_figure(
            fig_tr,
            title="When in the Year Landslides Happen (2007–2017, US-04)",
            xaxis_title="Month",
            yaxis_title="Recorded landslides (count)",
            source_note=source_note,
        )
    else:
        fig_tr = _empty_figure("Landslides by month", "No monthly breakdown available.", source_note)

    return (
        header,
        narrative,
        detail,
        fig_trend,
        fig_donut,
        fig_map,
        fig_hr,
        fig_daily,
        fig_src,
        fig_kw,
        fig_yr,
        fig_tr,
    )


if __name__ == "__main__":
    app.run(debug=False, host="0.0.0.0", port=8051)
