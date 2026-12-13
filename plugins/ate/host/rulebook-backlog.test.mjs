// The rulebook's backlog section and the skills' lines that match it (design note 4, section J; docs/SPEC.md L-196 and
// L-197): files the kit cannot read, so the sentences a planted bug can cut are held here, as host/setup-skill.test.mjs
// holds the setup skill's.
// Run with: node --test host/rulebook-backlog.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const RULEBOOK = at('../rulebook/RULEBOOK.md');
const PHASE = at('../skills/ate-phase/SKILL.md');
// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const RUN_LIFE = at('../skills/ate-phase/RUN_LIFE.md');
const PLAN = at('../skills/ate-plan/SKILL.md');
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};
const rulebook5 = () => section(textOf(RULEBOOK), '## 5.', '## 6.');
const rulebook6 = () => section(textOf(RULEBOOK), '## 6.', '## 7.');
const phase4 = () => section(textOf(PHASE), '## 4.', 'Adapted from');
const plan3 = () => section(textOf(PLAN), '## 3.', '## 4.');

test('PUB P8 S8r: a question only the operator can answer goes to the backlog through the tool, at once, never as a stop first', () => {
  const sentence = 'A question only the operator can answer goes to the backlog through the tool, at once when it appears, never as a stop first.';
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
  assert.ok(phase4().includes(sentence), "the phase skill's question line");
});

test('PUB P8 S8r: a choice goes on with its recommendation and settles by the timer in approved categories only', () => {
  const sentence = 'A choice goes on with its recommendation and settles by the timer in approved categories only.';
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
  assert.ok(phase4().includes(sentence), "the phase skill's question line");
  assert.ok(plan3().includes("before ATE's quiet timer runs out"), "the plan skill's categories question names the quiet timer");
});

test('PUB P8 S8r: the agent ends 🔵 naming the item id only when nothing else can go on', () => {
  // Rewritten for S13ar (2026-11-22): the line names the whole banner to end on, as the reader takes it (V13-870).
  assert.ok(rulebook6().includes('End 🔵 HANDOFF STOP naming the item id only when nothing else can go on.'), "the rulebook's section 6");
  // Rewritten for S13c-2 (2026-11-13): the 🔵 line names the operator's ways (C04's fix (2)); for Phase 17 slice G's turn
  // 12 (DECISIONS 561): the box and the chat, no typed verb.
  assert.ok(rulebook5().includes("the operator's answer to the item, in the box or in their own words in the chat (§6), unparks it"), "the rulebook's 🔵 line is reworded to the answer");
  assert.ok(phase4().includes('naming the item id'), "the phase skill's 🔵 line");
});

// Rewritten and renamed for S10ad-2c (2026-10-30): the operator's own words in the chat, passed through the tool's
// `answer`, are one of the operator's ways (DECISIONS 2026-10-30, S10ad-1's return (4) and slice S10ad-2c's brief (3)(f)).
test('PUB P8 S8r: the agent never writes the backlog and never answers an item on its own', () => {
  assert.ok(rulebook6().includes('Never write the backlog, never answer an item on your own.'), "the rulebook's section 6");
  // Rewritten for S13c-2 (2026-11-13): the chat answer's tool is named in full, `mcp__ate__ate_change` (C04's fix (2)); for
  // Phase 17 slice G's turn 12 (DECISIONS 561): the box and the chat, no typed verb.
  const ways = "an item is answered, closed or settled only by the operator (in the box or in their own words in the chat, which you pass through `mcp__ate__ate_change`'s `answer`) and by the timer.";
  assert.ok(rulebook6().includes(ways), "the rulebook's section 6 names the operator's ways");
});

test('PUB P8 S8r: a credential is named, never pasted', () => {
  assert.ok(rulebook6().includes('A credential is named, never pasted.'), "the rulebook's section 6");
});

