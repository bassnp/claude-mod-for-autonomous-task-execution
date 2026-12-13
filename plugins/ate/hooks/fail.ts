import type { HookFailure } from 'claude-code'

import { reply } from './look'
import { operatorActShape, TOOL_ACTS } from './loop'
import { redact } from './redact'

// Fail closed (docs/SPEC.md L-95). A hook that fails (it throws, answers a shape its site refuses
// or outruns its budget) is skipped and the chain goes on without it, so a gating hook fails open unless its
// registration carries a `.catch`. Each gating hook's `.catch` is a function literal in register.tsx that calls one of
// these handlers. A handler answers at once, from the event and `next` alone, closed where its hook guards: it takes
// no `$` (the engine follows `$` only into functions of the file that registers the hook), so it awaits nothing, and
// the engine gives a catch one second, past which the hook is absent, that is, open. What follows the answer is
// `later`'s: register.tsx sets it off after the answer, best effort, as a `hook-failed` line and, where the hook lost a
// loop decision, a halt of the armed run. A `re-entry` is no fault (the hook was not run beneath its own frame, and a
// `$` call there rejects): from 2.1.309 the host skips it before any catch, so only an older host the version floor
// admits may hand one here; the handler answers, and nothing follows.

export type Failed = { hook: string; halt: boolean; reason: string }
export type Later = (failed: Failed) => void

// What a catch's `next` carries, as these handlers read it.
type Caught<R> = ((e: never) => R) & { readonly called: boolean; readonly error: HookFailure }

// The `/ate` verbs whose failure may have lost an operator's act or left a run half-changed: their failure halts. A
// retired verb typed (DECISIONS 561) runs nothing but the usage.
const HALTING_VERBS = ['arm', 'run', 'setup']

// Why the hook failed, as a line may show it.
const why = (error: HookFailure) => redact(error.message ?? error.kind).slice(0, 200)
const failedOn = (hook: string, error: HookFailure) => `the ${hook} hook failed: ${why(error)}`

function tell(later: Later, error: HookFailure, failed: Failed) {
  // Widened: 2.1.309 and later skip a re-entry before any catch (their kind names none); the floor admits older hosts.
  const kind: string = error.kind
  if (kind !== 're-entry') later(failed)
}

// `session.start`: the session starts as it would have; the armed run halts, since nothing would watch it.
export function startFailed<E, R>(later: Later, e: E, next: Caught<R>) {
  tell(later, next.error, { hook: 'session.start', halt: true, reason: failedOn('session.start', next.error) })
  return next(e as never)
}

// `prompt.submit`: a prompt with the shape of an operator's act is dropped, never passed on unread, and the run
// halts; any other prompt goes on. One that failed past its answer's step (`taken`, the gate closed or the halt cleared)
// may have been taken (L2-48-2): its drop and its halt say so and where to look. Any other may not have been taken, or
// may have been in part (an arming, a recorded answer, its saved message): its drop says so and where to look, true
// whether or not a write landed, a re-entry's too, and its halt names the failure alone.
export function promptFailed<R>(later: Later, e: { text: string }, next: Caught<R>, taken = false) {
  const isAct = operatorActShape(e.text)
  const may = 'may have been taken: the band and /ate status show where the run stands'
  tell(later, next.error, { hook: 'prompt.submit', halt: isAct, reason: `${failedOn('prompt.submit', next.error)}${taken ? `; the answer ${may}` : ''}` })
  if (next.called || !isAct) return next(e as never)
  return { drop: taken ? `ATE could not finish this answer (${why(next.error)}); it ${may}. Look there before answering again.`
    : `ATE failed on this message (${why(next.error)}); it may not have been taken, or may have been in part: the band and /ate status show where the run stands. Look there before sending it again.` }
}

// Where to look after a verb that may have written before it failed (L2-48-2), from the verbs' own replies; null for one
// that writes nothing (`status`, `plan`, an unknown word or a retired one).
function lookAt(verb: string): string | null {
  const status = '/ate status shows where the run stands'
  if (verb === 'setup') return `${status}, and the newest .pre-ate-archive/<id>/RESTORE.md says how to put its files back by hand`
  return HALTING_VERBS.includes(verb) ? status : null
}

