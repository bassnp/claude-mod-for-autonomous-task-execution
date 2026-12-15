# Developing ATE

This page is for contributors: how the repo is laid out, how to run its two test suites and the plugin checks, and what to watch out for.

## The layout

- `plugins/ate/`: the plugin.
  - `hooks/`: the add-on itself, in TypeScript. `register.tsx` registers the hooks and the `/ate` command; `loop.ts` holds the pure logic; the other files are its parts (the backlog, office hours, setup, the guards' readers and so on).
  - `host/`: ATE's launcher (`launch.mjs`), the finder that starts programs never by bare name (`find.mjs`), the setup helper (`setup-files.mjs`), the pop-up script `toast.ps1`, the tables of cases and copied templates the kit tests load (`*.cases.mjs`), and the host suite's tests (`*.test.mjs`) with their stand-in for `claude` (`fake-claude.mjs`).
  - `skills/`: the internal skills `ate-idea`, `ate-plan`, `ate-refine-plan`, `ate-phase`, `ate-setup` and `ate-verify-dev-env`.
  - `agents/`, `rulebook/`: the five agent tiers (`opus-high`, `opus-xhigh`, `opus-max`, `sonnet-builder`, `sonnet-high`) and the rulebook sent with every request.
  - `tests/*.test.ts`: the kit suite, with its shared head and helpers in `tests/kit.ts`.

Every file of the add-on stays under 1 MiB: `claude plugin validate` skips its whole type check while one file is over that. `hooks/register.tsx` is the nearest (927,979 bytes on 2026-12-12); a host test fails where any file of `hooks/` or `tests/` reaches 1 MiB.
- `docs/`: [SPEC.md](SPEC.md), the behaviour spec, case by case; [KNOWN_LIMITS.md](KNOWN_LIMITS.md); and these pages.
- `.claude-plugin/marketplace.json`: the marketplace, `autonomous-task-execution`.

There is no `package.json` and no dependency. Write code with Node's built-ins only.

## Work in a clone that no session loads

If Claude Code loads ATE from your working folder (a local marketplace or `--plugin-dir` pointing at it), every change you make there reaches each project that loads it at its next session start, and a change made while a run is armed is a tamper at that run's next compare: it halts. Develop in a clone of your own, and install the published ATE from GitHub for real use.

## The kit suite

The kit suite, every `plugins/ate/tests/*.test.ts` file (their shared head and helpers in `tests/kit.ts`), runs the add-on inside Claude Code's test kit, with a fake session. From an empty folder, run:

```
claude plugin test <path to your clone>/plugins/ate
```

It needs Claude Code 2.1.295 or later. On 2026-12-12 it held about 2,640 tests; run as two parts at once, each on its own copy of the add-on, it took about 7 minutes (a single run takes longer).

What to know about the kit:

- **Its slowest tests take 4 to 5 seconds, near the test runner's 5-second limit,** so on a loaded machine a test can time out: run fewer parts at once (two, not four), and run a failing test alone before you look for a cause.
- **Read Settings' rows by their words,** `rows.find(row => row.startsWith(' Auto-answer'))`, as some tests in `loop-4.test.ts` do: tests that read a row by its place, or the whole table, change with every new row.
- **The kit cannot reach the compaction-cycle guard's caps:** its git answers are fixed per command, so no kit test drives the 2,000-file cap or the 100-file chunks of the guard's git reads.
- **The kit's agent start hands ATE no agent id,** so the success paths of the checker's and the final re-check's start are proven live only.
- **Some tests' comments cite `register.tsx` by old line numbers** (`R:<n>`, from a shorter file): the function names beside them are the guide.

## The host suite

The host suite is every `plugins/ate/host/*.test.mjs` file, on `node:test`. From `plugins/ate`, run:

```
node --test "host/*.test.mjs"
```

It needs Node.js 22 or later. On 2026-12-12 it held about 180 tests.

## The planted bugs

The two suites are measured with planted bugs: small changes to the add-on's code, each of which some test should catch. On 2026-12-12 the list held about 4,060 of them. The list and its runner are not in this repo; what the run found that no test pins is in [KNOWN_LIMITS.md](KNOWN_LIMITS.md), under "What the tests do not pin".

## The plugin checks

From the repo's root:

```
claude plugin validate plugins/ate --strict
claude plugin validate . --strict
claude plugin validate plugins/ate/skills --strict
```

The second checks the marketplace. `claude plugin validate plugins/ate --json` lists the add-on's gating hooks: each should have a catch.

## The type check

`plugins/ate/tsconfig.json` extends the type files Claude Code writes under `plugins/ate/.claude-plugin/types/` (git-ignored). A TypeScript type check run with it writes `.js` files beside the sources. Do not commit them, and delete them before Claude Code loads the folder: a change in the add-on's folder halts an armed run that loaded it from there.

## Tests that need you

The pop-up tests that set a time zone far from UTC are **Unverified**: the kit's runtime ignored `TZ` on the machine that wrote them, so the office-hours window was only tested at that machine's own offset. If you live far from UTC, please run the kit suite and report what you see.

## How a change is made

- A failing test first, then the code. Name each new test after the rule it holds.
- Update the case in [SPEC.md](SPEC.md) that the change touches, and its *Covered by* line, with the test's name.
- A limit you accept goes into [KNOWN_LIMITS.md](KNOWN_LIMITS.md).
- Both suites green and the plugin checks passing before you open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).
