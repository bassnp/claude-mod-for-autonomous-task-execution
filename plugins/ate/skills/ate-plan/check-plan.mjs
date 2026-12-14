// The ate-plan skill's contract checker (docs/SPEC.md L-117): it reads one plan, TODO_<NAME>.md, in the format the skill
// writes (its templates/TODO.md), and checks each phase's field lines, its contract lines, its Needs:, the placeholders
// left, the dates in its blocks (two dates only, DECISIONS 551) and the QA sign-off item that ends the last phase. Node's
// own modules only.
//   node check-plan.mjs <TODO file>
// It prints one line per phase, in file order, `Phase <n>: PASS` or `Phase <n>: FAIL: <reasons, joined with "; ">`,
// then `Plan: PASS` or `Plan: FAIL`, and exits 0 only on `Plan: PASS` (1 on `Plan: FAIL`; 2 with no file to read).
//   node check-plan.mjs <page>.html
// The plan page instead: one line, `Page: PASS` or `Page: FAIL: <reasons>`, exit 0 only on `Page: PASS` (checkPage).
//   node check-plan.mjs BRIEF_<NAME>.md
// A brief instead, by the ate-idea skill's check (../ate-idea/check-brief.mjs): ATE's shell guard lets this one command
// through and no other, so both skills check a brief with it.
import { readFileSync, realpathSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRIEF_FILE, checkBrief } from '../ate-idea/check-brief.mjs';

