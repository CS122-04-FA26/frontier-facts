"""Reusable analysis functions on the cleaned yearly table."""
import numpy as np
import pandas as pd

from .data import EMBER_TO_OWID, FUELS

MIN_YEARS = 7  # 2019-2025 is the common window; 10 would drop Brazil, South Africa, Turkey


def place(yearly: pd.DataFrame, area: str) -> pd.DataFrame:
    """Yearly rows for one area, indexed by Year, with derived columns."""
    p = yearly[yearly["Area"] == area].set_index("Year").sort_index().copy()
    named = p[FUELS].fillna(0).sum(axis=1)
    p["Other"] = (p["Total"] - named).clip(lower=0)
    return p


def shares(p: pd.DataFrame) -> pd.DataFrame:
    """Percent shares of total generation (clean, fossil, wind+solar, nuclear, coal)."""
    t = p["Total"]
    return pd.DataFrame({
        "clean": 100 * p["Clean"] / t,
        "fossil": 100 * p["Fossil"] / t,
        "windSolar": 100 * p["WindSolar"] / t,
        "nuclear": 100 * p["Nuclear"] / t,
        "coal": 100 * p["Coal"] / t,
    })


def demand_growth(p: pd.DataFrame, since: int | None = None) -> float | None:
    """Growth multiple of demand (last / first year), optionally from `since`."""
    d = p["Demand"].dropna()
    if since is not None:
        d = d[d.index >= since]
    if len(d) < 2 or d.iloc[0] <= 0:
        return None
    return float(d.iloc[-1] / d.iloc[0])


def eligible_countries(yearly: pd.DataFrame, min_years: int = MIN_YEARS) -> list[str]:
    """Countries with >= min_years complete total-generation years incl. the last year."""
    c = yearly[(yearly["Area type"] == "Country or economy") & yearly["Total"].notna()]
    last = c["Year"].max()
    counts = c.groupby("Area")["Year"].agg(["count", "max"])
    return sorted(counts[(counts["count"] >= min_years) & (counts["max"] == last)].index)


def rank(yearly: pd.DataFrame, countries: list[str], metric: str, n: int = 10) -> list[tuple[str, float]]:
    """Rank countries by a metric at their latest year.

    metric: 'total', 'clean', 'windSolar', 'nuclear', 'solarGrowth' (TWh gain since 2015).
    """
    out = []
    for a in countries:
        p = place(yearly, a)
        if metric == "total":
            v = p["Total"].iloc[-1]
        elif metric == "solarGrowth":
            if 2015 not in p.index:
                continue
            v = p["Solar"].iloc[-1] - p["Solar"].get(2015, np.nan)
        else:
            v = shares(p)[metric].iloc[-1]
        if pd.notna(v):
            out.append((a, float(v)))
    return sorted(out, key=lambda x: -x[1])[:n]


def owid_for(owid: pd.DataFrame, area: str) -> pd.DataFrame:
    """OWID rows for an Ember area name (empty frame if no match)."""
    name = EMBER_TO_OWID.get(area, area)
    name = {"United States": "United States"}.get(name, name)
    o = owid[owid["country"] == name].sort_values("year")
    return o[o["iso_code"].notna() | (name == "World")]


def scatter_table(owid: pd.DataFrame, countries: list[str], year: int) -> pd.DataFrame:
    """GDP per capita vs electricity per capita for one year (complete rows only)."""
    rows = []
    for a in countries:
        o = owid_for(owid, a)
        r = o[o["year"] == year]
        if r.empty:
            continue
        r = r.iloc[0]
        if pd.isna(r["gdp"]) or pd.isna(r["population"]) or pd.isna(r["electricity_demand_per_capita"]):
            continue
        rows.append({"name": a, "year": year, "gdpPerCapita": r["gdp"] / r["population"],
                     "electricityPerCapitaKWh": r["electricity_demand_per_capita"],
                     "population": r["population"]})
    return pd.DataFrame(rows)
