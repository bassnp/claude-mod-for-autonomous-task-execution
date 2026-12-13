// The stop banners (docs/SPEC.md L-12 to L-20) and nothing else: the five of the engine this parser came from, plus the
// mod's sixth, ⏳ HANDS OFF STOP (waiting on something that is not the operator; docs/SPEC.md L-30).
//
// Two constraints pull against each other here and both are load-bearing:
//
//   - that engine recognizes exactly FIVE strings, matched exactly.
//   - the terminal-wrap issue (docs/SPEC.md L-20) - in the full-screen TUI the banner is NOT contiguous after an
//     ANSI strip; it wraps at the box width and collapses spaces, so a literal `indexOf` matched
//     on one run and missed on the next. The same issue records the fix: match against the
//     REFLOWED xterm buffer, whitespace-insensitively.
//
// So: six patterns, each pinned to its own emoji glyph and its own uppercase words, with
// whitespace (including the wrap newline) optional between them. No fuzzy matching, no partial
// credit, no seventh string.
//
// Recognition is NOT action. This file reports what it sees; corroboration against non-model-authored
// state (the ledger) is the loop's job, in `loop.ts` (docs/SPEC.md L-12, L-13 and L-15: a banner moves the
// loop only when the ledger agrees).

export const BANNERS = [
  '⏸️ APPROVAL STOP',
  '🛑 BLOCKED STOP',
  '🟡 COMPACTION STOP',
  '🔵 HANDOFF STOP',
  '🟢 COMPLETION STOP',
  '⏳ HANDS OFF STOP',
] as const;

export type Banner = (typeof BANNERS)[number];

