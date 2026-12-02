"""Load and clean the Ember monthly and OWID energy files."""
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
EMBER_CSV = ROOT / "data" / "raw" / "ember-monthly-electricity.csv"
OWID_CSV = ROOT / "data" / "raw" / "owid-energy-data.csv"

LAST_YEAR = 2025  # 2026 months are partial
FUELS = ["Coal", "Gas", "Nuclear", "Hydro", "Wind", "Solar", "Bioenergy"]
# Ember source name -> column name in the yearly table
SOURCES = {
    **{f: f for f in FUELS},
    "Total generation": "Total",
    "Clean": "Clean",
    "Fossil": "Fossil",
    "Wind and solar": "WindSolar",
    "Demand": "Demand",
}

# Ember country name -> OWID country name, where they differ
EMBER_TO_OWID = {
    "Viet Nam": "Vietnam",
    "Türkiye": "Turkey",
    "The Philippines": "Philippines",
    "Taiwan (China)": "Taiwan",
    "Bosnia Herzegovina": "Bosnia and Herzegovina",
    "Kosovo": "Kosovo",
}


def load_ember(path=EMBER_CSV) -> pd.DataFrame:
    """Return the raw Ember monthly long-format table."""
    if not Path(path).exists():
        raise FileNotFoundError("Download the CSV first. Steps are in data/README.md")
    return pd.read_csv(path, parse_dates=["Date"])


def clean_ember(df: pd.DataFrame) -> pd.DataFrame:
    """Build the yearly table: one row per (Area, Area type, Year).

    Rules (from the notebook): TWh only, years <= 2025, keep a place-year-source
    only when all 12 months are present, leave missing fuels empty (NaN).
    Columns: Coal..Bioenergy, Total, Clean, Fossil, WindSolar, Demand, Emissions.
    """
    d = df[df["Electricity source"].isin(SOURCES) & (df["Date"].dt.year <= LAST_YEAR)].copy()
    d["Year"] = d["Date"].dt.year
    keys = ["Area", "Area type", "Year", "Electricity source"]
    g = d.groupby(keys)
    yearly = g.agg(
        TWh=("Generation (TWh)", "sum"),
        months=("Date", "nunique"),
        Emissions=("Emissions (MtCO2e)", "sum"),
    ).reset_index()
    yearly = yearly[yearly["months"] == 12]
    yearly["col"] = yearly["Electricity source"].map(SOURCES)
    wide = yearly.pivot_table(index=["Area", "Area type", "Year"], columns="col", values="TWh")
    for col in set(SOURCES.values()):
        if col not in wide:
            wide[col] = np.nan
    # Emissions of the whole system = emissions on the Total generation row
    em = yearly[yearly["Electricity source"] == "Total generation"].set_index(
        ["Area", "Area type", "Year"]
    )["Emissions"]
    wide["Emissions"] = em
    return wide.reset_index()


def load_yearly(path=EMBER_CSV) -> pd.DataFrame:
    """Load Ember and return the cleaned yearly table."""
    return clean_ember(load_ember(path))


def load_owid(path=OWID_CSV) -> pd.DataFrame:
    """Return OWID energy data with the columns we use."""
    cols = ["country", "year", "iso_code", "population", "gdp", "energy_per_capita",
            "electricity_demand_per_capita"]
    return pd.read_csv(path, usecols=cols)
