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


# Common start year for growth: China and India have no earlier full years than 2016 and 2019
SOLAR_BASE_YEAR = 2019


def rank(yearly: pd.DataFrame, countries: list[str], metric: str, n: int = 10) -> list[tuple[str, float]]:
    """Rank countries by a metric at their latest year.

    metric: 'total', 'clean', 'windSolar', 'nuclear', 'solarGrowth' (TWh gain since SOLAR_BASE_YEAR).
    """
    out = []
    for a in countries:
        p = place(yearly, a)
        if metric == "total":
            v = p["Total"].iloc[-1]
        elif metric == "solarGrowth":
            if SOLAR_BASE_YEAR not in p.index:
                continue
            v = p["Solar"].iloc[-1] - p["Solar"].get(SOLAR_BASE_YEAR, np.nan)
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


PEOPLE_FROM = 1990  # long-run per-person history starts here (OWID)


def people_history(owid: pd.DataFrame, area: str, start: int = PEOPLE_FROM) -> pd.DataFrame:
    """Population and per-person energy/electricity/GDP since `start` (OWID)."""
    o = owid_for(owid, area)
    o = o[o["year"] >= start].copy()
    o["gdp_per_capita"] = o["gdp"] / o["population"]
    return o


def population_by_clean_share(yearly: pd.DataFrame, owid: pd.DataFrame, countries: list[str],
                              edges=(0, 20, 40, 60, 80, 101), year: int = 2025) -> dict:
    """How many people live in countries at each clean-electricity level."""
    world_pop = owid_for(owid, "World").set_index("year")["population"].get(year)
    rows = []
    for a in countries:
        s = shares(place(yearly, a))["clean"]
        o = owid_for(owid, a).set_index("year")["population"]
        if year in s.index and year in o.index and pd.notna(s[year]) and pd.notna(o[year]):
            rows.append((a, float(s[year]), float(o[year])))
    brackets = []
    for lo, hi in zip(edges[:-1], edges[1:]):
        inside = [r for r in rows if lo <= r[1] < hi]
        pop = sum(r[2] for r in inside)
        brackets.append({"min": lo, "max": min(hi, 100), "countries": len(inside),
                         "population": int(pop),
                         "shareOfWorld": round(100 * pop / world_pop, 1) if world_pop else None})
    covered = sum(r[2] for r in rows)
    return {"year": year, "worldPopulation": int(world_pop) if world_pop else None,
            "coveragePct": round(100 * covered / world_pop, 1) if world_pop else None,
            "brackets": brackets}