const HEADING = /^### Phase (\d+): (.+)$/;
// A field line: at column 0, `- <Label>: <value>`. A label that is not one of these is no field line.
const FIELD = /^- ([A-Za-z][A-Za-z /]*?):(.*)$/;
const LABELS = ['Slice type', 'Expected duration', 'Scope / Why', 'Prerequisites', 'Approved choice categories', 'Executable assertions', 'Live behavioral probe', 'Runner tier', 'HITL flags', 'Needs', 'Touches'];
const CONTRACT = ['Executable assertions', 'Live behavioral probe'];
const TIERS = ['ate:opus-max', 'ate:opus-xhigh', 'ate:opus-high', 'ate:sonnet-high', 'ate:sonnet-builder'];
// A Runner tier's sixth value beside the five agent types (DECISIONS 885 (1)): no agent; the session builds the phase.
const INLINE_TIER = 'inline';
// The builder on Sonnet (Phase 25): a phase on it passes only in a plan whose `## Constraints` carry the operator's line
// in this form, its source after `from:`; never on Phase 0; only with `- Touches: none`; and only where its block names
// no word of `OPUS_WORDS`. An error on the side of Opus costs money; one on the side of Sonnet costs trust.
const SONNET_BUILDER = 'ate:sonnet-builder';
const SONNET_LINE = /^- Sonnet builder: on \(from: \S.*\)\s*$/;
const SONNET_FORM = "- Sonnet builder: on (from: <the operator's answer, by its number, or the brief>)";
// A trust boundary (sign-in, payments, secrets) or a data shape's change, as whole words in any letter case. A word list
// is coarse and errs to Opus: a word in a file name or a negation counts too.
const OPUS_WORDS = /\b(?:sign[- ]?ins?|log-?ins?|o?auth(?:entic\w*|ori[sz]\w*)?|passwords?|payments?|checkouts?|billing|stripe|webhooks?|secrets?|tokens?|keys?|credentials?|encrypt\w*|migrat\w*|schemas?)\b/gi;
// What a contract line may not be, after trimming and in any letter case.
const EMPTY_WORDS = ['', 'none', 'n/a', 'na', 'tbd', 'todo', 'unknown', '-', '—'];
const ITEM = /^\s*- P0\.(\d+) (credential|goal): (\S.*)$/;
const HITL_ITEM = /^(goal|credential|qa): (.+)$/;
// HITL flags items are parted only at a "; " before an item's kind (Phase 5 amendment 2): an item's text may hold ";".
const HITL_SPLIT = /; (?=(?:goal|credential|qa): )/;
const hitlItems = (flags) => flags.split(HITL_SPLIT);
const QA_ITEM = /^qa: QA sign-off: \S.*$/;
const NEED = /^(?:phase (\d+)|P0\.(\d+))$/;
const PLACEHOLDER = /[«»]/;
// The add-on's reading of the plan's headings (hooks/memory.ts: `headingsOf` and `planFaults`), written again here: a
// fence opens on three or more backticks or tildes after at most three spaces and closes only on a line that is
// nothing but its own mark, at least as long; a line in a fence is no heading. A phase heading is `Phase <n>` after one
// to six `#`; a heading that looks like one starts with `Phase` or `Step`, in any case, or a digit.
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
// Two dates only (DECISIONS 551): the final deadline and the current task's, on the head's `Final deadline:` and
// `Current task:` lines, above the phases. A phase carries how long it takes once started (`Expected duration:`, with no
// bound on the length, DECISIONS 554), never a date: a date in a phase's block, outside a code span or a fence, is
// refused. A date here: an ISO day, a day and a month in words in either order, or a weekday a phase is due by.
const MONTH = String.raw`(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)`;
const DAY = String.raw`\d{1,2}(?:st|nd|rd|th)?`;
const WEEKDAY = String.raw`(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun)`;
const DATE = new RegExp(String.raw`\b(?:\d{4}-\d{2}-\d{2}(?!\d)|${DAY} ${MONTH}\b|${MONTH} ${DAY}\b|(?:by|due|until|till|before|on) ${WEEKDAY}\b)`, 'gi');
// A lower-case "may" is the verb ("Phase 3 may reuse it"), never the month, which is written May.
const VERB_MAY = /\bmay\b/;
const CODE_SPAN = /(`+)(.*?)\1/g;
const TWO_DATES = "a plan tracks two dates only, the final deadline and the current task's, on the Final deadline: and Current task: lines above the phases; write how long the phase takes once started on its Expected duration: line instead (a date that is data, not a deadline, goes in backticks)";
const READ = /^#{1,6}\s+Phase\s+(\d+)\b(?!\.\d)/;
const LOOKS = /^#{1,6}\s+(?:(?:phase|step)\b|\d)/i;

// The lines in a fence, and each line's fault (C69): a fence left open; a phase heading the add-on reads in another
// form than HEADING; a heading that looks like a phase's and is not read as one, unless it is deeper than every phase
// heading read (deeper than ### where none is read), as a phase's own sub-heading is.
function readingOf(lines) {
  const fenced = new Set();
  const faults = new Map();
  let fence = null;
  lines.forEach((line, i) => {
    const mark = FENCE.exec(line)?.[1];
    if (fence !== null) {
      fenced.add(i);
      if (mark !== undefined && mark[0] === fence.mark[0] && mark.length >= fence.mark.length && line.trim() === mark) fence = null;
    } else if (mark !== undefined) {
      fence = { mark, at: i };
    }
  });
  if (fence !== null) faults.set(fence.at, `code fence left open at line ${fence.at + 1}`);
  const depthOf = (line) => /^#*/.exec(line)[0].length;
  const read = lines.flatMap((line, i) => (!fenced.has(i) && READ.test(line) ? [i] : []));
  const deepest = read.length === 0 ? 3 : Math.max(...read.map((i) => depthOf(lines[i])));
  lines.forEach((line, i) => {
    if (fenced.has(i)) return;
    if (read.includes(i) && !HEADING.test(line)) faults.set(i, `phase heading at line ${i + 1} is not in the form ### Phase <n>: <title>`);
    else if (!read.includes(i) && LOOKS.test(line) && depthOf(line) <= deepest) faults.set(i, `heading at line ${i + 1} is not read as a phase heading`);
  });
  return { fenced, faults };
}

