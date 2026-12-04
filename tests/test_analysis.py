"""Sanity checks on the real data. Run: PYTHONPATH=src .venv/bin/python -m pytest tests"""
import pandas as pd

from frontier_facts import analysis as an
from frontier_facts.data import load_yearly


def test_world_shares_sane():
    p = an.place(load_yearly(), "World")
    s = an.shares(p)
    assert 40 < s["clean"].iloc[-1] < 46
    assert p.index.max() == 2025
    assert (s["clean"] + s["fossil"]).between(98, 102).all()


def test_eligible_countries_exclude_regions():
    y = load_yearly()
    c = an.eligible_countries(y)
    assert "World" not in c and "ASEAN" not in c and "China" in c


def test_other_nonnegative():
    p = an.place(load_yearly(), "Germany")
    assert (p["Other"] >= 0).all()


def test_solar_growth_ranking_includes_large_late_reporters():
    y = load_yearly()
    names = [n for n, _ in an.rank(y, an.eligible_countries(y), "solarGrowth")]
    assert names[0] == "China" and "India" in names
