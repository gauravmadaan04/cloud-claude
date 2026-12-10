#!/usr/bin/env node
// Checks the data files before they are published. No dependencies.
// Usage: node scripts/validate.mjs [data-folder]      (exit code 1 if any error)
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve as resolvePath } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const dataDir = process.argv[2] ? resolvePath(process.argv[2]) : `${root}data`;
const read = async (p) => JSON.parse(await readFile(p.startsWith('data/') ? `${dataDir}/${p.slice(5)}` : `${root}${p}`, 'utf8'));
const readOpt = async (p) => { try { return await read(p); } catch { return null; } };

const SECTORS = ['Health', 'Education', 'Nutrition & Food', 'Women & Safety', 'Mobility', 'Agriculture', 'Water',
  'Energy & Climate', 'Governance', 'Urban & Sanitation', 'Disaster Resilience', 'Jobs & Livelihoods', 'Social Protection'];
const EVIDENCE = ['A', 'B', 'C', 'Mixed'];
const NATIONAL = ['none', 'partial', 'national-weaker'];
const SOURCE_TYPES = ['peer-reviewed', 'study', 'government', 'data', 'evaluation', 'report', 'survey', 'news', 'other'];
const STRAIN = ['pays-for-itself', 'light', 'moderate', 'heavy'];
const ROUTES = ['central-scheme', 'finance-commission', 'disaster-funds', 'dmf', 'csr', 'welfare-cess', 'campa', 'nirbhaya-fund', 'capex-loans',
  'own-revenue', 'user-fees', 'savings', 'reallocation', 'bonds-ppp', 'external-aid', 'carbon-finance', 'mla-funds', 'state-budget'];
const GROUPS = ['women', 'mothers', 'girls', 'students', 'parents', 'farmers', 'rural-poor', 'urban-poor', 'workers', 'seniors', 'youth', 'commuters',
  'patients', 'city-residents', 'tribal', 'coastal', 'businesses', 'everyone'];
const VISIBILITY = ['high', 'medium', 'low'];
const VOTE_EVIDENCE = ['strong', 'suggestive', 'mixed', 'commentary'];
const VOTE_TYPES = ['cash-transfer', 'private-goods', 'health-care', 'schooling', 'local-works', 'power-water-supply', 'safety',
  'service-delivery', 'disaster-relief', 'jobs-income', 'rules-reforms', 'representation'];