// `command.run{ate}`: the command answers that it failed. A verb that acts halts the armed run; `status` does not. A verb
// that may have written says it may have stopped part-way, and where to look, in its reply and its halt; a re-entry ran
// nothing.
export function commandFailed(later: Later, e: { args: string }, next: Caught<unknown>) {
  const [verb = ''] = e.args.trim().split(/\s+/)
  const kind: string = next.error.kind
  const look = kind === 're-entry' ? null : lookAt(verb)
  const reason = `the command.run{ate} hook failed on /ate ${verb}: ${why(next.error)}${look === null ? '' : `; it may have stopped part-way: ${look}`}`
  tell(later, next.error, { hook: 'command.run{ate}', halt: HALTING_VERBS.includes(verb), reason })
  return { text: reply(`ATE · /ate${verb === '' ? '' : ` ${verb}`} failed`, `${why(next.error)}. ${look === null ? 'Nothing changed.' : `It may have stopped part-way: ${look}.`}`) }
}

// `command.run{ate:ate-plan}`, the planning skill typed by its name, `command.run{ate:ate-refine-plan}`, the refine
// skill's, and `command.run{ate:ate-idea}`, the idea skill's: where the guard had not passed it on, the command answers
// that it failed, so a failed guard never starts a planning turn in an armed run; where it had, it goes on.
export function planSkillFailed<R>(later: Later, e: { args: string }, next: Caught<R>, skill = 'ate:ate-plan') {
  tell(later, next.error, { hook: `command.run{${skill}}`, halt: false, reason: failedOn(`command.run{${skill}}`, next.error) })
  if (next.called) return next(e as never)
  return { text: reply(`ATE · /${skill} failed`, `${why(next.error)}. Nothing changed.`) }
}

// The words of `turn.complete`'s halt, given here and at an owed turn's third throw in a row (C61; docs/SPEC.md L-247).
export const turnUnacted = (error: HookFailure) => `${failedOn('turn.complete', error)}; the turn's banner was not acted on`

// `turn.complete`: the turn's answer goes on; its banner was not acted on, so the run halts. A throw in the turn's
// decision is the hook's own to keep owed (C61); this catch has a throw before it.
export function turnFailed<E, R>(later: Later, e: E, next: Caught<R>) {
  const reason = turnUnacted(next.error)
  tell(later, next.error, { hook: 'turn.complete', halt: true, reason })
  return next(e as never)
}

// `turn.step`, a stream: the step goes on; the run's model could not be held, so the run halts.
export async function* stepFailed<E, C, R>(later: Later, e: E, next: Caught<AsyncGenerator<C, R, unknown>>) {
  const reason = `${failedOn('turn.step', next.error)}; the run's model could not be held`
  tell(later, next.error, { hook: 'turn.step', halt: true, reason })
  return yield* next(e as never)
}

// `prompt.compose` (docs/SPEC.md L-114): the prompt goes on with what it had beneath the add-on, without the rulebook;
// the rulebook was not sent, so the armed run halts, its words naming the file and the way on (C75; L-260).
export function composeFailed<E, R>(later: Later, e: E, next: Caught<R>, file: string) {
  const reason = `${failedOn('prompt.compose', next.error)}; the rulebook was not sent (${file} could not be read): free the file, then resume`
  tell(later, next.error, { hook: 'prompt.compose', halt: true, reason })
  return next(e as never)
}

// `session.compact`: Claude Code's own compaction goes on; nothing halts.
export function compactFailed<E, R>(later: Later, e: E, next: Caught<R>) {
  tell(later, next.error, { hook: 'session.compact', halt: false, reason: failedOn('session.compact', next.error) })
  return next(e as never)
}

// `agent.offer{ate:validator}`: the validator is the loop's, never the model's; it is not offered.
export function offerFailed(later: Later, next: Caught<unknown>) {
  const hook = 'agent.offer{ate:validator}'
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  return { isOffered: false as const }
}

// `tool.call{mcp__ate__ate_setup_rows}` (design note 3, section D): the call is refused, unless the tool already ran. A
// call that failed past its first write step (`begun`, the rows stored as judged) may have taken the rows (L2-48-2): it
// says so and how a call again shows it; any other took no rows.
export function rowsFailed<E, R>(later: Later, e: E, next: Caught<R>, begun = false) {
  const hook = 'tool.call{mcp__ate__ate_setup_rows}'
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  if (next.called) return next(e as never)
  const may = '; the rows may have been taken and their work begun: a call again answers that they are taken already if they were'
  return { deny: `ate: the setup rows tool failed (${why(next.error)})${begun ? may : ', so no rows were taken'}.` }
}

