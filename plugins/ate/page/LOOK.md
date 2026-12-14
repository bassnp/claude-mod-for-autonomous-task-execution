# The plan page: how to draw it in ATE's look

ATE ships one look for every project's plan page (DECISIONS 555): the operator's kit, generalized. `kit.css` holds
every class named here; `plan.html` is the page to start from, with the style block, the font line, the page parts
and the status block's two markers in place. The look is the same for every plan; the content is this plan's.

## 1. What the page answers, in this order

1. **What do I do now?** The reader's own next steps, exactly as typed or clicked.
2. **The final deadline, the current task's, and how long each part takes once started.** Two dates only (DECISIONS
   551): no phase carries a date of its own, and the page never gives a comfortable one. Everything is finished as
   soon as possible before the final deadline.
3. **Who does what, from start to finish?** Swim lanes.
4. **How does one cycle of the work run?** One flow, drawn once, named in words after.
5. **What exists after each part?** Each phase's result, with its check written as statements the reader could test.
   Where the plan's Constraints carry `- Sonnet builder: on (from: …)`, each phase also says who builds it, from its
   `Runner tier`: `built by the Sonnet builder`, `built by Opus` (an `ate:opus-` tier) or `built by the main session`
   (`inline`); and where the page shows what the operator set, it names that line with its source. A plan without the
   line is drawn exactly as before.
6. **What does the finished thing look like?** The system, its screens, its main flows.
7. **What can move the deadline, and how do I tell the work is on plan?** And what is still open, in its own list.

Each figure and each section earns its place by answering one of these questions for this plan. There is no set
number of figures, sections, words or screens: draw what this plan needs to be understood, and cut what has no
picture and no step for the reader, or fold it into a table. A small plan makes a small page.

## 2. The page's parts

- Start from `plan.html`. Keep its order: `<title>`, the viewport meta, the one `<style>` (`kit.css` whole and
  unchanged), the font link, then `<div class="page">`. No `<!doctype>`, `<html>`, `<head>` or `<body>`, no script.