const ELECTORS = 979751847;
/** The votes block: who benefits, as inputs to the vote estimate. */
function checkVotes(at, v, ref) {
  if (!v) return;
  if (!VOTE_TYPES.includes(v.type)) err(at, `votes.type "${v.type}" not in the list`);
  if (!['state', 'shared', 'unclear'].includes(v.credit)) err(at, `votes.credit "${v.credit}" (state, shared or unclear)`);
  if (v.felt_as && !['personal', 'household', 'shared'].includes(v.felt_as)) err(at, `votes.felt_as "${v.felt_as}"`);
  if (v.intensity && !['new', 'better', 'small'].includes(v.intensity)) err(at, `votes.intensity "${v.intensity}" (new, better or small)`);
  for (const f of ['beneficiary_households', 'beneficiary_voters']) if (v[f] != null && !isNum(v[f])) err(at, `votes.${f} must be a number or null`);
  if (isNum(v.beneficiary_voters) && v.beneficiary_voters > ELECTORS) err(at, 'votes.beneficiary_voters is more than all voters');
  if (!isStr(v.basis)) err(at, 'votes.basis (the arithmetic) missing');
  for (const l of v.losers || []) if (l.voters != null && !isNum(l.voters)) err(at, 'votes.losers voters must be a number or null');
  for (const sid of v.sources || []) ref?.(sid, 'votes');
}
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
  const b = p.benefits;
  if (b) {
    for (const k of ['short_term', 'long_term']) {
      for (const [j, x] of (b[k] || []).entries()) {
        if (!isStr(x.text)) err(at, `benefits.${k}[${j}] needs text`);
        if (x.basis && !['measured', 'expected'].includes(x.basis)) err(at, `benefits.${k}[${j}] basis "${x.basis}"`);
        if (x.basis === 'measured' && !x.source) warn(at, `benefits.${k}[${j}] is "measured" but has no source`);
        ref(x.source, `benefits.${k}[${j}]`);
      }
    }
  } else if (!p.lesson) warn(at, 'no benefits (soon / later)');
  const f = p.funding;
  if (f) {
    if (!STRAIN.includes(f.strain)) err(at, `funding.strain "${f.strain}" not in ${STRAIN}`);
    if (f.new_money_cr != null && !isNum(f.new_money_cr)) err(at, 'funding.new_money_cr must be a number or null');
    for (const [j, r] of (f.routes || []).entries()) {
      if (!ROUTES.includes(r.route)) err(at, `funding.routes[${j}] route "${r.route}" not in the list`);
      if (!isStr(r.how)) warn(at, `funding.routes[${j}] has no "how"`);
      ref(r.source, `funding.routes[${j}]`);
    }
    if (f.pays_back) ref(f.pays_back.source, 'funding.pays_back');
    if (f.strain === 'pays-for-itself' && !f.pays_back?.source) warn(at, 'pays-for-itself without a sourced pays_back');
  } else if (!p.lesson) warn(at, 'no funding block');
  const po = p.politics;
  if (po) {
    if (po.visibility && !VISIBILITY.includes(po.visibility)) err(at, `politics.visibility "${po.visibility}"`);
    if (po.visible_months != null && !isNum(po.visible_months)) err(at, 'politics.visible_months must be a number');
    for (const g of po.who || []) if (!GROUPS.includes(g.group)) err(at, `politics.who group "${g.group}" not in the list`);
    for (const [j, x] of (po.evidence || []).entries()) {
      if (x.kind != null && !['vote', 'opinion'].includes(x.kind)) err(at, `politics.evidence[${j}] kind "${x.kind}" (vote or opinion)`);
      if (x.kind !== 'opinion' && !VOTE_EVIDENCE.includes(x.strength)) err(at, `politics.evidence[${j}] strength "${x.strength}"`);
      if (!x.source) warn(at, `politics.evidence[${j}] has no source`);
      ref(x.source, `politics.evidence[${j}]`);
    }
  } else if (!p.lesson) warn(at, 'no politics block');
  if (p.votes) checkVotes(at, p.votes, ref);
  else if (!p.lesson) warn(at, 'no votes block (no vote estimate will show)');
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

/* leaders.json (optional) */
const lead = await readOpt('data/leaders.json');
if (lead) {
  for (const [i, r] of (lead.routes || []).entries()) {
    const at = `leaders.routes[${i}] ${r.id || ''}`;
    if (!ROUTES.includes(r.id)) err(at, 'route id not in the list');
    if (!isStr(r.name)) err(at, 'missing name');
    if (r.size_cr != null && !isNum(r.size_cr)) err(at, 'size_cr must be a number or null');
    if (!(r.sources || []).some((s) => isUrl(s.url))) warn(at, 'no source URL');
  }
  for (const [i, x] of (lead.lessons || []).entries()) {
    const at = `leaders.lessons[${i}] ${x.id || ''}`;
    if (!isStr(x.title) || !isStr(x.text)) err(at, 'needs title and text');
    if (!VOTE_EVIDENCE.includes(x.strength)) err(at, `strength "${x.strength}"`);
    if (!(x.sources || []).some((s) => isUrl(s.url))) err(at, 'needs a source URL');
  }
  for (const [k, g] of Object.entries(lead.voter_groups || {})) {
    if (!GROUPS.includes(k)) err(`leaders.voter_groups.${k}`, 'group id not in the list');
    if (g?.size != null && !isNum(g.size)) err(`leaders.voter_groups.${k}`, 'size must be a number or null');
  }
  for (const [i, x] of [...(lead.fiscal_context || []), ...(lead.central_schemes || []), ...(lead.principles || [])].entries()) {
    if (x.source && !isUrl(x.source.url)) warn(`leaders item ${i}`, 'source without a valid URL');
  }
}

