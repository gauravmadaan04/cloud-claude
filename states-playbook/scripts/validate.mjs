#!/usr/bin/env node
// Checks the data files before they are published. No dependencies.
// Usage: node scripts/validate.mjs      (exit code 1 if any error)
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = async (p) => JSON.parse(await readFile(`${root}${p}`, 'utf8'));

const SECTORS = ['Health', 'Education', 'Nutrition & Food', 'Women & Safety', 'Mobility', 'Agriculture', 'Water',
  'Energy & Climate', 'Governance', 'Urban & Sanitation', 'Disaster Resilience', 'Jobs & Livelihoods', 'Social Protection'];
const EVIDENCE = ['A', 'B', 'C', 'Mixed'];
const NATIONAL = ['none', 'partial', 'national-weaker'];
const SOURCE_TYPES = ['peer-reviewed', 'government', 'evaluation', 'news', 'other'];
const thisYear = new Date().getFullYear();

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isUrl = (v) => typeof v === 'string' && /^https?:\/\/[^\s]+$/.test(v);

const { states } = await read('data/states.json');
const names = [];
for (const s of states) {
  names.push([s.name.toLowerCase(), s.code]);
  for (const a of s.aliases || []) names.push([a.toLowerCase(), s.code]);
}
names.sort((a, b) => b[0].length - a[0].length);
const resolve = (t) => {
  const x = String(t || '').toLowerCase();
  for (const [n, c] of names) if (x.includes(n)) return c;
  return '';
};

/* policies.json */
const pol = await read('data/policies.json');
if (!pol.meta || !isStr(pol.meta.version) || !isStr(pol.meta.updated)) err('policies.meta', 'needs version and updated');
const ids = new Set();
for (const [i, p] of (pol.policies || []).entries()) {
  const at = `policy[${i}] ${p.id || '(no id)'}`;
  if (!isStr(p.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) err(at, 'id must be kebab-case');
  if (ids.has(p.id)) err(at, 'duplicate id');
  ids.add(p.id);
  for (const f of ['name', 'short', 'state', 'summary', 'evidence_note']) if (!isStr(p[f])) err(at, `missing ${f}`);
  if (!Number.isInteger(p.year) || p.year < 1900 || p.year > thisYear) err(at, `bad year ${p.year}`);
  if (!SECTORS.includes(p.sector)) err(at, `sector "${p.sector}" not in list`);
  if (!EVIDENCE.includes(p.evidence_level)) err(at, `evidence_level "${p.evidence_level}" not in ${EVIDENCE}`);
  if (!p.lesson && !NATIONAL.includes(p.national_status)) err(at, `national_status "${p.national_status}" not in ${NATIONAL}`);
  if (!resolve(p.state) && !p.state_code) err(at, `origin state "${p.state}" does not match data/states.json (add state_code)`);
  if (p.short && p.short.split(/\s+/).length > 16) warn(at, 'short is longer than 16 words');

  const srcIds = new Set();
  if (!Array.isArray(p.sources) || !p.sources.length) err(at, 'needs at least one source');
  for (const s of p.sources || []) {
    if (!isStr(s.id)) err(at, 'source without id');
    if (srcIds.has(s.id)) err(at, `duplicate source id ${s.id}`);
    srcIds.add(s.id);
    if (!isUrl(s.url)) err(at, `source ${s.id} has no valid URL`);
    if (!isStr(s.title)) err(at, `source ${s.id} has no title`);
    if (s.type && !SOURCE_TYPES.includes(s.type)) warn(at, `source ${s.id} type "${s.type}" not in ${SOURCE_TYPES}`);
  }
  const used = new Set();
  const ref = (sid, where) => {
    if (sid == null || sid === '') return;
    for (const one of String(sid).split(/[,\s]+/).filter(Boolean)) {
      used.add(one);
      if (!srcIds.has(one)) err(at, `${where} refers to missing source "${one}"`);
    }
  };
  if (!Array.isArray(p.results) || !p.results.length) err(at, 'needs at least one result');
  for (const [j, r] of (p.results || []).entries()) {
    if (!isStr(r.metric) || !isStr(String(r.value ?? ''))) err(at, `result ${j} needs metric and value`);
    if (!r.source) err(at, `result ${j} has no source`);
    ref(r.source, `result ${j}`);
  }
  ref(p.cost?.source, 'cost');
  if (p.hero) {
    if (!isStr(p.hero.value) || !isStr(p.hero.label)) err(at, 'hero needs value and label');
    else if (p.hero.value.length > 14) warn(at, `hero.value "${p.hero.value}" is long for a big number`);
    ref(p.hero.source, 'hero');
  } else warn(at, 'no hero (big-number headline)');
  if (p.name && p.name.length > 70) warn(at, `name is ${p.name.length} characters; aim for 60`);
  ref(p.impact?.reach_source, 'impact.reach_source');
  ref(p.scaling?.target_source, 'scaling.target_source');
  for (const r of p.replicated_in || []) {
    ref(r.source, `replicated_in ${r.state}`);
    if (!resolve(r.state) && !r.code) warn(at, `replicated_in state "${r.state}" not recognised`);
  }
  for (const s of srcIds) if (!used.has(s)) warn(at, `source ${s} is never cited`);
  const imp = p.impact;
  if (!p.lesson) {
    if (!imp) warn(at, 'no impact model');
    else {
      for (const f of ['reach', 'annual_cost_cr', 'outcome_value']) {
        if (imp[f] != null && !isNum(imp[f])) err(at, `impact.${f} must be a number or null`);
      }
      if (imp.outcome_value != null && !isStr(imp.outcome_unit)) err(at, 'impact.outcome_unit missing');
      if (imp.outcome_value != null && !isStr(imp.outcome_note)) err(at, 'impact.outcome_note (the arithmetic) missing');
      if (imp.reach != null && !isStr(imp.reach_unit)) err(at, 'impact.reach_unit missing');
    }
  }
}

/* precedents.json */
const prec = await read('data/precedents.json');
const pids = new Set();
for (const [i, d] of (prec.precedents || []).entries()) {
  const at = `precedent[${i}] ${d.id || ''}`;
  if (!isStr(d.id)) err(at, 'missing id');
  if (pids.has(d.id)) err(at, 'duplicate id');
  pids.add(d.id);
  for (const f of ['state', 'state_scheme', 'national_scheme', 'story']) if (!isStr(d[f])) err(at, `missing ${f}`);
  if (!Number.isInteger(d.state_year) || !Number.isInteger(d.national_year)) err(at, 'years must be integers');
  if (d.national_year < d.state_year) err(at, 'national_year before state_year');
  if (!(d.sources || []).some((s) => isUrl(s.url))) err(at, 'needs a source URL');
}

/* context.json */
const ctx = await read('data/context.json');
for (const [i, g] of (ctx.gaps || []).entries()) {
  const at = `context.gaps[${i}] ${g.label || ''}`;
  if (!isNum(g.india) || !isNum(g.best?.value) || !isNum(g.worst?.value)) err(at, 'india, best.value and worst.value must be numbers');
  if (!['lower', 'higher'].includes(g.better)) err(at, 'better must be "lower" or "higher"');
  if (!isUrl(g.source?.url)) err(at, 'needs source.url');
}
if (ctx.fiscal) {
  for (const f of ['gdp_cr', 'gg_exp_cr']) if (ctx.fiscal[f] != null && !isNum(ctx.fiscal[f])) err('context.fiscal', `${f} must be a number`);
}

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);
console.log(`\n${(pol.policies || []).length} policies, ${(prec.precedents || []).length} precedents, ${(ctx.gaps || []).length} gap indicators`);
console.log(`${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
