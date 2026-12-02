"""Write dashboard JSON: PYTHONPATH=src python -m frontier_facts.export"""
import json
import re
import shutil
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

from . import analysis as an
from .data import FUELS, ROOT, load_owid, load_yearly

OUT = ROOT / "dashboard" / "public" / "data"
ALL_FUELS = FUELS + ["Other"]


def slugify(name: str) -> str:
    """Lowercase ascii hyphenated slug."""
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def clean(values, digits):
    """Series/array -> list with NaN as None, rounded."""
    return [None if pd.isna(v) else round(float(v), digits) for v in values]


def ints(values):
    return [None if pd.isna(v) else int(v) for v in values]


def headline(p: pd.DataFrame, s: pd.DataFrame) -> dict:
    """First/latest summary numbers for one place."""
    def r(v, d=1):
        return None if pd.isna(v) else round(float(v), d)
    first, last = p.index[0], p.index[-1]
    t0, t1 = p["Total"].iloc[0], p["Total"].iloc[-1]
    return {
        "totalTWhLatest": r(t1, 2), "totalTWhFirst": r(t0, 2),
        "growthMultiple": r(t1 / t0, 2) if t0 > 0 else None,
        "cleanShareLatest": r(s["clean"].iloc[-1]), "cleanShareFirst": r(s["clean"].iloc[0]),
        "windSolarShareLatest": r(s["windSolar"].iloc[-1]), "windSolarShareFirst": r(s["windSolar"].iloc[0]),
        "coalShareLatest": r(s["coal"].iloc[-1]), "coalShareFirst": r(s["coal"].iloc[0]),
        "firstYear": int(first), "lastYear": int(last),
    }


def people_json(owid, area) -> dict:
    """Long-run population and per-person energy, electricity and GDP (OWID, 1990+)."""
    h = an.people_history(owid, area)
    return {
        "years": ints(h["year"]), "population": ints(h["population"]),
        "electricityPerCapitaKWh": clean(h["electricity_demand_per_capita"], 0),
        "primaryEnergyPerCapitaKWh": clean(h["energy_per_capita"], 0),
        "gdpPerCapita": clean(h["gdp_per_capita"], 0),
    }


def place_json(yearly, owid, area, display=None) -> dict:
    """Full per-place payload in the dashboard schema."""
    name = display or area
    p = an.place(yearly, area)
    s = an.shares(p)
    o = an.owid_for(owid, area)
    o = o[o["year"] >= int(p.index[0])]
    pop, gdp = o["population"], o["gdp"]
    return {
        "name": name, "slug": slugify(name),
        "years": [int(y) for y in p.index],
        "generation": {f: clean(p[f], 2) for f in ALL_FUELS},
        "totalTWh": clean(p["Total"], 2),
        "cleanShare": clean(s["clean"], 1),
        "fossilShare": clean(s["fossil"], 1),
        "windSolarShare": clean(s["windSolar"], 1),
        "nuclearShare": clean(s["nuclear"], 1),
        "demandTWh": clean(p["Demand"], 2),
        "emissionsMtCO2": clean(p["Emissions"], 1),
        "owid": {
            "years": ints(o["year"]),
            "population": ints(pop),
            "gdp": clean(gdp, 0),  # international $ (OWID, raw)
            "primaryEnergyPerCapitaKWh": clean(o["energy_per_capita"], 0),
            "electricityPerCapitaKWh": clean(o["electricity_demand_per_capita"], 0),
        },
        "people": people_json(owid, area),
        "headline": headline(p, s),
    }


def write(path: Path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, separators=(",", ":"), ensure_ascii=False))


def main():
    yearly, owid = load_yearly(), load_owid()
    countries = an.eligible_countries(yearly)
    shutil.rmtree(OUT / "countries", ignore_errors=True)

    index = []
    for a in countries:
        j = place_json(yearly, owid, a)
        write(OUT / "countries" / f"{j['slug']}.json", j)
        h = j["headline"]
        index.append({"name": j["name"], "slug": j["slug"], "latestYear": h["lastYear"],
                      "totalTWh": h["totalTWhLatest"], "cleanShare": h["cleanShare" "Latest"],
                      "windSolarShare": h["windSolarShareLatest"],
                      "fossilShare": j["fossilShare"][-1]})
    index.sort(key=lambda c: -c["totalTWh"])
    years = [min(c["latestYear"] for c in index), max(c["latestYear"] for c in index)]
    first = int(yearly[yearly["Area"].isin(countries)]["Year"].min())
    write(OUT / "index.json", {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "yearRange": [first, years[1]], "fuels": ALL_FUELS, "countries": index})

    world = place_json(yearly, owid, "World")
    write(OUT / "world.json", world)

    slug = {a: slugify(a) for a in countries}
    def top(metric):
        return [{"name": n, "slug": slug[n], "value": round(v, 1 if metric != "total" else 2)}
                for n, v in an.rank(yearly, countries, metric)]
    sc_year = 2022  # latest year with GDP coverage in OWID
    sc = an.scatter_table(owid, countries, sc_year)
    scatter = [{"name": r["name"], "slug": slug[r["name"]], "year": int(r["year"]),
                "gdpPerCapita": round(r["gdpPerCapita"]), "electricityPerCapitaKWh": round(r["electricityPerCapitaKWh"]),
                "population": int(r["population"])} for _, r in sc.iterrows()]
    def per_cap_leaders():
        rows = []
        for a in countries:
            h = an.people_history(owid, a).dropna(subset=["electricity_demand_per_capita"])
            if not h.empty:
                rows.append({"name": a, "slug": slug[a], "value": round(float(h["electricity_demand_per_capita"].iloc[-1]))})
        return sorted(rows, key=lambda r: -r["value"])[:10]
    wp = an.people_history(owid, "World").dropna(subset=["electricity_demand_per_capita"])
    people = an.population_by_clean_share(yearly, owid, countries)
    people["world"] = {
        "firstYear": int(wp["year"].iloc[0]), "lastYear": int(wp["year"].iloc[-1]),
        "populationFirst": int(wp["population"].iloc[0]), "populationLast": int(wp["population"].iloc[-1]),
        "electricityPerCapitaKWhFirst": round(float(wp["electricity_demand_per_capita"].iloc[0])),
        "electricityPerCapitaKWhLast": round(float(wp["electricity_demand_per_capita"].iloc[-1]))}
    people["topElectricityPerCapita"] = per_cap_leaders()
    write(OUT / "summary.json", {
        "people": people,
        "world": world["headline"],
        "leaders": {"cleanShare": top("clean"), "windSolarShare": top("windSolar"),
                    "nuclearShare": top("nuclear"), "solarGrowth": top("solarGrowth"),
                    "totalTWh": top("total")},
        "scatter": scatter})
    print(f"Exported {len(index)} countries + world to {OUT}")


if __name__ == "__main__":
    main()
