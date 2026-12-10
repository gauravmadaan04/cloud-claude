# India States Playbook

**Good ideas from one state can help every Indian.**

An open-source, source-backed catalogue of policies that worked in one Indian state, the evidence behind them, what
they would mean if every state adopted them, how to pay for them without straining the budget, an open estimate of
the votes they could bring, and a step-by-step playbook to make that happen. It also lists proven ideas that no state
has tried yet. The aim: make doing the right thing the winning move for India's leaders.

India's states have run some of the country's most successful experiments: Maharashtra's employment guarantee
(1972) came three decades before the national rural jobs law. Many more proven ideas still sit in one state. This
project collects them in one place with the data, so governments, journalists and citizens can act on them.

It is written for everyone, including readers aged 60 and over: large type with a text-size control, plain words,
a proof meter instead of jargon, a "Listen" button on every idea, and pages that print as briefs.

## What is on the site
| Page | What it does |
|---|---|
| **Home** (`#/`) | An animated tile map shows each idea travelling from the state that started it to the states that copied it, the gap between India's best and worst states, topics, the easy wins, and lessons. |
| **All ideas** (`#/ideas`) | Search and topic filters; quick picks (easy wins, wins votes, pays for itself, felt within a year); "not yet in my state", origin, proof, all-India status, cost, budget strain and funding source. |
| **Idea pages** (`#/policy/<id>`) | "In one minute" summary with a Listen button, results with sources, what changes soon and later, why it worked, which states do it, "if all of India did this" with the arithmetic, **paying for it** (budget strain, new money needed, where the money can come from, how to start small), **why a leader would back it** (an estimate of the votes it could bring, with real seats it could tip in a chosen state; who feels it, how soon, post-poll and election evidence, what to watch out for), steps, numbers to track, risks, caveats, sources. Prints as a brief. |
| **New ideas** (`#/new`) | Ideas proven in trials in India or abroad that no Indian state runs at scale, with the same proof, money and vote estimates. |
| **For leaders** (`#/leaders`) | For chief ministers, ministers, MLAs and officials: the no-brainers (good proof, light on the budget, a real vote gain) with the seats they could tip in your state, the easy wins, the money that already exists (central schemes, Finance Commission grants, District Mineral Foundation, CSR and more, with sizes and rules), rules for spending without strain, the states' fiscal position, what the evidence says about policies and votes, and a first-year plan. |
| **Calculator** (`#/impact`) | Ready-made packages (easy wins, light on the budget and more) or your own picks; a slider for how well other states copy it; yearly cost (₹ crore, per Indian, share of all government spending), new money after existing funds, budget-strain mix, funding sources, the votes the package could bring, reach and expected results. Shareable links and CSV. |
| **My state** (`#/states`) | Choose a state: what it started, what it copied and the best ideas it could copy next, easy wins first. Full adoption matrix. |
| **Done before** (`#/precedents`) | State ideas that later became all-India schemes, and how long India waited. |
| **How we check** (`#/method`) | The proof meter, how estimates are made, limits. |

## Principles
1. **Every number has a source.** Each idea carries a proof meter (Strong proof = causal study, Good proof = evaluation,
   Some proof = reported figures, Disputed = studies disagree) and each result a verification flag. Every figure was
   re-checked against its source by an independent pass before publication.
2. **Honest estimates.** National impact = reach × baseline × measured effect × a replication factor (50% by default,
   adjustable). The arithmetic is printed on every policy page. Costs are gross and dated.
3. **Failures too.** "Lesson" entries document famous policies that did not work or had serious side effects.
4. **Money, honestly.** Each idea is rated by the *new* money all of India would need each year after funds that already
   exist: pays for itself, light (under ₹5,000 crore), moderate, or heavy (over ₹25,000 crore). Heavy ideas are called heavy.
5. **Votes, honestly.** Leaders need a reason to act, so each idea carries an open estimate of the votes it could bring:
   share of voters in families who benefit × the rise in support measured in careful studies of similar policies ×
   how clearly people credit the government, compared with real winning margins in recent state elections. It shows
   ranges and how many studies found a gain, and says plainly that it is an estimate, not a promise. Voters are counted
   by need, age, gender, work and place, never by caste or religion.
6. **Non-partisan.** Policies from governments of every party, judged by the same rules.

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
| `data/votes.json` | The vote model: rise in support by kind of policy (low, central, high) with the studies behind it, credit values, and winning margins of every seat in recent state elections |
| `data/new-ideas.json` | Proven ideas that no state runs at scale yet |
| `data/leaders.json` | Funding sources with sizes and rules, central schemes, the states' fiscal position, spending principles, evidence on policies and votes, voter group sizes |
| `data/states.json` | 28 states and 8 UTs with tile-map positions |
| `data/schema/policy.schema.json` | Field-by-field description of a policy entry |

The site also exports `policies.csv` from the footer.

[OPEN-CHECKS.md](OPEN-CHECKS.md) lists the points the research could not settle (dates, assumptions, sources that
could not be opened). It is regenerated with the data, and each item is a good first contribution.
[RESEARCH-LOG.md](RESEARCH-LOG.md) records how each group of entries was compiled: what was kept, dropped, regraded
or corrected, and why.

## Design
Self-hosted typefaces Anek Latin and Mukta (Ek Type, SIL Open Font Licence) in `fonts/`, chosen because they also cover
Devanagari for future Hindi pages. Colours: indigo, turmeric and kumkum red, with chart colours checked for colour-blind
readers. Dark mode follows the device setting. No external requests: no trackers, no CDNs.

## Contributing
Corrections and new policies are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Ground rules:
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Licences
Code: [MIT](LICENSE). Data and text: [CC BY 4.0](LICENSE-DATA.md).

## Disclaimer
Independent project. Not affiliated with the Government of India, any state government, party or company. Estimates are
indicative; read the sources before relying on any figure.
