// The ate-idea skill's brief checker: it reads one brief, `BRIEF_<NAME>.md` at a project's root, in the shape the skill
// writes (its templates/BRIEF.md), and checks that each of the thirteen sections stands once with an answer, that each
// key is named in an environment variable's shape with what it is for and its narrowest scope, that the fixed-word
// sections hold their words, and that no line anywhere has a key's value in it. A finding names a line by its number and
// never prints the line's text. Node's own modules only.
//   node check-brief.mjs <brief file>
// It prints one line per finding, then `Brief: PASS` or `Brief: FAIL`, and exits 0 only on `Brief: PASS` (1 on
// `Brief: FAIL`; 2 with no file to read). In a session it runs through the plan checker's one command, which hands it a
// file named `BRIEF_*.md` (skills/ate-plan/check-plan.mjs): ATE's shell guard lets that one command through, no other.
import { readFileSync, realpathSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The thirteen sections, each a `## ` heading of these words (any letter case), in this order in the template.
export const SECTIONS = ['Goal', 'What done looks like', 'Out of scope', 'Stack', 'Style reference', 'Keys', 'What you try at the end', 'Deadline',
  'Hours to reach you', 'Small choices ATE may settle', 'Plan switches', 'Build with Sonnet', 'Where this brief is silent'];
// Every section may say this, alone: planning asks it.
const NOT_DECIDED = 'not decided';
// There is always something to build, to see when it is done and to try at the end: these are never `none`.
const NEVER_NONE = ['Goal', 'What done looks like', 'What you try at the end'];
// The sections a script and planning branch on: one line, one of these words (or not decided).
const FIXED = { 'Build with Sonnet': ['yes', 'no'], 'Where this brief is silent': ['ask me', 'take the recommended option'] };
// A key: its name in an environment variable's shape, what it is for, and its narrowest scope. No sign stands after the
// name, so no secret-shape rule reads the words after it as a value.
const KEY_LINE = /^- [A-Z_][A-Z0-9_]*, for (.+?); narrowest scope: (.+)$/;
const KEY_FORM = "a key reads - NAME, for <what it is for>; narrowest scope: <the least access it needs>, NAME in an environment variable's shape (capital letters, digits and underscores)";
// The plan's two switches, as planning writes them under the plan's `## Constraints` (skills/ate-plan/SKILL.md), but for
// their source: planning copies each with no new word.
const SWITCH_LINES = [/^- New packages: need a yes(?: \(fine: [^()]*[^\s(),][^()]*\))?$/, /^- Context rebuild: off$/];
const SWITCH_FORM = 'a switch reads - New packages: need a yes (fine: <names>), or - Context rebuild: off';
const PLACEHOLDER = /[«»]/;
const FILE_NAME = /^BRIEF_[A-Z0-9_]+\.md$/;
// A file the plan checker hands to this check, by its name: `BRIEF_` and `.md`, in any letter case, so a misnamed brief
// is checked, and fails on its name.
export const BRIEF_FILE = /(?:^|[\\/])BRIEF_[^\\/]*\.md$/i;

// A key's value, by its shape: the add-on's own redact rule's shapes (hooks/redact.ts), held to that rule's table of
// cases (host/redact.cases.mjs) by the host suite so that this check is never the weaker, and the vendors' keys a brief
// for the showcase's stack meets. The boundary is the rule's: the character before is no letter, digit or "_", or it is
// a line break written as two characters. Prefixes are written in parts, so that this file holds no text a token scan
// would stop on.
const T = '[A-Za-z0-9_-]';
const W = '[A-Za-z0-9_]';
const B = `(?:(?<!${W})|(?<=\\\\[nrt]))`;
const SHAPES = [
  `-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----`,
  `eyJ${T}{7,}\\.eyJ${T}{7,}\\.${T}{10,}`,
  `${'sk-'}${'ant-'}${T}{20,}`,
  `sk-${T}{32,}`,
  `${'gh'}[pousr]_[A-Za-z0-9]{30,}`,
  `${'github_'}${'pat_'}${T}{30,}`,
  `${'xo'}x[abprs]-${T}{10,}`,
  `${'AK'}IA[A-Z0-9]{16}(?![A-Z0-9])`,
  `${'AI'}za${T}{35}(?!${T})`,
  '[Bb][Ee][Aa][Rr][Ee][Rr][ \\t]+[A-Za-z0-9_.~+/=-]{20,}',
  // Stripe's secret, restricted and publishable keys, in test or live mode, and its webhook signing secret.
  `(?:sk|rk|pk)${'_'}(?:test|live)_[A-Za-z0-9]{8,}`,
  `${'wh'}sec_[A-Za-z0-9]{8,}`,
  // Supabase's secret and publishable keys.
  `${'sb'}_(?:secret|publishable)_${T}{8,}`,
].map((shape) => new RegExp(B + shape));
// A URL with a password, scheme://user:password@ (the user may be empty), read from its "://" as the rule reads it.
const URL_PASSWORD = new RegExp(`://(?<=${B}[A-Za-z][A-Za-z0-9+.-]*://)[^\\s/:@]*:[^\\s/]+@`);
// A credential's name, in any letter case, then "=" or ":" and a value of at least 8 characters (the rule's NAME_VALUE).
// Unlike the rule, a check's verdict word `PASS:` is a name here too: a brief holds no check report.
const NAME_WORDS = ['TOKEN', 'SECRET', 'PASS', 'CREDENTIAL', 'COOKIE', 'APIKEY', 'API_KEY', 'ACCESSKEY', 'ACCESS_KEY', 'PRIVATEKEY', 'PRIVATE_KEY',
  'SESSIONKEY', 'SESSION_KEY'];
const credentialName = (name) => {
  const upper = name.toUpperCase();
  return NAME_WORDS.some((word) => upper.includes(word)) || /(?:^|_)KEY(?:_|$)/.test(upper) || upper.endsWith('_DSN');
};
const NAME_VALUE = new RegExp(`${B}(${W}+)(["']?[ \\t]*[=:][ \\t]*)(?:"[^"\\n]{8,}"|'[^'\\n]{8,}'|[^\\s"']{8,})`, 'g');
const namesCredential = (name, before) => credentialName(name) || (before === '\\' && /^[nrt]./.test(name) && credentialName(name.slice(1)));
const nameValue = (line) => [...line.matchAll(NAME_VALUE)].some((found) => namesCredential(found[1], line[found.index - 1]));
// A long token after "=" or ":", whatever the name before it: the value that starts there holds a run of at least 20
// letters and digits with both in it, as a generated token has and a word, a path or a time does not.
const AFTER_SIGN = /[=:][ \t]*["'`]?([A-Za-z0-9_-]+)/g;
const longToken = (line) => [...line.matchAll(AFTER_SIGN)].some((found) => (found[1].match(/[A-Za-z0-9]{20,}/g) ?? []).some((run) => /\d/.test(run) && /[A-Za-z]/.test(run)));
const holdsValue = (line) => SHAPES.some((shape) => shape.test(line)) || URL_PASSWORD.test(line) || nameValue(line) || longToken(line);
const VALUE_WORDS = "a key's value stands on this line; a brief names a key and never holds its value, which belongs in your environment";

// A one-line answer as the fixed words are compared: in one pair of backticks or not, a full stop at its end dropped.
const wordOf = (text) => text.replace(/^`(.*)`$/, '$1').replace(/\.$/, '').trim().toLowerCase();

// One section's answer, its non-blank lines with their numbers, against the section's rule.
function sectionFindings(section, body) {
  if (body.length === 0) return [`"## ${section}" is empty: write its answer, or ${NOT_DECIDED}`];
  const one = body.length === 1 ? wordOf(body[0].text) : null;
  if (one === NOT_DECIDED) return [];
  if (NEVER_NONE.includes(section) && one === 'none') return [`"## ${section}" is never none: write it, or ${NOT_DECIDED}`];
  const words = FIXED[section];
  if (words !== undefined) return one !== null && words.includes(one) ? [] : [`"## ${section}" reads ${words.join(', ')} or ${NOT_DECIDED}`];
  if (section === 'Keys') {
    if (one === 'none') return [];
    return body.filter(({ text }) => {
      const key = KEY_LINE.exec(text);
      return key === null || key[1].trim() === '' || key[2].trim() === '';
    }).map(({ n }) => `line ${n}: ${KEY_FORM}`);
  }
  if (section === 'Plan switches') {
    if (one === 'none') return [];
    const seen = new Set();
    return body.flatMap(({ n, text }) => {
      const at = SWITCH_LINES.findIndex((form) => form.test(text));
      if (at < 0) return [`line ${n}: ${SWITCH_FORM}`];
      if (seen.has(at)) return [`line ${n}: this switch stands twice`];
      seen.add(at);
      return [];
    });
  }
  return [];
}

// The brief's text in (and, where known, its file's name), the lines to print and whether the brief passed out.
export function checkBrief(text, name) {
  const findings = [];
  if (name !== undefined && !FILE_NAME.test(name)) findings.push("the file's name is not BRIEF_<NAME>.md, <NAME> in capital letters, digits and underscores");
  // Each known section's non-blank lines, from its heading to the next heading of one or two `#`.
  const found = new Map();
  let open = null;
  text.split(/\r?\n/).forEach((line, i) => {
    const heading = /^(#{1,2}) (.*?)\s*$/.exec(line);
    if (heading !== null) {
      const known = heading[1] === '##' ? SECTIONS.find((section) => section.toLowerCase() === heading[2].toLowerCase()) : undefined;
      open = known === undefined ? null : { body: [] };
      if (known !== undefined) found.set(known, [...(found.get(known) ?? []), open]);
    } else if (open !== null && line.trim() !== '') open.body.push({ n: i + 1, text: line.trim() });
    if (PLACEHOLDER.test(line)) findings.push(`line ${i + 1}: a placeholder («...») is left`);
    if (holdsValue(line)) findings.push(`line ${i + 1}: ${VALUE_WORDS}`);
  });
  for (const section of SECTIONS) {
    const each = found.get(section) ?? [];
    if (each.length === 0) findings.push(`no "## ${section}" section`);
    else if (each.length > 1) findings.push(`"## ${section}" stands ${each.length} times`);
    else findings.push(...sectionFindings(section, each[0].body));
  }
  const pass = findings.length === 0;
  return { lines: [...findings, pass ? 'Brief: PASS' : 'Brief: FAIL'], pass };
}

// Run as a program (not when a test or the plan checker imports it): the file named on the command line.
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
    console.error('usage: node check-brief.mjs <brief file>');
    process.exit(2);
  }
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    console.error(`check-brief: cannot read ${file}: ${error.code ?? 'error'}`);
    process.exit(2);
  }
  const result = checkBrief(text, basename(file));
  console.log(result.lines.join('\n'));
  process.exit(result.pass ? 0 : 1);
}
