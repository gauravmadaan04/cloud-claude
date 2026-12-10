# Contributing

Thank you for helping. There are three ways to contribute, from quickest to most involved.

## 1. Report an error (5 minutes)
Open an issue with the **Data correction** template: which policy, which number, what it should be, and a link to the
source. Primary sources (government data, the study itself) are best.

## 2. Suggest a policy (15 minutes)
Open an issue with the **New policy** template. A policy belongs here if:
- one state (or a city in it) designed and ran it,
- it has measurable results we can link to, and
- India as a whole has not adopted it, or has adopted only part of it or a weaker version.

Failures are welcome too, as `"lesson": true` entries: what did not work teaches as much as what did.

## 3. Add or edit data (pull request)
1. Fork the repository and edit `data/policies.json` (or `precedents.json` / `context.json`).
   Copy an existing entry as a template. The fields are documented in `data/schema/policy.schema.json`.
2. Rules for every entry:
   - Every result has a `source` id that exists in the entry's `sources` list; every source has a working URL.
   - `"verified": true` only if you saw the number on the source page itself.
   - Choose the evidence grade honestly: `A` causal study, `B` evaluation or before-after with a comparison group,
     `C` reported administrative figures, `Mixed` contested.
   - The `impact` block is the national estimate. Put the arithmetic in `outcome_note` in plain words, state the year
     of every cost, and be conservative. Outcomes are at 100% of the origin effect; the site applies the replication
     factor.
   - Plain English. Short sentences. No adjectives doing the work of numbers.
3. Run the checks: `node scripts/validate.mjs` (no install needed; Node 18+).
4. Preview: `node scripts/serve.mjs` and open http://localhost:8080.
5. Open a pull request describing what changed and why. A maintainer checks the sources before merging.

## Code
Plain HTML, CSS and JavaScript modules, no build step and no dependencies. Keep it that way unless there is a strong
reason: it keeps the site fast on slow connections and easy for anyone to run.

- `index.html`: page shell. `js/app.js`: router and views. `js/charts.js`: SVG charts. `js/util.js`: helpers.
- Escape every data string with `esc()` before inserting it into HTML.
- Check accessibility: keyboard navigation, visible focus, labels on controls, text alternatives for charts.

## Translations
Translations into Hindi and other Indian languages are very welcome. Open an issue first so we can agree on how to
structure them.

By contributing you agree that your code is released under MIT and your data/text under CC BY 4.0.