// `tool.call{mcp__ate__ate_backlog}` (design note 4, section C.2): the call is refused, unless the tool already ran. A
// raise, a `followup-done` or a claim that failed past its first write step (`begun`) may have been taken (L2-48-2): it
// says so and what a call again does, as the tool answers it; any other raised nothing.
export function backlogFailed<E, R>(later: Later, e: E, next: Caught<R>, begun = false) {
  const hook = 'tool.call{mcp__ate__ate_backlog}'
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  if (next.called) return next(e as never)
  const action = (e as { action?: unknown }).action
  const may = !begun ? null : action === 'claim' ? 'the claim may have been taken: a claim again replaces it'
    : action === 'followup-done' ? 'the follow-up may have been marked done: a call again answers that it is no open follow-up if it was'
    : 'the item may have been raised: raising the same item again never takes it twice while it is open'
  return { deny: `ate: the backlog tool failed (${why(next.error)})${may === null ? ', so nothing was raised' : `; ${may}`}.` }
}

// `tool.call{mcp__ate__ate_change}` (DECISIONS 2026-10-27): the call is refused, unless the tool already ran. A writing
// act (a set, an undo, an answer, and the session's acts, review A-2-4) from the main session that failed past its
// first read of the run (`read`) may have written (O1): it says the change may have been made and where to look, the
// setup acts with RESTORE.md's pointer as the typed verb's (`lookAt`); any other call changed nothing.
const WRITING_ACTS = ['set', 'undo', 'answer', ...TOOL_ACTS]
export function changeFailed<E, R>(later: Later, e: E, next: Caught<R>, read = false) {
  const hook = 'tool.call{mcp__ate__ate_change}'
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  if (next.called) return next(e as never)
  const call = e as { action?: unknown; agentId?: unknown }
  const action = String(call.action)
  const may = read && typeof call.agentId !== 'string' && WRITING_ACTS.includes(action)
  const restore = action === 'setup' || action === 'setup-undo' ? ', and the newest .pre-ate-archive/<id>/RESTORE.md says how to put its files back by hand' : ''
  return { deny: `ate: the change tool failed (${why(next.error)})${may ? `; the change may have been made: look at the band before calling again${restore}` : ', so nothing changed'}.` }
}

// A read guard, `tool.call{Read|Glob|Grep}` (design note 1, item 5): the read is refused, unless the tool already ran.
export function readFailed<E, R>(later: Later, hook: string, e: E, next: Caught<R>) {
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  if (next.called) return next(e as never)
  return { deny: `ate: the read guard failed (${why(next.error)}), so the read is refused.` }
}

// `config.set{ate.yolo}` (design note 1, section 0b): the change is refused, unless the hook had already passed it on
// (a deny after that fails the hook again; the engine's own suggested catch).
export function configFailed<E, R>(later: Later, e: E, next: Caught<R>) {
  const hook = 'config.set{ate.yolo}'
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  if (next.called) return next(e as never)
  return { deny: `ate: the yolo setting could not be checked (${why(next.error)}), so it was not changed.` }
}

// The plan page's publish check, `tool.call{Artifact}` (Phase 17 fix turns T and T3): the publish is refused, unless the
// tool already ran, in words that say the refusal is ATE's, as the gate's own refusals do, so the skill's session reads
// the whole file and publishes again.
export function publishFailed<E, R>(later: Later, e: E, next: Caught<R>) {
  const hook = 'tool.call{Artifact}'
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  if (next.called) return next(e as never)
  return {
    deny: `ate: the plan page's publish check failed (${why(next.error)}), so the publish is refused. This refusal is ATE's, not the host's: ` +
      'read the whole file, then publish again.',
  }
}

// A hook that never refuses (a budget note, a mode reader): what it would have passed on goes on.
export function passOnFailed<E, R>(later: Later, hook: string, e: E, next: Caught<R>) {
  tell(later, next.error, { hook, halt: false, reason: failedOn(hook, next.error) })
  return next(e as never)
}
