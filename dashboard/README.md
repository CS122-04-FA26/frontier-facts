# Frontier Facts dashboard

Static Next.js 14 (App Router) site: landing page, interactive electricity dashboard, and About. Styling and components are reused from the author's earlier project, Plentium. Charts use Recharts, data is fetched with SWR.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

The site reads only static JSON from `public/data/` (`index.json`, `world.json`, `summary.json`, `countries/<slug>.json`). There are no API routes or tokens.

## Regenerate the data

From the repo root (see the root README and `data/README.md` for downloading the raw datasets):

```bash
PYTHONPATH=src python -m frontier_facts.export
```

This rewrites `dashboard/public/data/`.

## Deploy

Import the repo on Vercel and set the **Root Directory** to `dashboard`. Commit the generated `public/data/` files so the build is self-contained.

## Pages

- `/` hero, live world headline numbers, about and sources
- `/dashboard` country picker (deep link: `?country=<slug>`, also `tab` and `compare`), stat tiles, generation mix, share lines, demand, prosperity scatter, compare mode, leaderboards
- `/about` methodology, sources, team