test('PUB P8 S8r: never 🔵 for the QA sign-off', () => {
  // Rewritten for S13ao (2026-11-20): the bar is on a 🔵 of the session's own; the one 🔵 that names the QA sign-off is ATE's (C16; docs/SPEC.md L-268).
  // Rewritten for S13ar (2026-11-22): the bar names the whole banner, as the reader takes it (V13-870).
  // Rewritten for Phase 17 slice F (DECISIONS 693 (3), 699): that 🔵 is the one ATE's end line gives after the last phase's PASS.
  assert.ok(rulebook6().includes("Never 🔵 HANDOFF STOP on your own for the QA sign-off, which is ATE's item, answered after the work: the one 🔵 that names it is the one ATE's end line gives after your last phase's PASS (§5)."), "the rulebook's section 6");
  assert.ok(phase4().includes('Never 🔵 HANDOFF STOP on your own for the QA sign-off.'), "the phase skill's 🔵 line");
  assert.ok(!rulebook5().includes('the QA pass'), "the rulebook's 🔵 line no longer lists the QA pass");
});

test('PUB P8 S8r2: a small choice outside the approved categories is a goal and waits', () => {
  const sentence = 'Outside the approved categories, a small choice you must ask is a goal, and it waits.';
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
  assert.ok(phase4().includes(sentence), "the phase skill's question line");
  assert.ok(!rulebook6().includes('you settle yourself'), "the rulebook's section 6 no longer has the agent settle an out-of-category choice");
  assert.ok(!phase4().includes('you settle yourself'), "the phase skill's question line no longer has the agent settle an out-of-category choice");
});

test("PUB P8 S8g rulebook: ATE raises the plan's own items and names them on the kick line; the agent parks on one by its id and never raises it again", () => {
  assert.ok(rulebook6().includes("ATE raises the plan's own items: the P0 lines, a phase's `HITL flags` and the QA sign-off."), "the rulebook's section 6");
  assert.ok(rulebook6().includes('The kick line names each open item of your phase by its id.'), "the rulebook's section 6");
  assert.ok(rulebook6().includes('Park on such an item by its id, and never raise it again.'), "the rulebook's section 6");
});

// Rebased for Phase 22 (L5-2): the clause names the wait on a helper of the run that is still out (loop.ts `decide`).
test("PUB P10 S10l rulebook: a turn that ends with no banner halts the run, but while a helper of the run is out and for the reply to the operator's message after an interruption, and the setup skill quotes the clause whole", () => {
  const clause = 'a turn that ends with none halts the run, unless a helper of the run is still out: ATE then waits on that helper; and except your reply to a message the operator sends after interrupting you: ATE then starts the phase again.';
  assert.ok(rulebook5().includes(clause), "the rulebook's section 5");
  assert.ok(textOf(at('../skills/ate-setup/SKILL.md')).includes(`"${clause}"`), "the setup skill's quote of the rulebook");
});

// Phase 10 slice S10s (v7-plan §G item 10; the stuck audit's fix 4): the two rules, each in the rulebook and the phase skill.
test("PUB P10 S10s rulebook: a choice's options are outcomes you carry out on your next kick, never an act outside ATE", () => {
  const sentence = "A choice's options are outcomes you carry out on your next kick, never an act outside ATE, such as re-arming the run or editing the plan.";
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
  assert.ok(phase4().includes(sentence), "the phase skill's question line");
});

test('PUB P10 S10s rulebook: a 🔵 names on its banner line only the item ids the phase waits on, since ATE parks the phase on those', () => {
  const sentence = 'A 🔵 names on its banner line only the item ids the phase waits on, since ATE parks the phase on those.';
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
  assert.ok(phase4().includes(sentence), "the phase skill's 🔵 line");
});

// Phase 10 slice S10t (D:205, "rulebook and backlog code"; D:227 point 1): a choice answered in the operator's own words.
test("PUB P10 S10t rulebook: a choice may come back answered in the operator's own words, and its follow-up carries them to the phase", () => {
  const sentence = "A choice may come back answered in the operator's own words instead of one of its options; its follow-up on the kick line carries those words, so carry out what they ask in your phase as you would an option, and raise a goal naming the follow-up where they ask for more than your phase can do.";
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
  assert.ok(section(textOf(PHASE), 'The line ATE sent', '## 1.').includes(sentence), "the phase skill's kick line");
});