/* votes.json (optional): conversion rates by kind of policy, credit, and real seat margins */
const votes = await readOpt('data/votes.json');
if (votes) {
  if (!isNum(votes.electors)) err('votes', 'electors must be a number');
  for (const [k, t] of Object.entries(votes.types || {})) {
    const at = `votes.types.${k}`;
    if (!VOTE_TYPES.includes(k)) err(at, 'type id not in the list');
    const c = t.conversion || {};
    if (![c.low, c.central, c.high].every(isNum)) err(at, 'conversion needs numbers low, central, high');
    else if (!(c.low <= c.central && c.central <= c.high)) err(at, 'conversion must be low ≤ central ≤ high');
    if (t.total != null && (!isNum(t.total) || !isNum(t.positive) || t.positive > t.total)) err(at, 'positive / total counts are wrong');
    for (const st of t.studies || []) if (!isUrl(st.url)) warn(at, `study without a URL: ${st.title || ''}`);
  }
  for (const k of ['state', 'shared', 'unclear']) if (votes.credit?.[k] && !isNum(votes.credit[k].value)) err(`votes.credit.${k}`, 'value must be a number');
  for (const [code, e] of Object.entries(votes.elections || {})) {
    const at = `votes.elections.${code}`;
    if (!states.some((s) => s.code === code)) err(at, 'unknown state code');
    if (!Array.isArray(e.margins_pct) || !e.margins_pct.every((m) => isNum(m) && m >= 0 && m <= 100)) err(at, 'margins_pct must be numbers from 0 to 100');
    if (!isNum(e.mean_votes_per_seat)) err(at, 'mean_votes_per_seat must be a number');
    if (!Array.isArray(e.margins_votes) || e.margins_votes.length !== (e.margins_pct || []).length || !e.margins_votes.every((m) => Number.isInteger(m) && m >= 0)) err(at, 'margins_votes must be whole numbers, one per seat');
    if (e.seat_names?.length && e.seat_names.length !== e.margins_votes?.length) err(at, 'seat_names must match margins');
    if (isNum(e.seats) && Math.abs(e.seats - (e.margins_pct || []).length) > 2) warn(at, `${(e.margins_pct || []).length} margins for ${e.seats} seats`);
    if (!e.source?.url) warn(at, 'no source');
  }
}

/* new-ideas.json (optional): proven ideas no state runs at scale */
const fresh = await readOpt('data/new-ideas.json');
for (const [i, x] of (fresh?.ideas || []).entries()) {
  const at = `new-idea[${i}] ${x.id || ''}`;
  if (!x.id || ids.has(x.id)) err(at, 'missing or duplicate id');
  ids.add(x.id);
  for (const f of ['name', 'short', 'what', 'tested_in', 'evidence_note']) if (!isStr(x[f])) err(at, `missing ${f}`);
  if (!SECTORS.includes(x.sector)) err(at, `sector "${x.sector}" not in the list`);
  if (!['A', 'B', 'C'].includes(x.evidence_level)) err(at, `evidence_level "${x.evidence_level}"`);
  const sids = new Set((x.sources || []).map((s) => s.id));
  for (const s of x.sources || []) { if (!isUrl(s.url)) err(at, `source ${s.id} has no valid URL`); if (!SOURCE_TYPES.includes(s.type)) warn(at, `source ${s.id} type "${s.type}"`); }
  const ref = (sid, where) => { for (const one of String(sid || '').split(/[,\s]+/).filter(Boolean)) if (!sids.has(one)) err(at, `${where} cites missing source ${one}`); };
  for (const r of x.results || []) ref(r.source, 'results');
  if (x.funding && !STRAIN.includes(x.funding.strain)) err(at, `funding.strain "${x.funding.strain}"`);
  for (const r of x.funding?.routes || []) { if (!ROUTES.includes(r.route)) err(at, `route "${r.route}"`); if (r.source) ref(r.source, 'funding.routes'); }
  for (const g of x.politics?.who || []) if (!GROUPS.includes(g.group)) err(at, `politics.who group "${g.group}"`);
  checkVotes(at, x.votes, null);
}

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);
console.log(`\n${(pol.policies || []).length} policies, ${(prec.precedents || []).length} precedents, ${(ctx.gaps || []).length} gap indicators${lead ? `, ${(lead.routes || []).length} funding routes, ${(lead.lessons || []).length} vote lessons` : ''}${votes ? `, ${Object.keys(votes.types || {}).length} vote types, ${Object.keys(votes.elections || {}).length} elections` : ''}${fresh ? `, ${(fresh.ideas || []).length} new ideas` : ''}`);
console.log(`${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
