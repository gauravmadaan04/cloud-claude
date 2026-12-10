# India States Playbook

**Proven in one state. Ready for all.**

An open-source, source-backed catalogue of policies that worked in one Indian state, the evidence behind them, what
they would mean if every state adopted them, and a step-by-step playbook to make that happen.

India's states have run some of the country's most successful experiments: Maharashtra's employment guarantee became
MGNREGA, Tamil Nadu's school meals became PM-POSHAN. Many more proven ideas still sit in one state. This project
collects them in one place with the data, so governments, journalists and citizens can act on them.

## What is on the site
| Page | What it does |
|---|---|
| **Playbook** | Every policy, filterable by sector, origin state, evidence grade, national status and cost. |
| **Policy pages** | What it is, results with sources, why it worked, who copied it, the national gap, a costed national estimate, implementation steps, KPIs, risks, caveats. Printable as a brief. |
| **Impact builder** | Pick policies, set how much of the origin effect carries over, and see national cost (₹ crore and % of GDP), reach and expected results. Shareable links and CSV export. |
| **States** | Tile map of all 36 states and UTs: what each started, what it copied, and its biggest opportunities. Full adoption matrix. |
| **Precedents** | State ideas that later became national schemes, and how long India waited. |
| **Method** | Evidence grades, how estimates are made, limits. |

## Principles
1. **Every number has a source.** Results carry an evidence grade (A causal study, B evaluation, C reported, ± contested)
   and a verification flag.
2. **Honest estimates.** National impact = reach × baseline × measured effect × a replication factor (50% by default,
   adjustable). The arithmetic is printed on every policy page. Costs are gross and dated.
3. **Failures too.** "Lesson" entries document famous policies that did not work or had serious side effects.
4. **Non-partisan.** Policies from governments of every party, judged by the same rules.

## Run locally
No build step, no dependencies. Node 18+ for the helper scripts.
```bash
node scripts/serve.mjs      # http://localhost:8080
node scripts/validate.mjs   # check data/ before committing
```

## Deploy to Vercel
1. Import the repository in Vercel.
2. If this folder sits inside a larger repository, set **Root Directory** to `states-playbook`.
3. Framework preset: **Other**. Leave the build command empty and the output directory as the default.

`vercel.json` adds security headers and caching. The site is plain static files, so GitHub Pages and Netlify work too.

After creating the public GitHub repository, set `REPO_URL` in `js/config.js` so "Suggest a correction" opens a
pre-filled GitHub issue.

## Data
| File | Contents |
|---|---|
| `data/policies.json` | The policies (schema: `data/schema/policy.schema.json`) |
| `data/precedents.json` | State-to-national precedents |
| `data/context.json` | National reference figures: gaps between states, GDP and spending |
| `data/states.json` | 28 states and 8 UTs with tile-map positions |

The site also exports `policies.csv` from the footer.

## Contributing
Corrections and new policies are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Ground rules:
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Licences
Code: [MIT](LICENSE). Data and text: [CC BY 4.0](LICENSE-DATA.md).

## Disclaimer
Independent project. Not affiliated with the Government of India, any state government, party or company. Estimates are
indicative; read the sources before relying on any figure.