/**
 * Inline emphasis and retraction delimiters, normalized before matching.
 *
 * THE TWO CHANNELS FEED ONE MATCHER TWO SERIALISATIONS OF THE SAME MESSAGE. The hook delivers RAW
 * model markdown; the stream delivers the
 * RENDERED buffer, where Claude Code has already consumed the markers. `\s*` sits between the two
 * words and an asterisk is not whitespace, so `⏸️ **APPROVAL STOP**` matched on one channel and not
 * the other. On 2026-08-12 that terminated a live run at turn 2 with
 * `watchdog:no-banner-at-turn-end`, index unmoved, on a turn that had correctly stopped for a human
 * (the case behind docs/SPEC.md L-20: emphasis around a banner is accepted).
 *
 * Normalizing HERE - inside the detector rather than at one call site - is the point: it is what
 * makes the two channels agree STRUCTURALLY instead of by coincidence, and a future caller cannot
 * forget it the way one call site was never told to.
 *
 * NEVER REPLACED WITH WHITESPACE, in any position, and that direction is load-bearing in the
 * anti-spoof direction. The trailing `(?![A-Z])` is what refuses `🟡 COMPACTION STOPPED`;
 * substituting a space would satisfy that guard and turn `🟡 COMPACTION STOP**PED**` into a banner.
 * An earlier matcher accepted that near-miss; this is stricter. What this repo tests of it is in
 * docs/SPEC.md L-20.
 *
 * The grammar is untouched: six glyphs, each with its uppercase words, in order.
 * Only the set of SERIALISATIONS one message may arrive in is normalized. That constraint is what
 * shapes the rest of this, because the two ends of the pattern fail in OPPOSITE directions:
 *
 *   - `\s*` between the words accepts ZERO whitespace, since I-6's terminal wrap collapses the
 *     space and `🟡COMPACTIONSTOP` is a real reading. So DELETING a delimiter that sits between the
 *     two words splices them into exactly that shape, and `🟢 COMPLETION_STOP.md` - a filename -
 *     becomes a banner.
 *   - `(?![A-Z])` at the end refuses only an uppercase LETTER. So KEEPING a delimiter between STOP
 *     and its suffix hides that suffix from the guard, and `⏸️ APPROVAL STOP_PED_` becomes a banner.
 *
 * Neither deleting nor keeping is right everywhere, and picking one per character is what left both
 * holes open at once. So the rule is POSITIONAL: a delimiter run BETWEEN TWO ALPHANUMERICS becomes
 * `BLOCK`, and one at a word edge is deleted. `BLOCK` is an uppercase letter appearing in none of
 * the six banners, which is the three properties needed simultaneously - it trips `(?![A-Z])`, it
 * is not whitespace so `\s*` cannot cross it, and it can never supply a letter a banner word needs.
 * Substituting it can therefore only ever BREAK a match, never help one. Both directions are
 * measured per banner where this parser came from; docs/SPEC.md L-20 lists what is tested here.
 *
 * That is CommonMark's intraword rule for `_`, and deliberately STRICTER than CommonMark for the
 * others: `foo*bar*baz` really does emphasise and a backtick really does open a code span mid-word.
 * The engine refuses to see through either, because the cost is asymmetric - a missed
 * intraword-emphasised banner is a halt a human resolves, an invented one is a control-flow
 * decision taken on text that never carried it. `**bold**`, `__bold__`, `*italic*`, `_italic_` and
 * backticked banners are all still heard; the snake_case, filename and identifier classes are not.
 *
 * `~` IS NOT EMPHASIS AND IS NEVER SEEN THROUGH. Strikethrough is how a model RETRACTS, so
 * `~~🟢 COMPLETION STOP~~` is a completion it has WITHDRAWN, and reading it as a completion ends the
 * build on a lie - the one direction where a false positive is not fail-safe. Every `~` becomes
 * `BLOCK` in every position, and it must be blocked rather than deleted because the matcher is not
 * anchored: deleting the outer `~~` leaves `🟢 COMPLETION STOP` matching in the middle of what is
 * left. Blocking works precisely because the closing delimiter lands where `(?![A-Z])` reads.
 *
 * AND THAT LAST SENTENCE IS THE WHOLE LIMIT - `(?![A-Z])` READS EXACTLY ONE CHARACTER. It was
 * accurate and it was not followed through: the sentinel only refuses a retraction whose closer
 * ABUTS `STOP`. Put a space, a period or a sentence between them and the sentinel lands out of the
 * guard's reach while the matcher, unanchored, matches in the middle of the string - so
 * `~~🟢 COMPLETION STOP — the build is NOT done~~` was read as the completion it withdrew, on BOTH
 * channels, which is exactly the house style a real retraction takes (docs/SPEC.md L-20:
 * a struck-through banner is no banner). A per-character rule cannot fix that, because retraction is not a property of a
 * character: IT IS A PROPERTY OF A SPAN. So the pair is matched first and everything between it is
 * replaced by one `BLOCK`, which is the same three-property argument as above applied to a run.
 *
 * WHICH PAIRS ARE REAL IS GFM'S QUESTION, NOT THIS FILE'S, and the answer decides a hard case:
 * `~/a ⏸️ APPROVAL STOP — see ~/b` is an ASSERTED banner between two unrelated path sigils, and
 * erasing that as a span is the defect that got naive span-erasure rejected once already
 * (tildes occur on real banner lines). GFM separates them for free.
 * In the reference implementation (`github/cmark-gfm`, `extensions/strikethrough.c` ->
 * `src/inlines.c:cmark_inline_parser_scan_delimiters`) a tilde run opens only if `left_flanking` and
 * closes only if `right_flanking`, and `right_flanking` requires `!is_space(before_char)`. `~/b`
 * follows a space, so IT CAN NEVER CLOSE, so no span forms and the banner is still heard. The
 * `(~3 min)` shape is refused as a closer by the same rule's punctuation clause. Both are pinned.
 *
 * Two deliberate departures from GFM, both measured, and both refusing MORE rather than fewer:
 *   - A run of TWO OR MORE tildes pairs positionally, whitespace or not, so `~~🟢 COMPLETION STOP ~~`
 *     is refused even though GFM renders it as literal tildes. `~~` carries no meaning in model
 *     output other than strikethrough, and a sweep of 2198 real banner-glyph lines found `~~` on no
 *     genuine emission - only on this campaign's own prose ABOUT this bug.
 *   - Run lengths need not match and 3+ runs still pair, where GFM requires equal lengths and treats
 *     `~~~` as literal. A single tilde keeps GFM's rule exactly, because that is the shape real
 *     `~/path` and `~5 min` take.
 *
 * HTML gets the same two rules as the markdown it renders identically to, so the rendered channel
 * and the raw one cannot disagree about it: `<b|strong|i|em|code>` are emphasis, `<del|s|strike>`
 * are retraction. The tags carry no flanking rules at all, so they pair on the tag name alone. An
 * UNPAIRED tag keeps the old per-character behaviour and is an open, known gap.
 */
