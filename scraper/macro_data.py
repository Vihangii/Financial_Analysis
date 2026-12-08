"""Collect official Singapore economic indicators and interest-rate benchmarks."""

import json
import math
import re
from datetime import date, datetime, timezone
from urllib.request import Request, urlopen


SINGSTAT_API = "https://tablebuilder.singstat.gov.sg/api/table/tabledata/{}"
SINGSTAT_TABLE = "https://tablebuilder.singstat.gov.sg/table/TS/{}"
UNEMPLOYMENT_API = (
    "https://api-production.data.gov.sg/v2/public/api/datasets/"
    "d_b816a930bca0eb19fdf20fcbfcdd4c39/list-rows?page=1&pageSize=1000"
)
API_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    "Accept": "application/json",
}


def _fetch_json(url):
    request = Request(url, headers=API_HEADERS)
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def _number(value):
    if value is None:
        return None
    try:
        result = float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return None
    return result if math.isfinite(result) else None


def _parse_month(key):
    match = re.fullmatch(r"(\d{4})\s+([A-Za-z]{3})", str(key).strip())
    if not match:
        return None
    try:
        month = datetime.strptime(f"{match.group(1)} {match.group(2)}", "%Y %b").month
    except ValueError:
        return None
    return date(int(match.group(1)), month, 1), f"{match.group(1)} {match.group(2)}"


def _parse_quarter(key):
    match = re.fullmatch(r"(\d{4})\s+([1-4])Q", str(key).strip())
    if not match:
        return None
    year, quarter = int(match.group(1)), int(match.group(2))
    return date(year, (quarter - 1) * 3 + 1, 1), f"{year} Q{quarter}"


def _parse_dataset_quarter(key):
    match = re.fullmatch(r"(\d{4})([1-4])Q", str(key).strip())
    if not match:
        return None
    year, quarter = int(match.group(1)), int(match.group(2))
    return date(year, (quarter - 1) * 3 + 1, 1), f"{year} Q{quarter}"


def _series_points(columns, period_parser):
    points = []
    for column in columns:
        parsed_period = period_parser(column.get("key"))
        value = _number(column.get("value"))
        if parsed_period and value is not None:
            period_date, label = parsed_period
            points.append({"date": period_date, "period": label, "value": value})
    return sorted(points, key=lambda point: point["date"])


def _singstat_table(table_id):
    response = _fetch_json(SINGSTAT_API.format(table_id))
    data = response.get("Data")
    if not isinstance(data, dict) or not isinstance(data.get("row"), list):
        raise ValueError(f"SingStat returned an invalid response for {table_id}")
    return data


def _singstat_row(table, series_no):
    row = next(
        (item for item in table["row"] if str(item.get("seriesNo")) == str(series_no)),
        None,
    )
    if row is None:
        raise ValueError(f"Series {series_no} is missing from {table.get('title', 'table')}")
    return row


def _year_over_year(points):
    by_date = {point["date"]: point["value"] for point in points}
    growth = []
    for point in points:
        prior_date = date(point["date"].year - 1, point["date"].month, 1)
        prior = by_date.get(prior_date)
        if prior is not None and prior != 0:
            growth.append({
                "date": point["date"],
                "period": point["period"],
                "value": (point["value"] / prior - 1) * 100,
            })
    return growth


def _record(metric_id, category, name, points, frequency, source_name, source_url):
    if len(points) < 2:
        raise ValueError(f"Not enough observations for {name}")
    latest = points[-1]
    previous = points[-2]
    return {
        "metric_id": metric_id,
        "category": category,
        "name": name,
        "value": round(latest["value"], 4),
        "previous": round(previous["value"], 4),
        "unit": "%",
        "frequency": frequency.lower(),
        "period": latest["period"],
        "series": [
            {"period": point["period"], "value": round(point["value"], 4)}
            for point in points[-6:]
        ],
        "source_name": source_name,
        "source_url": source_url,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


def _indicator(table_id, metric_id, name, series_no, frequency, growth=False):
    table = _singstat_table(table_id)
    points = _series_points(
        _singstat_row(table, series_no).get("columns", []),
        _parse_quarter if frequency == "Quarterly" else _parse_month,
    )
    if growth:
        points = _year_over_year(points)
    return _record(
        metric_id,
        "indicator",
        name,
        points,
        frequency,
        f"SingStat - {table_id}",
        SINGSTAT_TABLE.format(table_id),
    )


def _unemployment_indicator():
    response = _fetch_json(UNEMPLOYMENT_API)
    rows = response.get("data", {}).get("rows")
    if not isinstance(rows, list):
        raise ValueError("data.gov.sg returned an invalid unemployment response")
    row = next(
        (item for item in rows if item.get("DataSeries") == "Total Unemployment Rate, (SA)"),
        None,
    )
    if row is None:
        raise ValueError("Total unemployment rate series is missing from data.gov.sg")
    columns = [
        {"key": key, "value": value}
        for key, value in row.items()
        if key != "DataSeries" and key != "vault_id"
    ]
    return _record(
        "unemployment_rate",
        "indicator",
        "Unemployment rate",
        _series_points(columns, _parse_dataset_quarter),
        "Quarterly",
        "MOM - data.gov.sg",
        UNEMPLOYMENT_API,
    )


def _rate(table, metric_id, name, series_no):
    row = next(
        (item for item in table["row"] if str(item.get("seriesNo")) == str(series_no)),
        None,
    )
    if row is None:
        raise ValueError(f"Rate series {series_no} is missing from SingStat table")
    points = _series_points(row.get("columns", []), _parse_month)
    return _record(
        metric_id,
        "rate",
        name,
        points,
        "Monthly",
        "SingStat - M700071",
        SINGSTAT_TABLE.format("M700071"),
    )


def collect_macro_data():
    """Return one latest-value row per official rate or economic indicator."""
    records = [
        _indicator("M014811", "gdp_yoy", "Real GDP growth (YoY)", "1", "Quarterly", growth=True),
        _indicator("M213751", "headline_cpi_yoy", "Headline CPI (YoY)", "1", "Monthly", growth=True),
        _indicator("M213891", "mas_core_inflation", "MAS core inflation", "1.2", "Monthly"),
        _unemployment_indicator(),
        _indicator("M355351", "industrial_production_yoy", "Industrial production (YoY)", "1", "Monthly", growth=True),
        _indicator("M451301", "nodx_yoy", "NODX (YoY)", "1", "Monthly", growth=True),
    ]

    rate_table = _singstat_table("M700071")
    records.extend([
        _rate(rate_table, "sora_overnight", "SORA (overnight)", "21"),
        _rate(rate_table, "sora_3m", "3M compounded SORA", "23"),
        _rate(rate_table, "t_bill_1y", "1-year Treasury bill yield", "18"),
        _rate(rate_table, "sgs_2y", "2Y SGS bond yield", "13"),
        _rate(rate_table, "sgs_5y", "5Y SGS bond yield", "10"),
        _rate(rate_table, "sgs_10y", "10Y SGS bond yield", "15"),
        _rate(rate_table, "sgs_15y", "15Y SGS bond yield", "19"),
        _rate(rate_table, "sgs_20y", "20Y SGS bond yield", "20"),
    ])
    return records