- Replace every `«…»` with this plan's words, or delete the part it stands in. The checker (`node
  "${CLAUDE_SKILL_DIR}/check-plan.mjs" todo-ops/<NAME>/plan.html`) fails a page with one left.
- **The status block** stands between `<!-- ate-status -->` and `<!-- /ate-status -->`, each once, in that order.
  ATE writes the text between them from the run's record each time a phase's status changes; an edit there is
  overwritten. Never move, copy or retype the two markers, and never write between them once the run has started.
- Never write a colour in the markup or in a new rule: use the tokens. A new token needs a light value on `:root` and
  a dark value in both dark blocks of `kit.css`; then it goes in a `<style>` rule after the kit's, never in the kit.

## 3. The idea

- A ruled schedule sheet on a cool ground. Lines are thin, positions are exact, nothing is decoration.
- One family in three cuts: IBM Plex Sans for reading, Plex Sans Condensed inside drawings and for labels in
  capitals, Plex Mono for lengths of time, dates and anything typed.
- One accent, orange (`--you`): the operator must do this, and it is still open. Nothing else wears it. A step of
  the operator that is done loses the accent.
- Three channels, never mixed: **shape** says the kind of step, **outline colour** says whose lane it is in, **fill**
  says its status. Order runs left to right. The five lanes always run top to bottom in the same order.

## 4. The five lanes

Always these five, in this order, with these words. A lane with nothing to do in a drawing stays in, empty.

| No | Name | Key | Outline | Who |
|---|---|---|---|---|
| 1 | You | `k1` | `in1` | the operator |
| 2 | The session | `k2` | `in2` | the Claude Code session that plans and runs the work |
| 3 | ATE itself | `k3` | `in3` | ATE's hooks: the record, the ledger, the band, the checker's start |
| 4 | Agents | `k4` | `in4` | the builders and the checkers the session or ATE sends |
| 5 | Outside | `k5` | `in5` | services, accounts and machines outside the project |

The lane colour appears in two places only: the 10 by 10 key square beside the lane name, and the outline of the
boxes in that lane. Text never wears a lane colour. Lane 1 and the accent are the same colour, on purpose.

## 5. The grid

- **Wide drawing**: `viewBox="0 0 1200 H"`, class `dwg dwg-wide`, inside `<div class="fig-scroll">`, which keeps it at
  1056 px or more so its smallest text stays readable; on a phone the reader swipes sideways, and the figure head's
  "Swipe sideways to see the whole drawing." shows by itself. Lane names x 0 to 128 (key square at x 12, name at x
  28); a ruler 40 high above the lanes; lanes 80 high, odd ones `ln`, even ones `ln-alt`, a `ln-rule` between; the
  first part's ruler at y 4, lanes from y 44, box centres at y 84, 164, 244, 324 and 404.
- **A step box**: 128 wide, 44 high, corner 2, 18 below its lane's top rule; line 1 (`t`) at the box centre −3, line 2
  (`t2`) at +12.5, both 10 in. It holds about 19 characters in line 1 and 22 in line 2: longer words take a box 184
  wide or two columns. A channel of 36 between columns carries one upright run.
- **Narrow drawing**: `viewBox="0 0 360 H"`, class `dwg dwg-narrow`, for a detail, a state diagram or a screen map; it
  never scrolls. A flow longer than about six columns is cut into parts (Part A, Part B), each repeating the ruler
  and the lanes, joined by lettered connectors (`cn`).
- The page itself never scrolls sideways; tables go in `<div class="tbl-scroll">`.

## 6. Kinds of step, and status

| Kind | Shape | Classes |
|---|---|---|
| Your step | box filled with the accent, white words | `bx bx-you`, text `on` |
| A step of work | plain box, its lane's outline | `bx in2` (or its lane) |
| A check | a box with a 24-wide cell at its left holding a tick; words 32 in | `bx in4`, `ck in4`, `ck-tick in4` |
| An outside service | dashed outline, corner 12 | `bx bx-out in5` |
| A thing that waits | dotted outline, a hatched cell 16 wide; words 25 in | `bx bx-wait`, `hatched` |
| Stopped, at risk | red outline, warning mark top right | `bx bx-risk`, `risk-mark`, `risk-bang` |
| A milestone | solid diamond 22 across, its name beside it | `ms` |

Status is fill, never hue alone. In text and tables use the marks, each a shape plus a word: `mark mark-done` Done,
`mark-hand` In hand, `mark-next` To come, `mark-wait` Waits, `mark-risk` At risk or Stopped, `mark-you` Yours to do,
`mark-est` estimate. On a box: `mk-done`, a 9 by 9 square in its top right corner; `bx-hand` and a half-inked square
for in hand. Red is the only status hue: keep it for at risk and stopped, never for emphasis. The status block uses
the same marks, written by ATE.

## 7. Arrows

- A hand-over is `ar`, solid, with the figure's marker `<id>-ah`; a report or word is `ar-rep`, dashed, marker
  `<id>-ahr`, ending on a `ring` when it reaches you; a leader is `ar-note`, dotted, no head.
- Same column: one straight upright arrow, box edge to box edge, at the centre. Otherwise leave the right edge at the
  box centre's height, turn in the channel, enter the next box's left edge at its centre. Right angles only. Stop the
  line 1 short of the box so the head touches the outline.
- Every arrow has a label (`al`): one to three words, lower case, no full stop, a verb or a result ("passes",
  "the word"). Put it 6 right of the upright run (`end` on the left when there is no room). Never on a line, never
  across a cut line.

## 8. Time: lengths, not dates

- A phase is drawn by how long it takes once started, never by a date. Where a picture of time helps, draw the
  phases in the order the run takes them, as bars whose lengths follow their expected durations, each length in mono
  beside its bar ("about 2 h", "40 min"), on no calendar axis. Say in the caption that each length is an estimate.
- The final deadline stands in the masthead's tile and in the text as a date (`<span class="date">`), never as a line
  on a chart of phases. The current task's deadline is the status block's: the phase in hand, its start and its
  expected duration.
- A sitting of the operator is an accent dot (`sit`) beside the phase it belongs to, with its length in mono; once
  done, `sit-done`.
- A thing that waits is a hatched band in its own row, with a few words on what it waits for.

## 9. States and screens

- **State**: a box 32 high with round ends (`sn`, `rx` 16), its name in the middle (`t mid`). The state the thing is
  in now: `sn-now`; one that waits for the operator: `sn-you` with `on` text. Start: a solid dot (`sn-start`, r 5).
  End: a ring (`sn-end`, r 7) with a dot of 3.5 inside. Arrows `ar`, labelled with what makes the change.
- **Screen**: a box (`sc`) with a title bar 18 high (`sc-bar`), its name in the bar and what is on it below in `t2`.
  The screen where the operator acts: `sc-you`; one a later phase builds: `sc-later`.

## 10. Words in a drawing

`t` 12.5 bold (line 1 of a box, lane names), `t2` 11.5 (line 2), `t3` 11.5 quiet (side notes), `al` 11.5 (arrow
labels), `tm` and `tm-b` 11 mono (lengths of time; `tm-b` for one the reader steers by), `tc` 11 capitals ("Part A",
column heads); `on` and `on-ink` for words on an accent or ink fill; `mid` and `end` to centre or right-align. Nothing
below 11. A label is one to three words; a sentence belongs in the caption.

## 11. Ids, order, and what a render must show

- Every figure has an id (`f1`, `f2`, …), and every id inside it starts with that id (`f2-ah`). Ids are unique in
  the page.
- Draw in this order: grounds and bands, rules, lines and arrows, boxes, labels. Put every box and its words in one
  `<g>`, the `<rect>` first; words outside any box go in `<g data-free>`.
- Each svg has `role="img"` and an `aria-label` saying what the picture shows. No `<style>`, `<script>` or
  `<foreignObject>` inside an svg.
- A render must show, in light, in dark and at phone width: no label clipped, overlapping another or spilling out of
  its box; no text smaller than 9.5 px as drawn; the page not scrolling sideways; the two themes giving the same
  colours where they should. Then look: no lint sees an arrow that points at the wrong box.

## 12. Figure, legend, caption

Every drawing sits in `<figure class="fig" id="…">`: a head (`fig-no`, `fig-name`, `fig-meta`, `fig-swipe`), the
drawing, a legend, a caption. The legend shows each mark in the drawing once, drawn with the same classes in a small
`<svg class="key" viewBox="0 0 34 16">`; lanes need none. The caption starts with one bold sentence saying the
figure's one claim, then plain sentences with what the drawing cannot say, as short as that allows. Mark every
estimate as one.

## 13. Words on the page

- Say "you". Short, plain sentences, the way a knowledgeable person talks to the operator. No internal codes, no
  tool jargon; name a thing the same way every time.
- No person's name, no account or team name, no address of any kind, no machine's name: "your domain", "the private
  repository".
- State only what the plan's files say (`TODO_<NAME>.md`, `DECISIONS.md`, `PLANNING.md`). Where a design and the plan
  differ, the plan wins, and the page says what each says. Every duration is an estimate: say so once in the text
  and mark it in tables with `mark-est`. What is still open goes in its own short list, never papered over.
