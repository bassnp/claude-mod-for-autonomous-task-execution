# TODO_«NAME»
> Created «date» · Records: todo-ops/«NAME»/ · Run it with: /ate run «NAME»
> Drawn from: «BRIEF_<NAME>.md · Build with Sonnet: <yes or no, as the brief says>: only where the plan was drawn from a brief; else delete this line»

## Deadlines (two dates only)
- Final deadline: «the date everything is due by, with its time and zone where the operator gave them, in the operator's words; or: none set, as soon as possible»
- Current task: «the task in hand and when it is due; at planning, Phase 0, due once started plus its expected duration»

Every requirement and deliverable is finished as soon as possible before the final deadline: the sooner, the better. No phase carries a date of its own; each says how long it takes once started.

## Objective
«the goal in the operator's words, then what done looks like, in a few lines»

## Constraints
- «a rule the work must keep: a version, a style, a file never touched» (from: «the goal as typed; the operator's answer, by its number; or a project rule file, by its path»)
- «New packages: need a yes (fine: <the packages the operator named as fine, comma-separated>) (from: the operator's answer, by its number): only where the operator said so in planning; else delete this line»
- «Context rebuild: off (from: the operator's answer, by its number): only where the operator said so in planning; else delete this line»
- «Sonnet builder: on (from: the operator's answer, by its number, or the brief, BRIEF_<NAME>.md): only where the operator asked for it, in planning or in the brief; else delete this line»

## Out of scope (this list is the definition of done)
- «a thing that will not be built, so the plan is done without it»

## Threat model
«the trust boundaries the work touches and what guards each, or the literal: none: no trust boundary is touched»

## Phases

### Phase 0: Prerequisites
- Slice type: horizontal: what only the operator can supply, and the local environment, before any build
- Expected duration: «how long this phase takes once started, as well as you can judge it; never a date»
- Scope / Why: «the environment the build needs (dependencies, a local database, a dev server, seed data) and why»
- Prerequisites:
  - P0.1 credential: «a credential, an account or an access, by name, never its value»
  - P0.2 goal: «a decision only the operator makes»
  - «one line per item, numbered P0.1, P0.2, ... in order; when nothing is needed, delete the items and write the line above as: - Prerequisites: none»
- Approved choice categories: «the kinds of small choice the operator approved, separated by commas, or none»
- Executable assertions: «the commands that prove the environment is ready, and the result a machine can compare»
- Live behavioral probe: «what someone can watch working once the prerequisites are in place»
- Runner tier: ate:opus-high
- HITL flags: none
- Needs: none

### Phase «n»: «title»
- Slice type: «vertical: what it crosses, from the data to what the user sees; or horizontal: why a layer-only phase is right here»
- Expected duration: «how long this phase takes once started, as well as you can judge it; never a date»
- Scope / Why:
  - «the work and the reason, one line per item»
- Executable assertions: «the exact commands and the result a machine can compare: an exit code, printed text»
- Live behavioral probe: «the behaviour someone can watch; a file that exists does not count»
- Runner tier: «one of ate:opus-high, ate:opus-xhigh, ate:opus-max, ate:sonnet-high; ate:sonnet-builder, only in a plan with the Sonnet builder line; or inline, only where the operator asked for it»
- HITL flags: «none; or items separated by "; ", each goal: ..., credential: ... or qa: ...; the last phase ends its line with qa: QA sign-off: what the operator tries»
- Needs: «phase 0, phase 1, P0.1: every earlier phase by default, plus the Phase 0 ids it uses»
- «Touches: none: only on a phase on ate:sonnet-builder, which fixes no interface, contract or data shape later phases build on and touches no sign-in, payments or secrets; else delete this line»