// Phase 10 slice S10ab-b (DECISIONS 2026-10-27, the tool's fences): the rulebook's sentence on Claude's settings tool.
test("PUB P10 S10ab rulebook: ATE's settings tool's paragraph names its acts, the run's start with its held kickoff and Undo among them, and the ones never done unasked, says any other act may be done unasked where it is needed and is said in the reply, and says the other roles' models and efforts (the main session's effort aside), and the checker's effort, are not settable in this version", () => {
  // Rewritten for Phase 20 slice D (DECISIONS 874 (8)): the title sets the main session's effort aside, as the sentence does.
  // Rewritten for S10ad-1 (2026-10-30): the tool answers a backlog item in the operator's words.
  // Rewritten for S10ad-2c (2026-10-30): the tool's undo also takes back an answer passed, while its Undo shows.
  // Rewritten for S10ae-2 (2026-10-31): the tool's undo names the answer's minute.
  // Rewritten for S13c-2 (2026-11-13): a message that answers an open item goes through the tool named in full, never a command handed to the operator; nothing is recorded where no item or an unclear one is answered; the box's press is the tool's refusal (C04's fix (2)).
  // DECISIONS 545, 608 (4): the paragraph names the tool's acts as its description does.
  // DECISIONS 560: the tool sets Yolo and office hours at once, with the box's Undo.
  // DECISIONS 616 (5): the tool starts a plan's run when asked, its kickoff held a minute with the box's Undo.
  // DECISIONS 621 (3), 623 (2): office hours by their words; a credential's or a qa item's Done or Skip when asked.
  // DECISIONS 657 (5), 662 (2): the tool undoes ATE's setup when asked, never unasked.
  // Rewritten for Phase 20 slice D (DECISIONS 874 (1), (8)): the paragraph names the new acts and settings (effort, notify, until, hide-band and show-band, pause-after and pause-after-off), and the main session's effort is no longer among the roles' efforts not settable.
  // Rewritten for Phase 20 slice D (DECISIONS 874 (8)): only the resume after until is reached sets it back to all.
  const sentence = "ATE's settings tool is `mcp__ate__ate_change`. It sets Compact at, Max restarts, Wake if idle for, Auto-answer after, the checker's model, Yolo or office hours, the main session's effort on a run's turns (`effort`) and which notices reach the operator (`notify`), both on this machine only, and how far the run goes (`until`, which the resume after it is reached sets back to `all`), hides or shows the band on the operator's ask (`hide-band`, `show-band`), undoes the newest change, stops the run, pauses it at once or after this phase (`pause-after`; `pause-after-off` cancels it), resumes a paused or halted run, unlocks a rule file for one edit, sets ATE up in this project when the person asks for it (`setup`), and undoes ATE's setup of this project (`setup-undo`), only when the operator asks for it. It starts a plan's run when the operator asks, its kickoff held for a minute with the box's Undo, which stops the run and kicks nothing. Never do these unasked: start a run, resume a paused or halted run, say a key is in place, sign off the QA, undo ATE's setup, or change a goal. Every other act may be done unasked where it is needed, since each can be undone; say each act you make in your reply. A set of Yolo or office hours applies at once, with the box's Undo for its first minute; Yolo takes on or off, and office hours words such as `17:00-22:00 daily`, or `off`. When the operator's own message answers an open item, a choice among them, pass their answer through `mcp__ate__ate_change`'s `answer`, with the item's id and their own words; never hand the operator a command as the way to answer. Where the message answers no item, or you cannot tell which item it answers, record nothing and say so in words; where it helps, ask which item the operator means. Pass a credential's or a qa item's Done or Skip through `answer` only where the operator asks for it, with `value` `done` or `skip` and `words` their words that asked; never pass a key's own value. The tool's `undo` takes back the newest change: an answer, the operator's own or one you passed, or a set of Yolo or office hours, whose Undo the box shows, in its first minute; past that minute, your last change of another setting. The other roles' models and efforts (the main session's effort aside), and the checker's effort, are not settable in this version: say so in words, with no call.";
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
});

