# Frontier Facts

**CS 122-04 · Fall 2026**  
Repo: [CS122-04-FA26/frontier-facts](https://github.com/CS122-04-FA26/frontier-facts)  
Live dashboard: https://frontier-facts.vercel.app

A positive, unified, and factual way to look at humanity's frontier technologies — the ones carrying us toward a world of abundance.

## Team

- Veer Saraf
- Lipi Makwana

## Datasets

Do not commit the data files. See [`data/README.md`](data/README.md).

1. **Ember Monthly Electricity Data** (main, ~515,000 rows)  
   https://ember-energy.org/data/monthly-electricity-data/
2. **Our World in Data Energy Dataset** (yearly energy, population, GDP)  
   https://github.com/owid/energy-data

## Run it

```bash
# 1. Python pipeline: download data (see data/README.md), then export JSON for the dashboard
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
PYTHONPATH=src .venv/bin/python -m frontier_facts.export
PYTHONPATH=src .venv/bin/python -m pytest tests

# 2. Dashboard (Next.js, styled after Plentium)
cd dashboard && npm install && npm run dev   # http://localhost:3000
```

- `src/frontier_facts/` — loading, cleaning, analysis, and the JSON export
- `dashboard/` — interactive dashboard (country picker, fuel mix, clean share, energy vs. GDP, leaderboards)

## Notebooks

- `notebooks/Final_Project.ipynb` — final cleaned yearly numbers, charts, and answer
- `notebooks/Project_Assignment_02.ipynb` — progress report from October (written for Ember's old file format, so it does not re-run on the current download)

Plot one country:

```bash
.venv/bin/python src/plot_country.py France
```

Download the data before re-running the notebook. See [`data/README.md`](data/README.md).

## Project structure

```
README.md
PROJECT_PROPOSAL.md
data/          # download instructions only
notebooks/     # analysis
src/           # Python pipeline (data, analysis, export)
dashboard/     # Next.js dashboard
tests/
.gitignore
requirements.txt
```