const RETRACTION = /~+|<\/?(?:del|s|strike)>/giu;

/** Emphasis and code delimiters in maximal runs - markdown and its HTML spellings alike. */
const EMPHASIS = /(?:[*_`]|<\/?(?:b|strong|i|em|code)>)+/giu;

/** Uppercase, not whitespace, and in none of the six banners. See above - all three are load-bearing. */
const BLOCK = 'X';

const ALNUM = /[0-9A-Za-z]/u;

/** Whitespace, and the start/end of the text - which cmark seeds as `\n` for exactly this reason. */
const SPACE = /\s/u;

/**
 * cmark's `is_punctuation` enumerates the Unicode P categories and NOT the S ones, so the six
 * banner glyphs are NOT punctuation to it. `\p{P}` is that set; matching it matters because the
 * punctuation clause is what stops `(~3 min)` from closing a span.
 */
const PUNCT = /\p{P}/u;

/** The whole code point either side of a delimiter - `slice` alone would hand back half a glyph. */
function codePointBefore(whole: string, index: number): string {
  if (index <= 0) return '';
  const unit = whole.charCodeAt(index - 1);
  return whole.slice(unit >= 0xdc00 && unit <= 0xdfff && index >= 2 ? index - 2 : index - 1, index);
}

function codePointAt(whole: string, index: number): string {
  const point = whole.codePointAt(index);
  return point === undefined ? '' : String.fromCodePoint(point);
}

/**
 * GFM's flanking test, transcribed from `cmark_inline_parser_scan_delimiters`:
 *
 *   left_flanking  = !space_after  && !(punct_after  && !space_before && !punct_before)
 *   right_flanking = !space_before && !(punct_before && !space_after  && !punct_after)
 *
 * and `strikethrough.c` passes them straight through as can_open / can_close.
 */
function flankingOf(whole: string, at: number, end: number): { opens: boolean; closes: boolean } {
  const behind = codePointBefore(whole, at);
  const ahead = codePointAt(whole, end);
  const spaceBefore = behind === '' || SPACE.test(behind);
  const spaceAfter = ahead === '' || SPACE.test(ahead);
  const punctBefore = behind !== '' && PUNCT.test(behind);
  const punctAfter = ahead !== '' && PUNCT.test(ahead);
  return {
    opens: !spaceAfter && !(punctAfter && !spaceBefore && !punctBefore),
    closes: !spaceBefore && !(punctBefore && !spaceAfter && !punctAfter),
  };
}

type Delimiter = { at: number; end: number; kind: string; opens: boolean; closes: boolean };

/** Every retraction delimiter in the text, each carrying whether it may open or close a span. */
function delimitersIn(text: string): Delimiter[] {
  RETRACTION.lastIndex = 0;
  return [...text.matchAll(RETRACTION)].map((match) => {
    const run = match[0];
    const at = match.index;
    const end = at + run.length;
    // An HTML tag has no flanking rules; it opens or closes on its own spelling, and pairs by name.
    if (run.startsWith('<')) {
      const closing = run.startsWith('</');
      return { at, end, kind: run.replace(/[</>]/gu, '').toLowerCase(), opens: !closing, closes: closing };
    }
    // Two or more tildes are strikethrough and nothing else, so they pair positionally. One tilde
    // is ambiguous with `~/path` and `~5 min`, so it gets GFM's rule exactly.
    return run.length >= 2
      ? { at, end, kind: '~~', opens: true, closes: true }
      : { at, end, kind: '~', ...flankingOf(text, at, end) };
  });
}

/**
 * Every properly-paired retraction span replaced by a single `BLOCK`, delimiters included.
 *
 * Leftmost opener to its nearest matching closer, then scanning resumes past that closer, so a
 * delimiter already inside a consumed span cannot open a second one. An UNPAIRED delimiter is left
 * exactly where it is for the per-character rule below to block, which is what keeps every earlier
 * refusal - the joins, the suffixes, the abutting strikes - working as it did.
 */
function maskRetracted(text: string): string {
  const delimiters = delimitersIn(text);
  // The nearest closer OF EACH KIND after each index, built in one backward sweep: the table is read
  // for `i` before `i` itself is written into it, so `closerAfter[i]` is the lowest `j > i` that
  // closes and carries this delimiter's own kind - the pairing rule above, unchanged.
  //
  // Per KIND and not one cursor, deliberately. Kinds interleave (`:185` makes each HTML tag name a
  // kind of its own, `:190-191` split `~~` from `~`), and a single forward cursor cannot rewind: an
  // opener with no closer at all would send it to the end of the list, and every later opener of
  // every other kind would then find nothing and leave its span unmasked.
  const closerAfter: Array<Delimiter | undefined> = new Array<Delimiter | undefined>(delimiters.length);
  const nearest = new Map<string, Delimiter>();
  for (let i = delimiters.length - 1; i >= 0; i--) {
    const delimiter = delimiters[i]!;
    closerAfter[i] = nearest.get(delimiter.kind);
    if (delimiter.closes) nearest.set(delimiter.kind, delimiter);
  }
  let out = '';
  let cursor = 0;
  for (let i = 0; i < delimiters.length; i++) {
    const opener = delimiters[i]!;
    if (!opener.opens || opener.at < cursor) continue;
    const closer = closerAfter[i];
    if (closer === undefined) continue;
    out += text.slice(cursor, opener.at) + BLOCK;
    cursor = closer.end;
  }
  return out + text.slice(cursor);
}

export function stripEmphasis(text: string): string {
  return maskRetracted(text).replace(RETRACTION, BLOCK).replace(EMPHASIS, (run: string, at: number, whole: string) => {
    // `slice` rather than an index, so position 0 and end-of-string yield '' instead of undefined.
    const before = whole.slice(at - 1, at);
    const after = whole.slice(at + run.length, at + run.length + 1);
    return ALNUM.test(before) && ALNUM.test(after) ? BLOCK : '';
  });
}

function matcherFor(banner: string): RegExp {
  const [glyph, ...words] = banner.split(' ');
  // Terminals routinely drop the VS16 that follows ⏸, so the selector is optional on the way in.
  // The trailing `(?![A-Z])` is the other end of "matched exactly": without it the pattern stops at
  // STOP and happily accepts `🟡 COMPACTION STOPPED`, which is a near-miss a poisoned file could
  // aim for. Whitespace survives in the reflowed buffer, so the character after a real banner is a
  // newline or a space - never an uppercase letter - and only a suffix-of-the-word is rejected.
  const base = glyph!.replace(/️/gu, '').replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(`${base}\\uFE0F?\\s*${words.join('\\s*')}(?![A-Z])`, 'gu');
}

const MATCHERS: ReadonlyArray<{ banner: Banner; pattern: RegExp }> = BANNERS.map((banner) => ({
  banner,
  pattern: matcherFor(banner),
}));

/**
 * The turn's banner and its line, or null (Phase 17 fix turn T8; DECISIONS 805 (A) (1)): the banner that leads the last
 * line a banner leads (only whitespace before it), so another banner's name later in that line, or in a later line no
 * banner leads, never changes it. Where no line is led by one, the banner nearest the end, as before: a turn's banner is
 * the final thing the agent printed; anything earlier is scrollback. The line is read from the normalized text. A list
 * or quote marker before the banner (`- `, `* `, `+ `, `1. `, `> `) still leads it (review lens 1, Phase 18 fix turn D).
 */
const LEAD = /^\s*(?:(?:[-*+]|\d+[.)]|>)\s*)*$/;
export function readBanner(screen: string): { banner: Banner; line: string } | null {
  // Every matcher reads the SAME normalized text, so last-wins compares indices in one coordinate
  // space.
  const text = stripEmphasis(screen);
  let best: { banner: Banner; index: number } | null = null;
  let led: { banner: Banner; index: number } | null = null;
  for (const { banner, pattern } of MATCHERS) {
    pattern.lastIndex = 0;
    for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
      const index = match.index;
      if (best === null || index > best.index) best = { banner, index };
      const before = text.slice(text.lastIndexOf('\n', index - 1) + 1, index);
      if (LEAD.test(before) && (led === null || index > led.index)) led = { banner, index };
    }
  }
  const found = led ?? best;
  if (found === null) return null;
  const end = text.indexOf('\n', found.index);
  const line = text.slice(text.lastIndexOf('\n', found.index - 1) + 1, end < 0 ? text.length : end).trim();
  return { banner: found.banner, line };
}

export function detectBanner(screen: string): Banner | null {
  return readBanner(screen)?.banner ?? null;
}