test("PUB P8 S8h rulebook: ATE's line after the operator's answering message names the run's state, and a complete run ends the turn 🟢", () => {
  // Rewritten for S13ar (2026-11-22): the line names the whole banner to end on, as the reader takes it (V13-870).
  const sentence = "Where the operator's own message answered an item, ATE's line after it (`ATE: <id> answered by this message.`) names the run's state: where it says the run is complete, end your turn 🟢 COMPLETION STOP.";
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
});

// Phase 13 slice S13c-2 (C04's fix (2), inventory line 316; the evidence file's entry of 2026-11-13 08:49 UTC, ruling 1): the
// rulebook and the phase skill say one thing with ATE's line below a chat message (S13c's `openLine`): a chat answer goes
// through `mcp__ate__ate_change`'s `answer`, no command is handed to the operator as the way to answer, and nothing is
// recorded on a guess.
test("PUB P13: note 4's words: a chat answer goes through mcp__ate__ate_change's answer, named in full, with the item's id and the operator's own words, and ATE's line names the open items", () => {
  const sentence = "When the operator's own message answers an open item, a choice among them, pass their answer through `mcp__ate__ate_change`'s `answer`, with the item's id and their own words; never hand the operator a command as the way to answer.";
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6, the settings tool's paragraph");
  assert.ok(rulebook6().includes("in their own words in the chat, which you pass through `mcp__ate__ate_change`'s `answer`)"), "the rulebook's section 6 names the tool in full among the operator's ways");
  assert.ok(rulebook6().includes("Where it answered none, ATE's line after it names each open item by its id and kind."), "the rulebook's section 6 says what ATE's line names");
  assert.ok(!textOf(RULEBOOK).includes("the tool's `answer`"), "no unnamed tool's `answer` is left, which read as `mcp__ate__ate_backlog`'s");
});

test("PUB P13: note 4's words: the rulebook names the box and the chat as the ways to answer, hands the operator no command as the way to answer, and no line of it names /ate answer", () => {
  // The typed `/ate answer` gets the five commands' usage, so no line names it.
  const ways = "in the box or in their own words in the chat";
  assert.ok(rulebook6().includes(`The operator answers an item ${ways}, and ATE's quiet timer settles a choice the operator leaves.`), "the rulebook's section 6 names the ways where it names the backlog tool");
  const ban = 'never hand the operator a command as the way to answer.';
  assert.ok(rulebook6().includes(ban), "the rulebook's section 6 forbids handing the operator a command");
  const lines = textOf(RULEBOOK).split('\n').filter((line) => line.includes('/ate answer'));
  assert.deepEqual(lines.map((line) => line.slice(0, 80)), [], 'no rulebook line names /ate answer');
});

test("PUB P13: note 4's words: where the message answers no item, or the item is unclear, nothing is recorded and the agent says so", () => {
  const sentence = 'Where the message answers no item, or you cannot tell which item it answers, record nothing and say so in words; where it helps, ask which item the operator means.';
  assert.ok(rulebook6().includes(sentence), "the rulebook's section 6");
  // Rewritten for Phase 17 slice G's turn 4 (DECISIONS 623 (2)): a credential's or a qa item's Done or Skip through the tool when asked.
  assert.ok(rulebook6().includes("Pass a credential's or a qa item's Done or Skip through `answer` only where the operator asks for it, with `value` `done` or `skip` and `words` their words that asked; never pass a key's own value."), "the rulebook's section 6 names when the tool takes a credential's or a qa item's Done or Skip");
});

test("PUB P13: note 4's words: the phase skill's 🔵 line names the operator's ways, and its message line passes a chat answer through mcp__ate__ate_change's answer where ATE took none", () => {
  assert.ok(phase4().includes("the operator's answer to the item, in the box or in their own words in the chat (which you pass through `mcp__ate__ate_change`'s `answer`), unparks it, and the answer comes back to you on the line."), "the phase skill's 🔵 line");
  assert.ok(phase4().includes("Where ATE's line below it says the item was answered, acknowledge it in one line and go on with your phase: ATE routes it."), "the phase skill's message line keeps ATE's routing where ATE answered");
  const sentence = "Where no item was answered and the message answers one of the open items (ATE's line names each by its id and kind), pass the operator's own words through `mcp__ate__ate_change`'s `answer` with the item's id, never by handing the operator a command, and go on with your phase; where you cannot tell which item it answers, record nothing and say so.";
  assert.ok(phase4().includes(sentence), "the phase skill's message line passes the answer");
});

