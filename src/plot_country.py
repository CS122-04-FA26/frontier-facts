"""Plot one country's electricity story from the cleaned yearly data.

Usage (from the repo root, after downloading the data - see data/README.md):
    python src/plot_country.py France
    python src/plot_country.py "United States" --out us.png --show
    python src/plot_country.py --list
"""
import argparse
import sys

import matplotlib

from frontier_facts import analysis as an
from frontier_facts.data import FUELS, ROOT, load_yearly

COLORS = {"Coal": "#4a4540", "Gas": "#c4a15a", "Nuclear": "#1f6f6a", "Hydro": "#7d9a78",
          "Wind": "#3d7ea6", "Solar": "#e39b2b", "Bioenergy": "#8a6f4d", "Other": "#b9b4aa"}


def find_area(yearly, name: str) -> str:
    """Match a country name, ignoring case. Exit with suggestions if there is no match."""
    areas = sorted(yearly.loc[yearly["Total"].notna(), "Area"].unique())
    for area in areas:
        if area.lower() == name.lower():
            return area
    close = [a for a in areas if name.lower() in a.lower()]
    sys.exit(f"No data for {name!r}. " + (f"Did you mean: {', '.join(close)}" if close
                                          else "Run with --list to see the names."))


def plot(yearly, area: str):
    """Two panels: generation by fuel, and clean / wind-and-solar share."""
    import matplotlib.pyplot as plt

    p = an.place(yearly, area)
    s = an.shares(p)
    fig, (top, bottom) = plt.subplots(2, 1, figsize=(9, 8), sharex=True)
    fuels = [f for f in FUELS + ["Other"] if p[f].fillna(0).sum() > 0]
    top.stackplot(p.index, [p[f].fillna(0) for f in fuels], labels=fuels,
                  colors=[COLORS[f] for f in fuels])
    top.set_title(f"{area}: electricity generation by fuel")
    top.set_ylabel("Terawatt-hours per year")
    top.legend(loc="upper left", bbox_to_anchor=(1.01, 1), frameon=False)
    for column, label, color in [("clean", "Clean", "#1f6f6a"),
                                 ("windSolar", "Wind and solar", "#e39b2b")]:
        bottom.plot(p.index, s[column], marker="o", label=label, color=color)
    bottom.set_title("Share of generation")
    bottom.set_ylabel("Percent")
    bottom.set_ylim(0, 100)
    bottom.set_xticks(list(p.index)[:: max(1, len(p) // 8)])
    bottom.legend(frameon=False)
    fig.text(0.01, 0.01, "Source: Ember monthly electricity data. Complete years only.", fontsize=8)
    fig.tight_layout(rect=(0, 0.02, 1, 1))
    return fig


def main():
    parser = argparse.ArgumentParser(description="Plot one country's electricity data.")
    parser.add_argument("country", nargs="?", help='country name, e.g. "France" or "World"')
    parser.add_argument("--out", help="image file (default: data/processed/<country>.png)")
    parser.add_argument("--show", action="store_true", help="also open a plot window")
    parser.add_argument("--list", action="store_true", help="list available names")
    args = parser.parse_args()
    if not args.country and not args.list:
        parser.error("give a country name, or --list")
    if not args.show:
        matplotlib.use("Agg")

    yearly = load_yearly()
    if args.list:
        print("\n".join(sorted(yearly.loc[yearly["Total"].notna(), "Area"].unique())))
        return
    area = find_area(yearly, args.country)
    fig = plot(yearly, area)
    out = args.out or ROOT / "data" / "processed" / f"{area.lower().replace(' ', '-')}.png"
    if not args.out:
        out.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out, dpi=150)
    print(f"Saved {out}")
    if args.show:
        import matplotlib.pyplot as plt

        plt.show()


if __name__ == "__main__":
    main()