// The plan's text in, the lines to print and whether the plan passed out.
export function checkPlan(text) {
  const lines = text.split(/\r?\n/);
  const { fenced, faults } = readingOf(lines);
  const phases = [];
  let open = null;
  // Placeholders and heading faults above the first phase heading are Phase 0's; one in no phase's block, the last
  // phase's before it. A line in a fence neither starts a block nor ends one.
  const stray = [];
  lines.forEach((line, i) => {
    const heading = fenced.has(i) ? null : HEADING.exec(line);
    if (heading !== null) {
      open = { n: Number(heading[1]), fields: {}, items: [], reasons: [], dates: [], text: [] };
      phases.push(open);
    } else if (!fenced.has(i) && line.startsWith('#')) {
      open = null;
    }
    const owner = open ?? phases.at(-1) ?? null;
    if (PLACEHOLDER.test(line)) (owner === null ? stray : owner.reasons).push(`placeholder at line ${i + 1}`);
    if (faults.has(i)) (owner === null ? stray : owner.reasons).push(faults.get(i));
    // A date in a phase's block, its heading included; the head above the first phase may hold any date.
    if (owner !== null && !fenced.has(i)) {
      for (const found of line.replace(CODE_SPAN, ' ').matchAll(DATE)) if (!VERB_MAY.test(found[0])) owner.dates.push(`line ${i + 1}: ${found[0]}`);
    }
    // The block's own lines, its heading to the next heading, for the Sonnet builder's words.
    if (open !== null) open.text.push(line);
    if (open === null || heading !== null) return;
    const field = FIELD.exec(line);
    if (field !== null && LABELS.includes(field[1])) (open.fields[field[1]] ??= []).push(field[2].trim());
    const item = ITEM.exec(line);
    if (item !== null) open.items.push(Number(item[1]));
  });
  // The operator's switch for the Sonnet builder, under `## Constraints` as the add-on reads it (`planSwitches`): a line
  // there that starts as it does and is not in its form is a fault of the plan's head, so Phase 0's.
  const from = lines.findIndex((line) => /^## Constraints\s*$/.test(line));
  const to = from < 0 ? -1 : lines.findIndex((line, k) => k > from && /^## /.test(line));
  const constraints = from < 0 ? [] : lines.slice(from + 1, to < 0 ? undefined : to);
  const sonnetOn = constraints.some((line) => SONNET_LINE.test(line));
  constraints.forEach((line, k) => {
    if (line.startsWith('- Sonnet builder:') && !SONNET_LINE.test(line)) stray.push(`the Sonnet builder line at line ${from + k + 2} is not ${SONNET_FORM}`);
  });
  if (phases.length === 0) return done([`Phase 0: FAIL: ${['no "### Phase" heading', ...stray].join('; ')}`]);
  phases[0].reasons.unshift(...stray);
  if (phases.length < 2) phases[0].reasons.unshift('a plan needs a Phase 1');

  const zero = phases.find((phase) => phase.n === 0);
  const ids = new Set(zero === undefined ? [] : zero.items);
  phases.forEach((phase, at) => {
    const reasons = [];
    if (phase.n > at) reasons.push(`expected Phase ${at} before it`);
    else if (phase.n < at) reasons.push(`Phase ${phase.n} again; expected Phase ${at} here`);
    const isZero = phase === zero;
    const one = (label) => {
      const values = phase.fields[label] ?? [];
      if (values.length === 0) reasons.push(`no ${label} line`);
      else if (values.length > 1) reasons.push(`${label} line appears ${values.length} times`);
      return values.length === 1 ? values[0] : null;
    };
    const slice = one('Slice type');
    if (slice !== null && !/^(vertical|horizontal)(?![A-Za-z])/.test(slice)) reasons.push('Slice type must begin with vertical or horizontal');
    const duration = one('Expected duration');
    if (duration !== null && EMPTY_WORDS.includes(duration.toLowerCase())) reasons.push('Expected duration has no real content');
    if (phase.dates.length > 0) reasons.push(`${phase.dates.length === 1 ? 'a date stands' : 'dates stand'} in its block (${phase.dates.join(', ')}): ${TWO_DATES}`);
    if (isZero) {
      const prerequisites = one('Prerequisites');
      if (prerequisites === 'none' && phase.items.length > 0) reasons.push('Prerequisites: none with item lines below it');
      else if (prerequisites === '' && phase.items.length === 0) reasons.push('Prerequisites: with no item line');
      else if (prerequisites !== null && prerequisites !== 'none' && prerequisites !== '') reasons.push('Prerequisites must be none, or empty with item lines');
      const wrong = phase.items.findIndex((id, i) => id !== i + 1);
      if (wrong !== -1) reasons.push(`P0 item ids must run 1, 2, ... in order: found P0.${phase.items[wrong]} where P0.${wrong + 1} was expected`);
      const categories = one('Approved choice categories');
      if (categories === '') reasons.push('Approved choice categories is empty');
      else if (categories !== null && categories !== 'none' && categories.split(',').some((each) => each.trim() === '')) {
        reasons.push('Approved choice categories has an empty category');
      }
    }
    for (const label of CONTRACT) {
      const value = one(label);
      if (value !== null && EMPTY_WORDS.includes(value.toLowerCase())) reasons.push(`${label} has no real content`);
    }
    const tier = one('Runner tier');
    if (tier !== null && !TIERS.includes(tier) && tier !== INLINE_TIER) reasons.push(`Runner tier must be one of ${[...TIERS, INLINE_TIER].join(', ')}`);
    if (tier === SONNET_BUILDER) reasons.push(...sonnetReasons(phase, isZero, sonnetOn));
    const flags = one('HITL flags');
    if (flags !== null && flags !== 'none') {
      const bad = hitlItems(flags).find((item) => !HITL_ITEM.test(item));
      if (bad !== undefined) reasons.push(`HITL flags item "${bad}" is not goal:, credential: or qa: with its text`);
    }
    const needs = one('Needs');
    if (needs !== null) reasons.push(...needsReasons(needs, phase.n, isZero, ids));
    if (phases.length > 1 && at === phases.length - 1 && (flags === null || flags === 'none' || !QA_ITEM.test(hitlItems(flags).at(-1)))) {
      reasons.push('no QA sign-off item');
    }
    phase.reasons.push(...reasons);
  });
  return done(phases.map((phase) => (phase.reasons.length === 0 ? `Phase ${phase.n}: PASS` : `Phase ${phase.n}: FAIL: ${phase.reasons.join('; ')}`)));
}

// A phase on the Sonnet builder (Phase 25, rules 2 and 3): only in a plan with the operator's line; never Phase 0; with
// `- Touches: none`, the planner's word that it fixes no interface, contract or data shape later phases build on and
// touches no trust boundary; and with no word of `OPUS_WORDS` in its block, its Touches line left out.
function sonnetReasons(phase, isZero, on) {
  const reasons = [];
  if (!on) reasons.push(`Runner tier ${SONNET_BUILDER} needs the line ${SONNET_FORM} under ## Constraints, and only the operator's ask adds it`);
  if (isZero) reasons.push(`Phase 0 is never on ${SONNET_BUILDER}: it stays on an Opus tier`);
  const touches = phase.fields.Touches ?? [];
  if (touches.length === 0) {
    reasons.push(`no Touches line: a phase on ${SONNET_BUILDER} says - Touches: none, that it fixes no interface, contract or data shape later phases build on and touches no sign-in, payments or secrets`);
  } else if (touches.length > 1) reasons.push(`Touches line appears ${touches.length} times`);
  else if (touches[0] !== 'none') reasons.push(`Touches: ${touches[0]}: a phase that fixes an interface, a contract or a data shape later phases build on, or touches sign-in, payments or secrets, stays on an Opus tier`);
  const words = [...new Set((phase.text.filter((line) => !line.startsWith('- Touches:')).join('\n').match(OPUS_WORDS) ?? []).map((word) => word.toLowerCase()))];
  if (words.length > 0) {
    reasons.push(`its block names ${words.join(', ')}: a phase that touches sign-in, payments, secrets or a data shape stays on an Opus tier; move it to one, or rewrite the line where the word means none of these`);
  }
  return reasons;
}

// A Needs: value: `none`, or `phase <m>` (an earlier phase) and `P0.<k>` (a Phase 0 id that exists), joined with ", ".
function needsReasons(needs, n, isZero, ids) {
  if (isZero) return needs === 'none' ? [] : ["Phase 0's Needs must be none"];
  if (needs === 'none') return [];
  const reasons = [];
  const seen = new Set();
  for (const item of needs.split(', ')) {
    const need = NEED.exec(item);
    if (need === null) reasons.push(`Needs item "${item}" is not phase <m> or P0.<k>`);
    else if (seen.has(item)) reasons.push(`Needs names ${item} twice`);
    else if (need[1] !== undefined && Number(need[1]) >= n) reasons.push(`Needs names ${item}, which is not before Phase ${n}`);
    else if (need[2] !== undefined && !ids.has(Number(need[2]))) reasons.push(`Needs names ${item}, which Phase 0 does not list`);
    seen.add(item);
  }
  return reasons;
}

function done(phaseLines) {
  const pass = phaseLines.every((line) => line.endsWith(': PASS'));
  return { lines: [...phaseLines, pass ? 'Plan: PASS' : 'Plan: FAIL'], pass };
}

// The plan page (`todo-ops/<NAME>/plan.html`, drawn from the add-on's `page/plan.html`): ATE writes its status block
// between these two markers from the run's record (`hooks/page.ts`, which holds the same two texts), and writes nothing
// where one is missing, doubled or out of order. So a page passes with each once, the opening one first, and no
// placeholder left.
export const STATUS_OPEN = '<!-- ate-status -->';
export const STATUS_CLOSE = '<!-- /ate-status -->';

export function checkPage(text) {
  const reasons = [];
  const times = (mark) => text.split(mark).length - 1;
  for (const mark of [STATUS_OPEN, STATUS_CLOSE]) {
    const n = times(mark);
    if (n === 0) reasons.push(`no ${mark} marker`);
    else if (n > 1) reasons.push(`the ${mark} marker stands ${n} times`);
  }
  if (reasons.length === 0 && text.indexOf(STATUS_CLOSE) < text.indexOf(STATUS_OPEN)) {
    reasons.push(`the ${STATUS_CLOSE} marker comes before the ${STATUS_OPEN} marker`);
  }
  text.split(/\r?\n/).forEach((line, i) => {
    if (PLACEHOLDER.test(line)) reasons.push(`placeholder at line ${i + 1}`);
  });
  const pass = reasons.length === 0;
  return { lines: [pass ? 'Page: PASS' : `Page: FAIL: ${reasons.join('; ')}`], pass };
}

// Run as a program (not when a test imports it): the file named on the command line.
function startedHere() {
  if (process.argv[1] === undefined) return false;
  try {
    const [self, started] = [realpathSync(fileURLToPath(import.meta.url)), realpathSync(resolve(process.argv[1]))];
    return process.platform === 'win32' ? self.toLowerCase() === started.toLowerCase() : self === started;
  } catch {
    return false;
  }
}

if (startedHere()) {
  const file = process.argv[2];
  if (file === undefined) {
    console.error('usage: node check-plan.mjs <TODO file>');
    process.exit(2);
  }
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    console.error(`check-plan: cannot read ${file}: ${error.code ?? error.message}`);
    process.exit(2);
  }
  // One file, as the add-on's shell guard lets the checker through: a page or a brief by its name, else a plan.
  const result = /\.html$/i.test(file) ? checkPage(text) : BRIEF_FILE.test(file) ? checkBrief(text, basename(file)) : checkPlan(text);
  console.log(result.lines.join('\n'));
  process.exit(result.pass ? 0 : 1);
}