// Phase 13 slice S13ao (C15 and C16, inventory lines 441 to 463; docs/SPEC.md L-267 and L-268): the rulebook and the phase
// skill say one thing with the claim through ATE's tool: a done and proven phase is claimed by `mcp__ate__ate_backlog`'s
// `claim`, the turn ends on the banner ATE's answer names, the checker's notification and output are ATE's to read, and
// no 🟢 is said while items wait.
test('PUB P13: C15 words: the rulebook claims a done and proven phase through the backlog tool and ends the turn on the banner ATE answers', () => {
  const claim = "A phase that is done and proven, its evidence and handoff written and, where the project is a git repository, committed with the phase's work by path, you claim through ATE's tool, not with a banner of your own: from the main loop, call `mcp__ate__ate_backlog` with `action: 'claim'`, then end the turn with the banner ATE's answer names, as the answer gives it.";
  assert.ok(rulebook5().includes(claim), "the rulebook's section 5 names the tool, its action and the banner ATE's answer names");
  // Rewritten for S13ar (2026-11-22): each banner the session is told not to end on is named whole, as the reader takes it (V13-870).
  assert.ok(rulebook5().includes("While ATE's checker works, your last line then reads `⏳ HANDS OFF STOP — awaiting ATE's checker on phase <n>`, never a 🟡 COMPACTION STOP."), "the rulebook's section 5 names the last line while the checker works");
  assert.ok(rulebook5().includes('Where the tool answers `ATE took nothing: <why>.`, no claim stands: act on the reason it gives, and never end 🟡 COMPACTION STOP to get round it.'), "the rulebook's section 5 says what a refused claim is");
});

test('PUB P13: C15 words: a 🟡 of the session is still read as the claim and stands as a false last line while the check runs', () => {
  assert.ok(rulebook5().includes('- `🟡 COMPACTION STOP`: the claim made bare, with no call of the tool. ATE still reads it as your claim that the phase ATE started is done and proven, its evidence and handoff written, but it stands as a false last line while the check runs: claim through the tool instead.'), "the rulebook's 🟡 line");
  assert.ok(rulebook5().includes("ATE's checker decides the claim, made either way (a run armed without one records it): on a PASS, ATE records the row, renders the ledger, compacts the context and starts the next runnable phase; on a FAIL, it starts the same phase again with the checker's reasons, up to five attempts."), "the rulebook's 🟡 line says what ATE does with the claim");
  // Rewritten for S13ar (2026-11-22): the context's end names the whole banner to end on, as the reader takes it (V13-870).
  assert.ok(rulebook5().includes('Unproven work with the context spent is never claimed, by the tool or by a 🟡: write the state to disk and end ⏳ HANDS OFF STOP.'), "the rulebook's section 5, the context's end");
  assert.ok(rulebook5().includes('Inside the approved plan a passed phase is never a reason to stop: claim it through the tool and the next phase starts.'), "the rulebook's section 5, a passed phase");
  assert.ok(!rulebook5().includes('end it 🟡'), 'no line of section 5 tells the session to end a phase 🟡');
});

test('PUB P13: C15 words: the checker notification and output are for ATE to read and the check is reported from the line ATE sends', () => {
  assert.ok(rulebook5().includes("The checker's task notification and its output file are ATE's to read, not yours: never take either as the verdict, and never report a check from them."), "the rulebook's section 5");
  // Rewritten for S13ar (2026-11-22): the turn the notification starts ends on the whole banner, as the reader takes it (V13-870).
  assert.ok(rulebook5().includes("ATE reads the verdict, and you report the check from ATE's own line, the kick after a PASS or a FAIL; until it comes, a turn the notification starts ends ⏳ HANDS OFF STOP again."), "the rulebook's section 5 names ATE's line");
  assert.ok(phase4().includes("- After the claim: the checker's task notification and its output file are ATE's to read, not yours."), "the phase skill's line after the claim");
  assert.ok(phase4().includes("Never take either as the verdict, and never report a check from them: ATE's own line, the kick after a PASS or a FAIL, tells you how the check ended, and a turn the notification starts ends ⏳ HANDS OFF STOP again."), "the phase skill names ATE's line");
});

test('PUB P13: C16 words: no 🟢 while items wait and the 🔵 ATE answers at the end of the run is the right end', () => {
  // Rewritten for S13ar (2026-11-22): the 🔵 to end on is named whole, as the reader takes it (V13-870).
  // Rewritten for Phase 17 slice F (DECISIONS 693 (3), 697 (3), 699): every claim's answer names ⏳, and the end's 🔵 comes
  // after the last phase's PASS, on ATE's end line. The 🔵 line's "when ATE names it" is the end line too (DECISIONS 700 (2)).
  const end = "End on it only when ATE's own line says the run is complete, and never while items wait on the operator: where items hold the run's end, the `🔵 HANDOFF STOP` naming them, the QA sign-off among them where it is open, comes after your last phase's PASS, on ATE's end line, and you end on that 🔵 HANDOFF STOP, naming them.";
  assert.ok(rulebook5().includes(end), "the rulebook's 🟢 line");
  assert.ok(rulebook5().includes("Use it only when the work cannot go on without it, or when ATE's end line names it after your last phase's PASS, and never on your own for the QA sign-off;"), "the rulebook's 🔵 line");
  assert.ok(rulebook6().includes("the one 🔵 that names it is the one ATE's end line gives after your last phase's PASS (§5)."), "the rulebook's section 6");
  assert.ok(phase4().includes("Every claim ends on the ⏳ HANDS OFF STOP its answer names, the last phase's too: the end's `🔵 HANDOFF STOP` (where items hold the run's end, naming them, the QA sign-off among them where it is open) or `🟢 COMPLETION STOP` comes after the PASS, on ATE's line, as \"The end\" in `RUN_LIFE.md` reads it."), "the phase skill's line after the claim");
  // Rebased for Phase 17 fix turn T9 (DECISIONS 808 (A) (3)): that banner comes once the page is committed, as the end kick's held line says.
  assert.ok(textOf(RUN_LIFE).includes("never sign it off, never say it is signed off, and end on the banner ATE's line names for it, once the page is committed."), "the phase skill's end names ATE's line");
  assert.ok(phase4().includes("End `🟢 COMPLETION STOP` only when ATE's own line says the run is complete."), "the phase skill's 🟢 rule");
});

test('PUB P13: C15 words: the phase skill claims through the backlog tool and never ends on a 🟡 of its own', () => {
  // Rebased for Phase 17 fix turn Q (DECISIONS 748 (D) (4)): the phase is claimed once done, proven and committed.
  assert.ok(phase4().includes("- Done, proven and committed (§3): claim the phase through ATE's tool. From the main loop, never from a helper, call `mcp__ate__ate_backlog` with `action: 'claim'`, then end the turn with the banner ATE's answer names, as the answer gives it: `⏳ HANDS OFF STOP — awaiting ATE's checker on phase <n>` while the checker works, never a `🟡 COMPACTION STOP` of your own."), "the phase skill's claim line");
  assert.ok(phase4().includes('ATE still reads a 🟡 or a 🟢 of your own as the claim, but it stands as a false last line while the check runs.'), "the phase skill's claim line names the false last line");
  // Rewritten for S13ar (2026-11-22): the banner never to end on is named whole, as the reader takes it (V13-870).
  assert.ok(phase4().includes('Where the tool answers `ATE took nothing: <why>.`, no claim stands: act on the reason it gives, and never end 🟡 COMPACTION STOP to get round it.'), "the phase skill's claim line says what a refused claim is");
  assert.ok(textOf(PHASE).includes("to a claim through ATE's tool that ATE's checker decides."), "the phase skill's description");
  assert.ok(!phase4().includes('end with `🟡 COMPACTION STOP`'), "the phase skill no longer ends a done phase on a 🟡");
});
