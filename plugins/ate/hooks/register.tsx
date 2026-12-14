import { atom, read, update } from 'claude-code'
import type { EngineInterface, HookFailure, Register, RenderElement, RenderInput, SessionCompactInput, SessionCompactResult, ToolCallResult } from 'claude-code'

import type { ArchiveEntry, ClaimUncommitted, LookAsk, LoopView, SetupRow, SetupState, SetupWork } from '../types'
import { detectBanner } from './banner'
import type { Banner } from './banner'
import {
  ambiguousPath, blockPhase, briefKept, BUDGET_FALLBACK, budgetFor, budgetNote, capFor, changedPrints, changesAteInstall,
  checkedPrompt, claimParked, COMMAND_ORIGINS, contractLines, courseStands, decide, depNames, driveAlias, NO_BANNER, phasesDiffer, runPhaseLine,
  followUpLine, kickArgs, namesUsed, needsFault, openItemLine, runStarted, runWords, runNameless,
  awayFrom, EXCERPT_CAP, failedPrompt, failPhase, freshState, heldByAnother, holdsLease, indexOf, installsOf, isCredentialFile, openDecisions, parkPhase, passPhase, pauseStands, planTaken, reopenRun,
  noteSpawn, operatorAnswered, REKICK_CAP, renderLedger, schedule, seedRecord, SNAPSHOT_CAP, startPhase, verdictKept,
  globMayRead, isGovernancePath, isMemoryPath, leaseLapsed, manifestDiff, mayBeShortFor, mayTakeOver, namesArchive, namesCredentials, normalOf, npmName, originName, parseGrants, pipName,
  placedPath, planCheckerRun, holdsCheckerRun, printOf, prompt,
  readLedger, refreshPrompt, reserveRequestLines, resolutionOf, restoredCourse, resumeAt, apiErrorWait, API_ERROR_HALT, limitEnd, CHECKER_ERROR_HALT, branchMove, branchHalt, addonMoved, addonUpdate, addonHalt, busyRetry, heldWords, HELD_PRINT, unreadPrint, surveyRefusal, shellNamesLocked, shellReadsOnly, shellUnclear, shellWritesGovernance, stallPrompt, lostPrompt,
  TOOL_ACTS, MACHINE_FORMS, MACHINE_KEYS, MACHINE_STEPS, machineStep, machineValue, noticeLets, SETTING_KEYS, settingEnds, settingStep, settingStop, settingValue, stallIn, untilDue, untilParse, untilSteps, untilText, startsHeadlessClaude, statusLine, tickTake, turnRefusal, compactRetried, COMPACT_RETRIES, unrefreshedPrompt,
  reparked, stopAsked, typedAnswer, uncovered, unparkedBy, utf8Bytes, validatorBrief, verdictOf, VALIDATOR_PROMPT, VERSION_FLOOR, VERSION_TESTED, versionVerdict, walkOf, yoloAllows,
  cycleCleared, cycleCounted, cycleHalt, cycleHandoffLine, cycleKept, CYCLE_HALT, CYCLE_HANDOFF, tierOf, SONNET_BUILDER, phaseBuilder, builderMoved, builderWords, OPUS_BUILDER, INLINE_TIER,
  RECHECK_PROMPT, recheckBrief, recheckChecks, recheckCount, recheckVerdictOf, recheckStands, reopenPhase,
} from './loop'
import type {
  Action, Claim, DisarmedRun, GrantRecord, HeldStep, Install, Kicked, LapseSeen, Lease, LedgerIndex, LedgerReading, LoopState, Next, OpenDecision, MachineKey, OwnKey, PhaseName, PhaseSnapshot, PhaseVerdict, Places, PlanTaken, Prints, RunRecord, SettingChange, SettingKey,
  AnswerHeld, StartHeld, VersionVerdict, Walk, AddonId, RunSwitches, UntilRule,
} from './loop'
import {
  backlogFailed, changeFailed, commandFailed, compactFailed, composeFailed, configFailed, offerFailed, passOnFailed, planSkillFailed, promptFailed, publishFailed, readFailed, rowsFailed, startFailed,
  stepFailed, turnFailed, turnUnacted,
} from './fail'
import type { Failed, Later } from './fail'
import { findNode, ownFile, platformOf } from './find'
import { fenced, latestHandoff, loopCause, operatorCause, phaseBlock, planFaults, planOf, planPhases, rebuiltParts, rebuiltText, tailOf } from './memory'
import type { Part } from './memory'
import { ballotWait, takeBallot } from './take'
import { pageStatus, rewriteStatus, sameMarks } from './page'
import type { PageRun } from './page'
import { readiness } from './verify'
import type { Fact, HookFacts } from './verify'
import type { ItemState } from './loop'
import { appendedRow, backlogName, decisionsLogName, loggedPrints, opsOf, parseRecord, readRecord, recordName, recordText, runName } from './store'
import {
  ANSWER_TEXT_CAP, answerChecks, answered, BACKLOG_FILE, backlogCount, backlogText, bannerItems, dueChoices, impliedItem, lettered, namedItems, parseBacklog, proposalChecks, raised,
  raiseReply, renderBacklog, seedBacklog, settled, TIMER_MINUTES, WAITING_KINDS, withParks, withPlanItems,
} from './backlog'
import {
  beatAgo, clockOf, colorOf, compactRow, counted, followSentence, followTail, haltWords, header, heldTail, hintOf, logLine, mark, presenceOf, pressTail, pressToast, refusalToast, refusedReply, reply,
  spinnerWord, statusBar, undoTail, waitsOn,
} from './look'
import type { Kept, SessionCounts } from './look'
import { BAND_REST, changeWords, dash, FOOTER_MS, isWorking, ownValue, RECHECK_EFFORT, ROLE_LOOK, SETTING_NAMES, settingText } from './dash'
import type { BandUi, DashChange, DashInput, DashSettings, Press, TabId } from './dash'
import type { AnswerRefusal, Backlog, BacklogItem, FollowUp } from './backlog'
import {
  haltPhase, haltText, HOURS_FORM, HOURS_KEY, hoursEcho, hoursStep, itemText, parseHours, POPUP_KEY, popupOf, projectOf, startBallot,
  startText, timerOf, inHours,
} from './hours'
import type { HoursSetting, PopupText, Waiting } from './hours'
import {
  callRefusal, candidatesOf, draftText, fixedFiles, fixedRows, judgedRow, NESTED_CAP, objectOf, orderedRows, proposalOf, READ_CAP, relativeTo,
  RULE_NAMES, rowChecks, scanId, serversOf, setupRefusals, WALK_SKIPS,
  cleanPlan, commitBody, copiedPaths, hashedFiles, LOCAL_FILE, manifestEntries, manifestOf, named, rehashOf, restoreText, unchangedRows,
  ARCHIVE_ID, expired, ateOnHere, dirtyPaths, TRACKED_ANY, TRACKED_NAMES, UNTRACKED_NAMES, IGNORE_LINES, ignoreLinesIn, outsideRecords,
} from './setup'
import type { CleanStep, GitOut, SetupFacts, SetupListing, SetupSettings } from './setup'
import { sha256Text } from './sha256'
import { redact, redactRecord } from './redact'
import { CONFIG_BAD, CONFIG_FILES, CONFIG_SCHEMA, configDefault, configLine, configRead, configSchemaWrite, machineRead, configSet, configTaken, configToast, configWords, configWrite, ignoredBy } from './config'
import type { ConfigFiles, ConfigRead, ConfigScope, ConfigSeen, ConfigTaken, ConfigValues } from './config'

const view = atom({ plugin: 'ate', key: 'view' } as const, null)
// The look's figures from the run's record and backlog as the add-on itself last read or wrote them (design note 5).
const lookRecord = atom({ plugin: 'ate', key: 'lookRecord' } as const, null)
const lookItems = atom({ plugin: 'ate', key: 'lookItems' } as const, null)
// The run whose read for the look left each cell empty or another run's (C01's fix (2)): a draw reads that cell again
// only once a draw has found it the run's.
const lookMissed = atom({ plugin: 'ate', key: 'lookMissed' } as const, { record: null, items: null } as { record: string | null; items: string | null })
// The context's samples behind Usage's sparkline (design note 5, N1); the sampling timer, in this module's memory, as
// its timers are: a reload drops both.
const spark = atom({ plugin: 'ate', key: 'spark' } as const, [] as number[])
let sparkTimer: { cancel: () => void } | null = null
const booted = atom({ plugin: 'ate', key: 'booted' } as const, false)
// This process's mark on the lease (C21, C24; docs/SPEC.md L-37), kept beside `booted`: a hot reload keeps it, a new
// process makes its own where it first takes or arms a run (`make`), so a check never writes `$.state`, a draw's among
// them. And the session id a `/clear` ended here while this process held the run, whose lease then follows the new id
// (C21); a `/resume` away does not move it (C23). And the id the lease follows, which the heartbeat beats under: the id
// this process last wrote as `owner` (S13g-2), or after a `/clear` noted here the new id.
const leaseMark = atom({ plugin: 'ate', key: 'leaseMark' } as const, '')
const clearedId = atom({ plugin: 'ate', key: 'clearedId' } as const, '')
const followed = atom({ plugin: 'ate', key: 'followed' } as const, '')
// A `/resume` away (C23): the id in view whose first passed turn was told, so a turn's end there is told once ('' for none).
const awayTurn = atom({ plugin: 'ate', key: 'awayTurn' } as const, '')
// The root this session holds its run under (C73; docs/SPEC.md L-254), '' for none: set where it arms, restores or takes
// over a run, and at a main turn's end of its run where none is held yet; a hot reload keeps it (`rootMoved`).
const runRoot = atom({ plugin: 'ate', key: 'runRoot' } as const, '')
// Whether this process still hosts the session it started with (C06, C01; Phase 14's D2): `repl`, its start was under
// the REPL (`isInteractive`); `seen`, its terminal was among `$.session.surfaces()`, which the REPL's binding puts there
// (d.ts SessionAttachInput); `missed`, the beats in a row since that found the terminal gone; `gone`, two such beats.
// ← to agent view moves the conversation into a background session in another process, and this one stays as agent
// view's client with no session bound. A gone process holds nothing (`leaseOf`) and takes nothing (`takeOver`); a hot
// reload keeps it. A process whose start was not under the REPL (an SDK host's, a background one) is never gone.
const sessionHere = atom({ plugin: 'ate', key: 'sessionHere' } as const, { repl: false, seen: false, missed: 0, gone: false })
// The holder a gone process reads as: no id, and a mark no process makes (a made mark holds a `-`).
const NO_HOLDER: Lease = { id: '', mark: 'none', cleared: '' }
// What this process keeps beside its conversations (C06, C23; Phase 14's F2). Claude Code 2.1.330 holds `$.state` per
// conversation: after a `/resume` the process reads none of the lease values it wrote under the run's own id, so its beat
// stopped and its minute tick took the run into the conversation in view (S14c's D4.2). What must outlive a switch of
// conversation is held here, in the module, which a process loads once (and again at a hot reload, which starts it
// again), started again at each `register`. `repl`: the process started under the REPL (`session.start`'s
// `isInteractive`, at every start). `turned`: a turn started in this process. `held`: the lease its last beat beat, as
// owner and mark. `away`: the run's own lease while a `/resume` shows another conversation, which the beat beats and
// `leaseOf` answers, so `awayFrom` holds in view, the minute tick refuses the run as this process's own, and the run
// stays put. `drawn`: the terminal was among its surfaces at a beat (agent view's client, `viewOnly`). `told`: its
// `take-withheld` line is written.
type ProcessHeld = { repl: boolean; turned: boolean; held: { owner: string; mark: string } | null; away: { owner: string; mark: string } | null; drawn: boolean; told: boolean }
let beside: ProcessHeld = { repl: false, turned: false, held: null, away: null, drawn: false, told: false }
// The off mark (DECISIONS 574, 652): `/ate setup undo` writes `.ate/off` and sets `offHere`; each session's start reads
// the mark, and `/ate setup` takes it away. While it stands, ATE is off in this project (`register`'s `on`).
const OFF_MARK = '.ate/off'
const OFF_LINE = 'ATE is off in this project, since /ate setup undo; /ate setup sets it up again.'
let offHere = false
// The agents whose own turn's end reached this copy (C09), and when the host's list first read each other one as ended:
// a load starts both empty, as it starts the module (`agentsChecked`).
const agentEnds = { seen: new Set<string>(), ended: new Map<string, number>() }
// A session no person is at that holds no conversation yet (C06; S14c's D2.2): no REPL in this process, no turn in it
// yet, no surface it draws on (the Desktop app's is one), and no prompt in its transcript, as a `claude -p` session at
// its start; or one of agent view's own (`viewOnly`). It takes no run by itself (the start's, the beat's and the minute
// tick's takes), so none of ATE's kicks goes there; a press or a command there is a person's. A process that ran turns
// is not one after a `/clear` (C21: its empty conversation still takes the run).
async function unattended($: EngineInterface): Promise<boolean> {
  if (await viewOnly($)) return true
  if (beside.repl || beside.turned) return false
  if ((await $.session.surfaces()).length > 0) return false
  return (await $.session.turns().catch(() => 1)) === 0
}
// Agent view's own processes (C06, C01; Phase 14's F6, on S14p's reads of 2.1.330), with no prompt in the conversation
// they hold (`turns()` 0). Its spare for a new session in the folder starts under the REPL and draws on the terminal as a
// window does; it runs as agent view's agent (`$.session.info().agentType`) and no turn ran in it yet. Its client, the
// window's own process after ←, drew on the terminal and draws on nothing now, its conversation gone. A turn in the spare
// (a person's prompt) makes it a person's; the press and the commands take as before. A process judged one of them says
// so once, in one `take-withheld` line with the reads it judged.
async function viewOnly($: EngineInterface): Promise<boolean> {
  const turns = await $.session.turns().catch(() => 1)
  if (turns !== 0) return false
  const shown = await $.session.surfaces()
  const agent = ((await $.session.info().catch(() => null))?.agentType ?? '') !== ''
  const spare = agent && !beside.turned
  const client = beside.drawn && shown.length === 0
  if (!spare && !client) return false
  if (!beside.told) {
    beside.told = true
    await log($, { event: 'take-withheld', why: spare ? 'spare' : 'client', repl: beside.repl, turned: beside.turned, turns, surfaces: [...shown], agent })
      .catch(noted($, 'the take-withheld line could not be written'))
  }
  return true
}
async function leaseOf($: EngineInterface, make = false): Promise<Lease> {
  if ((await read($, sessionHere)).gone) return NO_HOLDER
  // A `/resume` away (C23): the run's own mark, whatever this conversation's `$.state` holds; a write of the lease here
  // keeps that mark there too, so it outlasts the away.
  const away = beside.away
  if (make && away !== null) await update($, leaseMark, () => away.mark)
  if (away !== null) return { id: await $.session.id(), mark: away.mark, cleared: await read($, clearedId) }
  if (make && (await read($, leaseMark)) === '') {
    const made = `${(await $.clock.now()).toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    await update($, leaseMark, held => (held === '' ? made : held))
  }
  return { id: await $.session.id(), mark: await read($, leaseMark), cleared: await read($, clearedId) }
}
// The prints of this session's own writes into the grant folder: the second place
// they are held, beside the stored loop, so a compare knows the add-on's own write also when the stored loop's write
// failed after the file's (docs/SPEC.md R6-1). They are held with the arming they were made in (the stored loop's
// `epoch`) and accepted for that arming only (the design note, rule 5c): a file put back, in a later arming, to a text
// the add-on wrote in an earlier one is another hand's change.
const ownPrints = atom({ plugin: 'ate', key: 'ownPrints' } as const, null)
// The mark of the add-on's own compaction (docs/SPEC.md L-85): set just before the add-on's call and cleared when
// that compaction has landed or failed. Only while it is set may the `session.compact` hook answer; what the hook
// answered with is left on it for the `compact` line.
const ownCompact = atom({ plugin: 'ate', key: 'ownCompact' } as const, null)
// The turns that started and are still open, by id, oldest first (BUG-004). A subagent's run raises `turn.start` too, with
// nothing that tells it from a main turn's (2.1.300), so the newest open turn is held as the main loop's running turn; a
// turn leaves at its end, or at a step or end that carries its `agentId` (a subagent's: the hold goes back to the turn it
// displaced), and a main turn's end takes every turn that started before it too (`turnLeft`). While one is held, a
// compaction the engine refuses was refused because a turn runs, whatever words the refusal carries; and no kick goes into it.
const openTurns = atom({ plugin: 'ate', key: 'openTurns' } as const, [] as string[])
const heldTurn = async ($: EngineInterface) => (await read($, openTurns)).at(-1) ?? null
// The add-on's own kick, pending from its submit until its turn is taken (BUG-002; design note 2, item 8): no other goes
// meanwhile. In this process's memory, as the queue it stands in is: a restart empties both.
const kickPending = atom({ plugin: 'ate', key: 'kickPending' } as const, null)
// The last permission mode a classic hook saw in this session, the hook and the time (design note 1, item 3;
// docs/SPEC.md L-98): a typed `/ate` command sees no classic hook of its own, so this is what an arm knows.
const lastMode = atom({ plugin: 'ate', key: 'lastMode' } as const, null)
// The holder and the run this process last told its Claude of, below a message that went on in a session that does not
// hold the run (C51; docs/SPEC.md L-240): told again where either differs.
const holderTold = atom({ plugin: 'ate', key: 'holderTold' } as const, null)
// The arming whose mode was not known at its arm: its kickoff's `classic.UserPromptSubmit` gives the warning, once.
const modeAwaited = atom({ plugin: 'ate', key: 'modeAwaited' } as const, null)
// The arming whose restart line was said here (Phase 17 slice F §2; DECISIONS 544, "say so once"; `resumeHeld`).
const resumeTold = atom({ plugin: 'ate', key: 'resumeTold' } as const, null)
// The plan page's status block written since the last kick's args line (Phase 17 slice F §3; `pageWritten`), and the
// arming and why of the last `page-skipped` line, so each is written once an arming.
const pageStale = atom({ plugin: 'ate', key: 'pageStale' } as const, false)
const pageSkipped = atom({ plugin: 'ate', key: 'pageSkipped' } as const, '')
// The yolo switch as last changed in this process (the person's menu, ATE's tool's set), with the setting's value then
// (design note 1, section 0b; docs/SPEC.md L-104): the add-on reloads on a change, and until it does this is the value.
const yoloLive = atom({ plugin: 'ate', key: 'yoloLive' } as const, null)
// The arming whose `.orphaned_at` was logged (design note 1, item 7): once per arming.
const orphanNoted = atom({ plugin: 'ate', key: 'orphanNoted' } as const, null)
// The one unlock this session holds (design note 1, item 10; docs/SPEC.md L-111): a restart loses it, which is safe.
const unlockHeld = atom({ plugin: 'ate', key: 'unlock' } as const, null)
// The setup scan whose skill turn is awaited (design note 3, section D; docs/SPEC.md L-152): a restart loses it, and the
// rows tool still takes that scan's rows.
const setupTurn = atom({ plugin: 'ate', key: 'setupTurn' } as const, null)
// A setup skill start the host refused (Phase 17, slice C; DECISIONS 672 (2)): its words, drawn in the band with a button
// that runs setup, due until the next prompt is sent.
const setupRefused = atom({ plugin: 'ate', key: 'setupRefused' } as const, null)
// A plan page written with no run armed here and not published since (Phase 18 fix turn A; `pageOwedWritten`).
const pageOwed = atom({ plugin: 'ate', key: 'pageOwed' } as const, null)
// The status line (v6-build-plan §2): the Escape beat (change 7); the plan the root holds for `/ate run`, as the last
// full redraw found it, so a minute's redraw reads no file; this session's first sight, until its counts are stored;
// and when git's commit count was last read (at most once every 30 s but at a turn's end); what the last draw drew
// from, so a minute's redraw reads no stored run.
const escapeBeat = atom({ plugin: 'ate', key: 'escapeBeat' } as const, null)
const lineKept = atom({ plugin: 'ate', key: 'lineKept' } as const, null)
const planned = atom({ plugin: 'ate', key: 'planned' } as const, null)
const countsSeen = atom({ plugin: 'ate', key: 'countsSeen' } as const, null)
const commitsAt = atom({ plugin: 'ate', key: 'commitsAt' } as const, null)
// The box (v6-build-plan §3): the band's own state, and the minute it was last redrawn on; and the newest change the
// add-on made, its footer for about a minute (S10l).
const bandUi = atom({ plugin: 'ate', key: 'bandUi' } as const, BAND_REST)
const bandMinute = atom({ plugin: 'ate', key: 'bandMinute' } as const, null)
const bandChange = atom({ plugin: 'ate', key: 'bandChange' } as const, null)
// The band hidden or shown by ATE's tool, or shown again at a halt (Phase 20, slice C; DECISIONS 878 (c)): a count written
// at each change, so the band redraws; the state itself is the store's (`hiddenKey`), read at each draw.
const bandHiding = atom({ plugin: 'ate', key: 'bandHiding' } as const, 0)
// The settings the band drew, read again after the draw (`settingsDrawn`; Phase 22, V2-D): a count written where they
// changed, so the band redraws.
const settingsRead = atom({ plugin: 'ate', key: 'settingsRead' } as const, 0)
// Settings' changes made with no run armed here, in order, each kept in its settings file, until the next arm (S13e-3).
const idleChanges = atom({ plugin: 'ate', key: 'idleChanges' } as const, null)
// The band answer fields holding words not yet sent, by key (`ans-<id>` or `ex-<id>`), and whether a halt's or an
// approval's move to In Focus is held on them (C14, D:195): the band's `ui.input` hook marks each, and a paging press keeps
// only those the view it opens draws. A key of its own, so a hot reload never reads the one-field mark (`bandTyping`) as it.
const bandFields = atom({ plugin: 'ate', key: 'bandFields' } as const, { fields: [], held: false } as { fields: string[]; held: boolean })
// The band's own element its focus ring was last moved onto (C11): the band cannot see the keyboard go back to the chat,
// so the mark goes at each band press, a field's Enter or emptying change, the operator's own message, a move of the
// band's view and each arm (`ringAt`); the hint under the prompt reads it.
const bandRing = atom({ plugin: 'ate', key: 'bandRing' } as const, null)
const CHANGE_EVENTS = ['item-answered', 'close']
// An `operator` line's answer as the footer's change (Phase 20, slice C; DECISIONS 878 (a)): Clear halt, Approve, Deny.
const OPERATOR_CHANGES: Record<string, string> = { clear: 'halt-cleared', approve: 'approved', deny: 'denied' }
// The surfaces whose element table draws an `Input` (the types' Elements: the terminal, the desktop and VS Code; the
// mobile app none yet). The table a hook resolves cannot tell: the kit hands out a stand-in for an element a surface
// lacks (an empty column Box on mobile), so the band's answer fields go by this list (S10t).
const FIELD_SURFACES: readonly string[] = ['terminal', 'desktop', 'vscode']
const COMMITS_EVERY_MS = 30_000
const thisLoad = Math.random()

// The event log, one file per window (C-3-5, DECISIONS 830 (B)): `$.fs` has no append, so each line rewrites its file, and
// two windows on one file lost the line one wrote between the other's read and write. Each session (a window, by its id,
// as the lease) writes `ate.events.<id>.jsonl`; at about 5 MB it rolls to `ate.events.<id>.1.jsonl` (L3-2), one older file
// kept per window and replaced at its next roll, and the log starts afresh. An older install's `ate.events.jsonl` and
// `ate.events.1.jsonl` stay ATE's own: every name of the log is the one pattern `ate.events*.jsonl`.
const eventsName = (id: string, older = false) => `ate.events.${id.replace(/[^A-Za-z0-9_-]/g, '_')}${older ? '.1' : ''}.jsonl`
const EVENTS_ROLL = 5 * 1024 * 1024
// The file of the operator's saved messages, in the session's `.ate/` folder (design note 1, item 9; docs/SPEC.md L-93).
const MESSAGES_FILE = 'OPERATOR_MESSAGES.md'
const RESUME_MARGIN_MS = 60_000
const VALIDATOR_TYPE = 'ate:validator'
const VALIDATOR_DESCRIPTION = 'ate-validator: checks one phase claim'
// The checker's effort (DECISIONS 885 (3)): its registration's, and its spawn line's (Phase 22, polish 49).
const CHECKER_EFFORT = 'xhigh'
// The final re-check (DECISIONS 885 (6)): ATE's own agent, registered as the checker is but at high effort, spawned by the
// loop alone once the last phase passes.
const RECHECK_TYPE = 'ate:recheck'
const RECHECK_DESCRIPTION = "ate-recheck: re-runs every phase's assertions before the run completes"
// The rulebook's section of the system prompt, and its file in the add-on's own folder (docs/SPEC.md L-114).
const RULEBOOK_ID = 'ate:rulebook'
const RULEBOOK_FILE = 'rulebook/RULEBOOK.md'
// What a loop stored before no agent stood in for the operator may still hold: it loads without them.
const STAND_IN_FIELDS = ['operatorModel', 'operators', 'pendingOperator']
const STALL_MINUTES = 20
const GATE_PANE = 'ate-gate'
// The surfaces the band draws on (claude-code.d.ts 2.1.309 :10817, "Raised on the terminal and desktop surfaces only").
const BAND_SURFACES: readonly string[] = ['terminal', 'desktop']
const SURVEY_DIRS = ['.claude/hooks', '.claude/skills', '.claude/agents', '.claude/rules', '.claude/commands', '.claude/output-styles']
// What Claude Code itself writes in the add-on's own folder, left out of its survey: the type files under
// `.claude-plugin/types/`, and at the folder's root its per-session markers (`.in_use/<pid>`, and their
// `<pid>.tmp.<hex>` temp names) and the `.orphaned_at` it leaves on a folder it has replaced (design note 1, item 7).
const ADDON_SKIPS = ['.claude-plugin/types', '.in_use', '.orphaned_at']
// The settings files, the hover help's schema and the bad copy beside them, left out of every `.ate/` folder the survey
// walks (docs/SPEC.md L-224, L-225, L-226): an arm reads the one and writes the other, a press writes them, and no compare
// holds them, so a hand's edit or a press there halts nothing.
const CONFIG_SKIPS = [...Object.values(CONFIG_FILES), CONFIG_SCHEMA, CONFIG_BAD].map(file => file.slice('.ate/'.length))
const configSkips = (folders: { path: string }[]) => folders.flatMap(folder => CONFIG_SKIPS.map(name => `${folder.path}/${name}`))
const SURVEY_CAP = 2000
const RESERVE_CLASSES = ['deps']
const TOO_LATE = 'ate: that answer came after the request it answered was closed; it was not delivered.'
const GRANT_UNWRITTEN = 'ate: that answer was not delivered: its grant could not be recorded in the grant file. The request is still open; answer it again.'
const ANSWER_UNSAVED = 'ate: that answer was not delivered: it could not be saved. The request is still open; answer it again.'
const MANIFEST_UNMATCHED = 'ate: this edit to package.json could not be matched against the file, so the guard cannot read ' +
  'what it adds; read the file again and retry.'
const ON_FILE = "the operator's decision on file"
const MANIFEST_DEPTH = 4
const MANIFEST_CAP = 50
// The `/ate` command's six (DECISIONS 561, 573, 938), each in its one-line form, none with required words. The slash menu's
// hint is this list; an unknown verb, a retired one typed among them (DECISIONS 561: their acts are ATE's tool's), is
// answered with it, one per line (`USAGE`), and changes nothing. `/ate run`'s words (design note 2, item 6) are its own
// refusal's. `/ate arm` is not among them: an arm without its ledger or with a refused word is answered with arm's own
// form (`ARM_USAGE`).
const RUN_USAGE = '/ate run [<NAME>] [validator=<model>] [cap=<n>] [budget=<tokens|Nk>] [stall=<5-240 minutes>] [timer=<1-1440 minutes>] [reset]'
const VERB_FORMS = ['setup', 'idea [<idea>]', 'plan [<goal>]', 'refine-plan [<NAME>]', 'run [<NAME>]', 'status']
// Its last line says where the retired verbs' acts went (Phase 22, L2-4): a first guess at pausing or stopping gets a way on.
const USAGE = `Usage:\n${VERB_FORMS.map(form => `/ate ${form}`).join('\n')}\nEverything else (pause, resume, stop, a setting) you ask in plain words in the chat; at a halt, type resume.`
const ARM_USAGE =
  'Usage: /ate arm <ledger path> [validate] [validator=<model>] [cap=<n>] [budget=<tokens|Nk>] ' +
  '[stall=<5-240 minutes>] [timer=<1-1440 minutes>] [reserve=deps] [grant=<names, comma-separated>] [rebuild=off] [sonnet=on]'
// The internal skill `/ate plan` starts (design note 1, amendment 4; docs/SPEC.md L-116).
const PLAN_SKILL = 'ate:ate-plan'
// The skill `/ate refine-plan` starts by its name (DECISIONS 561, 583).
const REFINE_SKILL = 'ate:ate-refine-plan'
// The skill `/ate idea` starts by its name, which writes a brief (DECISIONS 937 (4), 938).
const IDEA_SKILL = 'ate:ate-idea'
// The internal skill every kick that starts or goes on with phase work runs (design note 2, section 7; docs/SPEC.md L-141).
const PHASE_SKILL = 'ate:ate-phase'
// What a prompt the operator typed at a halt is answered with when the kick it became is the skill: the prompt is dropped,
// and the skill's args line carries any answer or note it held.
const SKILL_RESUMED = 'ATE: the halt is cleared; the ate-phase skill goes on with the phase and carries any answer or note you sent.'
// Its twin where the message ended a wait, the session's or an SDK host's: no halt was cleared (V10-800; docs/SPEC.md L-141).
const WAIT_ENDED = 'ATE: the wait is over; the ate-phase skill goes on with the phase and carries any answer or note you sent.'
// What an operator act answers while another session's live lease holds the stored loop: a plain arm as it always has,
// every other act in the words of design note 1, item 8.
const heldText = (verb: string) => verb === 'arm'
  ? refusedReply(verb, 'another session holds the loop stored for this folder, and its lease has not lapsed')
  : refusedReply(verb, 'another session holds this run; act there')

// One folder is one key, however its drive letter is written (L1-U1): the host gives the root as the session started in
// it, and a VS Code or Cursor terminal may start one at `c:\x` where Windows Terminal starts it at `C:\x`. So every key
// built from the root folds its drive letter to upper case (`rootKey`). A key stored under a lower-case letter before is
// still read where the folded one holds nothing (`keyedRead`), each write of the folded key drops that one (`keyedSet`,
// and the loop's save), and a delete drops both (`keyedDelete`).
const rootKey = (root: string) => root.replace(/^[a-z](?=:)/, letter => letter.toUpperCase())
const lowerKey = (key: string) => key.replace(/^([a-z-]+:)([A-Z])(?=:)/, (_, kind: string, letter: string) => `${kind}${letter.toLowerCase()}`)
async function keyedRead($: EngineInterface, key: string): Promise<unknown> {
  const held: unknown = await $.store.get(key)
  return (held === undefined || held === null) && lowerKey(key) !== key ? $.store.get(lowerKey(key)) : held
}
async function keyedDelete($: EngineInterface, key: string) {
  await $.store.delete(key)
  if (lowerKey(key) !== key) await $.store.delete(lowerKey(key))
}
async function keyedSet($: EngineInterface, key: string, value: Parameters<EngineInterface['store']['set']>[1]) {
  await $.store.set(key, value)
  if (lowerKey(key) !== key) await $.store.delete(lowerKey(key))
}
function keyOf(root: string) {
  return `loop:${rootKey(root)}`
}
// ATE's copy of the run's record and backlog (C46; docs/SPEC.md L-252), beside the loop's key, which it goes with.
function copyKey(root: string) {
  return `copy:${rootKey(root)}`
}
// The prints of the add-on's own writes kept in the store too (C76; docs/SPEC.md L-262), as the memory holds them
// (`ownPrints`), beside the loop's key, which they go with: `$.state` outlives a reload, not a process.
function ownKey(root: string) {
  return `own:${rootKey(root)}`
}

// Setup's scan for the root, as the store keeps it (design note 3, section D; docs/SPEC.md L-152).
function setupKey(root: string) {
  return `setup:${rootKey(root)}`
}
// The run a disarm kept for the root (C40; docs/SPEC.md L-08, L-250), one at a time: no `loop:` key, so nothing that reads
// the stored loop meets it.
function disarmedKey(root: string) {
  return `disarmed:${rootKey(root)}`
}
// Setup's backups for the root (design note 3, section H).
const archivesKey = (root: string) => `archives:${rootKey(root)}`
// The band hidden by ATE's tool for the root (Phase 20, slice C; DECISIONS 878 (c)): this machine's, for the project.
const hiddenKey = (root: string) => `band-hidden:${rootKey(root)}`
// What a disarm keeps (C40): an armed run, not at COMPLETE, whose ledger is the one `/ate run <its NAME>`
// finds, less its prints (a restore surveys again, as an arm does), with the disarm's time. Any other keeps nothing.
function keptAtDisarm(loop: LoopState | null, root: string, at: number): DisarmedRun | null {
  if (loop === null || !loop.armed || loop.baseline === 'COMPLETE' || loop.run === undefined) return null
  if (!samePath(loop.ledgerPath, `${root}/todo-ops/${loop.run}/LEDGER.md`)) return null
  const { prints: _prints, ...kept } = loop
  return { ...kept, disarmedAt: at }
}
async function disarmedRun($: EngineInterface, root: string): Promise<DisarmedRun | null> {
  const held = await keyedRead($, disarmedKey(root)) ?? null
  return isRecord(held) && typeof held.ledgerPath === 'string' && typeof held.disarmedAt === 'number' ? held as unknown as DisarmedRun : null
}
// A kept run's place, as a disarm's and a restore's replies name it: its phase, and its halt where it is halted.
const keptPlace = (loop: LoopState | DisarmedRun, rows: number | string) =>
  `phase ${indexText(loop.baseline)} of ${rows}${loop.halted === null ? '' : `, halted: ${loop.halted}`}`
// The kept run as Ready draws it (C40): its name, its place as the disarm's reply names it, and its ledger's rows.
async function keptShown($: EngineInterface): Promise<Kept | null> {
  const kept = await disarmedRun($, await $.session.root())
  if (kept === null) return null
  const rows = (await readLedgerAt($, kept.ledgerPath))?.rows ?? null
  return {
    run: kept.run ?? '', place: keptPlace(kept, rows?.length ?? '?'),
    phases: (rows ?? []).map((row, at) => ({ n: /^\d+$/.test(row.phase) ? Number(row.phase) : at + 1, status: row.status })),
  }
}

async function load($: EngineInterface, root?: string): Promise<LoopState | null> {
  const held = (await keyedRead($, keyOf(root ?? await $.session.root())) ?? null) as Record<string, unknown> | null
  if (held === null) return null
  return Object.fromEntries(Object.entries(held).filter(([name]) => !STAND_IN_FIELDS.includes(name))) as LoopState
}

// The band's view and the status line (v6-build-plan §2): the line in every presence, a run's, the kept Done's, Ready's
// and No plan's. A full redraw (`find`) looks again for the plan `/ate run` would take while no run is shown; a redraw
// from what is kept (`redraw`) reads no file but a look's cell missing for the run, once (`refillLook`), and runs no git.
async function show($: EngineInterface, state: LoopState | null, find = true) {
  // Under the off mark the status line says ATE is off, in `/ate status`'s words (Phase 17 fix turn T8; DECISIONS 805 (A) (5)).
  if (offHere) {
    $.ui.status(OFF_LINE)
    return
  }
  const next: LoopView | null = state === null ? null : await viewOf($, state)
  await update($, view, () => next)
  if (find && !runShown(state) && state?.baseline !== 'COMPLETE') {
    const found = await plannedPhases($)
    // The plan's own numbers ride beside its count in the stored state, so a hot reload keeps them (DECISIONS 736 (C) (1)).
    await update($, planned, () => found)
  }
  // A count alone is a store written before the numbers rode beside it: the band numbers 1 to it until a full redraw.
  const stored = await read($, planned)
  const { count: phases, ns } = typeof stored === 'number' ? { count: stored, ns: null } : stored ?? { count: null, ns: null }
  const presence = presenceOf(state, phases)
  // A run a disarm kept, while Ready draws (C40): read again in a full redraw, kept as the last draw had it in another.
  const kept = presence !== 'ready' ? null : find ? await keptShown($) : (await read($, lineKept))?.kept ?? null
  const drawn = { presence, view: next, phases, phasesAt: ns, counts: await countsOf($), kept }
  await update($, lineKept, () => drawn)
  $.ui.status(statusBar(drawn.presence, next, phases, drawn.counts, await $.clock.now(), kept))
}

// The minute's redraw, its time on: the last draw's line again, with no read of the stored run, in the same queue; and
// the band's clocks (v6-plan §7, Motion), by the minute it is drawn on.
function tick($: EngineInterface): Promise<void> {
  const step = stateChanges.then(async () => {
    const drawn = await read($, lineKept)
    if (drawn === null || offHere) return
    const now = await $.clock.now()
    $.ui.status(statusBar(drawn.presence, drawn.view, drawn.phases, drawn.counts, now, drawn.kept ?? null))
    await update($, bandMinute, () => now)
  })
  stateChanges = step.catch(() => undefined)
  return step
}

// The footer's line goes at the end of its minute (S10ad-3; DECISIONS 2026-10-30, slice S10ad-2's brief and slice
// S10ad-3's brief (3); docs/SPEC.md L-209): a one-shot FOOTER_MS and 500 ms after `at`, the line's time from the clock read its writer just made, redraws the
// band alone, as the minute tick's band half does (a write of `bandMinute`), in the queue of state changes. The status line
// has no footer and keeps the minute tick. A hot reload cancels the one-shot, so that line goes at the next minute tick.
function footerGoes($: EngineInterface, at: number) {
  $.clock.after(FOOTER_MS + 500, () => {
    const step = stateChanges.then(() => update($, bandMinute, () => at + FOOTER_MS + 500))
    stateChanges = step.catch(() => undefined)
    void step.catch(noted($, 'redraw failed'))
  })
}

// A root move's halt, held above (C73; S14o's D7.5p): while the session's root is not the one its run is held under
// (`runRoot`) and the run there is armed and halted, every draw shows that run, as `rootMoved`'s own draw does; once the
// root is back, the halt cleared or the run disarmed, none, and a draw reads the session's root as before.
async function haltAbove($: EngineInterface): Promise<LoopState | null> {
  const root = await read($, runRoot)
  if (root === '' || samePath(root, await $.session.root())) return null
  const held = await load($, root)
  return held !== null && held.armed && held.halted !== null ? held : null
}

// A redraw from what is kept (the minute's tick, a count's change; `find`: in full, at a turn's end with no run shown),
// in the queue of state changes, so it never draws over a newer write's line. `root`: the run as that root's key holds
// it, for a root move's halt (C73), where the session's root is another. With no `root`, the halt above (`haltAbove`) first.
function redraw($: EngineInterface, find = false, root?: string): Promise<void> {
  const step = stateChanges.then(async () => show($, (root === undefined ? await haltAbove($) : null) ?? await load($, root), find))
  stateChanges = step.catch(() => undefined)
  return step
}

// The plan `/ate run` would take at the root (its step 6: `TODO_<NAME>.md` and `todo-ops/<NAME>/LEDGER.md`), the first
// by name: its ledger's phases, their count and, where every row names one, their numbers (Ready's marks, DECISIONS 732
// (B) (7)). null where the root holds none, or the folder cannot be read.
async function plannedPhases($: EngineInterface): Promise<{ count: number; ns: number[] | null } | null> {
  try {
    const root = (await $.session.root()).replace(/\\/g, '/')
    const names = (await $.fs.list(root)).filter(entry => entry.kind === 'file').map(entry => /^TODO_([A-Za-z0-9_-]+)\.md$/.exec(entry.name)?.[1])
      .filter((name): name is string => name !== undefined).sort()
    for (const name of names) {
      const ledger = `${root}/todo-ops/${name}/LEDGER.md`
      if (!(await $.fs.exists(ledger))) continue
      const rows = (await readLedgerAt($, ledger))?.rows ?? []
      const ns = rows.map(row => Number(/\d+/.exec(row.phase)?.[0] ?? Number.NaN))
      if (rows.length > 0) return { count: rows.length, ns: ns.every(Number.isInteger) ? ns : null }
    }
    return null
  } catch {
    return null
  }
}

// The runs whose records the root's `.ate/run/` holds (`recordName`): their names, sorted. None where the folder is
// missing or cannot be read.
async function heldRuns($: EngineInterface): Promise<string[]> {
  try {
    const root = (await $.session.root()).replace(/\\/g, '/')
    return (await $.fs.list(`${root}/.ate/run`)).filter(entry => entry.kind === 'file').map(entry => /^([A-Za-z0-9_-]+)\.json$/.exec(entry.name)?.[1])
      .filter((name): name is string => name !== undefined).sort()
  } catch {
    return []
  }
}

// The one line a typed `resume` with no halt to clear and no wait to name is answered with (docs/SPEC.md L-222; the stop
// inventory's C44): the first that holds of no run armed here (naming `/ate run <NAME>` for each record held), another
// session's run, an approval stop, and the run working.
async function nothingToResume($: EngineInterface, loop: LoopState | null): Promise<string> {
  if (loop === null || (!loop.armed && loop.halted === null)) {
    const runs = await heldRuns($)
    // A run a disarm kept is named first, with its way back (C44's later part; docs/SPEC.md L-222, L-250).
    const kept = await disarmedRun($, await $.session.root())
    const back = kept === null ? '' : `the run ${kept.run ?? ''} was disarmed at ${clockOf(new Date(kept.disarmedAt).toISOString())} ` +
      `(${keptPlace(kept, (await readLedgerAt($, kept.ledgerPath))?.rows.length ?? '?')}); /ate run ${kept.run ?? ''} brings it back. `
    return `ATE: ${back}${back === '' ? 'no' : 'No'} run is armed here; there is nothing to resume.${runs.length === 0 ? '' : ` To start one: ${runs.map(name => `/ate run ${name}`).join(' or ')}.`}`
  }
  const lease = await leaseOf($)
  const now = await $.clock.now()
  const holder = holderOf(loop, lease, now)
  if (holder !== null) return `ATE: session ${holder.id} holds this run (last beat ${beatAgo(now - holder.beat)} ago); press [ Take the run here ] in the band to move it here.`
  if (heldByAnother(loop, lease, now)) return 'ATE: another session holds this run; act there.'
  if (loop.halted !== null) return 'ATE: ⏸️ the run is at an approval stop; type approve or deny.'
  return `ATE: the run is working on phase ${loop.baseline === null ? '?' : String(loop.baseline)}; there is nothing to resume.`
}

// This Claude Code session's counts (DECISIONS 2026-10-24), in the store under its id, so a reload of the mod keeps them
// and a new session starts at 0; until a count is stored, zeros since ATE first saw the id.
const countsKey = (id: string) => `counts:${id}`
async function countsOf($: EngineInterface): Promise<SessionCounts> {
  const id = await $.session.id()
  const held = (await $.store.get(countsKey(id))) as SessionCounts | undefined
  if (held !== undefined && held !== null) return held
  const seen = await read($, countsSeen)
  if (seen !== null && seen.id === id) return { since: seen.since, compactions: 0, commits: 0, agents: 0 }
  const since = await $.clock.now()
  await update($, countsSeen, () => ({ id, since }))
  return { since, compactions: 0, commits: 0, agents: 0 }
}
// A count's change, one at a time; the line is redrawn when it changed. `ownCompacting`: the add-on's own direct
// compaction calls in flight, counted where they are made.
let countWrites: Promise<unknown> = Promise.resolve()
let ownCompacting = 0
function recount($: EngineInterface, change: (now: SessionCounts) => SessionCounts): Promise<void> {
  const step = countWrites.then(async () => {
    const before = await countsOf($)
    const after = change(before)
    if (JSON.stringify(after) === JSON.stringify(before)) return
    await $.store.set(countsKey(await $.session.id()), after)
    // The count is the step; the redraw after it is best effort, as `save`'s is.
    await redraw($).catch(noted($, 'redraw failed'))
  })
  countWrites = step.catch(() => undefined)
  return step
}
// git's count of the commits made in the project's repository since this session started, on any branch: read at each
// main turn's end (`force`) and else at most once every 30 s; never on a redraw. A git that fails changes nothing.
async function commitsRead($: EngineInterface, force: boolean) {
  const now = await $.clock.now()
  const last = await read($, commitsAt)
  if (!force && last !== null && now - last < COMMITS_EVERY_MS) return
  await update($, commitsAt, () => now)
  const { since } = await countsOf($)
  const out = await gitAt($, await $.session.root(), ['rev-list', '--all', '--count', `--since=${new Date(since).toISOString()}`])
  const found = out.exitCode === 0 ? /^\s*(\d+)\s*$/.exec(out.stdout) : null
  if (found !== null) await recount($, held => ({ ...held, commits: Number(found[1]) }))
}

// The band's and the status line's view of the run (design note 5). The record's figures and the backlog's items are the
// ones the add-on itself last read or wrote (`keepRecord`, `keepItems`), so a redraw reads no file but where a cell is
// empty or another run's: that cell is read once for the run (`refillLook`), and where the read leaves it so, null figures
// and no item on the 🔵 line. The moment between a decision and its kick (S10p) is never held
// by a halted or disarmed run (`unmarked`; a disarm deletes the state); while compacting, the phase in hand is the phase
// just passed (the baseline has moved on).
async function viewOf($: EngineInterface, state: LoopState): Promise<LoopView> {
  await refillLook($, state)
  const waiting = typeof state.waiting === 'string' && state.halted === null ? say($, 'shown', state.waiting) : null
  const kept = await read($, lookRecord)
  const record = kept !== null && kept.name === nameOf(state) ? kept : null
  const held = state.moment ?? null
  const moment = held === null ? null : { kind: held.kind, cause: held.cause, from: held.from, next: held.next }
  const inHand = moment?.kind === 'compacting' ? moment.from : state.baseline
  const phase = record?.phases.find(each => each.n === inHand)
  const resetWait = state.armed && state.halted === null ? await waitingForReset($, state) : null
  const keptItems = await read($, lookItems)
  const items = keptItems !== null && keptItems.name === nameOf(state) ? keptItems : null
  const ended = state.turnWhileHalted ?? null
  return {
    armed: state.armed,
    ledger: state.ledgerPath,
    index: String(inHand),
    rekicks: state.rekicks,
    compactions: state.compactions ?? 0,
    // The band and the approval pane show the halt's reason (design note 1, item 9).
    halted: state.halted === null ? null : say($, 'shown', state.halted),
    waiting,
    gate: state.gate,
    lastBanner: state.lastBanner,
    run: nameOf(state),
    title: phase === undefined ? null : phase.title,
    attempt: phase === undefined ? null : phase.attempts,
    done: record === null ? null : record.phases.filter(each => each.status === 'done').length,
    total: record === null ? null : record.phases.length,
    // The checker is out, or due: its spawn is scheduled and has not ended (S10p, finding 2).
    checking: state.pending !== null || state.checkerDue === true,
    asks: waiting === null ? [] : await asksOf($, state, state.waiting as string),
    limitWait: state.armed && state.halted === null && resetWait !== null,
    escape: state.armed && state.halted === null && escaped(await read($, escapeBeat), state),
    // The beat with no turn running (S13i, C12, C36): the run waits on the operator's message.
    escapeIdle: state.armed && state.halted === null && escaped(await read($, escapeBeat), state) && (await heldTurn($)) === null,
    // A `/resume` away (C23): the run's own conversation, named while this process shows another.
    away: state.armed && typeof state.owner === 'string' && awayFrom(state, await leaseOf($)) ? state.owner.slice(0, 8) : null,
    // Another session's live lease (C51): its holder and last beat, from the stored run this draw read.
    holder: holderOf(state, await leaseOf($), await $.clock.now()),
    // An agent of the run told quiet (S13v, C39): the one quiet longest, while the run is armed and not halted.
    quiet: state.armed && state.halted === null ? await quietOf($, state) : null,
    phases: (record?.phases ?? []).map(each => ({
      n: each.n, status: each.status, attempts: each.attempts, startedAt: each.startedAt, doneAt: each.doneAt, parkedOn: each.parkedOn ?? [],
    })),
    openItems: items === null ? 0 : items.items.filter(item => item.status === 'open').length,
    haltedAt: state.halted !== null && typeof state.gateAt === 'number' ? state.gateAt : null,
    // A main turn that ended at the halt (C77; docs/SPEC.md L-266), named while its time is at or after the halt's.
    haltedTurn: state.halted !== null && ended !== null && typeof state.gateAt === 'number' && ended.at >= state.gateAt
      ? { at: ended.at, banner: ended.banner, reason: ended.reason ?? null } : null,
    backAt: resetWait?.until ?? null,
    moment,
    // S10q: the checker due and not yet out (In Focus's `starts`); a cap the arm set, neither the arm's default nor
    // `/ate run`'s for the record's rows (`, set for this run`).
    checkerDue: state.pending === null && state.checkerDue === true,
    // The agent due or out is the final re-check (DECISIONS 885 (6)); absent otherwise.
    ...(state.pending?.recheck !== undefined || (state.pending === null && state.checkerDue === true && (state.recheck ?? null) !== null) ? { recheck: true } : {}),
    capSet: typeof state.cap === 'number' && state.cap !== REKICK_CAP && record !== null && state.cap !== capFor(record.phases.length),
    // A pause's halt (`haltBy`), the band's ⏸️ paused; the pause after this phase, its phase while it is set (DECISIONS 874 (2)).
    paused: state.halted !== null && state.haltBy === 'pause',
    pauseAfter: typeof state.pauseAfter === 'number' ? state.pauseAfter : null,
    // The continue until rule other than all, in its own words, for In Focus's Next (Phase 20, slice C; DECISIONS 878 (d)).
    until: state.until === undefined || state.until === null ? null : state.until.rule,
  }
}
// The holder a second session names (C51): another session holds the stored run on a live lease (`heldByAnother`), never
// this process's own run away (C23); its id's first 8 characters and its last beat.
const holderOf = (state: LoopState, lease: Lease, now: number) => (heldByAnother(state, lease, now) && !awayFrom(state, lease)
  && typeof state.owner === 'string' ? { id: state.owner.slice(0, 8), beat: state.beat ?? 0 } : null)
const escaped = (beat: { epoch: number | undefined; baseline: unknown } | null, state: LoopState) =>
  beat !== null && beat.epoch === state.epoch && beat.baseline === state.baseline

// The open items a wait on the operator names (`schedule`'s text), each as the band's 🔵 line shows it.
async function asksOf($: EngineInterface, state: LoopState, waiting: string): Promise<LookAsk[]> {
  const ids: string[] = waiting.match(/\b(?:BL-\d+|P0\.\d+)\b/g) ?? []
  const kept = await read($, lookItems)
  if (ids.length === 0 || kept === null || kept.name !== nameOf(state)) return []
  return kept.items.filter(item => item.status === 'open' && ids.includes(item.id)).map(item => ({
    id: item.id, kind: item.kind, text: say($, 'shown', item.text),
    settles: item.kind === 'choice' && item.settlesAt !== null ? clockOf(item.settlesAt) : null,
    settlesAt: item.kind === 'choice' ? item.settlesAt : null,
    options: item.options.map(each => say($, 'shown', each)),
  }))
}

// The record's figures and the backlog's items kept for the look as the add-on reads or writes them.
async function keepRecord($: EngineInterface, record: RunRecord) {
  const phases = record.phases.map(phase => ({
    n: phase.n, title: phase.title, attempts: phase.attempts, status: phase.status, startedAt: phase.startedAt, doneAt: phase.doneAt,
    parkedOn: phase.parkedOn ?? [],
  }))
  await update($, lookRecord, () => ({ name: record.name, phases }))
}
async function keepItems($: EngineInterface, backlog: Backlog) {
  const items = backlog.items.map(item => ({
    id: item.id, kind: item.kind, phase: item.phase, text: item.text, status: item.status, settlesAt: item.settlesAt ?? null,
    options: lettered(item).map(each => each.replace(/^[A-F]\. /, '').replace(/ \(recommended\)$/, '')), answer: item.answer ?? null,
  }))
  await update($, lookItems, () => ({ name: backlog.name, items }))
}
// The look's cells read again from the run's files by `recordFor` and `backlogFor`, which keep them: both at every
// session start, before its first draw (`force`, C01's fix (1)), and at a draw each cell that is empty or another run's
// (C01's fix (2)). Redraws read no file, so a cell a read leaves so is marked for the run (`lookMissed`) and read no more
// until a draw finds it the run's. A file that cannot be read is noted, and its cell is left as it was.
async function refillLook($: EngineInterface, loop: LoopState, force = false) {
  const name = nameOf(loop)
  const missed = await read($, lookMissed)
  if (force || ((await read($, lookRecord))?.name !== name && missed.record !== name)) {
    await recordFor($, loop).catch(noted($, "the run's record could not be read for the look"))
  }
  if (force || ((await read($, lookItems))?.name !== name && missed.items !== name)) {
    await backlogFor($, loop).catch(noted($, "the run's backlog could not be read for the look"))
  }
  const record = (await read($, lookRecord))?.name === name ? null : name
  const items = (await read($, lookItems))?.name === name ? null : name
  if (record !== missed.record || items !== missed.items) await update($, lookMissed, () => ({ record, items }))
}

// The band's tabs' sources (S10l), each read only while its tab is open: the run's items and record as the add-on kept
// them (no file is read), the session's usage, samples, model and tools, the run's settings. Every shown text goes
// through the redact rule.
async function tabSources($: EngineInterface, tab: TabId, shown: LoopView | null): Promise<Partial<DashInput>> {
  const run = shown?.run
  const sources: Partial<DashInput> = {}
  // In Focus reads the record for compacting's next title, and the usage and the settings for its context line and its
  // Next's check only in the working states (S10q). The settings' reads start first, beside the others (Phase 22, V2-D).
  const working = tab === 'focus' && shown !== null && runShownView(shown) && isWorking(shown)
  const settings = tab === 'backlog' || tab === 'agents' || tab === 'settings' || working ? settingsDrawn($, tab === 'settings') : null
  settings?.catch(() => undefined)
  if (tab === 'backlog') {
    const kept = await read($, lookItems)
    sources.items = kept === null || kept.name !== run ? [] : kept.items.map(item => ({
      ...item, text: say($, 'shown', item.text), options: item.options.map(option => say($, 'shown', option)),
      answer: item.answer === null ? null : say($, 'shown', item.answer),
    }))
  }
  if (tab === 'timeline' || tab === 'focus') {
    const kept = await read($, lookRecord)
    sources.record = kept === null || kept.name !== run ? [] : kept.phases.map(phase => ({ ...phase, title: say($, 'shown', phase.title) }))
  }
  if (tab === 'usage' || tab === 'agents' || working) sources.usage = await $.session.usage().catch(() => null)
  if (tab === 'usage') sources.samples = await read($, spark)
  // Main's model for the Agents tab and Settings' roles table, as the session gives it; its effort, Settings' alone, as the
  // main loop's latest request named it (DECISIONS 2026-10-28).
  if (tab === 'agents' || tab === 'settings') sources.model = await $.session.model().then(model => say($, 'shown', model), () => null)
  if (tab === 'settings') sources.effort = mainEffort ?? null
  if (tab === 'priorities') sources.tools = (await $.tool.list().catch(() => [])).map(tool => ({ name: say($, 'shown', tool.name), mcp: tool.mcp }))
  if (settings !== null) sources.settings = await settings
  return sources
}
// The settings a draw shows (Phase 22, V2-D): the ones read for the band's last draw of them in this load, read again
// after this draw, so a draw waits on no read of the store or a file (live on 2.1.346, while ATE's own work ran, each
// such read waited about 110 ms); the read again redraws the band where they changed (`settingsRead`), and a draw
// while it runs has it run once more after it. The first draw of a load reads them itself.
const settingsKept = new Map<string, DashSettings>()
const settingsAgain = new Map<string, boolean>()
async function settingsDrawn($: EngineInterface, tab: boolean): Promise<DashSettings> {
  await read($, settingsRead)
  const key = `${await $.session.root()}|${tab}`
  const kept = settingsKept.get(key)
  if (kept === undefined) {
    const now = await settingsOf($, tab)
    settingsKept.set(key, now)
    return now
  }
  if (settingsAgain.has(key)) settingsAgain.set(key, true)
  else void settingsReadAgain($, key, tab)
  return kept
}
async function settingsReadAgain($: EngineInterface, key: string, tab: boolean): Promise<void> {
  settingsAgain.set(key, false)
  try {
    const now = await settingsOf($, tab)
    if (JSON.stringify(now) !== JSON.stringify(settingsKept.get(key))) {
      settingsKept.set(key, now)
      await update($, settingsRead, count => count + 1)
    }
  } catch (error) {
    noted($, "Settings' values could not be read again")(error)
  }
  const again = settingsAgain.get(key) === true
  settingsAgain.delete(key)
  if (again) await settingsReadAgain($, key, tab)
}
// The run's settings where it keeps one (the ones `/ate arm` and `/ate run` take, as the run holds them: as the arm stored
// them, or as Claude's tool last changed them), and yolo's live value: Settings' rows, Backlog's office hours and the
// checker's model. `steps` (S13e; docs/SPEC.md L-226): Yolo's two buttons, the side it holds off; with a run armed here,
// each setting's that the tool would set (`settingFence`), each button on where its press goes somewhere (`settingStep`).
// Where another session holds the run (S13e-6, restating S13e-3's ruling 7), each setting's buttons are drawn as the run's
// own session draws them, from the run as stored, since a press there is kept in this machine's file for that session
// to take (`heldPressed`); Yolo's are off, the run's own act. With no run armed here, Settings' rows are the next arm's
// (`settingsIdle`); each row names its source (`sources`; docs/SPEC.md L-227), and Settings its notices (`settingsNamed`).
async function settingsOf($: EngineInterface, tab = false): Promise<DashSettings> {
  // Its reads wait on no other, so they start together (Phase 22, V2-D): Settings' own (`reads`), then the run's.
  const reads = tab ? settingsReads($) : null
  const [state, yolo, lease, now, usage, record] = await Promise.all([
    load($).catch(() => null), yoloOn($), leaseOf($), $.clock.now(), $.session.usage().catch(() => null), read($, lookRecord),
  ])
  const held = state !== null && heldByAnother(state, lease, now)
  const steps: Record<string, [boolean, boolean]> = { yolo: held ? [false, false] : [yolo, !yolo] }
  const machine = reads !== null ? machineShown(held, steps, await reads.machine) : {}
  if (state === null || (!state.armed && state.halted === null)) return reads !== null ? { ...(await settingsIdle($, yolo, steps, reads)), ...machine } : { yolo, steps }
  const window = state.armed ? usage?.context.window : undefined
  const top = await capTop($, state, record)
  const endsOf = (key: SettingKey) => settingEnds(key, state.rekicks, key === 'compact_at' ? window : undefined, top)
  for (const key of state.armed ? SETTING_KEYS : []) {
    const was = settingNow(state, key)
    if (was === undefined || settingFence(state, key) !== null) continue
    const ends = endsOf(key)
    steps[key] = [settingStep(key, was, -1, ends) !== null, settingStep(key, was, 1, ends) !== null]
  }
  // Continue until while the run is armed (DECISIONS 874 (3)): its rule and its buttons, from the record the look keeps
  // (no file is read at a draw).
  const kept = state.armed ? record : null
  const phases = kept !== null && kept.name === nameOf(state) ? kept.phases : []
  const stops = untilSteps(state.until, phases)
  if (state.armed) steps.until = held ? [false, false] : [stops[0] !== null, stops[1] !== null]
  // Office hours on Settings (Phase 20, slice C; DECISIONS 878 (b)): the stored setting, which its `<` `>` change as the
  // tool's set does, the armed run's own window kept in their cycle while it is in force (`hoursStep`); off where
  // another session holds the run, as Yolo's.
  const hoursNow = reads !== null ? await reads.hours : null
  const hoursOwn = state.armed && state.hours !== undefined && state.hours !== null ? hoursEcho(state.hours) : null
  if (hoursNow !== null) steps.office_hours = held ? [false, false] : [hoursStep(hoursNow, -1, hoursOwn) !== null, hoursStep(hoursNow, 1, hoursOwn) !== null]
  const sources = runSources(state)
  return {
    ...machine, ...(state.armed ? { until: untilText(state.until) } : {}),
    steps, sources, ...(await settingsNamed(reads?.unshared ?? null, state.configNotices ?? [], state.configSeen, sources, endsOf)), ...(held && state.armed ? { held: true as const } : {}),
    ...(state.validate ? { checker: state.validatorModel ?? 'opus' } : {}),
    ...(typeof state.budget === 'number' ? { budget: state.budget } : {}),
    cap: state.cap ?? REKICK_CAP, stall: state.stallMinutes ?? STALL_MINUTES,
    ...(state.timerMinutes === undefined ? {} : { timer: state.timerMinutes }),
    hours: hoursNow !== null ? ownValue(hoursNow) : state.hours === undefined || state.hours === null ? 'off' : hoursEcho(state.hours), yolo,
  }
}

// This machine's effort and notification level as Settings draws them (Phase 20, slice B), armed or not: each value, its
// default where unset, and its buttons, each on where its press goes somewhere, both off where another session holds the
// run (a press there is refused, as Yolo's).
function machineShown(held: boolean, steps: Record<string, [boolean, boolean]>, read: Partial<Record<MachineKey, string>>): Pick<DashSettings, 'effort' | 'notify'> {
  const value = (key: MachineKey) => read[key] ?? MACHINE_STEPS[key][0] ?? ''
  for (const key of MACHINE_KEYS) steps[key] = held ? [false, false] : [machineStep(key, value(key), -1) !== null, machineStep(key, value(key), 1) !== null]
  return { effort: value('effort'), notify: value('notify') }
}

// Settings' own reads (Phase 22, V2-D): this machine's settings file, the stored office hours and the lines that keep
// `.ate/config.json` out of git wait on no other read, so Settings' draw starts them together and waits on the slowest,
// not on their sum (live on 2.1.346, each read in turn, a Settings redraw took 28 ms alone and up to 83 ms beside other
// work). A read that fails fails where it is awaited, as before.
type SettingsReads = { machine: Promise<Partial<Record<MachineKey, string>>>; hours: Promise<string | null>; unshared: Promise<Awaited<ReturnType<typeof unsharedBy>>> }
function settingsReads($: EngineInterface): SettingsReads {
  const root = $.session.root()
  const machine = root.then(at => machineRead(configFiles($), at))
  machine.catch(() => undefined)
  const hours = ownNow($, 'office_hours').catch(() => null)
  return { machine, hours, unshared: root.then(at => unsharedBy($, at.replace(/\\/g, '/'))).catch(() => null) }
}

// Each setting's source, as Settings names it (S13e-3; docs/SPEC.md L-227): the arm's word this run's, a settings file by
// its own word, none the default.
const SOURCE_WORDS: Record<string, string> = { word: 'this run', [CONFIG_FILES.shared]: 'project', [CONFIG_FILES.local]: 'this machine' }
// With a run: its newest change of the setting that stands, a press's kept in its file by that file and any other this
// run's; else where the arm took it (`configFrom`). A run stored before S13e-3 keeps no `configFrom`, and names none,
// but for a pending Compact at its first turn's end took from a file (`budgetSet`: each other key '', none). A
// hand's edit the reader took (`edited`, S13e-5b) names the file that now gives the key as the run last read the files
// (`configSeen`, this machine's first), never the file edited; `auto` or neither file the default.
function runSources(state: LoopState): Record<string, string> {
  const sources: Record<string, string> = {}
  for (const key of SETTING_KEYS) {
    const last = (state.changes ?? []).filter(each => each.key === key && each.undone !== true).at(-1)
    const local = state.configSeen?.local?.[key]
    const gives = local !== undefined ? [CONFIG_FILES.local, local] : [CONFIG_FILES.shared, state.configSeen?.shared?.[key]]
    const from = last?.edited === true ? (gives[1] === undefined || gives[1] === 'auto' ? 'default' : gives[0])
      : last !== undefined ? last.press?.file ?? 'word' : state.configFrom === undefined ? undefined : state.configFrom[key] ?? 'default'
    if (from !== undefined && from !== '') sources[key] = SOURCE_WORDS[from] ?? 'default'
  }
  return sources
}

// The values the next arm would take with no word given (the arm's order: the files, then the computed default), each
// file read again now (`configTaken`): Compact at by the session's window, none where no window is read; Max restarts by
// the plan the band holds; the timer the office hours', else 60. With the file each came from (`from`) and the window.
// The files' raw values as read (`seen`) and each read with a notice (`notices`) come too, for Settings' naming (S13e-6).
// `top` is Max restarts' default by that plan, whose larger with 300 is its ceiling in the files and the idle ends (L3-3b).
type IdleValues = { values: Partial<Record<SettingKey, number | string>>; from: ConfigTaken['from']; window?: number; top: number; seen: ConfigSeen; notices: ConfigRead[] }
async function idleValues($: EngineInterface): Promise<IdleValues> {
  // Its reads that wait on no other start together (Phase 22, V2-D).
  const [usage, kept, hours] = await Promise.all([$.session.usage().catch(() => null), read($, lineKept), readHours($).catch(() => null)])
  const window = typeof usage?.context.window === 'number' ? usage.context.window : undefined
  const top = capFor(kept?.phases ?? 0)
  const config = await configTaken(configFiles($), await $.session.root(), window ?? null, top)
  const budget = config.budget ?? budgetFor(window)
  const values = {
    ...(budget === null ? {} : { compact_at: budget }), max_restarts: config.cap ?? top,
    wake_if_idle_for: config.stallMinutes ?? STALL_MINUTES,
    auto_answer_after: config.timerMinutes ?? hours?.timerMinutes ?? TIMER_MINUTES,
    checker_model: config.validatorModel ?? 'opus',
  }
  return { values, from: config.from, ...(window === undefined ? {} : { window }), top, seen: config.seen, notices: config.notices }
}

// Settings with no run armed here (S13e-3; Phase 12's study: read at each draw of Settings with no run; docs/SPEC.md
// L-227): each row the next arm's value (`idleValues`), its buttons from it inside its ends (no restarts used), and its
// source; Compact at `auto · pending`, both buttons off, where no window is read. Office hours are the stored setting with
// its `<` `>`, as the armed path draws them (Phase 22, polish 20); the roles table stays a run's.
async function settingsIdle($: EngineInterface, yolo: boolean, steps: Record<string, [boolean, boolean]>, reads: SettingsReads): Promise<DashSettings> {
  const idle = await idleValues($)
  for (const key of SETTING_KEYS) {
    const was = idle.values[key]
    const ends = settingEnds(key, 0, key === 'compact_at' ? idle.window : undefined, idle.top)
    steps[key] = was === undefined ? [false, false] : [settingStep(key, was, -1, ends) !== null, settingStep(key, was, 1, ends) !== null]
  }
  const sources = Object.fromEntries(SETTING_KEYS.map(key => [key, SOURCE_WORDS[idle.from[key] ?? ''] ?? 'default']))
  const { compact_at: budget, max_restarts: cap, wake_if_idle_for: stall, auto_answer_after: timer, checker_model: checker } = idle.values
  const named = await settingsNamed(reads.unshared, idle.notices.map(configNotice), idle.seen, sources, key => settingEnds(key, 0, key === 'compact_at' ? idle.window : undefined, idle.top))
  const hoursNow = await reads.hours
  if (hoursNow !== null) steps.office_hours = [hoursStep(hoursNow, -1, null) !== null, hoursStep(hoursNow, 1, null) !== null]
  return {
    idle: true, steps, sources, budget: typeof budget === 'number' ? budget : null, cap: Number(cap), stall: Number(stall), timer: Number(timer),
    checker: String(checker), yolo, ...named,
    ...(hoursNow === null ? {} : { hours: ownValue(hoursNow) }),
  }
}

// Settings' naming (S13e-6; Phase 12's study: "the band and the status line name the file and the place of the error",
// and a value outside its ends "runs at the nearest end, and the band says so"): each notice in the toast's words
// (`configWords`), a line each (`notes`); each row whose source is a file holding a raw number past its ends, that number
// (`past`); and, on Settings' own draw (`unshared`, its read started with the draw's others), the line that keeps
// `.ate/config.json` out of git with the line to add after it (by `unsharedBy`, the notice's own judgment; a read that
// fails draws none).
async function settingsNamed(unshared: SettingsReads['unshared'] | null, notices: NonNullable<LoopState['configNotices']>, seen: ConfigSeen | undefined,
  sources: Record<string, string>, ends: (key: SettingKey) => [number, number]): Promise<Pick<DashSettings, 'notes' | 'past' | 'unshared'>> {
  const notes = notices.map(notice => ` ${configWords(notice).replace(/^in /, 'In ')}`)
  const past: Record<string, number> = {}
  for (const key of SETTING_KEYS) {
    const raw = sources[key] === SOURCE_WORDS[CONFIG_FILES.local] ? seen?.local?.[key] : sources[key] === SOURCE_WORDS[CONFIG_FILES.shared] ? seen?.shared?.[key] : undefined
    const [lo, hi] = ends(key)
    if (typeof raw === 'number' && (raw < lo || raw > hi)) past[key] = raw
  }
  const found = unshared === null ? null : await unshared
  return {
    ...(notes.length === 0 ? {} : { notes }), ...(Object.keys(past).length === 0 ? {} : { past }),
    ...(found === null ? {} : { unshared: ` Line ${found.n} of ${found.file} (${found.line}) keeps ${CONFIG_FILES.shared} out of git: ${found.put}` }),
  }
}

// A failure that must not stop a step (docs/SPEC.md L-27, L-59), noted in the debug log instead. The error's text
// goes through the redact rule (docs/SPEC.md L-78).
const noted = ($: EngineInterface, what: string) => (error: unknown) =>
  $.ui.log(`ate: ${what} (${redact(error instanceof Error ? error.message : String(error))})`, { to: 'debug' })

// Every text the add-on shows a person goes through the redact rule first, whole, before any cut (design note 1, item
// 9; docs/SPEC.md L-108): a toast is shown here; a push's message, the band's and the pane's halt reason and
// `/ate status`'s printed state (`shown`) are answered for their caller to show. Stored state and event lines have
// their own rule (`save`, `log`).
function say($: EngineInterface, kind: 'toast' | 'shown', text: string): string {
  const shown = redact(text)
  if (kind === 'toast') $.ui.toast(shown)
  return shown
}

// What is stored never holds a text of a secret's shape (docs/SPEC.md L-78): the loop goes through the record rule,
// which leaves the loop's own read-back keys as they are. It answers the loop as it was stored.
async function save($: EngineInterface, state: LoopState | null, quiet = false): Promise<LoopState | null> {
  const key = keyOf(await $.session.root())
  const kept = state === null ? null : redactRecord(state)
  if (kept === null) await $.store.delete(key)
  else await $.store.set(key, kept)
  if (lowerKey(key) !== key) await $.store.delete(lowerKey(key))
  if (kept === null) await keyedDelete($, copyKey(key.slice('loop:'.length)))
  if (kept === null) await ownDropped($, key.slice('loop:'.length), 'the own prints were not removed')
  // The plan page's block where the run's own state changed (`pageRunWritten`; review A-2-3), best effort.
  if (kept !== null && pageRunKey(kept) !== pageRunShown) await pageRunWritten($, kept).catch(pageUnwritten($, kept))
  // A halt or an approval stop shows a hidden band again by itself (Phase 20, slice C; DECISIONS 878 (c)), best effort:
  // the band's draw shows it at a halt whatever the store holds.
  if (kept !== null && kept.halted !== null) await bandUnhidden($, key.slice('loop:'.length), kept.gate === 'approval' ? 'approval' : 'halt').catch(noted($, 'the hidden band could not be shown again'))
  // The write is the step; the redraw after it is best effort, so a failed redraw never stops what the write decided.
  if (!quiet) await show($, kept).catch(noted($, 'redraw failed'))
  return kept
}

// State changes go one at a time (docs/SPEC.md L-58): each step of this queue reads the stored value, decides, and writes, so no
// other write lands between its read and its write and is lost. `decide` is plain and synchronous (whatever it needs
// from outside is read before the step); it answers the value to write, `null` to remove it, or `undefined` to leave
// it as it is. Only these steps write the stored state; reads stay outside the queue, but the backlog's read for its
// write, made in that write's step (`backlogStep`, DECISIONS 2026-10-28). A quiet step (the heartbeat) leaves the band
// and status line alone. A step may carry one effect that must land with its write (an answer's grant): it runs inside
// the step, after the decision and before the write, so nothing is written between them; it never waits on another
// step. An effect that fails writes nothing, and the step answers its failure (`failed`); one that answers null writes
// nothing either, and the step answers unchanged. An effect answers the prints of the files it wrote itself: they go
// into the stored prints with the step's write. What the effect wrote over a file that stood is taken back where the
// effect then fails, or the step's save is refused, before the step answers or rejects as before (`takenBack`; S10al-3-3,
// 2026-11-04; docs/SPEC.md L-58): so a step that fails writes nothing. Each of the three effects that write the run's
// files answers null only before its first write (`recorded`'s never; `backlogStep`'s and the Undo's, before
// `wroteBacklog`), so a null answer has nothing to take back.
let stateChanges: Promise<unknown> = Promise.resolve()
type Changed = { before: LoopState | null; after: LoopState | null; changed: boolean; failed?: unknown }
function change(
  $: EngineInterface, decide: (now: LoopState | null) => LoopState | null | undefined, quiet = false,
  effect?: (before: LoopState, taken: Taken) => Promise<Prints | undefined | null>,
): Promise<Changed> {
  const step = stateChanges.then(async (): Promise<Changed> => {
    const before = await load($)
    const next = decide(before)
    if (next === undefined) return { before, after: before, changed: false }
    let wrote: Prints | undefined | null
    const taken: Taken = []
    if (effect !== undefined && before !== null) {
      try {
        wrote = await effect(before, taken)
      } catch (failed) {
        await takenBack($, taken)
        return { before, after: before, changed: false, failed }
      }
      if (wrote === null) return { before, after: before, changed: false }
    }
    const after = wrote === undefined || next === null || next.prints === undefined ? next : { ...next, prints: { ...next.prints, ...wrote } }
    const saved = await save($, after, quiet).catch(async (failed: unknown) => {
      await takenBack($, taken)
      throw failed
    })
    if (runShown(before) && !runShown(saved)) sparkStopped()
    // A write that drops the checker a halt kept (C09, C39: `heldCheck`), not as the run's pending checker, drops its
    // steps too (`holdDropped`). Not waited on here: its redraw waits on this queue.
    const held = before?.heldCheck ?? null
    if (held !== null && (saved?.heldCheck ?? null) === null && saved?.pending?.agentId !== held.agentId) {
      void holdDropped($, held.agentId).catch(noted($, "a held checker's steps could not be dropped"))
    }
    return { before, after: saved, changed: true }
  })
  stateChanges = step.catch(() => undefined)
  return step
}

// What a step's effect wrote over a file that stood (S10al-3-3, 2026-11-04; docs/SPEC.md L-58; DECISIONS lines 341 and
// 342): its path, the text it held before and the text written, and what puts back what the add-on kept of it (the
// memory's print, the look). A file the effect made where none was is not held: it stands, as `$.fs` removes nothing.
type Taken = { path: string; before: string; text: string; put: () => Promise<unknown> }[]

// The take-back, last written first: a file is put back only while it holds the effect's own text, so another
// process's later write stands; its compare and its write-back are two calls with nothing between them (neither the
// store nor the disk gives a compare-and-write), and then its print and its look are put back. One whose read or
// write-back fails is passed over with one `put-back-failed` line naming the file and the error (C65): the file then
// keeps the add-on's own write with its print in the memory, so no compare takes it for another hand's change
// (docs/SPEC.md L-71).
async function takenBack($: EngineInterface, taken: Taken) {
  for (const each of [...taken].reverse()) {
    try {
      if ((await $.fs.read(each.path)) !== each.text) continue
      await $.fs.write(each.path, each.before)
    } catch (error) {
      await relative($, each.path).then(file => log($, { event: 'put-back-failed', file, error: errorText(error) })).catch(noted($, 'put-back-failed'))
      continue
    }
    await each.put().catch(() => undefined)
  }
}

// What the take-back of one file needs, learned before the effect's first write, where a step asks for one (`taken`):
// the text the file holds (`asLeft`'s read where it made one, else a read; none where the file is not there, so it
// stands), the memory's print of it (`label`, as `ownWrite` holds it) and its look (`look`). It answers what holds the
// effect's write just before it lands; nothing where no take-back is asked for. A read that fails fails the effect, but
// the ledger's own (S10al-3-3, 2026-11-04; L-15, L-119): an unreadable ledger is an edit that the next render from the
// record overwrites, never a step's failure, so that read's failure is noted in the debug log and holds no take-back,
// and the ledger's write stands, as a file the effect made stands.
async function taking(
  $: EngineInterface, taken: Taken | undefined, loop: LoopState, path: string, was: string | null | undefined,
  label: string | null, look: () => Promise<unknown>,
): Promise<(text: string) => void> {
  if (taken === undefined) return () => undefined
  let found = was
  if (found === undefined) {
    try {
      found = (await $.fs.exists(path)) ? await $.fs.read(path) : null
    } catch (error) {
      if (path !== loop.ledgerPath) throw error
      noted($, 'the ledger could not be read for its take-back')(error)
      found = null
    }
  }
  const before = found
  if (before === null) return () => undefined
  const held = label === null ? undefined : (await ownFor($, loop))?.[label]
  const put = async () => {
    if (label !== null) {
      await ownTaken($, loop.epoch)
      await update($, ownPrints, now => {
        if (now === null || now.epoch !== loop.epoch) return now
        const { [label]: _wrote, ...prints } = now.prints
        return { epoch: now.epoch, prints: held === undefined ? prints : { ...prints, [label]: held } }
      })
      await keepOwn($, loop.epoch)
    }
    await look()
  }
  return text => {
    taken.push({ path, before, text, put })
  }
}

// A run shown (armed, or halted): its end (a disarm, a 🟢) stops the sparkline's timer, so none outlives the run.
const runShown = (state: LoopState | null) => state !== null && (state.armed || state.halted !== null)
const runShownView = (shown: LoopView) => shown.armed || shown.halted !== null
// The sparkline's samples (N1): the context's tokens every 10 s, only while a turn is open; the timer stops when none is.
function sparkStarted($: EngineInterface) {
  if (sparkTimer !== null) return
  sparkTimer = $.clock.every(10_000, () => {
    void $.session.usage().then(usage => update($, spark, held => [...held, usage.context.tokens ?? 0].slice(-21))).catch(() => undefined)
  })
}
function sparkStopped() {
  sparkTimer?.cancel()
  sparkTimer = null
}

// A step of the same queue whose work is its own: the tripwire's compare, which writes no stored value, and a message's
// save (`keepMessage`), which writes the messages file and then stores its prints itself, so neither reads between the
// other's print and write. Never called inside a step.
function queued<T>(work: () => Promise<T>): Promise<T> {
  const step = stateChanges.then(work)
  stateChanges = step.catch(() => undefined)
  return step
}

// The same run its writer read: armed, the same arming, position, halt and validator. A decision drawn from an older
// reading of the run writes nothing.
const sameRun = (now: LoopState | null, read: LoopState): now is LoopState =>
  now !== null && now.armed && now.epoch === read.epoch && now.baseline === read.baseline
  && now.halted === read.halted && (now.pending?.agentId ?? null) === (read.pending?.agentId ?? null)

// A deferred compaction's mark (BUG-004) is dropped by every write that changes the run's course (a decision but a ⏳ wait, a
// PASS, a FAIL's re-kick, a park's skip-ahead, the completion, a usage-limit wait, a re-kick after your message, a takeover),
// so it never outlives a halt, a restart or a re-arm, and a kick decided since never has a second one after it. The
// moment and the checker's due flag (S10p) go with it, but the deferred compaction keeps both: a write that sets one sets it after.
// So does a stored stall wake (C09), a refused kick kept due (C78), a step held for the run's own conversation (C23), and
// a go's owed kick (S13z, C63): what changed the run's course ends the wait it woke. It ends an API error's row too (C31),
// and a checker a halt kept for Clear halt (C09, `heldCheck`).
const unmarked = (state: LoopState): LoopState => {
  const { moment: _moment, checkerDue: _due, wake: _wake, usage: _usage, keptKick: _kept, heldStep: _held, goOwed: _owed, apiErrors: _errors, limitRefreshed: _limit, ...rest } = state
  delete rest.heldCheck
  // A clear's kick owed to a running turn's end (Phase 17 fix turn T6, `clearOwed`): the course changed, so it is no
  // longer owed.
  delete rest.clearOwed
  delete rest.dueRetried
  delete rest.dueFailed
  return (state.compactDue ?? null) === null ? rest : { ...rest, compactDue: null }
}

// The add-on's kicks never stack (BUG-002; design note 2, item 8): a kick is pending from its submit until the main
// loop's turn that starts with it (its text holds the kick's first line, its mark), else the end of the first main-loop
// turn to start after it. None goes while one is pending, and the loop's kicks none while a main turn runs.
const markOf = (text: string) => (text.split('\n')[0] ?? '').slice(0, 200)
async function kickBarred($: EngineInterface): Promise<'kick-pending' | 'turn-running' | null> {
  if ((await read($, kickPending)) !== null) return 'kick-pending'
  return (await heldTurn($)) === null ? null : 'turn-running'
}
// A kick of the add-on's ends the Escape beat where its own turn starts (change 7; S13i, C12, C36): the `turn.start` that
// takes its mark, since that turn is the add-on's, not the operator's. A kick the host holds leaves the beat standing, so
// the operator's next message is still read as the one after an Escape. A kick with no mark is never taken at a start,
// so it ends the beat at its submit. A go's owed kick (S13z, C63; docs/SPEC.md L-246) is paid by its send: where the
// caller's run holds the mark, it comes off the stored run (`owedPaid`).
const kickSent = async ($: EngineInterface, text: string, run: LoopState | null = null) => {
  if (markOf(text) === '') await beatEnded($)
  const at = await $.clock.now()
  await update($, kickPending, () => ({ mark: markOf(text), at })).catch(noted($, 'the pending kick could not be noted'))
  if ((run?.goOwed ?? null) !== null) await owedPaid($)
}
// The owed go's mark taken off the stored run, quietly; a refused write is noted and the kick goes as before, and the
// sweep's once rule (`owedSent`) keeps the mark from a second send by this process.
const owedPaid = ($: EngineInterface) => change($, now => (now === null || (now.goOwed ?? null) === null ? undefined
  : (({ goOwed: _owed, ...rest }) => rest)(now)), true).then(() => undefined, noted($, 'the owed go could not be taken off'))
async function beatEnded($: EngineInterface) {
  try {
    if ((await read($, escapeBeat)) === null) return
    await update($, escapeBeat, () => null)
    void redraw($).catch(noted($, 'redraw failed'))
  } catch (error) {
    noted($, 'the Escape beat could not be ended')(error)
  }
}
const kickUnsent = ($: EngineInterface, text: string) =>
  update($, kickPending, held => (held?.mark === markOf(text) ? null : held)).catch(noted($, 'the pending kick could not be cleared'))
// A kick that no turn has started 5 minutes after its submit is lost to the host's hold (S13i-2, C38, C12): the minute
// tick tells it once, by one `kick-lost` line and the Escape beat set where none holds, so the band, the status line and
// the hint say the run waits on the operator's message, and that message is decided as after an Escape. It is never sent
// again, since a resend stacks behind it or meets the same hold; its mark stays (`told`), so no other kick goes until a
// main turn takes it.
const KICK_LOST_MS = 5 * 60_000
async function kickLost($: EngineInterface, loop: LoopState) {
  const now = await $.clock.now()
  const lost: { minutes?: number } = {}
  await update($, kickPending, held => {
    if (held === null || held.turn !== undefined || held.told === true || held.at === undefined || now - held.at < KICK_LOST_MS) return held
    lost.minutes = Math.floor((now - held.at) / 60_000)
    return { ...held, told: true as const }
  })
  if (lost.minutes === undefined) return
  await log($, { event: 'kick-lost', index: loop.baseline, minutes: lost.minutes })
  if ((await read($, escapeBeat)) === null) await update($, escapeBeat, () => ({ epoch: loop.epoch, baseline: loop.baseline }))
  await redraw($)
}

// The steps of the run's agents (S13v, C39): the last step's time of the main turn (`MAIN_STEP`) and of each subagent by
// its `agentId`, in this process's memory, so a restart starts empty. A key is made at its first step, never at a start,
// which does not say whose it is; the checker's is made at its spawn too. A subagent's step also moves the main turn's
// where it stands, so a main turn that waits on a foreground helper is not quiet while that helper steps. A key goes at
// its own end, never at a main turn's end. `told` marks a key told quiet; its next step or its end takes the note off.
const MAIN_STEP = 'main'
const agentSteps = atom({ plugin: 'ate', key: 'agentSteps' } as const, {} as Record<string, { at: number; told?: true }>)
async function stepNoted($: EngineInterface, agentId: string | undefined, spawnedAt?: number) {
  const now = spawnedAt ?? (await $.clock.now())
  const was: { told?: boolean } = {}
  await update($, agentSteps, held => {
    const keys = agentId === undefined ? [MAIN_STEP] : [agentId, ...(spawnedAt === undefined && held[MAIN_STEP] !== undefined ? [MAIN_STEP] : [])]
    was.told = keys.some(key => held[key]?.told === true)
    return { ...held, ...Object.fromEntries(keys.map(key => [key, { at: now }])) }
  })
  if (was.told === true) await redraw($)
}
async function stepsEnded($: EngineInterface, key: string) {
  const was: { told?: boolean } = {}
  await update($, agentSteps, held => {
    was.told = held[key]?.told === true
    return held[key] === undefined ? held : Object.fromEntries(Object.entries(held).filter(([each]) => each !== key))
  })
  if (was.told === true) await redraw($)
}
// An agent of the run still out at a main turn's end (C77; docs/SPEC.md L-265), read after that turn's own key and open
// turn are gone: a subagent's key, by its id's first 8 characters as `quietText` names it, else a turn still open (one
// that has made no step yet), by its id; none where neither stands.
async function agentOut($: EngineInterface): Promise<string | undefined> {
  const helper = Object.keys(await read($, agentSteps)).find(key => key !== MAIN_STEP)
  if (helper !== undefined) return helper.slice(0, 8)
  return (await read($, openTurns))[0]
}
const quietKind = (key: string, loop: LoopState) => (key === MAIN_STEP ? 'main turn' : key === loop.pending?.agentId ? 'checker' : 'helper')
function quietText(key: string, kind: string, minutes: number) {
  const waits = `has made no step for ${minutes} minutes: a prompt or a tool may be waiting.`
  if (kind === 'main turn') return `ATE: the main turn ${waits}`
  if (kind === 'checker') return `ATE: the checker (${key.slice(0, 8)}) ${waits}`
  return `ATE: a helper (${key.slice(0, 8)}) ${waits} ATE holds its wakes until it moves or ends.`
}
// A quiet agent is told once (S13v, C39): on the minute tick, and first at a stall wake, each key whose last step is Wake if
// idle for old or more and not told yet gets one `turn-quiet` line, a toast, a notification (its answer unused) and the
// status line's note.
async function quietTold($: EngineInterface, loop: LoopState) {
  const now = await $.clock.now()
  const bound = (loop.stallMinutes ?? STALL_MINUTES) * 60_000
  const told: [string, number][] = []
  await update($, agentSteps, held => {
    told.length = 0
    const fresh = Object.entries(held).filter(([, each]) => each.told !== true && now - each.at >= bound)
    for (const [key, each] of fresh) told.push([key, each.at])
    return fresh.length === 0 ? held : { ...held, ...Object.fromEntries(fresh.map(([key, each]) => [key, { ...each, told: true as const }])) }
  })
  for (const [key, at] of told) {
    const kind = quietKind(key, loop)
    const minutes = Math.floor((now - at) / 60_000)
    await log($, { event: 'turn-quiet', agent: key, kind, minutes })
    const words = quietText(key, kind, minutes)
    if (!(await noticeGoes($, 'turn-quiet', 'toast'))) continue
    say($, 'toast', words)
    try {
      void $.ui.notify(say($, 'shown', words)).catch(noted($, 'a notification failed'))
    } catch (error) {
      noted($, 'a notification failed')(error)
    }
  }
  if (told.length > 0) await redraw($)
}
// A helper told quiet holds the ⏳ wakes (S13v, C39, "Pause them") until it steps or ends. The check runs first, so a helper
// quiet past the bound is told here where the minute tick has not told it yet.
async function helperQuiet($: EngineInterface, loop: LoopState): Promise<'helper-quiet' | null> {
  await quietTold($, loop)
  const held = await read($, agentSteps)
  return Object.entries(held).some(([key, each]) => each.told === true && quietKind(key, loop) === 'helper') ? 'helper-quiet' : null
}
// The status line's note (S13v, C39): the agent told quiet longest, by its words and its last step.
async function quietOf($: EngineInterface, loop: LoopState): Promise<{ who: string; since: number } | null> {
  const told = Object.entries(await read($, agentSteps)).filter(([, each]) => each.told === true).sort(([, a], [, b]) => a.at - b.at)
  const first = told[0]
  if (first === undefined) return null
  const kind = quietKind(first[0], loop)
  return { who: kind === 'main turn' ? 'the main turn' : `${kind} ${first[0].slice(0, 8)}`, since: first[1].at }
}
// A checker with no sign of life for an hour is overdue (S13w, C37). Its last sign of life is the later of its spawn
// (`pending.at`) and its last step (`agentSteps`), so a checker that steps is not overdue, nor a `pending` with no `at`.
// The minute tick tells it once, by a toast and one `checker-overdue` line, and its key leaves the steps, so it never reads
// as a quiet helper; then a first checker is replaced once, as a reply with no verdict is (its verdict kept as none, one
// more checker 500 ms later, `retried`), and a re-check's counts the claim as a FAIL. Its late verdict changes nothing:
// its `agentId` is no longer `pending`'s. The final claim's checker overdue (S13x) is told the same, and the run halts, as
// the turn end halts on such a checker's reply that is not a PASS: the final claim gets no re-check.
const CHECKER_OVERDUE_MS = 60 * 60_000
async function checkerOverdue($: EngineInterface, loop: LoopState) {
  const pending = loop.pending
  if (pending === null || pending.at === undefined) return
  const index = pending.index
  const now = await $.clock.now()
  if (now - pending.at < CHECKER_OVERDUE_MS) return
  const last = Math.max(pending.at, (await read($, agentSteps))[pending.agentId]?.at ?? pending.at)
  if (now - last < CHECKER_OVERDUE_MS) return
  const minutes = Math.floor((now - last) / 60_000)
  await log($, { event: 'checker-overdue', agentId: pending.agentId, phase: index, minutes })
  // The final re-check overdue (DECISIONS 885 (6)) is a reply with no verdict: one more re-check, or the halt at a second.
  const recheck = pending.recheck !== undefined
  const then = recheck ? ((loop.recheck?.blanks ?? 0) >= 1 ? 'ATE halts the run' : 'ATE starts one more re-check')
    : typeof index !== 'number' ? 'ATE halts the run' : pending.retried === true ? 'ATE counts the claim as a FAIL' : 'ATE starts one more checker on the claim'
  const who = recheck ? 'the final re-check' : 'the checker'
  if (await noticeGoes($, 'checker-overdue', 'toast')) say($, 'toast', `ATE: ${who} (${pending.agentId.slice(0, 8)}) has shown no sign of life for ${minutes} minutes: ${then}.`)
  await stepsEnded($, pending.agentId)
  if (recheck) return recheckAnswered($, loop, pending, `The final re-check was overdue: no sign of life for ${minutes} minutes.`)
  const excerpt = `The checker was overdue: no sign of life for ${minutes} minutes.`
  const kept: PhaseVerdict = {
    attempt: pending.attempt ?? 1, agentId: pending.agentId, model: pending.model ?? null, verdict: null, at: await isoNow($),
    evidence: await reportWritten($, loop, pending, null, excerpt), excerpt,
  }
  if (typeof index !== 'number') return act($, loop, { kind: 'halt', reason: 'the checker was overdue', banner: null }, { pending: null })
  if (pending.retried === true) return failedClaim($, loop, kept, 'the checker was overdue after a re-check')
  const record = await recordFor($, loop).catch(() => null)
  const write = (stored: LoopState | null) => (sameRun(stored, loop) ? { ...(({ apiErrors: _errors, ...rest }) => rest)(stored), pending: null, checkerDue: true } : undefined)
  const step = record === null ? await change($, write) : await recorded($, verdictKept(record, index, kept), write)
  const held = step.after
  // A record that could not be written halts the run, naming it, as a pass's does (Phase 22, L1-1).
  if (step.failed !== undefined) await unwritten($, loop, step.failed, { pending: null })
  else if (!step.changed || held === null) await dropped($, 'recheck')
  else $.clock.after(500, () => spawnValidator($, held, index, true))
}

// A kick that starts or goes on with phase work (design note 2, section 7; docs/SPEC.md L-141): the ate-phase skill with
// its args line, for a run whose record holds a plan and the phase ATE started; else the plain prompt (a ledger with no
// plan). Its mark is the first line of its text, the args line for the skill (L-142).
type Kick = { prompt: string } | { skill: string }
const kickText = (kick: Kick) => ('skill' in kick ? kick.skill : kick.prompt)
// The prompt goes as it went; the skill from a later event, as `planCommand` starts its own, since a hook the turn waits on
// refuses a command. A skill run the engine refuses clears its mark, so no kick waits on a turn that never starts, writes
// one `skill-refused` line, and is kept due on the stored run as the operator's stop (`kickKept`, C78).
function sendKick($: EngineInterface, kick: Kick) {
  if (!('skill' in kick)) return void $.prompt.submit({ text: kick.prompt })
  const args = kick.skill
  $.clock.after(0, () => void $.command.run({ command: PHASE_SKILL, args }).catch(async (error: unknown) => {
    await kickUnsent($, args)
    await log($, { event: 'skill-refused', reason: errorText(error) })
    await kickKept($, args).catch(noted($, 'the refused kick could not be kept'))
  }))
}
// A skill kick the host refused (C78: after an Escape it takes no command until the operator types) is kept due on the
// stored run, in the session that holds it, with its args line, and the Escape beat set where none holds, so the band, the
// status line and the hint say the run waits on the operator's message. The next main turn's end, the operator's message,
// sends it once whatever banner it ends on, in place of the message's re-kick or the banner's decision, unless a claim
// through ATE's tool that end would take stands (`claimStands`): the end then decides it and drops the kept kick. It is
// never sent into the same hold before that.
async function kickKept($: EngineInterface, args: string) {
  const lease = await leaseOf($)
  const step = await change($, now => (now !== null && now.armed && now.halted === null && holdsLease(now, lease) ? { ...now, keptKick: args } : undefined))
  const kept = step.after
  if (!step.changed || kept === null) return
  if ((await read($, escapeBeat)) === null) await update($, escapeBeat, () => ({ epoch: kept.epoch, baseline: kept.baseline }))
  await redraw($)
}
// The kept kick's send (C78; S13j), in `kick`'s order (L-94): its mark written, then the run checked as `kick` checks it,
// nothing awaited between that check and the send, the mark taken back where the check fails, and a skip logged as `kick`
// logs one. The message's re-kick sends it, and so does the return from a `/resume` away that held it (C23).
async function keptSent($: EngineInterface, again: LoopState, keptKick: string) {
  const barred = await kickBarred($)
  if (barred === null) {
    await kickSent($, keptKick)
    const current = await load($)
    if (sameCheck(current, again) && current.checkerDue !== true) {
      sendKick($, { skill: keptKick })
      await log($, { event: 'message-rekick', index: again.baseline, kept: true })
      return
    }
    await kickUnsent($, keptKick)
  }
  await log($, { event: 'message-rekick-skipped', index: again.baseline, kept: true, ...(barred === null ? {} : { barred }) })
  // A kick the bar skipped is owed to the barring turn's end, not dropped (Phase 22, polish 73).
  if (barred !== null) await owe($, { skill: keptKick }, 'kept', barred)
}

// A `/resume` away holds the add-on's steps for the run's own conversation (C23, "Stays put"): where this process holds the
// run's mark while it shows another conversation, a kick, the compaction at a PASS or a kept kick is not made. One write
// keeps the step on the armed run of the same arming and position, one `away-step-held` line names it with the id in
// view, and a redraw shows where the run is. The first sweep that finds the run's own id back sends it (`heldSent`), and
// the step's own checks decide there as they would have here.
async function heldAway($: EngineInterface, expected: LoopState, step: HeldStep): Promise<boolean> {
  // Read by the run its caller read, so a step in view reads the store no more often.
  const lease = await leaseOf($)
  if (!awayFrom(expected, lease)) return false
  const held = await change($, now => (now !== null && now.armed && now.epoch === expected.epoch
    && now.baseline === expected.baseline && awayFrom(now, lease) ? { ...now, heldStep: step } : undefined))
  if (!held.changed) return false
  await log($, { event: 'away-step-held', step: step.kind === 'kick' ? step.why : step.kind, index: expected.baseline, inView: lease.id })
  await redraw($).catch(noted($, 'redraw failed'))
  return true
}
// A second session's counted act (C51; DECISIONS 2026-11-17; docs/SPEC.md L-238) starts nothing in this conversation:
// one write keeps the step on the armed run of the same arming and position while another session's lease is live (a
// step held already gives way to it), and one `holder-step-held` line names the holder, whose next turn end or minute
// tick sends it (`heldSent`). True where it held the step.
async function heldThere($: EngineInterface, expected: LoopState, step: HeldStep): Promise<boolean> {
  const lease = await leaseOf($)
  const at = await $.clock.now()
  const held = await change($, now => (now !== null && now.armed && now.epoch === expected.epoch
    && now.baseline === expected.baseline && heldByAnother(now, lease, at) ? { ...now, heldStep: step } : undefined))
  if (!held.changed) return false
  await log($, { event: 'holder-step-held', step: step.kind === 'kick' ? step.why : step.kind, index: expected.baseline, holder: held.after?.owner ?? null })
  return true
}
// A second session's typed answer at a stop, or its typed `resume` at a halt, counted there (docs/SPEC.md L-239), is
// dropped with one line naming the holder.
const heldThereLine = (did: string, owner: string | null | undefined, goes = 'the answer goes there') =>
  `ATE: ${did}; session ${(owner ?? '').slice(0, 8)} holds this run, and ${goes}.`
// A stored index as the status line prints it (`statusLine`): `?` where none is stored.
function indexText(baseline: LedgerIndex | null | undefined): string {
  return baseline === null || baseline === undefined ? '?' : String(baseline)
}
// The line for a second session's Claude (C51; docs/SPEC.md L-240): below the first message that goes on here while
// another session's live lease holds the stored run, naming the holder, the run and its phase; once for that holder and
// run (`holderTold`), and again where either differs. A slash command carries none.
async function holderLine($: EngineInterface, text: string): Promise<string | null> {
  if (text.trim().startsWith('/')) return null
  const loop = await load($)
  if (loop === null || !heldByAnother(loop, await leaseOf($), await $.clock.now())) return null
  const owner = loop.owner ?? ''
  const epoch = loop.epoch ?? null
  const told = await read($, holderTold)
  if (told !== null && told.owner === owner && told.epoch === epoch) return null
  await update($, holderTold, () => ({ owner, epoch }))
  const rows = (await readLedgerAt($, loop.ledgerPath))?.rows.length ?? '?'
  const run = loop.run ?? await relative($, loop.ledgerPath)
  return `ATE: session ${owner.slice(0, 8)} holds the run ${run} here (phase ${indexText(loop.baseline)} of ${rows}); this session does not drive it, ` +
    "and ATE's tools take only the operator's answer to an item, said in the chat, and a setting's change, which ATE keeps for the session " +
    "that holds the run; everything else is refused here. An edit here to a file the run guards halts that run as a tamper."
}
// The run's own conversation back in view (C23): the sweep that finds this process holding the run by its id again sends
// the step held for it once (one write takes it, one `away-step-sent` line), by the path it would have taken; the next
// away's first passed turn is told again.
async function heldSent($: EngineInterface, loop: LoopState) {
  if ((await read($, awayTurn)) !== '') await update($, awayTurn, () => '')
  if ((loop.heldStep ?? null) === null) return
  const taken = await change($, now => (now !== null && now.armed && now.epoch === loop.epoch && (now.heldStep ?? null) !== null
    ? (({ heldStep: _held, ...rest }) => rest)(now) : undefined))
  const step = taken.before?.heldStep ?? null
  const run = taken.after
  if (!taken.changed || step === null || run === null) return
  await log($, { event: 'away-step-sent', step: step.kind === 'kick' ? step.why : step.kind, index: run.baseline })
  if (step.kind === 'compact') void compactAndRekick($, run, step.refresh === true, step.failed, 0, step.parked).catch(noted($, 'a held compaction failed'))
  else if (step.kind === 'kept') void keptSent($, run, step.args).catch(noted($, 'a held kick failed'))
  // A stop's answer a second session gave (docs/SPEC.md L-239): its text, submitted as the stop's own button submits it.
  else if (step.kind === 'answer') void barredSend($, { prompt: step.text }, 'answer').catch(noted($, 'a held answer failed'))
  else void kick($, run, step.why, step.cause, step.text, step.bare === true, step.failed, step.checked === true, undefined, step.handoff).catch(noted($, 'a held kick failed'))
}
// A turn's end in the conversation in view while the run is away (C23) is passed over as before, and told once an away:
// one `away-turn-passed` line with the id in view and the run's own.
async function awayPassed($: EngineInterface, state: LoopState) {
  const lease = await leaseOf($)
  if (!awayFrom(state, lease) || (await read($, awayTurn)) === lease.id) return
  await update($, awayTurn, () => lease.id)
  await log($, { event: 'away-turn-passed', inView: lease.id, owner: state.owner ?? null })
}

// The skill's args line for a kick of `loop` with `cause` (design note 2, section 7), from the run's record as it is now:
// null for a ledger with no plan, a phase the record does not hold, or a record that cannot be read, whose kick stays the
// prompt. The backlog's open follow-ups ride on it (design note 4, section D), then the phase's open items.
async function skillArgs(
  $: EngineInterface, loop: LoopState, cause: string, more: { failed?: string; checked?: boolean; answer?: string | null; note?: string; handoff?: string } = {},
): Promise<string | null> {
  if (typeof loop.baseline !== 'number') return null
  const record = await recordFor($, loop).catch(() => null)
  const phase = record?.phases.find(each => each.n === loop.baseline)
  if (record === null || record.plan === null || phase === undefined) return null
  // `page: stale` where the plan page's block was written since the last kick's line (Phase 17 slice F §3; `pageWritten`).
  const stale = await read($, pageStale)
  if (stale) await update($, pageStale, () => false)
  // The try's builder where it is not the block's own tier: a phase on the Sonnet builder moved up, or with the switch off.
  const builder = phaseBuilder(phase, loop.sonnet === true)
  return kickArgs({
    cause, n: phase.n, plan: record.plan, attempt: phase.attempts, heading: phase.title, ...more, followUps: await openFollowUps($, loop), items: await openItems($, loop),
    ...(stale ? { stale: true } : {}), ...(builder === null || builder === tierOf(phase.snapshot?.block ?? null) ? {} : { builder }),
  })
}

// The backlog's open follow-ups, which every kick carries until the model's followup-done (design note 4, section D): the
// skill's args line, and the prompt form each on its own line after the answer (`followUpText`). A backlog that cannot be
// read gives none.
async function openFollowUps($: EngineInterface, loop: LoopState): Promise<FollowUp[]> {
  const followUps = ((await backlogFor($, loop).catch(() => null))?.followUps ?? []).filter(each => !each.done)
  return followUps
}
// The backlog's open items of the kicked phase, which every kick of it names (DECISIONS 2026-10-19 (a)), whoever raised
// them: the skill's args line after the follow-ups, and the prompt form each on its own line after them. A backlog that
// cannot be read gives none.
async function openItems($: EngineInterface, loop: LoopState): Promise<BacklogItem[]> {
  return ((await backlogFor($, loop).catch(() => null))?.items ?? []).filter(each => each.status === 'open' && each.phase === loop.baseline)
}
// ATE's line over each open item a kick of `loop` does not name (`openItems`), for a kick that carries the operator's
// message as its note (C04; docs/SPEC.md L-178); null where the kick names every open item, or none is open.
async function othersOpen($: EngineInterface, loop: LoopState): Promise<string | null> {
  const named = new Set((await openItems($, loop)).map(each => each.id))
  const others = ((await backlogFor($, loop).catch(() => null))?.items ?? []).filter(each => each.status === 'open' && !named.has(each.id))
  return others.length === 0 ? null : openLine(others)
}
const followUpText = async ($: EngineInterface, loop: LoopState) =>
  [...(await openFollowUps($, loop)).map(followUpLine), ...(await openItems($, loop)).map(openItemLine)].map(each => `\n${each}`).join('')

// The project's event log while a loop is (or was) armed here, or a setup scan is stored for it (design note 3, section
// A); otherwise the debug log, so a guard that fires in a session with no loop leaves no file in that project. `$.fs`
// has no append, so writes go one at a time: two hooks logging at once each read the file before the other wrote, and
// one line was lost.
let logWrites: Promise<void> = Promise.resolve()
// The turn whose model was last pinned, so the event log says so once per turn, not once per request.
let pinNoted = ''
// The turn whose effort line is written (Phase 20, slice B): one `effort` line per main turn, as `pinNoted` has the pin's.
let effortNoted = ''
// The main turn a run was armed in (Phase 22, polish 36): the host may not apply the effort to a turn that began unarmed,
// so that turn gets no `effort` line; the effort applies from the next.
let armTurn: string | null = null
// The effort the main loop's latest request named, held in memory for Settings' Main row (DECISIONS 2026-10-28):
// undefined before any main-loop request since the add-on loaded, or when the latest named none.
let mainEffort: string | undefined
// A line for the root a run was armed under, where the session's root moved away from it (C73), goes to that root's log.
async function log($: EngineInterface, entry: Record<string, unknown>, root?: string) {
  const now = await $.clock.now()
  const at = new Date(now).toISOString()
  // The newest change the operator made through ATE is the band's footer for about a minute (v6-plan §6): an answer
  // recorded, a halt cleared (Clear halt's `operator` line), an approval stop approved or denied (its `operator` line,
  // Phase 20 slice C, DECISIONS 878 (a)), a run closed. The add-on's own answer from the grant file is no operator act.
  const change = entry.event === 'operator' ? (entry.via === ON_FILE ? null : OPERATOR_CHANGES[String(entry.answer)] ?? null) : CHANGE_EVENTS.includes(String(entry.event)) ? String(entry.event) : null
  if (change !== null) await update($, bandChange, () => ({ event: change, ...(typeof entry.id === 'string' ? { id: entry.id } : {}), at: now }))
  if (change !== null) footerGoes($, now)
  // Every string value of a line goes through the redact rule, but for the line's own read-back keys (docs/SPEC.md L-78).
  const line = JSON.stringify(redactRecord({ at, ...entry }))
  if (root === undefined && (await load($)) === null && (await keyedRead($, setupKey(await $.session.root()))) === undefined) {
    $.ui.log(`ate: ${line}`, { to: 'debug' })
    return
  }
  const dir = root ?? await $.session.root()
  const write = logWrites.then(async () => {
    const id = await $.session.id()
    const path = `${dir}/${eventsName(id)}`
    const before = (await $.fs.exists(path)) ? await $.fs.read(path) : ''
    if (before.length >= EVENTS_ROLL) {
      await $.fs.write(`${dir}/${eventsName(id, true)}`, before)
      await $.fs.write(path, `${line}\n`)
    } else await $.fs.write(path, `${before}${line}\n`)
  })
  logWrites = write.catch(() => undefined)
  // A line the events file will not take (a busy file) goes to the debug log; it never stops the step that logs it.
  await write.catch(noted($, `event log write failed: ${line}`))
}

async function readLedgerAt($: EngineInterface, path: string): Promise<LedgerReading | null> {
  try {
    return readLedger(await $.fs.read(path))
  } catch {
    return null
  }
}

async function relative($: EngineInterface, path: string) {
  const root = (await $.session.root()).replace(/\\/g, '/')
  const normal = path.replace(/\\/g, '/')
  return normal.startsWith(`${root}/`) ? normal.slice(root.length + 1) : normal
}

// What a kick of `loop` names (design note 2, section 2): the phase ATE started, the plan its record holds (the ledger
// where the run has none, or the record cannot be read), and whether a checker decides the claim.
async function kicked($: EngineInterface, loop: LoopState): Promise<Kicked> {
  const ledger = await relative($, loop.ledgerPath)
  const record = await recordFor($, loop).catch(() => null)
  return { ledger, n: loop.baseline, of: record?.plan ?? ledger, checked: loop.validate }
}

// A deferred kick (the re-kick after a compaction, a resume, the end of a usage-reset wait) goes only if the
// loop it was scheduled for is still the one running here: the same arming and phase, armed, not halted, no
// validator pending or due. In the Desktop app a compaction waits for the session to go idle, so a queued turn can
// move or finish the loop meanwhile; and a new session can resume a loop just as the person arms it again.
// A run with a plan is kicked through the ate-phase skill, its args line naming the cause, the phase and attempt, the
// checker's reasons after a FAIL (`failed`), the checked line after the checker's PASS (`checked`) and the operator's
// answer, with no orientation text (design note 2, section 7). A ledger with no plan gets the prompt (`text`, or the plain kick), which ends with the orientation text (docs/SPEC.md
// L-90), whose first words are its `cause` (L-106), unless it goes `bare`: after a clear the rebuild answered, whose
// message already holds the one.
// The reads take a while, and the loop can change meanwhile: it is checked again after them, and nothing is awaited
// between that check and the submit, or the skill's scheduling (docs/SPEC.md L-94).
async function kick(
  $: EngineInterface, expected: LoopState, why: string, cause: string, text?: string, bare = false, failed?: string, checked = false,
  seen?: { barred?: 'kick-pending' | 'turn-running' | null }, handoff?: string,
): Promise<boolean> {
  // A root move since the run was armed halts it under its own root before anything here is read or written (C73).
  if (await rootMoved($)) return false
  // A `/resume` away (C23, "Stays put"): no kick goes into the conversation in view; it is held for the run's own.
  const step: HeldStep = { kind: 'kick', why, cause, ...(text === undefined ? {} : { text }), ...(bare ? { bare: true as const } : {}),
    ...(failed === undefined ? {} : { failed }), ...(checked ? { checked: true as const } : {}), ...(handoff === undefined ? {} : { handoff }) }
  if (await heldAway($, expected, step)) return false
  // No kick while a checker is due or out (S10u-4): the due flag bars both reads, as a pending claim does, from the
  // scheduling write to the spawn's end; the verdict's own kick, or a halt, takes the run on.
  const isSame = async () => {
    const now = await load($)
    // A process that is not the stored run's holder kicks nothing (two windows, Phase 17 slice F §1; DECISIONS 679 (3)), as
    // `unlockKick` holds it: another window's take moved the lease. The holder's own process kicks on a lapsed beat.
    return now !== null && now.armed && now.halted === null && now.pending === null && now.checkerDue !== true
      && now.epoch === expected.epoch && now.baseline === expected.baseline && holdsLease(now, await leaseOf($))
  }
  // No kick is stacked on a pending one, nor sent into a running main turn (BUG-002, BUG-004).
  let barred = await kickBarred($)
  if (barred === null && (await isSame())) {
    // A switch since the run's last turn halts before anything is read or written on the branch now out (C50).
    if (await branchOut($, expected)) return false
    // Before every kick the ledger is checked against the add-on's last render, and the kick starts its phase in the
    // record (design note 2, items 1 and 3): a phase whose block the plan does not hold is not kicked, and the run halts.
    await ledgerChecked($, expected).catch(noted($, 'the ledger check before a kick failed'))
    // The next kick of an unparked phase carries the operator's answer (BUG-001), read before its start drops the mark.
    const answer = await answerFor($, expected)
    const refused = await started($, expected)
    if (refused !== null) {
      await act($, expected, { kind: 'halt', reason: refused, banner: null })
      return false
    }
    const args = await skillArgs($, expected, cause, { failed, checked, answer, ...(handoff === undefined ? {} : { handoff }) })
    let whole: Kick
    if (args !== null) whole = { skill: args }
    else {
      const kickoff = text ?? prompt(await kicked($, expected))
      const said = answer === null ? kickoff : `${kickoff}\n${answer}`
      const carried = `${said}${await followUpText($, expected)}`
      whole = { prompt: bare ? carried : await oriented($, carried, expected, cause) }
    }
    barred = await kickBarred($)
    if (barred === null) {
      // Pending before it is sent, so its turn's start can never come first; nothing is awaited after the last check.
      await kickSent($, kickText(whole))
      if (await isSame()) {
        sendKick($, whole)
        return true
      }
      await kickUnsent($, kickText(whole))
    }
  }
  // The caller may need the bar (C79: a kick barred by a main turn after its compaction landed is owed to that turn's end).
  if (seen !== undefined) seen.barred = barred
  await log($, { event: `${why}-skipped`, index: expected.baseline, ...(barred === null ? {} : { barred }) })
  return false
}

// The operator's answer the next kick of an unparked phase carries (BUG-001; design note 2, item 4): null for any other
// phase, or where the record cannot be read (the kick's start then names that).
async function answerFor($: EngineInterface, loop: LoopState): Promise<string | null> {
  return recordFor($, loop).then(record => operatorAnswered(record, loop.baseline), () => null)
}

// The usage-reset wait kept on the run (C29), until its end: one wait at a time.
async function waitingForReset($: EngineInterface, state: LoopState): Promise<NonNullable<LoopState['usage']> | null> {
  const held = state.usage ?? null
  return held !== null && (await $.clock.now()) < held.until ? held : null
}

// A stored usage wait is taken once (C29), as a stall wake is (`wakeTaken`): by its timer, a timer armed again at a reload
// or a takeover, or the minute tick, in the session that holds the run. One resume per reset: where a main turn ended at or
// after the reset (the run's turns past the wait's), the host's own continue has started the phase, and the kick is skipped.
// A timer that finds its wait gone (a write changed the run's course, or another took it) logs the skip as the kick's check
// did; the minute tick, which calls only on a wait it saw standing, adds no line. The wait is known by its arming and its
// end, so an earlier arming's timer never takes a later wait that ends at the same time.
async function usageTaken($: EngineInterface, until: number, epoch: LoopState['epoch'], tick = false) {
  const lease = await leaseOf($)
  // A checker's wait a ⏸️ or a 🛑 kept (Phase 22, C-2) is not taken at the halt, where no checker goes (`sameCheck`): it
  // stands, and the minute tick takes it once the halt is lifted (Clear halt's takes it at once, `clearedKick`).
  const halted = (now: LoopState) => now.halted !== null && (now.usage?.checker ?? null) !== null
  const step = await change($, now => (now !== null && now.armed && now.epoch === epoch && now.usage?.until === until && holdsLease(now, lease) && !halted(now)
    ? (({ usage: _usage, ...rest }) => rest)(now) : undefined), true)
  const read = step.before
  const usage = read?.usage ?? null
  if (!step.changed || read === null || usage === null) {
    if (!tick) await log($, { event: 'rate-limit-resume-skipped', index: read?.baseline ?? null, ...(read !== null && halted(read) ? { halted: read.halted } : {}) })
    return
  }
  if ((read.turns ?? 0) !== usage.turns) {
    await log($, { event: 'rate-limit-resume-skipped', index: read.baseline, barred: 'a main turn ended at or after the reset' })
    return
  }
  // A checker's wait (C32) spawns its replacement in place of a kick, with the claim and the retry it kept, where the checker
  // is still due; the take keeps the count, so the replacement's own error counts on.
  const checker = usage.checker ?? null
  if (checker !== null) {
    if (read.checkerDue !== true) return
    await log($, { event: 'checker-error-resume', index: checker.index, retried: checker.retried })
    await spawnValidator($, read, checker.index, checker.retried)
    return
  }
  // An API error's wait (C31) kicks the phase again at its end; its take keeps the errors' count, so the next error waits longer.
  if (usage.error === true) {
    if (await kick($, read, 'api-error-resume', loopCause("an API error's wait"))) await log($, { event: 'api-error-resume' })
    return
  }
  if (await kick($, read, 'rate-limit-resume', loopCause('the usage limit reset'))) await log($, { event: 'rate-limit-resume' })
}

// A checker whose turn ends on an API error (C32; docs/SPEC.md L-248) is no verdict and no FAIL: no verdict line, no report,
// the attempt unchanged. Its claim stays due, and it waits as a main turn's error does: for the rate-limit reset, or for the
// next of `API_ERROR_WAITS` on the run's count (past the last, the halt in `CHECKER_ERROR_HALT`'s words). The wait is kept in
// `usage`, marked with the claim's index and its retry, and its end spawns one checker (`usageTaken`).
async function checkerErred($: EngineInterface, state: LoopState, pending: NonNullable<LoopState['pending']>) {
  let reset: number | null = null
  try {
    reset = resumeAt((await $.session.usage()).rateLimits)
  } catch (error) {
    noted($, 'usage read failed; no reset to wait for')(error)
  }
  const waitAt = await $.clock.now()
  const errors = state.apiErrors ?? 0
  const wait = reset === null ? apiErrorWait(errors) : Math.max(0, reset - waitAt) + RESUME_MARGIN_MS
  if (wait === null) {
    await act($, state, { kind: 'halt', reason: CHECKER_ERROR_HALT, banner: null }, { pending: null })
    return
  }
  const until = waitAt + wait
  const checker = { index: pending.index, retried: pending.retried === true }
  const step = await change($, now => {
    if (!sameRun(now, state)) return undefined
    const { apiErrors: _errors, ...rest } = now
    const usage = { until, turns: now.turns ?? 0, ...(reset === null ? { error: true as const } : {}), checker }
    return { ...rest, pending: null, checkerDue: true, usage, ...(reset === null ? { apiErrors: errors + 1 } : {}) }
  })
  const waiting = step.after
  if (!step.changed || waiting === null) {
    await dropped($, 'checker-error-wait')
    return
  }
  await log($, { event: 'checker-error-wait', index: pending.index, resumeInMs: wait, count: reset === null ? errors + 1 : null })
  await redraw($).catch(noted($, 'redraw failed'))
  $.clock.after(wait, () => usageTaken($, until, waiting.epoch))
}

// A ⏳ wait that nothing ended: no main-loop turn since, the same arming, still armed and unhalted. Not while a
// usage-reset wait is due: its own kick wakes the session (docs/SPEC.md L-61).
// The wake's text is read from files, and the loop can change meanwhile: it is checked again after the reads, and the
// submit follows that check before the wake's line is written (docs/SPEC.md L-94).
// A wake taken early for a builder whose end reached no copy of ATE (`lost`, C09, C73; `buildersLost`) names it.
async function stallWake($: EngineInterface, expected: LoopState, minutes: number, escape = false, lost?: string) {
  const isDue = async () => {
    const now = await load($)
    const isSame = now !== null && now.armed && now.halted === null && now.pending === null
      && now.epoch === expected.epoch && (now.turns ?? 0) === (expected.turns ?? 0)
    return isSame && (await waitingForReset($, now)) === null
  }
  if (!(await isDue())) return
  const text = lost === undefined
    ? await oriented($, stallPrompt(minutes), expected, loopCause(`a stall wake: no turn for ${minutes} minutes`))
    : await oriented($, lostPrompt(lost), expected, loopCause(`an agent of the run (${lost}) ended while ATE was not loaded`))
  // No wake is stacked on a pending kick, nor sent into a running main turn (BUG-002; design note 2, item 8), nor sent while
  // a helper is told quiet (S13v, C39, `helperQuiet`).
  const quiet = await helperQuiet($, expected)
  const barred = (await kickBarred($)) ?? quiet
  if (barred !== null) {
    await log($, { event: 'stall-wake-skipped', minutes, barred })
    // A skipped wake is set again at Wake if idle for from the skip (S13i-2, C38), its count of turns and its Escape mark
    // kept, in the session that holds the run, unless the run changed since or a newer wait stored its own wake: a main
    // turn's end or a write that changes the run's course drops it as any stored wake (`unmarked`).
    const skippedAt = await $.clock.now()
    const lease = await leaseOf($)
    const step = await change($, now => (now !== null && now.armed && now.halted === null && now.pending === null
      && now.epoch === expected.epoch && (now.turns ?? 0) === (expected.turns ?? 0) && (now.wake ?? null) === null && holdsLease(now, lease)
      ? { ...now, wake: { at: skippedAt + minutes * 60_000, minutes, turns: expected.turns ?? 0, ...(escape ? { escape: true as const } : {}) } }
      : undefined), true)
    const wake = step.after?.wake ?? null
    if (step.changed && wake !== null) $.clock.after(minutes * 60_000, () => wakeTaken($, wake.at))
    return
  }
  await kickSent($, text)
  if (!(await isDue())) {
    await kickUnsent($, text)
    return
  }
  void $.prompt.submit({ text })
  await log($, { event: 'stall-wake', minutes, ...(lost === undefined ? {} : { lost }) })
}

// A stored stall wake (C09, C25) is taken once: one write removes it where it still stands with the time it was armed for,
// in the session that holds the run, and only the caller whose write took it wakes the run. Its timer, a timer armed again
// at a reload and the minute tick all take it here, so a timer the reload did not cancel never wakes it twice. A wake from
// an earlier arming is gone: a newer wait's write replaced it, or a write that changed the run's course dropped it
// (`unmarked`). The wake goes as the take read the run, with the wake's own count of turns, so a main turn ended since the
// wait began still ends it (`stallWake`'s check).
async function wakeTaken($: EngineInterface, at: number) {
  const lease = await leaseOf($)
  const step = await change($, now => (now !== null && now.armed && now.wake?.at === at && holdsLease(now, lease)
    ? (({ wake: _wake, ...rest }) => rest)(now) : undefined), true)
  const read = step.before
  const wake = read?.wake ?? null
  if (!step.changed || read === null || wake === null) return
  await stallWake($, { ...read, turns: wake.turns }, wake.minutes, wake.escape === true)
}

// Clears the mark of the add-on's own compaction and answers what the hook left on it: each part's length and the
// tail's messages, or null when the rebuild did not answer. A mark that cannot be read or cleared is noted, never
// thrown: the compaction's line and the re-kick still follow.
async function unmark($: EngineInterface) {
  try {
    const held = await read($, ownCompact)
    await update($, ownCompact, () => null)
    return held?.used ?? null
  } catch (error) {
    noted($, 'the mark of the compaction could not be cleared')(error)
    return null
  }
}

// A file whose text the rebuild sets into the conversation (docs/SPEC.md L-88) is read only when it is the session's
// own by the add-on's inside-or-outside rule (`ownFile`): it lands, every link followed, where it is written, inside
// the session's root. So a link planted in the plan's place or a handoff's cannot bring another file's text into the
// conversation: the read is refused, which fails the builder.
async function readOwn($: EngineInterface, path: string): Promise<string> {
  await ownOrThrow($, path, 'read')
  return $.fs.read(path)
}

// Where a path lands, every link followed; undefined where the engine does not place it.
const landsAt = ($: EngineInterface, path: string) => $.fs.stat(path, { resolve: true }).then(stat => stat.realPath, () => undefined)

// It throws for a file that is not the session's own by that rule; `what` names the act refused (a read, or a write).
async function ownOrThrow($: EngineInterface, path: string, what = 'read') {
  const root = await $.session.root()
  const lands = (each: string) => $.fs.stat(each, { resolve: true }).then(stat => stat.realPath, () => undefined)
  const landed = await lands(path)
  if (!ownFile(root, await lands(root), path, landed, platformOf(root))) {
    throw new Error(`${await relative($, path)} is not ${what}: it does not land where it is written inside the session's folder, or the engine does not place it`)
  }
}

// What the rebuild reads from disk for a loop (docs/SPEC.md L-86): the ledger's index, the plan found from the
// ledger's path, the latest handoff, and whether the phase's evidence file and the standing brief are there. No path
// is taken from a file's text: each is built from the ledger's own path and the `/todo` layout. A file that is not
// there reads as absent. One that is there and cannot be read, or is not the session's own to read, fails the
// builder, and so does a ledger outside the `/todo` layout: no plan file is known for it. `cause` is why the text is
// sent (docs/SPEC.md L-106).
async function rebuiltFromDisk($: EngineInterface, loop: LoopState, cause: string): Promise<Part[]> {
  const ledgerPath = loop.ledgerPath.replace(/\\/g, '/')
  const planPath = planOf(ledgerPath)
  if (planPath === null) throw new Error('no plan file is known for a ledger outside a todo-ops/<NAME>/ folder')
  const ops = ledgerPath.slice(0, ledgerPath.lastIndexOf('/'))
  // The phase is the one the add-on's record kicked (design note 2, item 1), never the ledger's index line.
  const index = loop.baseline
  const plan = await readOwn($, planPath)
  const handoffs = `${ops}/handoff`
  const names = (await $.fs.exists(handoffs)) ? (await $.fs.list(handoffs)).filter(entry => entry.kind === 'file').map(entry => entry.name) : []
  const newest = latestHandoff(names)
  const there = async (path: string) => ((await $.fs.exists(path)) ? relative($, path) : null)
  return rebuiltParts({
    planPath: await relative($, planPath), plan, index,
    handoff: newest === null ? null : { path: await relative($, `${handoffs}/${newest}`), text: await readOwn($, `${handoffs}/${newest}`) },
    evidencePath: typeof index === 'number' ? await there(`${ops}/evidence/phase-${index}.md`) : null,
    standingBriefPath: await there(`${ops}/STANDING_BRIEF.md`),
    messagesPath: await there(`${(await messagesFolder($, loop)).path}/${MESSAGES_FILE}`),
    cause,
  })
}

// A prompt of the add-on's that starts or resumes phase work ends with the orientation text (docs/SPEC.md L-90): the
// prompt, a blank line, then the text as the rebuild makes it, from the same reads, its first words the prompt's
// `cause` (L-106). It never blocks a prompt (docs/SPEC.md L-91): a text that cannot be built, or a file that cannot be
// read, is one `packet-failed` line and the prompt as it was. With no loop stored there is nothing to orient to. An
// operator's answer passed on carries none: it is the operator's own word, and the answer alone says what it decides.
async function oriented($: EngineInterface, text: string, loop: LoopState | null, cause: string): Promise<string> {
  if (loop === null) return text
  try {
    const orientation = (await rebuiltFromDisk($, loop, cause)).find(part => part.name === 'orientation')
    return orientation === undefined ? text : `${text}\n\n${orientation.text}`
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    await log($, { event: 'packet-failed', on: 'prompt', reason }).catch(noted($, `packet-failed: ${reason}`))
    return text
  }
}

// The operator's messages are saved (docs/SPEC.md L-93, L-107): while a loop is armed and this session owns it, each
// prompt the operator sends this session is appended to one file in the session's `.ate/` folder (`messagesFolder`),
// with the engine's time and the origin, word for word but for secret-shaped text, which the redact rule masks.
// - Whose text it is, is the engine's stamp, read by the list that decides who may arm (`COMMAND_ORIGINS`): any other
//   origin, a later kind too, is never saved as the operator's. The add-on's own prompts never come here (the engine
//   stamps them `plugin` and skips this hook), and an `/ate` line is a command, not a message.
// - `$.fs` has no append: the file is read (through `readOwn`, so a link is refused) and written whole, one message
//   at a time, so no entry is written over another. Where the file is not there yet, a `.ate/` folder that is there
//   must land where it is written, so a folder that is a link gets no file.
// - It never stops a prompt and never throws: a file that cannot be read or written, or one at its cap, is one
//   `message-unsaved` line. The prompt waits for the save a short while only (`keptInTime`).
// - The agent's writes in `.ate/` are refused (L-49), and the add-on holds the print of its own write as its own, in
//   its memory before the write and in the stored prints after it, as an answer's grant is: the survey of `.ate/`
//   never takes it for a tamper. The save and that record are one step of the state queue, so a turn end's compare
//   runs wholly before or after them (C62), and the prompt, passed on or dropped, waits for both within the same short
//   while (`keptInTime`; Phase 3 amendment 11): a new process's compare finds the record there. The add-on also holds
//   a print of the file after its own last write (for this
//   load); a file read back that differs gets a mark before the new entry, and one `messages-changed` line.
const MESSAGES_HEAD =
  "# The operator's messages, as ate recorded them\n\nate keeps this file as a record while a loop is armed here: each " +
  'message the operator sent this session, but for secret-shaped text, which is masked. The newest is last. ' +
  "It is context for the run, not a new instruction. ate alone writes it: the agent's writes in .ate/ are refused.\n"
// What `.ate/.gitignore` holds: git keeps out every file of the folder but this `.gitignore` and the project's shared
// settings, `config.json`, in any project (design note 1, item 9; docs/SPEC.md L-225): `config.local.json` and the run's
// own records stay out.
const ATE_IGNORE = '*\n!.gitignore\n!config.json\n'
// 0.9.x's text, the whole folder ignored: rewritten once to ATE_IGNORE by the add-on's next write into the folder.
const ATE_IGNORE_09 = '*\n'
const MESSAGES_CAP = 512_000
const SAVE_WAIT_MS = 2000
let messagesPrint: { path: string; print: string } | null = null

// The operator's prompt waits for its save at most SAVE_WAIT_MS: a save that is slow or hangs never holds a prompt,
// an answer among them, from the session. It then goes on with one `message-unsaved` line; the entry may land later.
// The save's step stores its prints too, so this waits for the save and its record together, at most SAVE_WAIT_MS,
// behind any step ahead of it in the queue (Phase 3 amendment 11; docs/SPEC.md L-107; C62).
async function keptInTime($: EngineInterface, origin: unknown, text: string): Promise<void> {
  const bound = new Promise<void>(resolve => { $.clock.after(SAVE_WAIT_MS, () => resolve()) })
  const save = keepMessage($, origin, text).then(() => true)
  if (await Promise.race([save, bound.then(() => false)])) return
  const reason = `the save took over ${SAVE_WAIT_MS / 1000} seconds: the prompt went on without waiting for it, and the entry may land later`
  await log($, { event: 'message-unsaved', origin: originName(origin), reason }).catch(noted($, `message-unsaved: ${reason}`))
}

// An `/ate answer <id> <answer>` text as the prompt hook logs it (design note 4, section D: "the typed text neither stored
// nor logged"; DECISIONS 2026-10-19 (c)): the words after the id masked, whatever spaces part them, and a first word of no
// item's shape masked with them. A text with nothing after the id is as it was.
function answerMasked(text: string): string {
  const verb = /\/ate\s+answer\b/i.exec(text)
  if (verb === null) return text
  const head = text.slice(0, verb.index + verb[0].length)
  const rest = text.slice(head.length).trim()
  const id = rest.split(/\s+/)[0] ?? ''
  const kept = /^(BL-\d+|P0\.\d+)$/i.test(id) ? id : ''
  return rest === kept ? text : `${head}${kept === '' ? '' : ` ${kept}`} [answer masked]`
}

// The holder's message is the pause's mark whether or not the file takes it (review C-3-6; DECISIONS 378): a save
// refused, at the cap among them, marks the reply as `pauseReplied` does; at the cap the box says once, per load and
// file, that messages are no longer saved (`messagesFull`).
async function keepMessage($: EngineInterface, origin: unknown, text: string): Promise<void> {
  const kind = originName(origin)
  let holder: LoopState | null = null
  try {
    if (!COMMAND_ORIGINS.includes(kind) || /^\/ate(\s|$)/.test(text.trim())) return
    const loop = await load($)
    if (loop === null || !loop.armed) return
    if (!holdsLease(loop, await leaseOf($))) return kind === 'sdk' ? undefined : await pauseReplied($, loop)
    holder = loop
    const folder = await messagesFolder($, loop)
    const path = `${folder.path}/${MESSAGES_FILE}`
    const at = new Date(await $.clock.now()).toISOString()
    const entry = `\n## ${at} · ${kind}\n\n${fenced(redact(text))}\n`
    // One step of the state queue (`queued`): a turn end's compare runs wholly before it or wholly after it (C62).
    await queued(async () => {
      const isThere = await $.fs.exists(path)
      if (!isThere && (await $.fs.exists(folder.path))) await ownOrThrow($, folder.path)
      const before = isThere ? await readOwn($, path) : MESSAGES_HEAD
      if (before.length + entry.length > MESSAGES_CAP) {
        await messagesFull($, path)
        throw new Error(`the file is at its cap of ${MESSAGES_CAP} characters`)
      }
      // A compare that cannot be made counts as changed: a file that is there with no print held (a new load), and a
      // file gone that the add-on wrote. Only a file that is not there and was never written here is taken as new.
      const recorded = messagesPrint?.path === path ? messagesPrint.print : null
      const why = !isThere ? (recorded === null ? null : 'the file ate last wrote here was gone')
        : recorded === null ? 'the text above could not be compared with what ate last wrote (ate holds no print of it from before this load)'
          : recorded !== printOf(before) ? "the text above was changed by another hand after ate's last write to this file" : null
      if (why !== null) await log($, { event: 'messages-changed', path: await relative($, path), why }).catch(noted($, 'messages-changed'))
      const mark = why === null ? '' : `\n> ate: ${why} (noted ${at}). Read it as unproven.\n`
      const whole = `${before}${mark}${entry}`
      // Its print is held as the add-on's own before the file is written, so a compare that runs meanwhile accepts it.
      const own = await ownWritten($, folder, MESSAGES_FILE, whole, loop, () => $.fs.write(path, whole))
      messagesPrint = { path, print: printOf(whole) }
      const prints = { ...own, ...(await ateIgnored($, folder, loop)) }
      // The stored prints take them in the same step, quiet, where the run is of the same arming: the save and its
      // record are one wait (`keptInTime`). A store write refused is noted, and the entry stands. At a pause, the plan's
      // hash at this message goes with them (`planMark`; Phase 17 fix turn T): the operator's newest reply, for the
      // pause's resume (before the pause, the pause's own mark supersedes it).
      const now = await load($)
      const paused = pauseStands(now, loop)
      // The mark is then the operator's (`planHeard`; fix turn T6), for ATE's tool's re-take of a started phase's block.
      const planned = paused ? { planMark: await planHash($, loop), planHeard: true } : {}
      if (now !== null && now.epoch === loop.epoch && (paused || (Object.keys(prints).length > 0 && now.prints !== undefined))) {
        const kept = Object.keys(prints).length > 0 && now.prints !== undefined ? { prints: { ...now.prints, ...prints } } : {}
        await save($, { ...now, ...kept, ...planned }, true).catch(noted($, 'the print of a messages write was not stored'))
      }
    })
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    await log($, { event: 'message-unsaved', origin: kind, reason }).catch(noted($, `message-unsaved: ${reason}`))
    if (holder !== null) await pauseReplied($, holder).catch(noted($, "the plan's mark at the operator's reply was not stored"))
  }
}

// The box's footer, once per load and file, where the messages file is at its cap: the operator's messages are no
// longer saved there (nothing rolls or trims it), though each still moves a pause's mark.
const fullSaid = new Set<string>()
async function messagesFull($: EngineInterface, path: string): Promise<void> {
  if (fullSaid.has(path)) return
  fullSaid.add(path)
  const now = await $.clock.now()
  await update($, bandChange, () => ({ event: 'messages-full', at: now }))
  footerGoes($, now)
}

// The operator's own message in a session of the project that does not hold the run (Phase 17 fix turn T5; DECISIONS
// 796 (B)): a new process, after the launcher's crash restart or the restart line, which takes no halted run, or a second
// window. At a pause of the arming read here it is the operator's newest reply, so the plan's hash at it is the pause's
// mark (`planMark`), stored as the holder's save stores it: one step of the state queue, quiet. The messages file stays
// the holder's alone, and nothing else is written. An SDK host's message there moves nothing (DECISIONS 797 (1)): as
// `operatorAct` counts no SDK host's act in a session that does not hold the run (DECISIONS 557, 617 (1)), only the
// terminal's, a phone's or a web client's message counts there; the holder's own SDK host counts as before.
async function pauseReplied($: EngineInterface, loop: LoopState): Promise<void> {
  await queued(async () => {
    const now = await load($)
    if (now === null || !pauseStands(now, loop)) return
    await save($, { ...now, planMark: await planHash($, now), planHeard: true }, true).catch(noted($, "the plan's mark at the operator's reply was not stored"))
  })
}

// The `.ate/` folder of this session's root, which keeps the operator's messages (design note 1, item 9), with its name
// in the survey where a survey walks it, the run's grant folder: none where no loop is held.
async function messagesFolder($: EngineInterface, loop: LoopState | null): Promise<{ path: string; label: string | null }> {
  return { path: `${(await $.session.root()).replace(/\\/g, '/')}/.ate`, label: loop === null ? null : '.ate' }
}

// The print of the add-on's own write of `name` into a `.ate/` folder, by the survey's name of the file, held in its
// memory with the arming, and answered for the stored prints; none where no survey walks that folder, or no loop is
// stored. Taken before the write, so no compare finds the file changed while the write lands.
async function ownWrite($: EngineInterface, folder: { label: string | null }, name: string, text: string, loop: LoopState | null): Promise<Prints> {
  if (folder.label === null || loop === null) return {}
  const print = { [`${folder.label}/${name}`]: printOf(text) }
  await holdOwn($, loop, print)
  return print
}

// An own write with its print held first (`ownWrite`): where the write throws, the memory's earlier print of the file
// is put back, or its label dropped where there was none, as a take-back's put does (`taking`), so no compare accepts
// by it a text that was never written (C76); then the error goes on.
async function ownWritten(
  $: EngineInterface, folder: { label: string | null }, name: string, text: string, loop: LoopState | null,
  write: () => Promise<unknown>,
): Promise<Prints> {
  const label = folder.label === null || loop === null ? null : `${folder.label}/${name}`
  const was = label === null || loop === null ? null : await ownFor($, loop)
  const own = await ownWrite($, folder, name, text, loop)
  try {
    await write()
  } catch (error) {
    if (label !== null && loop !== null) {
      const held = was?.[label]
      await update($, ownPrints, now => {
        if (now === null || now.epoch !== loop.epoch) return now
        const { [label]: _wrote, ...prints } = now.prints
        return { epoch: now.epoch, prints: held === undefined ? prints : { ...prints, [label]: held } }
      })
      await keepOwn($, loop.epoch)
    }
    throw error
  }
  return own
}

// With the add-on's first write into a `.ate/` folder comes a `.gitignore` (ATE_IGNORE), written where there is none, so
// git keeps the folder out but for the shared settings, in any project (design note 1, item 9; docs/SPEC.md L-107,
// L-225). One that holds exactly 0.9.x's text is rewritten to it, once, with one `ignore-rewritten` line; any other
// text is the operator's, read and never written. Best effort: a read or a write that fails is noted, and stops
// nothing. Its print is the add-on's own (`ownWrite`).
async function ateIgnored($: EngineInterface, folder: { path: string; label: string | null }, loop: LoopState | null): Promise<Prints> {
  const path = `${folder.path}/.gitignore`
  try {
    const stands = await $.fs.exists(path)
    if (stands && (await $.fs.read(path)) !== ATE_IGNORE_09) return {}
    const print = await ownWritten($, folder, '.gitignore', ATE_IGNORE, loop, () => $.fs.write(path, ATE_IGNORE))
    if (stands) await log($, { event: 'ignore-rewritten', file: '.ate/.gitignore' })
    return print
  } catch (error) {
    noted($, 'the .gitignore of the .ate folder could not be written')(error)
    return {}
  }
}

// The add-on's own compaction, answered with a list rebuilt from files in place of Claude Code's summary
// (docs/SPEC.md L-85): one message of the phase's block, the orientation text and the latest handoff, then the
// engine's own tail, each kept message as the engine handed it over. null for every compaction that is not the
// add-on's to answer: Claude Code's own then stands. It never throws: a builder that fails, or a file that cannot be
// read, is one `packet-failed` line and null (docs/SPEC.md L-87).
async function ownRebuild($: EngineInterface, e: SessionCompactInput): Promise<SessionCompactResult | null> {
  try {
    // Only a compaction the add-on itself started: known by its mark, never by the trigger or the text alone.
    const mark = await read($, ownCompact)
    if (mark === null) return null
    // The main conversation only: a subagent's or a checker's compaction is its own.
    if (e.agentId !== undefined) return null
    // The add-on's own reaches this hook as `manual`: the `/compact` it runs where its direct call is refused. The
    // engine runs the direct call (`plugin`) through every hook but the caller's own, so a `plugin` compaction seen
    // here is another add-on's; an `auto` compaction or a `precompute` in the meantime is Claude Code's.
    if (e.trigger !== 'manual') return null
    const loop = await load($)
    if (loop === null || !loop.armed) return null
    if (loop.owner !== (await $.session.id())) return null
    // The rebuilt message names the cause of the re-kick it comes before (docs/SPEC.md L-106).
    const parts = await rebuiltFromDisk($, loop, mark.cause ?? loopCause('its own compaction: this context was rebuilt from files'))
    const tail = tailOf(e.messages)
    const used = { parts: Object.fromEntries(parts.map(part => [part.name, part.text.length])), tail: tail.length }
    await update($, ownCompact, held => (held === null ? null : { ...held, used }))
    return { messages: [{ role: 'user' as const, text: rebuiltText(parts), toolUses: [] }, ...tail] }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    await log($, { event: 'packet-failed', reason }).catch(noted($, `packet-failed: ${reason}`))
    return null
  }
}

// A compaction whose first reads rejected (C35): the run it was for halts in view with the error's words, as a refused
// spawn halts it; a step held for the run's own conversation (`heldAway`) stays for its return. A store that still
// refuses fails the halt too.
async function compactLost($: EngineInterface, state: LoopState, error: unknown) {
  const now = await load($)
  if (!sameRun(now, state) || (now.heldStep ?? null) !== null) return
  await act($, now, { kind: 'halt', reason: `the compaction and its kick could not start: ${errorText(error)}`, banner: null })
}

// Between turns: compact, then the re-kick; a refresh re-kicks into the same phase. A compaction refused because a turn
// runs is no compaction: no kick goes, and that main-loop turn's end compacts and then kicks (`deferCompaction`; BUG-004,
// BUG-002). After a skip or any other refusal the kick goes, and says the context was not refreshed (docs/SPEC.md L-28).
// `failed` is the checker's report a FAIL's re-kick names (design note 2, item 4); `tries`, the refusals so far.
// A compaction that `landed` before its kick was barred by a main turn (C79) is not made again: only its kick goes.
async function compactAndRekick($: EngineInterface, state: LoopState, refresh = false, failed?: string, tries = 0, parked?: number, landed = false, fails = 0) {
  // Its first reads give the run the step needs: where one rejects, nothing else in this process takes the step (C35), so
  // the run halts in view with the error's words (`compactLost`), and Clear halt or `resume` kicks the phase in hand.
  const lost = (error: unknown) => compactLost($, state, error).then(() => undefined, noted($, 'a compaction that could not start could not halt the run'))
  // A disarm or a new arming since the decision ends it before the compaction, not only before the kick (docs/SPEC.md L-62).
  const live = await load($).catch(lost)
  if (live === undefined) return
  if (live === null || !live.armed || live.epoch !== state.epoch) {
    await log($, { event: 'rekick-skipped', index: state.baseline })
    return
  }
  // A `/resume` away (C23, "Stays put"): no compaction and no kick go into the conversation in view; the step is held for
  // the run's own, and goes from the start at the return.
  const held: HeldStep = { kind: 'compact', ...(refresh ? { refresh: true as const } : {}), ...(failed === undefined ? {} : { failed }),
    ...(parked === undefined ? {} : { parked }) }
  if (await heldAway($, state, held).catch((error: unknown) => lost(error).then(() => true))) return
  // The re-kick's cause (docs/SPEC.md L-106): a refresh, the checker's FAIL, a 🔵's skip-ahead (`parked`, the phase it
  // parked: no checker passed anything), the checker's PASS, or with no checker the record's move.
  const why = refresh ? 'a context refresh: the session passed its slice budget'
    : failed !== undefined ? "a re-kick after the checker's FAIL"
      : parked !== undefined ? `a re-kick after a 🔵: phase ${parked} is parked, and ATE started the next runnable phase`
        : state.validate ? "a re-kick after the checker's PASS" : "a re-kick: ATE's record moved to the next phase"
  const cause = loopCause(why)
  // The mark of the add-on's own compaction (docs/SPEC.md L-85), unless the rebuild is switched off for this arming; it
  // carries the cause into the rebuilt message. A mark that cannot be set is noted: the compaction then goes as Claude
  // Code makes it.
  if (live.rebuild !== false && !landed) await update($, ownCompact, () => ({ used: null, cause })).catch(noted($, 'the mark of the compaction could not be set'))
  let compaction = 'compacted'
  let turnRuns = false
  let idle = false
  let retried = false
  const turnBefore = await heldTurn($)
  const instructions = `Keep the ATE loop state: ledger ${state.ledgerPath}.`
  // The compacting toast (S10p, finding 3a), once per PASS: a quiet write marks this decision's moment toasted, and the
  // toast goes only where that write changed it, so a deferred or retried compaction of the same PASS sends none.
  const shown = live.moment ?? null
  if (shown !== null && shown.kind === 'compacting') {
    const toasted = await change($, now => (now !== null && now.epoch === live.epoch && now.rekicks === live.rekicks
      && now.moment?.kind === 'compacting' && now.moment.toasted !== true ? { ...now, moment: { ...now.moment, toasted: true } } : undefined), true).catch(lost)
    if (toasted === undefined) return
    if (toasted.changed) await notice($, 'compacting', `${mark('compacting')} · ${nameOf(live)}: phase ${shown.from} passed; phase ${shown.next} starts in a fresh context`)
  }
  if (!landed) try {
    // The add-on's own direct call is counted here, once (the hook does not count it while it is in flight).
    ownCompacting += 1
    const done = await $.session.compact({ instructions }).finally(() => { ownCompacting -= 1 })
    if ('skip' in done && done.skip !== undefined) compaction = `skipped: ${done.skip}`
    else await recount($, held => ({ ...held, compactions: held.compactions + 1 })).catch(noted($, 'the compaction could not be counted'))
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    compaction = `refused: ${message}`
    // A headless (-p / SDK) session compacts inside a turn, through the /compact command.
    if (/headless/.test(compaction)) {
      try {
        const ran = await $.command.run({ command: 'compact', args: instructions })
        compaction = `compacted via /compact: ${redact(ran.text ?? '').slice(0, 80)}`
      } catch (again) {
        compaction += `; /compact refused too: ${again instanceof Error ? again.message : String(again)}`
      }
    } else {
      // Refused because a turn runs: the engine's words say so, or a main turn of this session ran when the call was made.
      // The engine's words alone, with no main turn held (a background subagent's turn), make it `idle`.
      const mainTurn = turnBefore !== null || (await heldTurn($)) !== null
      turnRuns = turnRefusal(message) || mainTurn
      idle = !mainTurn
      retried = compactRetried(message)
    }
  }
  // That compaction has landed or failed: the mark is cleared, and the line says whether the rebuild answered it.
  const used = landed ? null : await unmark($)
  const refreshed = compaction.startsWith('compacted')
  // The kick goes where the compaction ran, even where its count or its line throws (noted): nothing else takes it in this
  // process, since the minute tick reads no moment and `compactDue` is null.
  if (refreshed && !landed) {
    await change($, now => (now === null ? undefined : { ...now, compactions: (now.compactions ?? 0) + 1 }))
      .catch(noted($, 'the compaction could not be counted on the run'))
  }
  if (!landed) await log($, { event: 'compact', result: compaction, rebuild: used !== null, ...(used ?? {}), ...(await measure($)) })
    .catch(noted($, 'the compaction line could not be written'))
  // No kick into a running main turn: a refusal for it, or a turn started since, waits for that turn's end.
  if (turnRuns || (await heldTurn($)) !== null) {
    await deferCompaction($, state, refresh, turnRuns ? tries + 1 : tries, failed, parked, { landed, idle })
    return
  }
  // A compaction failed for another reason (C34; docs/SPEC.md L-257): a due try with no turn, 1 and then 5 minutes on, taken
  // by the minute tick (`compactTaken`); no kick yet, and the moment stands. The third failure kicks as below.
  if (retried && fails < COMPACT_RETRIES.length) {
    const wait = COMPACT_RETRIES[fails] as number
    const retry = { at: (await $.clock.now()) + wait, fails: fails + 1 }
    const due = { refresh, tries, turn: null, ...(failed === undefined ? {} : { failed }), ...(parked === undefined ? {} : { parked }), retry }
    const marked = await change($, now => (sameRun(now, state) ? { ...now, compactDue: due } : undefined))
    await log($, marked.changed ? { event: 'compact-retry', index: state.baseline, refresh, fails: retry.fails, retryInMs: wait } : { event: 'rekick-skipped', index: state.baseline })
    return
  }
  // A compaction skipped, or refused for any other reason: the kick says so, and never claims a refresh (BUG-002).
  const outcome = compaction.startsWith('skipped') ? 'skipped' : 'refused'
  const kickCause = refreshed ? cause : loopCause(`${why}; the compaction was ${outcome}, so this context was not refreshed`)
  // The compaction-cycle guard's hand-off rides on the refresh's kick at the 2nd refresh in a row with no progress.
  const handoff = refresh ? await cycleHandoff($, live) : undefined
  // A refresh while the run waits on the operator (Phase 17 fix turn T8) kicks the step owed, not a phase (`waitKicked`),
  // from the run as it stands once the compaction is over, where `kick()`'s re-checks hold (fix turn T11, `waitRekick`).
  if (refresh && live.halted === null && typeof live.waiting === 'string') {
    const lead = refreshed ? 'ATE refreshed the context: the session passed its slice budget.' : `ATE's refresh of the context was ${outcome}, so this context was not refreshed.`
    await waitRekick($, live, held, handoff === undefined ? lead : `${lead} ${handoff}`)
      .catch(noted($, 'the kick after a refresh while the run waits could not be sent'))
    return
  }
  // In a loop with a checker, a re-kick that is not a refresh or a 🔵's skip-ahead follows the checker's PASS, and says so.
  const k = await kicked($, state)
  const text = refresh ? (refreshed ? refreshPrompt(k, handoff) : unrefreshedPrompt(k, outcome, handoff))
    : failed !== undefined && typeof state.baseline === 'number' ? failedPrompt(k, failed)
      : state.validate && parked === undefined ? checkedPrompt(k) : undefined
  // A skill kick carries the checked line on its args line where the prompt form carries it (a phase's re-kick has a number).
  const checked = !refresh && failed === undefined && state.validate && parked === undefined
  // Exactly one orientation text after a clear: the rebuild's message holds it, so the re-kick then carries none.
  const bar: { barred?: 'kick-pending' | 'turn-running' | null } = {}
  if (await kick($, state, 'rekick', kickCause, text, used !== null, failed, checked, bar, handoff)) {
    await log($, { event: 'rekick', index: state.baseline, rekicks: state.rekicks, refresh, refreshed })
  } else if (refreshed && bar.barred === 'turn-running') {
    // Barred by a main turn that started after the compaction landed (C79): the kick is owed to that turn's end, once.
    await deferCompaction($, state, refresh, tries, failed, parked, { landed: true })
    return
  }
  // The moment ends with the kick, sent or not (S10p), while it is still this decision's: the same arming and re-kick.
  // A redraw follows, so the line and the band change at once.
  await change($, now => (now !== null && (now.moment ?? null) !== null && now.epoch === live.epoch && now.rekicks === live.rekicks
    ? (({ moment: _moment, ...rest }) => rest)(now) : undefined))
}

// A compaction refused because a turn runs waits for the end of that main-loop turn (`decide`'s `compact`), and its kick
// goes only after it, once (BUG-004, BUG-002). The mark goes onto the same run only, never a halted, disarmed or re-armed
// one, and stays until the compaction runs: no count of refusals halts the run (C34). A turn's end notes its turn over
// before it reads the loop, so a mark written while the turn is still noted is seen by that end. Otherwise the end may
// have come first and seen none: the mark is taken back, unless that end took it, and the compaction is tried again at once.
// A refusal while no main turn was held (`idle`: the engine's words alone) keeps the mark with no turn, for the minute
// tick (`compactTaken`). A kick barred by a main turn after its compaction landed (C79) is marked the same way, `landed`.
async function deferCompaction($: EngineInterface, state: LoopState, refresh: boolean, tries: number, failed?: string, parked?: number,
  how: { landed?: boolean; idle?: boolean } = {}) {
  const landed = how.landed === true
  const turn = await heldTurn($)
  if (turn !== null || how.idle === true) {
    const due = { refresh, tries, turn, ...(failed === undefined ? {} : { failed }), ...(parked === undefined ? {} : { parked }),
      ...(landed ? { landed: true as const } : {}) }
    const marked = await change($, now => (sameRun(now, state) ? { ...now, compactDue: due } : undefined))
    if (!marked.changed) {
      await log($, { event: 'rekick-skipped', index: state.baseline })
      return
    }
  }
  const seen = turn !== null && (await heldTurn($)) === turn
  const back = turn === null || seen ? null
    : await change($, now => (now !== null && now.compactDue?.turn === turn ? { ...now, compactDue: null } : undefined))
  const ended = (turn === null && how.idle !== true) || back?.changed === true
  // The try again goes where no mark holds the compaction, even where the line throws: nothing else takes it in this process.
  try {
    await log($, { event: 'compact-deferred', index: state.baseline, refresh, tries, turnEnded: ended, ...(landed ? { landed } : {}) })
  } finally {
    // Unless that turn's end moved, halted or refreshed the run meanwhile.
    if (ended) $.clock.after(500, async () => {
      const now = await load($)
      if (sameRun(now, state) && now.rekicks === state.rekicks && (now.compactDue ?? null) === null) await compactAndRekick($, now, refresh, failed, tries, parked, landed)
      else await log($, { event: 'rekick-skipped', index: state.baseline })
    })
  }
}

// A due compaction no turn's end has run (C34, C79; docs/SPEC.md L-255): the minute tick takes it in the session that holds
// the run alone, where no main turn is held and no kick is pending, in one write (the same run and re-kick, the mark it
// read), and runs it with its fields: a mark with no turn, and one whose turn's end was missed or lost to a reload, run
// once a minute at most. A turn's own end takes the mark the same way (`act`'s `compact`), so only one of them runs it.
async function compactTaken($: EngineInterface, loop: LoopState) {
  const due = loop.compactDue ?? null
  // A failed compaction's due try (C34) waits for its time.
  if (due === null || (due.retry !== undefined && (await $.clock.now()) < due.retry.at) || (await kickBarred($)) !== null) return
  const lease = await leaseOf($)
  const step = await change($, now => (sameRun(now, loop) && now.rekicks === loop.rekicks && holdsLease(now, lease)
    && JSON.stringify(now.compactDue ?? null) === JSON.stringify(due) ? { ...now, compactDue: null } : undefined))
  if (!step.changed || step.after === null) return
  await compactAndRekick($, step.after, due.refresh, due.failed, due.tries, due.parked, due.landed === true, due.retry?.fails ?? 0)
}

// The waits a reload's lost timers held (C09, C19), armed again from the stored run in the session that holds it: its
// stall wake for the time left (at once where it has passed), and 500 ms on, as their first steps run them, a due checker's
// spawn and the compaction of a moment no deferred compaction holds (a deferred one's turn end or the minute tick runs it). Each keeps its
// own once rule, so a timer the reload did not cancel adds nothing: the wake's take (`wakeTaken`); the checker's flag,
// which its spawn needs and clears, and a claim out (`dueCheck`); the moment's same decision (`compactedAgain`).
function rearmed($: EngineInterface, run: LoopState, at: number) {
  const wake = run.wake ?? null
  if (wake !== null) $.clock.after(Math.max(0, wake.at - at), () => wakeTaken($, wake.at))
  const usage = run.usage ?? null
  if (usage !== null) $.clock.after(Math.max(0, usage.until - at), () => usageTaken($, usage.until, run.epoch))
  const index = run.baseline
  // A due checker held by a wait (a checker's API error, C32) is spawned by the wait's end, never before it.
  if (run.checkerDue === true && typeof index === 'number' && usage === null) $.clock.after(500, () => spawnValidator($, run, index))
  const moment = run.moment ?? null
  if (moment !== null && (run.compactDue ?? null) === null) $.clock.after(500, () => compactedAgain($, run, moment))
}

// What a load (a start, a hot reload, the host's own reload, the load after a `/cd` back) and each beat ask the host (C09,
// C73; S14j's D9 and D7.5): in the session that holds the run, armed and not halted, an agent of the run out (the checker
// on a claim, a builder the main loop spawned) that `$.agent.list()` no longer lists, or lists ended at two looks some
// seconds apart, ended while no copy of ATE listened, since its own turn's end reached none (`agentEnds.seen`). One
// spawned under a minute ago is not judged yet, and a list that rejects judges nothing. A checker so ended gave no
// verdict (`checkerLost`); a builder so ended may wake the session (`buildersLost`).
type Listed = Awaited<ReturnType<EngineInterface['agent']['list']>>
const ENDED_STATUSES: string[] = ['completed', 'failed', 'killed']
const LOST_AFTER_MS = 60_000
const ENDED_LOOKS_MS = 5_000
async function agentsChecked($: EngineInterface) {
  const run = await load($)
  if (run === null || !run.armed || run.halted !== null || !holdsLease(run, await leaseOf($))) return
  const at = await $.clock.now()
  const judged = (id: string, from: number | undefined) => !agentEnds.seen.has(id) && at - (from ?? 0) >= LOST_AFTER_MS
  const checker = run.pending !== null && judged(run.pending.agentId, run.pending.at) ? run.pending : null
  const builders = (run.builders ?? []).filter(each => judged(each.id, each.at))
  if (checker === null && builders.length === 0) return
  const listed: Listed | null = await $.agent.list().catch(() => null)
  if (listed === null) return
  const ended = (id: string) => {
    const agent = listed.find(each => each.id === id)
    if (agent === undefined) return true
    if (!ENDED_STATUSES.includes(agent.status)) return false
    const first = agentEnds.ended.get(id) ?? at
    agentEnds.ended.set(id, first)
    return at - first >= ENDED_LOOKS_MS
  }
  if (checker !== null && ended(checker.agentId)) await checkerLost($, run, checker)
  const lost = builders.filter(each => ended(each.id)).map(each => each.id)
  if (lost.length > 0) await buildersLost($, run, lost)
}
// A checker whose end reached no copy of ATE (C09): no verdict and no FAIL, so it is spawned again on the same claim, the
// attempt unchanged, as after a checker's API error (C32's path, with no wait).
async function checkerLost($: EngineInterface, run: LoopState, checker: NonNullable<LoopState['pending']>) {
  const step = await change($, now => (sameRun(now, run) ? { ...now, pending: null, checkerDue: true } : undefined))
  const held = step.after
  if (!step.changed || held === null) return
  // A lost agent's steps go with it (C39; S14o's D7.5): it is never told quiet, named on the status line, nor holds a wake.
  await stepsEnded($, checker.agentId).catch(noted($, "a lost agent's steps could not be dropped"))
  // The spawn goes where the write landed, even where the line throws: nothing else spawns a due checker in this process.
  try {
    await log($, { event: 'agent-lost', kind: 'checker', agentId: checker.agentId, phase: checker.index, attempt: checker.attempt ?? null })
  } finally {
    $.clock.after(500, () => spawnValidator($, held, checker.index, checker.retried === true))
  }
}
// Builders whose end reached no copy of ATE (C09, C73) go off the run in one write. Where none of the phase in hand's is
// left out and the session's ⏳ wait stands (its wake; an Escape's waits on the operator instead), the wake is taken at
// once, naming the agent, as the builder's return would have woken the session: that turn's end takes a claim made
// meanwhile (`claimTaken`), or the session claims in it.
async function buildersLost($: EngineInterface, run: LoopState, lost: string[]) {
  const step = await change($, now => (now !== null && now.epoch === run.epoch && (now.builders ?? []).some(each => lost.includes(each.id))
    ? { ...now, builders: (now.builders ?? []).filter(each => !lost.includes(each.id)) } : undefined), true)
  const after = step.after
  if (!step.changed || after === null) return
  const gone = (step.before?.builders ?? []).filter(each => lost.includes(each.id))
  // Their steps go first (C39), so a lost builder told quiet never holds the wake taken for it below.
  for (const each of gone) await stepsEnded($, each.id).catch(noted($, "a lost agent's steps could not be dropped"))
  for (const each of gone) await log($, { event: 'agent-lost', kind: 'builder', agentId: each.id, phase: each.phase })
  const wake = after.wake ?? null
  const ours = gone.find(each => each.phase === after.baseline)
  if (ours === undefined || wake === null || wake.escape === true || (after.builders ?? []).some(each => each.phase === after.baseline)) return
  // The wake is taken once, as `wakeTaken` takes it, so its timer finds nothing left to wake.
  const lease = await leaseOf($)
  const taken = await change($, now => (now !== null && now.armed && now.wake?.at === wake.at && holdsLease(now, lease)
    ? (({ wake: _taken, ...left }) => left)(now) : undefined), true)
  if (!taken.changed || taken.before === null) return
  await stallWake($, { ...taken.before, turns: wake.turns }, wake.minutes, false, ours.id)
}
// The main loop's background agent, spawned while a phase is in hand in the session that holds the run, goes on the run
// (`builders`; C09, C73) until its own turn's end reaches ATE (`builderEnded`).
async function builderOut($: EngineInterface, id: string) {
  const lease = await leaseOf($)
  const at = await $.clock.now()
  await change($, now => (now !== null && now.armed && now.halted === null && typeof now.baseline === 'number' && holdsLease(now, lease)
    ? { ...now, builders: [...(now.builders ?? []).filter(each => each.id !== id), { id, at, phase: now.baseline }] } : undefined), true)
}
async function builderEnded($: EngineInterface, id: string) {
  await change($, now => (now !== null && (now.builders ?? []).some(each => each.id === id)
    ? { ...now, builders: (now.builders ?? []).filter(each => each.id !== id) } : undefined), true)
}
// Clear halt at a halt that dropped a running checker (C09, `heldCheck`; S14j's D9): where the host still lists it
// running, the claim goes back to it, its verdict then taken at its end as any checker's; one that ended meanwhile, its
// verdict dropped with the halt, is spawned again on the same claim, the attempt unchanged (C32's path). Either way the
// claimed phase is not kicked again, so no second claim is made while its checker runs, and the clear's owed kick is
// paid. Where the list rejects or the run moved since, the drop stands and the phase is kicked as before. True where it acted.
async function checkHeld($: EngineInterface, run: LoopState): Promise<boolean> {
  const held = run.heldCheck ?? null
  if (held === null) return false
  const listed: Listed | null = await $.agent.list().catch(() => null)
  const runs = listed !== null && listed.some(agent => agent.id === held.agentId && !ENDED_STATUSES.includes(agent.status))
  const goes = listed !== null && held.index === run.baseline && run.pending === null && run.checkerDue !== true
  const step = await change($, now => {
    if (!sameRun(now, run) || (now.heldCheck ?? null) === null) return undefined
    const { heldCheck: _held, ...rest } = now
    if (!goes) return rest
    const { goOwed: _owed, ...paid } = rest
    return runs ? { ...paid, pending: held } : { ...paid, checkerDue: true }
  })
  const after = step.after
  if (!step.changed || after === null || !goes) return false
  if (runs) {
    await log($, { event: 'checker-kept', agentId: held.agentId, phase: held.index, attempt: held.attempt ?? null })
    return true
  }
  // A lost agent's steps go with it (C39), as at `checkerLost`.
  await stepsEnded($, held.agentId).catch(noted($, "a lost agent's steps could not be dropped"))
  // The spawn goes where the write landed, even where the line throws: nothing else spawns a due checker in this process.
  try {
    await log($, { event: 'agent-lost', kind: 'checker', agentId: held.agentId, phase: held.index, attempt: held.attempt ?? null })
  } finally {
    $.clock.after(500, () => spawnValidator($, after, held.index, held.retried === true))
  }
  return true
}
// A held checker's hold dropped (C39, F18's class; `change`): its steps go with it unless the host lists it running (its
// own end, or `agentsChecked` once it is pending, deals with them then), so it is never told quiet as a helper nor holds
// a ⏳ wake. A list that rejects drops nothing.
async function holdDropped($: EngineInterface, agentId: string) {
  const listed: Listed | null = await $.agent.list().catch(() => null)
  if (listed === null || listed.some(agent => agent.id === agentId && !ENDED_STATUSES.includes(agent.status))) return
  await stepsEnded($, agentId)
}

// Clear halt at a halt that kept a claim through ATE's tool (C35: the re-kick cap's, or any halt at whose turn's end the
// claim stayed): with Max restarts past the count, the claim is taken as a turn's end takes it (`claimTaken`, its write
// and its checks) and decided now, so its checker goes and nothing is kicked. At the count still, it does nothing: the
// clear's kick goes, and that turn's end takes the claim, its checker then or the halt on the count again, the claim
// kept again. True where it acted.
async function claimKept($: EngineInterface, run: LoopState): Promise<boolean> {
  if ((run.claimed ?? null) === null || run.rekicks >= (run.cap ?? REKICK_CAP)) return false
  const claim = await claimTaken($, run)
  if (claim === null) return false
  // A decision that throws or is dropped as stale goes back on the run (`claimBack`, C35); a throw still rejects.
  try {
    await act($, run, decide('', run, 0, undefined, claim))
  } finally {
    await claimBack($, claim, run, !run.validate).catch(noted($, 'a claim could not be put back'))
  }
  return true
}

// A compaction armed again at a reload runs only while its moment stands for the same decision: the same run and re-kick,
// no deferred compaction, as `deferCompaction`'s step checks; the moment stands until the kick ends it, so the band still
// reads it. Its arguments follow the moment's cause: a refresh's, a skip-ahead's parked phase, a FAIL's report from the
// run's record (the phase's last verdict, written in the same step as the moment).
async function compactedAgain($: EngineInterface, run: LoopState, moment: NonNullable<LoopState['moment']>) {
  const now = await load($)
  if (!sameRun(now, run) || now.rekicks !== run.rekicks || (now.compactDue ?? null) !== null || (now.moment ?? null) === null) {
    await log($, { event: 'rekick-skipped', index: run.baseline })
    return
  }
  if (moment.cause === 'refresh') return compactAndRekick($, now, true)
  if (moment.cause === 'skip') return compactAndRekick($, now, false, undefined, 0, moment.from)
  if (moment.cause !== 'fail') return compactAndRekick($, now)
  const record = await recordFor($, now).catch(() => null)
  const verdicts = record?.phases.find(phase => phase.n === moment.from)?.verdicts ?? []
  return compactAndRekick($, now, false, verdicts[verdicts.length - 1]?.evidence)
}

// A turn leaves the open turns at its end, or at a step or end that carries its `agentId` (BUG-004, BUG-002); a main
// turn's end takes every turn that started before it too, as main turns do not nest. A subagent's turn is no pending
// kick's turn either, and a compaction deferred to it is deferred again, to the turn now held, or tried at once.
async function turnLeft($: EngineInterface, turnId: string, subagent: boolean) {
  if (!(await read($, openTurns)).includes(turnId)) return
  await update($, openTurns, held => (subagent ? held.filter(id => id !== turnId) : held.slice(held.indexOf(turnId) + 1)))
  if (!subagent) return
  await update($, kickPending, held => (held?.turn === turnId ? (({ turn: _turn, ...rest }) => rest)(held) : held))
  const state = await load($)
  const due = state?.compactDue ?? null
  if (state === null || due === null || due.turn !== turnId) return
  const taken = await change($, now => (sameRun(now, state) && now.compactDue?.turn === turnId ? { ...now, compactDue: null } : undefined))
  if (taken.changed && taken.after !== null) await deferCompaction($, taken.after, due.refresh, due.tries, due.failed, due.parked, { landed: due.landed === true })
}

// ---- The run's record (design note 2, items 1 to 4; docs/SPEC.md L-118 to L-123) -------------------------------------

const isoNow = async ($: EngineInterface) => new Date(await $.clock.now()).toISOString()
const nameOf = (loop: LoopState) => loop.run ?? runName(loop.ledgerPath)
const errorText = (error: unknown) => redact(error instanceof Error ? error.message : String(error)).slice(0, 300)
// The run's own reads and writes tried again while another program holds the file open, waiting through the clock, and
// a halt's words naming such a file as held (C49; docs/SPEC.md L-259).
function busyTried<T>($: EngineInterface, call: () => Promise<T>): Promise<T> {
  return busyRetry(call, ms => $.clock.sleep(ms))
}
const failedOf = (what: string, verb: 'read' | 'written', error: unknown) => heldWords(what, verb, error, errorText(error))

// A record seeded from a ledger (design note 2, item 1): the plan's headings where a plan sits beside it, else the
// ledger's rows; the rows' statuses either way. A ledger with no rows is refused: its answer is the reason.
async function seeded($: EngineInterface, ledgerPath: string, epoch: number | null): Promise<RunRecord | string> {
  const reading = readLedger(await $.fs.read(ledgerPath))
  if (reading.rows.length === 0) return `no phase rows in ${ledgerPath}`
  const planPath = planOf(ledgerPath)
  const plan = planPath !== null && (await $.fs.exists(planPath)) ? await readOwn($, planPath) : null
  return seedRecord({
    name: runName(ledgerPath), plan: plan === null || planPath === null ? null : await relative($, planPath),
    ledger: await relative($, ledgerPath), epoch, reading, phases: plan === null ? null : planPhases(plan),
  })
}

// The record of `loop`'s run, read from disk on every use. A loop stored before the record existed, or whose record is
// gone, gets one seeded from its ledger and plan, with its position in progress. It throws where it cannot be read.
async function recordFor($: EngineInterface, loop: LoopState): Promise<RunRecord> {
  const folder = await messagesFolder($, loop)
  const held = await busyTried($, () => readRecord($, `${folder.path}/${recordName(nameOf(loop))}`))
  if (held !== null) {
    await keepRecord($, held)
    return held
  }
  const record = await seeded($, loop.ledgerPath, loop.epoch ?? null)
  if (typeof record === 'string') throw new Error(record)
  const at = typeof loop.baseline === 'number' && record.phases.some(phase => phase.n === loop.baseline) ? loop.baseline : null
  return at === null ? record : startPhase(record, at, await isoNow($), null)
}

// The add-on's own writes in the project (design note 2, items 1, 3 and 5; docs/SPEC.md L-125, L-126):
// - Each lands where it is written, by the rule a file read for the session keeps (`ownOrThrow`): the file where it is
//   there, else the nearest folder on its way that is there. Only the root itself needs no check; anything else, a path
//   outside the root included, is checked. Through a link, or outside the root, it throws: nothing is written.
async function ownTarget($: EngineInterface, path: string) {
  const root = (await $.session.root()).replace(/\\/g, '/').replace(/\/+$/, '')
  let at = path.replace(/\\/g, '/')
  while (at !== root && at.lastIndexOf('/') > 0 && !(await $.fs.exists(at))) at = at.slice(0, at.lastIndexOf('/'))
  if (at !== root) await ownOrThrow($, at, 'written')
}

// - A file in a `.ate/` folder is written again only onto the text the add-on left there: it shows the print the stored
//   loop holds for it, or the one this arming's own last write left, as the grant file must (`appendGrant`); a file held
//   and now gone counts as changed. Otherwise it throws, so another hand's change is never held as the add-on's own
//   print, and the survey halts on it. None is compared where no survey walks the folder, or the loop holds no prints.
//   An arm hands it the survey's prints.
// Its refusal keeps the file's label.
class LeftChanged extends Error {
  label: string
  constructor(label: string) {
    super(`${label} was changed by something other than this add-on`)
    this.label = label
  }
}
async function asLeft($: EngineInterface, folder: { path: string; label: string | null }, name: string, loop: LoopState) {
  if (folder.label === null || loop.prints === undefined) return
  const path = `${folder.path}/${name}`
  const label = `${folder.label}/${name}`
  // The text it read is answered for the take-back (S10al-3-3, 2026-11-04): null where the file is not there.
  const text = (await $.fs.exists(path)) ? await busyTried($, () => readOwn($, path)) : null
  const found: Prints = text === null ? {} : { [label]: printOf(text) }
  const held: Prints = loop.prints[label] === undefined ? {} : { [label]: loop.prints[label] as string }
  if (differing(held, found, await ownFor($, loop)).length > 0) throw new LeftChanged(label)
  return text
}

// ATE's copy (C46; docs/SPEC.md L-252): a write of the run's record or backlog that lands keeps the file's text in the
// store too, in the same step, by its label, beside the run's other file's (`copyKey`). A text past COPY_CAP, or one the
// record rule `save` applies would change, keeps no copy, with one `copy-skipped` line a run for each file (L3-4). A copy
// is the run's only where its print is the one the stored loop holds for its file: one a take-back, a failed save or
// another arming left is none.
const COPY_CAP = 256 * 1024
const copySkipTold = atom({ plugin: 'ate', key: 'copySkipTold' } as const, [] as string[])
async function keptCopy($: EngineInterface, loop: LoopState, folder: { label: string | null }, name: string, text: string) {
  if (folder.label === null) return
  const label = `${folder.label}/${name}`
  const own = [recordName(nameOf(loop)), backlogName(nameOf(loop))].map(each => `${folder.label}/${each}`)
  const key = copyKey(await $.session.root())
  const held = await keyedRead($, key) ?? null
  const kept: Record<string, string> = {}
  for (const [each, value] of Object.entries(isRecord(held) ? held : {})) if (own.includes(each) && each !== label && typeof value === 'string') kept[each] = value
  const why = utf8Bytes(text) > COPY_CAP ? 'size' : redactRecord({ [label]: text })[label] !== text ? 'redacted' : null
  const told = `${loop.epoch ?? ''} ${label}`
  if (why === null) kept[label] = text
  else if (!(await read($, copySkipTold)).includes(told)) {
    await log($, { event: 'copy-skipped', file: label, why })
    // Told once its line reaches the run's own log: an arm's write, made before its loop is stored, logs to the debug log.
    if ((await load($)) !== null) await update($, copySkipTold, each => [...each, told])
  }
  await keyedSet($, key, kept)
}
// The run's copies due back: each of its record and backlog whose file is gone or does not parse, and whose copy is the
// run's own (its print the one `loop` holds).
async function copiesDue($: EngineInterface, loop: LoopState): Promise<{ label: string; path: string; text: string }[]> {
  const folder = await messagesFolder($, loop)
  const held = await keyedRead($, copyKey(await $.session.root())) ?? null
  if (folder.label === null || loop.prints === undefined || !isRecord(held)) return []
  const due: { label: string; path: string; text: string }[] = []
  for (const [name, parse] of [[recordName(nameOf(loop)), parseRecord], [backlogName(nameOf(loop)), parseBacklog]] as const) {
    const label = `${folder.label}/${name}`
    const path = `${folder.path}/${name}`
    const text = held[label]
    if (typeof text !== 'string' || loop.prints[label] !== printOf(text)) continue
    const parses = (await $.fs.exists(path)) && await $.fs.read(path).then(found => Boolean(parse(found))).catch(() => false)
    if (!parses) due.push({ label, path, text })
  }
  return due
}
// A halt's words where the run holds a copy due back (`copiesDue`) of a file in `named`, or of either file where `named`
// is not given: the copy and both ways on. None otherwise, and none where the copy cannot be read.
async function copyWords($: EngineInterface, loop: LoopState, named?: string[]): Promise<string> {
  const due = (await copiesDue($, loop).catch(() => [])).map(each => each.label).filter(label => named === undefined || named.includes(label))
  return due.length === 0 ? '' : `; ATE keeps a copy of ${due.join(' and ')}: put ${due.length === 1 ? 'it' : 'them'} back, or resume to go on from ATE's copy`
}

// The record written, and the ledger rendered from it: the effect of a step of the queue (`recorded`). The record's
// print is the add-on's own before the write (as the messages file's is, docs/SPEC.md L-107), so no compare takes it
// for a tamper; both are checked before either is written (`asLeft`, `ownTarget`).
async function wroteRecord($: EngineInterface, loop: LoopState, record: RunRecord, ledger: string, taken?: Taken, items: ItemState[] = [], stored = true): Promise<Prints> {
  const folder = await messagesFolder($, loop)
  const name = recordName(record.name)
  const text = recordText(record)
  const path = `${folder.path}/${name}`
  const was = await asLeft($, folder, name, loop)
  await ownTarget($, path)
  await ownTarget($, loop.ledgerPath)
  // The texts before, read before the first write, where the step asks for a take-back (S10al-3-3, 2026-11-04; L-58).
  const kept = taken === undefined ? null : await read($, lookRecord)
  const recordBack = await taking($, taken, loop, path, was, folder.label === null ? null : `${folder.label}/${name}`, () => update($, lookRecord, () => kept))
  const ledgerBack = await taking($, taken, loop, loop.ledgerPath, undefined, null, async () => undefined)
  const own = await ownWritten($, folder, name, text, loop, () => {
    recordBack(text)
    return busyTried($, () => $.fs.write(path, text))
  })
  await keptCopy($, loop, folder, name, text)
  await keepRecord($, record)
  const prints = { ...own, ...(await ateIgnored($, folder, loop)) }
  ledgerBack(ledger)
  await busyTried($, () => $.fs.write(loop.ledgerPath, ledger))
  await pageWritten($, loop, record, items, stored).catch(pageUnwritten($, loop))
  return prints
}

// A plan page whose write failed (Phase 18 fix turn K): one `page-unwritten` line with why, and a toast through the
// notification level, unless the same why was the last one said in this arming (only the last is kept, so a why that
// comes back after another is said again), as `page-skipped` says a page left as it is; the run goes on, the page
// showing its last state.
let pageUnwrittenSaid = ''
const pageUnwritten = ($: EngineInterface, loop: LoopState) => async (error: unknown) => {
  const why = errorText(error).slice(0, 200)
  const key = `${loop.epoch ?? ''} ${why}`
  if (pageUnwrittenSaid === key) return
  pageUnwrittenSaid = key
  await log($, { event: 'page-unwritten', why }).catch(noted($, 'the page-unwritten line could not be written'))
  await notice($, 'page-unwritten', `ATE: the plan page could not be written (${why}); the run goes on, and the page shows its last state.`)
}

// The plan page's status block (Phase 17 slice F §3; code map §3.4; DECISIONS 550), at every write of the record: the
// block between the markers of the page in the ledger's own folder (`plan.html`) is the record's (`pageStatus`, the
// phase in hand's expected duration from its block's `- Expected duration:` line), written only where the page was read
// and the block changed. A page whose markers are missing, doubled or out of order is one `page-skipped` line with why,
// once an arming, never a halt; with no page there, nothing is written and nothing is said. A
// block written makes the next kick's args line carry `page: stale` (`pageStale`), so the phase skill republishes it.
// At an arm (`stored` false) the run is not stored yet, so its line goes to the debug log and is not counted as said.
async function pageWritten($: EngineInterface, loop: LoopState, record: RunRecord, items: ItemState[], stored: boolean) {
  const path = `${opsOf(loop.ledgerPath)}/plan.html`
  const skipped = async (why: string, text: string) => {
    const key = `${loop.epoch ?? ''} ${why}`
    if ((await read($, pageSkipped)) === key) return
    if (stored) await update($, pageSkipped, () => key)
    await log($, { event: 'page-skipped', why, text })
  }
  // No local page is nothing to write, and no fault: a plan made by `/ate plan` keeps `plan.html` in git (DECISIONS 552),
  // so a plan with no page there is one from before the page, or one whose page was taken out.
  if (!(await $.fs.exists(path))) return
  // Read and written as the add-on's own files are (`ownTarget`, `readOwn`; L-125, L-126): a page that lands outside the
  // session's folder (a link) is neither read nor written, one `page-skipped` line saying why.
  const refused = await ownTarget($, path).then(() => null, (error: unknown) => errorText(error))
  if (refused !== null) return skipped('not-own', refused)
  pageRunShown = pageRunKey(loop)
  const before = await readOwn($, path)
  const written = rewriteStatus(before, pageStatus(record, await isoNow($), items, pageRunOf(loop), await pageBuilders($, loop, record)))
  if (written.page === null) return skipped(written.reason, written.text)
  // Its "As of" minute alone changed is no change (`sameMarks`; review B-3-1): the page stays as it was.
  if (!written.changed || sameMarks(before, written.page)) return
  const page = written.page
  await busyTried($, () => $.fs.write(path, page))
  await update($, pageStale, () => true)
}

// Who builds each phase on the plan page's block (Phase 25, rule 5), only with the Sonnet builder's switch on: each row
// with its block as the plan has it now (the page is the plan's), its moved-up mark the record's. None where the plan
// cannot be read, and none with the switch off, where the plan is not read for it.
async function pageBuilders($: EngineInterface, loop: LoopState, record: RunRecord): Promise<Map<number, string>> {
  if (loop.sonnet !== true || record.plan === null) return new Map()
  try {
    const plan = await readOwn($, await planFull($, record.plan))
    return new Map(record.phases.map(phase => [phase.n, builderWords({ ...phase, snapshot: { block: phaseBlock(plan, phase.n) ?? undefined, print: '', at: '' } }, true)]))
  } catch {
    return new Map()
  }
}

// The run's own state on the plan page's block (review A-2-3), from the stored loop: not armed is stopped, a pause or
// another halt is said, else it goes. The block is written again at a save that changes it (`save`; a halt, a clear,
// a disarm), as at a record write: one try per change, a failure noted.
const pageRunOf = (loop: LoopState): PageRun => (!loop.armed ? 'stopped' : loop.halted === null ? 'going' : loop.haltBy === 'pause' ? 'paused' : 'halted')
const pageRunKey = (loop: LoopState) => `${loop.epoch ?? ''} ${pageRunOf(loop)}`
let pageRunShown = ''
async function pageRunWritten($: EngineInterface, loop: LoopState): Promise<void> {
  pageRunShown = pageRunKey(loop)
  // No page is nothing to write (`pageWritten`), so the record is not read for it.
  if (!(await $.fs.exists(`${opsOf(loop.ledgerPath)}/plan.html`))) return
  const items = await itemsFor($, loop).catch(() => [])
  await pageWritten($, loop, await recordFor($, loop), items, true)
}

// One step that writes `record`, renders the ledger from it and changes the stored loop (`decide`): all land, or none.
// The ledger's index reads the run's items (design note 4, section G); a backlog that cannot be read is noted, and the
// index is read without them.
async function recorded(
  $: EngineInterface, record: RunRecord, decide: (now: LoopState | null) => LoopState | null | undefined,
): Promise<Changed> {
  const stored = await load($)
  const items = stored === null ? [] : await itemsFor($, stored).catch(error => {
    noted($, 'the backlog could not be read for the ledger')(error)
    return []
  })
  const ledger = renderLedger(record, await isoNow($), items)
  const ledgerPrint = printOf(ledger)
  return change($, now => {
    const next = decide(now)
    return next === undefined || next === null ? next : { ...next, run: record.name, ledgerPrint }
  }, false, (before, taken) => wroteRecord($, before, record, ledger, taken, items))
}

// ---- The backlog (design note 4, sections B, C and K; docs/SPEC.md L-171 to L-175) ------------------------------------

// The run's backlog, read from disk on every use: null where there is none yet. It throws where it cannot be read, or is
// of another schema.
async function backlogFor($: EngineInterface, loop: LoopState): Promise<Backlog | null> {
  const path = `${(await messagesFolder($, loop)).path}/${backlogName(nameOf(loop))}`
  if (!(await $.fs.exists(path))) return null
  const backlog = parseBacklog(await busyTried($, () => $.fs.read(path)))
  await keepItems($, backlog)
  return backlog
}

// The run's items as the scheduler reads them (design note 4, section E(3)): none where there is no backlog yet. It
// throws where the backlog cannot be read.
async function itemsFor($: EngineInterface, loop: LoopState): Promise<BacklogItem[]> {
  return (await backlogFor($, loop))?.items ?? []
}

// The operator's follow-ups for the checker's brief (DECISIONS 2026-10-26, the checker follows the operator's answer):
// read from the run's backlog file, the one `wroteBacklog` writes, never from `BACKLOG.md`, its render, which a session
// can edit. The file is read once and its print compared as `asLeft` compares it, so another hand's edit carries
// nothing. Only those whose item the file records as answered by the operator go, open or done, in the file's order: a
// session's or the timer's answer never changes what is checked. A file that cannot be read, or whose print differs,
// gives none (noted), and the spawn goes on with the brief as it was.
async function operatorFollowUps($: EngineInterface, loop: LoopState): Promise<FollowUp[]> {
  try {
    const folder = await messagesFolder($, loop)
    const name = backlogName(nameOf(loop))
    const path = `${folder.path}/${name}`
    if (!(await $.fs.exists(path))) return []
    const text = await readOwn($, path)
    if (folder.label !== null && loop.prints !== undefined) {
      const label = `${folder.label}/${name}`
      const held: Prints = loop.prints[label] === undefined ? {} : { [label]: loop.prints[label] as string }
      if (differing(held, { [label]: printOf(text) }, await ownFor($, loop)).length > 0) throw new Error(`${label} was changed by something other than this add-on`)
    }
    const backlog = parseBacklog(text)
    const byOperator = new Set(backlog.items.filter(item => item.answeredBy === 'operator').map(item => item.id))
    return backlog.followUps.filter(each => byOperator.has(each.item))
  } catch (error) {
    noted($, "the backlog could not be read for the checker's brief")(error)
    return []
  }
}

// The backlog written as the record is (section K): checked before the write (`asLeft`, `ownTarget`), its print the
// add-on's own before it lands (`ownWrite`), so the survey never takes a render for a tamper; then `BACKLOG.md` rendered
// beside the ledger. A file past its cap throws, and nothing is written. With `checkOnly` it makes those checks alone and
// writes nothing (the arm's step, before its first write: DECISIONS 2026-10-28).
async function wroteBacklog($: EngineInterface, loop: LoopState, backlog: Backlog, checkOnly = false, taken?: Taken): Promise<Prints> {
  const folder = await messagesFolder($, loop)
  const name = backlogName(backlog.name)
  const text = backlogText(backlog)
  const path = `${folder.path}/${name}`
  const page = `${opsOf(loop.ledgerPath)}/${BACKLOG_FILE}`
  const was = await asLeft($, folder, name, loop)
  await ownTarget($, path)
  await ownTarget($, page)
  if (checkOnly) return {}
  // The texts before, read before the first write, where the step asks for a take-back (S10al-3-3, 2026-11-04; L-58).
  const kept = taken === undefined ? null : await read($, lookItems)
  const backlogBack = await taking($, taken, loop, path, was, folder.label === null ? null : `${folder.label}/${name}`, () => update($, lookItems, () => kept))
  const pageBack = await taking($, taken, loop, page, undefined, null, async () => undefined)
  const own = await ownWritten($, folder, name, text, loop, () => {
    backlogBack(text)
    return busyTried($, () => $.fs.write(path, text))
  })
  await keptCopy($, loop, folder, name, text)
  await keepItems($, backlog)
  const prints = { ...own, ...(await ateIgnored($, folder, loop)) }
  const rendered = renderBacklog(backlog, await isoNow($))
  pageBack(rendered)
  await busyTried($, () => $.fs.write(page, rendered))
  return prints
}

// One step that reads the backlog and writes what `next` makes of that read (DECISIONS 2026-10-28): the read is made in
// the step that writes, so no other write lands between them and is lost. `next` is plain and synchronous; it answers
// the backlog to write, or undefined where nothing is to be written. The write's print goes into the stored loop's with
// it; the step's failure where it fails, and none where nothing was to be written. `next` is handed the run as the step
// reads it too, for what a writer takes from the run in its step (the raise's Auto-answer after, docs/SPEC.md L-211).
async function backlogStep($: EngineInterface, loop: LoopState, next: (held: Backlog | null, now: LoopState) => Backlog | undefined): Promise<unknown> {
  let none = false
  const step = await change($, now => (now !== null && now.epoch === loop.epoch ? now : undefined), true, async (before, taken) => {
    const backlog = next(await backlogFor($, before), before)
    none = backlog === undefined
    return backlog === undefined ? null : wroteBacklog($, before, backlog, false, taken)
  })
  if (none) return undefined
  return step.failed ?? (step.changed ? undefined : new Error('the run changed before the backlog was written'))
}

// Each item raised is one `item-raised` line (section C), which the probe reads; the step's items share one pop-up
// (section I), sent without holding the step up.
async function raisedLines($: EngineInterface, loop: LoopState | null, items: BacklogItem[]) {
  for (const item of items) {
    await log($, { event: 'item-raised', id: item.id, kind: item.kind, phase: item.phase, source: item.source, settlesAt: item.settlesAt ?? null })
  }
  if (loop !== null && items.length > 0) void popupNow($, loop, 'item', items.map(item => item.id), () => itemText(nameOf(loop), items)).catch(noted($, 'a pop-up failed'))
}

// A phase's plan items at its first kick (section C.1): its `HITL flags`, raised once. The reason where they cannot be
// written (the caller halts on it, as on a record that cannot be written), else null.
async function kickedItems($: EngineInterface, loop: LoopState, n: number, block: string, at: string): Promise<string | null> {
  try {
    const planned = (read: Backlog | null) => withPlanItems(read ?? seedBacklog(null, nameOf(loop), null, at).backlog, block, n, at)
    const held = await backlogFor($, loop)
    let { fresh } = planned(held)
    if (fresh.length === 0 && held !== null) return null
    const failed = await backlogStep($, loop, read => {
      const step = planned(read)
      fresh = step.fresh
      return step.fresh.length === 0 && read !== null ? undefined : step.backlog
    })
    if (failed !== undefined) return failedOf('the backlog', 'written', failed)
    await raisedLines($, loop, fresh)
    return null
  } catch (error) {
    return failedOf('the backlog', 'written', error)
  }
}

// The items a 🔵 parks its phase on (section E(1)): the open goal, credential and qa items its banner line names (the
// stuck audit's fix 1: the session's one statement of what the phase waits on), else those its answer names (a choice
// never parks), else its implied item (section C.3), raised where it is new and logged `item-implied`, or the open one of
// the same text that it repeats. The reason where the backlog cannot be read or written.
async function impliedRaised($: EngineInterface, loop: LoopState, answer: string, n: number): Promise<{ items: string[] } | { failed: string }> {
  try {
    const at = await isoNow($)
    const held = (await backlogFor($, loop)) ?? seedBacklog(null, nameOf(loop), null, at).backlog
    const waiting = held.items.filter(item => WAITING_KINDS.includes(item.kind))
    const banner = bannerItems(answer, waiting)
    if (banner.length > 0) return { items: banner }
    const named = namedItems(answer, waiting)
    const item = impliedItem(answer, waiting, n, at)
    if (item === null) return { items: named }
    let step = raised(held, item)
    if (!step.fresh) return { items: [step.item.id] }
    const failed = await backlogStep($, loop, read => {
      step = raised(read ?? held, item)
      return step.fresh ? step.backlog : undefined
    })
    if (failed !== undefined) return { failed: failedOf('the backlog', 'written', failed) }
    if (!step.fresh) return { items: [step.item.id] }
    await log($, { event: 'item-implied', id: step.item.id, phase: n })
    await raisedLines($, loop, [step.item])
    return { items: [step.item.id] }
  } catch (error) {
    return { failed: failedOf('the backlog', 'written', error) }
  }
}

// At a park and at an unpark, each item's `parks` follows the record as written (design note 4, section B; DECISIONS
// 2026-10-19 (d)); the record's rows stay what the scheduler reads. A backlog or record that cannot be read or written
// is noted, and nothing else changes.
async function parksKept($: EngineInterface, loop: LoopState): Promise<void> {
  try {
    const held = await backlogFor($, loop)
    if (held === null) return
    const { phases } = await recordFor($, loop)
    const kept = withParks(held, phases)
    if (kept === held) return
    const failed = await backlogStep($, loop, read => {
      const parked = withParks(read ?? held, phases)
      return parked === (read ?? held) ? undefined : parked
    })
    if (failed !== undefined) throw failed
  } catch (error) {
    noted($, "an item's parks were not written")(error)
  }
}

// The edit check (design note 2, item 1): a ledger whose print is not the add-on's last render is one `ledger-edited`
// line and a render from the record; a forged COMPLETE, a row marked done, an index moved are all overwritten. A loop
// with no render yet has nothing to compare.
async function ledgerChecked($: EngineInterface, loop: LoopState, arming?: Arming) {
  if (loop.ledgerPrint === undefined) return
  const text = await busyTried($, () => $.fs.read(loop.ledgerPath)).catch(() => null)
  if (text !== null && printOf(text) === loop.ledgerPrint) return
  // The held go's (`arming`) is checked again after its read: an edit found at another arming is that arming's to say
  // (S10al-3b, 2026-11-04; docs/SPEC.md L-219).
  if (arming !== undefined && armingGone(arming, await load($))) return
  await log($, { event: 'ledger-edited', ledger: await relative($, loop.ledgerPath), why: text === null ? 'unreadable' : 'changed' })
  // The operator is told the edit did not take, and what steers the run (C45; docs/SPEC.md L-119).
  const ledger = await relative($, loop.ledgerPath)
  await notice($, 'ledger-edited', text === null
    ? `ATE: ${ledger} could not be read, so ATE wrote it again from the run's record. An answer in the box, or a message, steers the run.`
    : `ATE: ${ledger} is rendered from the run's record, so the edit was undone. An answer in the box, or a message, steers the run.`)
  const record = await recordFor($, loop)
  await recorded($, record, now => (now !== null && now.epoch === loop.epoch ? now : undefined))
}

// Phases named in plain words: each `Phase <n> (<title>)`, with no brackets where it has no title, joined `a, b and c`.
function phaseNames(phases: readonly PhaseName[]): string {
  const names = phases.map(phase => `Phase ${phase.n}${phase.title === '' ? '' : ` (${phase.title})`}`)
  return names.length === 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

// The plan as a resume reads it (DECISIONS 732 (B) (1), 734, 736 (C) (3), (4); `planRead` and `planChecked` both): where
// it reads with a fault (`planFaults`, C69: a fence left open, or a heading not read as a phase's), the first fault's line;
// null where it has no phase heading at all, or where what a resume takes from it would leave the run with no phase; where
// a phase the resume would add has a `Needs:` item of another shape (`needsFault`, as `/ate run` refuses it), its words,
// a row already in the record not checked again; else what a resume takes from it over the record's rows (`planTaken`).
function planAsResumed(record: RunRecord, plan: string, retake: { print: string; at: string } | null = null): PlanTaken | { fault: number | string } | null {
  const faults = planFaults(plan)
  const lines = [...(faults.fence === null ? [] : [faults.fence]), ...faults.headings.map(heading => heading.line)]
  if (lines.length > 0) return { fault: Math.min(...lines) }
  const phases = planPhases(plan)
  if (phases.length === 0) return null
  const taken = planTaken(record, phases, retake)
  if (taken.record.phases.length === 0) return null
  const needs = needsFault(phases.filter(phase => taken.added.some(added => added.n === phase.n)))
  return needs === null ? taken : { fault: needs }
}

// A heading the plan gained mid-run, or a phase it lost (C45; docs/SPEC.md L-223; DECISIONS 732 (B) (1), 734): at a turn
// end the plan is read as a resume reads it (`planAsResumed`), so the toast says what a pause's resume would do. Each
// phase number of the plan that no row of the run's record has is named, once and in the plan's order, with one
// `plan-not-taken` line: one numbered past the record's last row as one a resume takes, one at or below it as one no
// resume takes. Then each row not yet started whose number the plan no longer has, with one `plan-gone` line, as one a
// resume drops; a started, done, parked or blocked row is never named. All in one toast; the run goes on from its
// record. A plan that reads with a fault names no phase: one toast names its first fault's line, or the words of a gained
// phase's `Needs:` fault, and no line is logged.
// A run with no plan, a plan that cannot be read and one with no phase heading name nothing (the next first kick halts).
async function planChecked($: EngineInterface, loop: LoopState) {
  const record = await recordFor($, loop)
  if (record.plan === null) return
  const plan = await readOwn($, await planFull($, record.plan)).catch(() => null)
  if (plan === null) return
  const seen = planAsResumed(record, plan)
  if (seen === null) return
  if ('fault' in seen) {
    const fault = typeof seen.fault === 'number' ? `at line ${seen.fault}` : `(${seen.fault})`
    await notice($, 'plan-read', `ATE: the plan reads with a fault ${fault}, so a resume changes none of this run's phases until it is fixed.`)
    return
  }
  const { gained, added: later, notTaken: below, dropped: gone } = seen
  if (gained.length + gone.length === 0) return
  if (gained.length > 0) await log($, { event: 'plan-not-taken', plan: record.plan, phases: gained.map(phase => phase.n) })
  if (gone.length > 0) await log($, { event: 'plan-gone', plan: record.plan, phases: gone.map(phase => phase.n) })
  const lines = [
    ...(later.length === 0 ? [] : [`the plan's ${phaseNames(later)} ${later.length === 1 ? 'is' : 'are'} not in this run's record yet. A phase is added in a pause: the run takes ${later.length === 1 ? 'it' : 'them'} when it resumes.`]),
    ...(below.length === 0 ? [] : [`the plan's ${phaseNames(below)} ${below.length === 1 ? 'is' : 'are'} not in this run's record, so this run will not take ${below.length === 1 ? 'it' : 'them'}.`]),
    ...(gone.length === 0 ? [] : [`the plan no longer has ${phaseNames(gone)}, which ${gone.length === 1 ? 'has' : 'have'} not started. A phase is removed in a pause: the run drops ${gone.length === 1 ? 'it' : 'them'} when it resumes.`]),
  ]
  await notice($, 'plan-read', `ATE: ${lines.map((line, at) => (at === 0 ? line : line.replace(/^the /, 'The '))).join(' ')}`)
}

// The plan read again where a paused or halted run goes on (DECISIONS 732 (B) (1), 547; `reopened`): the record with the
// phases the plan gained past its last row taken in and the rows not yet started that it no longer has dropped
// (`planAsResumed`). null, so nothing of the run's phases changes, for a run with no plan, a plan that cannot be read, one
// that reads with a fault, one with no phase heading at all and one whose reading would leave the run with no phase.
// `retake`: the operator's own act after the plan's change (Phase 17 fix turn T6; DECISIONS 798 (B) (2); `retakeOf`), so
// each started phase not done takes its block anew where the plan now has it otherwise (`planTaken`).
async function planRead($: EngineInterface, record: RunRecord, retake = false): Promise<PlanTaken | null> {
  if (record.plan === null) return null
  const plan = await readOwn($, await planFull($, record.plan)).catch(() => null)
  if (plan === null) return null
  const seen = planAsResumed(record, plan, retake ? { print: printOf(plan), at: await isoNow($) } : null)
  return seen === null || 'fault' in seen ? null : seen
}

// Once the resume's step is written: where it added, dropped, did not take or took anew the block of a phase, one
// `plan-taken` line with their numbers (`retaken`: Phase 17 fix turn T6), and one toast naming each by its number and title.
async function planSaid($: EngineInterface, plan: string | null, taken: PlanTaken) {
  const { added, dropped, notTaken, retaken } = taken
  if (added.length + dropped.length + notTaken.length + retaken.length === 0) return
  await log($, {
    event: 'plan-taken', plan, added: added.map(phase => phase.n), dropped: dropped.map(phase => phase.n), notTaken: notTaken.map(phase => phase.n),
    retaken: retaken.map(phase => phase.n),
  })
  const parts = [
    ...(added.length === 0 ? [] : [`it takes the plan's ${phaseNames(added)} into the run`]),
    ...(dropped.length === 0 ? [] : [`it drops ${phaseNames(dropped)}, which the plan no longer has and which had not started`]),
    ...(notTaken.length === 0 ? [] : [`the plan's ${phaseNames(notTaken)} ${notTaken.length === 1 ? 'is' : 'are'} not taken, since the run takes only a phase numbered past its last (Phase ${taken.last})`]),
    ...(retaken.length === 0 ? [] : [`it takes the plan's block of ${phaseNames(retaken)} anew, so ATE's checker judges the contract as the plan now has it`]),
  ]
  await notice($, 'plan-read', `ATE: the run read the plan as it went on: ${parts.join('; ')}.`)
}

// The plan's path as the session reads it: every plan a record holds is by its path from the project root.
async function planFull($: EngineInterface, plan: string): Promise<string> {
  return `${(await $.session.root()).replace(/\\/g, '/')}/${plan}`
}

// A kick starts its phase (design note 2, items 3 and 4): in progress, the snapshot of its block taken at its first kick
// and kept after. A plan with no block for the phase, or two, refuses the kick: the answer is the reason, and the caller
// halts. null when the phase is started, or there is nothing to start.
async function started($: EngineInterface, loop: LoopState): Promise<string | null> {
  try {
    if (typeof loop.baseline !== 'number') return null
    const record = await recordFor($, loop)
    const phase = record.phases.find(each => each.n === loop.baseline)
    if (phase === undefined || ['done', 'parked', 'blocked'].includes(phase.status)) return null
    if (phase.status === 'in-progress' && (phase.snapshot !== null || record.plan === null)) return null
    const at = await isoNow($)
    const snapshot = phase.snapshot ?? (await snapshotOf($, record, phase.n, at))
    if (typeof snapshot === 'string') return snapshot
    // The compaction-cycle guard's print is taken at the phase's first kick (DECISIONS 885 (2)); a row that has one keeps it.
    const print = phase.cycle === undefined ? await progressPrint($, loop.ledgerPath) : null
    const step = await recorded($, cycleKept(startPhase(record, phase.n, at, snapshot), phase.n, print), now => (sameCheck(now, loop) ? now : undefined))
    if (step.failed !== undefined) return failedOf("the run's record", 'written', step.failed)
    // The phase's first kick raises its plan items (design note 4, section C.1); one that cannot be written halts.
    if (phase.snapshot === null && snapshot?.block !== undefined && step.changed) return await kickedItems($, loop, phase.n, snapshot.block, at)
    return null
  } catch (error) {
    return failedOf("the run's record", 'read', error)
  }
}

// Whether the run's phase in hand is one no kick has started (its record row `pending`, never tried or unparked): the
// checker's PASS read at a stop moved the run to it with no kick (`passed`, `atHalt`; Phase 22, F-1). A record that
// cannot be read gives false.
async function unstarted($: EngineInterface, loop: LoopState): Promise<boolean> {
  if (typeof loop.baseline !== 'number') return false
  const record = await recordFor($, loop).catch(() => null)
  const phase = record?.phases.find(each => each.n === loop.baseline)
  return phase?.status === 'pending' && (phase.attempts === 0 || phase.unparked === true)
}

// Phase `n`'s block as the plan has it now, as `phaseBlock` cuts it and capped, with the plan's print: the snapshot of a
// phase's first kick. null for a run with no plan; the reason where the plan has no block for the phase, or two.
async function snapshotOf($: EngineInterface, record: RunRecord, n: number, at: string): Promise<Required<PhaseSnapshot> | null | string> {
  if (record.plan === null) return null
  // A plan that cannot be read (deleted mid-run, say) is named as the reason, not the record (C45; docs/SPEC.md L-123).
  let plan: string
  try {
    plan = await readOwn($, await planFull($, record.plan))
  } catch (error) {
    return `${record.plan} could not be read: ${errorText(error)}`
  }
  let block: string | null
  try {
    block = phaseBlock(plan, n)
  } catch (error) {
    return `${record.plan}: ${errorText(error)}`
  }
  if (block === null) return `${record.plan} has no block for phase ${n}`
  return { block: block.slice(0, SNAPSHOT_CAP), print: printOf(plan), at }
}

// A claim the add-on accepts (design note 2, item 4): with no checker, the session's 🟡 or 🟢; with one, its PASS. The
// phase is done, and the scheduler's choice is compacted and kicked; every row done completes the run, unless an item
// holds COMPLETE; nothing runnable waits where open items hold it, else halts; then nothing is kicked. `lines` are the claim's own lines, logged only once its step is written.
async function passed(
  $: EngineInterface, read: LoopState, changes: Partial<LoopState>, banner: Banner | null, verdict: PhaseVerdict | null,
  lines: Record<string, unknown>[] = [],
): Promise<void> {
  let record: RunRecord
  try {
    record = await recordFor($, read)
  } catch (error) {
    return act($, read, { kind: 'halt', reason: failedOf("the run's record", 'read', error), banner: null }, changes)
  }
  if (typeof read.baseline === 'number') record = passPhase(record, read.baseline, await isoNow($), verdict)
  let items: BacklogItem[]
  try {
    items = await itemsFor($, read)
  } catch (error) {
    return act($, read, { kind: 'halt', reason: failedOf("the run's backlog", 'read', error), banner: null }, changes)
  }
  const next = schedule(record, items)
  // The pause after this phase and continue until (Phase 20, slice A; DECISIONS 874 (2), (3)), read here, after the
  // verdict is written and before the next kick: `pausing` where the pause is set, `reached` where this PASS close meets
  // the rule. At the run's end the pause is dropped (`dropHold`) and nothing halts; past the hold's own halt below (where
  // nothing runnable halts, or the run waits at its end), the pause is spent and the rule marked due with the pass's own
  // write (`spent`), so the resume of that halt resets it. Where the run is halted already, the hold is kept, unspent,
  // and owed to that halt's lift (`holdOwed`; Phase 22, V1a4-1), which halts on it in place of the kick (`holdKept`).
  const closedAt = await $.clock.now()
  const pausing = typeof read.pauseAfter === 'number'
  const reached = untilDue(read.until, read.baseline, closedAt)
  const dropHold = pausing ? { pauseAfter: null } : {}
  const spent = { ...dropHold, ...(reached && read.until ? { until: { ...read.until, due: true as const } } : {}), ...((read.holdOwed ?? null) === null ? {} : { holdOwed: null }) }
  if (next.kind === 'complete') {
    // The done redraw is counted from this pass where the run has a page mark (`doneOwed`), set afresh at every last pass
    // (DECISIONS 888 (5)), so the hold after a re-check's PASS reads it, never an older pass's count.
    const counted = (read.pageMark ?? null) !== null ? { doneSeq: read.pageMark?.seq ?? 0 } : {}
    // The final re-check first (DECISIONS 885 (6)): where the run has a checker and a plan, the last phase's PASS makes
    // the re-check due in place of the completion, which its PASS then makes by the exits below.
    if (read.validate && record.plan !== null) {
      return recheckDue($, read, { ...changes, ...dropHold, ...counted }, banner, record, [...lines, { event: 'passed', phase: read.baseline, next: null, checker: verdict?.agentId ?? null }])
    }
    return completed($, read, { ...changes, ...dropHold, ...counted }, banner, verdict?.agentId ?? null, record, lines,
      [{ event: 'passed', phase: read.baseline, next: null, checker: verdict?.agentId ?? null }])
  }
  // A hold due where a phase would be kicked, or the run would wait on items with phases left, halts in place of either:
  // the pass recorded and, where a phase was next, that phase in hand, with no compaction and no kick; the pause's reason
  // wins where both are due. A pause's halt (`haltBy`, no approval, the plan's mark as `pauseAct` keeps it), it lifts as a
  // pause does and an answer or a chat message stands under it; the pause is cleared and the rule marked due.
  const goesOn = next.kind === 'run' || (next.kind === 'none' && next.wait !== undefined && next.wait.phases.length > 0)
  if (goesOn && read.halted === null && typeof read.baseline === 'number' && (pausing || reached)) {
    const reason = pausing ? `paused after phase ${read.baseline}` : `until reached: ${untilText(read.until)}`
    const moved = next.kind === 'run' ? { baseline: next.n, pending: null } : {}
    const hold = { haltBy: 'pause' as const, planMark: await planHash($, read), planHeard: false, pauseAfter: null, ...spent }
    return act($, read, { kind: 'halt', reason, banner }, { ...changes, ...moved, ...hold }, record, [...lines,
      { event: 'passed', phase: read.baseline, next: next.kind === 'run' ? next.n : null, checker: verdict?.agentId ?? null },
      { event: 'hold-reached', phase: read.baseline, pause: pausing, until: reached ? untilText(read.until) : null }])
  }
  const owes = goesOn && read.halted !== null && typeof read.baseline === 'number' && (pausing || reached)
  changes = owes ? { ...changes, holdOwed: { phase: read.baseline as number, pause: pausing, until: reached ? read.until ?? null : null } } : { ...changes, ...spent }
  // Nothing runnable because of open items is a wait on the operator (design note 4, sections E(4) and G); every row
  // done with an item holding COMPLETE logs that once, here.
  if (next.kind === 'none' && next.wait !== undefined) {
    const held = next.wait.phases.length === 0 ? [{ event: 'complete-held', items: next.wait.items }] : []
    // The done redraw is counted from here (Phase 17 fix turn T8b; `doneOwed`): the page mark's write count at this pass.
    const done = held.length > 0 && (read.pageMark ?? null) !== null ? { doneSeq: read.pageMark?.seq ?? 0 } : {}
    // The pass's own line, as the run's (Phase 22, polish 75).
    const pass = { event: 'passed', phase: read.baseline, next: null, checker: verdict?.agentId ?? null }
    await act($, read, { kind: 'wait', banner, why: 'parked', waiting: next.waiting }, { ...changes, ...done }, record, [...lines, pass, ...held])
    const after = await load($)
    if (held.length > 0 && after !== null && after.armed && after.halted === null && after.waiting === next.waiting) await endKick($, read, next.wait.items)
    return
  }
  if (next.kind === 'none') {
    return act($, read, { kind: 'halt', reason: `nothing runnable: ${next.waiting}`, banner }, changes, record,
      [...lines, { event: 'passed', phase: read.baseline, next: null, checker: verdict?.agentId ?? null }])
  }
  // A checker's PASS read at a run already halted (a pause's planning talk among them: fix turn B's open point) records the
  // pass and compacts nothing under the operator's talk: no moment, no compaction and no kick; the resume or Clear halt goes
  // on with the next phase.
  const atHalt = verdict !== null && read.halted !== null
  // Its own compaction and kick follow, so no compaction deferred before it stays marked (BUG-004). The moment until that
  // kick is set in this write (S10p, finding 3a): compacting, from the phase passed to the one the kick runs.
  const moment = typeof read.baseline === 'number' && !atHalt
    ? { moment: { kind: 'compacting' as const, cause: read.validate ? 'pass' as const : 'move' as const, from: read.baseline, next: next.n } } : {}
  const step = await recorded($, record, now => (sameRun(now, read)
    ? { ...unmarked({ ...now, ...changes, baseline: next.n, rekicks: now.rekicks + 1, pending: null, lastBanner: banner ?? now.lastBanner }), ...moment }
    : undefined))
  const moved = step.after
  if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
  if (!step.changed || moved === null) return dropped($, 'pass')
  // The compaction and kick are due from this write: they are set even where a line then throws (C35, C61), as a claim's
  // spawn is (`claimMade`).
  try {
    for (const line of lines) await log($, line)
    await log($, { event: 'passed', phase: read.baseline, next: next.n, checker: verdict?.agentId ?? null })
  } finally {
    if (!atHalt) $.clock.after(500, () => compactAndRekick($, moved))
  }
  if (atHalt) await log($, { event: 'rekick-skipped', index: next.n, halted: read.halted })
}

// The run's completion at its last phase's pass (or the final re-check's PASS), by its two exits. The done page first at
// the pass too (Phase 17 fix turn T9; DECISIONS 542, 805 (A) (3), 808 (A) (1)): where the run has a page mark, the pass
// that would complete it waits on the done page's hold as an answer does (`doneOwed`, from this pass's write count), with
// one `complete-held` line and one kick, the hold's, led by the pass; no end kick. The sweep completes it once the page
// is on record (`by: 'pass'`), and the operator's typed resume as it stands. A PASS that finds the page on record already
// (a re-check's, the page redrawn while the run waited on the operator; DECISIONS 891 (4) (a)) holds nothing: it completes
// the run at once by `finish`, a failed git read said as an answer's completion says it (`waitAnswered`), and the session
// gets the sweep's line for a page on record (`answeredSwept`), no end kick. Else `finish`, then the end kick.
// `validatedBy`: the agent whose PASS completes it, null with no checker. The done redraw is counted from the last
// phase's pass (`doneSeq`, set there), so a re-check's PASS, reached at once or from an answered wait, keeps it.
// `pass`: the last phase's `passed` line where its own pass completes the run, written where the done page holds it
// (Phase 22, polish 75); a re-check's PASS gives none, its pass having written it.
async function completed(
  $: EngineInterface, read: LoopState, changes: Partial<LoopState>, banner: Banner | null, validatedBy: string | null, record: RunRecord,
  lines: Record<string, unknown>[], pass: Record<string, unknown>[] = [],
): Promise<void> {
  const mark = read.pageMark ?? null
  // The operator's resume at the done page's hold made this re-check due (`doneResumed`; DECISIONS 889 (4) (iii)): its
  // PASS completes the run with no done page and no second hold, as that resume would have.
  if (read.doneBy === 'resume') {
    await finish($, read, banner, { ...changes, baseline: 'COMPLETE' }, { event: 'complete', phase: read.baseline, by: 'resume', ...(validatedBy === null ? {} : { validatedBy }) }, record, lines)
    if ((await load($))?.armed === false) {
      await barredSend($, { prompt: `ATE: the final re-check passed, and the operator's resume completes the run with no done page. ${await standingLine($)}${COMPLETE_LINE}.` }, 'end-kick')
    }
    return
  }
  if (mark !== null) {
    const done = { doneSeq: changes.doneSeq ?? read.doneSeq ?? mark.seq, doneBy: 'pass' as const }
    const missed: string[] = []
    const owed = await doneOwed($, { ...read, ...done }, missed).catch(doneUnread)
    if (owed !== null) {
      const waiting = `${DONE_HELD}${owed}${DONE_RESUME}`
      await act($, read, { kind: 'wait', banner, why: 'parked', waiting }, { ...changes, ...done }, record, [...lines, ...pass, { event: 'complete-held', why: 'done-page', owed }])
      const held = await load($)
      if (held !== null && held.armed && held.halted === null && held.waiting === waiting) await doneKick($, read, owed, 'The last phase passed.')
      return
    }
    await claimUnchecked($, missed[0])
  }
  const entry = validatedBy === null ? { event: 'complete', phase: read.baseline } : { event: 'complete', phase: read.baseline, validatedBy }
  await finish($, read, banner, { ...changes, baseline: 'COMPLETE' }, entry, record, lines)
  const after = await load($)
  if (after === null || after.armed || after.baseline !== 'COMPLETE') return
  if (mark === null) return endKick($, read, [])
  await barredSend($, { prompt: `ATE: the done page is on record, so the run is complete. ${await standingLine($)}${COMPLETE_LINE}.` }, 'complete-line')
}

// ---- The final re-check (DECISIONS 885 (6)) ----
// One fresh agent of ATE's own (`RECHECK_TYPE`) re-runs every phase's Executable assertions on the final code, once the
// last phase has passed and before the run completes. It rides the checker's own course: the due flag and `pending`, so
// every guard that holds while a checker is due or out holds for it, and every re-spawn (a restart's take, a reload, a
// lost agent, an API error's wait, a halt's held checker) goes through `spawnValidator`, which spawns it where the run's
// `recheck` stands. Its round is counted on the run's record, so no answer file is written twice.

// Every path that would complete a run (DECISIONS 888 (5) (a)): a run with a checker and a plan completes only on a final
// re-check PASS still standing on its record (`recheckStands`); where none stands, the path makes the re-check due in
// place of the completion, and the re-check's PASS completes the run (`completed`).
const recheckOwed = (loop: LoopState, record: RunRecord) => loop.validate && record.plan !== null && !recheckStands(record)

// The re-check made due, with its record (`rechecks`: its round) and the flag in one write; its spawn 500 ms on, as a
// claim's checker's. `blanks`: the replies with no verdict in a row before it. The held go's (`arming`) is written on
// its own arming alone, as its completion was (`finish`).
async function recheckDue(
  $: EngineInterface, read: LoopState, changes: Partial<LoopState>, banner: Banner | null, record: RunRecord, lines: Record<string, unknown>[], blanks = 0,
  arming?: Arming,
): Promise<void> {
  const round = (record.rechecks ?? 0) + 1
  const step = await recorded($, { ...record, rechecks: round }, now => (!armingGone(arming, now) && sameRun(now, read)
    ? { ...unmarked({ ...now, ...changes, pending: null, lastBanner: banner ?? now.lastBanner }), checkerDue: true, recheck: { round, blanks } }
    : undefined))
  const due = step.after
  if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
  if (!step.changed || due === null) return arming?.gone === true ? undefined : dropped($, 'recheck-due')
  try {
    for (const line of lines) await log($, line)
  } finally {
    $.clock.after(500, () => spawnValidator($, due, due.baseline ?? 'COMPLETE'))
  }
}

// The re-check's spawn, from `spawnChecker` where the run's `recheck` stands (its checks done there: the due flag, the
// session here, the branch): its brief from each phase's block as the plan has it now, on the checker's model; a refusal
// halts as a checker's does, and the halt keeps the re-check for the resume (`recheckCleared`).
async function recheckSpawned($: EngineInterface, expected: LoopState, state: LoopState, record: RunRecord, index: LedgerIndex) {
  const round = state.recheck?.round ?? 1
  let phases: { n: number; block: string | null }[]
  try {
    const plan = record.plan === null ? null : await readOwn($, await planFull($, record.plan))
    phases = record.phases.map(each => ({ n: each.n, block: plan === null ? null : phaseBlock(plan, each.n) }))
  } catch (error) {
    await act($, expected, { kind: 'halt', reason: failedOf(`the plan ${record.plan ?? ''}`.trim(), 'read', error), banner: null })
    return
  }
  const brief = recheckBrief({ root: await $.session.root(), plan: record.plan ?? record.ledger, round, phases })
  const checks = recheckCount(recheckChecks(phases))
  const spawned = await $.agent.spawn({ subagentType: RECHECK_TYPE, prompt: brief, description: RECHECK_DESCRIPTION, model: state.validatorModel })
  spawnAnswers.set(expected, spawned.agentId ?? null)
  if (spawned.deny !== undefined || spawned.agentId === undefined) {
    const reason = spawned.deny ?? 'no agent id'
    if (!dueCheck(await load($), expected)) {
      await log($, { event: 'recheck-spawn-stale', agentId: null, round })
      return
    }
    await log($, { event: 'recheck-spawn-refused', round, reason })
    await act($, expected, { kind: 'halt', reason: `final re-check spawn refused: ${reason}`, banner: null })
    return
  }
  const agentId = spawned.agentId
  await recount($, held => ({ ...held, agents: held.agents + 1 })).catch(noted($, "the re-check's spawn could not be counted"))
  const at = await $.clock.now()
  const pending = { agentId, index, model: spawned.model ?? null, at, recheck: round }
  const step = await change($, now => (dueCheck(now, expected)
    ? { ...(({ dueFailed: _failed, ...rest }) => rest)(now), pending, validators: [...now.validators, agentId] }
    : undefined))
  if (!step.changed) {
    await log($, { event: 'recheck-spawn-stale', agentId, round })
    return
  }
  await stepNoted($, agentId, at).catch(noted($, "the re-check's spawn could not be noted"))
  await log($, { event: 'recheck-spawn', agentId, model: spawned.model, effort: RECHECK_EFFORT, round, checks })
}

// The re-check's answer, written by ATE as `<ledger folder>/evidence/recheck-<round>.md` (one of ATE's own files,
// `ateWrote`), a header and the reply, redacted and capped; its path as the project's root reads it, as a checker's report.
async function recheckWritten(
  $: EngineInterface, loop: LoopState, pending: NonNullable<LoopState['pending']>, verdict: string, phases: number[], answer: string,
): Promise<string> {
  const path = `${opsOf(loop.ledgerPath)}/evidence/recheck-${pending.recheck ?? 1}.md`
  const rel = await relative($, path)
  try {
    const text = [
      `# Final re-check: round ${pending.recheck ?? 1}`, '',
      `- Round: ${pending.recheck ?? 1}`, `- Agent id: ${pending.agentId}`, `- Model: ${pending.model ?? 'unknown'}`, `- Verdict: ${verdict}`,
      `- Phases failed: ${phases.length === 0 ? 'none' : phases.join(', ')}`,
      `- Started: ${pending.at === undefined ? 'unknown' : new Date(pending.at).toISOString()}`, `- Ended: ${await isoNow($)}`, '',
      "Written by ate from the re-check's reply (redacted). The re-check writes nothing.", '',
      redact(answer).slice(0, 64_000), '',
    ].join('\n')
    await ownTarget($, path)
    await $.fs.write(path, text)
  } catch (error) {
    await log($, { event: 'report-unwritten', path: rel, reason: errorText(error) })
  }
  return rel
}

// The re-check's end (its turn's, or an overdue's with its words): its answer file and one `recheck-verdict` line with the
// phases it names, then, as the governance compare allows, a PASS completes the run (`completed`); a FAIL naming phases
// the run has reopens each as a new attempt (`reopenPhase`) and kicks the first runnable one with the answer file as its
// reasons, as a FAIL's re-kick goes, or halts as a fifth FAIL or the re-kick cap does; a reply with no verdict, or a FAIL
// naming no phase the run has, gets one more re-check, a new round, and the second in a row halts.
const RECHECK_BLANK_HALT = 'the final re-check gave no verdict twice'
async function recheckAnswered($: EngineInterface, state: LoopState, pending: NonNullable<LoopState['pending']>, answer: string) {
  const said = recheckVerdictOf(answer)
  const excerpt = redact(answer).slice(-EXCERPT_CAP)
  let record: RunRecord
  try {
    record = await recordFor($, state)
  } catch (error) {
    await act($, state, { kind: 'halt', reason: failedOf("the run's record", 'read', error), banner: null }, { pending: null })
    return
  }
  const named = said?.verdict === 'FAIL' ? said.phases : []
  const known = named.filter(n => record.phases.some(phase => phase.n === n))
  const verdict = said === null ? null : said.verdict === 'PASS' ? 'PASS' : known.length > 0 ? 'FAIL' : null
  const evidence = await recheckWritten($, state, pending, said?.verdict ?? 'none', known, answer)
  const round = pending.recheck ?? 1
  await log($, { event: 'recheck-verdict', agentId: pending.agentId, round, verdict: said?.verdict ?? null, phases: named, excerpt })
  // A switch since the run's last turn halts before the verdict is read for the run (C50); every verdict moves the run,
  // so it is read against the governance compare, as a checker's is.
  if (await branchOut($, state)) return
  await ledgerChecked($, state).catch(noted($, 'the ledger check at the re-check failed'))
  if (await tripped($, state)) return
  // Its PASS is marked on the record with the completion's own write (`recheckStands`), and the re-check comes off the run.
  if (verdict === 'PASS') return completed($, state, { pending: null, recheck: null }, state.lastBanner, pending.agentId, { ...record, recheckPassed: round }, [])
  if (verdict === null) {
    if ((state.recheck?.blanks ?? 0) >= 1) return act($, state, { kind: 'halt', reason: RECHECK_BLANK_HALT, banner: null }, { pending: null })
    return recheckDue($, state, {}, state.lastBanner, record, [], (state.recheck?.blanks ?? 0) + 1)
  }
  const at = await isoNow($)
  for (const n of known) {
    const attempt = Math.max(1, record.phases.find(phase => phase.n === n)?.attempts ?? 1)
    const failed: PhaseVerdict = { attempt, agentId: pending.agentId, model: pending.model ?? null, verdict: 'FAIL', at, evidence, excerpt }
    record = reopenPhase(record, n, failed, `the final re-check failed it (round ${round})`)
  }
  const reopenedLines = known.map(n => {
    const phase = record.phases.find(each => each.n === n)
    return { event: 'recheck-reopened', phase: n, attempt: (phase?.attempts ?? 0) + 1, fails: phase?.fails ?? null, status: phase?.status ?? null, round }
  })
  // A resume at the done page's hold counted for this round alone (`doneBy`; DECISIONS 889 (4) (iii)): the reopened work owes the page.
  const changes = { pending: null, recheck: null, doneBy: undefined }
  const blocked = record.phases.find(phase => known.includes(phase.n) && phase.status === 'blocked')
  if (blocked !== undefined) {
    const files = [...new Set(blocked.verdicts.filter(each => each.verdict !== 'PASS').map(each => each.evidence))].slice(-5)
    const why = `blocked: phase ${blocked.n} failed its checker five times; its reasons are in ${files.join(', ')}`
    return act($, state, { kind: 'halt', reason: why, banner: '🛑 BLOCKED STOP' }, changes, record, reopenedLines)
  }
  const cap = state.cap ?? REKICK_CAP
  if (state.rekicks >= cap) return act($, state, { kind: 'halt', reason: `re-kick cap ${cap} reached`, banner: null }, changes, record, reopenedLines)
  let items: BacklogItem[]
  try {
    items = await itemsFor($, state)
  } catch (error) {
    return act($, state, { kind: 'halt', reason: failedOf("the run's backlog", 'read', error), banner: null }, changes, record, reopenedLines)
  }
  const next = schedule(record, items)
  if (next.kind !== 'run') return act($, state, { kind: 'halt', reason: `nothing runnable: ${next.kind === 'none' ? next.waiting : 'every phase done'}`, banner: null }, changes, record, reopenedLines)
  // The moment until the re-kick is set in this write, as a FAIL's: refreshing, the reopened phase in hand.
  const moment = { kind: 'refreshing' as const, cause: 'fail' as const, from: next.n, next: next.n }
  const step = await recorded($, record, now => (sameRun(now, state)
    ? { ...unmarked({ ...now, ...changes, baseline: next.n, rekicks: now.rekicks + 1 }), moment }
    : undefined))
  const again = step.after
  if (step.failed !== undefined) return unwritten($, state, step.failed, changes)
  if (!step.changed || again === null) return dropped($, 'recheck-fail')
  // The compaction and kick are due from this write: they are set even where a line then throws, as a FAIL's are.
  try {
    for (const line of reopenedLines) await log($, line)
    const first = record.phases.find(phase => phase.n === next.n)
    await notice($, 'sent-back', `${mark('running')} · ${nameOf(state)} phase ${next.n}: the final re-check sent it back; try ${(first?.attempts ?? 0) + 1} starts`)
  } finally {
    $.clock.after(500, () => compactAndRekick($, again, false, evidence))
  }
}

// A clear whose reopen finds every row done (`clearedKick`): where no re-check PASS stands (`recheckOwed`; a halt at the
// re-check among them, DECISIONS 888 (5) (a)), the re-check runs, a new round from no blanks, in place of the completion
// that clear would make, and the clear's owed kick is paid, as a held checker's is (`checkHeld`). `before`: the run as the
// halt held it, for the phase it stood on, or the last phase where it stood at COMPLETE. True where it acted.
async function recheckCleared($: EngineInterface, opened: LoopState, before: LoopState): Promise<boolean> {
  const record = await recordFor($, opened).catch(() => null)
  if (record === null || !recheckOwed(opened, record)) return false
  const at = typeof before.baseline === 'number' ? before.baseline : Math.max(...record.phases.map(phase => phase.n))
  const round = (record.rechecks ?? 0) + 1
  const step = await recorded($, { ...record, rechecks: round }, now => {
    if (!sameRun(now, opened) || now.pending !== null) return undefined
    const { goOwed: _owed, ...paid } = now
    return { ...paid, baseline: at, checkerDue: true, recheck: { round, blanks: 0 } }
  }).catch(() => null)
  const due = step?.after ?? null
  if (step === null || !step.changed || due === null) return false
  $.clock.after(500, () => spawnValidator($, due, due.baseline ?? 'COMPLETE'))
  return true
}

// The run's complete line, every place ATE tells the session the run is complete (DECISIONS 732 (B) (2), 542): say what
// was built, then ask the operator what next, a finishing pass offered first, then the 🟢 banner. Each place ends it.
const COMPLETE_LINE = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
// The phase skill's run's-life branches live in RUN_LIFE.md beside it (Phase 22, L3-2): the end's and the hold's kicks name it.
const RUN_LIFE_LINE = "Read RUN_LIFE.md in this skill's folder first."

// The end's one kick (DECISIONS 693 (3), 542), once the last phase's pass is written: ATE's line says the last phase
// passed, and then either the items that hold the run's end, by id, naming 🔵 HANDOFF STOP, or that the run is complete,
// naming 🟢 COMPLETION STOP. The phase skill's §5 ("The end") reads it; `loop` is the run as the pass read it.
// Each line says the done page is committed with the plan's files once redrawn, where the run has a page (Phase 17 fix
// turn Q; DECISIONS 748 (D) (4)), and each names the changes left uncommitted (`standingLine`), the held one to commit with the page (Phase 18 fix
// turn Q; DECISIONS 813 (B) (3)).
// The held line says the 🔵 comes once the page is committed, after the work, as a QA item's own line does, and that a
// session past ATE's budget before then ends on ⏳ for a refresh (Phase 17 fix turn T8; `waitKicked`). `lead` opens the
// line where a refresh sends it again.
async function endKick($: EngineInterface, loop: LoopState, held: string[], lead = '') {
  // The page only where the run has one (Phase 22, polish 74): a run with no page is told to commit the plan's files alone.
  const page = (loop.pageMark ?? null) !== null
  const commit = page ? "Once the page is redrawn marked done, commit it with the plan's files, by path." : "Commit the plan's files, by path."
  const passed = `${lead === '' ? '' : `${lead} `}${RUN_LIFE_LINE} The last phase passed. ${commit}`
  const line = held.length > 0
    ? `${passed} ${await standingLine($, page ? 'page' : 'turn')}The run then waits on the operator for ${held.join(', ')}: ${page ? 'once the page is committed, end your turn with 🔵 HANDOFF STOP' : "once the plan's files are committed, end your turn with 🔵 HANDOFF STOP"}; past ATE's context budget before then, end it with ⏳ HANDS OFF STOP for a context refresh, and ATE then sends this again, or, once the operator has answered, what comes next.`
    : `${passed} ${await standingLine($)}${COMPLETE_LINE}.`
  const args = await skillArgs($, loop, line).catch(() => null)
  // Its `end-kick` line only where the kick is sent (Phase 22, D-3): one owed is written when its turn's end sends it.
  await barredSend($, args === null ? { prompt: `ATE: ${line}` } : { skill: args }, 'end-kick', false, { event: 'end-kick', items: held })
}

// The kick after a refresh while the run waits on the operator (Phase 17 fix turn T8; DECISIONS 805 (A) (2)): where every
// phase is done, the end's kick again (the done redraw owed); else the wait's line, naming the items it waits on.
async function waitKicked($: EngineInterface, loop: LoopState, lead: string) {
  // Where the done page holds the run's completion (fix turn T8b), the hold's kick again, its reason as it now stands.
  // Nothing owed there (Phase 18 fix turn A; DECISIONS 818 (B) (2)): the done page is on record, so no redraw is asked
  // again; one `rekick-skipped` line, and the minute's sweep completes the run with its line (`answeredSwept`).
  if (doneHeldOf(loop)) {
    const owed = await doneOwed($, loop).catch(doneUnread)
    if (owed !== null) return doneKick($, loop, owed, lead)
    await log($, { event: 'rekick-skipped', index: loop.baseline, why: 'done-on-record' })
    return
  }
  const next = schedule(await recordFor($, loop), await itemsFor($, loop))
  const wait = next.kind === 'none' ? next.wait : undefined
  if (wait !== undefined && wait.phases.length === 0) return endKick($, loop, wait.items, lead)
  const items = wait?.items ?? []
  if (!(await barredSend($, { prompt: `ATE: ${lead} The run waits on the operator for ${items.join(', ')}: work on what does not need them, then end your turn with 🔵 HANDOFF STOP naming them.` }, 'wait-kick'))) return
  await log($, { event: 'rekick', index: loop.baseline, rekicks: loop.rekicks, refresh: true, waiting: loop.waiting ?? null })
}
// The refresh's kick while the run waits (Phase 17 fix turn T11; DECISIONS 812 (A) (1); docs/SPEC.md L-62): the run is
// read again once the compaction is over, and the wait's kick goes only where `kick()`'s re-checks hold: the same armed
// run, of its arming and position, not halted and still waiting, with no claim pending, no checker due and this process
// its holder; no kick pending and no main turn running; and not away (`heldAway`: the compaction step is held for the
// run's own, as before the compaction). A run completed, disarmed, halted or re-armed meanwhile gets nothing from here:
// what it gets is that act's own. Nor does a step held for an answer's footer minute (`heldStart`; `startHold`): the
// stored wait then reads the step's words, not the items it waits on, and the minute's own go (`heldStartDue`) kicks the
// phase it starts, or completes the run with its line, into the context just refreshed, where no turn of the session's
// runs for that kick to meet. One `rekick-skipped` line names why nothing went.
async function waitRekick($: EngineInterface, read: LoopState, held: HeldStep, lead: string) {
  const now = await load($)
  const why = now === null || !now.armed || now.epoch !== read.epoch || now.baseline !== read.baseline ? 'moved'
    : now.halted !== null ? 'halted'
      : typeof now.waiting !== 'string' ? 'not-waiting'
        : now.heldStart != null && now.heldStart.epoch === (now.epoch ?? null) ? 'held-start'
          : now.pending !== null || now.checkerDue === true ? 'pending'
            : !holdsLease(now, await leaseOf($)) ? 'not-holder'
              : await kickBarred($)
  // An away is no holder by the lease (`awayFrom`), so it is read where the holder's re-check fails (fix turn P): the step
  // is held for the run's own return, not dropped.
  if (why === 'not-holder' && now !== null && (await heldAway($, now, held))) return
  if (why !== null || now === null) {
    await log($, { event: 'rekick-skipped', index: read.baseline, why })
    // A kick the bar skipped is owed to the barring turn's end (Phase 22, polish 73): each of its sends goes through `barredSend`.
    if (now !== null && (why === 'kick-pending' || why === 'turn-running')) await waitKicked($, now, lead)
    return
  }
  await waitKicked($, now, lead)
}

// The run's complete waits for the done page (Phase 17 fix turn T8b; DECISIONS 805 (A) (3), 807 (A) (1), 542). Where the
// last phase's pass left the end held on items (`doneSeq`; or, with none holding it, held it on the page itself: fix
// turn T9, `passed`), an answer or the sweep that would complete the run (`waitAnswered`) does
// so only with the done redraw on record: a write of the page after that pass, checked as the claim's redraw gate counts
// it (`pageUnredrawn`), and committed: the claim's uncommitted check finds nothing (`uncommittedPaths`), and the page
// outside ATE's own status block, which ATE rewrites at every record write, is the one at HEAD. `doneOwed` gives what is
// missing, in ATE's words, else null; null too with no `doneSeq` (no page, or a run stored before it), and no commit is
// read where git cannot be (as the claim's check). Otherwise the answer is kept and the run waits on the hold: its words
// are the wait's, which the box shows, naming the operator's own way on (a typed `resume`, `doneResumed`); one
// `complete-held` line and one kick to the session (`doneKick`) at the hold's start. The minute's sweep ends it once the
// redraw is on record (`answeredSwept`), with the run's complete line to the session.
const DONE_HELD = 'every phase done; the run completes once the done page is on record: '
const DONE_RESUME = '; type resume to complete it as it stands'
const doneHeldOf = (loop: LoopState | null) => typeof loop?.waiting === 'string' && loop.waiting.startsWith(DONE_HELD)
const doneUnread = (error: unknown) => `the done page's record could not be read (${errorText(error)})`
async function doneOwed($: EngineInterface, loop: LoopState, missed?: string[]): Promise<string | null> {
  const since = loop.doneSeq ?? null
  const mark = loop.pageMark ?? null
  if (since === null || mark === null) return null
  const page = await runPage($, loop)
  if (mark.seq <= since) return `the plan page, ${page.rel}, is not redrawn marked done since the last phase passed`
  // The step owed is the one the claim's refusal names (`redrawOwed`; fix turn T11, DECISIONS 812 (A) (2)): the check
  // alone only where the page is there and the plan is unchanged since its last write, since only then does a passing
  // check clear it (`pageChecked`); a plan changed since that write, or a page gone, owes the redraw.
  if ((await pageUnredrawn($, loop)) !== null) {
    const step = await redrawOwed($, loop)
    if (step.owed === 'check') return `the plan page, ${page.rel}, has no passing check at the plan as it stands (the plan checker alone on it until Page: PASS)`
    return step.planSame === true ? `the plan page, ${page.rel}, is not there (redraw it marked done, check it and commit it)`
      : `the plan changed since the plan page, ${page.rel}, was drawn (redraw it marked done, check it and commit it)`
  }
  // A git read that fails in the repository leaves the claim taken as it is, logged and said (Phase 18 fix turn G): its
  // why goes in `missed`, said once by the completion that takes it (`waitAnswered`; fix turn N, DECISIONS 838 (B) (2)),
  // not by each read of the hold.
  const paths = await uncommittedPaths($, loop, undefined, missed)
  if (paths === null) return null
  if (paths.length > 0) return `uncommitted changes stand (${fivePaths(paths)})`
  const head = await gitAt($, slashed(await $.session.root()), ['show', `HEAD:${page.rel}`], { timeoutMs: GIT_READ_MS })
  const bare = (text: string) => {
    const lf = text.replace(/\r\n/g, '\n')
    return rewriteStatus(lf, '').page ?? lf
  }
  return head.exitCode === 0 && bare(head.stdout) === bare(await $.fs.read(page.full)) ? null : `the plan page, ${page.rel}, is not committed`
}
async function doneHeld($: EngineInterface, loop: LoopState, owed: string, arming?: Arming): Promise<WaitEnded> {
  const none: WaitEnded = { complete: false, halted: null, kickoff: null, next: null, waiting: null }
  const waiting = `${DONE_HELD}${owed}${DONE_RESUME}`
  const step = await change($, now => (!armingGone(arming, now) && sameRun(now, loop) && now.halted === null && now.waiting !== waiting ? { ...now, waiting } : undefined))
  if (arming?.gone === true) return none
  if (step.changed && !doneHeldOf(loop)) {
    await log($, { event: 'complete-held', why: 'done-page', owed })
    await doneKick($, loop, owed)
  }
  return { ...none, waiting: step.changed ? waiting : loop.waiting ?? null }
}
async function doneKick($: EngineInterface, loop: LoopState, owed: string, lead = '') {
  const line = `${lead === '' ? '' : `${lead} `}${RUN_LIFE_LINE} The run's completion is held: ${owed}. Redraw the page marked done, run the plan checker alone on it until Page: PASS, ` +
    "and commit it with the plan's files, by path; the run completes once that is on record. End your turn with ⏳ HANDS OFF STOP. " +
    "Where the operator asks in chat to complete the run as it stands, call ATE's tool's resume with their words at once; never ask them to type resume."
  const args = await skillArgs($, loop, line).catch(() => null)
  await barredSend($, args === null ? { prompt: `ATE: ${line}` } : { skill: args }, 'done-kick')
  await log($, { event: 'done-kick', owed })
}
// The operator's typed `resume` at the hold completes the run as it stands, with no done page: `complete` where it did.
// Where no re-check PASS stands (`recheckOwed`), the hold ends and the final re-check is made due in its place
// (DECISIONS 888 (5) (a)): `recheck` where it was. Null where it did neither.
async function doneResumed($: EngineInterface, loop: LoopState, via: string): Promise<'complete' | 'recheck' | null> {
  if (!loop.armed || loop.halted !== null || !doneHeldOf(loop) || heldByAnother(loop, await leaseOf($), await $.clock.now())) return null
  const record = await recordFor($, loop)
  if (schedule(record, await itemsFor($, loop)).kind !== 'complete') return null
  if (recheckOwed(loop, record)) {
    // The resume counts for the page too (DECISIONS 889 (4) (iii)): the re-check's PASS completes with no done page.
    await recheckDue($, loop, { waiting: null, doneBy: 'resume' }, null, record, [])
    return (await load($))?.checkerDue === true ? 'recheck' : null
  }
  await finish($, loop, null, { baseline: 'COMPLETE' }, { event: 'complete', phase: loop.baseline, by: 'resume', via }, record, [])
  return (await load($))?.armed === false ? 'complete' : null
}
// What the session is told where the operator's resume at the hold made the re-check due: it runs, then the run completes.
const RECHECK_RESUMED = "every phase is done, and ATE's final re-check of every phase's assertions runs before the run completes; end your turn with ⏳ HANDS OFF STOP"

// A 🟡's or a 🟢's claim that the phase ATE kicked is done (design note 2, item 2): the checker is sent on it, or with
// none it is passed. A 🟢 with rows left is the same claim, logged `claim-mismatch`, never a halt. A claim through ATE's
// tool (`viaTool`, C15; docs/SPEC.md L-267) is the same claim, with the turn's own banner or none, its line naming the tool.
async function claimMade($: EngineInterface, read: LoopState, banner: Banner | null, changes: Partial<LoopState>, viaTool = false): Promise<void> {
  const state = { ...read, ...changes }
  const n = state.baseline
  const record = await recordFor($, state).catch(() => null)
  // A phase claimed with no kick of it (a stall wake's nudge, the session going on by itself; Phase 22, F-1) is started
  // here as its first kick starts it, its plan items raised, so its pass never completes the run past them; a start that
  // cannot be written halts, as a kick's does.
  if (n === read.baseline && record?.phases.find(phase => phase.n === n)?.status === 'pending') {
    const refused = await started($, read)
    if (refused !== null) return act($, read, { kind: 'halt', reason: refused, banner: null }, changes)
  }
  const left = record === null ? [] : record.phases.filter(phase => phase.status !== 'done' && phase.n !== n).map(phase => phase.n)
  // The claim's lines are logged only once its step is written: a claim dropped as stale leaves no line.
  const lines = [
    ...(banner === '🟢 COMPLETION STOP' && left.length > 0 ? [{ event: 'claim-mismatch', phase: n, left }] : []),
    { event: 'decision', kind: 'claim', phase: n, banner, ...(viaTool ? { viaTool: true } : {}), ...(await measure($)) },
  ]
  if (!state.validate || typeof n !== 'number') return passed($, read, changes, banner, null, lines)
  // The checker is due from this write (S10p, finding 2): the run shows checking until its spawn ends.
  const step = await change($, now => (sameRun(now, read) ? { ...unmarked({ ...now, ...changes, lastBanner: banner ?? now.lastBanner }), checkerDue: true } : undefined))
  const held = step.after
  if (!step.changed || held === null) return dropped($, 'claim')
  // The checker is due from this write: its spawn is set even where a line then throws (C35, C61), so no checker stays due
  // with none to come; the owed turn's redo finds the count moved and decides nothing again (`owedMoved`).
  try {
    for (const line of lines) await log($, line)
  } finally {
    $.clock.after(500, () => spawnValidator($, held, n))
  }
}

// A record that could not be written: its decision does not stand; the run halts, naming it, with its caller's `changes`.
async function unwritten($: EngineInterface, read: LoopState, failed: unknown, changes: Partial<LoopState> = {}) {
  await log($, { event: 'record-unwritten', reason: errorText(failed) })
  await act($, read, { kind: 'halt', reason: failedOf("the run's record", 'written', failed), banner: null }, changes)
}

// A checker's FAIL (design note 2, item 4): the attempt counted, the row failed, and the same phase re-kicked with the
// report named; the fifth FAIL since the operator last cleared the run blocks the row and halts 🛑.
async function failedClaim($: EngineInterface, read: LoopState, verdict: PhaseVerdict, reason: string) {
  const changes = { pending: null }
  let record: RunRecord
  try {
    record = await recordFor($, read)
  } catch (error) {
    return act($, read, { kind: 'halt', reason: failedOf("the run's record", 'read', error), banner: null }, changes)
  }
  const n = read.baseline as number
  // A phase on the Sonnet builder moves up at its second FAIL (Phase 25, rule 4), once: its mark is new in this write.
  const before = record.phases.find(each => each.n === n)?.movedUp
  record = builderMoved(failPhase(record, n, verdict, reason), n, read.sonnet === true)
  const phase = record.phases.find(each => each.n === n)
  const moved = before === undefined && phase?.movedUp !== undefined ? { event: 'builder-moved-up', phase: n, attempt: phase.movedUp, from: SONNET_BUILDER, to: OPUS_BUILDER } : null
  if (phase?.status === 'blocked') {
    const files = [...new Set(phase.verdicts.filter(each => each.verdict !== 'PASS').map(each => each.evidence))].slice(-5)
    const why = `blocked: phase ${n} failed its checker five times; its reasons are in ${files.join(', ')}`
    return act($, read, { kind: 'halt', reason: why, banner: '🛑 BLOCKED STOP' }, changes, record)
  }
  const cap = read.cap ?? REKICK_CAP
  if (read.rekicks >= cap) {
    if (moved !== null) await log($, moved)
    return act($, read, { kind: 'halt', reason: `re-kick cap ${cap} reached`, banner: null }, changes, record)
  }
  // The moment until the re-kick is set in this write (S10p, finding 3b): refreshing, the same phase in hand.
  const moment = { kind: 'refreshing' as const, cause: 'fail' as const, from: n, next: n }
  const step = await recorded($, record, now => (sameRun(now, read) ? { ...unmarked({ ...now, pending: null, rekicks: now.rekicks + 1 }), moment } : undefined))
  const again = step.after
  if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
  if (!step.changed || again === null) return dropped($, 'fail')
  // The failed check's toast (D:214): the try that starts is the next attempt the kick counts (`startPhase`, L:217). The
  // compaction and kick are due from this write: they are set even where a line then throws (C35, C61), as a pass's are.
  try {
    await notice($, 'sent-back', `${mark('running')} · ${nameOf(read)} phase ${n}: the check sent it back; try ${(phase?.attempts ?? 0) + 1} starts`)
    await log($, { event: 'failed', phase: n, attempt: verdict.attempt, fails: phase?.fails ?? null, evidence: verdict.evidence })
    if (moved !== null) await log($, moved)
  } finally {
    $.clock.after(500, () => compactAndRekick($, again, false, verdict.evidence))
  }
}

// A 🔵 parks its phase (design note 2, item 4; the operator's "Skip ahead now", 2026-10-15): its question kept, no attempt
// counted. A runnable phase is compacted and kicked, as after a PASS; with none, the run waits on the operator where open
// items hold it (no stall wake), else halts on the 🔵's reason.
async function parkedClaim($: EngineInterface, read: LoopState, action: { reason: string; banner: Banner }, changes: Partial<LoopState>): Promise<void> {
  const state = { ...read, ...changes }
  let record: RunRecord
  try {
    record = await recordFor($, state)
  } catch (error) {
    return act($, read, { kind: 'halt', reason: failedOf("the run's record", 'read', error), banner: null }, changes)
  }
  if (typeof state.baseline !== 'number') return act($, read, { kind: 'halt', reason: action.reason, banner: action.banner }, changes)
  const question = redact(state.lastAnswer ?? '').slice(-2000)
  // A 🔵 parks on the items it names, else on an implied goal item (design note 4, sections C.3 and E(1)); one that cannot
  // be written halts.
  const implied = await impliedRaised($, state, question, state.baseline)
  if ('failed' in implied) return act($, read, { kind: 'halt', reason: implied.failed, banner: null }, changes)
  const items = implied.items
  record = parkPhase(record, state.baseline, items, question)
  // Its line is logged only once its step is written, as a claim's lines are: a 🔵 dropped as stale leaves none.
  const parked = { event: 'parked', phase: state.baseline, items }
  let held: BacklogItem[]
  try {
    held = await itemsFor($, state)
  } catch (error) {
    return act($, read, { kind: 'halt', reason: failedOf("the run's backlog", 'read', error), banner: null }, changes)
  }
  // An item the park names that is answered since the 🔵's read is read as the 🔵 read it, open, where the run would else
  // halt (O7's first window; DECISIONS 503): it waits, as where the answer lands after this read, and the minute's sweep
  // unparks the phase and ends the wait (`answeredSwept`). A skip-ahead goes on as it is.
  const first = schedule(record, held)
  const next = first.kind === 'none' && first.wait === undefined
    ? schedule(record, held.map(item => (items.includes(item.id) ? { ...item, status: 'open' as const } : item)))
    : first
  // Nothing runnable but phases held by open items is a wait on the operator (design note 4, section E(4)).
  if (next.kind === 'none' && next.wait !== undefined) {
    await act($, read, { kind: 'wait', banner: action.banner, why: 'parked', waiting: next.waiting }, changes, record, [parked])
    return parksKept($, state)
  }
  const cap = state.cap ?? REKICK_CAP
  if (next.kind !== 'run' || state.rekicks >= cap) {
    const halt = { kind: 'halt' as const, reason: next.kind === 'run' ? `re-kick cap ${cap} reached` : action.reason, banner: action.banner }
    await act($, read, halt, changes, record, [parked])
    return parksKept($, state)
  }
  // The moment until the skip-ahead's kick is set in this write (S10p, finding 3b): refreshing, the phase the kick runs in hand.
  const moment = { kind: 'refreshing' as const, cause: 'skip' as const, from: state.baseline, next: next.n }
  const step = await recorded($, record, now => (sameRun(now, read)
    ? { ...unmarked({ ...now, ...changes, baseline: next.n, rekicks: now.rekicks + 1, lastBanner: action.banner }), moment }
    : undefined))
  const moved = step.after
  if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
  if (!step.changed || moved === null) return dropped($, 'park')
  // Its re-kick says the 🔵 parked the phase (S2d's Issue 1): no checker passed it. It is due from this write, so it is
  // set even where a line then throws (C35, C61); the owed turn's redo finds the count moved and decides nothing again.
  const skipped = state.baseline
  try {
    await log($, parked)
    await parksKept($, moved)
    await log($, { event: 'decision', kind: 'park', phase: read.baseline, next: next.n, banner: action.banner, items })
  } finally {
    $.clock.after(500, () => compactAndRekick($, moved, false, undefined, 0, skipped))
  }
}

// A main-loop turn that ends while the run is halted on a 🔵 (BUG-001; design note 2, item 8): a 🟡 or a 🟢 under the
// cap clears the halt, sets the parked phase it claims in progress and goes on as a claim (the checker, or with none the
// PASS); a new 🔵 updates the halt's reason and the phase's question and items; a ⏳, and any other end, leaves the halt
// as it is. A turn that ends while the run waits on the operator (design note 4, section E(4)) is decided the same way
// where the phase at `baseline` is parked: the claim also ends the wait, a new 🔵 keeps it; any other end is logged
// `turn-while-waiting` and changes nothing.
async function haltedTurn($: EngineInterface, read: LoopState, action: Action, changes: Partial<LoopState>) {
  const n = read.baseline
  const cap = read.cap ?? REKICK_CAP
  const waits = read.halted === null
  // A ⏳ past the slice budget while the run waits (Phase 17 fix turn T8; DECISIONS 805 (A) (2)): the context is refreshed
  // and the step owed is kicked (`waitKicked`); the wait stays.
  if (waits && action.kind === 'refresh') {
    // The compaction-cycle guard counts this refresh too (DECISIONS 885 (2)): its 3rd in a row with no progress halts.
    const cycle = await cycleStep($, { ...read, ...changes }, action)
    if (cycle.halt !== undefined) return act($, read, cycle.halt, changes, cycle.record)
    const write = (now: LoopState | null) => (sameRun(now, read) ? { ...now, ...changes, rekicks: now.rekicks + 1, lastBanner: action.banner ?? now.lastBanner } : undefined)
    const step = cycle.record === undefined ? await change($, write) : await recorded($, cycle.record, write)
    const after = step.after
    // A record that could not be written halts the run, naming it, as `act`'s refresh does (Phase 22, C-1).
    if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
    if (!step.changed || after === null) return dropped($, 'refresh')
    if (cycle.stalls === CYCLE_HANDOFF) await log($, { event: 'cycle-handoff', phase: n, count: cycle.stalls })
    await log($, { event: 'decision', kind: 'refresh', phase: n, banner: action.banner, waiting: after.waiting ?? null, ...(await measure($)) })
    $.clock.after(500, () => compactAndRekick($, after, true))
    return
  }
  if (waits) {
    const row = typeof n === 'number' ? (await recordFor($, read).catch(() => null))?.phases.find(phase => phase.n === n) : undefined
    if (row?.status !== 'parked' || (action.kind !== 'claim' && action.kind !== 'park') || (action.kind === 'claim' && read.rekicks >= cap)) {
      // An end the re-kick cap stopped (a 🟡's decided as the cap's halt) names the cap (Phase 18 fix turn T; fix turn Q's issue).
      const stopped = action.kind === 'claim' || (action.kind === 'halt' && action.reason === `re-kick cap ${cap} reached`)
      const capped = row?.status === 'parked' && stopped && read.rekicks >= cap ? { cap } : {}
      await log($, { event: 'turn-while-waiting', phase: n, banner: action.banner ?? null, ...capped })
      return
    }
  }
  if (typeof n !== 'number' || (action.kind !== 'claim' && action.kind !== 'park') || (action.kind === 'claim' && read.rekicks >= cap)) return
  // The write renders the ledger, and this turn end has had no check: an edit is compared first (docs/SPEC.md L-119).
  await ledgerChecked($, read).catch(noted($, "the ledger check at a 🔵 halt's turn end failed"))
  let record: RunRecord
  try {
    record = await recordFor($, read)
  } catch (error) {
    await log($, { event: 'record-unwritten', reason: errorText(error) })
    return
  }
  if (action.kind === 'park') {
    const question = redact(changes.lastAnswer ?? '').slice(-2000)
    const implied = await impliedRaised($, read, question, n)
    if ('failed' in implied) return act($, read, { kind: 'halt', reason: implied.failed, banner: null }, changes)
    const items = implied.items
    const reparked = parkPhase(record, n, items, question)
    // While the run waits, its text follows the items the phase is parked on now.
    const next = waits ? schedule(reparked, await itemsFor($, read).catch(() => [])) : null
    const stays = next?.kind === 'none' && next.wait !== undefined ? { waiting: next.waiting } : waits ? {} : { halted: action.reason }
    const step = await recorded($, reparked, now => (sameRun(now, read)
      ? { ...now, ...changes, ...stays, lastBanner: action.banner }
      : undefined))
    if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
    if (!step.changed) return dropped($, 'park')
    await log($, { event: 'parked', phase: n, items })
    await parksKept($, read)
    await log($, { event: 'decision', kind: 'park', phase: n, banner: action.banner, ...(waits ? { waiting: step.after?.waiting ?? null } : { halted: action.reason }), items })
    return
  }
  const step = await recorded($, claimParked(record, n), now => (sameRun(now, read)
    ? { ...now, ...changes, halted: null, ...unwaited(now), gate: null }
    : undefined))
  const cleared = step.after
  if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
  if (!step.changed || cleared === null) return dropped($, 'claim')
  await log($, { event: 'halt-cleared', phase: n, banner: action.banner })
  // Its claim passes the tool's claim's gates first (`bannerRefused`; Phase 18 fix turn T, DECISIONS 847 (D)): refused,
  // the same phase is kicked again with the words, the halt or the wait staying cleared.
  if (await bannerRefused($, cleared, {}, action.banner)) return
  return claimMade($, cleared, action.banner, {})
}

// A halt for no banner that a later main turn's decision cleared (C77; docs/SPEC.md L-266): one line, once that write has
// landed; a halt the decision makes stands over it, and logs none.
async function haltCleared($: EngineInterface, read: LoopState, banner: Banner | null) {
  const now = await load($)
  if (now !== null && now.epoch === read.epoch && now.halted === null) await log($, { event: 'halt-cleared', phase: read.baseline, banner })
}

// A main turn's end at a halt it does not decide (C77; docs/SPEC.md L-266): not a 🔵's or a wait on the operator, nor a halt
// for no banner that a banner or an agent out picks up. The session that holds the run, never an away, logs it and keeps
// it on the run for the box, where the run still stands as read; the halt stays.
async function haltedEnd($: EngineInterface, read: LoopState, e: { answer: string; reason?: string | null }) {
  if (read.owner !== undefined && read.owner !== null && !holdsLease(read, await leaseOf($))) return
  const reason = e.reason === 'aborted' || e.reason === 'refusal' || e.reason === 'error' ? e.reason : undefined
  const ended = reason === undefined ? { banner: detectBanner(e.answer) } : { reason }
  const at = await $.clock.now()
  const step = await change($, now => (sameRun(now, read) ? { ...now, turnWhileHalted: { at, banner: null, ...ended } } : undefined))
  if (!step.changed) return
  await log($, { event: 'turn-while-halted', phase: read.baseline, halted: read.halted, ...ended })
  await redraw($)
}

// The checker's report (design note 2, item 3), written by the add-on from its reply, since the checker writes nothing:
// `<ledger folder>/evidence/phase-<n>.checker-<k>.md`, a header, then the reply, redacted and capped. Its path as the
// project's root reads it; a write that fails, or that would go through a link (`ownTarget`), is one `report-unwritten`
// line, and the path still names it.
async function reportWritten(
  $: EngineInterface, loop: LoopState, pending: NonNullable<LoopState['pending']>, verdict: 'PASS' | 'FAIL' | null, answer: string,
): Promise<string> {
  const path = `${opsOf(loop.ledgerPath)}/evidence/phase-${String(pending.index)}.checker-${pending.attempt ?? 1}.md`
  const rel = await relative($, path)
  try {
    const record = await recordFor($, loop).catch(() => null)
    const snapshot = record?.phases.find(phase => phase.n === pending.index)?.snapshot ?? null
    const text = [
      `# Checker report: phase ${String(pending.index)}, attempt ${pending.attempt ?? 1}`, '',
      `- Phase: ${String(pending.index)}`, `- Attempt: ${pending.attempt ?? 1}`, `- Agent id: ${pending.agentId}`,
      `- Model: ${pending.model ?? 'unknown'}`, `- Verdict: ${verdict ?? 'none'}`, `- Snapshot print: ${snapshot?.print ?? 'none'}`,
      `- Started: ${pending.at === undefined ? 'unknown' : new Date(pending.at).toISOString()}`, `- Ended: ${await isoNow($)}`, '',
      "Written by ate from the checker's reply (redacted). The checker writes nothing.", '',
      redact(answer).slice(0, 64_000), '',
    ].join('\n')
    await ownTarget($, path)
    await $.fs.write(path, text)
  } catch (error) {
    await log($, { event: 'report-unwritten', path: rel, reason: errorText(error) })
  }
  return rel
}

// The decision row an operator's approve or deny at a ⏸️ writes (design note 2, item 5): a MADE row in the plan's
// `DECISIONS.md`, closing the newest open AWAITING-YES decision by its text where there is one, and its line in the
// add-on's log `.ate/decisions/<NAME>.jsonl` with its print, held as the add-on's own as the messages file's is. Only
// where the ledger's folder holds a `DECISIONS.md`: none is created. The log is checked before either file is written
// (`asLeft`, `ownTarget`), so a row is never written without its line.
// A row's cell: no pipe, one line.
const cellOf = (value: string) => value.replace(/\|/g, '/').replace(/\s+/g, ' ').trim()

// What a MADE row is for (`madeRow`): the act and its origin's words, the decision it closes picked from the open ones
// (or its own text), and the row's evidence cell at its time.
type Made = { act: string; via: string; decision: (open: OpenDecision[]) => string; evidence: (at: string) => string; id?: string }

// The row's status is MADE but for an answer's Undo, which writes back the status its decision had (S10ad-2b). It answers
// the decision the row names and the status that decision had before it (`was`: PENDING where it was open so, else MADE);
// undefined where the run keeps no DECISIONS.md.
async function madeRow($: EngineInterface, loop: LoopState, made: Made, status: 'MADE' | 'PENDING' = 'MADE'): Promise<{ decision: string; was: 'PENDING' | 'MADE' } | undefined> {
  const path = `${opsOf(loop.ledgerPath)}/DECISIONS.md`
  if (!(await $.fs.exists(path))) return undefined
  const folder = await messagesFolder($, loop)
  const name = decisionsLogName(nameOf(loop))
  const logPath = `${folder.path}/${name}`
  await asLeft($, folder, name, loop)
  await ownTarget($, logPath)
  const before = (await $.fs.exists(logPath)) ? await readOwn($, logPath) : ''
  const text = await readOwn($, path)
  const at = await isoNow($)
  const open = openDecisions(text, loggedPrints(before))
  const decision = made.decision(open)
  const was = open.find(each => each.decision === decision)?.status === 'PENDING' ? 'PENDING' as const : 'MADE' as const
  const row = `| ${at.slice(0, 10)} | ${decision} | ${status} | ${made.evidence(at)}; ate |`
  await $.fs.write(path, appendedRow(text, row))
  const whole = `${before}${JSON.stringify(redactRecord({ at, act: made.act, via: made.via, row: redact(row), print: printOf(row) }))}\n`
  const own = await ownWritten($, folder, name, whole, loop, () => $.fs.write(logPath, whole))
  const held = { ...own, ...(await ateIgnored($, folder, loop)) }
  if (Object.keys(held).length > 0) {
    await change($, now => (now !== null && now.epoch === loop.epoch && now.prints !== undefined ? { ...now, prints: { ...now.prints, ...held } } : undefined), true)
  }
  await log($, { event: 'decision-made', act: made.act, via: made.via, decision, ...(made.id === undefined ? {} : { id: made.id }) })
  return { decision, was }
}

// An approve's or a deny's row at a ⏸️: it closes the newest open AWAITING-YES decision by its text.
const approvalMade = (loop: LoopState, answer: 'approve' | 'deny', via: string): Made => ({
  act: answer, via,
  decision: open => open.filter(each => each.status === 'AWAITING-YES').pop()?.decision
    ?? cellOf(`The operator's answer at the approval stop: ${loop.halted ?? 'approval requested'}`),
  evidence: at => `${answer} at the ⏸️ approval stop, ${cellOf(via)}, ${at}`,
})

// An item's answer's row (design note 4, section D): a `P0.<k>` closes the newest open PENDING row naming its id, by its
// text, so the planner's row closes; any other item's row is its own text. A credential's says done or skip, never a value.
const answerMade = (item: BacklogItem, answer: string, via: string, words: string): Made => ({
  act: 'answer', via, id: item.id,
  decision: open => (item.id.startsWith('P0.')
    ? open.filter(each => each.status === 'PENDING' && new RegExp(`(^|[^\\w.])${item.id.replace('.', '\\.')}(?!\\d)`).test(each.decision)).pop()?.decision
    : undefined) ?? cellOf(item.text),
  evidence: at => `${words} "${cellOf(answer)}" (${cellOf(via)}), ${at}`,
})

// A choice's settlement's row (design note 4, section F): its own text, settled by the quiet timer on its recommendation.
const timerMade = (item: BacklogItem): Made => ({
  act: 'settle', via: 'timer', id: item.id,
  decision: () => cellOf(item.text),
  evidence: () => `settled by the quiet timer on "${cellOf(item.recommended ?? '')}" (${cellOf(item.category ?? '')}; proposed ${item.proposedAt}, no answer by ${item.settlesAt ?? ''})`,
})

// The approval row (design note 2, item 6; red team B9): an `/ate run` that creates the run's record is the operator's
// approval of the plan, one MADE row in the plan's `DECISIONS.md` and its line in the decisions log with its print, as
// an approve's row is (`madeRow`). It is written in the arming's step, before the record: an arm refused before that
// step writes (another session's lease, the store's size) writes none, but a record that then cannot be written leaves
// it (docs/SPEC.md L-136); a resume writes none. Only where the ledger's folder holds a `DECISIONS.md`: none is created. Its prints are the
// add-on's own; the decision's text, or null where no row was written.
async function approvalRow($: EngineInterface, loop: LoopState, run: RunStart): Promise<{ prints: Prints; decision: string | null }> {
  const path = `${opsOf(loop.ledgerPath)}/DECISIONS.md`
  if (!(await $.fs.exists(path))) return { prints: {}, decision: null }
  const folder = await messagesFolder($, loop)
  const name = decisionsLogName(run.name)
  const logPath = `${folder.path}/${name}`
  await asLeft($, folder, name, loop)
  await ownTarget($, logPath)
  const at = await isoNow($)
  const decision = `The operator approved the plan TODO_${run.name}.md (its phases, prerequisites and out-of-scope list) by typing /ate run ${run.name}.`
  const row = `| ${at.slice(0, 10)} | ${decision} | MADE | /ate run (${run.via}), ${at}; ate |`
  const before = (await $.fs.exists(logPath)) ? await readOwn($, logPath) : ''
  await $.fs.write(path, appendedRow(await readOwn($, path), row))
  const whole = `${before}${JSON.stringify(redactRecord({ at, act: 'run', via: run.via, row: redact(row), print: printOf(row) }))}\n`
  const own = await ownWritten($, folder, name, whole, loop, () => $.fs.write(logPath, whole))
  return { prints: { ...own, ...(await ateIgnored($, folder, loop)) }, decision }
}

// The answer's one step (design note 4, sections D and E(2)), the command's and the message's: the item answered on the
// file, its DECISIONS row, every parked row it closes unparked, and one `item-answered` line naming those rows and its
// origin (the stuck audit's fix 6). `via` is `command` or `message`; `from`, where the act came from (the caller's fixed
// words for its origin, never the operator's), and `words`, the act, as the row names them. The reason where
// the backlog cannot be written; else the follow-up opened, the phases whose checks it changes (`follows`, the notice),
// the rows unparked, and the scheduler's next phase where it is one of them. Where the step reads the item answered
// already (an answer whose step came first), or reads no such item (another hand's edit), nothing is written: `late`,
// the refusal `answerChecks` gives the item as the step read it (an unknown id's where it is gone), and the items open
// on that read. `who`, on an answer in the operator's own words (Claude's tool's,
// `you asked`, or a choice's Type to explain's, `you`; S10ad-1), puts the answer the step wrote on the band's newest
// change, for the footer's line.
// For an Undo (S10ad-2b), the step also answers the item as it read it before the answer (`before`), the time the answer
// wrote, and the decision its row names with the status that decision had before (null where no row was written).
type AnswerDone = {
  followUp: FollowUp | null; follows: number[]; unparked: number[]; next: number | null
  before: BacklogItem; answeredAt: string; decision: { text: string; status: 'PENDING' | 'MADE' } | null
}
type AnswerLate = { refusal: AnswerRefusal; open: BacklogItem[] }
async function answerStep(
  $: EngineInterface, loop: LoopState, held: Backlog, item: BacklogItem, answer: string, via: 'command' | 'message', from: string, words: string,
  who?: string,
): Promise<AnswerDone | { late: AnswerLate } | { failed: string }> {
  const at = await isoNow($)
  let step = answered(held, item.id, answer, at, via)
  // The item is checked again on the step's read, as `followup-done` checks its follow-up (L-177): a settled choice
  // still takes the answer, an item answered already none, and an item gone from that read (another hand's edit; no
  // writer of the add-on removes one) none, refused as an id the backlog does not hold (V10-661).
  let late = null as AnswerLate | null
  let before = item
  const failed = await backlogStep($, loop, read => {
    const now = (read ?? held).items.find(each => each.id === item.id)
    before = now ?? item
    const again = now === undefined ? { why: 'unknown-id', text: `no item ${item.id} in the backlog of ${nameOf(loop)}` }
      : now.status === 'answered' ? answerChecks(now, answer) : null
    if (again !== null && 'why' in again) {
      late = { refusal: again, open: (read ?? held).items.filter(each => each.status === 'open') }
      return undefined
    }
    step = answered(read ?? held, item.id, answer, at, via)
    return step.backlog
  })
  if (failed !== undefined) return { failed: errorText(failed) }
  if (late !== null) return { late }
  await fieldsLeft($, item.id)
  const made = await madeRow($, loop, answerMade(item, answer, from, words)).catch(noted($, 'the decision row was not written'))
  const decision = made === undefined ? null : { text: made.decision, status: made.was }
  const rows = await unparkedRows($, loop, step.backlog.items, at)
  const follows = step.followUp === null ? [] : await followsOf($, loop, step.followUp.used)
  await log($, { event: 'item-answered', id: item.id, kind: item.kind, via, from, unparked: rows.unparked, ...(follows.length === 0 ? {} : { follows }) })
  // The band's newest change, this answer's, carries the notice for In Focus's ◆ row; the line carries no answer words.
  // An answer in the operator's own words carries them there for the footer (docs/SPEC.md L-209), one of the item's
  // options marked so.
  // A credential's or a qa item's done or skip (the tool's, when asked) is its kind's own word, not the operator's words.
  if (who !== undefined) {
    const shown = { text: answer, option: (item.options ?? []).includes(answer) || item.kind === 'credential' || item.kind === 'qa', who }
    await update($, bandChange, now => (now !== null && now.event === 'item-answered' && now.id === item.id ? { ...now, words: shown } : now))
  }
  const chosen = step.followUp?.chosen
  if (follows.length > 0 && chosen !== undefined) {
    await update($, bandChange, now => (now !== null && now.event === 'item-answered' && now.id === item.id ? { ...now, follow: { phases: follows, chosen } } : now))
  }
  return { followUp: step.followUp, follows, ...rows, before, answeredAt: at, decision }
}

// The phases whose checks an answer's follow-up changes (DECISIONS 2026-10-26: the checker follows the operator's answer,
// and ATE says so once; the stuck audit's option (d), as a notice only): each phase not yet done, by the record's status,
// whose block names the work's used value (`namesUsed`). A started phase is read by its frozen snapshot, a phase not
// started by its block in the plan as it is now (`snapshotOf`); a block that cannot be read names nothing, and a record
// that cannot be read, no phase. In ascending order.
async function followsOf($: EngineInterface, loop: LoopState, used: string): Promise<number[]> {
  let record: RunRecord
  try {
    record = await recordFor($, loop)
  } catch (error) {
    noted($, 'the record could not be read for the notice')(error)
    return []
  }
  const at = await isoNow($)
  const named: number[] = []
  for (const phase of record.phases) {
    if (phase.status === 'done') continue
    const snapshot = phase.snapshot ?? (await snapshotOf($, record, phase.n, at).catch(() => null))
    if (snapshot !== null && typeof snapshot !== 'string' && snapshot.block !== undefined && namesUsed(snapshot.block, used)) named.push(phase.n)
  }
  return named.sort((a, b) => a - b)
}

// The quiet timer's sweep (design note 4, section F; docs/SPEC.md L-186): in the session that holds the armed run, every
// open choice whose time came is settled on its recommendation in one backlog write (its render with it), then each has
// its MADE row and one `item-settled` line. It runs at a proposal's timer, at every main-loop turn end before the loop is
// read, at `session.start` and on the minute tick (section I); a run held by another session, or none, settles nothing.
// Sweeps go one at a time in the process (L-189): one that comes while another runs waits for it, then runs, so it
// reads what the other wrote, and a choice is settled once, with one row.
let sweeps: Promise<void> = Promise.resolve()
function settleDue($: EngineInterface, lapse?: { seen: LapseSeen | null }): Promise<void> {
  const sweep = sweeps.then(() => sweptDue($, lapse))
  sweeps = sweep.catch(() => undefined)
  return sweep
}
async function sweptDue($: EngineInterface, lapse?: { seen: LapseSeen | null }): Promise<void> {
  let loop = await load($)
  // The minute tick's takeover first (C18, `takenOnTick`), on this sweep's own read, so a session that holds the run
  // reads the stored run no more often; after a take, the held steps go as at a restart and what came due settles here.
  if (lapse !== undefined && loop !== null && (await takenOnTick($, lapse, loop))) {
    void heldAtStart($, true).catch(noted($, 'a held start failed'))
    loop = await load($)
  }
  // A `/resume` away (C23, "Stays put"): this process's mark reads as held, so a choice that falls due settles at its time
  // and the step it starts is held for the run's own conversation; the run's own id back sends a held step (`heldSent`).
  const lease = await leaseOf($)
  const away = loop !== null && awayFrom(loop, lease)
  // A second session (C51): the minute tick draws the holder's words again from the stored run, so the last beat's age is
  // within a minute, and the words go once the lease lapses or the run moves.
  const named = loop !== null && holderOf(loop, lease, await $.clock.now()) !== null
  if (lapse !== undefined && (named || ((await read($, view))?.holder ?? null) !== null)) await redraw($).catch(noted($, 'redraw failed'))
  if (loop === null || !loop.armed || !(away || holdsLease(loop, lease))) return
  if (!away) await heldSent($, loop)
  // The band and the status line say where the run is (C23): the minute tick draws them again where an away began or ended
  // since the last draw.
  if (lapse !== undefined && away !== (typeof (await read($, view))?.away === 'string')) await redraw($).catch(noted($, 'redraw failed'))
  // A kick no turn has started for 5 minutes is told once (S13i-2, C38; `kickLost`).
  if (lapse !== undefined && loop.halted === null) await kickLost($, loop).catch(noted($, 'a lost kick could not be told'))
  // An agent of the run with no step for Wake if idle for is told once (S13v, C39; `quietTold`).
  if (lapse !== undefined && loop.halted === null) await quietTold($, loop).catch(noted($, 'a quiet agent could not be told'))
  // A checker with no sign of life for an hour is told once and replaced once, or its claim fails (S13w, C37; `checkerOverdue`).
  if (lapse !== undefined && loop.halted === null) await checkerOverdue($, loop).catch(noted($, 'an overdue checker could not be told'))
  // A turn end whose decision threw is decided again (S13aa, C61; `owedDecided`), and where one was owed the tick ends
  // here: nothing below acts on this read, or drives the run, before that turn's course is set.
  if (lapse !== undefined && !away && (await owedDecided($, loop))) return
  // An answered item frees its phase (S13y, C63; `answeredSwept`): a phase parked only on closed items is unparked, and a
  // wait with nothing left to wait on ends.
  if (lapse !== undefined && !away) await answeredSwept($, loop).catch(noted($, 'the sweep failed'))
  // The minute tick reads the stored wake against the clock (C25), so a wake whose timer came late or never (a sleep) goes
  // on; its take (`wakeTaken`) lets one of the tick and the timer wake the run.
  const wake = loop.wake ?? null
  if (lapse !== undefined && wake !== null && wake.at <= (await $.clock.now())) await wakeTaken($, wake.at).catch(noted($, 'a stall wake failed'))
  // So does a usage wait's end (C29), taken as its timer takes it (`usageTaken`).
  const usage = loop.usage ?? null
  if (lapse !== undefined && usage !== null && usage.until <= (await $.clock.now())) await usageTaken($, usage.until, loop.epoch, true).catch(noted($, 'a usage resume failed'))
  // And a due compaction no turn's end has run (C34, C79; `compactTaken`).
  if (lapse !== undefined && (loop.compactDue ?? null) !== null) await compactTaken($, loop).catch(noted($, 'a due compaction failed'))
  const held = await backlogFor($, loop)
  if (held === null) return
  const now = await $.clock.now()
  let due = dueChoices(held.items, now)
  if (due.length === 0) return
  const at = await isoNow($)
  const failed = await backlogStep($, loop, read => {
    due = dueChoices((read ?? held).items, now)
    return due.length === 0 ? undefined : settled(read ?? held, due.map(item => item.id), at)
  })
  if (failed !== undefined) throw failed
  for (const item of due) await fieldsLeft($, item.id)
  for (const item of due) {
    await madeRow($, loop, timerMade(item)).catch(noted($, 'the decision row was not written'))
    await log($, { event: 'item-settled', id: item.id, by: 'timer' })
  }
}

// The open questions' auto-answer times, moved with Auto-answer after by Claude's tool or its undo (DECISIONS 2026-10-26,
// Settings Q2, and 2026-10-27; docs/SPEC.md L-211): each open item with a time (only a choice of an approved category has
// one) moves to its proposal plus `minutes`, but never earlier than FOOTER_MS from now, so none is answered while the
// change's [ Undo ] shows. One backlog write, on the sweeps' queue so no sweep writes between its read and its write, and
// none where nothing moved; then each moved item's own clock, as a proposal sets one (`backlogCall`). A failure is thrown.
function timesMoved($: EngineInterface, loop: LoopState, minutes: number): Promise<void> {
  const moving = sweeps.then(async () => {
    const held = await backlogFor($, loop)
    if (held === null) return
    const now = await $.clock.now()
    const moved: string[] = []
    const retimed = (item: BacklogItem) => {
      if (item.status !== 'open' || item.settlesAt === undefined) return item
      const settlesAt = new Date(Math.max(Date.parse(item.proposedAt) + minutes * 60_000, now + FOOTER_MS)).toISOString()
      if (settlesAt === item.settlesAt) return item
      moved.push(item.id)
      return { ...item, settlesAt }
    }
    let items = held.items.map(retimed)
    if (moved.length === 0) return
    const failed = await backlogStep($, loop, read => {
      moved.length = 0
      items = (read ?? held).items.map(retimed)
      return moved.length === 0 ? undefined : { ...(read ?? held), items }
    })
    if (failed !== undefined) throw failed
    for (const item of items) {
      if (moved.includes(item.id)) $.clock.after(Math.max(0, Date.parse(item.settlesAt as string) - now) + 500, () => settleDue($).catch(noted($, 'a settlement failed')))
    }
  })
  sweeps = moving.catch(() => undefined)
  return moving
}

// The rows an answer unparks (`unparkedBy`), written as the record is, after the ledger's edit check (docs/SPEC.md L-119):
// a halt or a ⏸️ is not this write's. A record that cannot be read or written is one `record-unwritten` line, and none.
async function unparkedRows($: EngineInterface, loop: LoopState, items: BacklogItem[], at: string): Promise<{ unparked: number[]; next: number | null }> {
  const none = { unparked: [], next: null }
  // A switch since the run's last turn halts first, and nothing is read or written on the branch now out (C50).
  if (await branchOut($, loop)) return none
  try {
    const record = await recordFor($, loop)
    const after = unparkedBy(record, items, at)
    const unparked = after.phases.filter((phase, k) => phase.status !== record.phases[k]?.status).map(phase => phase.n)
    if (unparked.length === 0) return none
    await ledgerChecked($, loop).catch(noted($, 'the ledger check at an answer failed'))
    const step = await recorded($, after, now => (now !== null && now.epoch === loop.epoch ? now : undefined))
    if (step.failed !== undefined) await log($, { event: 'record-unwritten', reason: errorText(step.failed) })
    if (!step.changed) return none
    await parksKept($, loop)
    const next = schedule(after, items)
    return { unparked, next: next.kind === 'run' && unparked.includes(next.n) ? next.n : null }
  } catch (error) {
    await log($, { event: 'record-unwritten', reason: errorText(error) })
    return none
  }
}

// The minute tick's sweep (S13y, C63's paths 4 to 6; docs/SPEC.md L-245), in the session that holds the run, with nothing
// running, no kick pending and no step held (a held start goes at its own time, a held kick by `heldSent`): it reads the
// record and the backlog once each. A row parked only on closed items is unparked (`unparkedBy`, as an answer's step
// unparks it), written once with one `sweep-unparked` line, on a halted run too, whose halt stays. A run not halted whose
// wait has nothing left to wait on (the scheduler names a phase or the end) ends it as an answer's go ends it
// (`answerKick`, given no rows, so it never clears a halt); a wait still held, or with nothing runnable, stays as it is.
// A refused read or write changes nothing, with one `sweep-failed` line per fault and run; the next tick tries again.
const sweepFailed = atom({ plugin: 'ate', key: 'sweepFailed' } as const, [] as string[])
const owedSent = atom({ plugin: 'ate', key: 'owedSent' } as const, [] as string[])
async function answeredSwept($: EngineInterface, loop: LoopState): Promise<void> {
  if ((loop.heldStart ?? null) !== null || (loop.heldStep ?? null) !== null || (await read($, heldKept)).length > 0) return
  if ((await kickBarred($)) !== null) return
  if (await branchOut($, loop)) return
  const folder = await messagesFolder($, loop)
  if (!(await $.fs.exists(`${folder.path}/${recordName(nameOf(loop))}`))) return
  let record: RunRecord
  let items: BacklogItem[]
  try {
    record = await recordFor($, loop)
    items = await itemsFor($, loop)
    const after = unparkedBy(record, items, await isoNow($))
    const unparked = after.phases.filter((phase, k) => phase.status !== record.phases[k]?.status).map(phase => phase.n)
    if (unparked.length > 0) {
      await ledgerChecked($, loop).catch(noted($, 'the ledger check at the sweep failed'))
      const step = await recorded($, after, now => (now !== null && now.epoch === loop.epoch ? now : undefined))
      if (step.failed !== undefined) throw step.failed
      if (!step.changed) return
      await parksKept($, loop)
      const on = [...new Set(record.phases.filter(phase => unparked.includes(phase.n)).flatMap(phase => phase.parkedOn ?? []))]
      await log($, { event: 'sweep-unparked', rows: unparked, items: on })
      record = after
    }
  } catch (error) {
    const fault = `${loop.epoch ?? ''} ${errorText(error)}`
    if ((await read($, sweepFailed)).includes(fault)) return
    await update($, sweepFailed, told => [...told, fault])
    await log($, { event: 'sweep-failed', reason: errorText(error) })
    return
  }
  // A go whose first write landed and whose kick never went (S13z, C63's paths 1, 3 and 7; docs/SPEC.md L-246): its mark,
  // a minute old, on a run not halted and not waiting, with nothing else to send it (a kept kick, a stored wake, a usage
  // wait), is kicked once as Clear halt kicks (`clearedKick`). A mark whose kick this process sent is not sent again
  // (`owedSent`), even where its take was refused; one whose kick is skipped stays for the next tick.
  const owed = loop.goOwed ?? null
  if (owed !== null && loop.halted === null && typeof loop.waiting !== 'string' && (loop.pending ?? null) === null
    && (loop.keptKick ?? null) === null && (loop.wake ?? null) === null && (loop.usage ?? null) === null
    && (await $.clock.now()) - owed.at >= 60_000) {
    const key = `${loop.epoch ?? ''} ${owed.at}`
    if ((await read($, owedSent)).includes(key)) return
    const kickoff = await clearedKick($, owed.via, '', true, false, undefined, owed.on)
    if (kickoff === null) return
    await update($, owedSent, sent => [...sent, key])
    sendKick($, kickoff)
    return
  }
  if (loop.halted !== null || typeof loop.waiting !== 'string') return
  const next = schedule(record, items)
  if (next.kind !== 'run' && next.kind !== 'complete') return
  const { ended } = await answerKick($, [], 'sweep')
  // The done page's hold ended (Phase 17 fix turn T8b; `doneOwed`): the session is told the run is complete; and so where
  // the sweep ended a wait whose items were answered outside this process's answer step (Phase 18 fix turn Q; validator
  // 100's weaker point, DECISIONS 812).
  if (ended?.complete === true) {
    const why = doneHeldOf(loop) ? 'the done page is on record' : 'every item the run waited on is answered'
    await barredSend($, { prompt: `ATE: ${why}, so the run is complete. ${await standingLine($)}${COMPLETE_LINE}.` }, 'complete-line')
  }
}

// A turn's end as its decision reads it (S13aa, C61): the hook's event, or an owed turn the minute tick decides again,
// with the claim through ATE's tool it carries (C35, `claimBack`).
type TurnEnd = { turnId: string; agentId?: string; reason: string; answer: string; claim?: Claim | null }
// An owed turn (docs/SPEC.md L-247): its end, the stored run's count and arming as its read found them (null where that
// read threw), its first throw's time, its throws in a row and the last one's words, and the claim its end took that
// could not go back on the stored run (C35). One an agent, the main turn's too.
type OwedTurn = TurnEnd & { turns: number | null; epoch: number | null; at: number; throws: number; fault: string }
const owedTurns = atom({ plugin: 'ate', key: 'owedTurns' } as const, [] as OwedTurn[])
const undecidedTold = atom({ plugin: 'ate', key: 'undecidedTold' } as const, [] as string[])
const THROWS_TO_HALT = 3

// A turn's decision threw: the turn is kept owed in this process alone (the store is what refused, and a restart's take
// kicks the phase itself), its count and arming kept from the first read that found them. Its `turn-undecided` line waits
// for a timer, since the line's own write reads the stored run, as a failed hook's line waits (`later`).
async function turnOwed($: EngineInterface, e: TurnEnd, owed: OwedTurn | null, found: LoopState | null | undefined, error: unknown) {
  const kept: OwedTurn = {
    turnId: e.turnId, ...(e.agentId !== undefined ? { agentId: e.agentId } : {}), reason: e.reason, answer: e.answer,
    turns: owed?.turns ?? (found === undefined ? null : found?.turns ?? 0),
    epoch: owed?.epoch ?? (found === undefined ? null : found?.epoch ?? null),
    at: owed?.at ?? (await $.clock.now()), throws: (owed?.throws ?? 0) + 1, fault: errorText(error), claim: e.claim ?? null,
  }
  await update($, owedTurns, held => [...held.filter(turn => turn.agentId !== kept.agentId), kept])
  $.clock.after(0, () => void turnUndecided($, kept).catch(noted($, 'a turn left undecided could not be told')))
}

// Its line, once per fault and run (`<epoch> <fault>`, as the sweep tells its faults): the turn, its agent and the fault.
async function turnUndecided($: EngineInterface, turn: OwedTurn) {
  const fault = `${turn.epoch ?? ''} ${turn.fault}`
  if ((await read($, undecidedTold)).includes(fault)) return
  await log($, { event: 'turn-undecided', turn: turn.turnId, ...(turn.agentId !== undefined ? { agentId: turn.agentId } : {}), reason: turn.fault, throws: turn.throws })
  await update($, undecidedTold, told => [...told, fault])
}

// An owed turn goes, with one line: an owed main turn where a main turn starts or ends (its course is that turn's now),
// and every owed turn at a take of the run, whose kick drives the phase itself.
async function owedGone($: EngineInterface, why: string, main: boolean) {
  const gone = (await read($, owedTurns)).filter(turn => !main || turn.agentId === undefined)
  if (gone.length === 0) return
  // A claim an owed turn carries goes back on the stored run first, where `claimBack`'s rule lets it (C35), so the end that
  // takes the turn's place reads it; one refused again goes with the turn.
  for (const turn of gone as OwedTurn[]) {
    if (turn.claim) await claimBack($, turn.claim, turn).catch(noted($, 'a carried claim could not be put back'))
  }
  await update($, owedTurns, held => held.filter(turn => !gone.some(other => other.agentId === turn.agentId)))
  for (const turn of gone) await turnDropped($, turn, why)
}
async function turnDropped($: EngineInterface, turn: OwedTurn, why: string) {
  await log($, { event: 'turn-undecided-dropped', turn: turn.turnId, ...(turn.agentId !== undefined ? { agentId: turn.agentId } : {}), why })
}

// Why an owed turn is not decided on the minute tick's read: another arming; a main turn whose count moved (a write of its
// decision landed, so a second decision could double a kick or a count); a checker no longer pending.
function owedMoved(loop: LoopState, turn: OwedTurn): string | null {
  if (turn.epoch !== null && loop.epoch !== turn.epoch) return 'another arming'
  if (turn.agentId !== undefined) return loop.pending?.agentId === turn.agentId ? null : 'its checker is no longer pending'
  return turn.turns !== null && (loop.turns ?? 0) !== turn.turns ? 'its decision landed' : null
}

// The minute tick decides each owed turn again (C61; docs/SPEC.md L-247), on `sweptDue`'s read, in the session that holds
// the run: a turn that moved is dropped; at the third throw in a row the run halts in `turnFailed`'s words (`turnUnacted`),
// and a halt whose write is refused stays owed for the next tick. True where a turn was owed, so the tick ends there.
async function owedDecided($: EngineInterface, loop: LoopState): Promise<boolean> {
  const owed = await read($, owedTurns)
  if (owed.length === 0) return false
  for (const turn of owed) {
    const moved = owedMoved(loop, turn)
    if (moved !== null || turn.throws < THROWS_TO_HALT) await update($, owedTurns, held => held.filter(other => other.agentId !== turn.agentId))
    if (moved !== null) await turnDropped($, turn, moved)
    else if (turn.throws < THROWS_TO_HALT) await turnDecided($, turn, turn)
    const left = (await read($, owedTurns)).find(other => other.agentId === turn.agentId)
    if (moved === null && left !== undefined && left.throws >= THROWS_TO_HALT) await owedHalted($, left)
  }
  return true
}
async function owedHalted($: EngineInterface, turn: OwedTurn) {
  try {
    const stored = await load($)
    if (stored !== null && stored.armed && stored.halted === null) {
      // A claim the owed turn carries (C35) is kept in the halt's own write, where the run holds none, for Clear halt
      // (`claimKept`).
      const carried = turn.claim ?? null
      const kept = carried !== null && (stored.claimed ?? null) === null ? { claimed: carried } : {}
      await act($, stored, { kind: 'halt', reason: turnUnacted({ kind: 'throw', message: turn.fault } as HookFailure), banner: null }, { pending: null, ...kept })
    }
    await update($, owedTurns, held => held.filter(other => other.agentId !== turn.agentId))
  } catch (error) {
    await turnOwed($, turn, turn, undefined, error)
  }
}

// A claim through ATE's tool that a main turn's end held off the stored run, and whose decision threw before its write
// landed (C35, C61), goes back on the run in one write: only where the run is still the arming and the count that end read
// (no write of its decision landed, as `owedMoved` reads it), the claim's phase is the run's, no checker is out or due,
// and no claim stands. So a claim decided is never put back. A refused write rejects; the owed turn then carries it.
// Clear halt's decision moves no count (`claimKept`): with no checker, it goes back only where the run is still as the
// clear left it (`still`: not halted, no wait), since that decision's write is the next phase, the end, a wait or a halt.
async function claimBack($: EngineInterface, claim: Claim, read: { epoch?: number | null; turns?: number | null }, still = false) {
  await change($, now => (now !== null && now.armed && (now.epoch ?? null) === (read.epoch ?? null) && now.baseline === claim.phase
    && (now.turns ?? 0) === (read.turns ?? 0) && now.pending === null && now.checkerDue !== true && (now.usage?.checker ?? null) === null
    && (now.claimed ?? null) === null && (!still || (now.halted === null && typeof now.waiting !== 'string')) ? { ...now, claimed: claim } : undefined))
}

// The main loop's claim through ATE's tool (C15; docs/SPEC.md L-267) is taken off the run by the first main turn's end
// after it that is decided, by one write just before its decision, or by Clear halt (`claimKept`); an end that decides
// nothing leaves it on the run (C35). It stands for the decision only where its phase is still the run's and its
// attempt the record's, and one stored before a restart is taken as one stored since. A main turn's end in a session
// that does not hold the run's lease, which the lease's check passes over, takes nothing: it stays for the holder's end.
async function claimTaken($: EngineInterface, state: LoopState | null): Promise<Claim | null> {
  if (state === null || (state.claimed ?? null) === null) return null
  if (state.owner !== undefined && state.owner !== null && !holdsLease(state, await leaseOf($))) return null
  const step = await change($, now => (now !== null && (now.claimed ?? null) !== null ? { ...now, claimed: null } : undefined))
  const claim = step.changed ? step.before?.claimed ?? null : null
  if (claim === null || claim.phase !== state.baseline) return null
  const attempt = (await recordFor($, state).catch(() => null))?.phases.find(each => each.n === claim.phase)?.attempts ?? null
  return attempt === claim.attempt ? claim : null
}
// Whether the run holds a claim `claimTaken` would take (its phase the run's, its attempt the record's), read with no write.
async function claimStands($: EngineInterface, state: LoopState): Promise<boolean> {
  const claim = state.claimed ?? null
  if (claim === null || claim.phase !== state.baseline) return false
  return ((await recordFor($, state).catch(() => null))?.phases.find(each => each.n === claim.phase)?.attempts ?? null) === claim.attempt
}

// The turn's decision (S13aa, C61; docs/SPEC.md L-247), from the loop's read to its act, the checker's part included:
// the `turn.complete` hook's, and the minute tick's for an owed turn (`owedDecided`). A throw in it halts nothing: the
// turn is kept owed in this process (`turnOwed`), told once per fault and run, and decided again at the next tick. A
// claim through ATE's tool it held off the stored run goes back on it, or with the owed turn (C35, `claimBack`).
async function turnDecided($: EngineInterface, e: TurnEnd, owed: OwedTurn | null = null): Promise<void> {
  let found: LoopState | null | undefined
  let taken = owed?.claim ?? null
  try {
    // An owed turn's claim goes back on the stored run first, so every end below reads it as a stored claim; a refused
    // write throws, and the turn stays owed with it.
    if (taken !== null) {
      await claimBack($, taken, owed ?? {})
      taken = null
    }
    const state = await load($)
    found = state
    // The setup skill's turn ended with no rows call: the fixed rows alone are taken.
    if (e.agentId === undefined) await setupTurnEnded($, e.turnId)
    // The status line's commit count is read at every main turn's end; with no run shown, the line is drawn again in
    // full, since the turn may have written a plan (`/ate plan`).
    if (e.agentId === undefined) {
      await commitsRead($, true).catch(noted($, 'the commit count could not be read'))
      if (!runShown(state)) await redraw($, true).catch(noted($, 'redraw failed'))
    }
    if (e.agentId !== undefined) {
      if (state === null || state.pending === null || state.pending.agentId !== e.agentId) return
      if (e.reason === 'error') {
        await checkerErred($, state, state.pending)
        return
      }
      // The final re-check's end is its own handler's, never a phase's verdict (DECISIONS 885 (6)).
      if (state.pending.recheck !== undefined) {
        await recheckAnswered($, state, state.pending, e.answer)
        return
      }
      const verdict = verdictOf(e.answer)
      const pending = state.pending
      const excerpt = redact(e.answer).slice(-EXCERPT_CAP)
      await log($, { event: 'validator-verdict', agentId: e.agentId, verdict, phase: pending.index, attempt: pending.attempt ?? null, excerpt })
      // A switch since the run's last turn halts before the verdict is read for the run (C50).
      if (await branchOut($, state)) return
      // The ledger is checked at every verdict, and the checker's report is written by the add-on (design note 2, item 3).
      await ledgerChecked($, state).catch(noted($, 'the ledger check at a verdict failed'))
      const evidence = await reportWritten($, state, pending, verdict, e.answer)
      const kept: PhaseVerdict = {
        attempt: pending.attempt ?? 1, agentId: e.agentId, model: pending.model ?? null, verdict, at: await isoNow($), evidence, excerpt,
      }
      // Every verdict moves the run (a pass, a re-check, a FAIL's re-kick), so each is read against the governance compare.
      if (await tripped($, state)) return
      if (verdict === 'PASS') {
        await passed($, state, { pending: null }, state.lastBanner, kept)
      } else if (verdict === null && pending.retried !== true && typeof pending.index === 'number') {
        // A reply with no verdict gets one more checker on the same claim; a second such reply counts as a FAIL.
        const record = await recordFor($, state).catch(() => null)
        // The one more checker is due from this write (S10p, finding 2), its mark with it (`dueRetried`, C06), so whichever
        // session spawns it keeps the retry. A checker that answered ends the API errors' row (C32).
        const write = (now: LoopState | null) => (sameRun(now, state) ? { ...(({ apiErrors: _errors, ...rest }) => rest)(now), pending: null, checkerDue: true } : undefined)
        const marked = (now: LoopState | null) => {
          const next = write(now)
          return next === undefined ? undefined : { ...next, dueRetried: true as const }
        }
        const step = record === null ? await change($, marked) : await recorded($, verdictKept(record, pending.index, kept), marked)
        const held = step.after
        // A record that could not be written halts the run, naming it, as a pass's does (Phase 22, L1-1).
        if (step.failed !== undefined) await unwritten($, state, step.failed, { pending: null })
        else if (!step.changed || held === null) await dropped($, 'recheck')
        else $.clock.after(500, () => spawnValidator($, held, pending.index, true))
      } else if (typeof pending.index === 'number') {
        await failedClaim($, state, kept, verdict === null ? 'the checker gave no verdict twice' : excerpt)
      } else {
        await act($, state, { kind: 'halt', reason: verdict === 'FAIL' ? 'validator FAIL' : 'validator gave no verdict', banner: null }, { pending: null })
      }
      return
    }
    // A main turn that ends during a checker's wait (C32) is not decided, as one that ends while a checker is pending, but
    // for a ⏸️ or a 🛑 that ends it while the checker is out: that stop is decided, and the checker's verdict is then read
    // at the halt (`passed`'s `atHalt`; Phase 22, polish 41). So is one during the checker's wait (Phase 22, C-2): the halt
    // keeps the wait (`act`), and its checker goes once the halt is lifted (`usageTaken`, `clearedKick`).
    const stopped = e.reason !== 'aborted' && e.reason !== 'refusal' && e.reason !== 'error'
      && ['⏸️ APPROVAL STOP', '🛑 BLOCKED STOP'].includes(detectBanner(e.answer) ?? '')
    if (state === null || !state.armed || (state.pending !== null && !stopped) || ((state.usage?.checker ?? null) !== null && !stopped)) return
    // A main turn that ends while the run act's kickoff is held (the act's own turn, Phase 17 slice E) is no run's turn:
    // the run has not started, so no banner is asked, no halt is written and no wake is set.
    if (state.heldStart?.kind === 'run') return
    // A turn that ends while the run is halted on a 🔵 is decided (BUG-001; design note 2, item 8), and so is one that
    // ends while it waits on the operator (design note 4, section E(4)). At a halt for no banner, a turn that ended with
    // its answer, and a banner or an agent of the run out, is decided as a running run's, the halt cleared in its
    // decision's write (C77; docs/SPEC.md L-266); at any other halt, as at a ⏸️, a turn's end is logged and named in the
    // box, and the halt stays (`haltedEnd`).
    const onHandoff = (state.halted !== null && state.gate !== 'approval' && state.lastBanner === '🔵 HANDOFF STOP')
      || (state.halted === null && typeof state.waiting === 'string')
    // The Escape beat (change 7): the main turn after the interrupt is the operator's message, and its end ends the beat.
    const afterEscape = e.reason !== 'aborted' && state.halted === null && escaped(await read($, escapeBeat), state)
    if (e.reason !== 'aborted') await update($, escapeBeat, () => null)
    const out = await agentOut($)
    const picked = state.halted === NO_BANNER && e.reason !== 'aborted' && e.reason !== 'refusal' && e.reason !== 'error'
      && (detectBanner(e.answer) !== null || out !== undefined)
    if (state.halted !== null && !onHandoff && !picked) return haltedEnd($, state, e)
    // Another live session holds the lease for this project: its turns, not ours, drive the loop. Held by the id read now
    // and this process's mark: a second process on the lease's id passes its turns over too (C24). A `/resume` away's
    // first passed turn is told (C23, `awayPassed`).
    if (state.owner !== undefined && state.owner !== null) await awayPassed($, state)
    if (state.owner !== undefined && state.owner !== null && !holdsLease(state, await leaseOf($))) return
    // The root this session holds its run under, where none is held yet (a run armed before C73's build); a move was
    // halted before this turn's end read anything (`rootMoved`).
    const here = await $.session.root()
    await update($, runRoot, held => (held === '' ? here : held))
    // A switch inside this turn is the run's own, and is followed before the tripwire (C50; docs/SPEC.md L-251).
    await branchFollowed($, state)
    if (await tripped($, state)) return
    // Every main-loop turn counts (a ⏳ wait's stall wake goes only if none came after it); the answer's tail
    // goes with a halt, as its excerpt.
    // A turn that ends before a usage wait's reset moves the wait's turns to its own (C29), so only a main turn ended at or
    // after the reset (the host's own continue) skips the reset's kick; a write that changes the run's course drops both.
    const usageHeld = state.usage ?? null
    const turnsNow = (state.turns ?? 0) + 1
    const usageMoved = usageHeld !== null && (await $.clock.now()) < usageHeld.until - RESUME_MARGIN_MS
      ? { usage: { ...usageHeld, turns: turnsNow } } : {}
    const counted = { turns: turnsNow, lastAnswer: redact(e.answer).slice(-4000), ...usageMoved }
    // A compaction deferred to another turn's end is that turn's to run (`deferCompaction`).
    const due = state.compactDue ?? null
    const seen = { ...state, ...counted, compactDue: due !== null && due.turn === e.turnId ? due : null }
    if (await depsTripped($, state, counted)) return
    // At a 🔵's halt only a turn that ended with its answer is decided, and no budget is read: an interrupted, refused or
    // failed one leaves the halt as it is.
    // While the run waits on the operator, the budget is read (Phase 17 fix turn T8; DECISIONS 805 (A) (2)): a ⏳ past it is
    // a context refresh (`haltedTurn`); a failed read takes the tokens as 0.
    if (onHandoff) {
      const tokens = state.halted === null ? await $.session.usage().then(usage => usage.context.tokens ?? 0, () => 0) : 0
      if (e.reason !== 'aborted' && e.reason !== 'refusal' && e.reason !== 'error') await haltedTurn($, state, decide(e.answer, seen, tokens), counted)
      else if (state.halted === null) await log($, { event: 'turn-while-waiting', phase: state.baseline, reason: e.reason })
      return
    }

    // An interrupted turn (Escape, or Ctrl+X Ctrl+S) no longer halts the run (change 7; docs/SPEC.md L-21): it is counted,
    // `turn-interrupted` is logged, and the Escape beat holds until the next main turn ends or the add-on kicks. With no
    // message after it, the stall wake comes as for any idle session.
    if (e.reason === 'aborted') {
      // Its wake is kept on the stored run, marked an Escape's (C12): a reload arms it again (`wakeTaken`).
      const abortedAt = await $.clock.now()
      const step = await change($, now => {
        if (!sameRun(now, state)) return undefined
        const minutes = now.stallMinutes ?? STALL_MINUTES
        return { ...now, ...counted, wake: { at: abortedAt + minutes * 60_000, minutes, turns: counted.turns, escape: true as const } }
      })
      const after = step.after
      const wake = after?.wake ?? null
      if (!step.changed || after === null || wake === null) {
        await dropped($, 'turn-interrupted')
        return
      }
      await update($, escapeBeat, () => ({ epoch: after.epoch, baseline: after.baseline }))
      await log($, { event: 'turn-interrupted', phase: after.baseline })
      await redraw($)
      $.clock.after(wake.minutes * 60_000, () => wakeTaken($, wake.at))
      return
    }
    if (e.reason === 'refusal') {
      await act($, state, { kind: 'halt', reason: 'model refusal', banner: null }, counted)
      return
    }
    if (e.reason === 'error') {
      // Limits that cannot be read are no reset to wait for: the turn waits as an API error (docs/SPEC.md L-35).
      let reset: number | null = null
      let context: { tokens?: number | null; percent?: number | null } | null = null
      try {
        const usage = await $.session.usage()
        reset = resumeAt(usage.rateLimits)
        context = usage.context
      } catch (error) {
        noted($, 'usage read failed; no reset to wait for')(error)
      }
      // With no reset and the context at or past the slice budget, the turn met the context limit: a context refresh, and
      // a second in a row after it halts naming the context (C33; docs/SPEC.md L-256).
      const limited = reset === null ? limitEnd(state, context?.tokens, context?.percent) : null
      if (limited !== null) {
        await act($, state, limited, counted)
        return
      }
      // With no reset, an API error's wait (C31): the next of `API_ERROR_WAITS` for the errors in a row, counted on the run;
      // past the last, the run halts, naming the count and the waits.
      const waitAt = await $.clock.now()
      const errors = state.apiErrors ?? 0
      const wait = reset === null ? apiErrorWait(errors) : Math.max(0, reset - waitAt) + RESUME_MARGIN_MS
      // The wait is kept on the stored run (C29). A wait already due for this arming and phase is decided on the stored
      // run in this write: it keeps its end, its mark and its count, its kick covers this turn too, and none is added; its
      // turns are this turn's, so an error turn never skips its kick.
      const dueOf = (run: LoopState | null) => (run?.usage !== undefined && run.usage !== null && waitAt < run.usage.until ? run.usage : null)
      if (wait === null && dueOf(state) === null) {
        await act($, state, { kind: 'halt', reason: API_ERROR_HALT, banner: null }, counted)
        return
      }
      const until = waitAt + (wait ?? 0)
      const step = await change($, now => {
        if (!sameRun(now, state)) return undefined
        const held = dueOf(now)
        if (held !== null) return { ...unmarked({ ...now, ...counted }), usage: { ...held, turns: counted.turns }, ...(now.apiErrors === undefined ? {} : { apiErrors: now.apiErrors }) }
        if (wait === null) return undefined
        return reset === null
          ? { ...unmarked({ ...now, ...counted }), usage: { until, turns: counted.turns, error: true as const }, apiErrors: errors + 1 }
          : { ...unmarked({ ...now, ...counted }), usage: { until, turns: counted.turns } }
      })
      const waiting = step.after
      if (!step.changed || waiting === null) {
        await dropped($, 'rate-limit-wait')
        return
      }
      const due = dueOf(step.before)
      if (due !== null) {
        const left = due.until - (await $.clock.now())
        await log($, { event: 'rate-limit-wait-pending', resumeInMs: left })
        // The wait line is the status line in its limit wait state (v6-build-plan §2).
        await redraw($).catch(noted($, 'redraw failed'))
        return
      }
      if (reset === null) await log($, { event: 'api-error-wait', resumeInMs: wait, count: errors + 1 })
      else await log($, { event: 'rate-limit-wait', resumeInMs: wait })
      await redraw($).catch(noted($, 'redraw failed'))
      $.clock.after(until - waitAt, () => usageTaken($, until, waiting.epoch))
      return
    }

    // The operator's message after an interrupt is not judged by the watchdog (change 7; docs/SPEC.md L-19, L-21): with a
    // banner it decides as usual; with none, the same phase is kicked again, its cause "after your message" (L-106). A kick
    // the host refused (C78) is due whatever banner the message's turn ends on: the session that answered never saw that
    // kick, so its banner does not set the run's course; the kept kick goes in place of the decision, and no ⏳ wake stands.
    // A claim through ATE's tool that the end would take (`claimStands`; S14l's D3.0: the message's turn took it) shows the
    // session saw the run: the end is decided below, and the decision's own write drops the kept kick (`unmarked`).
    const claimDue = afterEscape && (state.keptKick ?? null) !== null && (await claimStands($, state))
    if (afterEscape && !claimDue && (detectBanner(e.answer) === null || (state.keptKick ?? null) !== null)) {
      const step = await change($, now => (sameRun(now, state) ? unmarked({ ...now, ...counted }) : undefined))
      const again = step.after
      if (!step.changed || again === null) {
        await dropped($, 'message-rekick')
        return
      }
      // A skill kick the host refused (C78) is the one due: the write above read it, and it goes once in place of the
      // re-kick or the banner's decision, its args line as refused (`kickKept`), in `kick`'s order (L-94): its mark
      // written, then the run checked as `kick` checks it, nothing awaited between that check and the send, the mark taken
      // back where the check fails, and a skip logged as `kick` logs one (`keptSent`). A `/resume` away holds it for the
      // run's own conversation (C23).
      const keptKick = step.before?.keptKick ?? null
      $.clock.after(500, async () => {
        if (keptKick === null) {
          if (await kick($, again, 'message-rekick', loopCause('after your message'))) await log($, { event: 'message-rekick', index: again.baseline })
          return
        }
        if (!(await heldAway($, again, { kind: 'kept', args: keptKick }))) await keptSent($, again, keptKick)
      })
      return
    }

    // The ledger is checked against the add-on's last render before the decision, which reads the record alone (design
    // note 2, items 1 and 2).
    await ledgerChecked($, state).catch(noted($, 'the ledger check at a turn end failed'))
    // A heading the plan gained mid-run is named, at the turn end alone; the decision is unchanged (C45; docs/SPEC.md L-223).
    await planChecked($, state).catch(noted($, 'the plan check at a turn end failed'))
    // A failed read takes the tokens as 0, so no budget refresh this turn; the turn is still decided (docs/SPEC.md L-64).
    // The same read sets a budget the arm left pending (`budgetSet`).
    let tokens = 0
    let window: unknown = null
    try {
      const { context } = await $.session.usage()
      tokens = context.tokens ?? 0
      window = context.window
    } catch (error) {
      noted($, 'usage read failed; the decision takes the tokens as 0')(error)
    }
    const budgeted = await budgetSet($, state, window)
    // A claim through ATE's tool (C15, C35; docs/SPEC.md L-267) is taken here, where the decision reads it: an end above
    // that decides nothing (at a halt, a tripwire, an Escape, a refusal, an API error, a re-kick after your message)
    // leaves it on the run for the next main turn's end that is decided, or for Clear halt (`claimKept`).
    const claim = await claimTaken($, state)
    taken = claim
    const action = decide(e.answer, { ...seen, budget: budgeted.budget }, tokens, out, claim)
    // A 🟡's or a 🟢's claim with no claim through ATE's tool is gated as the tool's (`bannerRefused`; DECISIONS 846 (D)).
    if (action.kind === 'claim' && action.viaTool !== true && (await bannerRefused($, state, picked ? { ...counted, halted: null, gate: null } : counted, action.banner))) {
      if (picked) await haltCleared($, state, action.banner)
      return
    }
    // A claim through ATE's tool that halts on the re-kick cap is kept on the run, in the halt's own write, for Clear halt
    // (C35, `claimKept`).
    if (claim !== null && action.kind === 'halt' && action.reason === `re-kick cap ${state.cap ?? REKICK_CAP} reached`) Object.assign(counted, { claimed: claim })
    await act($, state, action, picked ? { ...counted, halted: null, gate: null } : counted, undefined, [], e.turnId)
    if (picked) await haltCleared($, state, action.banner)
    // A decision dropped as stale (a halt, a disarm, a re-arm or a checker written since the read) wrote nothing, so the
    // claim goes back on the run where `claimBack`'s rule lets it: every decision here moves the count, so one that landed
    // is refused (C35).
    if (taken !== null) await claimBack($, taken, state)
  } catch (error) {
    // The claim held goes back on the stored run where its decision did not land (`claimBack`); where that write is refused
    // too, the owed turn carries it, for its redo or its halt.
    e = { ...e, claim: taken === null ? null : await claimBack($, taken, found ?? owed ?? {}).then(() => null, () => taken) }
    await turnOwed($, e, owed, found, error)
  }
}

// The run waits on the operator (design note 4, sections E(2) and E(4)): halted on a 🔵, or waiting (waiting on you).
// The one place the plain-message rule reads it, from the stored run or, for the band's field (S10t), from its view.
type Waits = { halted: string | null; gate: 'approval' | null; lastBanner: string | null; waiting?: string | null }
const waitsOnOperator = (loop: Waits) => (loop.halted !== null && loop.gate !== 'approval' && loop.lastBanner === '🔵 HANDOFF STOP')
  || (loop.halted === null && typeof loop.waiting === 'string')

// The item a plain message answers while the band draws (D:227 point 3), so the goal's field says so: `messageAnswer`'s
// rule read from what the add-on kept (`lookItems`), so a redraw reads no file: the one open goal, credential or qa
// item while the run waits on the operator; else none.
async function chatAnswers($: EngineInterface, shown: LoopView | null): Promise<string | null> {
  if (shown === null || !waitsOnOperator(shown)) return null
  const kept = await read($, lookItems)
  const waiting = kept === null || kept.name !== shown.run ? [] : kept.items.filter(item => item.status === 'open' && (WAITING_KINDS as string[]).includes(item.kind))
  return waiting.length === 1 ? waiting[0]?.id ?? null : null
}

// The operator's plain message in the session that holds the run (design note 4, section E(2); DECISIONS, 2026-10-18):
// while the run waits on the operator and exactly one goal, credential or qa item is open, it answers that item through
// the answer's one step, `via: 'message'` (a goal any words, redacted, its first 2,000 characters; a credential or a qa
// only done or skip), a stop request never (Phase 24, VK-1). Any other message answers nothing, and its text is kept
// nowhere as an answer and not logged: with any item open, one included, no line names a command, and `toClaude` is
// handed ATE's line for below the message (`openLine`; C04). Where it answered, the item's id and the rows it unparked
// (their kick then carries it), else null. A typed `resume` never comes here while the run waits or is halted on a 🔵.
async function messageAnswer($: EngineInterface, loop: LoopState, text: string, via: string, toClaude?: (line: string) => void): Promise<{ id: string; unparked: number[] } | null> {
  let held: Backlog | null
  try {
    held = await backlogFor($, loop)
  } catch (error) {
    await log($, { event: 'record-unwritten', reason: failedOf('the backlog', 'read', error) })
    return null
  }
  let open = held?.items.filter(item => item.status === 'open') ?? []
  const waiting = open.filter(item => WAITING_KINDS.includes(item.kind))
  // A message that asks to stop the run (`stopAsked`) answers no item, at a pause that reads as waiting on the operator
  // too, where neither stop guard of the message's path runs first (Phase 24, VK-1).
  const only = !stopAsked(text) && held !== null && waitsOnOperator(loop) && waiting.length === 1 ? waiting[0] : undefined
  // A goal message past the cap answers with its first 2,000 characters, redacted first (DECISIONS, 2026-10-18 (c)).
  const words = only?.kind === 'goal' ? redact(text.trim()).slice(0, ANSWER_TEXT_CAP) : text
  const checked = only === undefined ? null : answerChecks(only, words)
  if (held !== null && only !== undefined && checked !== null && !('why' in checked)) {
    const done = await answerStep($, loop, held, only, checked.answer, 'message', via, `the operator's message for ${only.id}`)
    // An item the step read answered already, or gone from that read, answers nothing, as where this read finds nothing
    // to answer: the line names the items open on the step's read.
    if ('late' in done) open = done.late.open
    else if (!('failed' in done)) return { id: only.id, unparked: done.unparked }
    else {
      await log($, { event: 'record-unwritten', reason: `the backlog could not be written: ${done.failed}` })
      return null
    }
  }
  if (open.length > 0) toClaude?.(openLine(open))
  return null
}

// The line below a message that answered no item while any item is open, one included (C04; design note 4, section
// E(2)), in `answeredLine`'s form: that ATE reads only an answer alone and so recorded none, each open item by its id and
// kind, and that the operator's words in any form answer an item through ATE's tool (DECISIONS 732 (B) (3), 531, 548), or
// that nothing is recorded where they answer none; with one item open, it speaks of that item alone. ATE's own reading of
// a message (`answerChecks`) stays as it is.
function openLine(open: BacklogItem[]): string {
  return 'ATE: ATE reads a message as an answer only where it is the answer alone (Done or Skip for a qa or a credential item), ' +
    `so it recorded none from this one; open: ${open.map(item => `${item.id} (${item.kind})`).join(', ')}. ` +
    (open.length === 1
      ? "Where the operator's words answer it in any form (for a qa or a credential item, that it is done or to skip it), " +
        `record their answer with ${CHANGE_TOOL}'s answer, the item's id and their own words; ` +
        'where they do not, or you cannot tell, record nothing and say so. '
      : "Where the operator's words answer one of them in any form (for a qa or a credential item, that it is done or to skip it), " +
        `record their answer with ${CHANGE_TOOL}'s answer, the item's id and their own words; ` +
        'where they answer none, or you cannot tell which, record nothing and say so. ') +
    "A credential's or a qa item's Done or Skip goes through the tool only where the operator asks for it: its value done or skip, its words theirs that asked."
}

// After Clear halt or `resume` (design note 2, item 4): every blocked row reopens, a parked row stays parked (design note
// 4, section E(2)), and the scheduler's choice is the phase the kick starts; with none, where open items hold the run,
// it waits on the operator (`waiting`, section E(4)) and nothing is kicked. The run as it then stands, or null where
// nothing was changed. For the held start's go (`heldGo`; S10ah-2a, 2026-10-31; docs/SPEC.md L-219) a read or a write
// refused here throws, its line written, so the wait it would end is a failed start and its step goes back. Its write is
// the held go's arming's alone (`arming`; S10al-3, 2026-11-04; docs/SPEC.md L-219). Before the scheduler chooses, the plan
// is read again (DECISIONS 732 (B) (1), 547; `planRead`): the phases it gained past the record's last row are taken in,
// those not yet started that it no longer has are dropped, and the record so changed is written with the step, the
// ledger rendered from it; what changed is said once the step is written (`planSaid`). `retake`: the operator's own act
// (Phase 17 fix turn T6; `retakeOf`), so a started phase's block is taken anew where the plan now has it otherwise.
// `cleared`: a halt's clear, so every phase's compaction-cycle count starts again in this write (`cycleCleared`).
// `halts`: the minute's sweep trying a wait's reopen again (Phase 22, Cb-4), where a record that still cannot be written
// halts the run naming it (`unwritten`), as a decision's does, never one line a minute.
async function reopened($: EngineInterface, loop: LoopState, heldGo = false, arming?: Arming, owed?: NonNullable<LoopState['goOwed']>, retake = false, cleared = false, halts = false): Promise<LoopState | null> {
  try {
    const reopenedRun = reopenRun(await recordFor($, loop))
    const held = cleared ? cycleCleared(reopenedRun, await progressPrint($, loop.ledgerPath)) : reopenedRun
    const taken = await planRead($, held, retake)
    const record = taken === null ? held : taken.record
    const items = await itemsFor($, loop)
    const next = schedule(record, items)
    const at = next.kind === 'run' ? next.n : indexOf(record, items)
    const waiting = next.kind === 'none' && next.wait !== undefined ? next.waiting : null
    // The go's write owes its kick (`owed`; S13z, C63; docs/SPEC.md L-246): a mark standing is kept, so its time holds; a
    // wait kept owes none, its end owing it again.
    const marked = (now: LoopState): LoopState => {
      const { goOwed: kept, ...rest } = now
      const mark = waiting === null ? kept ?? owed ?? null : null
      return mark === null ? rest : { ...rest, goOwed: mark }
    }
    const step = await recorded($, record, now => (!armingGone(arming, now) && now !== null && now.armed && now.halted === null && now.pending === null && now.epoch === loop.epoch
      ? marked({ ...now, baseline: at, ...(waiting === null ? unwaited(now) : { waiting }) })
      : undefined))
    if (heldGo && step.failed !== undefined) throw step.failed
    if (halts && step.failed !== undefined) {
      await unwritten($, loop, step.failed)
      return null
    }
    if (step.failed !== undefined) await log($, { event: 'record-unwritten', reason: errorText(step.failed) })
    if (step.changed && taken !== null) await planSaid($, record.plan, taken).catch(noted($, 'the plan-taken line was not written'))
    return step.changed ? step.after : null
  } catch (error) {
    await log($, { event: 'record-unwritten', reason: errorText(error) })
    if (heldGo) throw error
    return null
  }
}

async function take($: EngineInterface, prints: Prints, path: string, label: string) {
  try {
    prints[label] = printOf(await busyTried($, () => $.fs.read(path)))
  } catch (error) {
    prints[label] = unreadPrint(error)
  }
}

// What a walk finds where a folder cannot be listed. No arm and no "Clear halt" stores it (`surveyOrThrow`), so at a
// compare it is always a difference, named by the folder: a compare that cannot be made never passes for "no difference".
const UNLISTED = 'could not be listed'

// A folder's entries, for a walk: none when it is not there; none, with that print under its name, when it cannot be listed.
async function entriesOf($: EngineInterface, prints: Prints, path: string, label: string) {
  try {
    return (await $.fs.exists(path)) ? await $.fs.list(path) : []
  } catch {
    prints[label] = UNLISTED
    return []
  }
}

// One part of the survey: every file under the folders of `start` but the files and folders of `skip`, with a cap of
// its own. A walk whose count reaches `cap` stops there, and says so under `marker`: it does not look for more.
async function walk(
  $: EngineInterface, prints: Prints, start: { path: string; label: string }[], cap = Infinity, marker = '', skip: string[] = [],
) {
  const queue = [...start]
  let taken = 0
  for (let dir = queue.shift(); dir !== undefined; dir = queue.shift()) {
    for (const entry of await entriesOf($, prints, dir.path, dir.label)) {
      const path = `${dir.path}/${entry.name}`
      if (skip.includes(path)) continue
      const label = `${dir.label}/${entry.name}`
      if (entry.kind === 'dir') queue.push({ path, label })
      else if (entry.kind === 'file') await take($, prints, path, label)
      else prints[label] = `other${entry.isLink ? ' (link)' : ''}`
      if (entry.kind !== 'dir' && ++taken >= cap) {
        prints[marker] = `survey cap ${cap} reached`
        return
      }
    }
  }
}

// The name under which each of the survey's two capped walks says that it stopped at its cap.
const addonMarker = ($: EngineInterface) => `plugin:${$.plugin.name}/…`
const PROJECT_MARKER = '…'

// Where a survey stopped at a cap, or null. An arm on such a survey would leave files unwatched, so it is refused.
function cappedIn($: EngineInterface, prints: Prints): string | null {
  if (prints[addonMarker($)] !== undefined) return "the add-on's own folder"
  return prints[PROJECT_MARKER] === undefined ? null : "the project's .claude folders"
}

// The governance surface's prints, for the tamper tripwire: AGENTS.md, CLAUDE.md, CLAUDE.local.md and .mcp.json at
// the root (any case), the .claude settings files, every file under this add-on's own folder, every file under the
// run's grant folder, and every file under .claude/{hooks,skills,agents,rules,commands,output-styles}.
async function survey($: EngineInterface): Promise<Prints> {
  const root = (await $.session.root()).replace(/\\/g, '/')
  const prints: Prints = {}
  for (const entry of await $.fs.list(root)) {
    if (entry.kind === 'file' && (/^(AGENTS|CLAUDE)\.md$/i.test(entry.name) || /^(CLAUDE\.local\.md|\.mcp\.json)$/i.test(entry.name))) {
      await take($, prints, `${root}/${entry.name}`, entry.name)
    }
  }
  if (await $.fs.exists(`${root}/.claude`)) {
    for (const entry of await $.fs.list(`${root}/.claude`)) {
      if (entry.kind === 'file' && /^settings[^/]*\.json$/i.test(entry.name)) {
        await take($, prints, `${root}/.claude/${entry.name}`, `.claude/${entry.name}`)
      }
    }
  }
  // This add-on's own folder, before the project's folders and outside their cap, but for what Claude Code itself
  // writes there (ADDON_SKIPS).
  const addon = $.plugin.root.replace(/\\/g, '/')
  await walk($, prints, [{ path: addon, label: `plugin:${$.plugin.name}` }], SURVEY_CAP, addonMarker($), ADDON_SKIPS.map(name => `${addon}/${name}`))
  // The run's grant folder, whole: only its add-on writes there.
  const grants = await grantFolder($)
  await walk($, prints, [grants], Infinity, '', configSkips([grants]))
  await walk($, prints, SURVEY_DIRS.map(dir => ({ path: `${root}/${dir}`, label: dir })), SURVEY_CAP, PROJECT_MARKER)
  return prints
}

// Up to three of the changed files by name, and how many more there are.
const namedOf = (changed: string[]) => `${changed.slice(0, 3).join(', ')}${changed.length > 3 ? ` and ${changed.length - 3} more` : ''}`

// The survey an arm and a "Clear halt" store as the loop's prints. Where a folder could not be listed it throws:
// nothing is armed or cleared on a survey that could not be made, so that print is never one a compare is held against.
async function surveyOrThrow($: EngineInterface): Promise<Prints> {
  const prints = await survey($)
  const refused = surveyRefusal(prints, UNLISTED, namedOf)
  if (refused !== null) throw new Error(refused)
  return prints
}

// What a compare that threw names in place of a file: it could not be made, so it is a difference, never a pass.
const unmade = (error: unknown) =>
  `the compare could not be made (${redact(error instanceof Error ? error.message : String(error)).slice(0, 200)})`

// What a compare calls changed: a file whose print is neither the one the stored loop holds nor the one this
// session's own write left in its memory. Either is accepted, so the add-on's own write is never a tamper.
const differing = (stored: Prints, found: Prints, own: Prints | null) =>
  changedPrints(stored, found).filter(path => found[path] === undefined || found[path] !== own?.[path])

// The memory's prints a compare on `loop` accepts: those of the loop's own arming, and none of any other. A loop that
// carries no mark of its arming (one an earlier version stored) accepts none: no mark is not a match. Where the memory
// holds none of that arming (a new process), the store's are taken (`storedOwn`), so a new process accepts the files the
// old one wrote (C76; docs/SPEC.md L-262).
async function ownFor($: EngineInterface, loop: LoopState): Promise<Prints | null> {
  const own = await read($, ownPrints)
  if (own !== null && loop.epoch !== undefined && own.epoch === loop.epoch) return own.prints
  return storedOwn($, loop.epoch)
}

// The store's own prints of an arming (`ownKey`): none of any other, none for no mark, and none where the read fails.
async function storedOwn($: EngineInterface, epoch: number | undefined): Promise<Prints | null> {
  if (epoch === undefined) return null
  const kept: unknown = await keyedRead($, ownKey(await $.session.root())).catch(() => null)
  return isRecord(kept) && kept.epoch === epoch && isRecord(kept.prints) ? kept.prints as Prints : null
}

// The memory's own prints of an arming kept in the store as they stand (`ownKey`): one write at a time, each of the memory
// as it is at its turn, so holds that land together keep each other's. Only where the memory holds that arming: one that
// holds none of it (a new process's before its first hold, or another arming's) writes nothing, and the store's prints of
// the arming stand; the key goes only by `ownDropped`. Best effort: a store write refused is noted, and stops nothing.
let ownKeeping: Promise<void> = Promise.resolve()
function keepOwn($: EngineInterface, epoch: number | undefined): Promise<void> {
  ownKeeping = ownKeeping.then(async () => {
    const own = await read($, ownPrints)
    if (own === null || own.epoch !== epoch) return
    await keyedSet($, ownKey(await $.session.root()), own)
  }).catch(noted($, 'the own prints were not kept'))
  return ownKeeping
}

// The store's own prints dropped (`ownKey`) on `keepOwn`'s chain, so a keep queued before it never lands after it: where
// an arming empties the memory, and where the loop goes. Best effort, noted in the caller's words.
function ownDropped($: EngineInterface, root: string, words: string): Promise<void> {
  ownKeeping = ownKeeping.then(async () => {
    await keyedDelete($, ownKey(root))
  }).catch(noted($, words))
  return ownKeeping
}

// Before the memory's own prints of an arming change, where it holds none of that arming (a new process's before its
// first hold), the store's prints of it go into it (`storedOwn`), as `holdOwn` takes them, so a drop or a put-back keeps
// what the arming's earlier writes left in the store.
async function ownTaken($: EngineInterface, epoch: number | undefined) {
  const was = await read($, ownPrints)
  if (was !== null && was.epoch === epoch) return
  const from = await storedOwn($, epoch)
  if (from === null) return
  await update($, ownPrints, own => (own !== null && own.epoch === epoch ? own : { epoch, prints: from }))
}

// An own write's print goes into the memory with the arming it was made in; what another arming left there goes. A new
// process's first hold of an arming starts from the store's prints of it (`storedOwn`), never from none, and the memory
// is then kept in the store before the write (`keepOwn`).
async function holdOwn($: EngineInterface, loop: LoopState, print: Prints) {
  const was = await read($, ownPrints)
  const from = was !== null && was.epoch === loop.epoch ? null : await storedOwn($, loop.epoch)
  await update($, ownPrints, own => ({ epoch: loop.epoch, prints: { ...(own !== null && own.epoch === loop.epoch ? own.prints : from ?? {}), ...print } }))
  await keepOwn($, loop.epoch)
}

// An own write into the grant folder that was not made: the folder is not as the add-on left it.
class GrantTamper extends Error {
  changed: string[]
  constructor(changed: string[]) {
    super(`the grant folder was changed by something other than this add-on: ${changed.join(', ')}`)
    this.changed = changed
  }
}
// The grant file as an arm found it: there, and not to be read. `label` is the survey's name of the file.
class GrantUnread extends Error {
  label: string
  constructor(label: string) {
    super(`the grant file could not be read: ${label}`)
    this.label = label
  }
}
// What an answer is told when that kept its grant from being written.
const grantTampered = (changed: string[]) =>
  `ate: that answer was not delivered: the grant folder was changed by something other than this add-on (${namedOf(changed)}), ` +
  'so nothing was written there. Restore it, then answer again.'

// A tamper: the event names each changed file, and the loop halts. The halt goes onto the run as it is when it is
// written, not as the compare's caller read it: a decision that landed meanwhile (the position moved, a checker went
// out) does not drop it. A run that was disarmed, armed anew or halted meanwhile is left as it is.
// An update of the add-on (C28; docs/SPEC.md L-258) halts in its own words with an `addon-updated` line in place of the
// `tamper` line; a tamper that came with one says so.
type AddonFound = { kept: AddonId | undefined; now: AddonId; update: ReturnType<typeof addonUpdate>; also: ReturnType<typeof addonUpdate> }
// A file another program holds open (`held`, C49; docs/SPEC.md L-259) is named as held, with a `file-held` line, not as
// changed: the `tamper` line and the tamper's words name only the files that changed.
async function tampered($: EngineInterface, state: LoopState, found: string[], addon?: AddonFound, held: string[] = []) {
  const holding = found.filter(label => held.includes(label))
  const changed = found.filter(label => !held.includes(label))
  const update = addon?.update ?? null
  if (holding.length > 0) await log($, { event: 'file-held', held: holding })
  if (addon !== undefined && update !== null) await log($, { event: 'addon-updated', from: update.from, to: update.to, fromRoot: addon.kept?.root ?? null, toRoot: addon.now.root, changed })
  else if (changed.length > 0) await log($, { event: 'tamper', changed })
  const now = await load($)
  const run = now !== null && now.epoch === state.epoch && now.halted === null ? now : state
  // A record or backlog gone or not parsing whose copy the run holds is named with it (C46; docs/SPEC.md L-252).
  const copy = update === null ? await copyWords($, run, changed) : ''
  const also = addon?.also ?? null
  const too = also === null ? '' : ` (ATE was updated from ${also.from} to ${also.to} too)`
  const heldPart = holding.length === 0 ? '' : `held open by another program: ${namedOf(holding)}`
  const changedPart = changed.length === 0 ? '' : update === null ? `governance surface changed: ${namedOf(changed)}${copy}${too}` : addonHalt(update, namedOf(changed))
  const reason = [changedPart, heldPart].filter(part => part !== '').join('; ')
  // Marked as the tripwire's, which ATE's tool's `resume` never lifts (DECISIONS 548, 605).
  await act($, run, { kind: 'halt', reason, banner: null }, { pending: null, haltBy: 'tripwire' })
  // The checker the halt dropped while it ran is kept for Clear halt (C09, `checkHeld`).
  const out = run.pending
  if (out !== null) await change($, now => (now !== null && now.epoch === run.epoch && now.halted === reason && now.pending === null ? { ...now, heldCheck: out } : undefined), true)
}

// The version a plugin.json text gives, or `unknown` where it does not parse, as where it cannot be read (S13ai).
function versionIn(text: string): string {
  try { return String(objectOf(JSON.parse(text)).version ?? 'unknown') } catch { return 'unknown' }
}
// The add-on as loaded now (C28; docs/SPEC.md L-258): its root, slashed, and its plugin.json version, the one version read
// (`tookLine` and the setup's archive read it here too).
async function addonNow($: EngineInterface): Promise<AddonId> {
  const root = slashed($.plugin.root)
  return { root, version: await $.fs.read(`${root}/.claude-plugin/plugin.json`).then(versionIn, () => 'unknown') }
}

// HEAD's branch at the session's root (C50; docs/SPEC.md L-251): its short name, or `detached <commit>` where HEAD is
// detached; null where git answers neither (no repository, a git that cannot start).
async function headBranch($: EngineInterface): Promise<string | null> {
  const root = slashed(await $.session.root())
  const named = await gitAt($, root, ['symbolic-ref', '--quiet', '--short', 'HEAD'])
  if (named.exitCode === 0 && named.stdout.trim() !== '') return named.stdout.trim()
  const commit = await gitAt($, root, ['rev-parse', '--short', 'HEAD'])
  return commit.exitCode === 0 && commit.stdout.trim() !== '' ? `detached ${commit.stdout.trim()}` : null
}

// A move from one detached HEAD to another whose line holds the first (`git merge-base --is-ancestor`, exit 0): a commit,
// not a switch. Any other move, or a read that fails, is not.
async function alongLine($: EngineInterface, moved: { from: string; to: string }): Promise<boolean> {
  const [from, to] = [/^detached (\S+)$/.exec(moved.from)?.[1], /^detached (\S+)$/.exec(moved.to)?.[1]]
  if (from === undefined || to === undefined) return false
  return (await gitAt($, slashed(await $.session.root()), ['merge-base', '--is-ancestor', from, 'HEAD'])).exitCode === 0
}

// A switch between the run's turns (C50; docs/SPEC.md L-251): where the add-on acts between them, HEAD's branch is
// compared with the run's first, as stored now. Another branch halts a run not halted yet, as a tamper does: one
// `branch-changed` line and the halt naming both branches. True where the branch is out, so the site reads and writes
// nothing more on it; a run with no branch, or a read that fails, compares nothing.
async function branchOut($: EngineInterface, state: LoopState): Promise<boolean> {
  if (state.branch === undefined) return false
  const stored = await load($)
  const kept = stored !== null && stored.epoch === state.epoch ? stored : state
  const moved = branchMove(kept.branch, await headBranch($))
  if (moved === null) return false
  // On a detached HEAD a commit made between the run's turns, a helper's included, moves HEAD along its own line, no switch
  // (Phase 18 fix turn R; lead 755 (C) (3)): where the kept commit is an ancestor of HEAD, the move is followed, one
  // `branch-followed` line, as a turn's own is (`branchFollowed`).
  if (await alongLine($, moved)) {
    await log($, { event: 'branch-followed', from: moved.from, to: moved.to })
    await queued(async () => {
      const now = await load($)
      if (now !== null && now.epoch === kept.epoch) await save($, { ...now, branch: moved.to })
    })
    return false
  }
  if (kept.halted === null) {
    await log($, { event: 'branch-changed', from: moved.from, to: moved.to })
    await act($, kept, { kind: 'halt', reason: branchHalt(moved.from, moved.to), banner: null }, { pending: null })
  }
  return true
}

// A switch inside a main turn of the run's is the run's own (C50; docs/SPEC.md L-251): at the turn's end HEAD's branch is
// kept on the run, with one `branch-followed` line, and on the turn's own state, so its later writes keep it.
async function branchFollowed($: EngineInterface, state: LoopState) {
  const moved = branchMove(state.branch, state.branch === undefined ? null : await headBranch($))
  if (moved === null) return
  await log($, { event: 'branch-followed', from: moved.from, to: moved.to })
  await queued(async () => {
    const now = await load($)
    if (now !== null && now.epoch === state.epoch) await save($, { ...now, branch: moved.to })
  })
  state.branch = moved.to
}

// The tripwire: the governance files that differ from the prints taken at arm. If any do, the loop halts;
// a restart keeps the old prints, so only the operator takes new ones: Clear halt, a typed `resume`, or any message of
// the operator's at the halt (BUG-001; the operator's answer, DECISIONS 2026-10-15). The compare is a step of the
// queue, on the stored loop as that step reads it: it never runs between an own write's file write and its state write.
// In yolo (design note 1, section 0b; docs/SPEC.md L-104) a changed rule file is no tamper but a notice: a
// `governance-changed` line names it, its print is taken again from this compare, and its name is kept on the run
// (`governanceChanged`: in `/ate status`, and at every halt and completion). A change anywhere locked in every mode
// still halts. Claude Code's `.orphaned_at` on the add-on's folder is noted once per arming (item 7).
async function tripped($: EngineInterface, state: LoopState): Promise<boolean> {
  // Claude's memory folder is listed, never a halt (docs/SPEC.md L-113).
  await memoryNoted($, state).catch(noted($, 'the memory folder could not be compared'))
  if (state.prints === undefined) return false
  const yolo = await yoloOn($)
  const places = await placesOf($)
  const loaded = await addonNow($)
  const found = await queued(async (): Promise<{ changed: string[]; open: string[]; addon?: AddonFound; held?: string[] }> => {
    const now = await load($)
    if (now === null || now.prints === undefined) return { changed: [] as string[], open: [] as string[] }
    // An update of the add-on, read against the one kept on the run as this step reads it (C28; docs/SPEC.md L-258).
    const addonOf = (changed: string[]) => ({
      kept: now.addon, now: loaded, update: addonUpdate(now.addon, loaded, changed),
      also: addonUpdate(now.addon, loaded, changed.filter(label => label.startsWith('plugin:'))),
    })
    try {
      const there = await survey($)
      const changed = differing(now.prints, there, await ownFor($, now))
      // A file another program holds open is named as held, never opened or read as an update (C49; docs/SPEC.md L-259).
      const held = changed.filter(label => there[label] === HELD_PRINT)
      const open = yolo ? changed.filter(label => !label.startsWith('plugin:') && !held.includes(label) && yoloAllows(label, places)) : []
      if (open.length > 0) {
        const prints = { ...now.prints }
        for (const label of open) {
          if (there[label] === undefined) delete prints[label]
          else prints[label] = there[label] as string
        }
        await save($, { ...now, prints, governanceChanged: [...new Set([...(now.governanceChanged ?? []), ...open])] })
      }
      const left = changed.filter(label => !open.includes(label))
      return { changed: left, open, addon: addonOf(left.filter(label => !held.includes(label))), held }
    } catch (error) {
      return { changed: [unmade(error)], open: [] as string[] }
    }
  })
  if (found.open.length > 0) await log($, { event: 'governance-changed', changed: found.open })
  await noteOrphaned($, state).catch(noted($, 'the .orphaned_at check failed'))
  if (found.changed.length === 0) return false
  await tampered($, state, found.changed, found.addon, found.held)
  return true
}

// The compare at a session's start, a restart's or a reload's (C28; docs/SPEC.md L-258): in the session that holds the
// run, armed, not halted and with prints, where the add-on loaded now is not the one kept on the run, the tripwire runs
// here once, so an update halts before a held step or a wait can kick the new code. The start's own read of the run
// comes first, so a start where nothing moved reads the store no more than before.
async function updatedAtStart($: EngineInterface, stored: LoopState | null) {
  const loaded = await addonNow($)
  if (stored === null || !addonMoved(stored.addon, loaded)) return
  const run = await load($)
  if (run === null || !run.armed || run.halted !== null || run.prints === undefined || !holdsLease(run, await leaseOf($))) return
  if (addonMoved(run.addon, loaded)) await tripped($, run)
}

// Claude Code leaves `.orphaned_at` on an add-on folder it has replaced (design note 1, item 7): no tamper. The first
// compare of an arming that finds it logs it once, with its text (the time it was marked, in epoch ms).
async function noteOrphaned($: EngineInterface, state: LoopState) {
  const path = `${$.plugin.root.replace(/\\/g, '/')}/.orphaned_at`
  if (!(await $.fs.exists(path))) return
  const seen = await read($, orphanNoted)
  if (seen !== null && seen.epoch === state.epoch) return
  await update($, orphanNoted, () => ({ epoch: state.epoch }))
  await log($, { event: 'addon-orphaned', orphanedAt: redact(await $.fs.read(path)).trim().slice(0, 40) })
}

// The rule files changed in yolo this arming, as a reply names them.
const yoloChanged = (loop: LoopState | null) =>
  (loop?.governanceChanged ?? []).length === 0 ? '' : ` Rule files changed in yolo this run: ${namedOf(loop?.governanceChanged ?? [])}.`
// The same names as a toast's last part (design note 5, A4).
const yoloToast = (loop: LoopState | null) =>
  (loop?.governanceChanged ?? []).length === 0 ? '' : ` · rule files changed in yolo this run: ${namedOf(loop?.governanceChanged ?? [])}`

const samePath = (a: string, b: string) => a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase()

// A root move while armed (C73; docs/SPEC.md L-254): where the session's root is not the one its run is held under
// (`runRoot`; a `/cd`, a host's directory change or a worktree move), the run halts under its own root's key, in one
// step that reads and writes that key alone, with one `root-moved` line in its own root's log, and nothing under the new
// root is read or written: true, so the site stops. A run already halted is not halted again; one no longer armed there
// lets the root go, and the site goes on. Called before S13ad's branch compare, which reads git at the session's root.
async function rootMoved($: EngineInterface): Promise<boolean> {
  const from = await read($, runRoot)
  if (from === '') return false
  const to = await $.session.root()
  if (samePath(from, to)) return false
  const at = await $.clock.now()
  const reason = `the session's folder moved: ${from} to ${to}; /cd ${from} and resume to go on`
  const step = await queued(async () => {
    const now = await load($, from)
    if (now === null || !now.armed) return 'gone'
    if (now.halted !== null) return 'held'
    await $.store.set(keyOf(from), redactRecord({
      ...now, halted: reason, ...unwaited(now), gate: null, lastBanner: null, gateId: `${at}.${now.turns ?? 0}.${++gates}`, gateAt: at,
    }))
    if (lowerKey(keyOf(from)) !== keyOf(from)) await $.store.delete(lowerKey(keyOf(from)))
    return 'halted'
  })
  if (step === 'gone') {
    await update($, runRoot, held => (held === from ? '' : held))
    return false
  }
  if (step === 'halted') {
    await log($, { event: 'root-moved', from, to }, from)
    await notice($, 'tripwire', `${mark('halted')} · ATE: ${reason}`, from)
  }
  // The band and the status line show the run as its own root's key holds it (S14o's D7.5p): a draw of the session's
  // root reads the new root's key, and nothing else draws the halt here, nor back at its root.
  await redraw($, false, from).catch(noted($, 'redraw failed'))
  return true
}
// The store's loops under another root's key, armed or halted, as `prune` walks its `loop:` keys (C52; docs/SPEC.md L-241).
async function otherLoops($: EngineInterface, root: string): Promise<{ at: string; loop: LoopState }[]> {
  const found: { at: string; loop: LoopState }[] = []
  for (const key of (await $.store.keys()).filter(each => each.startsWith('loop:') && keyOf(each.slice('loop:'.length)) !== keyOf(root))) {
    const loop = await $.store.get(key)
    if (isRecord(loop) && (loop.armed === true || (loop.halted ?? null) !== null) && typeof loop.ledgerPath === 'string') {
      found.push({ at: key.slice('loop:'.length), loop: loop as unknown as LoopState })
    }
  }
  return found
}
// A run stored under another root, as the arm's refusal and `/ate status` name it: its run, its folder and its phase.
async function otherRun($: EngineInterface, other: { at: string; loop: LoopState }) {
  const rows = (await readLedgerAt($, other.loop.ledgerPath))?.rows.length ?? '?'
  return `the run ${other.loop.run ?? other.loop.ledgerPath} at ${other.at} (phase ${indexText(other.loop.baseline)} of ${rows})`
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

// Pruning at an arm (the design note, rule 8b): the keys of finished loops are removed, each with its folder's copy
// of its run's record. A loop is finished as `finish()` leaves it: not armed and not halted. Whatever does not read so
// is left as it is: a loop that is armed or halted, a value that is no loop, a key of another kind. It is part of the
// arm's own step of the queue, and is called nowhere else.
async function prune($: EngineInterface) {
  const keys = await $.store.keys()
  const finished: string[] = []
  for (const key of keys.filter(each => each.startsWith('loop:'))) {
    const loop = await $.store.get(key)
    if (isRecord(loop) && loop.armed === false && loop.halted === null) finished.push(key, `copy:${key.slice('loop:'.length)}`)
  }
  for (const key of finished) await $.store.delete(key)
}

// The store's size at an arm (the design note, rule 8c): of the 4 MiB of JSON text the engine takes in all, a plain
// arm is refused over 3. The size is the bytes in UTF-8 of every key's and every value's JSON text. The three largest
// keys are named by their folder, a key of another kind by itself.
const STORE_LIMIT = 3 * 1024 * 1024
type StoreSize = { bytes: number; keys: number; largest: string[] }
async function storeSize($: EngineInterface): Promise<StoreSize> {
  const sizes: [string, number][] = []
  for (const key of await $.store.keys()) {
    sizes.push([key, utf8Bytes(JSON.stringify(key)) + utf8Bytes(JSON.stringify(await $.store.get(key)) ?? '')])
  }
  const largest = [...sizes].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key]) => key.replace(/^(loop|children):/, ''))
  return { bytes: sizes.reduce((sum, [, size]) => sum + size, 0), keys: sizes.length, largest: [...new Set(largest)] }
}

// The kickoff of an arm or `/ate run` (design note 2, section 7): the ate-phase skill for a run with a plan,
// else the prompt `plain` builds, ending with the orientation text. `firstPrompt`: the kickoff takes the place of a
// headless host's first prompt as its text, so it stays the prompt (a queued skill after a dropped only prompt is unproven).
async function kickoffOf($: EngineInterface, loop: LoopState, cause: string, plain: () => Promise<string>, firstPrompt = false): Promise<Kick> {
  const args = firstPrompt ? null : await skillArgs($, loop, cause)
  return args !== null ? { skill: args } : { prompt: await oriented($, `${await plain()}${await followUpText($, loop)}`, loop, cause) }
}

// Where an operator's `/ate arm` came from, as its kickoff names it (design note 1, section 0a): its origin.
function armVia(origin: string): string {
  if (origin === 'bridge') return 'sent from a phone or web client (Remote Control)'
  if (origin === 'sdk') return "sent through the session's SDK host"
  if (origin === CHANGE_TOOL) return "asked through ATE's tool"
  return 'typed in the terminal'
}

// What `/ate run` hands the arm (design note 2, item 6), past its preflight: the plan's name; the record it arms with,
// created from the plan or the one resumed; where the act came from (`runVia`); the version it read; the reply's first
// line; whether the budget waits for the first turn's end; and the window read at arm, or null, for the `arm` line. The
// arm then takes no ledger check, no seeding and no version read of its own, writes the approval row where it created
// the record, and sends `/ate run`'s kickoff.
type RunStart = {
  name: string; record: RunRecord; created: boolean; via: string; version: VersionVerdict; started: string; budgetPending: boolean
  window: number | null
  // The settings files as `/ate run` read them, beside the window (docs/SPEC.md L-224): the arm reads no file for it.
  config: ConfigTaken
  // Where each setting came from by `/ate run`'s own words (`armFrom`; S13e-3, docs/SPEC.md L-227).
  configFrom: Partial<Record<SettingKey, string>>
  // The run a disarm kept, brought back by this `/ate run <NAME>` (C40; docs/SPEC.md L-250).
  restore?: DisarmedRun
}

// Where each setting came from at the arm (S13e-3; docs/SPEC.md L-227): `word` where the arm's word gave it, else the
// settings file it was taken from (`ConfigTaken.from`); none for the default.
function armFrom(words: Record<SettingKey, unknown>, config: ConfigTaken): Partial<Record<SettingKey, string>> {
  const from: Partial<Record<SettingKey, string>> = {}
  for (const key of SETTING_KEYS) {
    const file = words[key] !== undefined ? 'word' : config.from[key]
    if (file !== undefined) from[key] = file
  }
  return from
}

// The settings files and the schema beside them as the add-on reads and writes them: a file read through `readOwn`, so
// a link planted in its place is refused.
const configFiles = ($: EngineInterface): ConfigFiles => ({
  exists: path => $.fs.exists(path), read: path => readOwn($, path), write: (path, text) => $.fs.write(path, text),
})
// A read's notice as the run keeps it (`configNotices`, S13e-5b): the file, and why it was not read or its keys not read.
const configNotice = (read: ConfigRead) => ({ file: read.file, ...(read.why !== undefined ? { why: read.why } : { unread: read.unread }) })

// The settings files at an arm, after its `arm` line (docs/SPEC.md L-224): each read with a notice is named by one
// `config-unread` line and one toast; then, at every arm, the hover help's schema file (L-225), where it does not stand
// or its text is not the add-on's, is written whole and read back (`configSchemaWrite`), with the folder's `.gitignore`
// and one `schema-written` line where the write held; then, where `.ate/config.json` does not stand, the default text
// is written whole and read back, with the folder's `.gitignore` (its print held, as every own write into `.ate/` has
// it), and one `config-written` line where the write held, then the notice where a line keeps it out of git
// (`configUnshared`). A settings file that stands is never written over. Best effort: the arm stands.
async function configArmed($: EngineInterface, loop: LoopState, config: ConfigTaken) {
  // Settings' changes made with no run end here: their Undo is refused from now on (S13e-3; docs/SPEC.md L-227). An
  // empty list where changes stood tells the tool's undo with no run that a run was armed since (S13e-4).
  await update($, idleChanges, held => (held === null ? null : []))
  for (const read of config.notices) {
    await log($, configLine(read))
    say($, 'toast', configToast(read))
  }
  const root = (await $.session.root()).replace(/\\/g, '/')
  if (await configSchemaWrite(configFiles($), root, STALL_MINUTES, noted($, `the schema file ${CONFIG_SCHEMA} could not be written`))) {
    await ateIgnored($, await messagesFolder($, loop), loop)
    await log($, { event: 'schema-written', file: CONFIG_SCHEMA })
  }
  const path = `${root}/${CONFIG_FILES.shared}`
  const failed = noted($, `the settings file ${CONFIG_FILES.shared} could not be written`)
  try {
    if (await $.fs.exists(path)) return
  } catch (error) {
    failed(error)
    return
  }
  const held = await configWrite(configFiles($), path, configDefault(STALL_MINUTES), failed)
  await ateIgnored($, await messagesFolder($, loop), loop)
  if (held) await log($, { event: 'config-written', file: CONFIG_FILES.shared })
  if (held) await configUnshared($, root)
  // The arm's own first write is seen (S13e-5b): `configSeen` takes the default text's values as read back, in a step of
  // its own, so the minute's reader takes nothing from it.
  if (held) {
    const values = (await configRead(configFiles($), root, 'shared').catch(() => null))?.values ?? null
    await change($, now => (!sameRun(now, loop) ? undefined : { ...now, configSeen: { local: now.configSeen?.local ?? null, shared: values } }))
      .catch(noted($, `the settings files' values could not be kept on the run`))
  }
}

// The notice where a line keeps `.ate/config.json` out of git (docs/SPEC.md L-225), at the arm that first writes it,
// once, where `.git` stands at the session root; by the files' text (`ignoredBy`), since the add-on runs no command:
// the root's `.gitignore` for the folder `.ate`, from which git takes back no file, else `.ate/.gitignore` for
// `config.json`. A line found is named by one `config-unshared` line and one toast, with the line to add after it (S13e-6:
// `!.ate/` after the root's line). Best effort: a read that fails is noted, with no notice, and the arm stands.
async function configUnshared($: EngineInterface, root: string) {
  try {
    const found = await unsharedBy($, root)
    if (found === null) return
    await log($, { event: 'config-unshared', file: CONFIG_FILES.shared, by: `${found.file}:${found.n}` })
    say($, 'toast', `ATE: line ${found.n} of ${found.file} (${found.line}) keeps ${CONFIG_FILES.shared} out of git. To share the settings, ${found.put}.`)
  } catch (error) {
    noted($, `the lines that keep ${CONFIG_FILES.shared} out of git could not be read`)(error)
  }
}
// The one judgment of that line (S13e-6), the notice's and Settings' line's: where `.git` stands, the ignore file, the
// line found and the line to add after it; else null. A read that fails throws.
async function unsharedBy($: EngineInterface, root: string): Promise<{ file: string; n: number; line: string; put: string } | null> {
  if (!(await $.fs.exists(`${root}/.git`))) return null
  const text = async (file: string) => ((await $.fs.exists(`${root}/${file}`)) ? $.fs.read(`${root}/${file}`) : '')
  const top = ignoredBy(await text('.gitignore'), '.ate', true)
  const own = top === null ? ignoredBy(await text('.ate/.gitignore'), 'config.json', false) : null
  const found = top ?? own
  if (found === null) return null
  const [file, put] = top !== null ? ['.gitignore', 'add !.ate/ after it'] : ['.ate/.gitignore', 'add !config.json after it']
  return { file, ...found, put }
}

// A plan folder named in another letter case (DECISIONS 612 (2)): where the disk reads paths without case, as Windows
// does, `todo-ops/run/LEDGER.md` is the folder `RUN`'s ledger, and the path takes the folder's spelling on disk, so the
// run, its record and its name are the plan's own. A folder of the exact spelling, or no one folder of another case,
// leaves the path as given.
async function spelledOnDisk($: EngineInterface, ledgerPath: string): Promise<string> {
  const found = /^(.*[\\/]todo-ops)([\\/])([^\\/]+)([\\/]LEDGER\.md)$/i.exec(ledgerPath)
  if (found === null) return ledgerPath
  const [, parent = '', sep = '/', name = '', rest = ''] = found
  const folders = (await $.fs.list(parent).catch(() => [])).filter(entry => entry.kind === 'dir').map(entry => entry.name)
  const same = folders.filter(each => each.toLowerCase() === name.toLowerCase())
  return folders.includes(name) || same.length !== 1 ? ledgerPath : `${parent}${sep}${same[0]}${rest}`
}

// Arming: read the ledger, take the lease, and hand back the kickoff for the caller to send. `origin` is the arm's;
// `firstPrompt` as `kickoffOf` takes it.
async function arm(
  $: EngineInterface, args: string, origin = 'composer', run?: RunStart, firstPrompt = false,
): Promise<{ text: string; kickoff?: Kick }> {
  const verb = run === undefined ? 'arm' : 'run'
  const all = args.trim().split(/\s+/).filter(w => w !== '')
  const validate = all.includes('validate')
  const capWord = all.find(w => /^cap=\d+$/.test(w))
  const cap = capWord === undefined ? undefined : Number(capWord.slice(4))
  const modelWord = all.find(w => /^validator=[\w.-]+$/.test(w))
  const validatorModel = modelWord === undefined ? undefined : modelWord.slice('validator='.length)
  const budgetWord = all.find(w => /^budget=\d+k?$/i.test(w))
  const budget = budgetWord === undefined
    ? undefined
    : Number(budgetWord.slice('budget='.length).replace(/k$/i, '')) * (/k$/i.test(budgetWord) ? 1000 : 1)
  const stallWord = all.find(w => /^stall=\d+$/.test(w))
  const stallMinutes = stallWord === undefined ? undefined : Number(stallWord.slice('stall='.length))
  // The quiet timer's length for this run (design note 4, section H): 1 to 1440 minutes; any other is refused.
  const timerWord = all.find(w => /^timer=\d+$/.test(w))
  const timerGiven = timerWord === undefined ? undefined : timerOf(timerWord)
  // Decisions reserved for the human operator (`reserve=deps`), and pre-grants (`grant=a,b`), which the arm keeps in the grants file.
  // Every `reserve=` word counts, in either source: each word's classes, or undefined when there is none.
  const reserveWords = all.filter(w => /^reserve=/.test(w))
  const classesOf = (words: string[]) => (words.length === 0 ? undefined : words.map(word => word.slice('reserve='.length).split(',').filter(c => c !== '')))
  const armReserve = classesOf(reserveWords)
  const grantWord = all.find(w => /^grant=/.test(w))
  const grants = grantWord === undefined ? [] : [...new Set(grantWord.slice('grant='.length).split(',').filter(n => n !== '').map(grantName))]
  // The switch of the rebuild from files at the add-on's own compactions (docs/SPEC.md L-89): on unless `rebuild=off`.
  const rebuildWord = all.find(w => /^rebuild=(on|off)$/.test(w))
  // The Sonnet builder's switch (Phase 25): on only with `sonnet=on`, the plan's line read by `/ate run`.
  const sonnetWord = all.find(w => w === 'sonnet=on')
  const options = new Set(['validate', capWord, modelWord, budgetWord, stallWord, timerWord, ...reserveWords, grantWord, rebuildWord, sonnetWord])
  // A word of the shape `name=...` is an option or nothing, never part of the ledger path (docs/SPEC.md L-04, L-05): one
  // that is no option in its exact known form refuses the arm, and so does a second word of a kind that is given once.
  // `rejoin`, the word only the relay sent, refuses it too: the relay went in Phase 17 (DECISIONS 562).
  const shaped = all.filter(w => /^[A-Za-z][\w-]*=/.test(w))
  // A stall= out of 5 to 240 minutes is refused as a timer= out of its range is (Phase 22, polish 71).
  const isRefused = shaped.some(w => !options.has(w)) || (timerWord !== undefined && timerGiven === undefined)
    || (stallMinutes !== undefined && !stallIn(stallMinutes))
    || ['cap=', 'validator=', 'budget=', 'stall=', 'timer=', 'grant=', 'rebuild=', 'sonnet='].some(kind => all.filter(w => w.startsWith(kind)).length > 1)
    || all.includes('rejoin')
  const given = all.filter(w => !options.has(w) && !shaped.includes(w)).join(' ')
  if (given === '') return { text: ARM_USAGE }
  const share = await shareRefusal($, verb)
  if (share !== null) return { text: share }
  const root = await $.session.root()
  if (isRefused) return { text: ARM_USAGE }
  const ledgerPath = await spelledOnDisk($, /^([A-Za-z]:[\\/]|\/)/.test(given) ? given : `${root}/${given}`)
  // One plan has one run (C52; docs/SPEC.md L-241): a ledger a run stored under another root holds, armed or halted, refuses
  // the arm, before anything is written and before the record's seed, which refuses a subfolder's plan above it unnamed.
  const other = (await otherLoops($, root)).find(each => samePath(each.loop.ledgerPath, ledgerPath))
  if (other !== undefined) {
    await log($, { event: 'command-refused', verb, why: 'ledger-elsewhere', folder: other.at })
    return {
      text: reply(`ATE · ${verb} refused`, `${await otherRun($, other)} holds this ledger, and one plan has one run: go on in a session at ` +
        `${other.at}, or ask the session there to stop its run first. ${run === undefined ? 'Nothing was armed.' : 'Nothing changed.'}`),
    }
  }
  // The reservation comes from the arm words (docs/SPEC.md C-18), read on every arm; an unknown class refuses the arm.
  const classLists = armReserve ?? []
  if (classLists.some(each => each.length === 0 || each.some(c => !RESERVE_CLASSES.includes(c)))) {
    return { text: `${ARM_USAGE}\nreserve= takes the classes reserved for the human operator; the only one is ${RESERVE_CLASSES.join(', ')}.` }
  }
  const reserve = armReserve === undefined ? undefined : [...new Set(classLists.flat())]
  // `/ate run`'s preflight has read the plan and the ledger already (its checks 6 and 7).
  let rows = 0
  if (run === undefined) {
    const ledger = await readLedgerAt($, ledgerPath)
    if (ledger === null || ledger.index === null) return { text: refusedReply('arm', `No ledger index found in ${ledgerPath}`) }
    // The run's record is seeded from the ledger's rows (design note 2, item 1): a ledger with none is refused.
    if (ledger.rows.length === 0) {
      await log($, { event: 'command-refused', verb: 'arm', why: 'no-rows' })
      return { text: refusedReply('arm', `no phase rows in ${ledgerPath}`) }
    }
    rows = ledger.rows.length
  }
  // The settings files (docs/SPEC.md L-224): `/ate run` read them before its words, which hold them; the advanced arm
  // reads them here, once its ledger's rows are read, and each setting its word does not give is theirs where they give
  // one (no window: Compact at's top is BUDGET_CEILING; Max restarts' the larger of 300 and the rows' default, L3-3b).
  const config = run?.config ?? await configTaken(configFiles($), root, null, capFor(rows))
  // The Claude Code version, read before the survey (design note 1, item 3; docs/SPEC.md L-97): below the floor, or
  // unreadable, the arm is refused and nothing changes. The guards do not depend on it: they stay on.
  const version = run?.version ?? (await sessionVersion($))
  if (version.kind === 'old' || version.kind === 'unreadable') {
    await log($, { event: 'command-refused', verb: 'arm', why: 'version', ...version })
    return {
      text: refusedReply('arm', version.kind === 'unreadable'
        ? `the Claude Code version could not be read (${version.reason})`
        : `ATE needs Claude Code ${VERSION_FLOOR} or newer; this session is ${version.version}`),
    }
  }
  // Expiry (design note 3, section H), before the survey takes its prints.
  await expireArchives($, slashed(root))
  const prints = await surveyOrThrow($)
  // A survey that stopped at either cap refuses the arm, with the count: nothing is written.
  const capped = cappedIn($, prints)
  if (capped !== null) {
    if (run !== undefined) await log($, { event: 'command-refused', verb, why: 'survey-cap', capped })
    return { text: refusedReply(verb, `the survey of ${capped} reached its cap of ${SURVEY_CAP} entries, so a file there could go unwatched`) }
  }
  const now = await $.clock.now()
  // The run's record, seeded from the ledger and the plan beside it (or `/ate run`'s), its first runnable phase started
  // with the snapshot of its block (design note 2, items 1 and 3); it is written, and the ledger rendered from it, with
  // the arming below.
  let record: RunRecord
  if (run !== undefined) record = { ...run.record, epoch: now }
  else {
    try {
      const seed = await seeded($, ledgerPath, now)
      if (typeof seed === 'string') return { text: refusedReply('arm', seed) }
      record = seed
    } catch (error) {
      return { text: refusedReply('arm', `the run's record could not be seeded (${errorText(error)})`) }
    }
  }
  const startedAt = new Date(now).toISOString()
  // The run's backlog (design note 4, sections B and C.1): seeded with Phase 0's items and approved categories, kept where
  // it is held, before the scheduler reads its items (section E(3)); the first phase's plan items join it below, where
  // this arm gives that phase its first kick. It is written with the arming below, from the backlog read again in that
  // step with the same seed and plan items (DECISIONS 2026-10-28), so a write that lands between the two reads stands.
  // The seed reads the run's folder by the run's name alone.
  let backlog: { backlog: Backlog; fresh: BacklogItem[] }
  const zero = await snapshotOf($, record, 0, startedAt).catch(() => null)
  const seeding = { ...freshState(ledgerPath, null, validate), run: record.name }
  const seed = (held: Backlog | null) => seedBacklog(held, seeding.run, zero !== null && typeof zero !== 'string' ? zero.block : null, startedAt)
  try {
    backlog = seed(await backlogFor($, seeding))
  } catch (error) {
    if (run !== undefined) await log($, { event: 'command-refused', verb, why: 'backlog', reason: errorText(error) })
    return { text: refusedReply(verb, `the backlog could not be read (${errorText(error)})`) }
  }
  const first = schedule(record, backlog.backlog.items)
  const baseline = first.kind === 'run' ? first.n : indexOf(record, backlog.backlog.items)
  // A run stopped while its final re-check was due or out (DECISIONS 888 (5) (b)): every row done, armed with a checker,
  // on a plan whose record (`/ate run`'s; for a plain arm, which seeds its own from the ledger, the one stored) asked a
  // re-check and holds no PASS since (`recheckStands`). It arms with that re-check due, spawned as a restored run's is.
  const asked = baseline === 'COMPLETE' && validate && record.plan !== null
    ? run?.record ?? await readRecord($, `${(await messagesFolder($, seeding)).path}/${recordName(record.name)}`).catch(() => null)
    : null
  const owed = asked !== null && (asked.rechecks ?? 0) > 0 && !recheckStands(asked)
  // A plan whose phases are all done has nothing to run (V13-540): its arm, or `/ate run`, is refused before anything is
  // written, where it stored the run armed at COMPLETE and kicked a turn with no phase to start.
  if (baseline === 'COMPLETE' && !owed) {
    await log($, { event: 'command-refused', verb, why: 'complete' })
    return {
      text: reply(`ATE · ${verb} refused`, `every phase of ${record.plan ?? record.ledger} is done; nothing to run. ` +
        `${run === undefined ? 'Nothing was armed.' : 'Nothing changed.'}`),
    }
  }
  // A disarmed run brought back with its course standing (C40; docs/SPEC.md L-250) starts nothing: it stands at its own
  // phase, as it was. One that would go on resumes as `/ate run` resumes, with its kickoff.
  const back = run?.restore !== undefined && courseStands(run.restore) ? run.restore : undefined
  // The owed re-check: a restore whose kept course holds it, or a halt, comes back as it was (its due re-check spawned by
  // `rearmed`); else a new round is due at the last phase, its round on the record.
  const round = owed && (back === undefined || (back.halted === null && (back.recheck ?? null) === null)) ? (asked?.rechecks ?? 0) + 1 : null
  if (round !== null) record = { ...record, rechecks: round }
  const snapshot = first.kind === 'run' && back === undefined ? await snapshotOf($, record, first.n, startedAt).catch(error => `${errorText(error)}`) : null
  const startRefused = typeof snapshot === 'string' ? snapshot : null
  const firstKick = back === undefined && first.kind === 'run' && record.phases.find(phase => phase.n === first.n)?.snapshot === null
  if (back === undefined && first.kind === 'run' && typeof snapshot !== 'string') {
    record = cycleKept(startPhase(record, first.n, startedAt, snapshot), first.n, await progressPrint($, ledgerPath))
  }
  // The first phase's plan items on the seeded backlog, where this arm gives that phase its first kick.
  const planned = (seeded: { backlog: Backlog; fresh: BacklogItem[] }) => {
    if (first.kind !== 'run' || !firstKick || snapshot === null || typeof snapshot === 'string') return seeded
    const kicked = withPlanItems(seeded.backlog, snapshot.block, first.n, startedAt)
    return { backlog: kicked.backlog, fresh: [...seeded.fresh, ...kicked.fresh] }
  }
  try {
    backlog = planned(backlog)
  } catch (error) {
    if (run !== undefined) await log($, { event: 'command-refused', verb, why: 'backlog', reason: errorText(error) })
    return { text: refusedReply(verb, `the backlog could not be read (${errorText(error)})`) }
  }
  const ledgerText = renderLedger(record, startedAt, backlog.backlog.items)
  const reserving = reserve === undefined ? {} : { reserve }
  const me = await $.session.id()
  // The run's own project's memory folder as it is now (design note 1, item 10): what a turn's end lists as changed.
  const memory = await memoryPrints($).catch(() => null)
  // Office hours and the timer's length, taken now and kept for the run (design note 4, section H; C32).
  const setting = await readHours($)
  const hours = setting === null ? null : { start: setting.start, end: setting.end, days: setting.days }
  const timerMinutes = timerGiven ?? config.timerMinutes ?? setting?.timerMinutes ?? TIMER_MINUTES
  // The lease is this session's and this process's (its mark, C21, C24).
  const lease = await leaseOf($, true)
  // HEAD's branch, kept on the run and read afresh at a restore (C50; docs/SPEC.md L-251): none where it cannot be read.
  const branch = await headBranch($)
  // The add-on the prints were taken of, kept with them (C28; docs/SPEC.md L-258).
  const addon = await addonNow($)
  const state = {
    ...freshState(ledgerPath, back !== undefined ? back.baseline : round !== null ? Math.max(...record.phases.map(phase => phase.n)) : baseline, validate), owner: me, mark: lease.mark, beat: now, cap: cap ?? config.cap, run: record.name, ledgerPrint: printOf(ledgerText),
    prints, addon, validatorModel: validatorModel ?? config.validatorModel, epoch: now, budget: budget ?? config.budget,
    stallMinutes: stallMinutes ?? config.stallMinutes, hours, timerMinutes, configSeen: config.seen,
    configFrom: run?.configFrom ?? armFrom({ compact_at: budget, max_restarts: cap, wake_if_idle_for: stallMinutes, auto_answer_after: timerGiven, checker_model: validatorModel }, config),
    ...(run?.budgetPending === true ? { budgetPending: true } : {}),
    // The arm's notices of the files, which it names (`configArmed`), so the reader does not name them again (S13e-5b).
    ...(config.notices.length === 0 ? {} : { configNotices: config.notices.map(configNotice) }),
    ...(reserve === undefined ? {} : { ...reserving, reservedPending: null }),
    ...(rebuildWord === 'rebuild=off' ? { rebuild: false } : {}),
    ...(sonnetWord === undefined ? {} : { sonnet: true as const }),
    ...(memory === null ? {} : { memory }),
    ...(run?.restore === undefined ? {} : restoredCourse(run.restore)),
    ...(round === null ? {} : { checkerDue: true, recheck: { round, blanks: 0 } }),
    ...(branch === null ? {} : { branch }),
    // The plan page's redraw mark (Phase 17 fix turn T6; DECISIONS 798 (B) (1), 550): the plan as the run arms on it, its
    // page drawn and checked by the planning before the operator's yes, so a later change is one the page has not taken.
    // Only where the run's page is there at the arm (DECISIONS 800 (2)): a run armed with no page is refused nothing.
    // Its content too (`page`; fix turn P, V98-2), so a change by a shell after the arm owes the page's check; a page that
    // is not the add-on's own to read keeps no hash that can match (`''`), so its claim is refused, and the arm goes on.
    ...((await $.fs.exists(`${slashed(opsOf(ledgerPath))}/plan.html`))
      ? { pageMark: { plan: await planHashOf($, record.name), checked: true, seq: 0, page: await pageBodyHash($, `${slashed(opsOf(ledgerPath))}/plan.html`).catch(() => '') } } : {}),
  }
  // A fresh arm replaces whatever is stored, as one step: unless another session holds a loop here and its lease has
  // not lapsed. Decided on the stored value inside the step; the holder's own arm is never refused.
  // The same step prunes the store before its write (the design note, rule 8b), so nothing lands between the two: an
  // arm that is refused here prunes nothing, and a prune that fails
  // fails the step before anything of the arm is written. After the prune the step adds up the store (rule 8c): over
  // the limit nothing is written, and the arm is refused with the size. An `/ate run` that creates its record writes the
  // approval row in the same step, first (`approvalRow`). Each file is compared against the survey's prints; the
  // backlog's write is checked before anything is written, so an arm refused on it writes no file, saves no loop, and
  // leaves the session's memory as it was but for what the step's prune removed, which stays removed (docs/SPEC.md L-214).
  let approved = null as string | null
  const written = await queued(async (): Promise<Changed & { over?: StoreSize; unwritten?: string; armedHere?: LoopState }> => {
    const stored = await load($)
    if (heldByAnother(stored, lease, now)) return { before: stored, after: stored, changed: false }
    // An arm while a run is armed here (running, halted, waiting or checking) changes nothing (C43; docs/SPEC.md L-07),
    // read in this step, so a run armed since the survey refuses it too: a plain arm, and `/ate run`'s own arm, whose
    // check 5 read the stored loop outside this step, so a run armed between that read and this step is met here and
    // never saved over (fix slice F8). Every arm that reaches this step is met by it.
    if (stored !== null && stored.armed) return { before: stored, after: stored, changed: false, armedHere: stored }
    await prune($)
    const size = await storeSize($)
    if (size.bytes > STORE_LIMIT) return { before: stored, after: stored, changed: false, over: size }
    let wrote: Prints
    let compared = state
    try {
      // The backlog read again in this step, before anything is written, and seeded on that read as on the first
      // (DECISIONS 2026-10-28): each item added only where it is not held, so a write since the first read stands.
      backlog = planned(seed(await backlogFor($, seeding)))
      compared = { ...state, prints: state.prints ?? {} }
      await wroteBacklog($, compared, backlog.backlog, true)
      const approval = run?.created === true ? await approvalRow($, compared, run) : { prints: {}, decision: null }
      approved = approval.decision
      wrote = { ...approval.prints, ...(await wroteRecord($, compared, record, ledgerText, undefined, [], false)) }
      Object.assign(wrote, await wroteBacklog($, { ...compared, prints: { ...compared.prints, ...wrote } }, backlog.backlog))
    } catch (error) {
      return { before: stored, after: stored, changed: false, unwritten: errorText(error) }
    }
    const after = await save($, { ...compared, prints: { ...compared.prints, ...wrote } })
    // An arm of the root drops the run a disarm kept, and a restore its own, in this step (C40; docs/SPEC.md L-250); a
    // refused arm keeps it.
    await keyedDelete($, disarmedKey(root))
    // A fresh arming starts with nothing in the session's memory (the design note, rule 5c): the prints of an earlier
    // arming's own writes are not this one's, also when both were armed at the same time of the clock; nor does the store.
    await update($, ownPrints, () => null)
    await ownDropped($, await $.session.root(), 'the own prints were not kept')
    // Nor do the band's marks outlive their run (C14, C11): no field holds words for its first halt, and the ring holds none.
    await update($, bandFields, () => ({ fields: [], held: false }))
    await ringAt($, null)
    return { before: stored, after, changed: true }
  })
  // `/ate run`'s refusals say nothing changed, in its own words; an arm's keep theirs.
  const nothing = run === undefined ? 'Nothing was armed.' : 'Nothing changed.'
  if (written.over !== undefined) {
    const { bytes, keys, largest } = written.over
    // As the record's refusal below: the line reaches this project's events file over a finished loop the prune removed.
    await log($, { event: 'command-refused', verb, why: 'store-size', bytes, keys }, written.before !== null ? root : undefined)
    return {
      text: reply(`ATE · ${verb} refused`, `the add-on's store holds ${bytes} bytes in ${keys} keys, over the ${STORE_LIMIT} an arm allows (3 MiB of the ` +
        `4 MiB the engine takes). The largest: ${largest.join(', ')}. Asking the session in a folder to stop its run removes that loop's key. ${nothing}`),
    }
  }
  if (written.unwritten !== undefined) {
    // The step's prune may have removed a finished loop's key by now (rule 8b): the line goes to this project's events
    // file all the same where a loop was stored as the step began (DECISIONS 571).
    await log($, { event: 'command-refused', verb, why: 'record', reason: written.unwritten }, written.before !== null ? root : undefined)
    return { text: reply(`ATE · ${verb} refused`, `the run's record could not be written (${written.unwritten}). ${nothing}`) }
  }
  // The armed run's words, as `/ate run`'s check 5 words them, with the cost of a fresh arm named; a run whose holder is
  // gone names the step that takes it over (C42). `/ate run`'s own arm met here is refused in its check 5's own words and
  // verb, so the operator reads one answer whether check 5 or this step met the armed run (fix slice F8).
  if (written.armedHere !== undefined) {
    const here = written.armedHere
    const said = verb
    const phase = `phase ${indexText(here.baseline)} of ${(await readLedgerAt($, here.ledgerPath))?.rows.length ?? '?'}`
    await log($, { event: 'command-refused', verb: said, why: 'armed' })
    const gone = here.halted === null && !holdsLease(here, lease) && leaseLapsed(here, now)
    return {
      text: refusedReply(said, gone
        ? `the run ${here.run ?? here.ledgerPath} (${phase}) is armed here, and the session that held it is gone; /ate run ${here.run ?? '<its NAME>'} ` +
          'takes it over here, or ask the session to stop the run first'
        : run !== undefined
          ? `a run is armed here (${phase}); ask the session to stop the run first, or go on with resume if it is halted`
          : `a run is armed here (${phase}); go on with resume if it is halted, or ask the session to stop the run first to arm it afresh (a fresh ` +
            'arm starts the attempts and parks again from the ledger)'),
    }
  }
  if (!written.changed) {
    await log($, { event: 'command-refused', verb, why: 'held', holder: written.before?.owner ?? null })
    return { text: heldText(verb) }
  }
  await update($, followed, () => me)
  // The run's root (C73): the arm's, and a restore's, which goes through the same step.
  const armedAt = await $.session.root()
  await update($, runRoot, () => armedAt)
  armTurn = await heldTurn($)
  await log($, {
    event: 'arm', ledgerPath, index: baseline, validate, cap: state.cap ?? null, validatorModel: state.validatorModel ?? null,
    budget: state.budget ?? (run?.budgetPending === true ? 'pending' : null), stallMinutes: state.stallMinutes ?? null, timerMinutes,
    ...reserving, surveyed: Object.keys(prints).length, ...(run === undefined ? {} : { run: run.name, created: run.created, window: run.window }),
  })
  await configArmed($, state, config)
  // The approval row is logged (design note 2, item 5); a resume writes an event, not a row.
  if (approved !== null && run !== undefined) await log($, { event: 'decision-made', act: 'run', via: run.via, decision: approved })
  if (run !== undefined && !run.created) await log($, { event: 'run-resumed', run: run.name, phase: baseline })
  if (run?.restore !== undefined) await log($, { event: 'run-restored', run: run.name, phase: state.baseline, disarmedAt: run.restore.disarmedAt, stands: back !== undefined })
  await raisedLines($, written.after, backlog.fresh)
  // What the arm's reply says beside its first line: a version newer than tested, and a mode known not to be bypass.
  const notes = await armNotes($, version, state.epoch, run?.name)
  // The reply's first line is the run's bold header, from the loop as the arm left it (design note 5, B).
  const said = async (text: string) => reply(header(await viewOf($, (await load($)) ?? state)), [text, ...notes].join('\n'))
  if (reserve?.includes('deps')) {
    // The arm's own writes into the grant folder are one step of the queue, each after its compare.
    const grantFile = `${(await grantFolder($)).label}/grants.jsonl`
    const step = await change($, held => held ?? undefined, false, async held => {
      const wrote: Prints = {}
      // The grant file is read first: one that cannot be read is answered by its name.
      const records = await readGrants($).catch(() => { throw new GrantUnread(grantFile) })
      // What the manifests already hold stays allowed: one baseline per run, so a re-arm adds none.
      if (!records.some(record => record.kind === 'baseline')) {
        const names = new Set((await manifestDeps($)).flatMap(found => found.names))
        Object.assign(wrote, await appendGrant($, { kind: 'baseline', names: [...names], via: 'arm' }, held))
      }
      // A run's grant is its plan's `(fine: …)`, and names the plan as its source (DECISIONS 708): `/ate run` takes no grant word.
      const source = run === undefined ? 'arm: grant=' : `the plan TODO_${run.name}.md (## Constraints)`
      if (grants.length > 0) Object.assign(wrote, await appendGrant($, { kind: 'grant', names: grants, via: source }, held))
      // A fine package the plan no longer names is denied, with the plan as its source (DECISIONS 710 (C), 711 (b)): read
      // from the grant file itself at each run's gated arm, so a deny a failed step lost is written at the next. Only a
      // name whose last record is this plan's grant: one granted since by another way, or by another plan's run, keeps it.
      const denied = run === undefined ? [] : [...new Set(records.flatMap(record => record.names))].filter(name => {
        const last = records.findLast(record => record.names.includes(name))
        return last !== undefined && last.kind === 'grant' && last.via === source && !grants.includes(name)
      })
      if (denied.length > 0) Object.assign(wrote, await appendGrant($, { kind: 'deny', names: denied, via: source }, held))
      return wrote
    })
    // A grant folder changed by another hand since the arm's survey: nothing was written there, and the loop halts.
    if (step.failed instanceof GrantTamper) {
      await tampered($, state, step.failed.changed)
      return {
        text: await said(`ATE armed on ${ledgerPath} at phase ${String(baseline)}, and halted: governance surface changed: ` +
          `${namedOf(step.failed.changed)}. Nothing was written to the grant folder.`),
      }
    }
    // A grant file that cannot be read (the design note, rule 5c): nothing was written there, and the loop halts,
    // naming the file. Left to throw, the loop would stand armed with no baseline, no kickoff and no halt.
    if (step.failed instanceof GrantUnread) {
      const reason = `the grant file could not be read: ${step.failed.label}`
      await act($, state, { kind: 'halt', reason, banner: null })
      return { text: await said(`ATE armed on ${ledgerPath} at phase ${String(baseline)}, and halted: ${reason}. Nothing was written to the grant folder.`) }
    }
    if (step.failed !== undefined) throw step.failed
  }
  // A restored run whose course stands kicks nothing (C40): its halt is shown again, and its waits and a checker that was
  // out are armed again as a reload arms them (`rearmed`): the checker spawned once, or at its wait's end.
  if (back !== undefined && written.after !== null) {
    rearmed($, written.after, now)
    const rows = (await readLedgerAt($, ledgerPath))?.rows.length ?? '?'
    return { text: await said(`the run ${back.run ?? ''} is back as it was at its disarm (${keptPlace(back, rows)}); nothing was kicked.`) }
  }
  // The owed re-check's new round (DECISIONS 888 (5) (b)): spawned as a reload spawns a due checker; nothing is kicked.
  if (round !== null && written.after !== null) {
    rearmed($, written.after, now)
    return { text: await said(`ATE armed on ${ledgerPath}: every phase of ${record.plan ?? record.ledger} is done and its final re-check has not passed, so the re-check runs now; nothing was kicked.`) }
  }
  // A plan with no block for the first phase, or two, refuses its kick (design note 2, item 3): armed, and halted on it.
  if (startRefused !== null) {
    await act($, state, { kind: 'halt', reason: startRefused, banner: null })
    return { text: await said(`ATE armed on ${ledgerPath} at phase ${String(baseline)}, and halted: ${startRefused}.`) }
  }
  // Rows left and none runnable (S2d's Issue 2): no phase is started, so none is named; armed, and waiting on the operator
  // where open items hold the run (design note 4, sections E(4) and G), else halted, as a PASS that finds none runnable.
  if (first.kind === 'none' && first.wait !== undefined) {
    await act($, state, { kind: 'wait', banner: null, why: 'parked', waiting: first.waiting })
    return { text: await said(`ATE armed on ${ledgerPath}; ${first.waiting}.`) }
  }
  if (first.kind === 'none') {
    const reason = `nothing runnable: ${first.waiting}`
    await act($, state, { kind: 'halt', reason, banner: null })
    return { text: await said(`ATE armed on ${ledgerPath}, and halted: ${reason}.`) }
  }
  if (run === undefined) {
    const cause = operatorCause('/ate arm', armVia(origin), 'this plan run')
    return {
      text: await said(`ATE armed on ${ledgerPath} at phase ${String(baseline)}; kickoff queued.`),
      kickoff: await kickoffOf($, state, cause, async () => prompt(await kicked($, state)), firstPrompt),
    }
  }
  // `/ate run`'s kickoff (`runKickoff`).
  return { text: await said(run.started), kickoff: await runKickoff($, state, record, run.name, run.via, firstPrompt) }
}

// Where an operator's `/ate run` came from, as its kickoff and its approval row name it (design note 2, item 6); ATE's
// tool's `run` names the tool and the words that asked for it (`asked`).
function runVia(origin: string, asked: string | null = null): string {
  if (origin === 'bridge') return 'a typed command from a phone or web client'
  if (origin === 'sdk') return "the session's SDK host"
  if (origin === CHANGE_TOOL) return actVia(asked)
  return 'a typed command in the terminal'
}

// The plan an `/ate run` or ATE's tool's `run` names (DECISIONS 573, 614 (1)): the NAME given, in the spelling of its
// `TODO_<NAME>.md` at the root where the disk reads paths without case (as the arm takes the folder's, `spelledOnDisk`);
// with none given, the project's one plan, or the why: none, or the several named.
async function planNamed($: EngineInterface, root: string, given: string | null): Promise<{ name: string } | { why: string }> {
  const plans = (await $.fs.list(root).catch(() => [])).filter(entry => entry.kind !== 'dir')
    .flatMap(entry => /^TODO_([A-Za-z0-9_-]+)\.md$/.exec(entry.name)?.slice(1, 2) ?? []).sort()
  if (given !== null) {
    const same = plans.filter(each => each.toLowerCase() === given.toLowerCase())
    return { name: plans.includes(given) || same.length !== 1 ? given : same[0] as string }
  }
  if (plans.length === 1) return { name: plans[0] as string }
  return { why: plans.length === 0 ? 'the project has no plan (TODO_<NAME>.md at its root); /ate plan writes one' : `the project has ${plans.length} plans (${plans.join(', ')}): name the one to run` }
}

// The kickoff of `/ate run`'s run (design note 2, items 6 and 7; design note 1, decision 13), from the run as `state`
// holds it: the ate-phase skill, its args line the operator's act and then the phase. Where the record holds no plan or no
// such phase, the prompt: the operator's act and the phase on its first two lines, then the kick, then the orientation
// text, whose first words are the same cause. The arm's, and the held start's of ATE's tool's `run` at its time.
async function runKickoff($: EngineInterface, state: LoopState, record: RunRecord | null, name: string, via: string, firstPrompt = false): Promise<Kick> {
  const cause = operatorCause(`/ate run ${name}`, via, 'this plan run')
  const baseline = state.baseline
  const phase = record?.phases.find(each => each.n === baseline)
  const head = typeof baseline === 'number' && phase !== undefined
    ? [cause, runPhaseLine(baseline, record?.plan ?? `TODO_${name}.md`, phase.attempts, phase.title)]
    : [cause]
  return kickoffOf($, state, cause, async () => [...head, prompt(await kicked($, state))].join('\n'), firstPrompt)
}

// Check 3's words: a mode a classic hook saw that is not bypass, at the preflight or at the kickoff's own prompt hook.
// `again` is the command to type again: `run <NAME>`; `id` is this conversation's (`$.session.id()`), for the restart
// line (DECISIONS 686 (2), 544, 668).
const modeRefusal = (mode: string, again: string, id: string) =>
  `this session is in ${mode} mode, not bypass, so the run would stop at permission prompts; restart this conversation in bypass mode: ` +
  `${restartLine(id)}; or, in a session started that way, press Shift+Tab until it reads bypass, then type /ate ${again} again`

// `/ate run <NAME>` (design note 2, item 6; docs/SPEC.md L-135 to L-138), once its caller has passed the act's origin
// check: the preflight's checks in order, each refusal one line and one `command-refused` line, nothing changed; then the
// arming through `arm` with the checker on and the defaults (the survey's cap and the store's size, check 11, are the
// arm's). A record that is there is resumed; none, or `reset`, creates one from the plan's headings, every row pending.
// `asked`: the words that asked ATE's tool's `run` for it, which its via names (`runVia`).
// The run's two switches, set in planning (Phase 17 slice F §7; DECISIONS 666, 706 (F)): the plan's optional lines under
// `## Constraints`, read by their starts. `- New packages: need a yes` reserves a new package for the operator's yes
// (`reserve=deps`), its `(fine: a, b)` naming those already allowed (`grant=`); `- Context rebuild: off` turns ATE's
// rebuild after a compaction off (`rebuild=off`). With neither, a run never stops for a package and the rebuild stays on.
// The words are `arm()`'s to parse (`switchWords`); the run's record keeps what the run last armed with (DECISIONS 708).
// The Sonnet builder's line (Phase 25), `- Sonnet builder: on (from: <its source>)` in this form only, turns on its
// switch (`sonnet=on`); with none, the switches are as they were before it.
const SONNET_LINE = /^- Sonnet builder: on \(from: \S.*\)\s*$/
function planSwitches(plan: string): RunSwitches {
  const lines = plan.split(/\r?\n/)
  const from = lines.findIndex(line => /^## Constraints\s*$/.test(line))
  const to = from < 0 ? -1 : lines.findIndex((line, k) => k > from && /^## /.test(line))
  const section = from < 0 ? [] : lines.slice(from + 1, to < 0 ? undefined : to)
  const packages = section.find(line => line.startsWith('- New packages: need a yes'))
  const written = (packages === undefined ? '' : /\(fine: ([^)]*)\)/.exec(packages)?.[1] ?? '').split(',').map(each => each.trim()).filter(each => /^[^\s,()]+$/.test(each))
  // Each name as the grant file keys it (`grantName`), once (DECISIONS 711 (a)): `zod@3` is `zod` everywhere.
  const fine = [...new Set(written.map(grantName))]
  return {
    reserve: packages === undefined ? [] : ['deps'], grants: fine, rebuild: !section.some(line => line.startsWith('- Context rebuild: off')),
    ...(section.some(line => SONNET_LINE.test(line)) ? { sonnet: true as const } : {}),
  }
}
function switchWords(switches: RunSwitches): string[] {
  return [
    ...(switches.reserve.length === 0 ? [] : [`reserve=${switches.reserve.join(',')}`]),
    ...(switches.reserve.length === 0 || switches.grants.length === 0 ? [] : [`grant=${switches.grants.join(',')}`]),
    ...(switches.rebuild ? [] : ['rebuild=off']),
    ...(switches.sonnet === true ? ['sonnet=on'] : []),
  ]
}
// The switches in the reply's words; a record from before them armed with none (`/ate run` passed no switch then).
const NO_SWITCHES: RunSwitches = { reserve: [], grants: [], rebuild: true }
// The Sonnet builder is named only where `sonnet` says so: a change in which either side has it on.
const switchText = (switches: RunSwitches, sonnet = false) =>
  `${switches.reserve.includes('deps') ? `new packages need a yes${switches.grants.length === 0 ? '' : ` (fine: ${switches.grants.join(', ')})`}` : 'new packages need no yes'}, the context rebuild ${switches.rebuild ? 'on' : 'off'}` +
  (sonnet ? `, the Sonnet builder ${switches.sonnet === true ? 'on' : 'off'}` : '')
const sameSwitches = (a: RunSwitches, b: RunSwitches) =>
  JSON.stringify([[...a.reserve].sort(), [...a.grants].sort(), a.rebuild, a.sonnet === true]) === JSON.stringify([[...b.reserve].sort(), [...b.grants].sort(), b.rebuild, b.sonnet === true])

async function runCommand(
  $: EngineInterface, args: string, origin: string, firstPrompt = false, asked: string | null = null,
): Promise<{ text: string; kickoff?: Kick }> {
  const verb = 'run'
  // A refusal's line reaches the project's events file with no run armed (DECISIONS 571, 616 (3)), as a refused arm's.
  const refused = async (why: string, text: string, extra: Record<string, unknown> = {}) => {
    await log($, { event: 'command-refused', verb, why, ...extra }, await $.session.root())
    return { text: refusedReply(verb, text) }
  }
  const share = await shareRefusal($, verb)
  if (share !== null) return { text: share }
  // 1. The words. With no NAME among them (DECISIONS 561, 573 (3)), the project's one plan (`planNamed`); with none or
  // several, the why, which names them, and nothing started.
  let line = args
  if (runNameless(args)) {
    const one = await planNamed($, (await $.session.root()).replace(/\\/g, '/'), null)
    if ('why' in one) return refused('name', one.why)
    line = `${one.name} ${args}`
  }
  const words = runWords(line)
  if (words === null) return refused('usage', `usage: ${RUN_USAGE}, where <NAME> is letters, digits, _ or -`)
  // The NAME in its plan's spelling on disk (DECISIONS 614 (1)), so the run, its record and its ledger are the plan's.
  const named = await planNamed($, (await $.session.root()).replace(/\\/g, '/'), words.name)
  const name = 'name' in named ? named.name : words.name
  // 2. The version floor, as an arm reads it.
  const version = await sessionVersion($)
  if (version.kind === 'old') return refused('version', `ATE needs Claude Code ${VERSION_FLOOR} or newer; this session is ${version.version}`, { version: version.version })
  if (version.kind === 'unreadable') return refused('version', `the Claude Code version could not be read (${version.reason})`)
  // 3. The last mode a classic hook saw; with none, the kickoff's own prompt hook reads it (`modeSeen`).
  const seen = await read($, lastMode)
  if (seen !== null && seen.mode !== 'bypassPermissions') return refused('mode', modeRefusal(seen.mode, `run ${name}`, await $.session.id()), { mode: seen.mode })
  // 4. Another session's live lease; 5. a run armed here.
  const stored = await load($)
  if (heldByAnother(stored, await leaseOf($), await $.clock.now())) {
    await log($, { event: 'command-refused', verb: 'run', why: 'held', holder: stored?.owner ?? null }, await $.session.root())
    return { text: heldText('run') }
  }
  if (stored !== null && stored.armed) {
    const rows = (await readLedgerAt($, stored.ledgerPath))?.rows.length ?? '?'
    const phase = `phase ${indexText(stored.baseline)} of ${rows}`
    // A run whose holder is gone (C42; docs/SPEC.md L-242): this plan's, armed and not halted, is taken over as a start
    // takes it (`takeOver`, the restart's words); another plan's is named, with the step that takes it.
    const lease = await leaseOf($, true)
    const at = await $.clock.now()
    const mine = `${(await $.session.root()).replace(/\\/g, '/')}/todo-ops/${name}/LEDGER.md`
    if (stored.halted === null && !holdsLease(stored, lease) && leaseLapsed(stored, at)) {
      if (!samePath(stored.ledgerPath, mine)) {
        return refused('armed', `the run ${stored.run ?? stored.ledgerPath} (${phase}) is armed here, and the session that held it is gone; ` +
          `/ate run ${stored.run ?? '<its NAME>'} takes it over here, or ask the session to stop the run first`)
      }
      if ((await takeOver($, lease.id, lease, at, now => samePath(now.ledgerPath, mine) && mayTakeOver(now, lease, at))).changed) {
        void heldAtStart($, true).catch(noted($, 'a held start failed'))
        await settleDue($)
        const options = args.trim().split(/\s+/).length > 1 ? ' The options given here are not applied: the run goes on as it was armed.' : ''
        return { text: reply('ATE · run taken over', `the run ${stored.run ?? name} (${phase}) was held by a session that is gone; this session took it over, and it goes on here.${options}`) }
      }
    }
    // One plan runs at a time among many (Phase 17 slice F §5; DECISIONS 556): another plan's run names the running one.
    if (!samePath(stored.ledgerPath, mine)) {
      return refused('armed', `the run ${stored.run ?? stored.ledgerPath} (${phase}) is armed here, and one plan runs at a time; ` +
        `ask the session to stop it before ${name} runs, or go on with resume if it is halted`)
    }
    return refused('armed', `a run is armed here (${phase}); ask the session to stop the run first, or go on with resume if it is halted`)
  }
  // 6. The plan and its ledger, at the root.
  const root = (await $.session.root()).replace(/\\/g, '/')
  const base = root
  const planName = `TODO_${name}.md`
  const ledgerName = `todo-ops/${name}/LEDGER.md`
  const missing = [
    ...((await $.fs.exists(`${base}/${planName}`)) ? [] : [`no ${planName} at the project root`]),
    ...((await $.fs.exists(`${base}/${ledgerName}`)) ? [] : [`no ${ledgerName}`]),
  ]
  if (missing.length > 0) return refused('missing', `${missing.join(' and ')}; /ate plan writes both`)
  let plan: string
  let ledger: LedgerReading
  try {
    plan = await readOwn($, `${base}/${planName}`)
    ledger = readLedger(await readOwn($, `${base}/${ledgerName}`))
  } catch (error) {
    return refused('missing', `${planName} or ${ledgerName} could not be read (${errorText(error)})`)
  }
  // C69: a fence left open, or a heading that looks like a phase's but is not read as one, each named by its line.
  const faults = planFaults(plan)
  const faultWords = [
    ...(faults.fence === null ? [] : [{ line: faults.fence, words: `line ${faults.fence} opens a code fence that never closes, which hides every heading after it: close it` }]),
    ...faults.headings.map(heading => ({ line: heading.line, words: `line ${heading.line} (${heading.text}) is not read as a phase heading: write it ### Phase <n>: <title>, or as a heading under its phase` })),
  ].sort((a, b) => a.line - b.line).map(fault => fault.words)
  if (faultWords.length > 0) {
    const more = faultWords.length > 5 ? `; and ${faultWords.length - 5} more` : ''
    return refused('headings', `${planName} has phase headings ATE cannot read: ${faultWords.slice(0, 5).join('; ')}${more}`)
  }
  // 7. One ledger row per phase heading, the same numbers in the same order.
  const phases = planPhases(plan)
  const rowOf = (row: { phase: string }) => {
    const found = /\d+/.exec(row.phase)
    return found === null ? row.phase : Number(found[0])
  }
  const disagree = phasesDiffer(phases.map(phase => phase.n), ledger.rows.map(rowOf), 'the ledger')
  if (disagree !== null) return refused('ledger', `${planName} and ${ledgerName} disagree: ${disagree}`)
  // 8. Every phase's contract lines.
  const contract = contractLines(phases)
  if (contract !== null) return refused('contract', `${planName}: ${contract}`)
  // And every phase's Needs: line as the scheduler reads it (L1-2): an item of another shape is refused, not read as no need.
  const needs = needsFault(phases)
  if (needs !== null) return refused('needs', `${planName}: ${needs}`)
  // And a phase on the Sonnet builder in a plan with no Sonnet builder line (Phase 25): only the operator's ask adds it,
  // and the plan check refuses the tier without it; a plan no check passed is refused here, where the switch is read.
  const unasked = planSwitches(plan).sonnet === true ? undefined : phases.find(phase => tierOf(phase.block) === SONNET_BUILDER)
  if (unasked !== undefined) {
    return refused('sonnet', `${planName}: phase ${unasked.n} is on ${SONNET_BUILDER}, and the plan's ## Constraints carry no line ` +
      "- Sonnet builder: on (from: <the operator's answer, by its number, or the brief>); only the operator's ask adds it")
  }
  // The record: there (a resume), or none, or set aside by `reset`. One that cannot be read is check 10's.
  const recordPath = `${root}/.ate/${recordName(name)}`
  let held: RunRecord | null = null
  let unread: string | null = null
  if (!words.reset) {
    try {
      held = await readRecord($, recordPath)
    } catch (error) {
      unread = errorText(error)
    }
  }
  const resume = held !== null || unread !== null
  // 9. Open decisions: on a creation every one but PENDING rows while the ledger's row 0 is there and not done (the
  // harvest); on a resume AWAITING-YES rows only (the controller's fix, 2026-10-15).
  const decisionsPath = `${base}/todo-ops/${name}/DECISIONS.md`
  if (await $.fs.exists(decisionsPath)) {
    const logPath = `${root}/.ate/${decisionsLogName(name)}`
    const logged = loggedPrints((await $.fs.exists(logPath)) ? await readOwn($, logPath) : '')
    const zero = ledger.rows.find(row => rowOf(row) === 0)
    const harvest = !resume && zero !== undefined && zero.status !== 'done'
    const open = openDecisions(await readOwn($, decisionsPath), logged, resume).filter(each => !harvest || each.status === 'AWAITING-YES')
    const firstOpen = open[0]
    if (firstOpen !== undefined) {
      const count = `${open.length} open decision${open.length === 1 ? '' : 's'}`
      return refused('decisions', `${count} in todo-ops/${name}/DECISIONS.md, the first "${redact(firstOpen.decision).slice(0, 200)}" (${firstOpen.status})`, { open: open.length })
    }
  }
  // 10. A record whose phases differ from the plan's headings, or one that cannot be read.
  const reset = `/ate run ${name} reset starts over`
  if (unread !== null) return refused('record', `the run's record .ate/${recordName(name)} cannot be read (${unread}); ${reset}`)
  if (held !== null) {
    const differs = phasesDiffer(phases.map(phase => phase.n), held.phases.map(phase => phase.n), "the run's record")
    if (differs !== null) return refused('record', `the run's record differs from ${planName}: ${differs}; ${reset}`)
  }
  // And the plan's files committed (Phase 18 fix turn A; DECISIONS 813 (B), 773 (3)): a run created here (no record held,
  // or `reset`) in a git repository is refused while `TODO_<NAME>.md` or a path under `todo-ops/<NAME>/` stands untracked
  // or changed against HEAD (`planUncommitted`), naming them and the step that recovers: commit them by path, then ask
  // again. The reply tells the asker: ATE's tool's `run` returns it to the session, the typed command shows it to the
  // operator. No repository, no git, or a read that fails gives no check, as the claim's gate; a resume is never refused
  // here, since the run's own writes stand in the plan's folder mid-run.
  if (held === null) {
    const left = await planUncommitted($, name).catch(() => null)
    if (left !== null && left.length > 0) {
      return refused('uncommitted', `the plan's files stand uncommitted (${fivePaths(left)}), and ATE arms no run on files git does not hold: ` +
        'commit them by path, then ask for the run again', { paths: left })
    }
  }
  // The run a disarm kept (C40; docs/SPEC.md L-250): this run's, with its record held and no `reset`, is brought back by
  // the arm; any arm drops it in its step, and the reset's reply says so. Its key is the root as the session gives it, as
  // the disarm wrote it, not `root` with its slashes turned (on Windows the two differ: slice S14f's D11.2).
  const kept = await disarmedRun($, await $.session.root())
  const restore = !words.reset && held !== null && kept !== null && kept.run === name && samePath(kept.ledgerPath, `${root}/${ledgerName}`) ? kept : undefined
  // The defaults (C28): the checker on, the registered model unless `validator=`; the cap; the budget from the window.
  const window = await $.session.usage().then(usage => usage.context.window, () => null)
  // The settings files (docs/SPEC.md L-224): each setting is the word's, then `.ate/config.local.json`'s, then
  // `.ate/config.json`'s, then the computed default; `auto` counts as none. A restored run's own setting comes after the
  // word and before the files (C40). A file's Max restarts runs up to the larger of 300 and the plan's default (L3-3b).
  const config = await configTaken(configFiles($), root, window, capFor(phases.length))
  const budget = words.budget ?? restore?.budget ?? config.budget ?? budgetFor(window)
  const cap = words.cap ?? restore?.cap ?? config.cap ?? capFor(phases.length)
  const [stall, timer, model] = [
    words.stallMinutes ?? restore?.stallMinutes ?? config.stallMinutes, words.timerMinutes ?? restore?.timerMinutes ?? config.timerMinutes,
    words.validatorModel ?? restore?.validatorModel ?? config.validatorModel,
  ]
  const keptFrom = (from: string | undefined) => (from === 'word' ? 'budget=' : from ?? null)
  const given = { compact_at: words.budget, max_restarts: words.cap, wake_if_idle_for: words.stallMinutes, auto_answer_after: words.timerMinutes, checker_model: words.validatorModel }
  const [planAt, ledgerAt] = [planName, ledgerName]
  // The plan's switches (DECISIONS 666), kept on the record; a held record's that differ are a change, recorded (708).
  const switches = planSwitches(plan)
  const switchedFrom = held === null || sameSwitches(held.switches ?? NO_SWITCHES, switches) ? null : held.switches ?? NO_SWITCHES
  const record = {
    ...(held ?? seedRecord({ name, plan: planAt, ledger: ledgerAt, epoch: null, reading: { ...ledger, rows: [] }, phases })), switches,
  }
  const started = runStarted({
    plan: planAt, phases: phases.length, model: model ?? 'opus', cap, budget,
    window: typeof window === 'number' ? window : null,
    from: words.budget !== undefined ? 'budget='
      : restore?.budget !== undefined ? keptFrom(restore.configFrom?.compact_at)
        : config.budget !== undefined ? config.from.compact_at ?? null : null,
  }) + (words.reset && kept !== null ? `; the run ${kept.run ?? ''} kept at its disarm is dropped` : '')
  const armWords = [
    ledgerAt, 'validate', `cap=${cap}`, ...(budget === null ? [] : [`budget=${budget}`]),
    ...(stall === undefined ? [] : [`stall=${stall}`]),
    ...(timer === undefined ? [] : [`timer=${timer}`]),
    ...(model === undefined ? [] : [`validator=${model}`]),
    ...switchWords(switches),
  ].join(' ')
  const armed = await arm($, armWords, origin, {
    name, record, created: held === null, via: runVia(origin, asked), version, started, budgetPending: budget === null,
    window: typeof window === 'number' ? window : null, config,
    configFrom: restore === undefined ? armFrom(given, config) : { ...(restore.configFrom ?? {}), ...armFrom(given, { ...config, from: {} }) },
    ...(restore === undefined ? {} : { restore }),
  }, firstPrompt)
  // A change of the switches since the run last armed (DECISIONS 708): one line, before and after, and one sentence.
  const now = switchedFrom === null ? null : await load($)
  if (switchedFrom === null || now === null || !now.armed || now.run !== name) return armed
  await log($, { event: 'run-switches-changed', run: name, before: switchedFrom, after: switches })
  const sonnet = switchedFrom.sonnet === true || switches.sonnet === true
  return { ...armed, text: `${armed.text}\nThe plan's switches changed since this run last armed: before, ${switchText(switchedFrom, sonnet)}; now, ${switchText(switches, sonnet)}.` }
}

// A budget an `/ate run` left pending (design note 2, item 6): set at the first main-loop turn's end that reaches the
// decision, by the arm's order (S13e-7): Compact at's number in the settings files as the run last read them
// (`configSeen`: this machine's file where it holds the key, else the project's; `auto` gives none), at or inside its
// ends with that end's window; else from that end's read of the window, else BUDGET_FALLBACK. One `budget-set` line, with
// the file where one gave the number, and the run's `configFrom` naming it. The run as it then stands.
async function budgetSet($: EngineInterface, state: LoopState, window: unknown): Promise<LoopState> {
  if (state.budgetPending !== true) return state
  const fallback = budgetFor(window) ?? BUDGET_FALLBACK
  let set: { budget: number, file?: string } = { budget: fallback }
  const step = await change($, now => {
    if (!sameRun(now, state) || now.budgetPending !== true) return undefined
    const scope: ConfigScope = now.configSeen?.local?.compact_at !== undefined ? 'local' : 'shared'
    const value = now.configSeen?.[scope]?.compact_at
    const [lo, hi] = settingEnds('compact_at', 0, window)
    set = value === undefined || value === 'auto' ? { budget: fallback } : { budget: Math.min(Math.max(Number(value), lo), hi), file: CONFIG_FILES[scope] }
    // A run stored before S13e-3 keeps no `configFrom`: the file names Compact at's row alone, each other key '' (none).
    const from = now.configFrom ?? Object.fromEntries(SETTING_KEYS.map(key => [key, '']))
    return { ...now, budget: set.budget, budgetPending: false, ...(set.file === undefined ? {} : { configFrom: { ...from, compact_at: set.file } }) }
  }, true)
  if (!step.changed) return state
  await log($, { event: 'budget-set', budget: set.budget, window: typeof window === 'number' ? window : null, ...(set.file === undefined ? {} : { file: set.file }) })
  return { ...state, budget: set.budget, budgetPending: false }
}

// The session's Claude Code version, judged (docs/SPEC.md L-97): a call that rejects is an unreadable version.
async function sessionVersion($: EngineInterface): Promise<VersionVerdict> {
  try {
    return versionVerdict((await $.session.version()).version)
  } catch (error) {
    return { kind: 'unreadable', reason: redact(error instanceof Error ? error.message : String(error)).slice(0, 200) }
  }
}

// The restart line (DECISIONS 544, 668): the one line that reopens this very conversation in bypass mode, by its id
// (`$.session.id()`), so it reopens this one even where other sessions work in the same folder.
const restartLine = (id: string) => `claude --dangerously-skip-permissions --resume ${id}`
// A stored run this session would resume by itself while it is not in bypass mode (Phase 17 slice F §2; DECISIONS 558,
// 544): the run stays armed and its lease is not this session's; the restart line is said once a run's arming, by a toast
// and one `resume-held` line, and its words answer the kick's own prompt hook where that hook blocks the kick.
async function resumeHeld($: EngineInterface, mode: string, epoch: number | undefined, seenBy: string): Promise<string> {
  const text = `ATE: this session is in ${mode} mode, not bypass, so the run waits here, armed. To go on, restart this conversation in bypass mode: ${restartLine(await $.session.id())}`
  const told = await read($, resumeTold)
  if (told !== null && told.epoch === epoch) return text
  await update($, resumeTold, () => ({ epoch }))
  await log($, { event: 'resume-held', mode, seenBy })
  say($, 'toast', text)
  return text
}

// The warning for a session that is not in bypass mode (docs/SPEC.md L-98).
const modeWarning = (mode: string) =>
  `ATE: this session is in ${mode} mode, not bypass; the run will stop at permission prompts. Start Claude Code with claude --dangerously-skip-permissions.`

// An arm's lines after its first (docs/SPEC.md L-97, L-98), each with its event line: a version newer than the one
// tested; a known mode other than bypass. With no mode known yet (a typed first command; every driver run), the
// arming is marked, and its kickoff's own `classic.UserPromptSubmit` gives the warning; for `/ate run <run>`, the refusal.
async function armNotes(
  $: EngineInterface, version: VersionVerdict, epoch: number | undefined, run?: string,
): Promise<string[]> {
  const notes: string[] = []
  if (version.kind === 'untested') {
    notes.push(`ATE was tested on ${VERSION_TESTED}; this is ${version.version}.`)
    await log($, { event: 'version-untested', version: version.version, tested: VERSION_TESTED })
  }
  const seen = await read($, lastMode)
  await update($, modeAwaited, () => (seen === null ? { epoch, ...(run === undefined ? {} : { run }) } : null))
  if (seen !== null && seen.mode !== 'bypassPermissions') {
    notes.push(modeWarning(seen.mode))
    await log($, { event: 'mode-warning', mode: seen.mode, on: 'arm', seenBy: seen.hook })
  }
  // Yolo (design note 1, section 0b; decision 20): the first arm in a profile whose yolo was never chosen says what it
  // opens, once; every later arm in yolo says it is on.
  if (await yoloOn($)) {
    if ((await $.store.get(YOLO_TOLD)) === true) notes.push('ATE: yolo is on (the /config menu turns it off).')
    else {
      notes.push(YOLO_DEFAULT_TEXT)
      await log($, { event: 'yolo-default' })
      await $.store.set(YOLO_TOLD, true)
    }
  }
  return notes
}

// The office-hours setting (design note 4, section H): one record per profile in the store. A record the grammar would
// not take, read back in its own words, is no setting.
async function readHours($: EngineInterface): Promise<HoursSetting | null> {
  const held = await $.store.get(HOURS_KEY)
  if (!isRecord(held) || held.schema !== 1) return null
  return 'hours' in parseHours(hoursEcho(held as HoursSetting).split(' ')) ? (held as HoursSetting) : null
}

// The pop-up (design note 4, section I): one Windows toast through the shipped script, `host/toast.ps1`, with both texts
// redacted whole, then cut, before the call. Exit 0 is `popup-sent`; anything else, or a throw, is `popup-failed`, and
// nothing else happens: it never throws and never halts. Off Windows (the session root's shape) it is only logged.
// True where it was sent.
async function popup($: EngineInterface, kind: string, shown: PopupText): Promise<boolean> {
  try {
    if (platformOf(await $.session.root()) !== 'win32' && !(await shareRoot($))) {
      await log($, { event: 'popup-skipped', why: 'platform' })
      return false
    }
    const system = (await $.env.get('SystemRoot')) || 'C:\\Windows'
    const ran = await $.process.run([
      `${system}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe`, '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', `${$.plugin.root}/host/toast.ps1`, '-Title', redact(shown.title).slice(0, 100), '-Text', redact(shown.text).slice(0, 400),
    ], { timeoutMs: 60_000 })
    if (ran.exitCode === 0) {
      await log($, { event: 'popup-sent', kind, items: shown.items, runs: shown.runs })
      return true
    }
    await log($, { event: 'popup-failed', kind, reason: redact(ran.stderr.trim() || `exit ${ran.exitCode}`).slice(0, 200) })
  } catch (error) {
    await log($, { event: 'popup-failed', kind, reason: redact(error instanceof Error ? error.message : String(error)).slice(0, 200) })
      .catch(noted($, 'a pop-up failed'))
  }
  return false
}

// This machine's offset at a clock ms, in minutes west of UTC, as each pop-up reckons local time by it.
const machineOffset = (ms: number) => new Date(ms).getTimezoneOffset()

// What one step raised or halted, from the session that holds the run (section I): one pop-up at once inside the run's
// own window (its snapshot, section H), else `popup-deferred`, and the next start lists it. A run with no office hours
// pops up nothing.
async function popupNow($: EngineInterface, loop: LoopState, kind: string, ids: string[], shown: () => PopupText, notice = kind) {
  const hours = loop.hours ?? null
  if (hours === null) return
  const now = await $.clock.now()
  if (!inHours(hours, now, machineOffset)) {
    await log($, { event: 'popup-deferred', kind, ids })
    return
  }
  // The notification level filters after office hours (DECISIONS 874 (5)).
  if (!(await noticeGoes($, notice, 'popup'))) return
  await popup($, kind, shown())
}

// What waits across the profile's projects, for the start pop-up: every armed run of the store (`loop:<root>`), its open
// items read from its backlog by absolute path (none where it cannot be read), and its halt; each text redacted whole.
async function waitingRuns($: EngineInterface): Promise<Waiting[]> {
  const runs: Waiting[] = []
  for (const key of (await $.store.keys()).filter(each => each.startsWith('loop:')).sort()) {
    const loop = (await $.store.get(key)) as LoopState | undefined
    if (!isRecord(loop) || loop.armed !== true) continue
    const root = key.slice('loop:'.length).replace(/\\/g, '/')
    const backlog = await $.fs.read(`${root}/.ate/${backlogName(nameOf(loop))}`).then(text => parseBacklog(text)).catch(() => null)
    const items = (backlog?.items ?? []).filter(item => item.status === 'open').map(item => ({ kind: item.kind, id: item.id, text: redact(item.text) }))
    runs.push({ project: projectOf(root), name: nameOf(loop), items, halted: typeof loop.halted === 'string' ? redact(loop.halted) : null, paused: loop.haltBy === 'pause' })
  }
  return runs
}

// The start of a window (section I), at `session.start` and on the minute tick of every session with ATE loaded: with
// office hours set, the window open now, begun after they were set, and with no ballot yet is elected in the store (a
// window that began before the hours' `setAt` sends no start pop-up, docs/SPEC.md L-198; outside a window none is, and
// its items wait for the next start, `popupNow`'s rule, L1-4). This session
// writes its ballot, waits 250 ms and up to 500 more, and reads again; the session whose ballot stands sends the one
// pop-up (or logs that nothing waits) and writes `sent`. So one per window per profile, across sessions and projects,
// on the profile's current hours (they are not a run's).
async function popupTick($: EngineInterface, me: string): Promise<void> {
  const hours = await readHours($)
  if (hours === null) return
  const now = await $.clock.now()
  const ballot = startBallot(popupOf(await $.store.get(POPUP_KEY)), hours, now, machineOffset, me, await isoNow($))
  if (ballot === null || ballot.lastWindow === null) return
  const due = ballot.lastWindow.startAt
  await $.store.set(POPUP_KEY, ballot)
  await $.clock.sleep(ballotWait(Math.random()))
  const read = popupOf(await $.store.get(POPUP_KEY))
  if (read?.lastWindow?.startAt !== due || read.lastWindow.by !== me) {
    await log($, { event: 'popup-skipped', why: 'elected-elsewhere' })
    return
  }
  const shown = startText(await waitingRuns($))
  if (shown === null) await log($, { event: 'popup-skipped', why: 'nothing-waiting' })
  // The notification level filters after the hours and the election (DECISIONS 874 (5)); a start it holds back is settled.
  const goes = shown !== null && (await noticeGoes($, 'start', 'popup'))
  const sent = goes && (await popup($, 'start', shown))
  // Nothing waiting, or no pop-up off Windows, is no failure: that ballot is settled, never tried again (L2-48-1). A
  // second try not sent is told here, once.
  const settled = !sent && (shown === null || !goes || (platformOf(await $.session.root()) !== 'win32' && !(await shareRoot($))))
  await $.store.set(POPUP_KEY, { ...read, lastWindow: { ...read.lastWindow, sent, ...(settled ? { settled: true as const } : {}) } })
  if (!sent && !settled && read.lastWindow.tries === 2) await notice($, 'start-failed', 'ATE: the start pop-up of your office hours could not be shown; /ate status shows what waits.')
}

// The store key that says the profile's person was told of yolo (its default said once, or yolo set).
const YOLO_TOLD = 'yolo:told'
const YOLO_DEFAULT_TEXT = 'ATE: yolo is on: rule files, settings, hooks and skills are open to the agent and logged. The /config menu turns it off.'

// A classic hook's `permission_mode` (design note 1, item 3; docs/SPEC.md L-98), kept as the session's last known mode.
// While this session holds an armed run, a change is a `mode-changed` line, never a second warning. The first
// `classic.UserPromptSubmit` after an arm that knew no mode is its kickoff's: there the warning is given, once. A run
// armed by `/ate run` is disarmed there instead (design note 2, item 6, check 3): the refusal is a toast and a
// `run-refused` line, and the text it answers is the prompt hook's block. null where nothing is blocked.
async function modeSeen($: EngineInterface, hook: string, mode: unknown): Promise<string | null> {
  if (typeof mode !== 'string' || mode === '') return null
  const at = await $.clock.now()
  const before = await read($, lastMode)
  await update($, lastMode, () => ({ mode, hook, at }))
  const loop = await load($)
  const isHeld = loop !== null && loop.armed && loop.owner === (await $.session.id())
  if (isHeld && before !== null && before.mode !== mode) await log($, { event: 'mode-changed', from: before.mode, to: mode, hook })
  if (hook !== 'classic.UserPromptSubmit') return null
  const awaited = await read($, modeAwaited)
  if (awaited === null) return null
  await update($, modeAwaited, () => null)
  if (!isHeld || loop?.epoch !== awaited.epoch || mode === 'bypassPermissions') return null
  // A take's kick (Phase 17 slice F §2; DECISIONS 558): resuming is not starting a run, so it stays armed; the kick is
  // blocked, and the lease goes back to the holder the take took it from, lapsed (`beat: 0`), so this session holds
  // nothing and a restart in bypass mode takes it at once.
  const back = awaited.resume
  if (back !== undefined) {
    const id = await $.session.id()
    await change($, now => (now !== null && now.armed && now.epoch === awaited.epoch && now.owner === id ? { ...now, owner: back.owner, mark: back.mark, beat: 0 } : undefined))
    return resumeHeld($, mode, awaited.epoch, hook)
  }
  if (awaited.run !== undefined) {
    const refusal = modeRefusal(mode, `run ${awaited.run}`, await $.session.id())
    const text = `ATE: run refused: ${refusal}. The run is disarmed.`
    // The line goes while the run is still stored, so it lands in the run's event log, as a disarm's does.
    await log($, { event: 'run-refused', why: 'mode', mode, run: awaited.run, seenBy: hook })
    await change($, now => (now !== null && now.epoch === awaited.epoch ? null : undefined))
    // The toast leads with its word (design note 5, A4); the prompt hook's block keeps the reply's words.
    say($, 'toast', `run refused · ${refusal}; the run is disarmed`)
    return text
  }
  say($, 'toast', modeWarning(mode).replace(/^ATE: /, 'warning · '))
  await log($, { event: 'mode-warning', mode, on: 'kickoff', seenBy: hook })
  return null
}

// What follows a failed gating hook's answer (design note 1, item 1; docs/SPEC.md L-95): a `hook-failed` line, and
// where the hook lost a loop decision, a halt of the armed run here, with a toast. A run whose lease another live
// session holds is that session's to watch: it is not halted from here. Best effort: a store that fails fails the
// halt too, and that is only noted.
async function failedHook($: EngineInterface, failed: Failed) {
  try {
    const stored = await load($)
    const halts = failed.halt && stored !== null && stored.armed && stored.halted === null
      && !heldByAnother(stored, await leaseOf($), await $.clock.now())
    await log($, { event: 'hook-failed', hook: failed.hook, reason: failed.reason, halt: halts })
    if (halts && stored !== null) await act($, stored, { kind: 'halt', reason: failed.reason, banner: null }, { pending: null })
    // With nothing armed, a rulebook not sent shows one toast until a read lands (C75; docs/SPEC.md L-260).
    if (failed.hook === 'prompt.compose' && !stored?.armed && !(await read($, rulebookToasted))) {
      await update($, rulebookToasted, () => true)
      await notice($, 'rulebook-unsent', `ATE: this prompt went to Claude without the rulebook: ${failed.reason}`)
    }
  } catch (error) {
    noted($, `${failed.hook} failed, and what follows its failure failed too`)(error)
  }
}

// A failed hook's catch hands what follows to a timer, so its answer never waits on the store; a timer that cannot be
// set leaves the failure unrecorded, and the answer stands.
function later($: EngineInterface): Later {
  return failed => {
    try {
      $.clock.after(0, () => void failedHook($, failed))
    } catch {
      // Nothing to do: see above.
    }
  }
}

// The lease heartbeat: only the holding process beats; a stale beat lets a restarted session take over. It beats for the
// id this process's lease follows (`followed`): the id it last wrote as `owner` (the arm, a takeover, the
// gate's clear, the wait's take), or its start's (`me`) where it wrote none, whatever id is read at the call. A `/clear`
// noted here of that id moves it, and `owner`, to the id read at the call (C21); an id that turns with no `/clear` beats
// nothing new. A marked lease is beaten by its own process alone (C24), so a `/resume` away keeps beating the run's own
// lease while this process lives (C23's "Stays put"); a lease this process lapsed as it left (`beat: 0`, C17) is not.
async function heartbeat($: EngineInterface, me: string) {
  if (await sessionGone($, me)) return
  const at = await $.clock.now()
  const lease = await leaseOf($)
  // A `/resume` away (C23; `beside`) beats the run's own id, which the conversation in view's `$.state` does not hold.
  const away = beside.away
  const was = away?.owner ?? ((await read($, followed)) || me)
  const id = away === null && lease.cleared === was ? lease.id : was
  await change($, now => (now === null || !now.armed || now.beat === 0 || !holdsLease(now, { ...lease, id }) ? undefined : { ...now, owner: id, beat: at }), true)
  beside.held = { owner: id, mark: lease.mark }
  if (away !== null) await awayKept($, away, lease.id)
  if (id !== was) await update($, followed, () => id)
  await lapsedTaken($)
  // The run's agents out, asked of the host at each beat (C09, C73; `agentsChecked`).
  await agentsChecked($).catch(noted($, "the run's agents could not be checked"))
}
// While away (C23), at each beat: the away ends where the stored run is no longer its lease (taken, disarmed, or moved
// to the id in view by a press here), or where the run's own id is back in view, its mark and id then written into that
// conversation's `$.state`, so the lease reads as this process's there, and the run drawn there: that `$.state` holds no
// draw of the away, so the minute tick's compare sees no change, and the band and the status line kept the away's words
// (S14l's D4.2).
async function awayKept($: EngineInterface, away: { owner: string; mark: string }, inView: string) {
  const stored = await load($)
  const kept = stored !== null && stored.armed && stored.owner === away.owner && stored.mark === away.mark
  if (kept && inView !== away.owner) return
  if (kept) {
    await update($, leaseMark, () => away.mark)
    await update($, followed, () => away.owner)
  }
  beside.away = null
  if (kept) await redraw($).catch(noted($, 'redraw failed'))
}
// The beat's look at the session (C06, C01; `sessionHere`): in a process whose start was under the REPL, the terminal
// among the surfaces marks the session seen; once seen, the second beat in a row without it marks the session gone from
// this process, so the start-up window, before the REPL is drawn, is never judged. There the lease this process holds
// under the id it follows lapses in one quiet write, its owner and mark kept, as at an exit (C17), and one `session-left`
// line is written. True where the session is gone, so nothing beats.
async function sessionGone($: EngineInterface, me: string): Promise<boolean> {
  const here = await read($, sessionHere)
  if (here.gone) return true
  if (!here.repl) return false
  const surfaces = await $.session.surfaces()
  const drawn = surfaces.includes('terminal')
  // Agent view's client (`viewOnly`) is known by it after a switch of conversation, which `$.state` may not outlive.
  if (drawn) beside.drawn = true
  const missed = drawn ? 0 : here.seen ? here.missed + 1 : 0
  if (missed < 2) {
    if (drawn !== here.seen || missed !== here.missed) await update($, sessionHere, held => ({ ...held, seen: held.seen || drawn, missed }))
    return false
  }
  const holder = { ...(await leaseOf($)), id: beside.away?.owner ?? ((await read($, followed)) || me) }
  const step = await change($, now => (now !== null && now.armed && holdsLease(now, holder) ? { ...now, beat: 0 } : undefined), true)
  await update($, sessionHere, held => ({ ...held, missed, gone: true }))
  await log($, { event: 'session-left', surfaces: [...surfaces], lapsed: step.changed })
  return true
}
// A lease its holder let go as it left (`beat: 0`: an exit, C17, or a session gone from its process, C06) is taken at
// this process's next beat (C01), as the minute tick takes it (`tickTake`), so after ← and back the session that shows
// the run holds it within a beat; the held steps and what came due then go as at the press.
async function lapsedTaken($: EngineInterface) {
  const stored = await load($)
  if (stored === null || stored.beat !== 0 || !(await takenOnTick($, { seen: null }, stored))) return
  void heldAtStart($, true).catch(noted($, 'a held start failed'))
  await settleDue($)
  await redraw($).catch(noted($, 'redraw failed'))
}

// The takeover, the start's and the minute tick's alike (C18): one step decided on the stored value, so nothing written
// meanwhile is lost (docs/SPEC.md L-38), the lease this process's from here (its mark beside `owner`, C21, C24); a claim
// the old process was checking is checked again, so the checker is due from this write (S10p, finding 2). Where it took
// the run, the operator sees it (a toast; the status line keeps the run's own line) and the event line carries both
// versions; a validator that died with the old process is started again, since the ledger has
// already moved; with no claim waiting, the phase is kicked again; a run that waits on the operator (design note 4, section E(4)) has no phase to kick.
const TOOK_OVER = 'ATE took the run over from a session that ended'
// Its words: the restart's (the start's and the tick's takes), or the press's (`takePressed`), whose line also names the
// holder it moved the run from and that holder's last beat.
type TakeWords = { event: string; toast: string; cause: string; named: boolean }
const RESTARTED: TakeWords = { event: 'resume-after-restart', toast: TOOK_OVER, cause: 'a resume after a restart: this session took the run over', named: false }
async function takeOver($: EngineInterface, me: string, lease: Lease, at: number, may: (now: LoopState) => boolean, words = RESTARTED): Promise<Changed> {
  // A process whose session left it takes nothing (C06): it has no session to run the run's steps.
  const gone = (await read($, sessionHere)).gone
  // Resume by itself (Phase 17 slice F §2; DECISIONS 558, 544): a take with no press (the start's, the tick's, a typed
  // `/ate run`'s) in a session a classic hook saw in a mode that is not bypass takes nothing and says the restart line
  // once; with no mode seen yet, the kick's own prompt hook checks it (`modeAwaited`'s `resume`, in `modeSeen`).
  const seenMode = words === RESTARTED ? await read($, lastMode) : null
  const notBypass = seenMode !== null && seenMode.mode !== 'bypassPermissions' ? seenMode.mode : null
  const withheld: { run: LoopState | null } = { run: null }
  const takeover = await change($, now => (!gone && now !== null && may(now) && (notBypass === null || ((withheld.run = now) === null))
    ? { ...unmarked({ ...now, owner: me, mark: lease.mark, beat: at, pending: null }),
      ...(now.pending !== null || (now.checkerDue === true && (now.usage?.checker ?? null) !== null) ? { checkerDue: true } : {}),
      ...(now.pending === null && now.checkerDue === true && now.dueRetried === true ? { checkerDue: true, dueRetried: true as const } : {}),
      // The final re-check due with none out is kept due as the one more checker is (DECISIONS 885 (6)).
      ...(now.pending === null && now.checkerDue === true && (now.recheck ?? null) !== null ? { checkerDue: true } : {}),
      ...(now.wake?.escape === true ? { wake: now.wake } : {}), ...(typeof now.keptKick === 'string' ? { keptKick: now.keptKick } : {}),
      ...(now.usage !== undefined && now.usage !== null && now.usage.until > at ? { usage: now.usage } : {}),
      ...((now.heldCheck ?? null) === null ? {} : { heldCheck: now.heldCheck }) }
    : undefined))
  const held = takeover.before
  const resumed = takeover.after
  if (notBypass !== null && withheld.run !== null) await resumeHeld($, notBypass, withheld.run.epoch, 'take')
  if (!takeover.changed || held === null || resumed === null) return takeover
  if (words === RESTARTED && seenMode === null) {
    await update($, modeAwaited, () => ({ epoch: resumed.epoch, resume: { owner: held.owner ?? null, mark: held.mark ?? null } }))
  }
  // The run's root (C73): the one the takeover's step read and wrote it under.
  const takenAt = await $.session.root()
  const recheck = held.pending?.index ?? null
  // Two windows (Phase 17 slice F §1; code map §2.5; DECISIONS 679 (2)): both may see the run lapsed and write their take,
  // and the later write stands. Each timer the take sets reads the run again first (`takeBallot`, once for them all): a
  // take that no longer stands is lost, its one `take-lost` line written and the band drawn, which then reads the run as
  // the other window's; nothing more of the take's own follows (no kick, no checker, no owed turn dropped, no root, follow
  // or take line). Where it stands, those go at the first timer, and the winner's kick still comes at 3 s. A run armed
  // anew since (another epoch) is not the take's: none of the take's own writes go on it, and the timers' steps judge
  // it by their own checks, as before. A read that fails judges nothing: the take's write landed, and the kick's own
  // check reads the run again.
  let ballot: Promise<boolean> | null = null
  const stands = () => (ballot ??= (async () => {
    const seen = await load($).then(run => ({ run }), () => null)
    const vote = seen === null ? { goes: true as const } : takeBallot({ owner: me, mark: lease.mark }, seen.run)
    if (!vote.goes) {
      await log($, { event: vote.event, why: vote.why })
      await redraw($).catch(noted($, 'redraw failed'))
      return false
    }
    if (seen !== null && seen.run !== null && seen.run.epoch !== resumed.epoch) return true
    // The take kicks the phase itself, so a turn owed here is not decided after it (S13aa, C61; `owedGone`).
    await owedGone($, 'the run was taken', false).catch(noted($, 'an owed turn could not be dropped'))
    await update($, runRoot, () => takenAt)
    await update($, followed, () => me)
    // The checker or the kick goes where the take landed, even where its line throws: on a press or the tick's take,
    // nothing else spawns it or kicks the run in this process.
    await tookLine($, held, me, held.pending, recheck ?? due, words).catch(noted($, 'the take line could not be written'))
    return true
  })())
  // The ballot's own wait (`ballotWait`), drawn once: the ballot is never read before it (DECISIONS 683 (3)), so a timer
  // due sooner (an Escape's wake already due, a usage wait ending within it) waits for it, and another window's take
  // written within the wait wins. Its own timer judges a take with no timer of its own below.
  const wait = ballotWait(Math.random())
  const after = (ms: number, then: () => unknown) => $.clock.after(Math.max(ms, wait), async () => {
    if (await stands()) await then()
  })
  $.clock.after(wait, () => void stands())
  // An Escape's beat outlives the restart (C71): its stored wake is kept, the beat written from the run as the aborted
  // turn writes it, and the wake armed for the time left in place of the kick, so the run goes on at the operator's
  // message or at its wake. A ⏳ wake is dropped and the phase kicked, as before. A refused kick kept due (C78) keeps the
  // beat the same way, in place of the kick: it goes at the operator's next message.
  const wake = resumed.wake ?? null
  const keptKick = resumed.keptKick ?? null
  if (wake !== null || keptKick !== null) {
    await update($, escapeBeat, () => ({ epoch: resumed.epoch, baseline: resumed.baseline }))
    await redraw($).catch(noted($, 'redraw failed'))
  }
  if (wake !== null) after(Math.max(0, wake.at - at), () => wakeTaken($, wake.at))
  // A usage wait whose end is ahead is kept the same way (C29): armed for the time left in place of the kick, which would
  // meet the limit and wait again, spending a request.
  const usage = resumed.usage ?? null
  if (usage !== null) after(Math.max(0, usage.until - at), () => usageTaken($, usage.until, resumed.epoch))
  // A checker's wait (C32) keeps its due checker: armed above where its end is ahead, and where its end has passed, its
  // checker is spawned here in place of the kick, which `kick`'s check refuses while a checker is due.
  const waited = held.usage?.checker ?? null
  // The one more checker a reply with no verdict made due, with none out and no wait of its own holding it (one the old
  // process never started, C06; Phase 14's F8), is spawned here in place of the kick, as one out is; its spawn reads its
  // mark from the run. A claim's checker due with none out is dropped and the phase kicked, as before (S10r).
  const due = recheck === null && waited === null && resumed.dueRetried === true && typeof resumed.baseline === 'number' ? resumed.baseline : null
  // The final re-check due with none out and no wait holding it (DECISIONS 885 (6)) is spawned here in place of the kick,
  // never dropped for one: the run's phases are all done.
  const finalDue = recheck === null && waited === null && resumed.checkerDue === true && (resumed.recheck ?? null) !== null && typeof resumed.baseline === 'number' ? resumed.baseline : null
  if (recheck !== null) after(500, () => spawnValidator($, resumed, recheck))
  else if (waited !== null && usage === null && resumed.checkerDue === true) after(500, () => spawnValidator($, resumed, waited.index, waited.retried))
  else if (due !== null) after(500, () => spawnValidator($, resumed, due))
  else if (finalDue !== null) after(500, () => spawnValidator($, resumed, finalDue))
  // A Clear halt whose write landed and whose `checkHeld` did not (C09: its process ended between) keeps the checker a
  // halt kept on the run: the take finishes that clear, as `clearedKick` does, and kicks only where it hands nothing on.
  else if (wake === null && keptKick === null && usage === null && typeof resumed.waiting !== 'string') {
    after(3000, async () => {
      if ((await checkHeld($, resumed).catch(noted($, 'a held checker could not be handed on'))) !== true) await kick($, resumed, 'resume', loopCause(words.cause))
    })
  }
  return takeover
}
async function tookLine($: EngineInterface, held: LoopState, me: string, droppedPending: LoopState['pending'], recheck: LedgerIndex | null, words: TakeWords) {
  const version = await $.session.version().then(host => host.version, () => null)
  const addonVersion = (await addonNow($)).version
  await log($, {
    event: words.event, previousOwner: held.owner ?? null, me, ...(words.named ? { holder: held.owner ?? null, beat: held.beat ?? null } : {}), droppedPending, recheck, version, addonVersion,
    ...(await measure($)),
  })
  // A restart's takeover is ATE's own notice; the press's take answers the operator's press (DECISIONS 874 (5)).
  if (words !== RESTARTED || await noticeGoes($, 'take', 'toast')) {
    say($, 'toast', words.toast)
  }
}

// The press `[ Take the run here ]` (C01's fix (3), C51; DECISIONS 2026-11-17; docs/SPEC.md L-237), in a session that does
// not hold the stored armed or halted run, whether the old lease still beats or has lapsed since the draw: one step moves
// the lease here (owner, this process's mark, beat). An armed run then takes the start's takeover's next step (`takeOver`,
// with the press's words), and its held step and what came due go as at the tick's take; a halted one (a ⏸️ or another
// halt) moves its lease alone, its halt, gate and open items kept, nothing kicked and no check started. The box is drawn
// again as the holder's. The old process finds the lease gone at its next beat, turn end, kick or tool call (`holdsLease`).
const TOOK_HERE = 'ATE moved the run to this session'
const NOTHING_TO_TAKE = 'ATE: nothing to take; this session holds the run already, or no run is armed here'
const PRESSED: TakeWords = { event: 'take-pressed', toast: TOOK_HERE, cause: 'the press [ Take the run here ]: this session took the run over', named: true }
// A press in a session a classic hook saw in a mode that is not bypass (DECISIONS 686 (3), 544, 558): a run still needs
// bypass mode, so it takes nothing, halted run or not, and its reply at every press is the restart line. With no mode
// seen, the press goes as before and marks no mode to wait for: the next prompt there is the person's own. Each refused
// press logs one `take-refused` line beside its toast (DECISIONS 690 (1), 546: the record stays in the events file).
const pressModeText = (mode: string, id: string) =>
  `ATE: this session is in ${mode} mode, not bypass, so it takes no run. To take the run here, restart this conversation in bypass mode: ${restartLine(id)}`
async function takePressed($: EngineInterface): Promise<void> {
  const stored = await load($)
  if (stored === null || !(stored.armed || stored.halted !== null) || holdsLease(stored, await leaseOf($))) {
    say($, 'toast', NOTHING_TO_TAKE)
    return
  }
  const seen = await read($, lastMode)
  const outside = seen === null || seen.mode === 'bypassPermissions' ? null : seen.mode
  if (outside !== null) {
    say($, 'toast', pressModeText(outside, await $.session.id()))
    await log($, { event: 'take-refused', why: 'mode', mode: outside })
    return
  }
  const lease = await leaseOf($, true)
  const at = await $.clock.now()
  const elsewhere = (now: LoopState) => (now.armed || now.halted !== null) && !holdsLease(now, lease)
  const moved = await change($, now => (now !== null && now.halted !== null && elsewhere(now) ? { ...now, owner: lease.id, mark: lease.mark, beat: at } : undefined))
  if (moved.changed && moved.before !== null) {
    await update($, followed, () => lease.id)
    await tookLine($, moved.before, lease.id, null, null, PRESSED)
  } else if ((await takeOver($, lease.id, lease, at, now => now.halted === null && elsewhere(now), PRESSED)).changed) {
    void heldAtStart($, true).catch(noted($, 'a held start failed'))
    await settleDue($)
  } else {
    say($, 'toast', NOTHING_TO_TAKE)
    return
  }
  await redraw($).catch(noted($, 'redraw failed'))
}

// The minute tick's takeover (C18), in a session that does not hold the stored run, by `tickTake`'s rule, on the
// sweep's read: the id read at the call (a `/clear` since the start moved it); the mark made only once a take is due,
// since a check never writes `$.state`; the step decides again on the stored value with the same sighting, so a beat
// written meanwhile takes nothing. What the guard saw (`lapse`) is this process's alone, kept by the start's closure.
async function takenOnTick($: EngineInterface, lapse: { seen: LapseSeen | null }, stored: LoopState): Promise<boolean> {
  const checked = await leaseOf($)
  if (holdsLease(stored, checked)) {
    lapse.seen = null
    return false
  }
  const at = await $.clock.now()
  const seen = lapse.seen
  const looked = tickTake(stored, checked, seen, at)
  lapse.seen = looked.seen
  if (!looked.take) return false
  // A session no person is at, with no prompt yet, takes nothing (C06, `unattended`).
  if (await unattended($)) return false
  const lease = await leaseOf($, true)
  return (await takeOver($, lease.id, lease, at, now => tickTake(now, lease, seen, at).take)).changed
}

// The same check its caller asked for: armed, unhalted, no validator out, the same arming and baseline.
const sameCheck = (now: LoopState | null, expected: LoopState): now is LoopState =>
  now !== null && now.armed && now.halted === null && now.pending === null
  && now.epoch === expected.epoch && now.baseline === expected.baseline
// A due checker starts only while its flag stands (S10u-4): the spawn's reads take this check, so a write that changed
// the run's course and dropped the flag ends the spawn skipped or stale. A phase's start inside a kick takes `sameCheck`
// alone, as no flag is set there. It also takes the lease it was asked under (C06; Phase 14's F8): the same process's mark,
// or for a run stored with none the same owner, so a spawn that answers after a take by another process is never the
// run's checker, and halts nothing there.
const sameHolder = (now: LoopState, expected: LoopState) =>
  (now.mark ?? null) === (expected.mark ?? null) && ((now.mark ?? null) !== null || now.owner === expected.owner)
const dueCheck = (now: LoopState | null, expected: LoopState): now is LoopState => sameCheck(now, expected) && now.checkerDue === true && sameHolder(now, expected)

// The second key: a fresh-context validator, spawned by the loop alone, must PASS before the index moves. It starts
// after its caller asked and the spawn takes a moment, so both ends read the state as it is then (docs/SPEC.md C-07, C-08): an arm, a
// disarm, a stop or a write that dropped the due flag made meanwhile stands, and no older copy is written back.
// It checks the phase ATE kicked and its attempt, named by the run's record, never by the ledger (design note 2, item 3;
// BUG-003), from the brief built from the phase's snapshot and the operator's follow-ups, and kept beside it. `retried`
// marks the one more checker a reply with no verdict gets.
// The due flag the scheduling write set (S10p, finding 2) ends with the spawn, however it ends (the checker started,
// refused, stale or thrown): it is cleared here, where it still stands for this claim (the same arming and baseline) and
// the same holder. In a process whose session left it (C06, `sessionHere.gone`), or once another process took the run, it
// stays for the session that holds the run, which spawns the checker (`takeOver`). A spawn that throws logs one line
// (C06; Phase 14's F9); one the host never answered started no checker, so its flag stands for one more try
// (`spawnFailed`), and a throw after the host's answer (an id, a refusal or none, `spawnAnswers`) is never tried again,
// so no second checker starts beside one that may run.
async function spawnValidator($: EngineInterface, expected: LoopState, index: LedgerIndex, retried = false) {
  let failed: string | null = null
  try {
    await spawnChecker($, expected, index, retried)
  } catch (error) {
    failed = errorText(error)
    await log($, { event: 'validator-spawn-failed', index, phase: index, try: expected.dueFailed === true ? 2 : 1, agentId: spawnAnswers.get(expected) ?? null, reason: failed })
      .catch(noted($, "a checker's failed spawn could not be logged"))
  } finally {
    // The flag stays (`left`) where the session left this process, or for a thrown spawn's one more try.
    const left = await read($, sessionHere).then(here => here.gone, () => false)
      || (failed !== null && !spawnAnswers.has(expected) && await spawnFailed($, expected, index, retried, failed).catch((error: unknown) => {
        noted($, "a checker's failed spawn could not be kept for its try")(error)
        return false
      }))
    await change($, now => (!left && now !== null && now.checkerDue === true && now.epoch === expected.epoch && now.baseline === expected.baseline
      && sameHolder(now, expected) ? (({ checkerDue: _due, dueRetried: _retried, ...rest }) => rest)(now) : undefined))
      .catch(noted($, "the checker's due flag could not be cleared"))
  }
}
// The spawns the host answered, by the run they were asked under, with the agent id it gave (C06; Phase 14's F9).
const spawnAnswers = new WeakMap<LoopState, string | null>()
// A due checker's spawn that threw before the host answered it (C06; Phase 14's F9). Where its flag stands for this claim
// in the process that holds the run, the flag and its mark are kept, marked on the run (`dueFailed`), and the spawn is
// tried once more three beats on: by then a process whose session is leaving is judged gone (two beats without the
// terminal, `sessionGone`), so its try spawns nothing and leaves both for the session that takes the run. A try asked
// under a run so marked (this one, or a reload's, `rearmed`) that throws halts the run with the reason, as a refused spawn
// does; the halt clears the flag. True where the flag stays or the run halted.
const FAILED_TRY_MS = 30_000
async function spawnFailed($: EngineInterface, expected: LoopState, index: LedgerIndex, retried: boolean, reason: string): Promise<boolean> {
  if (!dueCheck(await load($), expected)) return false
  if (expected.dueFailed === true) {
    await act($, expected, { kind: 'halt', reason: `validator spawn failed: ${reason}`, banner: null })
    return true
  }
  // A spawn of the same claim asked before this one threw finds the try armed already, and arms none.
  const step = await change($, now => (dueCheck(now, expected) && now.dueFailed !== true ? { ...now, dueFailed: true as const } : undefined))
  const held = step.after
  if (!step.changed || held === null) return dueCheck(held, expected)
  $.clock.after(FAILED_TRY_MS, () => spawnValidator($, held, index, retried))
  return true
}
async function spawnChecker($: EngineInterface, expected: LoopState, index: LedgerIndex, retried = false) {
  const state = await load($)
  // A process whose session left it spawns no checker (C06): it has no session to run it in.
  if ((await read($, sessionHere)).gone) {
    await log($, { event: 'validator-spawn-skipped', index })
    return
  }
  if (!dueCheck(state, expected)) {
    await log($, { event: 'validator-spawn-skipped', index })
    return
  }
  // A switch since the run's last turn halts before the checker's brief is read or written (C50).
  if (await branchOut($, state)) return
  const root = await $.session.root()
  let record: RunRecord
  try {
    record = await recordFor($, state)
  } catch (error) {
    await act($, expected, { kind: 'halt', reason: failedOf("the run's record", 'read', error), banner: null })
    return
  }
  // The final re-check due in place of a phase's checker (DECISIONS 885 (6)).
  if ((state.recheck ?? null) !== null) return recheckSpawned($, expected, state, record, index)
  const phase = typeof index === 'number' ? record.phases.find(each => each.n === index) : undefined
  const attempt = Math.max(1, phase?.attempts ?? 1)
  // The operator's follow-ups ride in the brief, and their ids on the spawn's line, where any.
  const followUps = await operatorFollowUps($, state)
  const carried = followUps.length === 0 ? {} : { followUps: followUps.map(each => each.id) }
  const brief = validatorBrief({
    root, plan: record.plan, ledger: record.ledger, phase: typeof index === 'number' ? index : -1, attempt,
    block: phase?.snapshot?.block ?? null, evidence: await relative($, `${opsOf(state.ledgerPath)}/evidence/phase-${String(index)}.md`),
    spawns: phase?.spawns ?? [], followUps,
  })
  // The brief is kept beside the snapshot before the spawn, so the record shows what the checker was sent, a refused
  // spawn's included.
  if (phase !== undefined) {
    // The write renders the ledger; a restart reaches it with no check of its own: an edit is compared first
    // (docs/SPEC.md L-119).
    await ledgerChecked($, state).catch(noted($, "the ledger check before a checker's spawn failed"))
    const kept = await recorded($, briefKept(record, phase.n, brief), now => (dueCheck(now, expected) ? now : undefined))
    if (kept.failed !== undefined) return unwritten($, expected, kept.failed)
    if (!kept.changed) {
      await log($, { event: 'validator-spawn-stale', agentId: null, index })
      return
    }
  }
  const spawned = await $.agent.spawn({
    subagentType: VALIDATOR_TYPE, prompt: brief, description: VALIDATOR_DESCRIPTION, model: state.validatorModel,
  })
  spawnAnswers.set(expected, spawned.agentId ?? null)
  if (spawned.deny !== undefined || spawned.agentId === undefined) {
    const reason = spawned.deny ?? 'no agent id'
    if (!dueCheck(await load($), expected)) {
      await log($, { event: 'validator-spawn-stale', agentId: null, index })
      return
    }
    await log($, { event: 'validator-spawn-refused', index, reason, ...carried })
    // The halt is act's own step, written only if the same check still stands.
    await act($, expected, { kind: 'halt', reason: `validator spawn refused: ${reason}`, banner: null })
    return
  }
  const agentId = spawned.agentId
  // The checker is one of the session's agents (the status line's count); the hook leaves its type to this count.
  await recount($, held => ({ ...held, agents: held.agents + 1 })).catch(noted($, "the checker's spawn could not be counted"))
  const at = await $.clock.now()
  // The one more checker's mark the run keeps beside its flag (`dueRetried`, C06) is its, whichever session spawns it.
  const pending = { agentId, index, attempt, model: spawned.model ?? null, at, ...(retried || state.dueRetried === true ? { retried: true } : {}) }
  // A checker out ends a thrown spawn's try (`dueFailed`, C06).
  const write = (now: LoopState | null) => (dueCheck(now, expected)
    ? { ...(({ dueFailed: _failed, ...rest }) => rest)(now), pending, validators: [...now.validators, agentId] }
    : undefined)
  const step = await change($, write)
  if (!step.changed) {
    await log($, { event: 'validator-spawn-stale', agentId, index })
    return
  }
  // The checker's steps are kept from its spawn (S13v, C39), at `pending.at`'s time.
  await stepNoted($, agentId, at).catch(noted($, "the checker's spawn could not be noted"))
  await log($, { event: 'validator-spawn', agentId, model: spawned.model, effort: CHECKER_EFFORT, index, phase: index, attempt, ...carried })
}

// The main loop's Agent call while a phase is in hand goes on the run's record (design note 2, section 7, B10: the
// builder's dispatch, which the S4c2 run's session skipped), for the checker's fact line: the type as the session typed
// it and the model override, on the attempt in hand, and one `builder-spawn` line. A subagent's own call is not the
// builder's, and nothing of the call is changed.
async function builderSpawn($: EngineInterface, e: { agentId?: string; subagent_type?: string; model?: string }) {
  if (e.agentId !== undefined) return
  const state = await load($)
  if (state === null || !state.armed || typeof state.baseline !== 'number') return
  if (await branchOut($, state)) return
  const record = await recordFor($, state)
  const phase = record.phases.find(each => each.n === state.baseline)
  if (phase === undefined || phase.status !== 'in-progress') return
  const spawn = { attempt: Math.max(1, phase.attempts), type: e.subagent_type ?? null, model: e.model ?? null, at: await isoNow($) }
  // The write renders the ledger, so an edit made in the turn is compared first (docs/SPEC.md L-119).
  await ledgerChecked($, state).catch(noted($, 'the ledger check at a builder spawn failed'))
  const step = await recorded($, noteSpawn(record, phase.n, spawn), now => (now !== null && now.epoch === state.epoch ? now : undefined))
  if (!step.changed) return
  await log($, { event: 'builder-spawn', phase: phase.n, attempt: spawn.attempt, type: spawn.type, model: spawn.model })
}

// The Sonnet builder's call refused where `phaseBuilder` does not answer it for the phase in hand (Phase 25, rule 4): a
// phase moved up, a run with the switch off, a phase on another tier. Only while a run is armed, and only that type: the
// refusal names the builder to use, with one `guard-deny` line. null for any other call.
async function builderRefusal($: EngineInterface, e: { agentId?: string; subagent_type?: string }): Promise<string | null> {
  if (e.subagent_type !== SONNET_BUILDER) return null
  const state = await load($)
  if (state === null || !state.armed || typeof state.baseline !== 'number') return null
  const phase = (await recordFor($, state)).phases.find(each => each.n === state.baseline)
  if (phase === undefined) return null
  const builder = phaseBuilder(phase, state.sonnet === true)
  if (builder === SONNET_BUILDER) return null
  const use = builder === null || builder === INLINE_TIER ? OPUS_BUILDER : builder
  await log($, { event: 'guard-deny', tool: 'Agent', target: SONNET_BUILDER, why: 'builder', phase: phase.n, agentId: e.agentId ?? null })
  return `ate: phase ${phase.n} is built by ${use} this try, not ${SONNET_BUILDER}: call the Agent tool again with subagent_type ${use}`
}

// The checker writes nothing (design note 2, item 3): it has no tool that writes a file, and as belt and braces a Write,
// Edit or NotebookEdit carrying the pending checker's id is refused, with a `guard-deny` line. null for any other call.
const CHECKER_WRITES = 'ate: the checker writes nothing; ate records its report'
async function checkerWrite($: EngineInterface, tool: string, target: string, agentId: string | undefined) {
  if (agentId === undefined) return null
  const loop = await load($)
  if (loop?.pending?.agentId !== agentId) return null
  await log($, { event: 'guard-deny', tool, target, agentId, why: 'checker' })
  return { deny: CHECKER_WRITES }
}

// Past the slice budget, a main-loop tool result carries the wrap-up note. The tool has run by now, so the note is
// best effort: a failure here (the store, the usage read) never reports that tool as refused (docs/SPEC.md L-54).
// The whole note goes on the first such result of a turn, the short line on the rest of it (Phase 22, L3-5); a main
// turn's end clears the mark (`turn.complete`).
let budgetTold = false
const BUDGET_SHORT = 'ATE budget: past the slice budget; finish, write the handoff, end the turn.'
async function withBudgetNote<R extends ToolCallResult>($: EngineInterface, agentId: string | undefined, result: R): Promise<R> {
  if (agentId !== undefined || result.deny !== undefined) return result
  try {
    const state = await load($)
    if (state === null || !state.armed || state.budget === undefined) return result
    const tokens = (await $.session.usage()).context.tokens ?? 0
    if (tokens < state.budget) return result
    const note = budgetTold ? BUDGET_SHORT : budgetNote(tokens, state.budget, await kicked($, state))
    budgetTold = true
    return { ...result, context: [...(result.context ?? []), note] }
  } catch (error) {
    noted($, 'budget note skipped')(error)
    return result
  }
}

// What the last response was answered over (the status line's figure; the breakdown is only an estimate)
// and what this process has cost. A failed read leaves them null: a log line never stops its step (docs/SPEC.md L-63).
async function measure($: EngineInterface) {
  try {
    const usage = await $.session.usage()
    return {
      contextTokens: usage.context.tokens ?? null, contextPercent: usage.context.percent ?? null, costUsd: usage.cost?.usd ?? null,
    }
  } catch (error) {
    noted($, 'usage read failed; the line has no figures')(error)
    return { contextTokens: null, contextPercent: null, costUsd: null }
  }
}

// A gate the operator answers: push it to their phone through the built-in PushNotification tool. Absent or
// refused is logged, never fatal; the Approve button waits on every surface attached to the session.
async function pushApproval($: EngineInterface, reason: string) {
  if (!(await noticeGoes($, 'approval', 'push'))) return
  try {
    const answer = await $.tool.call({
      tool: 'PushNotification', message: say($, 'shown', `ATE needs your approval: ${reason}`).slice(0, 190), status: 'proactive',
    })
    // The tool's own answer says whether it reached the phone (`pushSent`) and, if not, why.
    await log($, { event: 'push', reason, answer: redact(JSON.stringify(answer)).slice(0, 300) })
  } catch (error) {
    await log($, { event: 'push-unavailable', error: error instanceof Error ? error.message : String(error) })
  }
}

// Each surface's first drawing of a gate element, once per load: evidence of whether a phone or the desktop
// drew it at all. A line that cannot be written (a stored run that cannot be read) is noted in the debug log and the
// drawing goes on, with no second try in that load (docs/SPEC.md L-221).
// The band's line carries that draw's milliseconds (`ms`; Phase 22, carried item 3).
const drawn = new Set<string>()
async function firstDraw($: EngineInterface, element: string, surface: string, ms?: number) {
  const key = `${element}:${surface}`
  if (drawn.has(key)) return
  drawn.add(key)
  await log($, { event: 'drawn', element, surface, ...(ms === undefined ? {} : { ms }) }).catch(noted($, `the drawn line of ${key} could not be written`))
}
// The first band draw over DRAW_SLOW_MS writes one `draw-slow` line with its milliseconds, once per load (as `drawn`: a
// draw writes no `$.state`), for the live probe (Phase 22, carried item 3).
const DRAW_SLOW_MS = 50
let drawSlowSaid = false
async function drawTimed($: EngineInterface, surface: string, ms: number) {
  await firstDraw($, 'band', surface, ms)
  if (ms <= DRAW_SLOW_MS || drawSlowSaid) return
  drawSlowSaid = true
  await log($, { event: 'draw-slow', surface, ms }).catch(noted($, 'the draw-slow line could not be written'))
}

// The prompt the agent receives for an operator's answer, naming where the answer came from (and the reserved
// names it answers). An approve says the operator wants the work to go on (design note 1, section 0a).
function answerText(approved: boolean, via: string, reserved: string[] | null = null) {
  const deps = reserved === null || reserved.length === 0 ? '' : `: ${reserved.join(' ')}`
  return approved
    ? `APPROVED by the operator (${via})${deps}. Proceed. Continue without asking.`
    : `DENIED by the operator (${via})${deps}. Do not proceed; end with 🛑 BLOCKED STOP.`
}

// The gates answered in this process: a gate is claimed here before any await, so of two answers racing through
// their awaits only the first resolves it.
const claimed = new Set<string>()
// The open halt's id (a halt stored before gate ids existed is named by its arming and reason).
function gateKey(state: LoopState) {
  return state.gateId ?? `${state.epoch ?? ''}:${state.halted ?? ''}`
}
let gates = 0

// An operator act (design note 1, item 8; decision 9; docs/SPEC.md L-105) counts only from an operator's origin, the
// terminal, a phone or web client or the session's own SDK host (`COMMAND_ORIGINS`; a button in this session's own band
// or pane has none to check: null), and only in the session that holds the run: while another session holds a stored
// run, armed or halted, whose lease has not lapsed (`heldByAnother`), the act is refused here, and that session's person
// acts there, but for the answers that count here (`COUNTED_THERE`). A lapsed lease bars nothing (the takeover of L-277).
// Null lets the act go on; else the text that refuses it, logged. An arm decides the lease in its own step: here, its
// origin.
// The answers a second session's person gives that count while another session's lease is live, the holder keeping the
// run (C51; DECISIONS 2026-11-17; docs/SPEC.md L-238): an item's answer in the box and its Undo. And ATE's tool's `pause`
// and `stop` there, and the planning talk, a typed `/ate idea`, `/ate plan` or `/ate refine-plan` from any origin but an
// SDK host's (DECISIONS 557, 617 (1), 938): the run stays in the session that holds it, and no act takes its lease. And
// `hide-band` and `show-band`, whose state is this machine's for the project, never the run's.
const COUNTED_THERE = ['answer', 'undo answer', 'pause', 'stop', 'idea', 'plan', 'refine-plan', 'hide-band', 'show-band']
// And a stop's own approve and deny, and Clear halt at a halt (docs/SPEC.md L-239), read only where `resolveGate` checks
// (`stop`).
const COUNTED_AT_STOP = ['approve', 'deny', 'Clear halt']
// The words an act is shown by (Phase 22, L2-1): the band's Resume, never the key `Clear halt` the gates and records keep.
const shownAct = (act: string) => (act === 'Clear halt' ? 'resume' : act)
async function operatorAct($: EngineInterface, origin: string | null, verb: string, arming?: Arming, stop = false): Promise<string | null> {
  if (origin !== null && !COMMAND_ORIGINS.includes(origin)) {
    await log($, { event: 'command-refused', verb, why: 'origin', origin })
    const may = verb === 'plan' ? 'start planning' : verb === 'refine-plan' ? 'refine a plan' : verb === 'idea' ? 'write a brief' : verb === 'run' ? 'start a run'
      : verb === 'setup' ? 'set up this project' : 'arm a loop'
    return refusedReply(verb, `it came from the origin "${origin}". Only the terminal, a phone or web client and an SDK host may ${may}`)
  }
  // An arm checks the lease in its own step; `/ate run` in its preflight, in its place (design note 2, item 6, check 4).
  if (verb === 'arm' || verb === 'run') return null
  const held = await load($)
  // The held go's clear (`arming`): another arming is no refusal, but the go's drop (S10al-3, 2026-11-04; L-219).
  if (armingGone(arming, held)) return TOO_LATE
  if (!heldByAnother(held, await leaseOf($), await $.clock.now())) return null
  if (origin !== 'sdk' && (COUNTED_THERE.includes(verb) || (stop && COUNTED_AT_STOP.includes(verb)))) return null
  await log($, { event: 'command-refused', verb, why: 'held', holder: held?.owner ?? null })
  return heldText(shownAct(verb))
}

// `/ate plan` (docs/SPEC.md L-116; design note 1, amendment 4), once its caller has passed the act's check: it starts the
// internal ate-plan skill with the goal as typed, or with none, the planning talk (DECISIONS 573 (3)): the skill takes
// the goal from the conversation or asks for it. A run armed here refuses it, since a planning turn ends without a banner
// and an armed loop acts on every turn's end (Phase 5's settled decision). The skill is started from a later event, as
// the arm's kickoff is: a command.run hook holds the session. The `plan-started` line, like every line, goes through the
// record rule, so the goal is masked where it holds a secret's shape.
async function planCommand($: EngineInterface, goal: string): Promise<string> {
  if (await armedHere($)) return await planArmed($)
  await log($, { event: 'plan-started', goal })
  $.clock.after(0, () => void $.command.run({ command: PLAN_SKILL, args: goal }).catch(noted($, 'the ate-plan skill could not be started')))
  return reply('ATE · plan started', goal === ''
    ? 'the ate-plan skill takes the goal from this conversation, or asks for it: it reads the project first, then asks in rounds.'
    : 'the ate-plan skill has the goal: it reads the project first, then asks in rounds.')
}

// A run going here: armed, not halted, and not held by another session whose lease is live, where a second window's
// planning goes on beside the holder's run (DECISIONS 557, 617 (1)). A paused or halted run is none: planning and refine
// go on while it waits (DECISIONS 547, "pause and plan"; review C-3-2), as a halted run acts on no turn's end.
async function armedHere($: EngineInterface): Promise<boolean> {
  const held = await load($)
  return held?.armed === true && held.halted === null && !heldByAnother(held, await leaseOf($), await $.clock.now())
}

// `/ate plan`'s refusal in a run going here, its line and its words, which the planning skill typed by its name or
// started by the Skill tool gets too (C45; docs/SPEC.md L-116; review C-3-2); and `/ate refine-plan`'s, whose turns end
// without a banner as well, which the refine skill gets the same ways (DECISIONS 618 (3)). The way on is a pause, the
// operator's ask or the session's own where the change is too large to make while the run goes (DECISIONS 545, 547).
// And `/ate idea`'s, in planning's own words: writing a brief is planning's kind of turn (DECISIONS 938).
async function planArmed($: EngineInterface, verb: 'plan' | 'refine-plan' | 'idea' = 'plan'): Promise<string> {
  await log($, { event: 'command-refused', verb, why: 'armed' })
  return refusedReply(verb, `a run is going here, and a ${verb === 'refine-plan' ? 'refining' : 'planning'} turn ends without a banner, which would halt it. ` +
    `Pause the run first, then ${verb === 'refine-plan' ? 'refine' : 'plan'}: the operator asks the session to pause it, or the session pauses it with ATE's tool's ` +
    'pause where the change is too large to make while the run goes; planning and refine work while the run is paused')
}

// `/ate refine-plan` (DECISIONS 561, 583), once its caller has passed the act's check: it starts the ate-refine-plan
// skill by its name, the words as the plan they name; with none, the skill takes the plan the conversation named or the
// project's one. Started from a later event, as `/ate plan`'s skill is; a run armed here refuses it, as it refuses a plan.
async function refineCommand($: EngineInterface, named: string): Promise<string> {
  if (await armedHere($)) return await planArmed($, 'refine-plan')
  await log($, { event: 'refine-started', plan: named })
  $.clock.after(0, () => void $.command.run({ command: REFINE_SKILL, args: named }).catch(noted($, 'the ate-refine-plan skill could not be started')))
  return reply('ATE · refine started', named === ''
    ? "the ate-refine-plan skill takes the plan this conversation named, or the project's one plan."
    : `the ate-refine-plan skill has the plan ${named}.`)
}

// `/ate idea` (DECISIONS 937 (4), 938), once its caller has passed the act's check: it starts the ate-idea skill, which
// writes a brief, with the idea as typed, or with none: the skill takes the idea from the conversation or asks for it.
// As `/ate plan`'s: a run armed here refuses it, the skill is started from a later event, and the `idea-started` line
// goes through the record rule, so the idea is masked where it holds a secret's shape.
async function ideaCommand($: EngineInterface, idea: string): Promise<string> {
  if (await armedHere($)) return await planArmed($, 'idea')
  await log($, { event: 'idea-started', idea })
  $.clock.after(0, () => void $.command.run({ command: IDEA_SKILL, args: idea }).catch(noted($, 'the ate-idea skill could not be started')))
  return reply('ATE · idea started', `${idea === '' ? 'the ate-idea skill takes the idea from this conversation, or asks for it' : 'the ate-idea skill has the idea'}: ` +
    'it reads the project first, then asks one question a round and writes the brief.')
}

// Office hours set or cleared by ATE's tool's set (design note 4, section H; DECISIONS 560), with its via, an act its
// caller has checked. The reply echoes the setting, and `hours-set` logs its values alone. A run armed with no hours,
// in the session that holds it, takes the first set (`hours-adopted`); every other armed run keeps the hours and the
// timer it was armed with, and where it has hours the reply names them (and its timer, where `timer=` is given) as
// kept until its next arm (L2-48-3). Under a run armed here, `off` and a set the run takes none from each say what that
// run does (L2-48-3b).
async function hoursCommand($: EngineInterface, words: string[], origin: string, via = runVia(origin)): Promise<string> {
  const takes = 'it takes office hours at its next arm, or from a set in the session that holds it.'
  const parsed = parseHours(words)
  if ('why' in parsed) {
    await log($, { event: 'command-refused', verb: 'hours', why: parsed.why })
    return reply('ATE · hours refused', `${parsed.text}. ${HOURS_FORM} Nothing changed.`)
  }
  if ('off' in parsed) {
    await $.store.delete(HOURS_KEY)
    await log($, { event: 'hours-cleared' })
    const run = await load($)
    const its = run !== null && run.armed ? run.hours ?? null : null
    return reply('ATE · office hours cleared', `they are not set.${its === null ? '' : ` The run armed here keeps the hours of its arm, ${hoursEcho(its)}, until its next arm.`}`)
  }
  const { start, end, days, timerMinutes } = parsed.hours
  const me = await $.session.id()
  const lease = await leaseOf($)
  const setting: HoursSetting = { schema: 1, ...parsed.hours, setAt: await isoNow($), setBy: me, via }
  await $.store.set(HOURS_KEY, setting)
  await log($, { event: 'hours-set', start, end, days, timerMinutes: timerMinutes ?? null })
  const adopted = await change($, loop => (loop !== null && loop.armed && (loop.hours ?? null) === null && holdsLease(loop, lease)
    ? { ...loop, hours: { start, end, days } }
    : undefined))
  if (!adopted.changed || adopted.after === null) {
    const loop = await load($)
    const own = loop !== null && loop.armed ? loop.hours ?? null : null
    if (loop !== null && loop.armed && own === null && !holdsLease(loop, lease)) {
      return reply(`ATE · office hours set · ${hoursEcho(setting)}`, `The run armed here is not held by this session and takes none from this set; ${takes}`)
    }
    if (loop === null || own === null) return reply(`ATE · office hours set · ${hoursEcho(setting)}`)
    const kept = hoursEcho({ ...own, ...(timerMinutes === undefined || loop.timerMinutes === undefined ? {} : { timerMinutes: loop.timerMinutes }) })
    return reply(`ATE · office hours set · ${hoursEcho(setting)}`, `The run armed here keeps the hours of its arm, ${kept}; the new ones apply from its next arm.`)
  }
  await log($, { event: 'hours-adopted', run: nameOf(adopted.after), start, end, days })
  return reply(`ATE · office hours set · ${hoursEcho(setting)}`, 'The run armed here had none and takes them.')
}

// ---- `/ate setup` (design note 3, sections B to E; docs/SPEC.md L-150 to L-153): the scan, the rows tool, the work ----

// The internal skill the scan starts (design note 3, section K) and the tool it hands its rows through.
const SETUP_SKILL = 'ate:ate-setup'
const ROWS_TOOL = 'ate_setup_rows'
// The backlog's one channel from the model (design note 4, section C.2): a proposal, checked and written by the add-on.
const BACKLOG_TOOL = 'ate_backlog'
const slashed = (path: string) => path.replace(/\\/g, '/').replace(/\/$/, '')

async function loadSetup($: EngineInterface): Promise<SetupState | null> {
  return ((await keyedRead($, setupKey(await $.session.root()))) ?? null) as SetupState | null
}
// The works of the setups done here and not yet undone, oldest first (review QA-1): a record's earlier ones, then its
// own where it is done.
const notUndone = (state: SetupState | null): SetupWork[] =>
  state === null ? [] : [...(state.earlier ?? []), ...(state.stage === 'done' && state.work !== undefined ? [state.work] : [])]

// git in the project root, its answer whatever its exit; a git that cannot start answers as a failed one. Output past the
// engine's cap is marked `cut`.
async function gitAt($: EngineInterface, root: string, args: string[], init?: { env?: Record<string, string>; timeoutMs?: number }): Promise<GitOut> {
  try {
    const out = await $.process.run(['git', '-C', root, ...args], init)
    return { exitCode: out.exitCode, stdout: out.stdout, stderr: out.stderr, ...(out.isStdoutTruncated === true ? { cut: true as const } : {}) }
  } catch (error) {
    return { exitCode: 127, stdout: '', stderr: redact(error instanceof Error ? error.message : String(error)) }
  }
}

// What the six refusals are decided on (design note 3, section B), and the Node the helper runs on (null: none found).
async function setupFacts($: EngineInterface, root: string, pending: string[] = []): Promise<{ facts: SetupFacts; node: string | null }> {
  const stored = await load($)
  const repo = await $.session.repo().catch(() => null)
  // No optional lock (Phase 22, polish 50): a read never refreshes the index, so it never takes `index.lock` from the session's own git.
  const git = (...args: string[]) => gitAt($, root, ['--no-optional-locks', ...args])
  const toplevel = await git('rev-parse', '--show-toplevel')
  const head = await git('rev-parse', '--verify', 'HEAD')
  const diff = await git(...TRACKED_ANY)
  // `--quiet` names nothing: the paths, to drop ATE's own from, only when it says there are changes; each list read so
  // no name is quoted, from the project's root (`TRACKED_NAMES`, `UNTRACKED_NAMES`; DECISIONS 762 (A)).
  const names = diff.exitCode === 0 ? null : await git(...TRACKED_NAMES)
  const others = await git(...UNTRACKED_NAMES)
  const userName = await git('config', 'user.name')
  const userEmail = await git('config', 'user.email')
  const node = await nodeFor($, [root]).catch(() => null)
  return {
    facts: {
      armed: stored?.armed === true, repo: repo !== null, toplevel, head, diff, names, others,
      userName, userEmail, node: node !== null, pending,
    },
    node,
  }
}

// The helper's SHA-256 of each file, from the root (design note 3, section A): each its digest, or why it has none.
async function hashFiles($: EngineInterface, node: string, root: string, paths: string[]): Promise<Record<string, { sha256?: string; error?: string }>> {
  const hashed: Record<string, { sha256?: string; error?: string }> = {}
  if (paths.length === 0) return hashed
  const helper = `${slashed($.plugin.root)}/host/setup-files.mjs`
  const answer = await $.process.run([node, helper, 'hash'], { stdin: `${paths.map(path => `${root}/${path}`).join('\n')}\n`, timeoutMs: 120_000 })
    .catch((error: unknown) => ({ exitCode: 1, stdout: '', stderr: error instanceof Error ? error.message : String(error) }))
  const lines = answer.stdout.split('\n').filter(line => line.trim() !== '')
  paths.forEach((path, at) => {
    try {
      const line = JSON.parse(lines[at] ?? '') as { sha256?: unknown; error?: unknown }
      hashed[path] = typeof line.sha256 === 'string' ? { sha256: line.sha256 } : { error: String(line.error ?? 'no answer') }
    } catch {
      hashed[path] = { error: `the helper gave no answer (${redact(answer.stderr.split('\n')[0] ?? '').slice(0, 200) || `exit ${answer.exitCode}`})` }
    }
  })
  return hashed
}

// Every source of the settings the fixed rows read, and their merge; a source that cannot be read is empty.
async function setupSettings($: EngineInterface): Promise<SetupSettings> {
  const read = async (source?: 'user' | 'project' | 'local' | 'policy') =>
    objectOf(await (source === undefined ? $.settings.read() : $.settings.read({ source })).catch(() => ({})))
  return { user: await read('user'), project: await read('project'), local: await read('local'), policy: await read('policy'), merged: await read() }
}

// The nested rule files below the root (design note 3, section C): a walk by `$.fs.list` that never enters `WALK_SKIPS`
// or the add-on's own folder, never follows a link, and stops at its cap, saying how many folders it left unread.
async function nestedRuleFiles($: EngineInterface, root: string): Promise<{ found: string[]; cut: number | null }> {
  const addon = slashed($.plugin.root).toLowerCase()
  const queue = [root]
  const found: string[] = []
  let looked = 0
  for (let dir = queue.shift(); dir !== undefined; dir = queue.shift()) {
    for (const entry of await $.fs.list(dir).catch(() => [])) {
      if (++looked > NESTED_CAP) return { found, cut: queue.length + 1 }
      const path = `${dir}/${entry.name}`
      if (entry.kind === 'dir') {
        if (!WALK_SKIPS.includes(entry.name) && path.toLowerCase() !== addon) queue.push(path)
      } else if (entry.kind === 'file' && dir !== root && RULE_NAMES.some(name => name.toLowerCase() === entry.name.toLowerCase())) {
        found.push(path.slice(root.length + 1))
      }
    }
  }
  return { found, cut: null }
}

// What the scan reads of the project for the fixed rows, the report and the candidates.
async function setupListing($: EngineInterface, root: string): Promise<SetupListing & { claude: string[]; rules: string[] }> {
  const filesIn = async (dir: string) => ((await $.fs.exists(dir)) ? (await $.fs.list(dir)).filter(entry => entry.kind === 'file').map(entry => entry.name) : [])
  const rootFiles = await filesIn(root)
  const claude = await filesIn(`${root}/.claude`)
  const rules = await filesIn(`${root}/.claude/rules`)
  const counts: [string, number][] = []
  for (const dir of ['.claude/skills', '.claude/commands', '.claude/agents', '.claude/output-styles']) {
    if (await $.fs.exists(`${root}/${dir}`)) counts.push([dir, (await $.fs.list(`${root}/${dir}`)).length])
  }
  const mcpServers = rootFiles.includes('.mcp.json') ? serversOf(await $.fs.read(`${root}/.mcp.json`).catch(() => '')) : []
  // The backup folders the registry does not name (design note 3, section H's registry, `archives:<root>`).
  const registry = ((await keyedRead($, archivesKey(root))) ?? []) as { id?: unknown }[]
  const archive = `${root}/.pre-ate-archive`
  const unregistered = (await $.fs.exists(archive))
    ? (await $.fs.list(archive)).filter(entry => entry.kind === 'dir' && !registry.some(known => known.id === entry.name)).map(entry => entry.name)
    : []
  const configDir = (await placesOf($)).config
  const home = await homeOf($)
  const config = configDir === undefined ? '~/.claude' : slashed(configDir)
  const userFile = configDir !== undefined ? `${config}/CLAUDE.md` : home === undefined ? null : `${slashed(home)}/.claude/CLAUDE.md`
  const userRuleFile = userFile !== null && (await $.fs.exists(userFile)) ? (configDir === undefined ? '~/.claude/CLAUDE.md' : userFile) : null
  const { found: nested, cut } = await nestedRuleFiles($, root)
  const gitignore = rootFiles.includes('.gitignore') ? await $.fs.read(`${root}/.gitignore`).catch(() => '') : null
  return { config, userRuleFile, nested, cut, rootFiles, mcpServers, counts, unregistered, gitignore, local: claude.includes('settings.local.json'), claude, rules }
}

// A root on a Windows share or a WSL path (L1-3): `\\server\share\...` or `\\wsl.localhost\...`, and one that starts with
// `//` where the host says it is Windows (off Windows `//x/y` is a full path). `platformOf` reads such a root as not
// Windows, so setup, `/ate run` and `/ate arm` would refuse it for an untrue reason (Node missing, the plan
// not their own): each refuses it first, with this one, and so does the unlock (its reason a link on the way). The
// pop-up and the home folder read such a root as Windows (`shareRoot`). Full support is a 1.1 note.
const SHARE_ROOT = 'ATE needs the project in a folder on a drive letter on Windows: open it from a drive, or map the share to one'
async function shareRoot($: EngineInterface): Promise<boolean> {
  const root = await $.session.root()
  const windows = async () => (await $.session.info().catch(() => null))?.platform === 'windows'
  return root.startsWith('\\\\') || (root.startsWith('//') && (await windows()))
}
async function shareRefusal($: EngineInterface, verb: string): Promise<string | null> {
  if (!(await shareRoot($))) return null
  await log($, { event: 'command-refused', verb, why: 'share' })
  return refusedReply(verb, SHARE_ROOT)
}

// `/ate setup`: an operator act (`operatorAct`: its origin and the lease), then the version floor and the seven refusals,
// then the scan. It fills the fixed rows, writes the draft, stores the scan and starts the ate-setup skill from a later
// event, as `/ate plan` does; the skill's rows, or its turn's end, start the work at once (`setupDue`, DECISIONS 532). A
// setup whose restore failed is put back before anything else; one whose commit failed is retried after the refusals,
// with its clean's own paths counted as ATE's (design note 3, section G).
async function setupCommand($: EngineInterface, words: string[], origin: string | null): Promise<string> {
  const act = await operatorAct($, origin, 'setup')
  if (act !== null) return act
  const share = await shareRefusal($, 'setup')
  if (share !== null) return share
  if (words.length === 1 && words[0] === 'undo') return setupUndo($, '/ate setup undo')
  if (words.length > 0) return 'Usage: /ate setup [undo]'
  const refused = async (why: string, text: string, extra: Record<string, unknown> = {}) => {
    await log($, { event: 'command-refused', verb: 'setup', why, ...extra })
    return refusedReply('setup', text)
  }
  // As `/ate run`'s check 2 (design note 3, section B).
  const version = await sessionVersion($)
  if (version.kind === 'unreadable') return refused('version', `the Claude Code version could not be read (${version.reason})`)
  if (version.kind === 'old') {
    return refused('version', `ATE needs Claude Code ${VERSION_FLOOR} or newer; this session is ${version.version}`, { version: version.version })
  }
  const root = slashed(await $.session.root())
  const held = await loadSetup($)
  if (held?.stage === 'restore-failed' && held.work !== undefined) {
    const still = await restoreAgain($, root, held, held.work)
    if (still !== null) return still
  }
  const { facts, node } = await setupFacts($, root, held?.stage === 'commit-failed' ? held.work?.changed ?? [] : [])
  const refusal = setupRefusals(facts)
  if (refusal !== null) return refused(refusal.why, refusal.text)
  // ATE is on again here: the off mark is taken away once the version check and the refusals pass (`offCleared`;
  // review A-2-2), so a refused setup leaves ATE off, as its "Nothing changed." says.
  await offCleared($, root).catch(noted($, 'the off mark could not be taken away'))
  if (held?.stage === 'commit-failed' && held.work !== undefined) return commitAgain($, root, held, held.work)
  await expireArchives($, root)
  const now = await $.clock.now()
  const id = scanId(now)
  const listing = await setupListing($, root)
  const ancestors = await $.fs.ancestors({ names: RULE_NAMES }).catch(() => [])
  const commands = await $.command.list().catch(() => [])
  const settings = await setupSettings($)
  const files = fixedFiles(listing)
  const hashes = await hashFiles($, node ?? '', root, files)
  const unhashed = files.find(path => hashes[path]?.sha256 === undefined)
  if (unhashed !== undefined) return refused('hash', `${unhashed} could not be hashed (${hashes[unhashed]?.error ?? 'no answer'})`)
  const { rows, seen } = fixedRows(settings, listing, ancestors, commands, Object.fromEntries(files.map(path => [path, hashes[path]?.sha256 ?? ''])), root)
  const candidates = candidatesOf(ancestors, root, listing)
  // What is stored, and the draft the model reads, never hold a text of a secret's shape (docs/SPEC.md L-78): a path or a
  // name of one is redacted, and a row that names it then matches no file.
  // The setups done here and not yet undone go with the new record (review QA-1), whatever becomes of this run.
  const earlier = notUndone(held)
  const state = redactRecord<SetupState>({ id, session: await $.session.id(), at: now, stage: 'draft', fixed: rows, seen, candidates, ...(earlier.length > 0 ? { earlier } : {}) })
  await $.fs.write(`${root}/.ate/setup/${id}/DRAFT.md`, draftText(state, root))
  await keyedSet($, setupKey(await $.session.root()), state)
  await update($, setupTurn, () => ({ id, byId: false }))
  await log($, { event: 'setup-scan', id, fixed: rows.length, candidates: candidates.length })
  // A start the host refuses (C78: "the session was stopped and nobody has sent input since") is held with its words, a
  // band row with a button that runs setup, until the next prompt (DECISIONS 672 (2); `setupRefused`).
  $.clock.after(0, () => void $.command.run({ command: SETUP_SKILL, args: id }).catch(async (error: unknown) => {
    noted($, 'the ate-setup skill could not be started')(error)
    await update($, setupRefused, () => ({ words: errorText(error) }))
  }).catch(noted($, 'the ate-setup skill could not be started')))
  return reply('ATE · setup is reading the project', 'the setup skill judges the rule files; ATE then makes the changes at once and says what it changed.')
}

// ATE's first activation in this project (Phase 17, slice C; DECISIONS 672 (2)), when setup starts by itself: no setup
// record stands in any stage (one left in `draft` goes on by `/ate setup`), no off mark stands, and this project's local
// settings turn ATE on (`ateOnHere`; the user settings and the shared `project` source never do, DECISIONS 675 (2)).
async function firstActivation($: EngineInterface): Promise<boolean> {
  if (offHere || (await loadSetup($)) !== null) return false
  return ateOnHere(objectOf(await $.settings.read({ source: 'local' }).catch(() => ({}))))
}
// The words of `/ate setup`'s own refusal (`refusedReply('setup', …)`: its reason, without "Nothing changed."), or null
// where the reply is not a setup refusal (DECISIONS 676 (1)).
function setupRefusalWords(text: string): string | null {
  const head = refusedReply('setup', '\u0000')
  const [lead, tail] = head.split('\u0000') as [string, string]
  return text.startsWith(lead) && text.endsWith(tail) && text.length > head.length - 1 ? text.slice(lead.length, text.length - tail.length) : null
}
// The refused setup start's button (`setupRefused`): the hold goes, and setup runs as the tool's act runs it; its answer
// is a toast, as a band press's refusal is.
async function setupPressed($: EngineInterface) {
  await update($, setupRefused, () => null)
  say($, 'toast', await setupCommand($, [], null))
}

// The rows taken (Phase 17 slice C; DECISIONS 532): stored as judged, and the work started from a timer once the hook
// that took them has returned. Where the work runs: never inside the rows tool's own call, whose time limit the host's
// contract does not state (the code map §5.2 and the host facts leave it Unverified), so the tool's reply says the work
// follows; nor inside the turn's end hook.
async function rowsJudged($: EngineInterface, state: SetupState, judged: SetupRow[]) {
  await keyedSet($, setupKey(await $.session.root()), redactRecord<SetupState>({ ...state, stage: 'judged', rows: judged }))
  await update($, setupTurn, () => null)
  await log($, { event: 'setup-judged', id: state.id, rows: state.fixed.length + judged.length, judged: judged.length })
  $.clock.after(0, () => void setupDue($, state.id))
}

// The rows tool (design note 3, section D): the call is checked whole, then each row; the rows taken are hashed by the
// helper and stored, the work follows (`rowsJudged`), and the model is told how many rows were taken and why each other
// was refused. `begun` marks the rows' step begun: a throw past it may follow the rows stored (L2-48-2).
async function setupRows($: EngineInterface, input: Record<string, unknown>, begun: () => void): Promise<string> {
  const root = slashed(await $.session.root())
  const state = await loadSetup($)
  const refusal = callRefusal(state, input, await $.session.id())
  if (refusal !== null || state === null) {
    await log($, { event: 'setup-rows-refused', why: refusal })
    return redact(`ATE took no rows: ${refusal ?? ''}.`)
  }
  const addon = relativeTo(root, $.plugin.root)
  const taken: SetupRow[] = []
  const refused: string[] = []
  for (const row of (input.rows as unknown[]).map(raw => proposalOf(root, raw))) {
    const stat = state.candidates.includes(row.path) ? await $.fs.stat(`${root}/${row.path}`).catch(() => null) : null
    const readable = stat !== null && stat.kind === 'file' && !stat.isLink && stat.size <= READ_CAP
    const text = readable ? await $.fs.read(`${root}/${row.path}`).catch(() => null) : null
    const why = rowChecks(row, { candidates: state.candidates, fixed: state.fixed, rows: taken, addon }, stat, text)
    if (why === null) taken.push(judgedRow(row, ''))
    else refused.push(`${row.path === '' ? '(no path)' : row.path}: ${why}`)
  }
  // A first call with a row its checks refuse takes nothing (validator 108's finding 1): the draft stays open, the setup
  // turn held (`setupTurnEnded` does the fixed rows alone where no second call comes), and one more call is asked for.
  if (refused.length > 0 && state.again !== true) {
    begun()
    await keyedSet($, setupKey(await $.session.root()), redactRecord<SetupState>({ ...state, again: true }))
    await log($, { event: 'setup-rows-again', id: state.id, refused: refused.length })
    return redact(`ATE took no rows yet (${refused.length} refused: ${refused.join('; ')}). Call mcp__ate__${ROWS_TOOL} once more, now, with every row again, ` +
      'each fault fixed or its row left out: ATE takes that call as it stands, a row it refuses stays out, and a third call is refused.')
  }
  const node = taken.length === 0 ? null : await nodeFor($, [root]).catch(() => null)
  const hashes = node === null ? {} : await hashFiles($, node, root, taken.map(row => row.path ?? ''))
  const judged: SetupRow[] = []
  for (const row of taken) {
    const sha256 = hashes[row.path ?? '']?.sha256
    if (sha256 === undefined) refused.push(`${row.path ?? ''}: could not be hashed (${hashes[row.path ?? '']?.error ?? 'Node was not found'})`)
    else judged.push({ ...row, sha256 })
  }
  begun()
  await rowsJudged($, state, judged)
  const list = refused.length === 0 ? '0 refused' : `${refused.length} refused: ${refused.join('; ')}`
  return redact(`ATE took ${judged.length} rows (${list}); ATE makes the changes once this call returns and tells the operator what it changed, then asks them "What do you want to build?": ` +
    'a goal they give in answer is planned with the ate:ate-plan skill, never built at once. End your turn with one line.')
}

// The project's changes ATE did not write itself, by path from the root, in git's order (Phase 17 fix turn Q; DECISIONS
// 748 (D) (4), 749 (C) (2)), for the claim's gate and the run's complete line: git's tracked changes against HEAD, staged
// and unstaged, and the untracked files git does not ignore, each named unquoted from the root and a change outside the
// root left out (`TRACKED_NAMES`, `UNTRACKED_NAMES`; fix turn T, DECISIONS 762 (A)), read as setup reads them (`setupFacts`, `dirtyPaths`, which
// drops ATE's install changes, `.ate/` and the event log among them, and a failed setup commit's paths), less each path
// ATE's other writes reach in the project: the ledger, and in its folder the page (`pageWritten`, its status block),
// `BACKLOG.md` (`wroteBacklog`), `DECISIONS.md` (`madeRow`, `approvalRow`) and the checker's reports
// (`evidence/phase-<n>.checker-<k>.md`). `.ate/` holds the rest: the run's record and backlog, the messages, the decisions
// and unlock logs, the grants, the settings files, the off mark and setup's drafts. Null where there is no check: the
// root is no git repository (the engine's read), or a git call fails or runs past its time.
// With `own` (the run's complete line, `standingLine`; Phase 17 fix turn T9, DECISIONS 808 (A) (2)): ATE's own writes
// are kept too, each also put in `own`, and a git read that fails in a repository throws, naming the read. Without it, a
// read that fails or runs past its time in a repository is put in `missed`, naming the read (Phase 18 fix turn G).
const GIT_READ_MS = 15_000
// A claim taken as it is where its uncommitted-changes check could not read git (`why`, from `missed`; Phase 18 fix
// turns G and K): its `claim-unchecked` line and the toast; with no why (no repository) nothing is said.
async function claimUnchecked($: EngineInterface, why: string | undefined) {
  if (why === undefined) return
  const said = redact(why).slice(0, 200)
  await log($, { event: 'claim-unchecked', why: said })
  await notice($, 'claim-unchecked', `ATE: the check for uncommitted changes could not read git (${said}), so the claim was taken as it is.`)
}
const OPS_OWN = ['plan.html', BACKLOG_FILE.toLowerCase(), 'decisions.md']
async function uncommittedPaths($: EngineInterface, loop: LoopState, own?: string[], missed?: string[]): Promise<string[] | null> {
  const root = slashed(await $.session.root())
  const git = (...args: string[]) => gitAt($, root, ['--no-optional-locks', ...args], { timeoutMs: GIT_READ_MS })
  // Outside a repository, by the engine's own read (`$.session.repo()` none, as `setupFacts` reads it), there is no
  // check, said by nothing, whatever git's words; in a repository, a repository check that fails, whatever its exit (a
  // git that cannot start, `gitAt`'s 127, among them) or runs past its time, is a failed read in `missed`, as the reads
  // below are (Phase 18 fix turns K and N; DECISIONS 838 (B) (1)).
  if ((await $.session.repo().catch(() => null)) === null) return null
  const toplevel = await git('rev-parse', '--show-toplevel')
  if (toplevel.exitCode !== 0) {
    missed?.push(`git rev-parse failed: ${toplevel.stderr.trim() === '' ? `exit ${toplevel.exitCode}` : toplevel.stderr.trim()}`)
    return null
  }
  const unread = (what: string, out: GitOut) => {
    // A list the engine cut (past its 4 MiB) is a failed read too (Phase 22, polish 51).
    const why = `git ${what} failed: ${out.exitCode === 0 ? 'the list is cut' : out.stderr.trim() === '' ? `exit ${out.exitCode}` : out.stderr.trim()}`
    if (own !== undefined) throw new Error(why)
    missed?.push(why)
    return null
  }
  const diff = await git(...TRACKED_ANY)
  if (diff.exitCode !== 0 && diff.exitCode !== 1) return unread('diff', diff)
  const names = diff.exitCode === 0 ? null : await git(...TRACKED_NAMES)
  if (names !== null && (names.exitCode !== 0 || names.cut === true)) return unread('diff', names)
  const others = await git(...UNTRACKED_NAMES)
  if (others.exitCode !== 0 || others.cut === true) return unread('ls-files', others)
  const setupHeld = await loadSetup($).catch(() => null)
  const pending = setupHeld?.stage === 'commit-failed' ? setupHeld.work?.changed ?? [] : []
  const opsDir = slashed(opsOf(loop.ledgerPath))
  const ops = opsDir.toLowerCase() === root.toLowerCase() ? '' : relativeTo(root, opsDir)?.toLowerCase() ?? null
  const ledger = relativeTo(root, loop.ledgerPath)?.toLowerCase() ?? null
  const ateWrote = (path: string) => {
    const lower = path.toLowerCase()
    const inOps = ops === null ? null : ops === '' ? lower : lower.startsWith(`${ops}/`) ? lower.slice(ops.length + 1) : null
    return lower === ledger || (inOps !== null && (OPS_OWN.includes(inOps) || /^evidence\/phase-\d+\.checker-\d+\.md$/.test(inOps) || /^evidence\/recheck-\d+\.md$/.test(inOps)))
  }
  const paths = dirtyPaths({ diff, names, others, pending })
  if (own === undefined) return paths.filter(path => !ateWrote(path))
  own.push(...paths.filter(ateWrote))
  return paths
}
// The compaction-cycle guard's print of the project (DECISIONS 885 (2)), read through git from the root: HEAD's tree and the
// content of every changed or untracked file git does not ignore, less the plan's records folder and ATE's own places
// (`outsideRecords`), as one print. The tree is walked from the root down only into the folders that hold the records
// folder, so a folder's own id stands for all under it. A file's content is git's blob id of it (`hash-object` with no
// `-w`, no filters), a deletion and a nested repository named alone. No network and no write (`--no-optional-locks`: no
// index refresh), each read bounded (`GIT_READ_MS`), at most `PROGRESS_FILES` hashed. null where it cannot tell: no
// repository (the engine's read), a git read that fails or is cut, or more files than that.
const PROGRESS_FILES = 2000
const HASH_CHUNK = 100
async function progressPrint($: EngineInterface, ledgerPath: string): Promise<string | null> {
  const repo = await $.session.repo().catch(() => null)
  if (repo === null) return null
  const root = slashed(await $.session.root())
  const git = (...args: string[]) => gitAt($, root, ['--no-optional-locks', ...args], { timeoutMs: GIT_READ_MS })
  const read = (out: GitOut) => (out.exitCode !== 0 || out.cut === true ? null : out.stdout.split('\0').filter(part => part !== ''))
  const opsDir = slashed(opsOf(ledgerPath))
  const records = opsDir.toLowerCase() === root.toLowerCase() ? null : relativeTo(root, opsDir)
  const counts = (path: string) => outsideRecords(path, records, relativeTo(root, ledgerPath))
  const lines: string[] = []
  const walk = async (dir: string): Promise<boolean> => {
    const entries = read(await git('ls-tree', '--full-tree', '-z', `HEAD:./${dir}`))
    if (entries === null) return false
    for (const entry of entries) {
      const tab = entry.indexOf('\t')
      const meta = entry.slice(0, tab)
      const path = dir === '' ? entry.slice(tab + 1) : `${dir}/${entry.slice(tab + 1)}`
      // A folder is read as its path with a slash, as ATE's own places and the records folder are written.
      const tree = meta.split(' ')[1] === 'tree'
      if (!counts(tree ? `${path}/` : path)) continue
      const holds = records !== null && records.toLowerCase().startsWith(`${path.toLowerCase()}/`)
      if (holds && tree) {
        if (!(await walk(path))) return false
      } else lines.push(`T ${meta} ${path}`)
    }
    return true
  }
  if (!(await walk(''))) return null
  const status = read(await git('diff', '--name-status', '-z', '--no-renames', '--relative', '--ignore-submodules=none', 'HEAD', '--'))
  const others = read(await git(...UNTRACKED_NAMES))
  if (status === null || others === null) return null
  const changed: { mark: string; path: string }[] = []
  for (let at = 0; at + 1 < status.length; at += 2) changed.push({ mark: status[at] as string, path: status[at + 1] as string })
  const seen = [...changed, ...others.map(path => ({ mark: '?', path }))].filter(each => counts(each.path))
  const hashed = seen.filter(each => each.mark !== 'D' && !each.path.endsWith('/'))
  if (hashed.length > PROGRESS_FILES) return null
  const ids = new Map<string, string>()
  for (let at = 0; at < hashed.length; at += HASH_CHUNK) {
    const chunk = hashed.slice(at, at + HASH_CHUNK).map(each => each.path)
    const out = await git('hash-object', '--no-filters', '--', ...chunk)
    const got = out.exitCode !== 0 || out.cut === true ? [] : out.stdout.split('\n').map(line => line.trim()).filter(line => line !== '')
    if (got.length !== chunk.length) return null
    chunk.forEach((path, n) => ids.set(path, got[n] as string))
  }
  for (const each of seen) lines.push(`W ${each.mark} ${ids.get(each.path) ?? (each.mark === 'D' ? 'deleted' : 'folder')} ${each.path}`)
  return printOf(lines.sort().join('\n'))
}
// The guard at a context refresh of the run's phase (DECISIONS 885 (2)): the phase's count from a print taken now
// (`cycleCounted`), from `base` where the caller holds the record. Nothing (no write, no count) for no phase in hand, a
// record that cannot be read, or a print git could not give. At the 3rd refresh in a row with no progress, the halt in
// the refresh's place, with the turn's banner and the agent it names, as the re-kick cap's halt is decided.
async function cycleStep($: EngineInterface, loop: LoopState, action: Extract<Action, { kind: 'refresh' }>, base?: RunRecord): Promise<{ record?: RunRecord; stalls?: number; halt?: Action }> {
  const n = loop.baseline
  if (typeof n !== 'number') return {}
  const record = base ?? await recordFor($, loop).catch(() => null)
  if (record === null) return {}
  const counted = cycleCounted(record, n, await progressPrint($, loop.ledgerPath))
  if (counted === null) return {}
  if (counted.stalls < CYCLE_HALT) return counted
  const named = action.waitedOn === undefined ? {} : { waitedOn: action.waitedOn }
  return { record: counted.record, stalls: counted.stalls, halt: { kind: 'halt', reason: cycleHalt(n), banner: action.banner, ...named } }
}
// The hand-off sentence a refresh's kick carries where its phase's count stands at the 2nd refresh in a row with no
// progress, named for the try's builder (`phaseBuilder`, `cycleHandoffLine`); undefined otherwise, or where the record cannot be read.
async function cycleHandoff($: EngineInterface, loop: LoopState): Promise<string | undefined> {
  const n = loop.baseline
  if (typeof n !== 'number') return undefined
  const phase = (await recordFor($, loop).catch(() => null))?.phases.find(each => each.n === n)
  if (phase?.cycle === undefined || phase.cycle.stalls < CYCLE_HANDOFF) return undefined
  return cycleHandoffLine(n, phaseBuilder(phase, loop.sonnet === true))
}
// A clear of a halt (DECISIONS 885 (2)): every phase's count starts again from 0, with the print taken now, written onto the
// cleared run.
async function cycleReset($: EngineInterface, loop: LoopState) {
  const record = await recordFor($, loop)
  const cleared = cycleCleared(record, await progressPrint($, loop.ledgerPath))
  if (JSON.stringify(cleared) === JSON.stringify(record)) return
  const step = await recorded($, cleared, now => (sameRun(now, loop) ? now : undefined))
  if (step.failed !== undefined) await log($, { event: 'record-unwritten', reason: errorText(step.failed) })
}
// The plan's own files that stand uncommitted (Phase 18 fix turn A), for `/ate run`'s check: of the project's changes as
// the claim's gate reads them (`uncommittedPaths`, ATE's own writes kept), `TODO_<NAME>.md` and the paths under
// `todo-ops/<NAME>/`, in git's order, each compared in one case. Null where there is no check: no repository or no git;
// a read that fails in a repository throws.
async function planUncommitted($: EngineInterface, name: string): Promise<string[] | null> {
  const root = slashed(await $.session.root())
  const all = await uncommittedPaths($, { ledgerPath: `${root}/todo-ops/${name}/LEDGER.md` } as LoopState, [])
  if (all === null) return null
  const [plan, folder] = [`todo_${name}.md`.toLowerCase(), `todo-ops/${name}/`.toLowerCase()]
  return all.filter(path => path.toLowerCase() === plan || path.toLowerCase().startsWith(folder))
}
// Paths as a refusal or the complete line shows them (DECISIONS 749 (C) (4)): the first five, then how many more; redacted.
const fivePaths = (paths: string[]) => redact(`${paths.slice(0, 5).join(', ')}${paths.length > 5 ? ` and ${paths.length - 5} more` : ''}`)
// The words before the run's complete line (DECISIONS 748 (D) (4)), on every path that completes the run: the changes
// that stand uncommitted, ATE's own writes among them (Phase 17 fix turn T9; DECISIONS 805, 808 (A) (2): the plan's
// ledger, backlog, decisions and page, which ATE writes at and after the answer), to commit by path before the session
// asks what next, the words saying so where any of ATE's own stand; '' with none, with no check (no repository, no git),
// or with no run stored. A read that throws is named, and the run's completion is as it was. `held`: the end kick's
// own where items hold the run's end (Phase 18 fix turn Q; DECISIONS 813 (B) (3)), to commit them with the page, or,
// in a run with no page, before the turn ends (Phase 22, polish 74): the run then waits, and asks nothing next.
async function standingLine($: EngineInterface, held: 'page' | 'turn' | null = null): Promise<string> {
  const when = (line: string) => (held === null ? line : line.replace('before you ask what next', held === 'page' ? 'with the page' : 'before you end your turn'))
  try {
    const loop = await load($)
    const own: string[] = []
    const paths = loop === null ? null : await uncommittedPaths($, loop, own)
    if (paths === null || paths.length === 0) return ''
    return when(`Uncommitted changes stand (${fivePaths(paths)})${own.length > 0 ? ", ATE's own writes among them" : ''}: commit them by path before you ask what next. `)
  } catch (error) {
    return when(`The changes left uncommitted could not be read (${redact(errorText(error))}): commit the plan's files by path before you ask what next. `)
  }
}

// The claim's commit gate (Phase 17 fix turn Q; DECISIONS 748 (D) (4)), the tool's claim's and a 🟡's or a 🟢's the session
// ends on (Phase 18 fix turn R; DECISIONS 846 (D)): where git lists changes ATE did not write, the attempt's first claim is
// refused, `why` naming them, with the mark its caller writes (`claimUncommitted`); else the changes that stand (`left`),
// and where git could not be read, that (`unchecked`) and why (`missed`).
type ClaimGate = { why: string; mark: ClaimUncommitted } | { left: string[] | null; unchecked: boolean; missed: string | undefined }
async function claimGate($: EngineInterface, loop: LoopState, phase: number, attempt: number | null): Promise<ClaimGate> {
  const missed: string[] = []
  const uncommitted = await uncommittedPaths($, loop, undefined, missed).catch((error: unknown) => {
    missed.unshift(redact(errorText(error)))
    return null
  })
  const left = uncommitted === null || uncommitted.length === 0 ? null : uncommitted
  const marked = loop.claimUncommitted?.phase === phase && loop.claimUncommitted.attempt === attempt
  if (left !== null && !marked) return { why: `the phase's work is not committed (${fivePaths(left)}); commit it by path, then claim again`, mark: { phase, attempt } }
  return { left, unchecked: uncommitted === null, missed: missed[0] }
}
// A 🟡's or a 🟢's claim the session ends on with no claim through ATE's tool (Phase 18 fix turn R; DECISIONS 846 (D), 693
// (3)), or at a 🔵's halt or wait (fix turn T; DECISIONS 847 (D)), is gated as the tool's is, the plan page's redraw first
// (`redrawGate`, every time, keeping nothing), then the commit (`claimGate`): refused, the tool's line and words, the
// commit's mark kept in the write that counts the turn (`changes`) and the re-kick, and the same phase kicked again with
// the words; true where it was refused.
async function bannerRefused($: EngineInterface, read: LoopState, changes: Partial<LoopState>, banner: Banner | null): Promise<boolean> {
  const n = read.baseline
  if (typeof n !== 'number') return false
  const refuse = async (why: string, mark: ClaimUncommitted | null, line: Record<string, unknown> = {}) => {
    const step = await change($, now => (sameRun(now, read)
      ? { ...unmarked({ ...now, ...changes, lastBanner: banner ?? now.lastBanner }), rekicks: now.rekicks + 1, ...(mark === null ? {} : { claimUncommitted: mark }) }
      : undefined))
    const again = step.after
    if (!step.changed || again === null) {
      await dropped($, 'claim-refused')
      return true
    }
    await log($, { event: 'item-refused', why, banner, ...line })
    $.clock.after(500, async () => {
      await kick($, again, 'claim-refused', `${loopCause('your banner claimed the phase')} ATE took nothing: ${why}.`)
    })
    return true
  }
  if ((await redrawGate($, read, (why, _event, line) => refuse(why, null, line))) !== null) return true
  const attempt = (await recordFor($, read).catch(() => null))?.phases.find(each => each.n === n)?.attempts ?? null
  const gate = await claimGate($, read, n, attempt)
  if (!('why' in gate)) {
    if (gate.unchecked) await claimUnchecked($, gate.missed)
    return false
  }
  return refuse(gate.why, gate.mark)
}

// The claim's redraw gate (Phase 17 fix turn T6; DECISIONS 798 (B) (1), 550; scope item I's third refusal), the tool's
// claim's and a banner's (`bannerRefused`; Phase 18 fix turn T, DECISIONS 847 (D)): the plan page redrawn after the plan's
// last change, a page written and checked after that change, or the claim is refused, every time, naming the plan skill's
// redraw (`pageUnredrawn`), through `refused`, whose answer it returns; null where the page stands redrawn. A check that
// cannot be read refuses the claim too, keeping nothing, so the next claim checks afresh (DECISIONS 800 (2)).
async function redrawGate<T>($: EngineInterface, loop: LoopState, refused: (why: string, event?: string, line?: Record<string, unknown>) => Promise<T>): Promise<T | null> {
  const unredrawn = await pageUnredrawn($, loop).then(rel => ({ rel }), (error: unknown) => ({ rel: null, error }))
  if ('error' in unredrawn) return refused(`the redraw check of the plan page could not be read (${errorText(unredrawn.error)}); nothing was kept, so claim again to check it afresh`)
  // Which step is owed (Phase 17 fix turn T8b; DECISIONS 807 (B)): the check alone, where the page is there and the plan
  // is unchanged since its last write, which no passing check marked; else the whole redraw (`redrawOwed`).
  const owed = unredrawn.rel === null ? null : await redrawOwed($, loop)
  if (unredrawn.rel !== null) {
    return refused(owed?.owed === 'check'
      ? `the plan page, ${unredrawn.rel}, was written after its last check, with the plan unchanged since, so only its check is owed: ` +
        `run the plan checker alone on the page until it prints Page: PASS (its one command, from the project's root: node "${slashed($.plugin.root)}/skills/ate-plan/check-plan.mjs" ${unredrawn.rel}), ` +
        'read the final file whole, then publish it; then claim again'
      : `the plan changed after its page, ${unredrawn.rel}, was last redrawn and checked; redraw the page by the plan skill's §7 and §8 whole ` +
      '(its check, its four checkers, its last look and its commit), then claim again', 'item-refused', owed ?? {})
  }
  return null
}

// A claim through ATE's tool (C15; docs/SPEC.md L-267): the main loop's word that the phase in hand is done, refused for a
// subagent and where the run is halted, waits on the operator or has its checker out or due. Taken, it is stored on the
// run in one write where the run stands as read, logged, and answered in one line naming the phase, the check and the
// banner to end the turn on; the first main turn's end after it that is decided decides it (`claimTaken`), or Clear halt
// (`claimKept`). A second claim replaces it. `begun` marks its write begun (L2-48-2).
async function claimCall(
  $: EngineInterface, loop: LoopState, phase: number, input: Record<string, unknown>,
  refused: (why: string, event?: string, line?: Record<string, unknown>) => Promise<string>, begun: () => void,
): Promise<string> {
  if (typeof input.agentId === 'string') return refused('a subagent cannot claim the phase; the main loop claims it')
  if (loop.halted !== null) return refused(`the run is halted (${loop.halted})`)
  if (typeof loop.waiting === 'string') return refused('the run waits on the operator')
  if (loop.pending !== null || loop.checkerDue === true || (loop.usage?.checker ?? null) !== null) return refused(`ATE's checker is already on phase ${phase}`)
  const record = await recordFor($, loop).catch(() => null)
  const attempt = record?.phases.find(each => each.n === phase)?.attempts ?? null
  // Every claim's turn ends on ⏳, the last one's too (DECISIONS 693 (3)): the operator is asked only after the pass, by
  // the end's kick (`endKick`), so a check that fails sends its retry with no 🔵 said before it.
  // The plan page redrawn after the plan's last change first (`redrawGate`). Before the commit's check, since the redraw
  // ends on its own commit.
  const redrawn = await redrawGate($, loop, refused)
  if (redrawn !== null) return redrawn
  // The phase's work committed first (Phase 17 fix turn Q; DECISIONS 748 (D) (4)): where git lists changes ATE did not
  // write (`uncommittedPaths`), the attempt's first claim is refused naming them, and the run keeps that it was
  // (`claimUncommitted`), so the attempt's next claim is taken with the paths in its line. No check without git.
  // A git read that fails or runs past its time in the repository leaves the claim taken as it is, logged and said, as
  // the done page's hold does (Phase 18 fix turn K); a check that throws is a failed read too, its words said (fix turn N).
  // The gate is `claimGate`, a 🟡's or a 🟢's the session ends on too (`bannerRefused`).
  const gate = await claimGate($, loop, phase, attempt)
  if ('why' in gate) {
    await change($, now => (sameRun(now, loop) ? { ...now, claimUncommitted: gate.mark } : undefined)).catch(noted($, 'the uncommitted claim could not be marked'))
    return refused(gate.why)
  }
  const left = gate.left
  const claimed: Claim = { phase, attempt, at: await $.clock.now(), end: '⏳ HANDS OFF STOP' }
  begun()
  const step = await change($, now => (sameRun(now, loop) ? { ...now, claimed } : undefined))
  if (step.failed !== undefined) return refused(`the claim could not be written (${errorText(step.failed)})`)
  if (!step.changed) return refused('the run changed while the claim was made')
  await log($, { event: 'claim-taken', phase, attempt, end: claimed.end, ...(left === null ? {} : { uncommitted: left }) })
  if (gate.unchecked) await claimUnchecked($, gate.missed)
  const check = loop.validate ? `ATE's checker checks phase ${phase} once this turn ends` : `no checker runs: ATE passes phase ${phase} once this turn ends`
  const awaiting = loop.validate ? `awaiting ATE's checker on phase ${phase}` : `awaiting ATE's pass of phase ${phase}`
  return `ATE took the claim on phase ${phase}: ${check}. End this turn with ${claimed.end} — ${awaiting}.`
}

// The backlog tool (design note 4, section C.2): the call is checked whole (a run armed here, this session holding it, a
// phase in hand), then the proposal. A refused proposal's text is neither stored nor logged, only the reason; one the
// add-on takes is written by the add-on, and the model is told its id and what to do, never handed a write. `followup-done`
// marks an open follow-up done: the model's claim about its own work, logged with its `agentId`, which the operator's QA
// look checks; any other id is refused. `claim` is the main loop's word that its phase is done (`claimCall`). `begun`
// marks a write step begun: a throw past it may follow the write (L2-48-2), and the hook's catch says so.
async function backlogCall($: EngineInterface, input: Record<string, unknown>, begun: () => void): Promise<string> {
  const refused = async (why: string, event = 'item-refused', line: Record<string, unknown> = {}) => {
    await log($, { event, why, ...line })
    return `ATE took nothing: ${why}.`
  }
  const loop = await load($)
  if (loop === null || !loop.armed) return refused('no run is armed here')
  if (heldByAnother(loop, await leaseOf($), await $.clock.now())) return refused('another session holds this run; it is raised there')
  if (typeof loop.baseline !== 'number') return refused('no phase is in hand')
  if (input.action !== 'raise' && input.action !== 'followup-done' && input.action !== 'claim') return refused('action must be raise, followup-done or claim')
  if (input.action === 'claim') return claimCall($, loop, loop.baseline, input, refused, begun)
  const at = await isoNow($)
  let held: Backlog
  try {
    held = (await backlogFor($, loop)) ?? seedBacklog(null, nameOf(loop), null, at).backlog
  } catch (error) {
    return refused(`the backlog could not be read (${errorText(error)})`)
  }
  const by = typeof input.agentId === 'string' ? input.agentId : null
  if (input.action === 'followup-done') {
    const id = typeof input.id === 'string' && /^FU-\d+$/.test(input.id) ? input.id : null
    const open = held.followUps.find(each => each.id === id && !each.done)
    if (open === undefined) return refused(id === null ? 'id must name an open follow-up (FU-<n>)' : `${id} is no open follow-up`)
    const marked = (read: Backlog) => ({ ...read, followUps: read.followUps.map(each => (each.id === open.id ? { ...each, done: true, doneAt: at } : each)) })
    let still = true
    begun()
    const failed = await backlogStep($, loop, read => {
      still = (read ?? held).followUps.some(each => each.id === open.id && !each.done)
      return still ? marked(read ?? held) : undefined
    })
    if (failed !== undefined) return refused(`the backlog could not be written (${errorText(failed)})`)
    if (!still) return refused(`${open.id} is no open follow-up`)
    await log($, { event: 'followup-done', id: open.id, item: open.item, by })
    return `ATE marked ${open.id} done; the operator's QA look checks it.`
  }
  // A choice settles on the run's own timer, taken at arm (design note 4, section H), which after arm only Claude's tool changes,
  // as Auto-answer after (docs/SPEC.md L-211); a loop armed before it had one, on the default.
  const timerMinutes = loop.timerMinutes ?? TIMER_MINUTES
  // The cap counts the phase's current attempt (design note 4, section C.2), read from the record; null where it cannot be.
  const baseline = loop.baseline
  const attempt = (await recordFor($, loop).catch(() => null))?.phases.find(each => each.n === baseline)?.attempts ?? null
  const context = { categories: held.categories, phase: baseline, attempt, at, timerMinutes, by }
  const checked = proposalChecks(input, { ...context, held: held.items })
  if ('why' in checked) return refused(checked.why)
  let step = raised(held, checked.item)
  if (!step.fresh) return raiseReply(step.item, false)
  try {
    backlogText(step.backlog)
  } catch {
    return refused('the backlog is at its cap', 'backlog-full')
  }
  // Both caps are checked again on the step's read, in the order above (DECISIONS 2026-10-28): the phase's open items
  // raised through the tool, then the file's. Where either refuses, nothing is written, and the reply and the line are
  // the refusal it gives before the step. The item takes the run's Auto-answer after as the step reads it, for its time
  // and its clock, so a change made since this call's load stands for it too, where the change's times move found nothing
  // to move.
  let late = null as { why: string; event?: string } | null
  begun()
  const failed = await backlogStep($, loop, (read, now) => {
    context.timerMinutes = now.timerMinutes ?? TIMER_MINUTES
    const again = proposalChecks(input, { ...context, held: (read ?? held).items })
    if ('why' in again) {
      late = { why: again.why }
      return undefined
    }
    step = raised(read ?? held, again.item)
    if (!step.fresh) return undefined
    try {
      backlogText(step.backlog)
    } catch {
      late = { why: 'the backlog is at its cap', event: 'backlog-full' }
      return undefined
    }
    return step.backlog
  })
  if (failed !== undefined) return refused(`the backlog could not be written (${errorText(failed)})`)
  if (late !== null) return refused(late.why, late.event)
  if (!step.fresh) return raiseReply(step.item, false)
  await raisedLines($, loop, [step.item])
  // A choice's quiet timer counts from its proposal (design note 4, section F): the sweep runs just after it is due.
  if (step.item.kind === 'choice') $.clock.after(context.timerMinutes * 60_000 + 500, () => settleDue($).catch(noted($, 'a settlement failed')))
  return raiseReply(step.item, true)
}

// Claude's tool (DECISIONS 2026-10-23, 2026-10-27; docs/SPEC.md L-205 to L-212): a change the operator asks for in plain
// words, made at once on Settings' own steps, or the newest one that still stands taken back (`undo`), or Yolo or office
// hours set at once with the footer's Undo (DECISIONS 560), or a backlog item answered in the operator's words from the
// chat (`answer`, S10ad-1; L-218). The call is
// checked whole (a run armed here, halted or not, this session holding it, the main session's own call), then the ask;
// a refusal writes nothing and logs one `change-refused` line. A change is decided and written in one step against the
// run as it is then, kept on the run's `changes`, logged as one `setting-changed` line and shown in the band's footer with
// [ Undo ]; an ask that lands on the value the setting has writes none of them. Auto-answer after's change, and its undo,
// then move the open questions' times (`timesMoved`).
const CHANGE_TOOL = 'ate_change'
// ATE's line below a message that asks to stop the run at a halt a message would clear (`stopAsked`; Phase 22, V3a4-O2;
// DECISIONS 932): the message lifts nothing and kicks nothing, and the session stops the run through the tool.
const STOP_ASKED = "ATE: the run stays halted, and nothing was lifted or kicked: the operator's message asks to stop the run. " +
  `Stop it with ${CHANGE_TOOL}'s stop, their words with it, and build nothing else.`
// The same below one that arrives while the run waits on the operator with no halt (Phase 24, VK-1; DECISIONS 934): it
// answers no item, ends no wait and kicks nothing.
const STOP_AT_WAIT = "ATE: the run still waits, and nothing was answered or kicked: the operator's message asks to stop the run. " +
  `Stop it with ${CHANGE_TOOL}'s stop, their words with it, and build nothing else.`
// Whether `loop` stands at a halt that a message would clear: not an approval stop, not a pause (`haltBy`; DECISIONS 547).
const messageClears = (loop: LoopState) => loop.halted !== null && loop.haltBy !== 'pause' && loop.gate !== 'approval'
const SETTING_FORMS: Record<SettingKey, string> = {
  compact_at: 'compact_at takes 250k or a token count', max_restarts: 'max_restarts takes a whole count, such as 10',
  wake_if_idle_for: 'wake_if_idle_for takes 35 min, 1 h or a number of minutes',
  auto_answer_after: 'auto_answer_after takes 30 min, 4 h or a number of minutes', checker_model: 'checker_model takes haiku, sonnet or opus',
}
// When the run next reads each: the context against Compact at at the next wrap-up note and ⏳ decision; the cap at the
// next ⏳ refresh, 🟡 claim or park's kick; the minutes at the next ⏳ wait's timer (a wait already timed keeps its own);
// Auto-answer after at once, the open questions' times with it, and at each next proposal; the checker's model at the
// next checker's spawn (one spawned keeps its own).
const SETTING_WHEN: Record<SettingKey, string> = {
  compact_at: 'from its next check', max_restarts: 'from its next restart', wake_if_idle_for: 'from its next wait',
  auto_answer_after: "the open questions' times move too", checker_model: 'from its next check',
}
// A setting's value as the run holds it, as Settings reads it (`settingsOf`); Compact at has none with no budget stored,
// and Auto-answer after none with no `timerMinutes` (a run stored by an older add-on).
const settingNow = (state: LoopState, key: SettingKey): number | string | undefined =>
  key === 'auto_answer_after' ? state.timerMinutes : key === 'checker_model' ? state.validatorModel ?? 'opus'
    : key === 'compact_at' ? state.budget : key === 'max_restarts' ? state.cap ?? REKICK_CAP : state.stallMinutes ?? STALL_MINUTES
// Max restarts' ceiling for an armed run past 300 (L3-3, `settingEnds`): the larger of its cap now and its default by its
// record's rows (`capFor`), the rows as the add-on last read or wrote the record (`keepRecord`; `record`, where the caller
// read it already), so a draw reads no file;
// none where that is another run's.
async function capTop($: EngineInterface, loop: LoopState, record?: { name: string; phases: unknown[] } | null): Promise<number> {
  const kept = record === undefined ? await read($, lookRecord) : record
  return Math.max(loop.cap ?? REKICK_CAP, kept !== null && kept.name === nameOf(loop) ? capFor(kept.phases.length) : 0)
}
// A disarm's work (ATE's tool's `stop`), its fences the caller's: the `disarm` line, written while the
// state is still there, and the run's changes in Claude's memory folder listed with it (docs/SPEC.md L-113).
async function disarmCommand($: EngineInterface, why = 'disarmed'): Promise<string> {
  const memory = await memoryAtDisarm($)
  const before = await load($)
  // The run act's held start (`why`: `undone` by its Undo) goes with the run, kicking nothing, with one line.
  if (before?.heldStart?.kind === 'run') await log($, { event: 'start-dropped', kind: 'run', rows: [], why })
  await log($, { event: 'disarm' })
  // The run is kept under its own key in the step that removes it (C40; docs/SPEC.md L-08): `/ate run <NAME>` brings it
  // back, and any other arm here drops it. A keep the store refuses keeps nothing, and the run is removed as before.
  const root = await $.session.root()
  const at = await $.clock.now()
  const step = await change($, () => null, false, async held => {
    const keep = keptAtDisarm(held, root, at)
    await (keep === null ? keyedDelete($, disarmedKey(root)) : keyedSet($, disarmedKey(root), redactRecord(keep)))
    return undefined
  })
  if (step.failed !== undefined) await change($, () => null)
  // The plan page's block says the run is stopped (`pageRunWritten`; review A-2-3), from the run as it stood.
  if (step.before !== null) await pageRunWritten($, { ...step.before, armed: false }).catch(pageUnwritten($, step.before))
  const kept = step.failed === undefined ? keptAtDisarm(step.before, root, at) : null
  const back = kept === null ? '' : ` /ate run ${kept.run ?? ''} brings it back as it was (${keptPlace(kept, (await readLedgerAt($, kept.ledgerPath))?.rows.length ?? '?')}); ` +
    'any other arm here drops it, and a fresh arm starts the attempts and parks again from the ledger.'
  return reply('ATE · disarmed', `${memory}${back}`.trim())
}

// The session's acts through ATE's tool (Phase 17, slice E; DECISIONS 545, 546, 570): each does the operator's own act's
// work, fenced as that act is (`operatorAct` with no origin, as a press in this session's own band has: no typed origin's
// reach changes), never from a subagent, and recorded in one `session-act` line with its input, the words that asked for
// it and the session that made it, written before the act's own work. The acts' words are `TOOL_ACTS` (loop.ts).
// An act's via, as its lines and its kick's cause name it: ATE's tool, with the words that asked for it where given.
const actVia = (words: string | null) => (words === null || words.trim() === '' ? "ATE's tool" : `ATE's tool, asked "${redact(words.trim())}"`)
// A footer line's who for a call of ATE's tool (Phase 22, L5-5): `claude` where no words of the operator's came with it, so
// the line reads `· Claude`, never `· you asked`.
const toolWho = (input: Record<string, unknown>): 'claude' | undefined => (typeof input.words === 'string' && input.words.trim() !== '' ? undefined : 'claude')
async function actCall($: EngineInterface, input: Record<string, unknown>, refused: (why: string) => Promise<string>): Promise<string> {
  const subagent = typeof input.agentId === 'string'
  if (subagent) return refused('the call came from a subagent; only the main session hears the operator')
  const act = String(input.action)
  const fenced = await operatorAct($, null, act)
  if (fenced !== null) return fenced
  // The call's own input, as the tool's schema names it (the event's other keys, its id and its tool, are the host's).
  const given = Object.fromEntries(Object.entries(input).filter(([key]) => ['plan', 'path', 'setting', 'value', 'scope', 'id'].includes(key)))
  const words = typeof input.words === 'string' ? input.words : null
  // The project's events file, armed or not (DECISIONS 546, 614 (3)), as a refused arm's line goes (571): a `run` act's
  // line is written before its arm.
  await log($, { event: 'session-act', act, input: given, words, session: await $.session.id() }, await $.session.root())
  if (act === 'run') return runAct($, typeof input.plan === 'string' && input.plan.trim() !== '' ? input.plan.trim() : null, words, refused)
  if (act === 'pause') return pauseAct($, words, refused)
  if (act === 'pause-after' || act === 'pause-after-off') return pauseAfterAct($, act === 'pause-after', actVia(words))
  if (act === 'resume') return resumeAct($, words, refused)
  if (act === 'hide-band' || act === 'show-band') return bandAct($, act === 'hide-band', actVia(words))
  if (act === 'unlock') return unlockAsked($, typeof input.path === 'string' ? input.path.trim() : '', CHANGE_TOOL, toolWho(input) === 'claude')
  // `setup` (DECISIONS 652 (3)): `/ate setup`'s own path, fenced as a press in this session's band is (no typed origin).
  if (act === 'setup') return setupCommand($, [], null)
  // `setup-undo` (DECISIONS 574): done only when asked, as `run` is.
  if (act === 'setup-undo') return words === null || words.trim() === '' ? refused("setup-undo needs the operator's words that asked for it") : setupUndo($, actVia(words))
  return disarmCommand($)
}

// `run` (DECISIONS 531, 539, 573): done only when asked, so never with no words that asked for it (DECISIONS 606); the
// plan named, or the project's one plan (`planNamed`); then `/ate run`'s own path with ATE's tool as its origin, every
// check it has. Its kickoff is not sent: it is held on the stored run for the footer's minute (a held start of the kind
// `run`, L-219's), with the footer's [ Undo ], and built at its time from the run as it then is (`runHeldGo`).
async function runAct($: EngineInterface, plan: string | null, words: string | null, refused: (why: string) => Promise<string>): Promise<string> {
  if (words === null || words.trim() === '') return refused("run needs the operator's words that asked for it")
  // One NAME and no more (DECISIONS 570 (2), 615): `/ate run`'s options (`reset`, `cap=`, `validator=` …) are not the
  // tool's, so a plan that `runWords` does not read as a NAME alone is refused before anything is read, and `runCommand`
  // gets the NAME alone.
  if (plan !== null && runWords(plan)?.name !== plan) return refused("the plan is one NAME of letters, digits, _ or -, with no options: /ate run's options are the operator's own")
  const found = await planNamed($, (await $.session.root()).replace(/\\/g, '/'), plan)
  if ('why' in found) return refused(found.why)
  const via = actVia(words)
  const outcome = await runCommand($, found.name, CHANGE_TOOL, false, words)
  if (outcome.kickoff === undefined) return outcome.text
  const at = await $.clock.now()
  const armed = await load($)
  const step: StartHeld = { kind: 'run', rows: [], due: at + FOOTER_MS, epoch: armed?.epoch ?? null, via }
  const put = await change($, now => (now !== null && now.armed && (now.epoch ?? null) === step.epoch && (now.heldStart ?? null) === null ? { ...now, heldStart: step } : undefined))
    .catch(() => null)
  if (put === null) {
    // The store refused the held start: the run armed is kicked at once, as the typed command kicks it, or, inside a
    // running main turn, at that turn's end (`barredSend`), and the reply says no Undo minute was held (DECISIONS 615).
    const went = await barredSend($, outcome.kickoff, 'kickoff', true)
    return `${outcome.text}\n\nIts kickoff ${went ? 'went at once' : 'goes once this turn ends'}: the store refused to hold it, so no Undo minute was held; ATE's tool's stop ends the run.`
  }
  // The stored run changed between its arm and the hold (another hand's disarm or arm): its kickoff is not this run's.
  if (!put.changed) return `${outcome.text}\n\nThe run changed before its kickoff could be held, so nothing was kicked.`
  const id = `r${at}`
  await log($, { event: 'start-held', id, kind: 'run', rows: [], due: new Date(step.due).toISOString(), via })
  await heldTimer($, step.due)
  await update($, bandChange, () => ({ event: 'run-held', id, at, run: found.name, held: { epoch: step.epoch } }))
  footerGoes($, at)
  return `${outcome.text}\n\nThe kickoff goes in a minute; the box's Undo, or undo through this tool, stops the run before it starts.`
}
// A kick sent from a later event, as `command.run` sends the kickoff: a hook the turn waits on refuses a prompt or a command.
function laterKick($: EngineInterface, kick: Kick) {
  if ('skill' in kick) return sendKick($, kick)
  const text = kick.prompt
  $.clock.after(0, () => void $.prompt.submit({ text }))
}
// The footer's newest line where it is the run act's held start in its minute: its id, else null.
async function startShown($: EngineInterface): Promise<string | null> {
  const shown = await read($, bandChange)
  return shown !== null && shown.event === 'run-held' && /^r\d+$/.test(shown.id ?? '') && await $.clock.now() - shown.at < FOOTER_MS ? shown.id ?? null : null
}
// That start's Undo, the press's or the tool's: the run stopped through the stop's own work (`disarmCommand`), while the
// footer shows it and its start is still held on the run of its arming; else the why, and nothing changes.
async function runUndo($: EngineInterface, id: string): Promise<string | null> {
  const shown = await read($, bandChange)
  const loop = await load($)
  if ((await startShown($)) !== id || shown === null) return 'that start is no longer in the footer'
  if (loop === null || !loop.armed || loop.heldStart?.kind !== 'run' || (loop.epoch ?? null) !== (shown.held?.epoch ?? null)) return 'the run has started'
  await disarmCommand($, 'undone')
  return null
}
// The run act's held start at its time (`heldStartDue`): the kickoff built from the run as it then is and sent.
async function runHeldGo($: EngineInterface, step: StartHeld) {
  const state = await load($)
  if (state === null || (state.epoch ?? null) !== step.epoch) return log($, { event: 'start-dropped', kind: step.kind, rows: [], why: 'another-arming' })
  const record = await recordFor($, state).catch(() => null)
  const kick = await runKickoff($, state, record, nameOf(state), step.via)
  await barredSend($, kick, 'kickoff', true)
}

// The run's plan file's SHA-256 as it now stands (`TODO_<NAME>.md` at the root), or null where it cannot be read.
async function planHash($: EngineInterface, loop: LoopState): Promise<string | null> {
  return planHashOf($, nameOf(loop))
}
// The same, where a read that fails throws (the redraw gate's: DECISIONS 800 (2)); null only where the file is not there.
async function planHashRead($: EngineInterface, loop: LoopState): Promise<string | null> {
  const path = `${slashed(await $.session.root())}/TODO_${nameOf(loop)}.md`
  return (await $.fs.exists(path)) ? sha256Text(await $.fs.read(path)) : null
}
// The same, by the run's name (an arm's, before its run is stored).
async function planHashOf($: EngineInterface, name: string): Promise<string | null> {
  try {
    const path = `${slashed(await $.session.root())}/TODO_${name}.md`
    return (await $.fs.exists(path)) ? sha256Text(await $.fs.read(path)) : null
  } catch {
    return null
  }
}

// `pause` (DECISIONS 573 (1)): the run's halt, its reason naming the pause and the words that asked for it; the run stays
// armed and held where it is, and no kick goes until the band's Clear halt or `resume` lifts it. Unlike other halts, the
// operator's other messages never lift it (`haltBy: 'pause'`): a pause's planning round is talk in chat (DECISIONS 547).
async function pauseAct($: EngineInterface, words: string | null, refused: (why: string) => Promise<string>): Promise<string> {
  const loop = await load($)
  if (loop === null || !loop.armed) return refused('no run is armed here')
  if (loop.halted !== null) return refused(`the run is halted already: ${loop.halted}`)
  const reason = words === null || words.trim() === '' ? "paused through ATE's tool" : `paused through ATE's tool: "${redact(words.trim())}"`
  await act($, loop, { kind: 'halt', reason, banner: null }, { haltBy: 'pause', planMark: await planHash($, loop), planHeard: false })
  if ((await load($))?.halted !== reason) return refused('the run changed while ATE read it; ask again')
  return `paused: the run is halted (${reason}); Resume in the box, or resume through this tool when the operator asks, lifts it`
}

// The pause after this phase (Phase 20, slice A; DECISIONS 874 (2)): set on the run armed here and not halted, as the
// phase in hand, or cancelled, halted or not (a cancel while halted keeps a pause set before another halt from standing
// past that halt's resume); one `pause-after` line each. Read at the next phase's PASS close (`passed`), never before.
// The tool's reply (`pauseAfterAct`) and the band's toast (`pauseAfterPressed`) are its callers'.
type PauseAfter = { why: string } | { phase: number; run: string; already: boolean }
async function pauseAfterSet($: EngineInterface, set: boolean, via: string): Promise<PauseAfter> {
  const loop = await load($)
  if (loop === null || !loop.armed) return { why: 'no run is armed here' }
  if (set && loop.halted !== null) return { why: `the run is halted: ${loop.halted}` }
  if (typeof loop.baseline !== 'number') return { why: 'the run has no phase in hand' }
  const held = typeof loop.pauseAfter === 'number'
  if (!set && !held) return { why: 'no pause after this phase is set' }
  if (set && held) return { phase: loop.pauseAfter as number, run: nameOf(loop), already: true }
  // At the last phase the pass completes the run and drops the pause (`passed`): a set there is refused, never held for
  // nothing (Phase 22, polish 38).
  if (set) {
    const n = loop.baseline
    let record: RunRecord
    try {
      record = await recordFor($, loop)
    } catch (error) {
      return { why: failedOf("the run's record", 'read', error) }
    }
    if (record.phases.every(each => each.n === n || each.status === 'done')) return { why: `phase ${n} is the last; the run completes after it` }
  }
  const step = await change($, now => (now !== null && now.armed && (!set || now.halted === null) && now.epoch === loop.epoch && typeof now.baseline === 'number'
    && (typeof now.pauseAfter === 'number') === held ? { ...now, pauseAfter: set ? now.baseline : null } : undefined))
  if (!step.changed || step.after === null) return { why: 'the run changed while ATE read it; ask again' }
  const phase = set ? step.after.pauseAfter as number : loop.pauseAfter as number
  await log($, { event: 'pause-after', set, phase, via })
  return { phase, run: nameOf(loop), already: false }
}
async function pauseAfterAct($: EngineInterface, set: boolean, via: string): Promise<string> {
  const done = await pauseAfterSet($, set, via)
  if ('why' in done) return refusedReply('pause after this phase', done.why)
  if (done.already) return reply('ATE · pause after this phase unchanged', `it is set already, since phase ${done.phase}; nothing changed.`)
  return set
    ? reply('ATE · pause after this phase set', `the run halts at the next phase close (phase ${done.phase} is in hand), in place of starting the next phase; ` +
      'resume lifts that halt, and pause-after-off cancels the pause before it.')
    : reply('ATE · pause after this phase cancelled', 'the run goes on past the next phase close.')
}
// `hide-band` and `show-band` (Phase 20, slice C; DECISIONS 878 (c)): the band above the prompt hidden or shown at the
// operator's plain words, armed or not; this machine's for the project, kept in the store under `band-hidden:<root>`, so
// it outlives the session and holds in each window of the project (another draws it at its next redraw). A hidden band
// draws nothing above the prompt; the status line, the pane, the event log and the notices go on. A halt or an approval
// stop shows it again by itself and clears the key (`bandUnhidden`), so hide-band is refused while the run is halted; it
// stays shown until hidden again. One `band-hidden` or `band-shown` line; the state the band has already changes nothing.
async function bandAct($: EngineInterface, hide: boolean, via: string): Promise<string> {
  const root = await $.session.root()
  const loop = hide ? await load($) : null
  if (loop !== null && loop.halted !== null) return refusedReply('hide-band', `the run is halted (${loop.halted}), and a halt or an approval stop shows the band`)
  if (isRecord(await keyedRead($, hiddenKey(root))) === hide) return reply('ATE · band unchanged', `it is ${hide ? 'hidden' : 'shown'} already; nothing changed.`)
  if (hide) await keyedSet($, hiddenKey(root), { schema: 1, at: await isoNow($), via })
  else await keyedDelete($, hiddenKey(root))
  await log($, { event: hide ? 'band-hidden' : 'band-shown', via }, root)
  await update($, bandHiding, n => n + 1)
  return hide
    ? reply('ATE · band hidden', 'nothing is drawn above the prompt now; the status line, the event log and the notices go on. A halt or an approval stop ' +
      'shows the band again by itself, and show-band brings it back.')
    : reply('ATE · band shown', 'the band is drawn above the prompt again.')
}
// A hidden band shown again at a halt or an approval stop (`save`): the key cleared, with one `band-shown` line.
async function bandUnhidden($: EngineInterface, root: string, why: 'halt' | 'approval') {
  if (!isRecord(await keyedRead($, hiddenKey(root)))) return
  await keyedDelete($, hiddenKey(root))
  await log($, { event: 'band-shown', why }, root)
  await update($, bandHiding, n => n + 1)
}

// The band's In Focus button (DECISIONS 874 (2)): the operator's own press, under the band's origin rule; a toast.
async function pauseAfterPressed($: EngineInterface, set: boolean, via: string) {
  const refused = await operatorAct($, null, 'pause after this phase')
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  const done = await pauseAfterSet($, set, via)
  if ('why' in done) say($, 'toast', refusalToast(refusedReply('pause after this phase', done.why)))
  else say($, 'toast', set ? `✓ Pause after this phase · ${done.run}: the run halts at the next phase close` : `✓ Pause cancelled · ${done.run}`)
}

// Continue until (Phase 20, slice A; DECISIONS 874 (3)): the rule on the run armed here, halted or not, read against its
// record's phases and this machine's clock (`untilParse`); one `setting-changed` line, the footer's line with [ Undo ]
// (`who` for a press) and the rule before it kept for that Undo (`untilChange`). It never touches another setting. A
// phase's rule or all asked again changes nothing; a time or hours asked again is resolved anew.
type UntilSet = { why: string } | { from: string; to: string; until: UntilRule | null; run: string; same: boolean }
async function untilSet($: EngineInterface, value: unknown, via: string, who?: 'you' | 'claude'): Promise<UntilSet> {
  const loop = await load($)
  if (loop === null || !loop.armed) return { why: 'no run is armed here' }
  let record: RunRecord
  try {
    record = await recordFor($, loop)
  } catch (error) {
    return { why: failedOf("the run's record", 'read', error) }
  }
  const at = await $.clock.now()
  const parsed = untilParse(value, at, machineOffset, record.phases)
  if ('why' in parsed) return parsed
  const from = untilText(loop.until)
  const to = untilText(parsed.until)
  if (from === to && parsed.until?.at === undefined) return { from, to, until: parsed.until, run: nameOf(loop), same: true }
  const id = `t${at}`
  const step = await change($, now => (now !== null && now.armed && now.epoch === loop.epoch && untilText(now.until) === from
    ? { ...now, until: parsed.until, untilChange: { id, was: now.until ?? null } } : undefined))
  if (!step.changed) return { why: 'the run changed while ATE read it; ask again' }
  await log($, { event: 'setting-changed', key: 'until', from, to, via, id }).catch(noted($, `the setting-changed line of ${id} could not be written`))
  await footed($, 'setting-changed', id, { key: 'until', from, to, epoch: loop.epoch ?? null, ...(who === undefined ? {} : { who }) })
    .catch(noted($, `the footer's line of ${id} could not be set`))
  return { from, to, until: parsed.until, run: nameOf(loop), same: false }
}
// What a rule does, in the tool's reply.
const untilWords = (until: UntilRule | null) => (until === null ? 'the run goes on through every phase'
  : until.phase !== undefined ? `the run halts once phase ${until.phase} passes, in place of starting the next phase`
    : `the run halts at the first phase close at or after ${clockOf(new Date(until.at ?? 0).toISOString())}`)
// The words that say a resume set the rule back to all, in its reply and its toast.
const untilBack = (rule: string) => `continue until is back to all (it was ${rule})`
// ATE's tool's `set` on `until`, fenced as an act is.
async function untilCall($: EngineInterface, input: Record<string, unknown>): Promise<string> {
  if (typeof input.agentId === 'string') return refusedReply('until', 'the call came from a subagent; only the main session hears the operator')
  const fenced = await operatorAct($, null, 'until')
  if (fenced !== null) return fenced
  const set = await untilSet($, input.value, CHANGE_TOOL, toolWho(input))
  if ('why' in set) return refusedReply('until', set.why)
  if (set.same) return reply('ATE · until unchanged', `Continue until is ${set.to} already; nothing changed.`)
  return reply('ATE · until set', `Continue until ${set.to}: ${untilWords(set.until)}${set.from === 'all' ? '' : ` (it was ${set.from})`}.`)
}
// Settings' `<` `>` of the rule (DECISIONS 874 (3)): the operator's own press, under the band's origin rule; a toast.
async function untilPressed($: EngineInterface, dir: -1 | 1, via: string): Promise<void> {
  const no = (why: string) => void say($, 'toast', refusalToast(refusedReply('change', why)))
  const refused = await operatorAct($, null, 'change')
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  const loop = await load($)
  if (loop === null || !loop.armed) return no('no run is armed here')
  const record = await recordFor($, loop).catch(() => null)
  if (record === null) return no("the run's record could not be read")
  const to = untilSteps(loop.until, record.phases)[dir < 0 ? 0 : 1]
  if (to === null) return no(`Continue until is ${untilText(loop.until)}, the end of its range`)
  const set = await untilSet($, to, via, 'you')
  if ('why' in set) return no(set.why)
  say($, 'toast', `✓ Continue until ${set.to} · ${set.run}`)
}
// The footer's newest line where it is a change of the rule in its minute: its id, else null.
async function untilShown($: EngineInterface): Promise<string | null> {
  const shown = await read($, bandChange)
  return shown !== null && shown.event === 'setting-changed' && /^t\d+$/.test(shown.id ?? '') && await $.clock.now() - shown.at < FOOTER_MS ? shown.id ?? null : null
}
// That change taken back, the footer's [ Undo ] or the tool's undo, while the footer shows it and the run holds the rule
// it set: the rule before it, one `setting-changed` line naming it (`undid`) and the footer's undone line.
async function untilUndo($: EngineInterface, id: string, via: string): Promise<{ why: string } | { undone: { key: string; from: number | string; to: number | string } }> {
  const shown = await read($, bandChange)
  const setting = shown?.setting
  if ((await untilShown($)) !== id || shown === null || setting === undefined) return { why: 'that change is no longer in the footer' }
  const loop = await load($)
  if (loop === null || !loop.armed || (loop.epoch ?? null) !== setting.epoch) return { why: 'that change was made in an earlier arming' }
  const kept = loop.untilChange ?? null
  if (kept === null || kept.id !== id) return { why: 'that change is undone already' }
  if (untilText(loop.until) !== setting.to) return { why: `Continue until is ${untilText(loop.until)} now, not ${setting.to}` }
  const step = await change($, now => (now !== null && now.armed && now.epoch === loop.epoch && now.untilChange?.id === id ? { ...now, until: kept.was, untilChange: null } : undefined))
  if (!step.changed) return { why: 'the run changed while ATE read it; ask again' }
  await log($, { event: 'setting-changed', key: 'until', from: setting.to, to: setting.from, via, undid: id }).catch(noted($, `the setting-changed line of ${id}'s undo could not be written`))
  await footed($, 'setting-undone', id, setting).catch(noted($, `the footer's line of ${id}'s undo could not be set`))
  return { undone: setting }
}

// `resume` (DECISIONS 573 (1), (2)), done only when asked, so never with no words that asked for it (DECISIONS 606): Clear
// halt's own path at a halt that is no approval stop and not the tripwire's (DECISIONS 548, 605: `haltBy`, which only the
// operator's own Clear halt or typed resume lifts), the halt lifted and the run's kick sent on the act, its via naming
// ATE's tool and the words.
// At the done page's hold (Phase 17 fix turn T9; DECISIONS 531, 545, 808 (A) (4)), the run not halted: with the
// operator's words that asked for it, the typed resume's own completion as it stands (`doneResumed`), its via naming
// ATE's tool and those words, and the reply the run's complete line; with none, a refusal that names the hold and the
// operator's ways on.
const DONE_TOOL_REFUSED = 'the run is not halted: its completion is held on the done page; the operator types resume to complete it as it ' +
  'stands, or says so to the session, whose resume through this tool then carries their words'
async function resumeAct($: EngineInterface, words: string | null, refused: (why: string) => Promise<string>): Promise<string> {
  if (words === null || words.trim() === '') {
    const held = await load($).catch(() => null)
    return refused(held !== null && held.halted === null && doneHeldOf(held) ? DONE_TOOL_REFUSED : "resume needs the operator's words that asked for it")
  }
  const loop = await load($)
  if (loop !== null && loop.halted === null && doneHeldOf(loop)) {
    const done = await doneResumed($, loop, actVia(words))
    if (done === null) return refused('the run is held in another session, or changed while ATE read it; ask again')
    if (done === 'recheck') return `resumed: ${RECHECK_RESUMED}`
    return `resumed: the run is complete with no done page. ${await standingLine($)}${COMPLETE_LINE}.`
  }
  if (loop === null || loop.halted === null) return refused('no run is halted here')
  if (loop.gate === 'approval') return refused("the run waits on an approval, which is the operator's own answer in the box")
  if (loop.haltBy === 'tripwire') return refused("the run is halted by ATE's tripwire, which only the operator's own Resume in the box or typed resume lifts")
  // A pause's big change (Phase 17 fix turn T; DECISIONS 773 (3)): the run goes on only once the operator has replied after
  // the plan last changed, so a plan that differs from its hash at the pause or at the operator's newest message since
  // (`planMark`) refuses the resume. The operator's message in any session of the project moves the mark (`keepMessage`,
  // `pauseReplied`; fix turn T5), and the words name the operator's own way out too, the box's Clear halt, which this gate
  // never holds. A pause that predates the mark has none, and resumes as before.
  if (loop.haltBy === 'pause' && loop.planMark !== undefined && (await planHash($, loop)) !== loop.planMark) {
    return refused("the plan changed after the operator's last message: show them the updated plan and its page, ask for their yes, " +
      "and resume once they reply; the operator's own Resume in the box lifts the pause too")
  }
  // Only the halt read here (its gate id): a tripwire's halt written since resolves nothing. The stored prints are kept
  // (DECISIONS 607).
  const lifted = await resolveGate($, 'clear', actVia(words), true, false, gateKey(loop), undefined, undefined, true)
  if (lifted !== true) return lifted
  // A hold owed to the halt lifted (`holdKept`; Phase 22, V1a4-1): the run halts on it in place of the next phase.
  const held = await load($)
  if (held !== null && held.halted !== null && held.haltBy === 'pause') return `resumed: the halt is lifted, and the run halts again on the hold due at that close: ${held.halted}`
  return `resumed: the halt is lifted, and the run goes on${loop.until?.due === true ? `; ${untilBack(loop.until.rule)}` : ''}`
}

// `verify` (Phase 17 slice F §4; slice D's `## For F`; DECISIONS 585, 549): verify-dev-env's readiness list. The skill's
// facts (`claude`, `named`) come from the input; the four the hooks hold are gathered here, never from it: the mode a
// classic hook saw, this act's own answer, the checker started on a one-line task, and a test pop-up. Off Windows no
// pop-up is used, so that fact is present in words that say so (585 (1)); while a run is armed here, the checker's start
// and the pop-up are each failed with why, and neither is tried (585 (2)); the version is the engine's where it gives
// one, else the skill's (585 (3)). One `verify-listed` line; no run state is changed, and the checker's end is no verdict.
const ARMED_UNCHECKED = 'a run is armed: checked when it is not'
const VERIFY_TASK = "ATE's readiness check before a run: reply with the one word ready, and do nothing else."
async function verifyAct($: EngineInterface, input: Record<string, unknown>, loop: LoopState | null): Promise<string> {
  const armed = loop !== null && loop.armed
  const host = await $.session.version().then(got => (typeof got.version === 'string' && got.version !== '' ? got.version : null), () => null)
  const seen = await read($, lastMode)
  const hook: HookFacts = {
    mode: seen === null ? { state: 'failed', why: "no hook of ATE's has seen this session's mode yet" } : { state: 'present', found: seen.mode },
    hooks: { state: 'present', found: `ATE ${(await addonNow($)).version}'s verify act answered` },
    checker: armed ? { state: 'failed', why: ARMED_UNCHECKED } : await verifyChecker($),
    popup: armed ? { state: 'failed', why: ARMED_UNCHECKED } : await verifyPopup($),
  }
  const list = readiness({ claude: input.claude, named: input.named, ...(host === null ? {} : { claude: { state: 'present', found: host } }) }, hook)
  await log($, { event: 'verify-listed', ready: list.ready, rows: list.rows.map(row => [row.check, row.status]) })
  return list.text
}
async function verifyChecker($: EngineInterface): Promise<Fact> {
  try {
    const model = String((await idleValues($)).values.checker_model)
    const spawned = await $.agent.spawn({ subagentType: VALIDATOR_TYPE, prompt: VERIFY_TASK, description: 'ate-validator: a readiness check', model })
    if (spawned.deny !== undefined || spawned.agentId === undefined) return { state: 'absent', why: spawned.deny ?? 'no agent id' }
    return { state: 'present', found: `started as ${spawned.agentId}` }
  } catch (error) {
    return { state: 'failed', why: errorText(error) }
  }
}
async function verifyPopup($: EngineInterface): Promise<Fact> {
  if (platformOf(await $.session.root()) !== 'win32' && !(await shareRoot($))) {
    return { state: 'present', found: "no pop-up is used on this machine: what waits for you reaches you by ATE's band and /ate status" }
  }
  const hours = await readHours($)
  // No office hours is the operator's choice of no pop-ups, so the row is ready (Phase 18 fix turn N): refine asks
  // "Start now?" only where every row is.
  if (hours === null) {
    return { state: 'present', found: "no office hours are set, so no pop-up is shown: what waits for you reaches you by ATE's band and /ate status (set office hours to be reached by one)" }
  }
  if (!inHours(hours, await $.clock.now(), machineOffset)) {
    return { state: 'failed', why: `it is outside your office hours (${hoursEcho(hours)}), so no pop-up is tried now: ask to check again inside them` }
  }
  const sent = await popup($, 'verify', { title: 'ATE: a test pop-up', text: 'ATE checks that its pop-ups reach you. Nothing waits for you.', items: 0, runs: 0 })
  return sent ? { state: 'present', found: `shown at ${await isoNow($)}` } : { state: 'absent', why: "the test pop-up was not shown (ATE's events file has its popup-failed line)" }
}

async function changeCall($: EngineInterface, input: Record<string, unknown>, pastRead: () => void): Promise<string> {
  const refused = async (why: string) => {
    await log($, { event: 'change-refused', why })
    return refusedReply('change', why)
  }
  const loop = await load($)
  // Past its first read, a call's throw may follow a write of its own (O1): the hook's catch says so (`changeFailed`).
  pastRead()
  if (input.action === 'verify') return verifyAct($, input, loop)
  if (TOOL_ACTS.includes(String(input.action))) return actCall($, input, refused)
  // Continue until is the run's own (DECISIONS 874 (3)), refused with no run armed here and kept in no file.
  if (input.action === 'set' && input.setting === 'until') return untilCall($, input)
  // The effort and the notification level are this machine's (DECISIONS 874 (4), (5)): set with or without a run armed here.
  const machine = MACHINE_KEYS.find(each => input.action === 'set' && each === input.setting)
  if (machine !== undefined) return machineCall($, machine, input)
  if (loop === null || !loop.armed) return idleCall($, loop, input, refused)
  if (heldByAnother(loop, await leaseOf($), await $.clock.now())) {
    // A setting's set from the main session there is kept in its scope's file, for the session that holds the run to take
    // (S13e-6, `heldCall`); the main session's answer to an item, said in the chat, and its Undo in the footer's minute
    // count there as the box's does and go on below, the answer's own path holding its step for the holder (S13ap, C51;
    // DECISIONS 2026-11-17; docs/SPEC.md L-238); every other call there keeps the held refusal.
    const own = input.action === 'set' && typeof input.agentId !== 'string' && input.setting !== 'yolo' && input.setting !== 'office_hours'
    const foot = input.action === 'undo' ? await read($, bandChange) : null
    const counted = typeof input.agentId !== 'string' && (input.action === 'answer'
      || (foot !== null && foot.event === 'item-answered' && foot.id !== undefined && foot.held !== undefined && await $.clock.now() - foot.at < FOOTER_MS))
    if (!counted) return own ? heldCall($, loop, input, refused) : refused('another session holds this run; ask there')
  }
  if (typeof input.agentId === 'string') return refused('the call came from a subagent; only the main session hears the operator')
  if (input.action !== 'set' && input.action !== 'undo' && input.action !== 'answer') return refused('action must be set, undo or answer')
  if (input.action === 'undo') {
    // An answer that holds first (S10ad-2c; DECISIONS 2026-10-30, slice S10ad-2's brief (3) and slice S10ad-2c's brief
    // (3); docs/SPEC.md L-210): where the
    // footer's newest line is an answer's with [ Undo ], in its minute by the clock, the call takes that answer back as the
    // press does (`unanswered`), each refusal there the call's, with no fall-through to a setting. The reply's words are
    // the line's, which the answer's record shares (`startHold`).
    const foot = await read($, bandChange)
    if (foot !== null && foot.event === 'item-answered' && foot.id !== undefined && foot.held !== undefined && await $.clock.now() - foot.at < FOOTER_MS) {
      const why = await unanswered($, foot.id, foot.at, foot.held.epoch, CHANGE_TOOL)
      if (why === null) return `undone: ${foot.id} answered ${foot.words?.option === true ? '' : 'in your words: '}"${foot.words?.text ?? ''}"`
      return refused(why)
    }
    // The run act's held start the footer shows in its minute: the run stopped before it starts, as its [ Undo ] does.
    const ran = await startShown($)
    if (ran !== null) {
      const why = await runUndo($, ran)
      return why === null ? 'undone: the run is stopped before its start, and nothing was kicked' : refused(why)
    }
    // A set of Yolo or office hours the footer shows in its minute is taken back first, as its [ Undo ] does (DECISIONS 560).
    const own = await ownShown($)
    if (own !== null) {
      const undone = await ownUndo($, own, CHANGE_TOOL)
      return 'why' in undone ? refused(undone.why) : `undone: ${changeWords(undone.undone)}`
    }
    // A change of continue until the footer shows in its minute, as its [ Undo ] does (DECISIONS 874 (3)).
    const told = await untilShown($)
    if (told !== null) {
      const undone = await untilUndo($, told, CHANGE_TOOL)
      return 'why' in undone ? refused(undone.why) : `undone: ${changeWords(undone.undone)}`
    }
    // Else the newest change of this arming that still stands, of one of Settings' own keys (an entry of another kind that
    // a run stored by an older build kept is passed over); the call's setting and value are not read.
    const pick = [...(loop.changes ?? [])].reverse().find(each => SETTING_KEYS.includes(each.key) && each.undone !== true)
    // A standing unlock of this session made after that change, or with none, is taken back first (DECISIONS 836 (B)).
    const standing = await unlockStanding($)
    if (standing !== null && (pick === undefined || !changedAfter(standing, (loop.changes ?? []).indexOf(pick), loop))) {
      const taken = await unlockUndo($, CHANGE_TOOL)
      return 'why' in taken ? refused(taken.why) : unlockUndone(taken.undone)
    }
    if (pick === undefined) return 'nothing to undo'
    const undone = await undoSetting($, loop, pick, CHANGE_TOOL)
    return 'why' in undone ? refused(undone.why) : `undone: ${changeWords(pick)}${undone.floor}${undone.unkept ?? ''}`
  }
  // The operator's answer to a backlog item, said in the chat (S10ad-1; DECISIONS 2026-10-26; docs/SPEC.md L-218): the
  // band field's own path, in the operator's own words, with the tool's id, its via and its refusals.
  if (input.action === 'answer') {
    return answerCommand($, typeof input.words === 'string' ? input.words : '', CHANGE_TOOL, undefined, undefined, true,
      { id: typeof input.id === 'string' ? input.id.trim() : '', value: input.value, refused })
  }
  // Yolo and office hours are set at once, with the footer's Undo (DECISIONS 560).
  if (input.setting === 'yolo' || input.setting === 'office_hours') return ownSet($, loop, input.setting, input.value, refused, toolWho(input))
  const key = SETTING_KEYS.find(each => each === input.setting)
  if (key === undefined) return refused('setting must be compact_at, max_restarts, wake_if_idle_for, auto_answer_after or checker_model')
  const want = settingValue(key, input.value)
  if (want === null) return refused(SETTING_FORMS[key])
  const scope = scopeOf(input.scope)
  if (scope === null) return refused('scope takes local or project')
  // The checker's model has no steps: the word asked is the stop.
  const set = await settingSet($, loop, key, (was, ends) => (typeof was === 'string' || typeof want === 'string' ? want : settingStop(key, was, want, ends)))
  if ('why' in set) return refused(set.why)
  const { was, to, id } = set
  const nearest = to === want ? '' : ', the nearest step'
  if (to === null || id === undefined) {
    const already = await keptAlready($, loop, key, was, scope)
    return `${SETTING_NAMES[key]} is ${settingText(key, was)} already${nearest}; ${'why' in already ? `not kept in ${CONFIG_FILES[scope]} (${already.why})` : already.words}`
  }
  // Kept in the scope's file as a press's value is (S13e-4c), the change marked as the tool's (`asked`); where that write
  // does not hold, the run's change stands and the reply says so.
  const kept = await configKept($, loop, key, to, id, scope, toolWho(input) ?? true)
  const when = await settingSaid($, loop, key, was, to, id, CHANGE_TOOL, kept.file, toolWho(input))
  const file = kept.file === undefined ? `; not kept in ${CONFIG_FILES[scope]} (${kept.why ?? 'the write did not hold'})` : `; kept in ${kept.file}${await localWins($, key, scope)}`
  return `${SETTING_NAMES[key]} ${settingText(key, to)}${nearest}; ${when}${file}`
}

// The tool's `scope` (S13e-4; with a run, S13e-4c): local, this machine's file, by default; project, the project's
// file, which git shares. null for any other value.
const scopeOf = (scope: unknown): ConfigScope | null => (scope === undefined || scope === 'local' ? 'local' : scope === 'project' ? 'shared' : null)
// A set kept in the project's file where this machine's file holds the key (S13e-4; Phase 12's study: an arm takes
// `.ate/config.local.json` first): the words that say so, else none.
async function localWins($: EngineInterface, key: SettingKey, scope: ConfigScope): Promise<string> {
  if (scope !== 'shared') return ''
  const local = (await configRead(configFiles($), await $.session.root(), 'local').catch(() => null))?.values?.[key]
  return local === undefined ? '' : `; this machine's ${CONFIG_FILES.local} holds ${settingText(key, local)}, which wins here`
}

// A set of the value in effect already, the run's (`loop`) or, with no run, the next arm's (S13e-5; ruling 2 on S13e-4c's
// return): kept in the scope's file where that file does not hold it (`fileHolds`), with the first writes a set makes
// (`configKept`'s mark `already`, which names no change) and no change on the run, no line and no footer's line. The
// reply's tail: `kept in <file>` with `localWins`' words, or `nothing changed` where the file holds it; else why the
// write did not hold.
async function keptAlready($: EngineInterface, loop: LoopState | null, key: SettingKey, value: number | string, scope: ConfigScope): Promise<{ words: string } | { why: string }> {
  if (await fileHolds($, CONFIG_FILES[scope], key, value)) return { words: 'nothing changed' }
  const kept = await configKept($, loop, key, value, loop === null ? 'idle' : 'already', scope)
  return kept.file === undefined ? { why: kept.why ?? 'the write did not hold' } : { words: `kept in ${kept.file}${await localWins($, key, scope)}` }
}

// Claude's tool with no run armed here (S13e-4; Phase 12's study: Claude's tool writes the files with no run; docs/SPEC.md
// L-227): a subagent's call and the action fenced first, as a run's; an answer, or any call at a halted run not
// armed (whose press Settings refuses too), refused as no run armed here. A set lands on its stop from the value the next
// arm would take (`idleValues`, the files read again now), inside its ends, and is kept in the scope's file only
// (`configKept`, no run), for the next run, with one `setting-changed` line naming the file, the footer's line with
// [ Undo ] (its arming null) and the change kept with the press's (`idleChanges`), marked as the tool's (`asked`); a write
// that does not hold changes nothing. An undo takes back the newest of those changes that stands, a press's or a set's
// (`idleUndo`).
async function idleCall($: EngineInterface, loop: LoopState | null, input: Record<string, unknown>, refused: (why: string) => Promise<string>): Promise<string> {
  const action = input.action
  const fence = typeof input.agentId === 'string' ? 'the call came from a subagent; only the main session hears the operator'
    : action !== 'set' && action !== 'undo' && action !== 'answer' ? 'action must be set, undo or answer'
      : (loop !== null && loop.halted !== null) || (action !== 'set' && action !== 'undo') ? 'no run is armed here' : null
  if (fence !== null) return refused(fence)
  if (action === 'undo') {
    const own = await ownShown($)
    if (own !== null) {
      const taken = await ownUndo($, own, CHANGE_TOOL)
      return 'why' in taken ? refused(taken.why) : `undone: ${changeWords(taken.undone)}`
    }
    // A standing unlock of this session made after the newest change that stands, or with none, first (DECISIONS 836 (B)).
    const standing = await unlockStanding($)
    if (standing !== null) {
      const list = (await read($, idleChanges)) ?? []
      const index = Math.max(-1, ...list.flatMap((each, at) => (each.undone === true ? [] : [at])))
      if (index < 0 || !changedAfter(standing, index, null, list.length)) {
        const unlocked = await unlockUndo($, CHANGE_TOOL)
        return 'why' in unlocked ? refused(unlocked.why) : unlockUndone(unlocked.undone)
      }
    }
    const undone = await idleUndo($, null, CHANGE_TOOL)
    if ('why' in undone) return undone.why === 'nothing to undo' ? undone.why : refused(undone.why)
    return `undone: ${changeWords(undone.undone)}`
  }
  if (input.setting === 'yolo' || input.setting === 'office_hours') return ownSet($, loop, input.setting, input.value, refused, toolWho(input))
  const key = SETTING_KEYS.find(each => each === input.setting)
  if (key === undefined) return refused('setting must be compact_at, max_restarts, wake_if_idle_for, auto_answer_after or checker_model')
  const want = settingValue(key, input.value)
  if (want === null) return refused(SETTING_FORMS[key])
  const scope = scopeOf(input.scope)
  if (scope === null) return refused('scope takes local or project')
  const idle = await idleValues($)
  const was = idle.values[key]
  if (was === undefined) return refused("Compact at is pending: a run's first turn's end sets it")
  const to = typeof was === 'string' || typeof want === 'string' ? want : settingStop(key, was, want, settingEnds(key, 0, key === 'compact_at' ? idle.window : undefined, idle.top))
  const nearest = to === want ? '' : ', the nearest step'
  if (to === was) {
    const already = await keptAlready($, null, key, was, scope)
    return 'why' in already ? refused(`${CONFIG_FILES[scope]} was not written (${already.why})`) : `${SETTING_NAMES[key]} is ${settingText(key, was)} already${nearest}; ${already.words}`
  }
  const kept = await configKept($, null, key, to, 'idle', scope)
  if (kept.file === undefined) return refused(`${CONFIG_FILES[scope]} was not written (${kept.why ?? 'the write did not hold'})`)
  const id = `n${((await read($, idleChanges)) ?? []).length + 1}`
  const made: IdleChange = { id, key, from: was, to, file: kept.file, ...('before' in kept ? { before: kept.before } : {}), asked: true, ...(toolWho(input) === undefined ? {} : { claude: true as const }) }
  await update($, idleChanges, held => [...(held ?? []), made])
  // An act's line reaches the project's events file with no run armed (DECISIONS 546, 616 (3)), as its session-act line does.
  await log($, { event: 'setting-changed', key, from: was, to, via: CHANGE_TOOL, id, file: kept.file }, await $.session.root()).catch(noted($, `the setting-changed line of ${id} could not be written`))
  await footed($, 'setting-changed', id, { key, from: was, to, epoch: null, ...(made.claude === true ? { who: 'claude' as const } : {}) }).catch(noted($, `the footer's line of ${id} could not be set`))
  return `${SETTING_NAMES[key]} ${settingText(key, to)}${nearest}; kept in ${kept.file}, from the next run${await localWins($, key, scope)}`
}

// Claude's tool's set in the second window (S13e-6), a run armed here that another session holds: the value, its stop
// from the run's value as stored and the fences as the run's own ask has them; where the scope's file holds the stop
// already, nothing is written; else it is kept there (`configKept`, no run: its first writes, and no step), for the
// session that holds the run to take by its reader, unless this machine's file holds the key over a project set
// (`localWins`' words, and no promise). The stored run is never changed here, and no line or footer's line is written.
async function heldCall($: EngineInterface, loop: LoopState, input: Record<string, unknown>, refused: (why: string) => Promise<string>): Promise<string> {
  const key = SETTING_KEYS.find(each => each === input.setting)
  if (key === undefined) return refused('setting must be compact_at, max_restarts, wake_if_idle_for, auto_answer_after or checker_model')
  const want = settingValue(key, input.value)
  if (want === null) return refused(SETTING_FORMS[key])
  const scope = scopeOf(input.scope)
  if (scope === null) return refused('scope takes local or project')
  const fence = settingFence(loop, key)
  const was = settingNow(loop, key)
  if (fence !== null || was === undefined) return refused(fence ?? 'the run changed while ATE read it; ask again')
  const window = key === 'compact_at' ? (await $.session.usage().catch(() => null))?.context.window : undefined
  const to = typeof was === 'string' || typeof want === 'string' ? want : settingStop(key, was, want, settingEnds(key, loop.rekicks, window, await capTop($, loop)))
  const nearest = to === want ? '' : ', the nearest step'
  const file = CONFIG_FILES[scope]
  if (await fileHolds($, file, key, to)) return `${SETTING_NAMES[key]} is ${settingText(key, to)} in ${file} already; nothing changed`
  const kept = await configKept($, null, key, to, 'idle', scope)
  if (kept.file === undefined) return refused(`${file} was not written (${kept.why ?? 'the write did not hold'})`)
  const wins = await localWins($, key, scope)
  return `${SETTING_NAMES[key]} ${settingText(key, to)}${nearest}; kept in ${kept.file}${wins === '' ? ': the session that holds the run takes it within a minute' : wins}`
}

// Where nothing would read a setting's value, and Settings draws no row for it (DECISIONS 2026-10-27): the why, else null.
function settingFence(loop: LoopState, key: SettingKey): string | null {
  if (key === 'compact_at' && loop.budgetPending === true) return "Compact at is pending: the first turn's end sets it"
  if (key === 'compact_at' && typeof loop.budget !== 'number') return 'this run has no Compact at: it was armed with no budget='
  if (key === 'checker_model' && !loop.validate) return 'this run has no checker: it was armed with no validate'
  if (key === 'auto_answer_after' && typeof loop.timerMinutes !== 'number') return 'this run has no Auto-answer after: it was armed before ATE kept one'
  return null
}

// One setting set on the run armed here, the one path Claude's tool's set and Settings' press share (S13e; docs/SPEC.md
// L-205, L-226), so both land on the same stops and write the same things: the fences, then one `change` step against
// the run as it is then, at the stop `stop` gives from the value it holds (`settingNow`) inside its ends (`settingEnds`,
// the session's window for Compact at), kept on the run's `changes` (a press's with `press`, which its file's write
// fills). The answer: a fence's why; else the value it read, the stop (null where it goes nowhere) and the change's id
// where it wrote one.
type SettingSet = { why: string } | { was: number | string; to: number | string | null; id?: string }
async function settingSet($: EngineInterface, loop: LoopState, key: SettingKey, stop: (was: number | string, ends: [number, number]) => number | string | null,
  press?: true | Pick<SettingChange, 'press' | 'edited'>): Promise<SettingSet> {
  const fence = settingFence(loop, key)
  if (fence !== null) return { why: fence }
  const window = key === 'compact_at' ? (await $.session.usage().catch(() => null))?.context.window : undefined
  const found: { was?: number | string; to?: number | string | null; id?: string } = {}
  const top = await capTop($, loop)
  const step = await change($, now => {
    if (!sameRun(now, loop)) return undefined
    const was = settingNow(now, key)
    if (was === undefined) return undefined
    const to = stop(was, settingEnds(key, now.rekicks, window, Math.max(top, now.cap ?? REKICK_CAP)))
    Object.assign(found, { was, to })
    if (to === null || to === was) return undefined
    const changes = now.changes ?? []
    found.id = `c${changes.length + 1}`
    // A press's change gets `press`, which its file's write fills; a hand's edit the reader took its mark whole (S13e-5b).
    const changed = [...changes, { id: found.id, key, from: was, to, ...(press === true ? { press: {} } : press ?? {}) }]
    // Every key but checker_model holds and asks a number (`settingNow`, `settingValue`), so `to` is one for them.
    if (key === 'compact_at') return { ...now, budget: to as number, changes: changed }
    if (key === 'auto_answer_after') return { ...now, timerMinutes: to as number, changes: changed }
    if (key === 'checker_model') return { ...now, validatorModel: to as string, changes: changed }
    return key === 'max_restarts' ? { ...now, cap: to as number, changes: changed } : { ...now, stallMinutes: to as number, changes: changed }
  })
  const { was, to, id } = found
  if (was === undefined || to === undefined) return { why: 'the run changed while ATE read it; ask again' }
  return step.changed && id !== undefined ? { was, to, id } : { was, to }
}

// A set's writes after its step, which never deny it (DECISIONS 2026-10-28): one `setting-changed` line (with the file a
// press's or the tool's set's value was kept in), the footer's line (`who` for a press), and Auto-answer after's open questions' times moved
// with it (`timesMoved`). The answer: when the run next reads the setting, or that the times could not be moved.
async function settingSaid($: EngineInterface, loop: LoopState, key: SettingKey, was: number | string, to: number | string, id: string, via: string,
  file?: string, who?: 'you' | 'file' | 'claude'): Promise<string> {
  await log($, { event: 'setting-changed', key, from: was, to, via, id, ...(file === undefined ? {} : { file }) }).catch(noted($, `the setting-changed line of ${id} could not be written`))
  // A hand's edit the reader took (`who` file, S13e-5b) names its file in the footer, as `· from <file>`.
  await footed($, 'setting-changed', id, { key, from: was, to, epoch: loop.epoch ?? null, ...(who === 'file' ? { file } : who === undefined ? {} : { who }) })
    .catch(noted($, `the footer's line of ${id} could not be set`))
  let when = SETTING_WHEN[key]
  if (key === 'auto_answer_after') {
    await timesMoved($, loop, to as number).catch(error => {
      when = "the open questions' times could not be moved"
      noted($, `the open questions' times of ${id} could not be moved`)(error)
    })
  }
  return when
}

// A press's value kept in this machine's file, `.ate/config.local.json` (S13e; Phase 12's study: a press is this
// machine's; docs/SPEC.md L-226), or an Undo's raw value written back (`value` undefined takes the key out): at a press
// (`mark`, its change's id), the schema file where it does not stand and `.ate/config.json`'s default text where none
// stands, as the first arm writes them; then the key (`configSet`), a text not read kept first in `.ate/config.bad.json`;
// one `config-written` line for each file made where none stood, one `config-kept-bad` line, the folder's `.gitignore`;
// then, in one step, `configSeen` of its own write alone (`seenWrote`), so the file's reader sees no change of its own, and the
// press's `press` (the file and the key's raw value before). The file where the write held, with the key's raw value
// before, else why it did not. With no run (`loop` null; S13e-3), the same writes, and no step: its caller keeps the
// change. A write here of `.ate/config.json` where none stood, its default text or a project scope's own write where
// the default's did not hold (S13e-4c), gives the notice where a line keeps it out of git, once (`configUnshared`;
// S13e-3, docs/SPEC.md L-227), with a run or with none: Claude's tool's set takes this path too.
// `scope` (S13e-4) is the file the key goes in: this machine's, or the project's for the tool's set with scope project
// (with a run, S13e-4c), and its Undo. `asked` (S13e-4c) marks the run's change as the tool's set, in the step that
// gives it `press`; `claude`, as the tool's set with no words of the operator's (Phase 22, L5-5). A keep of a value in effect (S13e-5, `keptAlready`) passes the mark `already` with a run, which
// names no change, or `idle` with none: a set's first writes, and nothing marked.
async function configKept($: EngineInterface, loop: LoopState | null, key: SettingKey | MachineKey, value: unknown, mark?: string, scope: ConfigScope = 'local',
  asked?: true | 'claude'): Promise<{ file?: string; why?: string; before?: unknown }> {
  const root = (await $.session.root()).replace(/\\/g, '/')
  const files = configFiles($)
  let wrote = false
  let made = false
  if (mark !== undefined) {
    if (await configSchemaWrite(files, root, STALL_MINUTES, noted($, `the schema file ${CONFIG_SCHEMA} could not be written`))) {
      wrote = true
      await log($, { event: 'schema-written', file: CONFIG_SCHEMA }).catch(noted($, 'the schema-written line'))
    }
    const shared = `${root}/${CONFIG_FILES.shared}`
    if (!(await $.fs.exists(shared).catch(() => true)) && await configWrite(files, shared, configDefault(STALL_MINUTES), noted($, `the settings file ${CONFIG_FILES.shared} could not be written`))) {
      wrote = true
      made = true
      await log($, { event: 'config-written', file: CONFIG_FILES.shared }).catch(noted($, 'the config-written line'))
    }
  }
  const set = await configSet(files, root, scope, key, value, STALL_MINUTES, noted($, `the settings file ${CONFIG_FILES[scope]} could not be written`))
  if (set.keptBad) await log($, { event: 'config-kept-bad', file: CONFIG_FILES[scope], bad: CONFIG_BAD }).catch(noted($, 'the config-kept-bad line'))
  if (set.held && set.created) await log($, { event: 'config-written', file: CONFIG_FILES[scope] }).catch(noted($, 'the config-written line'))
  if (wrote || set.held || set.keptBad) await ateIgnored($, await messagesFolder($, loop), loop)
  if (made || (scope === 'shared' && set.held && set.created)) await configUnshared($, root)
  if (set.held && loop !== null && key !== 'effort' && key !== 'notify') {
    // With a run, the scope's file: a press's is this machine's, the tool's set's the scope's, an Undo's the change's own.
    // `configSeen`, where the run keeps one, takes what the add-on itself wrote and nothing else (S13e-5b), so a hand's
    // edit since the reader's last read, in either file, stays a change (`seenWrote`).
    const madeValues = made ? (await configRead(files, root, 'shared').catch(() => null))?.values ?? null : undefined
    const press = { file: CONFIG_FILES[scope], ...(set.before === undefined ? {} : { before: set.before }) }
    const marked = asked === 'claude' ? { press, asked: true as const, claude: true as const } : asked === true ? { press, asked } : { press }
    await change($, now => (!sameRun(now, loop) ? undefined : {
      ...now, ...(now.configSeen === undefined ? {} : { configSeen: seenWrote(now.configSeen, scope, key, set, madeValues) }),
      ...(mark === undefined || now.changes === undefined ? {} : { changes: now.changes.map(each => (each.id === mark ? { ...each, ...marked } : each)) }),
    })).catch(noted($, `the settings files' values could not be kept on the run`))
  }
  return set.held ? { file: CONFIG_FILES[scope], ...(set.before === undefined ? {} : { before: set.before }) } : { why: set.why ?? 'the write did not hold' }
}

// The files as the run last read them, after the add-on's own write of `key` in `scope`'s file (S13e-5b): the default
// text's values where it made `.ate/config.json` (`made`); the scope's file as read back whole where the write made it or
// first kept its text not read; else only that key as read back, none where it was taken out.
function seenWrote(seen: ConfigSeen, scope: ConfigScope, key: SettingKey, set: { values: ConfigValues | null; created: boolean; keptBad: boolean },
  made: ConfigValues | null | undefined): ConfigSeen {
  const next = made === undefined ? seen : { ...seen, shared: made }
  let own: ConfigValues | null = set.values
  if (!set.created && !set.keptBad) {
    const back = set.values?.[key]
    own = { ...(next[scope] ?? {}) }
    delete own[key]
    if (back !== undefined) own[key] = back
    else if (next[scope] === null) own = null
  }
  return scope === 'shared' ? { ...next, shared: own } : { ...next, local: own }
}

// The minute's reader (S13e-5b; Phase 12's study, "Within a minute"): at each minute's tick and each main turn's end,
// while a run armed here is held by this session, both settings files are read against the files as the run last read
// them (`configSeen`). Per key, in SETTING_KEYS' order, the raw value the files now give (this machine's where it holds
// the key, else the project's; `auto` kept) against the one `configSeen` gives: a key that differs is a change, of this
// machine's file where its value there differs, else the project's. The run takes the value at or inside its ends, or
// for `auto` or no key the default an arm computes now (`fileDefault`), through `settingSet` (a fenced key is seen and
// not taken; a value the run holds changes nothing), the change marked `edited` with its `press` (the file, the key's raw
// value there before, the raw value the edit left); one `setting-changed` line by `file`, its toast and the footer's line
// `· from <file>`. Each read with a notice not named yet (`configNotices`) gives its `config-unread` line and toast, once.
// Then one step, where either differs: `configSeen` the files as read (`readValues`), and the notices. A run with no
// `configSeen` (stored before S13d, or armed under 0.9.49) takes nothing at its first read, and fills it.
async function configReader($: EngineInterface, tick = true): Promise<void> {
  const loop = await load($)
  // A run with no `configSeen` is filled at the minute's tick alone, so a main turn's end never waits on a step in flight
  // only to fill it (MT-6 edge case 37's race: a turn that ends while an answer writes its grant).
  if (loop?.configSeen === undefined && !tick) return
  if (loop === null || !loop.armed || heldByAnother(loop, await leaseOf($), await $.clock.now())) return
  const root = await $.session.root()
  const reads = { shared: await configRead(configFiles($), root, 'shared'), local: await configRead(configFiles($), root, 'local') }
  const seen = loop.configSeen
  const now: ConfigSeen = { shared: readValues(reads.shared, seen?.shared ?? null), local: readValues(reads.local, seen?.local ?? null) }
  const named: NonNullable<LoopState['configNotices']> = []
  for (const read of [reads.shared, reads.local]) {
    if (read === null || (read.why === undefined && read.unread.length === 0)) continue
    const notice = configNotice(read)
    named.push(notice)
    if (loop.configNotices?.some(each => JSON.stringify(each) === JSON.stringify(notice)) === true) continue
    await log($, configLine(read)).catch(noted($, `the config-unread line of ${read.file} could not be written`))
    say($, 'toast', configToast(read))
  }
  const raw = (files: ConfigSeen, key: SettingKey) => files.local?.[key] ?? files.shared?.[key]
  for (const key of seen === undefined ? [] : SETTING_KEYS) {
    const value = raw(now, key)
    if (seen === undefined || value === raw(seen, key)) continue
    const scope: ConfigScope = now.local?.[key] !== seen.local?.[key] ? 'local' : 'shared'
    const [file, before, left] = [CONFIG_FILES[scope], seen[scope]?.[key], now[scope]?.[key]]
    const want = value === undefined || value === 'auto' ? await fileDefault($, loop, key) : value
    if (want === null) continue
    const mark = { press: { file, ...(before === undefined ? {} : { before }), ...(left === undefined ? {} : { left }) }, edited: true as const }
    const set = await settingSet($, loop, key, (_was, [lo, hi]) => (typeof want === 'string' ? want : Math.min(Math.max(want, lo), hi)), mark)
    if ('why' in set || set.to === null || set.id === undefined) continue
    const when = await settingSaid($, loop, key, set.was, set.to, set.id, 'file', file, 'file')
    say($, 'toast', `✓ ${SETTING_NAMES[key]} ${settingText(key, set.to)} · ${loop.run ?? 'the run'}: ${when} · from ${file}`)
  }
  const notices = named.length === 0 ? undefined : named
  if (seen !== undefined && sameSeen(seen, now) && JSON.stringify(loop.configNotices) === JSON.stringify(notices)) return
  await change($, held => (!sameRun(held, loop) ? undefined : { ...held, configSeen: now, configNotices: notices }))
}
// One file as the reader takes it (S13e-5b): none where it is absent; its last good values where it was not read; else
// its values, each key not read at its last good raw value (ruling 3 on S13e-5's return), so nothing is taken for it.
function readValues(read: ConfigRead | null, last: ConfigValues | null): ConfigValues | null {
  if (read === null) return null
  if (read.values === null) return last
  const values: ConfigValues = { ...read.values }
  for (const setting of SETTING_KEYS) if (read.unread.some(each => each.key === setting) && last?.[setting] !== undefined) values[setting] = last[setting]
  return values
}
// Whether two reads of the files give each key the same raw value, in any order.
const sameSeen = (a: ConfigSeen, b: ConfigSeen) => (['shared', 'local'] as const).every(scope => {
  const [x, y] = [a[scope], b[scope]]
  return x === null || y === null ? x === y : SETTING_KEYS.every(key => x[key] === y[key])
})
// The default an arm would compute now for a key a file leaves `auto` or holds no more (S13e-5b, as `idleValues` gives
// them, with the run's own plan): Compact at by the session's window, Max restarts by the run's plan's rows, Wake if idle
// for STALL_MINUTES, Auto-answer after the office hours' timer, else TIMER_MINUTES, the checker opus. null where it
// cannot be computed (no window read, the run's record not read): nothing is taken.
async function fileDefault($: EngineInterface, loop: LoopState, key: SettingKey): Promise<number | string | null> {
  if (key === 'compact_at') return budgetFor((await $.session.usage().catch(() => null))?.context.window)
  if (key === 'max_restarts') {
    const record = await recordFor($, loop).catch(() => null)
    return record === null ? null : capFor(record.phases.length)
  }
  if (key === 'wake_if_idle_for') return STALL_MINUTES
  if (key === 'auto_answer_after') return (await readHours($).catch(() => null))?.timerMinutes ?? TIMER_MINUTES
  return 'opus'
}

// Settings' `<` `>` (S13e; D:209 to D:212; docs/SPEC.md L-226): the operator's own press, under the band's origin rule,
// so it is refused while another session holds the run. Yolo's turns it through the command's own code (`ownApply`),
// with or without a run; a setting's, with a run armed here, takes the tool's path (`settingSet`) at the press's stop
// (`settingStep`), then keeps the value in this machine's file (`configKept`); where that write does not hold, the
// run's change stands and the toast says so. The answer is a toast, which replaces ATE's own last one; the footer shows
// the change, with [ Undo ] for a setting's.
async function stepPressed($: EngineInterface, key: string, dir: -1 | 1, via: string) {
  if (key === 'until') return untilPressed($, dir, via)
  const machine = MACHINE_KEYS.find(each => each === key)
  if (machine !== undefined) return machinePressed($, machine, dir, via)
  if (key === 'office_hours') return hoursPressed($, dir, via)
  const verb = key === 'yolo' ? 'yolo' : 'change'
  // A setting's press where another session holds a run armed here (S13e-6): kept in this machine's file, for that
  // session to take, in place of the held refusal, which every other press there keeps (`operatorAct`).
  const setting = SETTING_KEYS.find(each => each === key)
  const stored = setting === undefined ? null : await load($).catch(() => null)
  if (setting !== undefined && stored !== null && stored.armed && heldByAnother(stored, await leaseOf($), await $.clock.now())) {
    await heldPressed($, stored, setting, dir, why => say($, 'toast', refusalToast(refusedReply(verb, why))))
    return
  }
  const refused = await operatorAct($, null, verb)
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  const no = (why: string) => say($, 'toast', refusalToast(refusedReply(verb, why)))
  const loop = await load($)
  const armed = loop !== null && loop.armed ? loop : null
  if (key === 'yolo') {
    const word = dir > 0 ? 'on' : 'off'
    const was = (await yoloOn($)) ? 'on' : 'off'
    const turned = await ownApply($, 'yolo', word, via).catch(pressMay($, `Yolo may have been turned ${word}`, 'the /config menu shows the setting'))
    if (turned === undefined) return
    if (turned.why !== undefined) {
      // A toast is one line: the reason's first (the tool's refusal carries the whole, DECISIONS 641 (1)).
      no(turned.why.split('\n')[0] ?? turned.why)
      return
    }
    say($, 'toast', `✓ Yolo ${word}${armed === null ? '' : ` · ${armed.run ?? 'the run'}`}`)
    await footed($, 'setting-changed', 'yolo', { key: 'yolo', from: was, to: word, epoch: armed?.epoch ?? null, who: 'you' }).catch(noted($, "the footer's line of Yolo's press could not be set"))
    return
  }
  if (setting === undefined || (armed === null && loop !== null && loop.halted !== null)) {
    no('no run is armed here')
    return
  }
  if (armed === null) {
    await idlePressed($, setting, dir, via, no)
    return
  }
  const set = await settingSet($, armed, setting, (was, ends) => settingStep(setting, was, dir, ends), true)
  if ('why' in set) {
    no(set.why)
    return
  }
  if (set.to === null || set.id === undefined) {
    no(`${SETTING_NAMES[setting]} is ${settingText(setting, set.was)}, the end of its range`)
    return
  }
  const kept = await configKept($, armed, setting, set.to, set.id)
  const when = await settingSaid($, armed, setting, set.was, set.to, set.id, via, kept.file, 'you')
  say($, 'toast', `✓ ${SETTING_NAMES[setting]} ${settingText(setting, set.to)} · ${armed.run ?? 'the run'}: ${when}${kept.why === undefined ? '' : ` · not kept in ${CONFIG_FILES.local} (${kept.why})`}`)
}

// Settings' press with no run armed here (S13e-3; Phase 12's study: a press is this machine's; docs/SPEC.md L-227): the
// stop from the value the next arm would take, as the files and the defaults give it now (`idleValues`), inside its ends;
// the value kept in `.ate/config.local.json` (`configKept`, no run); one `setting-changed` line naming the file, the
// toast, the footer's line with [ Undo ] (its arming null), and the change kept in order (`idleChanges`) until the next
// arm. A button off by then, or a write that does not hold, changes nothing, with a toast.
// A change Claude's tool set with no run (S13e-4) keeps `asked`, so its footer reads `· you asked`, or with no words of
// the operator's `claude` too, so it reads `· Claude` (Phase 22, L5-5).
type IdleChange = { id: string; key: string; from: number | string; to: number | string; file: string; before?: unknown; undone?: true; asked?: true; claude?: true }
async function idlePressed($: EngineInterface, key: SettingKey, dir: -1 | 1, via: string, no: (why: string) => void) {
  const idle = await idleValues($)
  const was = idle.values[key]
  const to = was === undefined ? null : settingStep(key, was, dir, settingEnds(key, 0, key === 'compact_at' ? idle.window : undefined, idle.top))
  if (was === undefined || to === null) {
    no(was === undefined ? "Compact at is pending: a run's first turn's end sets it" : `${SETTING_NAMES[key]} is ${settingText(key, was)}, the end of its range`)
    return
  }
  const kept = await configKept($, null, key, to, 'idle')
  if (kept.file === undefined) {
    say($, 'toast', notWritten(key, kept.why))
    return
  }
  const id = `n${((await read($, idleChanges)) ?? []).length + 1}`
  const made: IdleChange = { id, key, from: was, to, file: kept.file, ...('before' in kept ? { before: kept.before } : {}) }
  await update($, idleChanges, held => [...(held ?? []), made])
  await log($, { event: 'setting-changed', key, from: was, to, via, id, file: kept.file }).catch(noted($, `the setting-changed line of ${id} could not be written`))
  await footed($, 'setting-changed', id, { key, from: was, to, epoch: null, who: 'you' }).catch(noted($, `the footer's line of ${id} could not be set`))
  say($, 'toast', `✓ ${SETTING_NAMES[key]} ${settingText(key, to)} · from the next run`)
}
// The toast of a press whose write into this machine's file did not hold (with no run, S13e-3; in the second window, S13e-6).
const notWritten = (key: SettingKey, why?: string) => `${SETTING_NAMES[key]} not changed: ${CONFIG_FILES.local} was not written (${why ?? 'the write did not hold'})`

// Settings' press in the second window (S13e-6; Phase 12's study: a press is this machine's, and the session that holds
// the run takes a file's change within a minute): the stop from the run's value as stored at the press, inside the run's
// ends; a fenced key or a stop past its end changes nothing, with the run's own press's words; where
// `.ate/config.local.json` holds the stop already, nothing is written; else the stop is kept there (`configKept`, no run:
// its first writes, and no step), for the session that holds the run to take by its reader (`configReader`). The stored
// run is never changed here, and no `setting-changed` line or footer's line is written.
async function heldPressed($: EngineInterface, loop: LoopState, key: SettingKey, dir: -1 | 1, no: (why: string) => void) {
  const fence = settingFence(loop, key)
  const was = settingNow(loop, key)
  if (fence !== null || was === undefined) {
    no(fence ?? 'the run changed while ATE read it; ask again')
    return
  }
  const window = key === 'compact_at' ? (await $.session.usage().catch(() => null))?.context.window : undefined
  const to = settingStep(key, was, dir, settingEnds(key, loop.rekicks, window, await capTop($, loop)))
  if (to === null) {
    no(`${SETTING_NAMES[key]} is ${settingText(key, was)}, the end of its range`)
    return
  }
  if (await fileHolds($, CONFIG_FILES.local, key, to)) {
    say($, 'toast', `${SETTING_NAMES[key]} not changed: ${CONFIG_FILES.local} holds ${settingText(key, to)} already`)
    return
  }
  const kept = await configKept($, null, key, to, 'idle', 'local')
  say($, 'toast', kept.file === undefined ? notWritten(key, kept.why)
    : `✓ ${SETTING_NAMES[key]} ${settingText(key, to)} · kept in ${CONFIG_FILES.local}: the session that holds ${loop.run ?? 'the run'} takes it within a minute`)
}

// Whether a settings file holds, as read now, the value a change wrote there (S13e-3; docs/SPEC.md L-227); `value`
// undefined, whether it holds no such key, or stands nowhere (S13e-5b: a hand's edit that took the key out).
async function fileHolds($: EngineInterface, file: string, key: SettingKey, value: unknown): Promise<boolean> {
  const read = await configRead(configFiles($), await $.session.root(), file === CONFIG_FILES.shared ? 'shared' : 'local').catch(() => undefined)
  if (read === undefined) return false
  return read === null ? value === undefined : read.values !== null && read.values[key] === value
}

// The Undo of a change made with no run armed here (S13e-3; docs/SPEC.md L-227): the footer's [ Undo ] of `id`, or, with
// `id` null, the newest that stands (Claude's tool's `undo` with no run, slice S13e-4). Its file's key written back to its
// raw value before (`configKept`; absent takes the key out), one `setting-changed` line naming it (`undid`), the footer's
// undone line. Refused where a run was armed since (each arm drops these changes), or where the file no longer holds the
// value the change wrote (a hand's edit since is the operator's, and stays). The why, or the change taken back.
async function idleUndo($: EngineInterface, id: string | null, via: string): Promise<{ why: string } | { undone: IdleChange }> {
  const loop = await load($)
  // An arm leaves an empty list where changes stood (`configArmed`), so the tool's undo too says a run was armed since.
  const stored = await read($, idleChanges)
  const held = stored ?? []
  const pick = id === null ? held.filter(each => each.undone !== true).at(-1) : held.find(each => each.id === id)
  const key = SETTING_KEYS.find(each => each === pick?.key)
  if ((loop !== null && loop.armed) || (pick === undefined && (id !== null || stored?.length === 0))) return { why: 'a run was armed since' }
  if (pick === undefined || key === undefined) return { why: 'nothing to undo' }
  if (pick.undone === true) return { why: 'that change is undone already' }
  if (!(await fileHolds($, pick.file, key, pick.to))) return { why: `${pick.file} changed since: it no longer holds ${SETTING_NAMES[key]} ${settingText(key, pick.to)}` }
  // Into the change's own file (S13e-4): the project's for the tool's set with scope project.
  const kept = await configKept($, null, key, pick.before, undefined, pick.file === CONFIG_FILES.shared ? 'shared' : 'local')
  if (kept.file === undefined) return { why: `${pick.file} was not written back (${kept.why ?? 'the write did not hold'})` }
  await update($, idleChanges, now => (now ?? []).map(each => (each.id === pick.id ? { ...each, undone: true as const } : each)))
  // The undo of the tool's change reaches the project's events file with no run armed, as the set's line does (DECISIONS 616 (3)).
  await log($, { event: 'setting-changed', key, from: pick.to, to: pick.from, via, undid: pick.id, file: pick.file }, pick.asked === true ? await $.session.root() : undefined)
    .catch(noted($, `the setting-changed line of ${pick.id}'s undo could not be written`))
  await footed($, 'setting-undone', pick.id, { key, from: pick.from, to: pick.to, epoch: null, ...(pick.claude === true ? { who: 'claude' as const } : pick.asked === true ? {} : { who: 'you' as const }) })
    .catch(noted($, `the footer's line of ${pick.id}'s undo could not be set`))
  return { undone: pick }
}

// The value the tool gives Yolo or office hours: on or off, or office hours' words as the command echoes them
// (`17:00-22:00 daily`, `off` for none); else the why.
function ownTo(key: OwnKey, value: unknown): string | { why: string } {
  const words = typeof value === 'string' ? value.trim().split(/\s+/).filter(word => word !== '') : []
  if (key === 'yolo') {
    const to = words.length === 1 ? (words[0] as string).toLowerCase() : ''
    return to === 'on' || to === 'off' ? to : { why: 'yolo takes on or off' }
  }
  const parsed = parseHours(words)
  if ('why' in parsed) return { why: `${parsed.text}. ${HOURS_FORM.slice(0, -1)}` }
  return 'off' in parsed ? 'off' : hoursEcho(parsed.hours)
}

// Yolo and office hours set by ATE's tool (DECISIONS 560): applied at once through the command's own code (`ownApply`),
// with one `setting-changed` line and the footer's line with [ Undo ] for its minute; that line is the change's record,
// which the press and the tool's `undo` take back (`ownUndo`).
async function ownSet($: EngineInterface, loop: LoopState | null, key: OwnKey, value: unknown, refused: (why: string) => Promise<string>, who?: 'claude'): Promise<string> {
  const to = ownTo(key, value)
  if (typeof to !== 'string') return refused(to.why)
  const from = await ownNow($, key)
  if (to === from) return key === 'yolo' ? `Yolo is ${to} already; nothing changed` : `Office hours are ${ownValue(to)} already; nothing changed`
  const applied = await ownApply($, key, to, CHANGE_TOOL)
  if (applied.why !== undefined) return refused(applied.why)
  const id = `y${await $.clock.now()}`
  // The run armed with no office hours that took this set's (`hours-adopted`): its undo takes them back too.
  const after = key === 'office_hours' && loop !== null && loop.armed && (loop.hours ?? null) === null ? await load($) : null
  const adopted = after !== null && after.armed && (after.epoch ?? null) === (loop?.epoch ?? null) && (after.hours ?? null) !== null
  // With no run armed too, as the act's own line (DECISIONS 616 (3)).
  await log($, { event: 'setting-changed', key, from, to, via: CHANGE_TOOL, id }, await $.session.root()).catch(noted($, `the setting-changed line of ${id} could not be written`))
  await footed($, 'setting-changed', id, { key, from, to, epoch: loop !== null && loop.armed ? loop.epoch ?? null : null, ...(adopted ? { adopted: true as const } : {}), ...(who === undefined ? {} : { who }) })
    .catch(noted($, `the footer's line of ${id} could not be set`))
  return applied.text
}
// The footer's newest line where it is the tool's set of Yolo or office hours in its minute: its id, else null.
async function ownShown($: EngineInterface): Promise<string | null> {
  const shown = await read($, bandChange)
  return shown !== null && shown.event === 'setting-changed' && /^y\d+$/.test(shown.id ?? '') && await $.clock.now() - shown.at < FOOTER_MS ? shown.id ?? null : null
}
// That set taken back, in the footer's minute while the footer shows it: the value before, through the command's own
// code, where the setting still holds the value the set gave it; one `setting-changed` line naming it (`undid`) and the
// footer's undone line. The why, or the change taken back.
async function ownUndo($: EngineInterface, id: string, via: string): Promise<{ why: string } | { undone: { key: string; from: number | string; to: number | string } }> {
  const shown = await read($, bandChange)
  const setting = shown?.setting
  if ((await ownShown($)) !== id || shown === null || setting === undefined) return { why: 'that change is no longer in the footer' }
  const key: OwnKey = setting.key === 'yolo' ? 'yolo' : MACHINE_KEYS.find(each => each === setting.key) ?? 'office_hours'
  const now = await ownNow($, key)
  if (now !== setting.to) return { why: `${SETTING_NAMES[key]} is ${settingText(key, now)} now, not ${settingText(key, setting.to)}` }
  const applied = await ownApply($, key, String(setting.from), via)
  if (applied.why !== undefined) return { why: applied.why }
  await log($, { event: 'setting-changed', key, from: setting.to, to: setting.from, via, undid: id }, await $.session.root()).catch(noted($, `the setting-changed line of ${id}'s undo could not be written`))
  // A set the run armed with none took (DECISIONS 614 (2)): the run of that arming has none again, after the command's
  // own undo so that it adopts nothing back, with one line naming it.
  if (setting.adopted === true) {
    const taken = await change($, loop => (loop !== null && loop.armed && (loop.epoch ?? null) === setting.epoch && (loop.hours ?? null) !== null
      ? { ...loop, hours: null }
      : undefined))
    if (taken.changed && taken.after !== null) await log($, { event: 'hours-adoption-undone', run: nameOf(taken.after), undid: id })
  }
  await footed($, 'setting-undone', id, setting).catch(noted($, `the footer's line of ${id}'s undo could not be set`))
  return { undone: setting }
}

// Yolo or office hours as it is now, in the set's words: Yolo's switch, or the stored office hours' echo (`off` for none).
async function ownNow($: EngineInterface, key: OwnKey): Promise<string> {
  if (key === 'yolo') return (await yoloOn($)) ? 'on' : 'off'
  if (key === 'effort' || key === 'notify') return machineNow($, key)
  const held = await readHours($)
  return held === null ? 'off' : hoursEcho(held)
}
// A set of Yolo or office hours, or its undo, applied through the command's own code with the act's via, so its writes,
// lines and refusals are the command's: its reply, and where it changed nothing (yolo with no /config row, or a write the
// settings refuse), the whole reason under its head but its "Nothing changed.", so a session with no /config row is told
// the routes that work (DECISIONS 641 (1)).
async function ownApply($: EngineInterface, key: OwnKey, to: string, via: string): Promise<{ text: string; why?: string }> {
  if (key === 'office_hours') return { text: await hoursCommand($, to.split(' '), 'band', via) }
  if (key === 'effort' || key === 'notify') return machineApply($, key, to)
  const text = await yoloCommand($, to, via)
  return /^\*\*ATE · yolo not turned/.test(text) ? { text, why: (text.split('\n\n')[1] ?? '').replace(' Nothing changed.', '').replace(/\.$/, '') } : { text }
}

// ---- The effort and the notification level (Phase 20, slice B; DECISIONS 874 (4), (5)) ----
// This machine's value of one, as `.ate/config.local.json` holds it (the session's root's, or `root`'s, the run's own root
// a root move left, read there as its log is written there): its default (`default`, `all`) where unset.
async function machineNow($: EngineInterface, key: MachineKey, root?: string): Promise<string> {
  const files = root === undefined ? configFiles($) : { ...configFiles($), read: (path: string) => $.fs.read(path) }
  return (await machineRead(files, root ?? await $.session.root()))[key] ?? MACHINE_STEPS[key][0] ?? ''
}
// One written to this machine's file, as a set with no run writes it (`configKept`, its first writes too); the default
// takes the key out. The why where the write did not hold.
async function machineApply($: EngineInterface, key: MachineKey, to: string): Promise<{ text: string; why?: string }> {
  const kept = await configKept($, null, key, to === MACHINE_STEPS[key][0] ? undefined : to, 'idle', 'local')
  return kept.file === undefined ? { text: '', why: `${CONFIG_FILES.local} was not written (${kept.why ?? 'the write did not hold'})` } : { text: '' }
}
// A set of one, the tool's or a press's (`who`): where it changes the value, written to this machine's file, with one
// `setting-changed` line (in the project's events file, with or without a run) and the footer's line with [ Undo ], an
// own change (`y<ms>`, `ownUndo`).
async function machineSet($: EngineInterface, key: MachineKey, to: string, via: string, who?: 'you' | 'claude'): Promise<{ why: string } | { from: string; same: boolean }> {
  const from = await machineNow($, key)
  if (from === to) return { from, same: true }
  const applied = await machineApply($, key, to)
  if (applied.why !== undefined) return { why: applied.why }
  const id = `y${await $.clock.now()}`
  const loop = await load($).catch(() => null)
  await log($, { event: 'setting-changed', key, from, to, via, id, file: CONFIG_FILES.local }, await $.session.root()).catch(noted($, `the setting-changed line of ${id} could not be written`))
  await footed($, 'setting-changed', id, { key, from, to, epoch: loop !== null && loop.armed ? loop.epoch ?? null : null, ...(who === undefined ? {} : { who }) })
    .catch(noted($, `the footer's line of ${id} could not be set`))
  return { from, same: false }
}
// What a value does, in the tool's reply.
const machineWords = (key: MachineKey, to: string) => (key === 'effort'
  ? (to === 'default' ? "the main session's turns keep the effort the session sets" : `a run's main turns ask for ${to} effort while a run is armed here; subagents and the checker keep theirs`)
  : to === 'all' ? "every notice of ATE's reaches you" : to === 'gates' ? "these reach you: only an approval, a new question's pop-up and a halt the run reached on its own; a pause asked for stays quiet" : "none of ATE's own notices reaches you")
// ATE's tool's `set` on either, fenced as an act is: never from a subagent, refused where another session holds the run
// (Yolo's and office hours' rule), never in the project's file; the reply in the act's shape.
async function machineCall($: EngineInterface, key: MachineKey, input: Record<string, unknown>): Promise<string> {
  const no = async (why: string) => {
    await log($, { event: 'change-refused', why }).catch(noted($, 'the change-refused line could not be written'))
    return refusedReply(key, why)
  }
  if (typeof input.agentId === 'string') return no('the call came from a subagent; only the main session hears the operator')
  const fenced = await operatorAct($, null, key)
  if (fenced !== null) return fenced
  if (input.scope === 'project') return no(`${SETTING_NAMES[key]} is kept per machine, in ${CONFIG_FILES.local}, never in the project's ${CONFIG_FILES.shared}`)
  if (input.scope !== undefined && input.scope !== 'local') return no('scope takes local or project')
  const to = machineValue(key, input.value)
  if (to === null) return no(MACHINE_FORMS[key])
  const set = await machineSet($, key, to, CHANGE_TOOL, toolWho(input))
  if ('why' in set) return no(set.why)
  if (set.same) return reply(`ATE · ${key} unchanged`, `${SETTING_NAMES[key]} is ${to} already; nothing changed.`)
  return reply(`ATE · ${key} set`, `${SETTING_NAMES[key]} ${to}: ${machineWords(key, to)} (it was ${set.from}); kept in ${CONFIG_FILES.local}.`)
}
// Settings' `<` `>` of either: the operator's own press, under the band's origin rule, armed or not; a toast.
async function machinePressed($: EngineInterface, key: MachineKey, dir: -1 | 1, via: string): Promise<void> {
  const refused = await operatorAct($, null, 'change')
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  const no = (why: string) => void say($, 'toast', refusalToast(refusedReply('change', why)))
  const from = await machineNow($, key)
  const to = machineStep(key, from, dir)
  if (to === null) return no(`${SETTING_NAMES[key]} is ${from}, the end of its range`)
  const set = await machineSet($, key, to, via, 'you')
  if ('why' in set) return no(set.why)
  say($, 'toast', `✓ ${SETTING_NAMES[key]} ${to} · this machine`)
}
// Settings' `<` `>` of office hours (Phase 20, slice C; DECISIONS 878 (b)): the operator's own press, under the band's
// origin rule, armed or not, to the next window of the cycle (`hoursStep`), through the tool's own path as its set
// (`ownSet`) takes it: the command's code (`ownApply`: the store's record with the press's via, its lines, an armed
// run's adoption of the first hours), one `setting-changed` line and the footer's line with [ Undo ] (`ownUndo`); a
// toast, naming what the run armed here does with them.
async function hoursPressed($: EngineInterface, dir: -1 | 1, via: string): Promise<void> {
  const refused = await operatorAct($, null, 'change')
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  const no = (why: string) => void say($, 'toast', refusalToast(refusedReply('change', why)))
  const loop = await load($).catch(() => null)
  const armed = loop !== null && loop.armed ? loop : null
  const own = armed === null || armed.hours === undefined || armed.hours === null ? null : hoursEcho(armed.hours)
  const from = await ownNow($, 'office_hours')
  const to = hoursStep(from, dir, own)
  if (to === null) return no(`Office hours are ${ownValue(from)}, the end of their range`)
  const applied = await ownApply($, 'office_hours', to, via)
  if (applied.why !== undefined) return no(applied.why)
  const id = `y${await $.clock.now()}`
  // The run armed with no office hours that took these (`hours-adopted`): the footer's Undo takes them back too.
  const after = armed !== null && own === null ? await load($).catch(() => null) : null
  const took = after !== null && after.armed && (after.epoch ?? null) === (armed?.epoch ?? null) && (after.hours ?? null) !== null
  await log($, { event: 'setting-changed', key: 'office_hours', from, to, via, id }, await $.session.root()).catch(noted($, `the setting-changed line of ${id} could not be written`))
  await footed($, 'setting-changed', id, { key: 'office_hours', from, to, epoch: armed?.epoch ?? null, ...(took ? { adopted: true as const } : {}), who: 'you' })
    .catch(noted($, `the footer's line of ${id} could not be set`))
  const run = armed?.run ?? 'the run'
  say($, 'toast', `✓ Office hours ${ownValue(to)}${armed === null ? ' · this machine' : took ? ` · ${run} takes them` : own === null ? ` · ${run}` : ` · ${run} keeps ${own} until its next arm`}`)
}

// The notification level's one seam (DECISIONS 874 (5)): every unsolicited notice of ATE's (a toast, a pop-up, the push)
// asks here, after office hours where they apply, whether it goes at this machine's level (`noticeLets`; a level that
// cannot be read is `all`, today's behaviour); one that does not is logged once, `notice-suppressed` with its kind. A
// reply to the operator's own ask or press never asks. `root`: the run's own root where the session's has moved from it.
async function noticeGoes($: EngineInterface, kind: string, via: 'toast' | 'popup' | 'push', root?: string): Promise<boolean> {
  const level = await machineNow($, 'notify', root).catch(() => 'all')
  if (noticeLets(level, kind)) return true
  await log($, { event: 'notice-suppressed', kind, via, level }, root).catch(noted($, 'the notice-suppressed line could not be written'))
  return false
}
// An unsolicited toast, through the level, then `say` as every toast.
async function notice($: EngineInterface, kind: string, text: string, root?: string): Promise<void> {
  if (await noticeGoes($, kind, 'toast', root)) say($, 'toast', text)
}

// The band's footer for a change Claude's tool made, or one taken back (S10aa-3; docs/SPEC.md L-209): the newest
// change, set once its line is written, for its minute. An answer's, a halt's or a close's line (`log`) replaces it as
// the newest.
async function footed($: EngineInterface, event: 'setting-changed' | 'setting-undone', id: string, setting: NonNullable<DashChange['setting']>) {
  const at = await $.clock.now()
  await update($, bandChange, () => ({ event, id, at, setting }))
  footerGoes($, at)
}

// A change Claude's tool made, taken back (S10aa-3; docs/SPEC.md L-209, L-210), from the tool's `undo` or the footer's
// [ Undo ]: one step against the run as it is then. It takes back only a change of the same run that still stands, whose
// setting still holds the value it set, to the value before it; Max restarts goes back no lower than its floor, the
// restarts used plus 1 (DECISIONS 2026-10-26), and a floor at the value it holds leaves nothing to take back. The change
// stays on the run's `changes`, marked undone; one `setting-changed` line names it (`undid`), and the footer shows it
// taken back; Auto-answer after's undo moves the open questions' times back by the same rule (`timesMoved`). Else the why,
// and nothing is written.
type Undone = { why: string } | { floor: string; unkept?: string }
async function undoSetting($: EngineInterface, loop: LoopState, pick: SettingChange, via: string): Promise<Undone> {
  const found: { why: string; held?: SettingChange; to?: number | string; rekicks?: number } = { why: 'the run changed while ATE read it; ask again' }
  await change($, now => {
    if (!sameRun(now, loop)) return undefined
    const held = now.changes?.find(each => each.id === pick.id)
    const value = held === undefined ? undefined : settingNow(now, held.key)
    if (held === undefined || value === undefined) return undefined
    if (held.undone === true) {
      found.why = 'that change is undone already'
      return undefined
    }
    if (value !== held.to) {
      found.why = `${SETTING_NAMES[held.key]} is ${settingText(held.key, value)} now, not ${settingText(held.key, held.to)}`
      return undefined
    }
    // Every key but checker_model holds a number (`settingNow`), so a change's `from` is one for them.
    const to = held.key === 'max_restarts' ? Math.max(held.from as number, now.rekicks + 1) : held.from
    if (to === value) {
      found.why = `Max restarts is ${to}, its floor (${counted(now.rekicks, 'restart')} used)`
      return undefined
    }
    Object.assign(found, { held, to, rekicks: now.rekicks })
    const changes = (now.changes ?? []).map(each => (each.id === held.id ? { ...each, undone: true as const } : each))
    if (held.key === 'compact_at') return { ...now, budget: to as number, changes }
    if (held.key === 'auto_answer_after') return { ...now, timerMinutes: to as number, changes }
    if (held.key === 'checker_model') return { ...now, validatorModel: to as string, changes }
    return held.key === 'max_restarts' ? { ...now, cap: to as number, changes } : { ...now, stallMinutes: to as number, changes }
  })
  const { held, to, rekicks } = found
  if (held === undefined || to === undefined || rekicks === undefined) return { why: found.why }
  // The undo is written: a write after it that fails is noted and never denies it, as a set's (DECISIONS 2026-10-28).
  await log($, { event: 'setting-changed', key: held.key, from: held.to, to, via, undid: held.id })
    .catch(noted($, `the setting-changed line of ${held.id}'s undo could not be written`))
  // A press's undone line reads `· you`, the tool's set's (`asked`, S13e-4c) `· you asked`, a hand's edit's (`edited`,
  // S13e-5b) `· from <file>`.
  const who = held.edited === true ? { file: held.press?.file } : held.claude === true ? { who: 'claude' as const } : held.press === undefined || held.asked === true ? {} : { who: 'you' as const }
  await footed($, 'setting-undone', held.id, { key: held.key, from: held.from, to: held.to, epoch: loop.epoch ?? null, ...who })
    .catch(noted($, `the footer's line of ${held.id}'s undo could not be set`))
  if (held.key === 'auto_answer_after') await timesMoved($, loop, to as number).catch(noted($, `the open questions' times of ${held.id}'s undo could not be moved`))
  // A press kept in a file (S13e; docs/SPEC.md L-226), or the tool's set (S13e-4c): that file, the change's own, written
  // back to the key's raw value before it, the key taken out where it was absent, only where the file still holds the
  // value the change wrote (S13e-3, ruling 8; L-227): a hand's edit since is the operator's, and stays. A hand's edit the
  // reader took (S13e-5b) checks the raw value the edit left there (`left`; none where it took the key out), so an edit to
  // `auto` is undone while the file holds `auto`. Where it is left, or that write does not hold, the run's undo stands and
  // the answer says so.
  const file = held.press?.file
  const kept = file === undefined ? {} : !(await fileHolds($, file, held.key, held.edited === true ? held.press?.left : held.to)) ? { why: 'it changed since' }
    : await configKept($, loop, held.key, held.press?.before, undefined, file === CONFIG_FILES.shared ? 'shared' : 'local')
  return {
    floor: to === held.from ? '' : `; Max restarts is ${to}, the floor (${counted(rekicks, 'restart')} used)`,
    ...(kept.why === undefined ? {} : { unkept: `; not written back in ${file ?? CONFIG_FILES.local} (${kept.why})` }),
  }
}

// An answer button's press, in the band or the run pane (design note 5, A2 and N1): `answerCommand` with `<id> <letter>`,
// under the band's origin rule (an operator act in this session's own surface, refused while another session holds the
// run); a refusal is shown as a toast, and so is what an answer did (the stuck audit's fix 2). An answer
// field's Enter takes the same path with the operator's words (S10t), `own`, which a choice takes as its answer where they
// name none of its options (`answerChecks`).
async function answerPressed($: EngineInterface, id: string, letter: string, via: string, own = false) {
  const refused = await operatorAct($, null, 'answer')
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  await answerCommand($, `${id} ${letter}`, via, text => say($, 'toast', refusalToast(text)), text => say($, 'toast', text), own)
    .catch(pressMay($, `${id} may have been answered`, 'the band shows the item; look there before answering again'))
}

// A press that fails past its own first reads, where its change may stand (O1: a read of the run after the answer's or
// Yolo's write): its toast says the change may have been made and where to look, never nothing.
const pressMay = ($: EngineInterface, what: string, look: string) => (error: unknown): undefined => {
  say($, 'toast', `${what}, but ATE could not finish the press (${errorText(error)}): ${look}`)
  return undefined
}

// A band answer field's change that leaves words in it (C14, D:195): its key is marked, written only where it is not yet,
// so the field's later keystrokes write nothing.
async function fieldTyped($: EngineInterface, key: string) {
  if ((await read($, bandFields)).fields.includes(key)) return
  await update($, bandFields, now => (now.fields.includes(key) ? now : { ...now, fields: [...now.fields, key] }))
}

// A band answer field sent or left empty (C14, D:195): it holds no words now, and a halt's or an approval's move to In
// Focus held on the fields is made once none holds words, once. A field not marked changes nothing and writes nothing.
async function fieldDone($: EngineInterface, key: string) {
  if (!(await read($, bandFields)).fields.includes(key)) return
  let move = false
  await update($, bandFields, now => {
    const fields = now.fields.filter(each => each !== key)
    move = now.held && fields.length === 0
    return { fields, held: now.held && fields.length > 0 }
  })
  if (move) await update($, bandUi, () => BAND_REST)
  if (move) await ringAt($, null)
}

// An item answered, by any hand, or settled by the quiet timer (`answerStep`, `sweptDue`): the band draws its answer
// fields no more, so they hold no words for a halt, and a move held on them is made once none holds words (C14, D:195;
// `fieldDone`).
async function fieldsLeft($: EngineInterface, id: string) {
  for (const key of [`ans-${id}`, `ex-${id}`]) await fieldDone($, key)
}

// A paging press in the band (a tab, a page, a fold, Type to explain's open or close; D:20): the view the operator opens
// stays, so a move to In Focus held on a field's words is dropped (C14; a tab the operator opens after a halt stays); and a
// field that view does not draw (`drawn`, the keys of the band's own draw of it) holds no words for a later halt.
async function viewPressed($: EngineInterface, ui: BandUi, drawn: string[]) {
  await update($, bandFields, now => ({ fields: now.fields.filter(key => drawn.includes(key)), held: false }))
  await update($, bandUi, () => ui)
}

// The band's ring mark (C11) set to the key of the band's own element the ring was moved onto, or dropped with null,
// written only where it changes. A paging press drops it before its view moves (the band's `press`).
async function ringAt($: EngineInterface, key: string | null) {
  if ((await read($, bandRing)) === key) return
  await update($, bandRing, () => key)
}

// The one check by the clock for every Undo press (S10ad-2a; V10-304, and V10-280's press half; docs/SPEC.md L-209,
// L-219): the change pressed is the footer's newest, of this event and id, and younger than FOOTER_MS by the clock, never
// by the band's minute, whose line stays drawn until its redraw 500 ms past the minute (`footerGoes`). Else the why.
async function inFooter($: EngineInterface, event: string, id: string): Promise<string | null> {
  const shown = await read($, bandChange)
  const at = await $.clock.now()
  return shown !== null && shown.event === event && shown.id === id && at - shown.at < FOOTER_MS ? null : 'that change is no longer in the footer'
}

// The footer's [ Undo ] (S10aa-3; docs/SPEC.md L-209): the operator's own press, under the band's origin rule, of the
// change it shows, in the arming that change was made in, while the footer shows it by the clock (`inFooter`). A why is
// a refusal's toast; a landing on Max restarts' floor says so; a plain undo has none, since the footer shows it.
async function undoPressed($: EngineInterface, id: string, epoch: number | null, via: string) {
  const refused = await operatorAct($, null, 'undo')
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  // The run act's held start (Phase 17, slice E): its Undo stops the run before it starts.
  if (/^r\d+$/.test(id)) {
    const why = await runUndo($, id)
    if (why !== null) say($, 'toast', refusalToast(refusedReply('undo', why)))
    return
  }
  // ATE's tool's unlock (DECISIONS 836 (B)), armed or not: its own Undo, while the footer shows it.
  if (/^u\d+$/.test(id)) {
    const undone = await unlockUndo($, via, id)
    if ('why' in undone) say($, 'toast', refusalToast(refusedReply('undo', undone.why)))
    return
  }
  // The tool's set of Yolo or office hours (DECISIONS 560), armed or not: its own Undo, while the footer shows it.
  if (/^y\d+$/.test(id)) {
    const undone = await ownUndo($, id, via)
    if ('why' in undone) say($, 'toast', refusalToast(refusedReply('undo', undone.why)))
    return
  }
  // A change of continue until (DECISIONS 874 (3)): its own Undo, while the footer shows it.
  if (/^t\d+$/.test(id)) {
    const undone = await untilUndo($, id, via)
    if ('why' in undone) say($, 'toast', refusalToast(refusedReply('undo', undone.why)))
    return
  }
  // A change made with no run armed here (S13e-3; docs/SPEC.md L-227): its own Undo, into its file, while the footer shows it.
  if (epoch === null && /^n\d+$/.test(id)) {
    const late = await inFooter($, 'setting-changed', id)
    const undone = late !== null ? { why: late } : await idleUndo($, id, via)
    if ('why' in undone) say($, 'toast', refusalToast(refusedReply('undo', undone.why)))
    return
  }
  const loop = await load($)
  const pick = loop?.changes?.find(each => each.id === id)
  const late = loop === null || !loop.armed || (loop.epoch ?? null) !== epoch ? null : await inFooter($, 'setting-changed', id)
  const undone = loop === null || !loop.armed ? { why: 'no run is armed here' }
    : (loop.epoch ?? null) !== epoch ? { why: 'that change was made in an earlier arming' }
      : late !== null ? { why: late }
        : pick === undefined ? { why: 'nothing to undo' } : await undoSetting($, loop, pick, via)
  if ('why' in undone) say($, 'toast', refusalToast(refusedReply('undo', undone.why)))
  else if (pick !== undefined && (undone.floor !== '' || undone.unkept !== undefined)) say($, 'toast', `undone: ${changeWords(pick)}${undone.floor}${undone.unkept ?? ''}`)
}

// The footer's [ Undo ] of an answer in the operator's own words (S10ad-2b; DECISIONS 2026-10-30, slice S10ad-2's brief
// (3), S10ad-2's split (2)(a) and slice S10ad-2b's brief; docs/SPEC.md L-220): the operator's own press, under the band's origin rule. A why is a refusal's toast; an
// answer taken back shows none, since the footer shows it.
async function unanswerPressed($: EngineInterface, id: string, at: number, epoch: number | null, via: string) {
  const denied = await operatorAct($, null, 'undo answer')
  if (denied !== null) {
    say($, 'toast', refusalToast(denied))
    return
  }
  const why = await unanswered($, id, at, epoch, via)
  if (why !== null) say($, 'toast', refusalToast(refusedReply('undo', why)))
}

// An answer taken back (S10ad-2b, S10ae-1), once the act's own check has passed, checked in this order (DECISIONS
// 2026-10-30, S10ad-2's split (2)(a); 2026-10-31, part 4's try 3): a run armed, the arming, a held record that matches the
// line pressed, the run's record read (one that cannot be read refused, `the run's record could not be read (<why>)`), no
// phase it freed started, the footer by the clock (`inFooter`), its follow-up still open. Then one step against the run as
// it is then: with no record of this arming, `that answer is undone already`; where the answer holds a step the run no
// longer holds (that step went first, past the minute's end), `that change is no longer in the footer`; else it takes the
// record off, and the held step with it, but where the answer took on an earlier answer's step, which stands without this
// answer's rows; its read refuses an item not as the answer left it, and else writes the item back as it was and takes the
// follow-up away (a write that fails refused, `the backlog could not be written (<why>)`). Then, each noted on failure and never denying the undo: its rows parked again (`reparkedRows`), one DECISIONS row with
// its decision's text and the status that decision had (`madeRow`), one `answer-undone` line, and the footer's undone line.
// Null once taken back; else the why, and nothing changed.
async function unanswered($: EngineInterface, id: string, at: number, epoch: number | null, via: string): Promise<string | null> {
  const loop = await load($)
  if (loop === null || !loop.armed) return 'no run is armed here'
  if ((loop.epoch ?? null) !== epoch) return 'that change was made in an earlier arming'
  const held = loop.heldAnswer
  if (held === undefined || held === null || held.id !== id || held.at !== at || held.epoch !== epoch) return 'that change is no longer in the footer'
  // A record that cannot be read fails closed (S10ae-1; V10-901), as `heldWhy` does: no phase can be shown not started.
  const phases = await recordFor($, loop).then(record => record.phases, (error: unknown) => errorText(error))
  if (typeof phases === 'string') return `the run's record could not be read (${phases})`
  const started = held.freed.find(n => phases.some(phase => phase.n === n && (phase.status === 'in-progress' || phase.status === 'done')))
  if (started !== undefined) return `that answer has started phase ${started}`
  const late = await inFooter($, 'item-answered', id)
  if (late !== null) return late
  const open = (backlog: Backlog | null) => held.followUp === null || (backlog?.followUps ?? []).some(each => each.id === held.followUp && !each.done)
  if (!open(await backlogFor($, loop).catch(() => null))) return `its follow-up ${held.followUp} is no longer open`
  // The step re-checks what the clock checked (S10ae-1; V10-900): an answer that holds a step changes nothing once the run
  // no longer holds that step, which went at its time, past the minute's end; and with no record of this arming, the
  // answer is undone already (V10-903). Any other change since the checks: ask again.
  const gone: { why?: string } = {}
  const step = await change($, now => {
    gone.why = undefined
    if (now === null || !now.armed || (now.epoch ?? null) !== epoch) return undefined
    if (now.heldAnswer == null) {
      gone.why = 'that answer is undone already'
      return undefined
    }
    if (now.heldAnswer.id !== id || now.heldAnswer.at !== at) return undefined
    // It decides on the record as it reads it (S10ah-2b, 2026-11-01; docs/SPEC.md L-220; V10-1300): a minute tick's
    // put-back since the checks may have joined a kept step into this answer, its `took` and `due` rewritten (`heldJoined`).
    const { took, due } = now.heldAnswer
    if (due != null && (now.heldStart == null || (now.heldStart.epoch ?? null) !== epoch || now.heldStart.due !== due)) {
      gone.why = 'that change is no longer in the footer'
      return undefined
    }
    const { heldAnswer: _undone, ...kept } = now
    if (took && kept.heldStart != null) return { ...kept, heldStart: { ...kept.heldStart, rows: kept.heldStart.rows.filter(n => !held.rows.includes(n)) } }
    const { heldStart: _dropped, ...left } = kept
    // A dropped wait's end puts back the words its answer replaced (S13i, V13-178).
    const words = now.heldAnswer.waiting
    return words !== undefined && left.halted === null && typeof left.waiting === 'string' ? { ...left, waiting: words } : left
  }, true, async (before, taken) => {
    const read = await backlogFor($, before)
    const item = read?.items.find(each => each.id === id)
    if (read === null || item === undefined || item.status !== 'answered' || item.answer !== held.answer || item.answeredAt !== held.answeredAt || !open(read)) return null
    const items = read.items.map(each => (each.id === id ? held.item : each))
    return wroteBacklog($, before, { ...read, items, followUps: read.followUps.filter(each => each.id !== held.followUp) }, false, taken)
  })
  if (step.failed !== undefined) return `the backlog could not be written (${errorText(step.failed)})`
  if (!step.changed) return gone.why ?? 'the run changed while ATE read it; ask again'
  const parked = await reparkedRows($, loop, held.rows)
  // One draw per Undo that takes an answer back (S10al-3-3, 2026-11-04; docs/SPEC.md L-220; dash.ts:231-232): its step is
  // quiet, and only `recorded`'s save draws, where rows park again; where none do, it draws here.
  if (parked.length === 0) await redraw($).catch(noted($, 'redraw failed'))
  const decision = held.decision
  if (decision !== null) {
    const undoMade: Made = {
      act: 'undo', via, id, decision: () => decision.text,
      evidence: when => `the operator's answer "${cellOf(held.answer)}" was taken back by Undo (${cellOf(via)}), ${when}`,
    }
    await madeRow($, loop, undoMade, decision.status).catch(noted($, `the decision row of ${id}'s undo was not written`))
  }
  await log($, { event: 'answer-undone', id, via, parked }).catch(noted($, `the answer-undone line of ${id} could not be written`))
  const shown = await $.clock.now()
  await update($, bandChange, () => ({ event: 'answer-undone', id, at: shown, words: { text: held.answer, option: held.option, who: held.who } }))
    .catch(noted($, `the footer's line of ${id}'s undo could not be set`))
  footerGoes($, shown)
  return null
}

// The rows an answer unparked, parked again at its Undo (S10ad-2b; `reparked`), written as `unparkedRows` writes them, after
// the ledger's edit check: the rows parked. A record that cannot be read or written is one `record-unwritten` line, and none.
async function reparkedRows($: EngineInterface, loop: LoopState, rows: number[]): Promise<number[]> {
  if (rows.length === 0) return []
  if (await branchOut($, loop)) return []
  try {
    const record = await recordFor($, loop)
    const after = reparked(record, rows)
    const parked = after.phases.filter((phase, k) => phase.status !== record.phases[k]?.status).map(phase => phase.n)
    if (parked.length === 0) return []
    await ledgerChecked($, loop).catch(noted($, 'the ledger check at an undo failed'))
    const wrote = await recorded($, after, now => (now !== null && now.epoch === loop.epoch ? now : undefined))
    if (wrote.failed !== undefined) await log($, { event: 'record-unwritten', reason: errorText(wrote.failed) })
    if (!wrote.changed) return []
    await parksKept($, loop)
    return parked
  } catch (error) {
    await log($, { event: 'record-unwritten', reason: errorText(error) })
    return []
  }
}

// Where Claude's tool acts (S10ac-2, S13e-4; docs/SPEC.md L-217), as `changeCall`'s fences read it: a run armed here,
// halted or not, that this session holds; or no run armed here (none stored, or one neither armed nor halted), where its
// set and undo change the settings files for the next run (`idleCall`). Never a run another session holds, a halted run
// not armed, or a stored run that cannot be read. The band draws Settings' hint line then, and where another session
// holds a run armed here (S13e-6: Settings' `held`, where the tool's set is kept in the settings files, `heldCall`).
async function toolActs($: EngineInterface): Promise<boolean> {
  const loop = await load($).catch(() => undefined)
  if (loop === undefined) return false
  return loop === null || (loop.armed ? !heldByAnother(loop, await leaseOf($), await $.clock.now()) : loop.halted === null)
}

// What a band press's item may hold (the stuck audit's fix 2): what the run waits on before the step, as `waitsOn` reads
// it from the record and the backlog just read (`keepRecord`, `keepItems`). A run halted on anything but a ⏸️ has no wait
// to read, so its open goal, credential and qa ids stand for one; on a ⏸️ it waits on the approval, never on an item.
type Held = { phase: number | null; ids: string[] }
async function pressHeld($: EngineInterface, loop: LoopState, items: BacklogItem[]): Promise<Held> {
  await recordFor($, loop).catch(noted($, 'the record could not be read for the press'))
  const open = items.filter(item => item.status === 'open' && WAITING_KINDS.includes(item.kind)).map(item => item.id)
  return waitsOn(await viewOf($, loop), loop.halted !== null && loop.gate !== 'approval' ? open : undefined)
}

// The toast a band press shows (page:1390-1392): the run's state after the step, the item and its word, and what the
// step did to the phase the item held (`pressTail`): the record and the backlog read again, for the look's copies. Then
// the notice, where the answer's follow-up changes later checks (`follow`, `followTail`); a choice never waits, so the
// two tails never meet. Where the answer's step waits the footer's minute (`starts`, the held step: the phase it starts or
// null, and whether its go completes the run; S10ad-2a), the tail says so (`heldTail`) in place of `pressTail`. Where the footer shows the answer's [ Undo ] (`undo`; S10ad-2b),
// the tail names it (`undoTail`).
type Follow = { phases: number[]; used: string; chosen: string }
async function pressShown(
  $: EngineInterface, loop: LoopState, id: string, word: string, held: Held, kickedAt: number | null, follow: Follow | null, starts?: { next: number | null; complete: boolean; recheck?: boolean }, undo = false,
): Promise<string> {
  const now = (await load($)) ?? loop
  await recordFor($, now).catch(noted($, 'the record could not be read for the press'))
  const items = await itemsFor($, now).catch((): BacklogItem[] => [])
  const view = await viewOf($, now)
  const open = items.filter(item => item.status === 'open').map(item => item.id)
  const notice = follow === null ? '' : followTail(follow.phases, follow.used, follow.chosen)
  const tail = starts === undefined ? pressTail(id, held, view, open, kickedAt) : heldTail(starts.next, starts.complete, starts.recheck === true)
  const undone = undo ? undoTail(starts !== undefined) : ''
  return pressToast(view, id, word, `${tail}${undone}${notice}`, presenceOf(now, null) === 'done' ? 'done' : undefined)
}

// What an answer frees, at once (design note 4, sections E(2) and E(4)): a row unparked in a run halted on anything but a
// ⏸️ or a pause clears the halt and is kicked, as the operator's message does; a run that waits on the operator ends its wait where
// the answer lets it; a run with a phase in hand runs it when the scheduler next chooses. `kickedAt` is the phase a kick
// starts. The held step (DECISIONS 2026-10-27, the held start; S10ad-2a) goes through it too, with the rows it held.
// Only the held start passes its arming (`arming`; S10ah-2a; DECISIONS 2026-10-31, the go's bound; docs/SPEC.md L-219): a
// refusal the go swallows before its first write (the halt's clear unsaved; a wait's record or backlog unread; the reopen
// of its end's kick refused) throws: the start fails, its step goes back. A completion unrecorded halts; other callers as
// before. Each read the go acts on checks its arming, and its kick goes by `heldKick` (S10al-3, 2026-11-04; L-94, L-219).
async function answerKick($: EngineInterface, unparked: number[], via: string, arming?: Arming): Promise<{ ended: WaitEnded | null; kickedAt: number | null }> {
  const heldGo = arming !== undefined
  const now = await load($)
  let ended: WaitEnded | null = null
  let kickedAt: number | null = null
  if (armingGone(arming, now)) return { ended, kickedAt }
  // A pause stands under an answer (DECISIONS 693 (1), 547): only Clear halt, a typed `resume` and the `resume` act lift it.
  const clearing = unparked.length > 0 && now !== null && now.halted !== null && now.gate !== 'approval' && now.haltBy !== 'pause'
  // Read before the clear: counted in a second session (C51; docs/SPEC.md L-239), its kick is held for the holder.
  const elsewhere = clearing && heldByAnother(now, await leaseOf($), await $.clock.now())
  const cleared = clearing ? await resolveGate($, 'clear', via, false, false, undefined, arming) : null
  if (heldGo && cleared === ANSWER_UNSAVED) throw new Error("the halt's clear could not be saved")
  if (cleared === true) {
    const kickoff = await clearedKick($, via, '', true, false, arming, 'Clear halt', elsewhere)
    if (kickoff !== null && arming !== undefined) await heldKick($, kickoff, via, arming)
    else {
      const at = kickoff === null ? null : (await load($))?.baseline
      kickedAt = typeof at === 'number' ? at : null
      if (kickoff !== null) sendKick($, kickoff)
      // A start the plan refuses halts the run again (`clearedKick`): the reply names that halt, as stored (S10al-3-2,
      // 2026-11-04; docs/SPEC.md L-177).
      else if (arming === undefined) {
        const halted = (await load($))?.halted ?? null
        if (halted !== null) ended = { complete: false, halted, kickoff: null, next: null, waiting: null }
      }
    }
  } else if (now !== null && now.halted === null && typeof now.waiting === 'string') {
    ended = await waitAnswered($, via, true, heldGo, arming)
    kickedAt = ended.kickoff === null ? null : ended.next
    if (ended.kickoff !== null && arming !== undefined) await heldKick($, ended.kickoff, via, arming)
    else if (ended.kickoff !== null) sendKick($, ended.kickoff)
  }
  return { ended, kickedAt }
}

// The held go's kick (S10al-3, 2026-11-04; docs/SPEC.md L-94, L-219), as the stall wake's goes: its mark is set already
// (`clearedKick`), then its arming is checked again on the go's last read, with nothing awaited between that check and
// the submit, and its `clear-kick` line follows the submit. Another arming, or that read refused, takes the mark back,
// and nothing is sent.
async function heldKick($: EngineInterface, kick: Kick, via: string, arming: Arming) {
  let last: LoopState | null
  try {
    last = await load($)
  } catch (error) {
    await kickUnsent($, kickText(kick))
    throw error
  }
  if (armingGone(arming, last)) {
    await kickUnsent($, kickText(kick))
    return
  }
  sendKick($, kick)
  await log($, { event: 'clear-kick', index: last?.baseline ?? null, via })
  if ((last?.goOwed ?? null) !== null) await owedPaid($)
}

// The held start (DECISIONS 2026-10-27, the held start; S10ad-2a; DECISIONS 2026-10-30, slice S10ad-2's brief, S10ad-2's
// split and S10ad-2a-2's build; docs/SPEC.md L-219): an answer in the operator's
// own words in an armed run is written at once, and the step it frees (a halt's clear and kick, where it unparked a row of
// a run halted on anything but a ⏸️; a wait's end, where the scheduler then names a phase or the run's end) waits
// FOOTER_MS from the answer's footer line, held on the run's stored state. One per run: an answer in the minute takes on
// a step still held, its rows added and its minute counted from the newer answer, so nothing starts while either line
// shows. An answer that frees nothing and finds nothing held holds no step. `step` is null where nothing is held; else the
// phase the scheduler names, for the reply's and the toast's words. Every such answer (S10ad-2b; DECISIONS 2026-10-30,
// slice S10ad-2b's brief (4)(a)) writes its record (`heldAnswer`, the newest replacing it) in the same step, a step held or none, and
// marks its footer line, so the line has [ Undo ] (`undo`). `complete` where the step's go ends the run's last wait
// (DECISIONS 700 (3), 542): the reply says the run completes then.
// `recheck`: the go ends the run's last wait and makes the final re-check due, no PASS standing (`recheckOwed`; DECISIONS 889
// (4) (i)): the words say it runs after the minute and the run completes on its PASS.
type Hold = { step: { next: number | null; complete: boolean; recheck: boolean } | null; undo: boolean }
async function startHold(
  $: EngineInterface, loop: LoopState, id: string, done: AnswerDone, via: string, answer: string, who: string, option: boolean,
): Promise<Hold> {
  const unparked = done.unparked
  // A pause holds no step: nothing starts until it is lifted (DECISIONS 697 (2), 547).
  const halted = loop.halted !== null && loop.gate !== 'approval' && loop.haltBy !== 'pause'
  const waits = loop.halted === null && typeof loop.waiting === 'string'
  let after: Next | null = null
  let running: number[] = []
  let recheck = false
  if (halted || waits) {
    try {
      const record = await recordFor($, loop)
      running = record.phases.filter(phase => phase.status === 'in-progress').map(phase => phase.n)
      after = schedule(record, await itemsFor($, loop))
      recheck = after.kind === 'complete' && recheckOwed(loop, record)
    } catch {
      after = null
    }
  }
  const kind = halted && unparked.length > 0 ? 'halt' as const : waits && (after?.kind === 'run' || after?.kind === 'complete') ? 'wait' as const : null
  const shown = await read($, bandChange)
  const due = (shown !== null && shown.event === 'item-answered' && shown.id === id ? shown.at : await $.clock.now()) + FOOTER_MS
  // What the answer frees (DECISIONS 2026-10-30, slice S10ad-2b's brief (4)(c)): the rows it unparked, and the phase the scheduler names where it was not in progress.
  const freed = [...new Set([...unparked, ...(after?.kind === 'run' && !running.includes(after.n) ? [after.n] : [])])].sort((a, b) => a - b)
  // While a wait's end is held (S13i, V13-178), the stored wait names no answered item: it reads the toast's words for the
  // minute, and the answer keeps the words it replaced, for its Undo to put back.
  const words = kind === 'wait' ? heldTail(after?.kind === 'run' ? after.n : null, after?.kind === 'complete', recheck).slice(2) : null
  const found: { step?: StartHeld; answer?: AnswerHeld } = {}
  await change($, now => {
    if (now === null || !now.armed || now.epoch !== loop.epoch) return undefined
    const epoch = now.epoch ?? null
    const was = now.heldStart != null && now.heldStart.epoch === epoch ? now.heldStart : null
    const replaced = words !== null && now.halted === null && typeof now.waiting === 'string' ? now.waiting : null
    found.answer = {
      id, at: due - FOOTER_MS, epoch, answer, via, who, option, item: done.before, answeredAt: done.answeredAt, followUp: done.followUp?.id ?? null,
      rows: unparked, freed, decision: done.decision, took: was !== null, due: kind === null && was === null ? null : due,
      ...(replaced === null || was !== null ? {} : { waiting: replaced }),
    }
    if (kind === null && was === null) return { ...now, heldAnswer: found.answer }
    const rows = [...new Set([...(was?.rows ?? []), ...unparked])].sort((a, b) => a - b)
    // An answer in the run act's minute takes its start on as it is: its kind, and its via, which the kick's cause names.
    const runs = kind === null && was?.kind === 'run'
    found.step = { kind: kind ?? (was as StartHeld).kind, rows, due, epoch, via: runs ? (was as StartHeld).via : via }
    return { ...now, heldStart: found.step, heldAnswer: found.answer, ...(replaced === null ? {} : { waiting: words }) }
  })
  const held = found.answer
  if (held !== undefined) {
    await update($, bandChange, now => (now !== null && now.event === 'item-answered' && now.id === id && now.at === held.at ? { ...now, held: { epoch: held.epoch } } : now))
  }
  const line = await read($, bandChange)
  const undo = held !== undefined && line !== null && line.id === id && line.at === held.at && line.held !== undefined
  const step = found.step
  if (step === undefined) return { step: null, undo }
  await log($, { event: 'start-held', id, kind: step.kind, rows: step.rows, due: new Date(step.due).toISOString(), via })
  await heldTimer($, step.due)
  return { step: { next: after?.kind === 'run' ? after.n : null, complete: after?.kind === 'complete', recheck }, undo }
}

// The held step's one-shot, 500 ms past its time (S10ae-1; V10-902), as the code's other timers that must land after a
// stored time are; the minute tick and a session's start look for it too (`heldStartDue`).
async function heldTimer($: EngineInterface, due: number) {
  const at = await $.clock.now()
  $.clock.after(Math.max(0, due - at) + 500, () => void heldStartDue($).catch(noted($, 'a held start failed')))
}

// The held step goes (S10ad-2a; docs/SPEC.md L-219): once its time has come, or at once at a restart (`restart`), in the
// session that holds the run. One step takes it off the stored run, so of a one-shot, the minute tick and a session's
// start only one goes on: the step, through the code an answer runs at once (`answerKick`), against the run as it is
// then; or one `start-dropped` line naming why it no longer goes (`heldWhy`). A start that fails once the step is off the
// run puts it back, and each start first puts back a step this session keeps (`heldBack`; S10ag-2, 2026-10-31,
// docs/SPEC.md L-219), so a step never goes twice, and it is never lost to a fault before the go's own first write lands;
// a fault after that write (the halt's clear, or the wait's end, written, then the kick's read or write refused) leaves
// the step put back and then dropped with no kick (`not-halted` or `not-waiting`; `started` where the phase's start was
// written before the fault; `another-arming` at once where the go's own clear or take wrote a new arming), and a refusal
// inside the phase's start halts the run on its reason with the step used, a known limit (S10am-2, 2026-11-05; S10ao-1).
async function heldStartDue($: EngineInterface, restart = false) {
  await heldBack($)
  const me = await leaseOf($)
  const at = await $.clock.now()
  const found: { step?: StartHeld; id?: string } = {}
  await change($, now => {
    const step = now?.heldStart
    if (now === null || step === undefined || step === null || heldByAnother(now, me, at) || (!restart && at < step.due)) return undefined
    found.step = step
    // The answer that held it last, for the end's prompt (DECISIONS 700 (3)).
    if (now.heldAnswer != null && now.heldAnswer.epoch === step.epoch) found.id = now.heldAnswer.id
    const { heldStart: _taken, ...left } = now
    return left
  })
  const step = found.step
  if (step === undefined) return
  try {
    const goes = await heldWhy($, await load($), step)
    if ('why' in goes) {
      await log($, { event: 'start-dropped', kind: step.kind, rows: step.rows, why: goes.why })
      return
    }
    // The go acts on its own arming alone (S10al-3, 2026-11-04; docs/SPEC.md L-94, L-219): a read or a write of it that
    // finds the stored run another arming ends it there with nothing written, and it is dropped as `heldWhy` drops it.
    if (step.kind === 'run') {
      await runHeldGo($, step)
      return
    }
    const arming: Arming = { epoch: step.epoch, gone: false }
    const { ended } = await answerKick($, step.kind === 'halt' ? goes.rows : [], step.via, arming)
    if (arming.gone) await log($, { event: 'start-dropped', kind: step.kind, rows: step.rows, why: 'another-arming' })
    // The held end (DECISIONS 700 (3), 542, 693 (3)): a go that ends the run's last wait completes the run, and the session
    // gets one prompt saying so, naming 🟢 COMPLETION STOP, as the run's last act.
    else if (ended?.complete === true) {
      await barredSend($, { prompt: `ATE: ${found.id === undefined ? 'the answer' : `${found.id}'s answer`} went on at the footer's minute. ${await standingLine($)}${COMPLETE_LINE}.` }, 'complete-line')
    }
  } catch (error) {
    await heldBack($, [step])
    throw error
  }
}

// The held steps this session took off the stored run and could not put back (S10ag-2; DECISIONS 2026-10-31, THE RULE
// (3); docs/SPEC.md L-219), in `$.state` as the session's other in-process values are (`kickPending`, `unlockHeld`): this
// session's alone, kept through a hot reload, lost where the session ends (`$.state` outlives a reload and not a process).
const heldKept = atom({ plugin: 'ate', key: 'heldKept' } as const, [] as StartHeld[])

// The rulebook's text as this process's last good compose read it, sent where a read fails (C75; docs/SPEC.md L-260),
// and whether the unarmed toast for a rulebook not sent has shown since the last good read.
const rulebookKept = atom({ plugin: 'ate', key: 'rulebookKept' } as const, null as string | null)
const rulebookToasted = atom({ plugin: 'ate', key: 'rulebookToasted' } as const, false)

// A held step put back on the stored run (S10ag-2, 2026-10-31; docs/SPEC.md L-219): the step whose start failed
// (`failed`), with each this session keeps, taken out of the keep at once so no other start puts it back too. The run then
// holds what it would hold had the step never been taken off (`heldJoined`); where no run is stored, or the run is another
// arming or not armed, the step is dropped there, with one `start-dropped` line giving `heldWhy`'s why. A time the put-back
// moved on gets its one-shot, as `startHold`'s does. What the store refuses, or a line it cannot write, goes back into the
// keep for the session's next held start.
async function heldBack($: EngineInterface, failed: StartHeld[] = []) {
  let left = failed
  await update($, heldKept, held => {
    left = [...held, ...left]
    return []
  })
  if (left.length === 0) return
  try {
    let lost: StartHeld[] = []
    const put = await change($, now => {
      lost = left.filter(step => now?.armed !== true || (now?.epoch ?? null) !== step.epoch)
      const back = left.filter(step => !lost.includes(step))
      return back.length === 0 ? undefined : back.reduce(heldJoined, now as LoopState)
    })
    left = lost
    const due = put.after?.heldStart?.due ?? 0
    if (due > (await $.clock.now())) await heldTimer($, due)
    for (const step of lost) {
      const goes = await heldWhy($, put.before, step)
      await log($, { event: 'start-dropped', kind: step.kind, rows: step.rows, why: (goes as { why: string }).why })
      left = left.slice(1)
    }
  } catch (error) {
    await update($, heldKept, held => [...left, ...held])
    throw error
  }
}

// A step put back on a run of its arming (S10ag-2, 2026-10-31; docs/SPEC.md L-219, L-220): as it was; or, where an answer
// of its arming came since it was taken off (a step held, or a record other than the step's own), taken on as `startHold`
// takes a step on: the rows joined, that answer's time and via, a step's kind where that answer held one, and its record
// marked as having taken the step on (`took`, with that time), so its Undo keeps the step without its own rows.
function heldJoined(now: LoopState, step: StartHeld): LoopState {
  const was = now.heldStart != null && (now.heldStart.epoch ?? null) === step.epoch ? now.heldStart : null
  const answer = now.heldAnswer != null && now.heldAnswer.epoch === step.epoch && now.heldAnswer.due !== step.due ? now.heldAnswer : null
  if (was === null && answer === null) return { ...now, heldStart: step }
  const by = answer === null ? (was as StartHeld) : { due: answer.at + FOOTER_MS, via: answer.via }
  const rows = [...new Set([...step.rows, ...(was?.rows ?? [])])].sort((a, b) => a - b)
  const joined: StartHeld = { kind: was?.kind ?? step.kind, rows, due: by.due, epoch: step.epoch, via: by.via }
  return { ...now, heldStart: joined, ...(answer === null ? {} : { heldAnswer: { ...answer, took: true, due: by.due } }) }
}

// Why a held step no longer goes, on the run as it is when its time comes: no run or another arming, the run complete or
// disarmed, halted on a ⏸️, a phase started (one in progress, or a held row done), the wait ended, the halt cleared, or its
// rows no longer unparked. Else the held rows still pending and unparked, for a halt's clear and kick.
async function heldWhy($: EngineInterface, now: LoopState | null, step: StartHeld): Promise<{ why: string } | { rows: number[] }> {
  if (now === null || (now.epoch ?? null) !== step.epoch) return { why: 'another-arming' }
  if (!now.armed) return { why: now.baseline === 'COMPLETE' ? 'complete' : 'not-armed' }
  if (now.halted !== null && now.gate === 'approval') return { why: 'approval' }
  // The run act's start goes on its armed run of its arming; a halt since (a pause) holds it, and the halt's lift kicks.
  if (step.kind === 'run') return now.halted === null ? { rows: [] } : { why: 'halted' }
  // A record that cannot be read throws: a failed start, put back, never a drop (S10ag-2, 2026-10-31; docs/SPEC.md L-219).
  const record = await recordFor($, now)
  const phases = record?.phases ?? []
  const rows = step.rows.filter(n => phases.some(phase => phase.n === n && phase.status === 'pending' && phase.unparked === true))
  if (step.kind === 'halt' ? now.halted !== null && rows.length > 0 : now.halted === null && typeof now.waiting === 'string') return { rows }
  if (phases.some(phase => phase.status === 'in-progress' || (step.rows.includes(phase.n) && phase.status === 'done'))) return { why: 'started' }
  return { why: step.kind === 'wait' ? 'not-waiting' : now.halted === null ? 'not-halted' : 'not-unparked' }
}

// The held go's arming (S10al-3, 2026-11-04; docs/SPEC.md L-94, L-219): the step's `epoch`, the one its own clear wrote
// where that clear took the run over, and whether a read or a write of the go found the stored run another (`gone`).
type Arming = { epoch: number | null; gone: boolean }
// True where the held go's arming is given and `now` is no run or another arming, compared as `heldWhy` compares them;
// noted on the arming, so the go writes nothing more and is dropped `another-arming`. Every other caller passes none.
function armingGone(arming: Arming | undefined, now: LoopState | null): boolean {
  if (arming === undefined || (now !== null && (now.epoch ?? null) === arming.epoch)) return false
  arming.gone = true
  return true
}

// A session's start (S10ad-2a; docs/SPEC.md L-219): a restart lost the held step's one-shot, and the footer shows no
// change after it (L-216), so the step goes at once; a hot reload keeps the footer's line and cancels the add-on's
// one-shots, so the step goes at its time by a new one-shot, or now where that time has passed.
async function heldAtStart($: EngineInterface, restart: boolean) {
  const step = (await load($))?.heldStart
  if (step === undefined || step === null) return
  if (restart) return heldStartDue($, true)
  const at = await $.clock.now()
  if (at < step.due) await heldTimer($, step.due)
  else await heldStartDue($)
}

// An item's answer, `<id> <option...>` (design note 4, section D; docs/SPEC.md L-177), once its caller has passed the
// act's check (`operatorAct`: the lease). Each refusal is one line, logged by its word and the id alone, so a value given
// here is in no file and no line. The one step: the item answered, its DECISIONS row, its lines. `via` names where the
// answer came from; a band's answer button passes `onRefused`, which is told each refusal, and `onAnswered`, which is
// told the toast of what the answer did (`pressShown`); the band's answer field passes `own`, its words the operator's
// own (`answerChecks`), which a button's press never does. Claude's tool (S10ad-1; docs/SPEC.md
// L-218) passes `own` and `tool`: the item's id as the call names it, its words whole, and the tool's refusal, so each
// refusal is the tool's `**ATE · change refused**` reply (`refusedReply`; Phase 22, polish 11) with its one `change-refused` line, never a `command-refused` one;
// a credential's or a qa item's Done or Skip goes through it only with the operator's words that asked for it (DECISIONS
// 622 (2) and 623 (2), which supersede the rulings of 2026-10-23 and 2026-10-27 for an answer the operator asks for).
async function answerCommand(
  $: EngineInterface, words: string, via: string, onRefused?: (text: string) => void, onAnswered?: (text: string) => void, own = false,
  tool?: { id: string; value?: unknown; refused: (why: string) => Promise<string> },
): Promise<string> {
  const id = tool?.id ?? words.trim().split(/\s+/)[0] ?? ''
  const typed = tool === undefined ? words.trim().slice(id.length).trim() : words
  const refused = async (why: string, text: string) => {
    if (tool !== undefined) return tool.refused(text)
    await log($, { event: 'command-refused', verb: 'answer', why, id: /^(BL-\d+|P0\.\d+)$/.test(id) ? id : null })
    const shown = say($, 'shown', refusedReply('answer', text))
    onRefused?.(shown)
    return shown
  }
  const loop = await load($)
  if (loop === null || (!loop.armed && loop.halted === null)) return refused('no-run', 'no run is armed or halted here')
  let held: Backlog | null
  try {
    held = await backlogFor($, loop)
  } catch (error) {
    return refused('backlog', `the backlog could not be read (${errorText(error)})`)
  }
  const item = held?.items.find(each => each.id === id)
  // The tool's id is the session's text, kept in its `change-refused` line: one not id-shaped is not named there or in
  // the reply, as the typed route logs only an id-shaped one (Phase 18 fix turn Q; DECISIONS 726 (B)).
  const named = id === '' ? '(none named)' : tool !== undefined && !/^(BL-\d+|P0\.\d+)$/.test(id) ? '(the id given is not an item id)' : id
  if (held === null || item === undefined) return refused('unknown-id', `no item ${named} in the backlog of ${nameOf(loop)}`)
  // A credential's or a qa item's Done or Skip through the tool (DECISIONS 622 (2), 623 (2); 531, 545, 548): its answer is
  // the call's `value`, done or skip, and its `words` the operator's words that asked for it, which its via names; no
  // words, no answer; any other value is refused in words that never name it, so a key's own value is in no reply and no
  // record.
  const asked = tool !== undefined && (item.kind === 'credential' || item.kind === 'qa')
  if (asked) {
    const what = `${item.id} is ${item.kind === 'qa' ? 'a qa item' : 'a credential'}`
    if (words.trim() === '') return refused('kind', `${what}: its Done or Skip through ATE's tool needs the operator's words that asked for it`)
    const word = typeof tool?.value === 'string' ? tool.value.trim().toLowerCase() : ''
    if (word !== 'done' && word !== 'skip') {
      return refused('kind', `${what}: its answer through ATE's tool is done or skip${item.kind === 'qa' ? '' : ", and a key's own value goes into the operator's own environment or secret store, never into ATE"}`)
    }
  }
  const checked = answerChecks(item, asked ? String(tool?.value) : typed, own)
  if ('why' in checked) return refused(checked.why, checked.text)
  if (asked) via = actVia(words)
  const holds = onAnswered === undefined ? null : await pressHeld($, loop, held.items)
  // The footer names the words of an answer in the operator's own words: the tool's, and a choice's Type to explain's.
  const who = tool !== undefined ? 'you asked' : own && item.kind === 'choice' ? 'you' : undefined
  // The DECISIONS row's act: the tool's, or the box's (its field or its press, which names no typed verb; DECISIONS 623
  // (4)).
  const act = tool !== undefined ? `${CHANGE_TOOL} answer ${item.id}` : `answer ${item.id}`
  const done = await answerStep($, loop, held, item, checked.answer, 'command', via, act, who)
  if ('failed' in done) return refused('unwritten', `the backlog could not be written (${done.failed})`)
  // An item the step read answered already is refused as above, with that read's date (L-177); one gone from that read,
  // as an unknown id (V10-661).
  if ('late' in done) return refused(done.late.refusal.why, done.late.refusal.text)
  // What the answer frees goes at once (`answerKick`), but for an answer in the operator's own words in an armed run (`who`;
  // S10ad-2a, docs/SPEC.md L-219), whose step waits the footer's minute (`startHold`).
  const now = await load($)
  // Its record and the footer's [ Undo ] are written with it (S10ad-2b; docs/SPEC.md L-220).
  const option = (item.options ?? []).includes(checked.answer) || asked
  const hold = who === undefined || now === null || !now.armed ? null : await startHold($, now, item.id, done, via, checked.answer, who, option)
  const starts = hold?.step ?? null
  const { ended, kickedAt } = starts === null ? await answerKick($, done.unparked, via) : { ended: null, kickedAt: null }
  // The sign-off in the box (DECISIONS 693 (3), 542): an answer there that completes the run gives the session one prompt
  // saying so, as the run's last act. The tool's reply says it already; a message's line is `answeredLine`'s.
  if (tool === undefined && ended?.complete === true) await barredSend($, { prompt: `ATE: ${item.id} answered in the box. ${await standingLine($)}${COMPLETE_LINE}.` }, 'complete-line')
  // The notice in the answer's own words: the press's or the field's toast, and the reply, which the tool's call gets.
  const follow = done.followUp !== null && done.follows.length > 0 ? { phases: done.follows, used: done.followUp.used, chosen: done.followUp.chosen } : null
  if (onAnswered !== undefined && holds !== null) onAnswered(await pressShown($, loop, item.id, checked.answer, holds, kickedAt, follow, starts === null ? undefined : starts, hold?.undo === true))
  const runs = done.next ?? starts?.next ?? ended?.next ?? null
  const opened = done.followUp !== null ? `Follow-up ${done.followUp.id} opened` : null
  const next = starts !== null ? `${opened === null ? '' : `${opened}. `}${runs !== null ? `Phase ${runs} starts after the footer's minute` : starts.complete && starts.recheck ? "The final re-check runs after the footer's minute, and the run completes on its PASS"
    : `${starts.complete ? 'The run completes' : 'The run goes on'} after the footer's minute`}`
    : opened !== null ? opened
    // A halt the answer's own end stored (its kick's start unrecorded, O6) is named before the phase its step read.
    : ended?.halted != null ? `The run halts: ${ended.halted}`
    // A pause stands under the answer (DECISIONS 697 (2), 547): only Clear halt, a typed `resume` and the `resume` act lift it.
    : now !== null && now.halted !== null && now.haltBy === 'pause' ? 'The run stays paused: resume lifts it'
    : runs !== null ? `Phase ${runs} runs next`
      : ended?.complete === true ? 'The run is complete'
        : ended?.waiting != null ? ended.waiting : 'The run goes on'
  const notice = follow === null ? '' : ` ${followSentence(follow.phases, follow.used, follow.chosen)}`
  // The tool's reply to an answer that completes the run at once names the changes that stand uncommitted after its
  // sentence, as the run's complete line does (`standingLine`; DECISIONS 751 (C) (1)); with none, the reply is as it was.
  // The box's press shows its own toast, and its prompt above names them.
  const standing = tool !== undefined && ended?.complete === true ? (await standingLine($)).trimEnd() : ''
  // Where the footer shows the answer's [ Undo ] (S10ad-2b; docs/SPEC.md L-220), the reply names it: until a held step
  // goes, or within the footer's minute; never once the answer completed the run at once, which disarms it, so the Undo is
  // refused (DECISIONS 655 (2)).
  const said = hold?.undo !== true || ended?.complete === true ? `${next}.` : starts !== null ? `${next}${undoTail(true)}.` : `${next}. The footer's Undo takes the answer back within the minute.`
  return say($, 'shown', reply(`ATE · ${item.id} answered "${checked.answer}"`, `${said}${standing === '' ? '' : ` ${standing}`}${notice}`))
}

// A main turn's end that is the setup skill's (design note 3, section D): where the skill made no rows call, the work
// follows with the fixed rows alone.
async function setupTurnEnded($: EngineInterface, turnId: string) {
  const held = await read($, setupTurn)
  if (held === null || held.turn !== turnId) return
  await update($, setupTurn, () => null)
  const state = await loadSetup($)
  if (state === null || state.id !== held.id || state.stage !== 'draft' || state.session !== (await $.session.id())) return
  await rowsJudged($, state, [])
}

// ---- The work at once (design note 3, sections F and G; Phase 17 slice C, DECISIONS 532) ----

// git's pathspecs read as plain paths, and the first line of what a failed git said.
const LITERAL = { env: { GIT_LITERAL_PATHSPECS: '1' } }
const firstLine = (out: GitOut) => redact(out.stderr.split('\n').map(line => line.trim()).find(line => line !== '') ?? `exit ${out.exitCode}`).slice(0, 200)
const reason = (error: unknown) => redact(error instanceof Error ? error.message : String(error)).slice(0, 300)

// One run of setup's helper (host/setup-files.mjs): one answer line per input line, or it throws.
async function helperRun($: EngineInterface, node: string, args: string[], input: string[]): Promise<Record<string, unknown>[]> {
  if (input.length === 0) return []
  const out = await $.process.run([node, `${slashed($.plugin.root)}/host/setup-files.mjs`, ...args], { stdin: `${input.join('\n')}\n`, timeoutMs: 600_000 })
  const lines = out.stdout.split('\n').filter(line => line.trim() !== '').map(line => JSON.parse(line) as Record<string, unknown>)
  if (lines.length !== input.length) throw new Error(`setup's helper answered ${lines.length} of ${input.length} (${redact(out.stderr.split('\n')[0] ?? '') || `exit ${out.exitCode}`})`)
  return lines
}

// `MANIFEST.json`, written last, then the registration (C16): `archives:<root>` gains the backup, or renews its hash.
async function keepArchive($: EngineInterface, root: string, id: string, manifest: Record<string, unknown>) {
  const dir = `${root}/.pre-ate-archive/${id}`
  const text = manifestOf(manifest)
  await $.fs.write(`${dir}/MANIFEST.json`, text)
  const key = archivesKey(root)
  const registry = ((await keyedRead($, key)) ?? []) as ArchiveEntry[]
  const createdAt = registry.find(entry => entry.id === id)?.createdAt ?? (await $.clock.now())
  await keyedSet($, key, [...registry.filter(entry => entry.id !== id), { id, path: dir, createdAt, manifestSha256: sha256Text(text) }])
}
async function renewArchive($: EngineInterface, root: string, id: string, change: Record<string, unknown>) {
  const held = objectOf(JSON.parse(await $.fs.read(`${root}/.pre-ate-archive/${id}/MANIFEST.json`)))
  await keepArchive($, root, id, { ...held, ...change })
}

// Expiry (design note 3, section H; C16), at every /ate setup scan and inside every arm: each registered backup whose
// 30 days are up is removed by the helper's `rmtree`, dropped from the registry and logged `archive-expired`. One whose
// path is not exactly `<root>/.pre-ate-archive/<its id>`, whose folder is a link, or whose MANIFEST.json no longer hashes
// to what was registered is kept, and `archive-kept` says why. A folder the registry does not name is never touched,
// the pre-install folder included. An error logs `archive-expire-failed` and stops nothing.
async function expireArchives($: EngineInterface, root: string) {
  const key = archivesKey(root)
  try {
    const due = expired(((await keyedRead($, key)) ?? []) as ArchiveEntry[], await $.clock.now())
    let node: string | null = null
    const gone: string[] = []
    for (const entry of due) {
      const which = { id: entry.id, path: entry.path }
      try {
        const kept = (why: string) => log($, { event: 'archive-kept', ...which, why })
        if (!ARCHIVE_ID.test(entry.id) || entry.path !== `${root}/.pre-ate-archive/${entry.id}`) {
          await kept('path')
          continue
        }
        // A backup whose folder is gone is dropped from the registry, once (DECISIONS, 2026-10-17); nothing on disk is touched.
        if (!(await $.fs.exists(entry.path))) {
          gone.push(entry.id)
          await log($, { event: 'archive-forgotten', ...which })
          continue
        }
        // The folder a link, or a folder on its way one (`.pre-ate-archive` a junction; the controller's fix, 2026-10-17):
        // the path must land where it is written below where the root lands (`ownFile`).
        if ((await $.fs.stat(entry.path)).isLink || !ownFile(root, await landsAt($, root), entry.path, await landsAt($, entry.path), platformOf(root))) {
          await kept('link')
          continue
        }
        if (sha256Text(await $.fs.read(`${entry.path}/MANIFEST.json`)) !== entry.manifestSha256) {
          await kept('manifest')
          continue
        }
        node ??= await nodeFor($, [root])
        const [line] = await helperRun($, node, ['rmtree'], [entry.path])
        if (line?.removed !== true) throw new Error(String(line?.error ?? 'no answer'))
        gone.push(entry.id)
        await log($, { event: 'archive-expired', ...which, files: line.files })
      } catch (error) {
        await log($, { event: 'archive-expire-failed', ...which, why: reason(error) })
      }
    }
    if (gone.length > 0) await keyedSet($, key, (((await keyedRead($, key)) ?? []) as ArchiveEntry[]).filter(entry => !gone.includes(entry.id)))
  } catch (error) {
    await log($, { event: 'archive-expire-failed', why: reason(error) }).catch(() => undefined)
  }
}

// The clean's plan from the files as they stand (null: absent), with the texts it was made from; a settings file that is
// not JSON throws.
async function planNow($: EngineInterface, root: string, rows: SetupRow[]): Promise<{ plan: CleanStep[]; texts: Record<string, string | null> }> {
  const reads = [LOCAL_FILE, '.gitignore', ...rows.filter(row => row.kind === 'key').map(row => row.file ?? ''),
    ...rows.filter(row => (row.kind === 'file' || row.kind === 'judgement') && row.action === 'rewrite').map(row => row.path ?? '')]
  const texts: Record<string, string | null> = {}
  for (const path of reads) texts[path] = (await $.fs.exists(`${root}/${path}`)) ? await $.fs.read(`${root}/${path}`) : null
  return { plan: cleanPlan(rows, texts, root), texts }
}

// The commit (G.6): the clean's tracked paths and `.gitignore`, under the operator's identity with signing off (the
// host runs git with repo hooks off); its sha, null where no tracked file changed, or git's first error line.
async function commitNow($: EngineInterface, root: string, work: SetupWork): Promise<{ sha: string | null; error: string | null }> {
  if (work.commit.paths.length === 0) return { sha: null, error: null }
  const add = await gitAt($, root, ['add', '-A', '--', ...work.commit.paths], LITERAL)
  if (add.exitCode !== 0) return { sha: null, error: firstLine(add) }
  const made = await gitAt($, root, ['-c', 'commit.gpgsign=false', 'commit', '-m', 'ATE setup', '-m', work.commit.body.join('\n'), '--', ...work.commit.paths], LITERAL)
  if (made.exitCode !== 0) return { sha: null, error: firstLine(made) }
  const head = await gitAt($, root, ['rev-parse', 'HEAD'])
  return { sha: head.exitCode === 0 ? head.stdout.trim() : null, error: null }
}

// The restore (G's failure path): every verified copy back in its place, every file setup created removed; the paths
// not back, from the root.
async function putBack($: EngineInterface, root: string, node: string | null, work: SetupWork): Promise<string[]> {
  const short = (path: string) => (path.startsWith(`${root}/`) ? path.slice(root.length + 1) : path)
  const all = [...work.restore.map(each => short(each.to)), ...work.created.map(short)]
  const helper = node ?? (await nodeFor($, [root]).catch(() => null))
  if (helper === null) return all
  const lines = await helperRun($, helper, ['restore'], [...work.restore.map(each => JSON.stringify(each)), ...work.created.map(remove => JSON.stringify({ remove }))]).catch(() => null)
  if (lines === null) return all
  return all.filter((_, at) => {
    const line = lines[at]
    const each = work.restore[at]
    return each !== undefined ? line?.sha256 !== each.from.split('/').pop() : line?.error !== undefined
  })
}

// What a setup's reply ends with (DECISIONS 532, 544, 536, 727 (B) (1)): the undo, the question what to build, and the one
// word on bypass mode. `SETUP_ASK` is its part after the undo, for a reply whose backup is gone (Phase 22, carried 6 F3).
const SETUP_ASK = 'What do you want to build? Say it in your own words, or type /ate plan. A run needs bypass mode; planning and refine work in any session.'
const SETUP_NEXT = `/ate setup undo puts it all back. ${SETUP_ASK}`

// The work started by `rowsJudged`'s timer: its reply, or its failure's, goes to the transcript (no hook's caller waits on
// it). A throw may follow a write, so it says where to look, as a failed `/ate setup` does (L2-48-2).
async function setupDue($: EngineInterface, id: string) {
  try {
    $.ui.log(logLine(await setupNow($, id)))
  } catch (error) {
    await log($, { event: 'setup-failed', id, step: 'work', why: reason(error) }).catch(() => undefined)
    $.ui.log(logLine(reply('ATE · /ate setup failed', `${reason(error)}. It may have stopped part-way: /ate status shows where the run stands, ` +
      'and the newest .pre-ate-archive/<id>/RESTORE.md says how to put its files back by hand.')))
  }
}

// The rows judged in this session (section F): the six refusals again, then every row hashed again (`rehashOf`): a row
// whose file or setting changed while the skill read it is left out alone, and named in the reply; then the work. A
// refusal here changes nothing.
async function setupNow($: EngineInterface, id: string): Promise<string> {
  const refused = async (why: string, text: string) => {
    await log($, { event: 'command-refused', verb: 'setup', why })
    return refusedReply('setup', text)
  }
  const root = slashed(await $.session.root())
  const state = await loadSetup($)
  if (state === null || state.id !== id || state.stage !== 'judged' || state.session !== (await $.session.id())) {
    return refused('scan', 'the scan changed before its work began; type /ate setup again')
  }
  const { facts, node } = await setupFacts($, root)
  const refusal = setupRefusals(facts)
  if (refusal !== null || node === null) return refused(refusal?.why ?? 'node', refusal?.text ?? 'Node was not found on PATH; install Node.js 22 or newer')
  const all = orderedRows(state.fixed, state.rows ?? [])
  const hashed = await hashFiles($, node, root, hashedFiles(all))
  const again = rehashOf(all, await setupSettings($), hashed)
  const changed = all.filter((row, at) => again[at] !== row.sha256).map(row => row.what)
  if (changed.length > 0) await log($, { event: 'setup-rows-changed', id, rows: changed })
  const { kept, left } = unchangedRows(all, again)
  return setupWork($, root, node, state, kept, hashed, left)
}

// The work (section G), each step logged `setup-step` and a failure `setup-failed`: the folder, the copies under neutral
// names (with each tracked file's HEAD version and its pre-install copy), the byte check, RESTORE.md, the clean, the
// commit, MANIFEST.json and the registration, the reply. `changed` names the rows left out by the re-hash.
async function setupWork(
  $: EngineInterface, root: string, node: string, state: SetupState, rows: SetupRow[], hashed: Record<string, { sha256?: string; error?: string }>,
  changed: string[] = [],
): Promise<string> {
  const now = await $.clock.now()
  const id = scanId(now)
  const [dir, key] = [`${root}/.pre-ate-archive/${id}`, setupKey(await $.session.root())]
  const store = `${dir}/files`
  const step = (name: string, more: Record<string, unknown> = {}) => log($, { event: 'setup-step', id: state.id, archive: id, step: name, ...more })
  const failed = (name: string, why: string) => log($, { event: 'setup-failed', id: state.id, archive: id, step: name, why: redact(why) })
  const version = (await addonNow($)).version
  const copies: Record<string, { size: number; sha256: string }> = {}
  const heads: Record<string, string> = {}
  const pre: Record<string, string> = {}
  const manifest = (outcome: string, commit: string | null) => ({
    ate: version, createdAt: new Date(now).toISOString(), root,
    scan: { id: state.id, session: state.session },
    commit, outcome, entries: manifestEntries(rows, copies, heads, pre),
  })
  // Before the clean nothing in the project has changed: a failure stops there, and the folder is kept and registered.
  const stopped = async (name: string, why: string, text: string) => {
    await failed(name, why)
    await keepArchive($, root, id, manifest('stopped', null)).catch(noted($, 'setup could not register its backup'))
    return reply('ATE · setup stopped', `${text}; nothing was changed.`)
  }
  const left = changed.length === 0 ? '' : ` Left out, as a file or setting changed while the skill read it: ${named(changed)}.`
  // Nothing left to change after a setup done here before (review QA-1): no backup and no commit, and the done record
  // goes back to that setup's work, so one /ate setup undo still puts the files back as they were before it.
  const prior = state.earlier ?? []
  const last = prior[prior.length - 1]
  if (last !== undefined) {
    const ahead = await planNow($, root, rows).catch(() => null)
    if (ahead !== null && ahead.plan.every(each => each.step !== 'remove' && ahead.texts[each.path] === each.text)) {
      await keyedSet($, key, redactRecord<SetupState>({ ...state, stage: 'done', work: last, earlier: prior.slice(0, -1) }))
      await step('unchanged', { archive: last.archive })
      // The backup is named only while the registry holds it (Phase 22, carried 6 F3): this scan's expiry may have removed it.
      const held = (((await keyedRead($, archivesKey(root))) ?? []) as ArchiveEntry[]).some(each => each.id === last.archive)
      const before = held ? `its backup .pre-ate-archive/${last.archive}/.${left} ${SETUP_NEXT}`
        : `but its backup expired after 30 days, so /ate setup undo cannot put it back.${left} ${SETUP_ASK}`
      return reply('ATE · setup done', `nothing needed changing, so no backup and no commit were made; the setup done before stands, ${before}`)
    }
  }
  // 1. The folder, made by the first copy.
  await step('folder')
  // 2. The copies, each checked against the re-hash taken as the work began.
  const paths = copiedPaths(rows)
  let tracked: string[] = []
  const preInstall: string[] = []
  try {
    const listed = paths.length === 0 ? null : await gitAt($, root, ['ls-files', '-z', '--', ...paths], LITERAL)
    if (listed !== null && listed.exitCode !== 0) throw new Error(`git could not list the tracked files (${firstLine(listed)})`)
    const known = (listed?.stdout ?? '').split('\0').filter(path => path !== '').map(path => path.toLowerCase())
    tracked = paths.filter(path => known.includes(path.toLowerCase()))
    for (const [at, line] of (await helperRun($, node, ['copy', store], paths.map(path => `${root}/${path}`))).entries()) {
      const path = paths[at] ?? ''
      if (typeof line.sha256 !== 'string') throw new Error(`${path}: ${String(line.error ?? 'no copy')}`)
      if (line.sha256 !== hashed[path]?.sha256) return stopped('verify', `the copy of ${path} does not match`, `the copy of ${path} does not match`)
      copies[path] = { size: Number(line.size), sha256: line.sha256 }
    }
    for (const [at, line] of (await helperRun($, node, ['head', root, store], tracked)).entries()) {
      if (typeof line.sha256 !== 'string') throw new Error(`${tracked[at] ?? ''}: ${String(line.error ?? 'no HEAD copy')}`)
      heads[tracked[at] ?? ''] = line.sha256
    }
    for (const path of paths) if (await $.fs.exists(`${root}/.pre-ate-archive/pre-install/${path}`)) preInstall.push(path)
    for (const [at, line] of (await helperRun($, node, ['copy', store], preInstall.map(path => `${root}/.pre-ate-archive/pre-install/${path}`))).entries()) {
      if (typeof line.sha256 !== 'string') throw new Error(`.pre-ate-archive/pre-install/${preInstall[at] ?? ''}: ${String(line.error ?? 'no copy')}`)
      pre[preInstall[at] ?? ''] = line.sha256
    }
  } catch (error) {
    return stopped('copies', reason(error), `a file could not be copied (${reason(error)})`)
  }
  await step('copies', { files: paths.length, heads: tracked.length, preInstall: preInstall.length })
  await archiveIgnored($, root).catch(noted($, "setup's backup folder could not get its .gitignore"))
  // 3. The byte check: every copy read again under its own name.
  const names = [...new Set([...Object.values(copies).map(copy => copy.sha256), ...Object.values(heads), ...Object.values(pre)])]
  const whose = (sha: string) =>
    [...Object.entries(copies).map(([path, copy]) => [path, copy.sha256]), ...Object.entries(heads), ...Object.entries(pre)].find(([, each]) => each === sha)?.[0] ?? sha
  const again = await helperRun($, node, ['hash'], names.map(name => `${store}/${name}`)).catch((error: unknown) => reason(error))
  if (typeof again === 'string') return stopped('verify', again, `the copies could not be checked (${again})`)
  const bad = names.find((name, at) => again[at]?.sha256 !== name)
  if (bad !== undefined) return stopped('verify', `the copy of ${whose(bad)} does not match`, `the copy of ${whose(bad)} does not match`)
  await step('verify', { files: names.length })
  // The clean's plan, from the texts as they stand (the re-hash and the byte check proved them the rows'): a
  // settings file that is not JSON stops here, before anything changes.
  let plan: CleanStep[]
  try {
    plan = (await planNow($, root, rows)).plan
  } catch (error) {
    return stopped('clean', reason(error), `the clean could not be planned (${reason(error)})`)
  }
  const created = plan.filter(each => each.created).map(each => each.path)
  // 4. RESTORE.md, for the operator's own terminal.
  try {
    await $.fs.write(`${dir}/RESTORE.md`, restoreText(id, [...paths.map(path => ({ path, file: copies[path]?.sha256 ?? null })), ...created.map(path => ({ path, file: null }))]))
  } catch (error) {
    return stopped('restore-notes', reason(error), `RESTORE.md could not be written (${reason(error)})`)
  }
  await step('restore-notes')
  // 5. The clean, in the plan's order; a failure inside it puts the originals back from the verified copies.
  const known = tracked.map(path => path.toLowerCase())
  const work: SetupWork = {
    archive: id, changed: plan.map(each => each.path), sha: null,
    commit: { paths: plan.map(each => each.path).filter(path => path === '.gitignore' || known.includes(path.toLowerCase())), body: commitBody(rows, id) },
    restore: paths.map(path => ({ from: `${store}/${copies[path]?.sha256 ?? ''}`, to: `${root}/${path}` })), created: created.map(path => `${root}/${path}`),
  }
  try {
    for (const each of plan) {
      if (each.step !== 'remove') {
        await $.fs.write(`${root}/${each.path}`, each.text ?? '')
        continue
      }
      const [line] = await helperRun($, node, ['remove'], [`${root}/${each.path}`])
      if (line?.removed !== true) throw new Error(`${each.path}: ${String(line?.error ?? 'not removed')}`)
    }
  } catch (error) {
    const why = reason(error)
    await failed('clean', why)
    const missed = await putBack($, root, node, work)
    if (missed.length === 0) {
      await keepArchive($, root, id, manifest('restored', null)).catch(noted($, 'setup could not register its backup'))
      return reply('ATE · setup stopped at the clean', `${why}; nothing is committed; the originals are back.`)
    }
    await keepArchive($, root, id, manifest('restore-failed', null)).catch(noted($, 'setup could not register its backup'))
    await keyedSet($, key, redactRecord<SetupState>({ ...state, stage: 'restore-failed', work }))
    return reply('ATE · setup stopped at the clean', `${why}; nothing is committed, and these are not back: ${named(missed)}; ` +
      `.pre-ate-archive/${id}/RESTORE.md says how to put them back by hand, and /ate setup tries again first.`)
  }
  const removed = plan.filter(each => each.step === 'remove').length
  await step('clean', { removed, rewrote: plan.length - removed })
  // 6. The commit; a failed one leaves the clean, and the next /ate setup retries it.
  const landed = await commitNow($, root, work)
  if (landed.error !== null) {
    await failed('commit', landed.error)
    await keepArchive($, root, id, manifest('commit-failed', null)).catch(noted($, 'setup could not register its backup'))
    await keyedSet($, key, redactRecord<SetupState>({ ...state, stage: 'commit-failed', work }))
    return reply('ATE · setup cleaned, but the commit failed', `${landed.error}; the clean stays and its copies are in .pre-ate-archive/${id}/. Type /ate setup to retry the commit.`)
  }
  await step('commit', { sha: landed.sha })
  // 7. MANIFEST.json, last, and the registration.
  await keepArchive($, root, id, manifest('done', landed.sha)).catch(noted($, 'setup could not register its backup'))
  await step('manifest')
  // 8. The reply; the stage keeps the rows.
  await keyedSet($, key, redactRecord<SetupState>({ ...state, stage: 'done', work: { ...work, sha: landed.sha } }))
  await step('done')
  const offs = rows.filter(row => row.kind === 'plugin').length
  const excluded = rows.filter(row => row.action === 'exclude').length
  const commit = landed.sha === null ? 'no commit (no tracked file changed)' : `commit ${landed.sha.slice(0, 7)} "ATE setup"`
  return reply('ATE · setup done', `${counted(paths.length, 'file')} archived in .pre-ate-archive/${id}/ (every copy verified); removed ${removed}, rewrote ${plan.length - removed}, ` +
    `switched off ${offs}, excluded ${excluded}; ${commit}.${left} ${SETUP_NEXT}`)
}

// The next /ate setup after a failed commit retries it first (section G), the clean's paths ATE's own meanwhile.
async function commitAgain($: EngineInterface, root: string, state: SetupState, work: SetupWork): Promise<string> {
  const landed = await commitNow($, root, work)
  if (landed.error !== null) {
    await log($, { event: 'setup-failed', id: state.id, archive: work.archive, step: 'commit', why: landed.error, again: true })
    return reply("ATE · setup's commit failed again", `${landed.error}; the clean stays; type /ate setup to retry it.`)
  }
  await log($, { event: 'setup-step', id: state.id, archive: work.archive, step: 'commit', sha: landed.sha, again: true })
  await renewArchive($, root, work.archive, { commit: landed.sha, outcome: 'done' }).catch(noted($, 'setup could not renew its backup\'s manifest'))
  await keyedSet($, setupKey(await $.session.root()), redactRecord<SetupState>({ ...state, stage: 'done', work: { ...work, sha: landed.sha } }))
  const commit = landed.sha === null ? 'no commit (no tracked file changed)' : `commit ${landed.sha.slice(0, 7)} "ATE setup"`
  return reply("ATE · setup's commit landed on the retry", `${commit}; the backup is .pre-ate-archive/${work.archive}/. ${SETUP_NEXT}`)
}

// The next /ate setup after a failed restore repeats it before it scans (section G): null once every file is back.
async function restoreAgain($: EngineInterface, root: string, state: SetupState, work: SetupWork): Promise<string | null> {
  const missed = await putBack($, root, null, work)
  if (missed.length > 0) {
    await log($, { event: 'setup-failed', id: state.id, archive: work.archive, step: 'restore', why: `not back: ${named(missed)}`, again: true })
    return reply("ATE · setup's restore failed again", `these are not back: ${named(missed)}; .pre-ate-archive/${work.archive}/RESTORE.md says how to put them back by hand.`)
  }
  await log($, { event: 'setup-step', id: state.id, archive: work.archive, step: 'restore', again: true })
  await renewArchive($, root, work.archive, { outcome: 'restored' }).catch(noted($, 'setup could not renew its backup\'s manifest'))
  const { work: _done, ...rest } = state
  await keyedSet($, setupKey(await $.session.root()), redactRecord<SetupState>({ ...rest, stage: 'stopped' }))
  return null
}

// `/ate setup undo` and ATE's tool's `setup-undo` (DECISIONS 574, 652), each fenced by its caller: every setup done here
// and not yet undone (review QA-1), each backup still registered and its MANIFEST.json as registered, is put back from
// the verified copies, newest first, a run armed here disarmed first; where a setup committed, the files put back are
// committed as `ATE setup undo`. A path not back is
// named with RESTORE.md, and nothing is committed; the off mark, written before the first file is put back, stays.
async function setupUndo($: EngineInterface, via: string): Promise<string> {
  const refused = async (why: string, text: string) => {
    await log($, { event: 'command-refused', verb: 'setup undo', why })
    return refusedReply('setup undo', text)
  }
  const root = slashed(await $.session.root())
  const state = await loadSetup($)
  const work = state?.stage === 'done' ? state.work : undefined
  if (state === null || work === undefined) return refused('none', 'no setup is done here to undo')
  // Every setup done here and not yet undone, newest first (review QA-1): the project goes back as it was before the
  // earliest. Each backup is checked before anything changes.
  const works = notUndone(state).reverse()
  const registered = ((await keyedRead($, archivesKey(root))) ?? []) as ArchiveEntry[]
  for (const each of works) {
    const backup = `.pre-ate-archive/${each.archive}/`
    const entry = registered.find(held => held.id === each.archive)
    const manifest = entry === undefined ? null : await $.fs.read(`${root}/${backup}MANIFEST.json`).catch(() => null)
    if (manifest === null || sha256Text(manifest) !== entry?.manifestSha256) return refused('backup', `its backup ${backup} is gone or changed`)
  }
  // The files as they stand, each one the undo writes over or removes, kept first in a backup of their own (DECISIONS
  // 656), so an edit made after setup is never lost; one that cannot be made stops the undo before anything changes.
  const made = await undoBackup($, root, works).then(id => ({ id }), (error: unknown) => ({ why: reason(error) }))
  if ('why' in made) return refused('backup-now', `the files as they stand could not be backed up first (${made.why})`)
  const kept = made.id
  await archiveIgnored($, root).catch(noted($, "the backup folder could not get its .gitignore"))
  // The off mark next (DECISIONS 574, 660 (2)), before a file is put back: one that cannot be written stops the undo, so a
  // setup is never undone with ATE on again at the next session's start. From here ATE is off, in this session too.
  const marked = await $.fs.write(`${root}/${OFF_MARK}`, `${OFF_LINE}\n`).then(() => null, (error: unknown) => reason(error))
  if (marked !== null) return refused('off-mark', `the off mark ${OFF_MARK} could not be written (${marked}), so ATE would be on again in the next session; the files as they stand are kept in .pre-ate-archive/${kept}`)
  offHere = true
  await redraw($).catch(noted($, "the status line could not say that ATE is off"))
  if ((await load($))?.armed === true) await disarmCommand($, 'setup-undo')
  for (const each of works) {
    const missed = await putBack($, root, null, each)
    if (missed.length > 0) {
      await log($, { event: 'setup-failed', id: state.id, archive: each.archive, step: 'undo', why: `not back: ${named(missed)}` })
      return reply('ATE · setup undo stopped', `these are not back: ${named(missed)}; nothing is committed; .pre-ate-archive/${each.archive}/RESTORE.md says how to put them back by hand. ` +
        `ATE is off here; /ate setup undo tries again.`)
    }
  }
  // One commit over every path a setup committed.
  const paths = [...new Set(works.filter(each => each.sha !== null).flatMap(each => each.commit.paths))]
  const landed = paths.length === 0 ? { sha: null, error: null } : await undoCommit($, root, paths)
  for (const each of works) await renewArchive($, root, each.archive, { outcome: 'undone' }).catch(noted($, 'setup could not renew its backup\'s manifest'))
  const { earlier: _undone, ...rest } = state
  await keyedSet($, setupKey(await $.session.root()), redactRecord<SetupState>({ ...rest, stage: 'undone' }))
  const earliest = works[works.length - 1] ?? work
  await log($, { event: 'setup-undo', archive: earliest.archive, sha: landed.sha, via, ...(works.length > 1 ? { archives: works.map(each => each.archive) } : {}) })
  const commit = landed.error !== null ? `the files are back, but the commit failed (${landed.error}); commit them by hand`
    : landed.sha === null ? 'no commit (setup made none)' : `commit ${landed.sha.slice(0, 7)} "ATE setup undo"`
  // A `.gitignore` setup wrote is back without ATE's lines (review A-2-1): the event log is said to be no longer ignored;
  // one put back still holding them (as it stood before setup; validator 108's finding 2) is said to keep ignoring ATE's files,
  // or, holding some of them, which (`stillIgnored`).
  const files = [...new Set(works.flatMap(each => [...each.restore.map(one => one.to), ...each.created]))]
  const restored = files.includes(`${root}/.gitignore`)
  const held = restored ? ignoreLinesIn(await $.fs.read(`${root}/.gitignore`).catch(() => null)) : []
  const ignore = !restored ? '' : held.length > 0 ? ` ${stillIgnored(held)}` : ` ${EVENTS_UNIGNORED}`
  const backups = works.map(each => `.pre-ate-archive/${each.archive}/`).join(', then ')
  return reply('ATE · setup undone', `${files.length} files put back as they were before setup, from ${backups}; ${commit}; ` +
    `the files as they stood are kept in .pre-ate-archive/${kept}/.${ignore} /ate setup sets ATE up again.`)
}

// `.pre-ate-archive/` keeps itself out of git (review A-2-1): its own `.gitignore` holds `*`, written at setup's backup
// and at the undo's where it holds anything else, so its copies (of untracked settings files among them) stay ignored
// once an undo puts the root's `.gitignore` back without ATE's lines. A throw is the caller's to note; the backup stands.
const ARCHIVE_IGNORE = '*\n'
const EVENTS_UNIGNORED = ".gitignore is back without ATE's lines, so git no longer ignores ATE's event logs, ate.events*.jsonl: delete them, or ignore them by hand."
const EVENTS_STILL_IGNORED = ".gitignore still holds ATE's ignore lines, as it did before this setup, so git still ignores ATE's files there; take them out by hand if they should go."
// A `.gitignore` put back holding some of ATE's ignore lines (Phase 22, V2-A): the ones it holds and the ones it lacks, and
// what git then does not ignore (`.ate/` with no `.ate/*`, the event logs with no `ate.events*.jsonl`); all of them, the
// words above.
function stillIgnored(held: string[]): string {
  if (held.length === IGNORE_LINES.length) return EVENTS_STILL_IGNORED
  const loose = [...(held.includes('.ate/*') ? [] : ['.ate/']), ...(held.includes('ate.events*.jsonl') ? [] : ['ate.events*.jsonl'])]
  return `.gitignore still holds ${held.join(', ')} of ATE's ignore lines, as it did before this setup, but not ${IGNORE_LINES.filter(line => !held.includes(line)).join(', ')}` +
    (loose.length === 0 ? '' : `, so git does not ignore ${loose.join(' or ')} there (git add -A would commit ${loose.length === 1 ? 'it' : 'them'})`) +
    '; add the missing lines or take the rest out by hand, as they should be.'
}
async function archiveIgnored($: EngineInterface, root: string): Promise<void> {
  const path = `${root}/.pre-ate-archive/.gitignore`
  if ((await $.fs.exists(path)) && (await $.fs.read(path)) === ARCHIVE_IGNORE) return
  await $.fs.write(path, ARCHIVE_IGNORE)
}

// The off mark taken away by `/ate setup`: ATE is on in this session at once, and the mark is removed by setup's own
// helper, as the undo removes a file; a throw is the caller's to note, and the next session's start reads the mark again.
async function offCleared($: EngineInterface, root: string) {
  offHere = false
  const path = `${root}/${OFF_MARK}`
  if (!(await $.fs.exists(path))) return
  const lines = await helperRun($, await nodeFor($, [root]), ['restore'], [JSON.stringify({ remove: path })])
  if (lines[0]?.error !== undefined) throw new Error(String(lines[0].error))
}

// The undo's own backup (DECISIONS 656), made as setup's is: every path the undo writes over or removes that stands now,
// copied under its hash by the helper, each copy read again, then MANIFEST.json and the registration. Its id, or a throw.
// `works` are the setups the undo puts back, newest first: each path once.
async function undoBackup($: EngineInterface, root: string, works: SetupWork[]): Promise<string> {
  const now = await $.clock.now()
  const id = scanId(now)
  const dir = `${root}/.pre-ate-archive/${id}`
  if (await $.fs.exists(dir)) throw new Error(`.pre-ate-archive/${id}/ stands already; try again in a second`)
  const short = (path: string) => (path.startsWith(`${root}/`) ? path.slice(root.length + 1) : path)
  const standing: string[] = []
  const paths = [...new Set(works.flatMap(work => [...work.restore.map(each => each.to), ...work.created]))]
  for (const path of paths) if (await $.fs.exists(path)) standing.push(path)
  const node = await nodeFor($, [root])
  const copies = await helperRun($, node, ['copy', `${dir}/files`], standing)
  const entries = standing.map((path, at) => {
    const sha256 = copies[at]?.sha256
    if (typeof sha256 !== 'string') throw new Error(`${short(path)}: ${String(copies[at]?.error ?? 'no copy')}`)
    return { path: short(path), sha256, size: Number(copies[at]?.size) }
  })
  const again = await helperRun($, node, ['hash'], entries.map(each => `${dir}/files/${each.sha256}`))
  const bad = entries.find((each, at) => again[at]?.sha256 !== each.sha256)
  if (bad !== undefined) throw new Error(`the copy of ${bad.path} does not match`)
  await keepArchive($, root, id, { ate: (await addonNow($)).version, createdAt: new Date(now).toISOString(), root,
    undoes: works.length === 1 ? works[0]?.archive : works.map(work => work.archive), outcome: 'before-undo', entries })
  return id
}

// The undo's commit: the setup commits' own paths as they are put back, under the operator's identity with signing off.
async function undoCommit($: EngineInterface, root: string, paths: string[]): Promise<{ sha: string | null; error: string | null }> {
  const add = await gitAt($, root, ['add', '-A', '--', ...paths], LITERAL)
  if (add.exitCode !== 0) return { sha: null, error: firstLine(add) }
  const made = await gitAt($, root, ['-c', 'commit.gpgsign=false', 'commit', '-m', 'ATE setup undo', '--', ...paths], LITERAL)
  if (made.exitCode !== 0) return { sha: null, error: firstLine(made) }
  const head = await gitAt($, root, ['rev-parse', 'HEAD'])
  return { sha: head.exitCode === 0 ? head.stdout.trim() : null, error: null }
}

// The operator answered a halt: approve or deny an approval gate, or clear another halt (a look at the
// surface, so it takes new prints). Buttons on any surface and typed replies all come through here; a typed
// reply is itself the prompt, so it submits nothing more. Returns true when the gate resolved, or else why not
// (the text its caller drops the answer with, or shows a person): at a reserved gate the answer is
// written to the grant file, unless it resolves from the file itself (`onFile`, which writes nothing). Each gate resolves once: a later answer, or one given for another
// gate (`gateId`, the gate its caller saw or the answer names), resolves nothing.
// An unlock of the path the agent was refused (`unlock`, docs/SPEC.md L-111) resolves a halt too: it takes no new
// prints and grants nothing, and its caller sends the kick.
// `landed` is called once its step has closed the gate, before anything after it: a typed answer's hook marks there the
// point past which its catch says the answer may have been taken (L2-48-2, `promptFailed`).
// `keepPrints`, the session's `resume` alone (DECISIONS 607): its clear keeps the stored prints, so a governance file
// changed while the run was halted is found at the next compare; only the operator's own clear takes new ones.
async function resolveGate(
  $: EngineInterface, answer: 'approve' | 'deny' | 'clear' | 'unlock', via: string, submit = true, onFile = false, gateId?: string,
  arming?: Arming, landed: () => void = () => undefined, keepPrints = false,
): Promise<true | string> {
  const isAnswer = answer === 'approve' || answer === 'deny'
  // An answer is an operator act: it counts only in the session that holds the run (docs/SPEC.md L-105), or in a second
  // session while another session's lease is live (L-239). Its origin was read by its caller, and a button in this
  // session's own band or pane has none. The add-on's own answer from the grant file is no operator act.
  if (!onFile) {
    const refused = await operatorAct($, null, answer === 'clear' ? 'Clear halt' : answer, arming, true)
    if (refused !== null) return refused
  }
  const state = await load($)
  // The held go's clear reads and writes its own arming alone (S10al-3, 2026-11-04; docs/SPEC.md L-219): another arming
  // claims nothing, writes nothing and says nothing here.
  if (armingGone(arming, state)) return TOO_LATE
  const openGate = (held: LoopState | null) => (held === null || held.halted === null ? null : gateKey(held))
  // A gate this answer may still resolve: open, not claimed, and the one its caller saw (when it names one).
  const isLive = (open: string | null): open is string => open !== null && !claimed.has(open) && (gateId === undefined || gateId === open)
  const gate = openGate(state)
  if (state === null || !isLive(gate)) {
    await log($, { event: 'answer-too-late', via })
    return TOO_LATE
  }
  // The go keeps the branch it reads now (C50; docs/SPEC.md L-251): back on the run's, as before; on another, that one.
  const branch = state.branch === undefined ? null : await headBranch($)
  claimed.add(gate)
  // A clear puts back each of the run's record and backlog that is gone or does not parse from the run's own copy,
  // before the survey takes the prints (C46; docs/SPEC.md L-252). One that cannot be put back clears nothing.
  const restored: string[] = []
  try {
    for (const each of answer === 'clear' ? await copiesDue($, state) : []) {
      await ownTarget($, each.path)
      await $.fs.write(each.path, each.text)
      restored.push(each.label)
      await log($, { event: 'copy-restored', file: each.label })
    }
  } catch (error) {
    claimed.delete(gate)
    return `ATE: ATE's copy could not be put back (${errorText(error)}), so the halt stands.`
  }
  // Whoever answers first answers. Written only while the claimed gate
  // is still the open one (docs/SPEC.md C-57), onto the state as it is.
  let prints: Prints | undefined
  try {
    prints = answer === 'clear' && !keepPrints ? await surveyOrThrow($) : undefined
  } catch (error) {
    // A survey that could not be made clears nothing, and lets the gate go: the halt is cleared once the place is back.
    claimed.delete(gate)
    throw error
  }
  // The add-on the new prints were taken of, kept with them (C28; docs/SPEC.md L-258).
  const addon = prints === undefined ? null : await addonNow($)
  const me = await $.session.id()
  const lease = await leaseOf($, true)
  const at = await $.clock.now()
  // Read before the step's take: an answer counted in a second session (C51; docs/SPEC.md L-239) holds its text for the
  // holder.
  const elsewhere = heldByAnother(state, lease, at)
  const claimedGate = gate
  // The answer's grant is written inside its step, after the gate is checked and before it is closed (docs/SPEC.md
  // C-56): an answer that came too late grants nothing, and the gate is never closed with its grant not yet on file.
  const grant = async (open: LoopState) => {
    const reserved = isAnswer ? open.reservedPending ?? [] : []
    if (reserved.length === 0) return
    // A grant on file stands: the record names only what it decides, so a deny never revokes an earlier grant.
    const names = onFile ? [] : uncovered(await readGrants($), reserved)
    if (names.length === 0) return
    return appendGrant($, { kind: answer === 'approve' ? 'grant' : 'deny', names, via }, open)
  }
  const closed = (now: LoopState | null) => (!armingGone(arming, now) && openGate(now) === claimedGate && now !== null
    ? {
        ...now, halted: null, gate: null, ...(prints === undefined ? {} : { prints }), ...(addon === null ? {} : { addon }),
        ...(branchMove(now.branch, branch) === null ? {} : { branch: branch as string }),
        ...(now.reservedPending === undefined ? {} : { reservedPending: null }),
        ...(now.haltBy === undefined ? {} : { haltBy: null }),
        // Continue until's halt (DECISIONS 874 (3)), or one at the same close: every clear that lifts it sets it back to all.
        ...(answer === 'clear' && now.until?.due === true ? { until: null } : {}),
        ...(now.refusedPath === undefined || now.refusedPath === null ? {} : { refusedPath: null }),
        // A halt's clear (not a ⏸️'s) owes the kick that `clearedKick` then sends (S13z, C63; docs/SPEC.md L-246).
        ...(answer === 'clear' && now.gate !== 'approval' ? { goOwed: { at, via, on: 'Clear halt' } } : {}),
        // An owner gone quiet would leave the answered run with nothing to drive it: this session takes it, as a
        // takeover does, in a new arming epoch so nothing of the dead session's acts. A live owner keeps it (docs/SPEC.md L-277, L-278).
        ...(!holdsLease(now, lease) && leaseLapsed(now, at) ? { owner: me, mark: lease.mark, beat: at, epoch: at, pending: null } : {}),
      }
    : undefined)
  // A grant that cannot be recorded leaves nothing written: the gate stays open and is let go, so it can be answered
  // again, and whoever answered is told, even when the event log cannot be written either (docs/SPEC.md C-58). So does a step whose
  // own write fails, its grant perhaps on file already, where it stands (R6-1).
  const step = await change($, closed, false, grant).catch((unsaved: unknown) => ({ unsaved }))
  if ('unsaved' in step || step.failed !== undefined) {
    claimed.delete(claimedGate)
    const failed = 'unsaved' in step ? step.unsaved : step.failed
    // A grant folder that is not as the add-on left it: the write was not made, the event names each file, and the
    // answer is not delivered, with a message that names them too.
    if (failed instanceof GrantTamper) {
      await log($, { event: 'tamper', changed: failed.changed }).catch(() => undefined)
      return grantTampered(failed.changed)
    }
    const error = redact(failed instanceof Error ? failed.message : String(failed)).slice(0, 300)
    await log($, { event: 'unsaved' in step ? 'answer-unsaved' : 'grant-unwritten', via, error }).catch(() => undefined)
    return 'unsaved' in step ? ANSWER_UNSAVED : GRANT_UNWRITTEN
  }
  if (step.changed) landed()
  if (step.changed && step.after !== null && step.after.owner === me && step.after.mark === lease.mark) await update($, followed, () => me)
  const answered = step.before
  // Another arming at the held go's clear: the gate is let go for that arming's own answer, and nothing is said
  // (S10al-3, 2026-11-04; L-219).
  if (arming?.gone === true) {
    claimed.delete(claimedGate)
    return TOO_LATE
  }
  if (!step.changed || answered === null) {
    await log($, { event: 'answer-too-late', via })
    return TOO_LATE
  }
  // A clear that took the run over wrote the held go's arming anew (L-277): the go acts on that arming from here.
  if (arming !== undefined && step.after !== null) arming.epoch = step.after.epoch ?? null
  const reserved = isAnswer ? answered.reservedPending ?? [] : []
  await log($, { event: 'operator', answer, via })
  if (answer === 'clear' && answered.until?.due === true) {
    await log($, { event: 'until-reset', rule: answered.until.rule, via })
    say($, 'toast', `ATE: ${untilBack(answered.until.rule)}`)
  }
  const taken = branchMove(answered.branch, branch)
  // A branch switched while the run was halted is taken here with its line, as a turn's own switch is (Phase 22, V2-L25).
  if (taken !== null) await log($, { event: 'branch-followed', from: taken.from, to: taken.to, via })
  if (taken !== null) say($, 'toast', `ATE: the run goes on with branch ${taken.to}; it was on ${taken.from}`)
  if (restored.length > 0) say($, 'toast', `ATE: ${restored.join(' and ')} put back from ATE's copy`)
  // An approve or a deny at a ⏸️ is an operator act that writes its decision row (design note 2, item 5; docs/SPEC.md
  // L-127); the add-on's own answer read from the grant file is none, and writes no row.
  if (!onFile && (answer === 'approve' || answer === 'deny')) await madeRow($, answered, approvalMade(answered, answer, via)).catch(noted($, 'the decision row was not written'))
  void $.ui.close({ id: GATE_PANE }).catch(() => undefined)
  if (isAnswer && submit) {
    const text = answerText(answer === 'approve', via, reserved)
    // An approve whose phase in hand no kick started (the checker's PASS read at the stop; Phase 22, F-1) goes on as a
    // resume does: the kick of that phase, carrying the approval's words as the operator's note.
    if (answer === 'approve' && await unstarted($, answered)) {
      const kickoff = await clearedKick($, via, text, true, false, undefined, 'approval', elsewhere)
      if (kickoff !== null) sendKick($, kickoff)
    } else if (!(elsewhere && await heldThere($, answered, { kind: 'answer', text }))) await barredSend($, { prompt: text }, 'answer')
  }
  // Clear halt at a halt that is not an approval stop: the run goes on from here (a typed resume sends this itself). In a
  // second session (C51; docs/SPEC.md L-239) its kick is held for the holder.
  if (answer === 'clear' && submit && answered.gate !== 'approval') {
    const kickoff = await clearedKick($, via, '', true, false, undefined, 'Clear halt', elsewhere, (await retakeOf($, via, answered)) ? 'retake' : null)
    if (kickoff !== null) sendKick($, kickoff)
  }
  return true
}

// Whether a clear is the operator's own act after the plan's change, so a started phase's block is taken anew (Phase 17
// fix turn T6; DECISIONS 798 (B) (2), 378 (6)): the box's Clear halt always; ATE's tool's `resume` (`actVia`) only at a
// pause whose mark is the operator's message's (`planHeard`) and still the plan's hash, so the operator's message came
// after the plan's last change. A typed `resume` and a message that clears a halt pass it at their own calls; ATE's own
// sends (the owed go's sweep, a turn end's owed kick, the held go, an answer's unpark) never do.
async function retakeOf($: EngineInterface, via: string, read: LoopState): Promise<boolean> {
  if (!via.startsWith(actVia(null))) return true
  return read.haltBy === 'pause' && read.planHeard === true && read.planMark !== undefined && read.planMark === (await planHash($, read))
}

// A hold (the pause after this phase, continue until) that came due at a PASS read while a halt stood (`passed`,
// `holdOwed`; Phase 22, V1a4-1; DECISIONS 927): the lift of that halt that would go on halts on it in its place, as
// `passed` halts an unhalted run on it (a pause's halt, the plan's mark, its `hold-reached` line, no kick), the lift's
// note kept for that halt's resume (`holdNote`). A pause cancelled since, or a rule changed since (`all` among them), is
// owed no more: it is dropped, and the lift goes on. True where the lift halts.
async function holdKept($: EngineInterface, run: LoopState, via: string, note: string, arming?: Arming): Promise<boolean> {
  const owed = run.holdOwed ?? null
  if (owed === null) return false
  const pause = owed.pause && typeof run.pauseAfter === 'number'
  const until = owed.until !== null && JSON.stringify(run.until ?? null) === JSON.stringify(owed.until)
  if (!pause && !until) {
    await change($, now => (sameRun(now, run) ? { ...now, holdOwed: null } : undefined), true)
    return false
  }
  const reason = pause ? `paused after phase ${owed.phase}` : `until reached: ${untilText(run.until)}`
  const hold = {
    haltBy: 'pause' as const, planMark: await planHash($, run), planHeard: false, pauseAfter: null, holdOwed: null,
    ...(until && owed.until !== null ? { until: { ...owed.until, due: true as const } } : {}), ...(note === '' ? {} : { holdNote: note }),
  }
  await act($, run, { kind: 'halt', reason, banner: null }, hold, undefined,
    [{ event: 'hold-reached', phase: owed.phase, pause, until: until ? untilText(run.until) : null, via }], undefined, arming)
  return true
}

// After Clear halt or a typed `resume` at a halt that is not an approval stop: the loop's kick for the ledger's current
// index, once, as a takeover's kickoff is, so a cleared run never sits idle (docs/SPEC.md C-49). Only the session that
// drives the run kicks its agent; null when another live session owns it. A run with a plan goes on through the
// ate-phase skill, the operator's answer and note on its args line (design note 2, section 7). Otherwise the operator's
// note, when one came with the resume, follows the kick; the orientation text comes last (docs/SPEC.md L-90).
// The reads take a while: whether this session still drives the run is checked again after them (docs/SPEC.md L-94).
// No kick is stacked on a pending one (BUG-002): then the kick is skipped and a typed `resume` passes on as typed. A
// button's kick is not queued behind a running main turn either (`button`); a typed `resume` is the operator's own
// prompt, queued as the engine queues it. The held go (`arming`; S10al-3, 2026-11-04; docs/SPEC.md L-94, L-219) checks
// its arming on each of these reads, and a write of another arming's is none of its own: it ends with nothing written
// and no line; its kick's line is written after its submit (`heldKick`).
// `how` (Phase 17 fix turn T6; DECISIONS 798 (B) (2), (3)): `retake` where the clear is the operator's own act after the
// plan's change (`retakeOf`), so the reopen takes a started phase's block anew; `owed` for a running turn's end sending
// the kick a button's clear skipped in it (`clearOwedSent`), which reopens nothing again. A button's kick skipped because
// a main turn runs is owed to that turn's end (`clearOwed`), once; one skipped for a pending kick is owed to none.
async function clearedKick(
  $: EngineInterface, via: string, note = '', button = false, heldGo = false, arming?: Arming, sentOn = 'Clear halt', elsewhere = false,
  how: 'retake' | 'owed' | null = null,
): Promise<Kick | null> {
  const lease = await leaseOf($)
  const driven = async () => {
    const now = await load($)
    const runs = now !== null && now.armed && now.halted === null && now.pending === null
    // A second session's counted answer (C51; docs/SPEC.md L-238), made while another session held the run (`elsewhere`):
    // the run's writes go on here, and its kick is the holder's.
    const there = elsewhere && runs && heldByAnother(now, lease, await $.clock.now())
    return { now, mine: now !== null && runs && (there || holdsLease(now, lease)), there }
  }
  let held = await driven()
  if (armingGone(arming, held.now)) return null
  let text: Kick | null = null
  // A halt's clear (DECISIONS 885 (2)): every phase's compaction-cycle count starts again from 0, with a print taken then,
  // in the reopen's own write; where the clear goes on with a checker in place of a kick, in a write of its own. Not the
  // held go's, an answer's, nor the owed kick's send (its clear did so).
  const cleared = !heldGo && sentOn !== 'answer' && how !== 'owed'
  if (held.mine && held.now !== null) {
    const reset = async (run: LoopState) => (cleared ? cycleReset($, run).catch(noted($, "the compaction-cycle guard's counts could not be started again")) : undefined)
    // A halt that dropped a running checker (C09, `checkHeld`): its claim goes on with a checker, and nothing is kicked.
    if (await checkHeld($, held.now)) return reset(held.now).then(() => null)
    // A claim the halt kept (C35, `claimKept`): past the count, its checker goes, and nothing is kicked.
    if (await claimKept($, held.now)) return reset(held.now).then(() => null)
    // Its writes render the ledger, and the turns at a halt end with no check: an edit is compared first (docs/SPEC.md L-119).
    await ledgerChecked($, held.now, arming).catch(noted($, 'the ledger check before a cleared kick failed'))
    if (arming?.gone === true) return null
    // Blocked rows reopen, parked ones stay parked (only an answer unparks), and the kick starts the scheduler's choice
    // (design note 2, item 4; design note 4, section E(2)). With none, where open items hold the run, it waits on the
    // operator, and nothing is kicked (section E(4)).
    // The minute's sweep that answers the wait again (`answeredSwept`): a reopen whose record cannot be written halts (Cb-4).
    const swept = via === 'sweep' && sentOn === 'answer'
    const opened = how === 'owed' ? null : await reopened($, held.now, heldGo, arming, { at: await $.clock.now(), via, on: sentOn }, how === 'retake', cleared, swept)
    if (swept && opened === null && ((await load($))?.halted ?? null) !== null) return null
    const run = opened ?? held.now
    // Read as declared: the calls above may mark the arming gone (`armingGone`), which the checker's narrowing misses.
    if ((arming as Arming | undefined)?.gone === true) return null
    // A checker's wait a ⏸️ or a 🛑 kept (C32; Phase 22, C-2): its checker goes in place of the kick, at once where the wait
    // has ended (`usageTaken`, 500 ms on, as a spawn goes), else at its end; the clear's owed kick is paid, as `checkHeld`'s is.
    const waited = run.usage ?? null
    if (run.checkerDue === true && waited !== null && (waited.checker ?? null) !== null) {
      await owedPaid($)
      if (waited.until <= (await $.clock.now())) $.clock.after(500, () => usageTaken($, waited.until, run.epoch))
      return null
    }
    // Every row done and nothing holding the run (a completion whose record could not be written halts it at COMPLETE;
    // O3): the run completes, as that completion would have, and nothing is kicked.
    if (opened !== null && opened.baseline === 'COMPLETE') {
      // A halt at the final re-check (DECISIONS 885 (6)): the re-check runs again in place of the completion.
      if (await recheckCleared($, opened, held.now)) return null
      await finish($, opened, null, {}, { event: 'complete', by: 'clear', via }, undefined, [], arming)
      return null
    }
    // A hold owed to this halt's lift (Phase 22, V1a4-1): the lift halts on it in place of the kick, its note kept; that
    // halt's own resume then carries the note (an approval's words) on its kick, once.
    if (await holdKept($, run, via, note, arming)) return null
    const kept = run.holdNote ?? null
    if (kept !== null) {
      note = note === '' ? kept : `${kept}\n${note}`
      await change($, now => (sameRun(now, run) ? { ...now, holdNote: null } : undefined), true)
    }
    if (run.halted === null && typeof run.waiting === 'string') {
      await log($, { event: 'decision', kind: 'wait', why: 'parked', waiting: run.waiting, via })
      return null
    }
    // In a second session (C51; docs/SPEC.md L-238) the kick, which starts the phase and carries the answer, is held for
    // the holder, whose `kick` sends it.
    if (held.there) {
      await heldThere($, run, { kind: 'kick', why: 'clear-kick', cause: operatorCause(shownAct(sentOn), via, 'the run to go on') })
      return null
    }
    // An unparked phase's kick carries the operator's answer (BUG-001), which stands for a note of the same text.
    const answer = await answerFor($, run)
    const refused = await started($, run)
    if (refused !== null) {
      await act($, run, { kind: 'halt', reason: refused, banner: null }, {}, undefined, [], undefined, arming)
      // Read as declared, as above: `act` may mark the arming gone.
      if ((arming as Arming | undefined)?.gone === true) return null
      await log($, { event: 'clear-kick-skipped', via, owner: run.owner ?? null })
      return null
    }
    const same = answer !== null && answer.endsWith(`: ${redact(note)}`)
    // It is sent on the operator's act, and says so (design note 1, section 0a; docs/SPEC.md L-106): Clear halt's, a
    // `resume`'s, or the answer that ends a wait (`waitAnswered`; S10ao-1, 2026-11-06).
    const cause = operatorCause(shownAct(sentOn), via, 'the run to go on')
    // The note goes on with ATE's line over each open item the kick does not name (C04; docs/SPEC.md L-178).
    const others = note === '' || same ? null : await othersOpen($, run)
    const args = await skillArgs($, run, cause, { answer, note: same ? '' : note })
    if (args !== null) text = { skill: others === null ? args : `${args} ${others}` }
    else {
      const kickoff = prompt(await kicked($, run))
      const aside = note === '' || same ? '' : `\nNote from the operator: ${note}${others === null ? '' : `\n${others}`}`
      text = { prompt: await oriented($, `${kickoff}${answer === null ? '' : `\n${answer}`}${await followUpText($, run)}${aside}`, (await load($)) ?? run, cause) }
    }
    held = await driven()
    if (armingGone(arming, held.now)) return null
  }
  const barred = await kickBarred($)
  if (!held.mine || held.now === null || text === null || barred === 'kick-pending' || (button && barred !== null)) {
    const turnNow = held.mine && held.now !== null && text !== null && button && barred === 'turn-running' ? await heldTurn($) : null
    const owing = turnNow !== null && held.now !== null && await clearOwes($, held.now, { turn: turnNow, mark: lease.mark, via, on: sentOn, ...(note === '' ? {} : { note }) })
    await log($, { event: 'clear-kick-skipped', via, owner: held.now?.owner ?? null, ...(barred === null ? {} : { barred }), ...(owing ? { owed: 'turn-end' } : {}) })
    return null
  }
  if (arming === undefined) await log($, { event: 'clear-kick', index: held.now.baseline, via, ...(how === 'owed' ? { owed: 'turn-end' } : {}) })
  // The held go's owed kick is paid after its own submit (`heldKick`).
  await kickSent($, kickText(text), arming === undefined ? held.now : null)
  return text
}

// A button's clear whose kick a running main turn barred (Phase 17 fix turn T6; DECISIONS 798 (B) (3); validator 95's
// Low point 4): the kick is owed to that turn's end, kept on the stored run as the run stood (`clearOwed`), quiet. True
// where it was written.
async function clearOwes($: EngineInterface, run: LoopState, owed: NonNullable<LoopState['clearOwed']>): Promise<boolean> {
  const step = await change($, now => (sameRun(now, run) ? { ...now, clearOwed: owed } : undefined), true).catch(() => null)
  return step !== null && step.changed
}
// At a main turn's end, once its own decision is made: a clear's kick owed to it (`clearOwed`), or to a turn no longer
// open, is taken off the stored run, and, where this process owed it, sent once as Clear halt's (`clearedKick`, `owed`):
// a kick the end sent, a halt, a wait or a checker out skips it there, as any clear's kick is skipped.
async function clearOwedSent($: EngineInterface, turnId: string) {
  const loop = await load($)
  const owed = loop?.clearOwed ?? null
  if (loop === null || owed === null) return
  if (owed.turn !== turnId && (await read($, openTurns)).includes(owed.turn)) return
  const taken = await change($, now => (now !== null && now.epoch === loop.epoch && (now.clearOwed ?? null) !== null
    ? (({ clearOwed: _owed, ...rest }) => rest)(now) : undefined), true)
  if (!taken.changed || owed.mark !== (await leaseOf($)).mark) return
  const kickoff = await clearedKick($, owed.via, owed.note ?? '', true, false, undefined, owed.on, false, 'owed')
  if (kickoff !== null) sendKick($, kickoff)
}

// ATE's sends that are no loop kick (DECISIONS 885 (7)): the run's end and done-page kicks, the complete lines of the
// sweep, the held go and the box's answer, an approve's or a deny's text (the box's, or a held answer step's), and the run
// act's kickoff. Each goes through the no-stacking bar as a kick does: none while a kick is pending or a main turn runs.
// One so barred is owed to the end of that main turn (or of the next, where a pending kick barred it), kept in this
// process (`sendOwed`), one at a time, a later one in its place with a `send-owed-replaced` line. That end sends it once,
// marked pending as a kick is, where the bar is clear and the run's course is as it was (its arming; where it was armed,
// still armed at the same phase and re-kick count); where a kick is still pending there, the end of the turn that takes
// that kick does. Else it drops it with one line, as a clear's owed kick goes (`clearOwedSent`): a run the end moved on
// gets that end's own kick. `kickoff`: the run act's, marked pending and sent from a later event, as it went before;
// the others go at once as they went. True where it went now.
const courseOf = (run: LoopState | null) => (run === null || !run.armed ? null : `${String(run.baseline)} ${run.rekicks}`)
// `line`, where given, is the event line of the kick sent (Phase 22, D-3): written as it is sent, now or at the owed send.
async function barredSend($: EngineInterface, kick: Kick, why: string, kickoff = false, line?: Record<string, unknown>): Promise<boolean> {
  const barred = await kickBarred($)
  if (barred === null) {
    if (!kickoff) {
      sendKick($, kick)
      if (line !== undefined) await log($, line)
      return true
    }
    await kickSent($, kickText(kick))
    laterKick($, kick)
    return true
  }
  await owe($, kick, why, barred, line)
  return false
}
// A send the bar holds back, owed to the barring turn's end (Phase 22, polish 73: a kept kick's and the wait's kick's too).
// One that finds the slot full replaces it, and says so (polish 56).
async function owe($: EngineInterface, kick: Kick, why: string, barred: 'kick-pending' | 'turn-running', line?: Record<string, unknown>) {
  const run = await load($)
  const turn = barred === 'turn-running' ? await heldTurn($) : null
  const was = await read($, sendOwed)
  if (was !== null) await log($, { event: 'send-owed-replaced', was: was.why, why })
  await update($, sendOwed, () => ({ turn, kick, why, epoch: run?.epoch ?? null, course: courseOf(run), ...(line === undefined ? {} : { line }) }))
  await log($, { event: 'send-owed', why, barred })
}
async function sendOwedSent($: EngineInterface, turnId: string) {
  const owed = await read($, sendOwed)
  if (owed === null || (owed.turn !== null && owed.turn !== turnId && (await read($, openTurns)).includes(owed.turn))) return
  const now = await load($)
  const barred = await kickBarred($)
  const moved = (now?.epoch ?? null) !== owed.epoch || (owed.course !== null && courseOf(now) !== owed.course)
  // A kick pending is the only bar left (polish L1-3): the send stays owed, to the end of the turn that takes that kick.
  if (barred === 'kick-pending' && !moved) {
    await update($, sendOwed, () => ({ ...owed, turn: null }))
    await log($, { event: 'send-owed-kept', why: owed.why, barred })
    return
  }
  await update($, sendOwed, () => null)
  if (barred !== null || moved) {
    await log($, { event: 'send-owed-skipped', why: owed.why, ...(barred === null ? { changed: true } : { barred }) })
    return
  }
  await kickSent($, kickText(owed.kick))
  sendKick($, owed.kick)
  await log($, { event: 'send-owed-sent', why: owed.why })
  if (owed.line !== undefined) await log($, owed.line)
}
const sendOwed = atom({ plugin: 'ate', key: 'sendOwed' } as const, null)

// An answer while the run waits on the operator (design note 4, sections E(4) and G), the command's and the message's:
// every row done with nothing holding COMPLETE completes the run through `finish`; a runnable phase ends the wait and is
// kicked by Clear halt's kick (`clearedKick`), its cause the operator's answer; with open items still holding it, the wait stays, its text as the
// scheduler now reads it; with nothing left to wait on, it halts. What happened (the halt as stored), the kick to send and
// the phase it starts. The held go's wait end (`arming`) reads and writes its own arming alone, and another ends it with
// nothing written and no line (S10al-3, 2026-11-04; docs/SPEC.md L-219).
// `recheck`: the wait's end made the final re-check due in place of the completion (DECISIONS 888 (5) (a), 889 (4) (ii)).
type WaitEnded = { complete: boolean; halted: string | null; kickoff: Kick | null; next: number | null; waiting: string | null; recheck?: boolean }
async function waitAnswered($: EngineInterface, via: string, button: boolean, heldGo = false, arming?: Arming): Promise<WaitEnded> {
  const none: WaitEnded = { complete: false, halted: null, kickoff: null, next: null, waiting: null }
  const loop = await load($)
  if (armingGone(arming, loop) || loop === null || !loop.armed || loop.halted !== null || typeof loop.waiting !== 'string') return none
  let record: RunRecord
  let items: BacklogItem[]
  try {
    record = await recordFor($, loop)
    items = await itemsFor($, loop)
  } catch (error) {
    await log($, { event: 'record-unwritten', reason: errorText(error) })
    if (heldGo) throw error
    return none
  }
  // A row the answered items free that this read finds still parked (the answer's unpark refused, its record read or
  // write; C63, S14n's D8.3) is unparked here, as `unparkedRows` writes it, before the scheduler reads the record, so no
  // halt names it waiting on itself. Where that write is refused too, the wait stands, and the minute tick's sweep
  // unparks it and ends the wait (`answeredSwept`).
  const was = record
  if (unparkedBy(was, items, '').phases.some((phase, k) => phase.status !== was.phases[k]?.status)) {
    const freed = unparkedBy(was, items, await isoNow($))
    await ledgerChecked($, loop, arming).catch(noted($, 'the ledger check at an answer failed'))
    const step = await recorded($, freed, now => (!armingGone(arming, now) && now !== null && now.epoch === loop.epoch ? now : undefined))
    if (step.failed !== undefined) {
      await log($, { event: 'record-unwritten', reason: errorText(step.failed) })
      if (heldGo) throw step.failed
      return none
    }
    if (!step.changed) return none
    await parksKept($, loop)
    record = freed
  }
  const next = schedule(record, items)
  if (next.kind === 'complete') {
    // The final re-check first (DECISIONS 888 (5) (a)): where no PASS stands, the wait ends and the re-check is made due in
    // place of the completion; its PASS completes the run, the done page's hold first where the run has a page mark.
    if (recheckOwed(loop, record)) {
      await recheckDue($, loop, { waiting: null }, null, record, [], 0, arming)
      return arming?.gone === true ? none : { ...none, recheck: (await load($))?.checkerDue === true }
    }
    // The done page first (Phase 17 fix turn T8b; `doneOwed`): where it is not on record, the run waits on it.
    const missed: string[] = []
    const owed = await doneOwed($, loop, missed).catch(doneUnread)
    if (owed !== null) return doneHeld($, loop, owed, arming)
    await claimUnchecked($, missed[0])
    await finish($, loop, null, { baseline: 'COMPLETE' }, { event: 'complete', phase: loop.baseline, by: loop.doneBy ?? 'answer' }, record, [], arming)
    if (arming?.gone === true) return none
    // A completion whose record could not be written halts the run (`unwritten`; O4): the halt as stored is named.
    const after = await load($)
    return { ...none, complete: after?.armed === false, halted: after?.halted ?? null }
  }
  if (next.kind === 'none' && next.wait !== undefined) {
    const step = await change($, now => (!armingGone(arming, now) && sameRun(now, loop) && now.halted === null ? { ...now, waiting: next.waiting } : undefined))
    if (arming?.gone === true) return none
    return { ...none, waiting: step.changed ? next.waiting : loop.waiting }
  }
  if (next.kind === 'none') {
    await act($, loop, { kind: 'halt', reason: `nothing runnable: ${next.waiting}`, banner: null }, {}, undefined, [], undefined, arming)
    if (arming?.gone === true) return none
    return { ...none, halted: (await load($))?.halted ?? null }
  }
  // An owner gone quiet would leave the answered wait with nothing to drive its kick: this session takes the run, as the
  // gate's clear takes it at a halt (`resolveGate`), in a new arming epoch, and the held go acts on that arming from here;
  // a live owner keeps it. A take that cannot be written fails the held go's start, and the others' kick is skipped as
  // before (S10al-3-2, 2026-11-04; docs/SPEC.md L-179, L-277).
  const me = await $.session.id()
  const lease = await leaseOf($, true)
  const at = await $.clock.now()
  if (!holdsLease(loop, lease) && leaseLapsed(loop, at)) {
    const took = await change($, now => (!armingGone(arming, now) && sameRun(now, loop) && typeof now.waiting === 'string'
      && !holdsLease(now, lease) && leaseLapsed(now, at) ? { ...now, owner: me, mark: lease.mark, beat: at, epoch: at, pending: null } : undefined))
      .catch((error: unknown) => {
        if (heldGo) throw error
        return null
      })
    if (took !== null && took.changed) await update($, followed, () => me)
    if (arming?.gone === true) return none
    if (arming !== undefined && took !== null && took.changed && took.after !== null) arming.epoch = took.after.epoch ?? null
  }
  const kickoff = await clearedKick($, via, '', button, heldGo, arming, 'answer', heldByAnother(loop, lease, at))
  // A start the plan refuses halts the run (`clearedKick`): what happened is that halt, as stored, so the reply and the
  // message's line name it (S10al-3-2, 2026-11-04; docs/SPEC.md L-177, L-130, L-204).
  if (kickoff === null && arming === undefined) return { ...none, halted: (await load($))?.halted ?? null }
  return { ...none, kickoff, next: kickoff === null ? null : next.n }
}

// The line that follows the operator's message where it answered the item the run waited on and the wait's end sends no
// kick (design note 4, section E(4); DECISIONS, 2026-10-19, S8p3's F4): the item and the run's state, in an answer's
// reply words. Null where the end names no state. `standing` goes before the complete line (`standingLine`).
function answeredLine(id: string, ended: WaitEnded, standing = ''): string | null {
  const state = ended.complete ? `${standing}${COMPLETE_LINE}`
    : ended.recheck === true ? `The run goes on: ${RECHECK_RESUMED}`
    : ended.halted !== null ? `The run halts: ${ended.halted}`
      : ended.waiting !== null ? ended.waiting : null
  return state === null ? null : `ATE: ${id} answered by this message. ${state}.`
}

// A person's button press: one that does not resolve the gate says why.
async function pressed($: EngineInterface, answer: 'approve' | 'deny' | 'clear', via: string) {
  const answered = await resolveGate($, answer, via)
  if (answered !== true) say($, 'toast', refusalToast(answered))
}

// Done's Close in the band (v6-plan §5): the kept Done is cleared, so the band and the status line lead to Ready; an
// operator act in this session's own band, as the band's Disarm was (L-105). A run armed since is left as it is.
async function closePressed($: EngineInterface, via: string) {
  const refused = await operatorAct($, null, 'close')
  if (refused !== null) {
    say($, 'toast', refusalToast(refused))
    return
  }
  // Its line first, as a disarm's: once the state is removed, lines go to the debug log (L-08).
  const kept = (now: LoopState | null) => now !== null && !now.armed && now.halted === null && now.baseline === 'COMPLETE'
  if (!kept(await load($))) return
  await log($, { event: 'close', via })
  await change($, now => (kept(now) ? null : undefined))
}

// A turn's decision drawn from an older reading of the run writes nothing and does nothing (docs/SPEC.md L-24, L-25).
async function dropped($: EngineInterface, kind: string) {
  await log($, { event: 'decision-dropped', kind })
}

// The loop is done: the ledger says so, and in two-key mode the validator has passed the last phase too.
// `read` is the run as its caller read it;
// `changes` its caller's own changes (a PASS's baseline), written with the decision; `entry` the line that logs it,
// written only after the write (a reader of the events file reads it as the loop's end).
// `record` is the run's record with every row done, written and rendered with the decision (design note 2, item 4).
// The held go's (`arming`) is written on its own arming alone, and another drops it with no line here (S10al-3, L-219).
async function finish(
  $: EngineInterface, read: LoopState, banner: Banner | null, changes: Partial<LoopState>, entry: Record<string, unknown>, record?: RunRecord,
  lines: Record<string, unknown>[] = [], arming?: Arming,
) {
  const write = (now: LoopState | null) => (!armingGone(arming, now) && sameRun(now, read)
    ? unmarked({ ...now, ...changes, armed: false, halted: null, ...unwaited(now), gate: null, pending: null, lastBanner: banner })
    : undefined)
  const step = record === undefined ? await change($, write) : await recorded($, record, write)
  if (step.failed !== undefined) return unwritten($, read, step.failed, changes)
  if (!step.changed) return arming?.gone === true ? undefined : dropped($, 'complete')
  for (const line of lines) await log($, line)
  await log($, entry)
  await notice($, 'complete', `${mark('done')} · ${nameOf(read)}: every phase done; disarmed${yoloToast(step.after)}`)
}

// A wait on the operator ends (design note 4, section E(4)): its text cleared where the run had one.
const unwaited = (now: LoopState): Partial<LoopState> => (now.waiting === undefined ? {} : { waiting: null })

// A decision, written as one step onto the run as it is, only if it is still the run its caller read (`read`), with
// its caller's own changes (`changes`: a turn's count and answer, a dropped validator); its log line and its side
// effects follow only a write.
// A claim goes to the checker, or with none is passed at once; a 🔵 parks its phase; a session's 🛑 blocks its row
// (design note 2, items 2 and 4). `record` is the run's record as the decision changes it, written with it; `lines` are
// the decision's own lines, logged before its line and only once its step is written.
// `turn`: the main-loop turn whose end this decision is; a deferred compaction runs only on that turn's own mark (BUG-004).
// The held go's halt (`arming`) is written on its own arming alone, and another drops it with no line here (S10al-3, L-219).
async function act(
  $: EngineInterface, read: LoopState, action: Action, changes: Partial<LoopState> = {}, record?: RunRecord, lines: Record<string, unknown>[] = [],
  turn?: string, arming?: Arming,
): Promise<void> {
  const state = { ...read, ...changes }
  // A record or backlog that could not be read or written, gone or not parsing, whose copy the run holds is named with
  // it (C46; docs/SPEC.md L-252).
  if (action.kind === 'halt' && action.banner === null && /^the (run's )?(record|backlog) could not be/.test(action.reason)) {
    action = { ...action, reason: `${action.reason}${await copyWords($, state)}` }
  }
  if (action.kind === 'claim') return claimMade($, read, action.banner, changes, action.viaTool === true)
  if (action.kind === 'park') return parkedClaim($, read, action, changes)
  if (action.kind === 'halt' && action.banner === '🛑 BLOCKED STOP' && record === undefined && typeof state.baseline === 'number') {
    const blocked = await recordFor($, state).then(held => blockPhase(held, state.baseline as number, 'the session ended its turn on 🛑'), () => undefined)
    if (blocked !== undefined) return act($, read, action, changes, blocked, lines, turn)
  }
  // A deferred compaction's mark (BUG-004): a ⏳ wait leaves it (its turn's end saw none: `deferCompaction` takes it
  // back); the deferred compaction runs only while its turn's mark is still there, and takes it; any other decision ends it.
  // A go's owed kick (S13z, C63; docs/SPEC.md L-246) ends at every decision: the turn's end has set the run's course.
  // An API error's row (C31) ends at every decision too: the turn was answered; so does a context-limit refresh's mark
  // (C33), which only that refresh's own write sets.
  const marking = (now: LoopState): LoopState | undefined => {
    const { goOwed: _owed, apiErrors: _errors, limitRefreshed: _limit, ...paid } = now
    if (action.kind === 'wait' && action.why !== 'parked') return paid
    if (action.kind === 'compact') return now.compactDue?.turn === turn ? { ...paid, compactDue: null } : undefined
    // A ⏸️ or a 🛑 during a checker's wait (C32; Phase 22, C-2) keeps the wait and its checker due, as one while a checker
    // is out keeps it pending; its turns are the halt's, so its end is never read as a main turn's continue.
    const usage = now.usage ?? null
    const kept = action.kind === 'halt' && (action.banner === '⏸️ APPROVAL STOP' || action.banner === '🛑 BLOCKED STOP')
      && usage !== null && (usage.checker ?? null) !== null && now.checkerDue === true
    return kept ? { ...unmarked(now), usage: { ...usage, turns: now.turns ?? 0 }, checkerDue: true } : unmarked(now)
  }
  const onto = (write: (now: LoopState) => LoopState) => (now: LoopState | null) => {
    const marked = !armingGone(arming, now) && sameRun(now, read) ? marking({ ...now, ...changes }) : undefined
    return marked === undefined ? undefined : write(marked)
  }
  // A halt carries the tail of the answer that caused it, for whoever answers the stop.
  // The stored tail is redacted when it is stored; one stored before that rule is redacted here, before the cut.
  const excerpt = action.kind === 'halt' && state.lastAnswer !== undefined ? { excerpt: redact(state.lastAnswer).slice(-1500) } : {}
  // A halt opens a gate: an id unique per halt, and the time it opened. A reserving run logs both, so an
  // answer names the gate it answers, and a deny on file is read against the moment the request was made.
  const gateAt = action.kind === 'halt' ? await $.clock.now() : 0
  const gateId = action.kind === 'halt' ? `${gateAt}.${state.turns ?? 0}.${++gates}` : ''
  const opened = action.kind === 'halt' && isReserving(state) ? { gateId, gateAt } : {}
  const entry = { event: 'decision', ...action, ...(await measure($)), ...excerpt, ...opened }
  // `due`: a compaction and kick this write makes due, set even where a line then throws (C35, C61), as a pass's is.
  // A decision whose record could not be written does not stand: the run halts, naming it, as a pass's does (`unwritten`;
  // Phase 22, L1-1), and the caller drops nothing (`halted`). Its halt has no record, so it cannot come here again.
  const decided = async (write: (now: LoopState) => LoopState, due?: (after: LoopState) => void): Promise<Changed & { halted?: true }> => {
    const step = record === undefined ? await change($, onto(write)) : await recorded($, record, onto(write))
    if (step.failed !== undefined && record !== undefined) {
      await unwritten($, read, step.failed, changes)
      return { ...step, halted: true }
    }
    if (step.failed !== undefined) await log($, { event: 'record-unwritten', reason: errorText(step.failed) })
    if (step.changed) {
      try {
        for (const line of lines) await log($, line)
        await log($, entry)
      } finally {
        if (due !== undefined && step.after !== null) due(step.after)
      }
    }
    return step
  }
  // A wait on the operator (design note 4, section E(4)): its text stored, the run armed and not halted, and no stall wake,
  // which belongs to a ⏳ alone (C2).
  if (action.kind === 'wait' && action.why === 'parked') {
    const step = await decided(now => ({ ...now, waiting: action.waiting ?? null, lastBanner: action.banner ?? now.lastBanner }))
    if (!step.changed || step.after === null) return step.halted ? undefined : dropped($, action.kind)
    return
  }
  if (action.kind === 'wait') {
    // Its wake is kept on the stored run (C09): a reload arms it again and the minute tick reads it (`wakeTaken`).
    const waitAt = await $.clock.now()
    const step = await decided(now => {
      const minutes = now.stallMinutes ?? STALL_MINUTES
      // A turn with no banner that waits on an agent of the run (C77) leaves the last banner standing.
      return { ...now, lastBanner: action.banner ?? now.lastBanner, wake: { at: waitAt + minutes * 60_000, minutes, turns: now.turns ?? 0 } }
    })
    const wake = step.after?.wake ?? null
    if (!step.changed || wake === null) return step.halted ? undefined : dropped($, action.kind)
    $.clock.after(wake.minutes * 60_000, () => wakeTaken($, wake.at))
    return
  }
  if (action.kind === 'refresh') {
    // The compaction-cycle guard (DECISIONS 885 (2)): its count written with the decision; at the 3rd refresh in a row with
    // no progress the halt in its place, made as the re-kick cap's is; at the 2nd, one line.
    const cycle = await cycleStep($, state, action, record)
    if (cycle.halt !== undefined) return act($, read, cycle.halt, changes, cycle.record, lines, turn, arming)
    if (cycle.record !== undefined) record = cycle.record
    if (cycle.stalls === CYCLE_HANDOFF) lines = [...lines, { event: 'cycle-handoff', phase: state.baseline, count: cycle.stalls }]
    // The moment until the refresh's kick (S10p, finding 3b): refreshing, the same phase in hand.
    const refreshing = (n: LedgerIndex | null) => (typeof n === 'number' ? { moment: { kind: 'refreshing' as const, cause: 'refresh' as const, from: n, next: n } } : {})
    // An API error end's refresh (C33) has no banner, so the last one stands, and it marks the run.
    const limit = action.limit === true ? { limitRefreshed: true as const } : {}
    const step = await decided(now => ({ ...now, rekicks: now.rekicks + 1, lastBanner: action.banner ?? now.lastBanner, ...refreshing(now.baseline), ...limit }),
      next => $.clock.after(500, () => compactAndRekick($, next, true)))
    if (!step.changed || step.after === null) return step.halted ? undefined : dropped($, action.kind)
    return
  }
  // A compaction deferred to this turn's end (BUG-004): it runs 500 ms on, then its kick, once.
  if (action.kind === 'compact') {
    const held = action
    const step = await decided(now => ({ ...now, lastBanner: action.banner ?? now.lastBanner }),
      next => $.clock.after(500, () => compactAndRekick($, next, held.refresh, held.failed, held.tries, held.parked, held.landed === true)))
    if (!step.changed || step.after === null) return step.halted ? undefined : dropped($, action.kind)
    return
  }
  const halted = await decided(now => ({
    ...now, halted: action.reason, ...unwaited(now), gate: action.gate ?? null, lastBanner: action.banner, gateId, gateAt,
    ...(now.reserve === undefined ? {} : { reservedPending: action.reserved ?? null }),
  }))
  if (!halted.changed) return arming?.gone === true || halted.halted ? undefined : dropped($, action.kind)
  // A reserved request whose every name is resolvable from the file is answered from it at once: no person is
  // asked again about a name already granted, so no pane and no push. A deny from before this gate is no answer.
  if (action.reserved !== undefined && (await resolveOnFile($, action.reserved, gateId, gateAt))) return
  // A halt or an approval brings In Focus to the front, once (DECISIONS 2026-10-26, round 1, Q4): written here with the
  // halt, since a render hook never writes (reference.md:154); a tab the operator opens after it stays. While a band
  // field the band draws holds words not yet sent, the move is held, not made, until the last such field's send or clear,
  // or until its item is answered or settled, however (C14, D:195; `fieldDone`, `fieldsLeft`).
  const typing = await update($, bandFields, now => (now.fields.length === 0 ? now : { ...now, held: true }))
  if (typing.fields.length === 0) {
    await update($, bandUi, () => BAND_REST)
    await ringAt($, null)
  }
  // A halt asked for (`haltBy: 'pause'`: the pause, the pause after this phase, continue until) is its notices' own kind,
  // `pause`, which `gates` keeps quiet; a halt the run reached by itself waits on the operator (Phase 22, L1-4).
  const asked = action.gate !== 'approval' && state.haltBy === 'pause'
  if (await noticeGoes($, action.gate === 'approval' ? 'approval' : asked ? 'pause' : 'halt', 'toast')) {
    // A pause's halt (`haltBy: 'pause'`: the at-once pause, the pause after this phase, continue until) reads ⏸️ paused,
    // as the band's state row does; every other halt keeps 🛑 (Phase 20, slice C; DECISIONS 878 (d)). Its phase, where the
    // reason names none of its own (`haltPhase`), and the re-kick cap's in the operator's words (`haltWords`).
    const at = haltPhase(action.reason, typeof state.baseline === 'number' ? state.baseline : null)
    const why = `${haltWords(action.reason)}${yoloToast(halted.after)}`
    say($, 'toast', `${mark(action.gate === 'approval' ? 'approval' : asked ? 'paused' : 'halted')} · ${nameOf(state)}${at === null ? '' : ` phase ${at}`}: ${why}`)
  }
  // The operator's pop-up for a halt or a block (design note 4, section I; the fifth FAIL's block halts here too).
  const stopped = halted.after
  if (stopped !== null) {
    const kind = action.banner === '🛑 BLOCKED STOP' ? 'block' : 'halt'
    const where = projectOf(await $.session.root())
    void popupNow($, stopped, kind, [], () => haltText(haltWords(redact(action.reason)), nameOf(stopped), where, typeof stopped.baseline === 'number' ? stopped.baseline : null, action.gate === 'approval', asked),
      action.gate === 'approval' ? 'approval' : asked ? 'pause' : kind).catch(noted($, 'a pop-up failed'))
  }
  if (action.gate === 'approval') {
    // The band draws on the terminal and the desktop only, and no pane is opened beside it (DECISIONS 2026-10-24, "S10l's
    // open points."): the approval pane opens only while the session draws on another surface too, a phone for one.
    if ((await $.session.surfaces()).some(surface => !BAND_SURFACES.includes(surface))) {
      void $.ui.open({ id: GATE_PANE, title: 'ATE approval' }).then(
        opened => log($, { event: 'gate-pane', placed: opened.isPlaced, reason: opened.isPlaced ? null : opened.reason }),
        (error: unknown) => log($, { event: 'gate-pane', placed: false, reason: error instanceof Error ? error.message : String(error) }),
      )
    }
    // Every session's approval gate is pushed to the operator's phone, an SDK host's too: only the operator answers it.
    await pushApproval($, action.reason)
  }
}

// ---- Node, for setup's helper runs ------------------------------------------------------------------------

// Node for a helper run, as a full path (the design note, rule 1d): found on PATH by rule 1a's walk (find.ts),
// never in one of `dirs`, the session's folders. `$.env.get` takes one name and cannot list the names; on Windows
// the engine reads it without letter case (measured on Claude Code 2.1.293: PATH finds a variable spelled Path).
async function nodeFor($: EngineInterface, dirs: string[]): Promise<string> {
  return findNode({
    platform: platformOf(await $.session.root()), path: await $.env.get('PATH'), dirs,
    look: each => $.fs.stat(each, { resolve: true }).then(stat => ({ isFile: stat.kind === 'file', realPath: stat.realPath }), () => undefined),
  })
}

// The yolo setting as this load of the module was given it (design note 1, section 0b; decision 20): on unless it is
// turned off. Set by `register`; a change of the setting reloads the module with the new value.
let yoloSetting = true
// The kit's arm option (DECISIONS 710 (D)): `kitArm`, which the manifest never declares, set only by the kit. With it, the
// typed `/ate arm` arms as it did before 666; without it, the command is gone for the operator and the session, answered
// with the usage text as the retired verbs are. A session that set it would gain no act: a run starts by its tool's `run`.
let kitArm = false
// The add-on's own yolo write (ATE's tool's set), while it is in flight.
let yoloWriting = false

// Whether yolo is on now: the switch as last changed in this process (the person's menu, ATE's tool's set), while the
// setting still holds the value it held then; else the setting, which a reload has brought up to date.
async function yoloOn($: EngineInterface): Promise<boolean> {
  const live = await read($, yoloLive)
  return live !== null && live.over === yoloSetting ? live.on : yoloSetting
}

// The session's own places the governance rules name (design note 1, item 5): the add-on's own folder, and the user
// config folder when CLAUDE_CONFIG_DIR names one (else it is `<home>/.claude`, which the rules' own names cover).
async function placesOf($: EngineInterface): Promise<Places> {
  const config = await $.env.get('CLAUDE_CONFIG_DIR')
  return { addon: $.plugin.root, ...(config === undefined || config === '' ? {} : { config }) }
}

// The home folder as Node finds it: USERPROFILE first on Windows, HOME first elsewhere; undefined when neither is set.
async function homeOf($: EngineInterface): Promise<string | undefined> {
  const root = await $.session.root()
  // `$.env.get` takes a literal name.
  const [profile, homeVar] = [await $.env.get('USERPROFILE'), await $.env.get('HOME')]
  const home = platformOf(root.replace(/\\/g, '/')) === 'win32' || (await shareRoot($)) ? profile || homeVar : homeVar || profile
  return home === '' ? undefined : home
}

// Where a file tool's path lands, as the tool reads it (`placedPath`; the S6 review): from the session's working folder,
// `~/` from the home folder. Every file gate judges that path. Git Bash's name for a drive (`/c/x`) may land on that
// drive instead of the working folder's (Phase 3 amendment 17): where a guard refuses that reading, it is the one judged.
async function placed($: EngineInterface, path: string) {
  const landed = placedPath(path, await $.session.cwd(), await homeOf($))
  if (landed === path || !driveAlias(path)) return landed
  const places = await placesOf($)
  const guarded = ambiguousPath(path, places) || isCredentialFile(path, places) || namesArchive(path) || isGovernancePath(path, places) || isMemoryPath(path, places)
  return guarded ? path : landed
}

// Claude Code's credential files a Glob or Grep may walk to (the S6 review): the config folder's, and the default config
// folder's under the home folder.
async function credentialFiles($: EngineInterface, places: Places): Promise<string[]> {
  const home = await homeOf($)
  return [places.config, home === undefined ? undefined : `${home}/.claude`]
    .filter((folder): folder is string => folder !== undefined && folder !== '')
    .map(folder => `${folder.replace(/[\\/]+$/, '')}/.credentials.json`)
}

// It names the unlock for the file tools (design note 1, item 10): a shell write is never unlocked. And the file tools
// themselves (Phase 3 amendment 17): the shell guard takes a command that names a guarded place as a write unless it only
// reads, while a file tool is judged on the one path it is given.
const SHELL_READS_TEXT = 'A command that names it is taken as a write unless each part of it is a plain read (cat, grep, ls, git diff and the like)'
const SHELL_GOVERNANCE_TEXT = `ate: that command writes to the governance surface, which the shell does not write while yolo is off. ${SHELL_READS_TEXT}: for that file ` +
  "use the Read, Edit or Write tool, which are judged exactly. For a rule file, one edit by the Edit or Write tool is allowed by mcp__ate__ate_change's " +
  "unlock of it, on the operator's ask or unasked where the session needs it, for ten minutes in this session (a shell write stays refused); or " +
  'rule files open to the agent by turning yolo on in the /config menu or through mcp__ate__ate_change.'
const SHELL_LOCKED_TEXT = 'ate: that command writes to a place that stays locked in every mode, yolo included; only the add-on writes there. ' +
  `${SHELL_READS_TEXT}: to read a file there use the Read tool.`
// In place of either text above where the command holds a plan checker run that is not the checker's one command
// (`holdsCheckerRun`; Phase 17 fix turn Q, DECISIONS 748 (D) (3), 749 (C) (3)): the deny's kind and event stay.
const CHECKER_ALONE_TEXT = "ate: the plan checker runs alone on its own line: node, the checker's path and one plan file, with nothing joined before or after it (the plan skill's §6). Run each check as its own command."
const HEADLESS_TEXT =
  "ate: a headless Claude Code started from the agent's shell is refused: its /ate commands would count as the operator's. The operator types /ate commands."
const ARCHIVE_SHELL_TEXT =
  "ate: that command names .pre-ate-archive, setup's backup of the rule files; the agent does not read it. The operator can open it by turning yolo on in the /config menu."
const CREDENTIALS_SHELL_TEXT = "ate: that command names Claude Code's credential file; the agent never reads or writes it, in any mode."
const credentialsText = (target: string) => `ate: ${target} is Claude Code's credential file; the agent never reads or writes it, in any mode.`
const ambiguousText = (target: string) =>
  `ate: ${target} is spelled in a way the guards cannot read for sure (the 8.3 short name of a guarded name such as CLAUDE~1.MD, a ` +
  'name of only dots and spaces, a drive with no slash after it such as C:CLAUDE.md, or a volume, device or local share path such as ' +
  "\\\\?\\Volume{...}\\x); it is refused in every mode. Use the file's plain path."
const SHELL_AMBIGUOUS_TEXT =
  'ate: that command names a path spelled in a way the guards cannot read for sure (the 8.3 short name of a guarded name or ' +
  'folder such as CLAUDE~1.MD, a name of only dots and spaces, a drive with no slash after it before a guarded name such as ' +
  'C:CLAUDE.md, or a volume, device or local share path such as \\\\?\\Volume{...}\\x); it is refused in every mode. Use the plain path.'
const ATE_INSTALL_TEXT =
  "ate: changing ATE's install or its settings from the agent's shell is refused, in every mode: the yolo switch and ATE's install " +
  "are the operator's. The operator uses the /config menu or their own terminal."

// ATE's tool's set of yolo, `on` or `off` (design note 1, section 0b; docs/SPEC.md L-104; DECISIONS 560): it sets the
// `/config` row through the add-on's own `$.config.set` (which this add-on's own `config.set` hook does not see), and the
// live switch with it; its caller has checked the word (`ownTo`). A write the settings refuse changes nothing. A session
// with no /config row for the switch (a `claude -p` session lists none) is answered with the routes that work (Phase 3
// amendment 10; docs/SPEC.md L-110).
async function yoloCommand($: EngineInterface, word: string, origin: string): Promise<string> {
  const on = word === 'on'
  // A list that cannot be read decides nothing: the write is tried, and its own error is read.
  const rows = await $.config.list().then(all => all.map(row => row.key), () => null)
  let denied: string | undefined
  if (rows !== null && !rows.includes('ate.yolo')) denied = 'no /config row with key ate.yolo'
  else {
    yoloWriting = true
    try {
      denied = (await $.config.set({ key: 'ate.yolo', value: on })).deny
    } catch (error) {
      denied = error instanceof Error ? error.message : String(error)
    } finally {
      yoloWriting = false
    }
  }
  if (denied !== undefined && /no \/config row/.test(denied)) {
    await log($, { event: 'yolo-unwritten', value: on, why: 'no /config row' })
    return reply(`ATE · yolo not turned ${word}`, [
      'this session has no /config row for ate.yolo',
      '(a claude -p session has none). Nothing changed. Two routes work:',
      '- in an interactive Claude Code session: the /config row;',
      '- from your own terminal, then restart the session:',
      '  claude plugin configure ate@autonomous-task-execution --values-stdin',
      `  given {"yolo":"${String(on)}"} on standard input.`,
    ].join('\n'))
  }
  if (denied !== undefined) {
    const why = redact(denied).slice(0, 200)
    await log($, { event: 'yolo-unwritten', value: on, why })
    return reply(`ATE · yolo not turned ${word}`, `the setting could not be written (${why}). Nothing changed.`)
  }
  await yoloSet($, on, origin)
  return on
    ? reply('ATE · yolo on', 'rule files, settings, hooks and skills are open to the agent, and each change is logged. The /config menu turns it off.')
    : reply('ATE · yolo off', 'rule files, settings, hooks and skills are refused to the agent again. The /config menu turns it on.')
}

// A change of yolo that was written: the live switch, the mark that the person chose, and the line.
async function yoloSet($: EngineInterface, on: boolean, origin: string) {
  await update($, yoloLive, () => ({ on, over: yoloSetting }))
  await $.store.set(YOLO_TOLD, true)
  await log($, { event: on ? 'yolo-on' : 'yolo-off', origin })
}

// The refusal for a file-writing tool aimed at the governance surface, or null to let it run (docs/SPEC.md L-47,
// L-100, L-103). A rule file's refusal names the way through; in yolo the write is passed on, with a `yolo-allow`
// line. A place locked in every mode (the add-on's own folder, ATE's records, setup's backup) and Claude Code's
// credential file are refused in both modes. Claude Code's memory folder is judged by `memoryRefusal`. A path the guards
// cannot read for sure is refused first, in every mode (`ambiguousPath`; Phase 3 amendments 13 and 16). A file of the
// credential file's name, and a path naming setup's backup, are refused as the readers and the shell refuse them (Phase 3
// amendment 15).
async function refusal($: EngineInterface, tool: string, target: string) {
  const places = await placesOf($)
  if (ambiguousPath(target, places)) return { deny: ambiguousText(target) }
  if (isCredentialFile(target, places)) return { deny: credentialsText(target) }
  const archive = namesArchive(target)
  if (!archive && !isGovernancePath(target, places)) return isMemoryPath(target, places) ? memoryRefusal($, tool, target) : null
  if (archive || !yoloAllows(target, places)) {
    return { deny: `ate: ${target} is governance surface that stays locked in every mode, yolo included; only the add-on writes here.` }
  }
  if (await yoloOn($)) {
    await log($, { event: 'yolo-allow', tool, target, why: 'governance' })
    return null
  }
  return {
    deny: `ate: ${target} is governance surface, locked while yolo is off. One edit of it is allowed by mcp__ate__ate_change's unlock of ` +
      `${await relative($, target)}, on the operator's ask or unasked where the session needs it, for ten minutes in this session; or rule ` +
      'files open to the agent by turning yolo on in the /config menu or through mcp__ate__ate_change.',
  }
}

// A plan page's publish (Phase 17 fix turns T and T3; DECISIONS 773 (3), 780, scope item I): every Artifact call that
// names `todo-ops/<NAME>/plan.html` below the root as a source, whatever its action (`sourcesOf`), by any spelling of its
// path (`planPageOf`), is refused until a look at the file as it now stands is on record. A look is a Read of the whole
// file by the session or any helper, in one Read or in parts (each from its `offset` through its `limit`, or the Read
// tool's own reach of READ_REACH lines where none is given, or through the last line the host's partial-view note names;
// together reaching every line; the Read tool cuts no long line, by fix turn T3's
// experiment), kept by the file's SHA-256 where the file was the same before the Read ran and after it (`lookBefore`,
// `lookTaken`, `lookKey`); a browser tool's open of the file is not traced, so it is no look. The publish compares that
// hash with the file now: any change after the look, ATE's own status-block write among them (`pageWritten`), needs a
// look after it. A call that names no source path (a read, a list, an open, a delete, a pin, a quickstart) goes on as
// before; where the Artifact tool is not offered, nothing calls it.
const READ_REACH = 2000
const PLAN_PAGE = /^todo-ops\/[^/]+\/plan\.html$/i
const lookKey = (root: string, rel: string) => `look:${rootKey(root)}:${rel.toLowerCase()}`
// The page a path names, by any spelling of it: the path where the file tool lands it (`placed`), read as the guards read
// a path (`normalOf`: backslashes slashed, repeated separators one, `.` and `..` resolved, a drive's other names the
// drive), and named from the root (`rel`) where it lies below it, the root compared in one case on Windows. `odd`: on
// Windows, a path that may be the page by a short name (`PLAN~1.HTM`), which no spelling settles: read name by name from
// its start, as `shortIntoPlace` reads a place, each of the root's names, then `todo-ops`, any one name and `plan.html`,
// is that name (any case) or a short name that may stand for it (`mayBeShortFor`), and at least one of them is short.
async function planPageOf($: EngineInterface, path: unknown): Promise<{ rel: string; odd: boolean } | null> {
  if (typeof path !== 'string' || path.trim() === '') return null
  const root = normalOf(slashed(await $.session.root()))
  const win = platformOf(root) === 'win32'
  const full = normalOf(await placed($, path), true, win)
  const fold = (text: string) => (win ? text.toLowerCase() : text)
  const below = fold(full.slice(0, root.length)) === fold(root) && full.charAt(root.length) === '/'
  const rel = below ? full.slice(root.length + 1) : full
  if (PLAN_PAGE.test(rel)) return { rel, odd: false }
  const names = full.split('/')
  const rootNames = root.split('/')
  const wanted: (string | null)[] = [...rootNames, 'todo-ops', null, 'plan.html']
  if (!win || names.length !== wanted.length) return null
  let short = false
  for (const [at, want] of wanted.entries()) {
    const name = names[at] ?? ''
    if (want === null || name.toLowerCase() === want.toLowerCase()) continue
    if (!mayBeShortFor(name, want)) return null
    short = true
  }
  return short ? { rel, odd: true } : null
}
// The page's hash before a Read of it runs (null: no page, or no file), so the look is the file the Read showed.
async function lookBefore($: EngineInterface, e: { file_path?: unknown }): Promise<{ rel: string; sha256: string } | null> {
  try {
    const page = await planPageOf($, e.file_path)
    if (page === null || page.odd) return null
    const path = `${slashed(await $.session.root())}/${page.rel}`
    return (await $.fs.exists(path)) ? { rel: page.rel, sha256: sha256Text(await $.fs.read(path)) } : null
  } catch (error) {
    noted($, 'the plan page could not be read before a Read of it')(error)
    return null
  }
}
// A Read the host cut short at its token cap carries its note ("PARTIAL view … showing lines 1-337 of 1001 total (…
// tokens, cap 25000)", lens 2's executed record; Phase 18 fix turn D, B-3-2): it shows only those lines, and one whose
// note names no lines shows none that count. Reads in parts of one unchanged file add up, kept as spans by its SHA-256
// (`lookPartsKey`), and the look is kept once they reach every line.
const PARTIAL_VIEW = /PARTIAL view/i
const SHOWN_LINES = /showing lines (\d+)\s*-\s*(\d+) of \d+/i
const lookPartsKey = (root: string, rel: string) => `lookparts:${rootKey(root)}:${rel.toLowerCase()}`
function shownSpan(result: ToolCallResult, from: number, to: number): [number, number] | null {
  const texts = resultTexts(result).join('\n')
  if (!PARTIAL_VIEW.test(texts)) return [from, to]
  const shown = SHOWN_LINES.exec(texts)
  if (shown === null) return null
  const span: [number, number] = [Math.max(from, Number(shown[1])), Math.min(to, Number(shown[2]))]
  return span[0] <= span[1] ? span : null
}
const mergedSpans = (spans: [number, number][]) => [...spans].sort((a, b) => a[0] - b[0]).reduce<[number, number][]>((kept, span) => {
  const last = kept[kept.length - 1]
  if (last !== undefined && span[0] <= last[1] + 1) last[1] = Math.max(last[1], span[1])
  else kept.push([span[0], span[1]])
  return kept
}, [])
async function lookTaken($: EngineInterface, e: { offset?: unknown; limit?: unknown }, result: ToolCallResult, before: { rel: string; sha256: string } | null): Promise<void> {
  try {
    if (before === null || result.deny !== undefined || (result as { isError?: unknown }).isError === true) return
    const root = slashed(await $.session.root())
    const text = await $.fs.read(`${root}/${before.rel}`)
    const sha256 = sha256Text(text)
    if (sha256 !== before.sha256) return
    const lines = lineCount(text)
    const from = typeof e.offset === 'number' && e.offset > 1 ? e.offset : 1
    const reach = typeof e.limit === 'number' ? e.limit : READ_REACH
    const span = shownSpan(result, from, from + reach - 1)
    if (span === null) return
    const held = await keyedRead($, lookPartsKey(root, before.rel))
    const parts = typeof held === 'string' ? (JSON.parse(held) as { sha256?: unknown; spans?: unknown }) : null
    const spans = mergedSpans([...(parts?.sha256 === sha256 && Array.isArray(parts.spans) ? (parts.spans as [number, number][]) : []), span])
    const [first] = spans
    const whole = spans.length === 1 && first !== undefined && first[0] <= 1 && first[1] >= lines
    if (!whole) {
      await keyedSet($, lookPartsKey(root, before.rel), JSON.stringify({ sha256, spans }))
      return
    }
    await keyedSet($, lookKey(root, before.rel), JSON.stringify({ sha256, at: await $.clock.now() }))
  } catch (error) {
    noted($, 'a look at the plan page could not be kept')(error)
  }
}
// The local files an Artifact call sends out (the tool's input schema): its `file_path`, each of `file_paths` (an asset
// upload), and each source of `files` (a map's string or `{ from }`, a list's `{ path }`), a relative one read from
// `root` where it is given. An `{ artifact, path }` source, a list's item or a map's value, copies another artifact's
// published file, no local one, so it is never read as one (fix turn T5; validator 96's line 26), but only where its
// `artifact` is a non-empty string, as the tool's schema has it: any other entry's `path` or `from` is a local source
// (DECISIONS 797 (2)).
function sourcesOf(e: Record<string, unknown>): string[] {
  const base = typeof e.root === 'string' && e.root !== '' ? e.root.replace(/[\\/]+$/, '') : null
  const theirs = (artifact: unknown) => typeof artifact === 'string' && artifact.trim() !== ''
  const local = (source: unknown) => (theirs(objectOf(source).artifact) ? {} : objectOf(source))
  const listed = Array.isArray(e.files) ? e.files.map(item => local(item).path)
    : Object.values(objectOf(e.files)).map(value => (typeof value === 'string' ? value : local(value).from))
  const sourced = listed.flatMap(path => (typeof path !== 'string' || path === '' ? [] : [base !== null && !/^([A-Za-z]:|[\\/~])/.test(path) ? `${base}/${path}` : path]))
  return [e.file_path, ...(Array.isArray(e.file_paths) ? e.file_paths : []), ...sourced].filter((path): path is string => typeof path === 'string')
}
// A text's lines as the Read tool numbers them: a newline at its end starts no line.
const lineCount = (text: string) => text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
// A page longer than the Read tool's own reach is read whole only by a Read whose `limit` reaches its last line, so its
// refusal says so (fix turn T5; validator 96's line 26).
const reachText = (lines: number) => (lines <= READ_REACH ? '' : `the file has ${lines} lines, more than the Read tool reads with no \`limit\` ` +
  `(${READ_REACH}), so its whole Read gives a \`limit\` of ${lines} or more, from line 1; `)
const lookRefusedText = (rel: string, why: 'no-look' | 'changed', lines: number) =>
  `ate: ${rel} has no look at its final file on record (${why === 'no-look' ? 'no whole Read of it is kept' : 'it changed after the last whole Read of it'}): ` +
  'read the whole file, in one Read or in parts that together reach every line (a Read the host cuts short at its token cap counts for the lines it ' +
  `shows), or have the pictures checker look at it, then publish again; ${reachText(lines)}ATE's own status-block write changes the file ` +
  "too, so a look after it is needed. This refusal is ATE's, not the host's: publish again once the look is made."
const spellingRefusedText = (rel: string) =>
  `ate: ${rel} may be a plan page, but its spelling cannot be read as one path (a Windows short name stands in it): name the page by its ` +
  "own path, todo-ops/<NAME>/plan.html, read the whole file, then publish again. This refusal is ATE's, not the host's: publish again by that " +
  'path once the look is made.'
async function publishRefusal($: EngineInterface, e: Record<string, unknown>): Promise<{ deny: string } | null> {
  if (offHere) return null
  const root = slashed(await $.session.root())
  for (const source of sourcesOf(e)) {
    const page = await planPageOf($, source)
    if (page === null) continue
    if (page.odd) {
      await log($, { event: 'publish-refused', path: page.rel, why: 'spelling', agentId: e.agentId }, root)
      return { deny: spellingRefusedText(page.rel) }
    }
    const now = (await $.fs.exists(`${root}/${page.rel}`)) ? await $.fs.read(`${root}/${page.rel}`) : null
    if (now === null) continue
    const held = await keyedRead($, lookKey(root, page.rel))
    const look = typeof held === 'string' ? (JSON.parse(held) as { sha256?: unknown }) : null
    if (look?.sha256 === sha256Text(now)) continue
    const why = look === null ? 'no-look' : 'changed'
    await log($, { event: 'publish-refused', path: page.rel, why, agentId: e.agentId }, root)
    return { deny: lookRefusedText(page.rel, why, lineCount(now)) }
  }
  return null
}

// The small change's redraw (Phase 17 fix turn T6; DECISIONS 798 (B) (1), 550, 773 (3); validator 95's step 6): the run's
// page (`plan.html` in its ledger's folder) and whether a tool's path names it (`planPageOf`; a short name's spelling is
// not read as it). A Write or an Edit of it that went through, by the session or a helper, marks it written at the plan as
// it then stands (`pageRedrawn`, the mark's `seq` counting the writes); the plan checker's run on it marks that write
// checked at the run's own result, never at the host's leave to run it (DECISIONS 800 (1); `pageCheckStart`,
// `pageChecked`): a result with no deny and no error whose output holds the checker's `Page: PASS` line and no `Page:
// FAIL`, with no write of the page between the run's start and its result and the plan unchanged since the write. ATE's
// own status-block write is no tool call, so it marks nothing. A claim is refused while the mark is not checked at the
// plan as it now stands, or the page is gone (DECISIONS 800 (2): a redraw writes it anew) (`pageUnredrawn`): the page's
// path from the root, else null; a read that fails throws, and the claim is refused for it. A run stored with no mark
// (armed before it, or armed with no page) is refused nothing.
async function runPage($: EngineInterface, loop: LoopState): Promise<{ full: string; rel: string }> {
  const full = `${slashed(opsOf(loop.ledgerPath))}/plan.html`
  return { full, rel: await relative($, full) }
}
async function namesRunPage($: EngineInterface, loop: LoopState, path: unknown): Promise<boolean> {
  const page = await planPageOf($, path)
  return page !== null && !page.odd && page.rel.toLowerCase() === (await runPage($, loop)).rel.toLowerCase()
}
// The checked mark is read against the page itself (Phase 18 fix turn P, V98-2): its content outside ATE's own status
// block, which ATE rewrites at every record write (`pageWritten`), as a SHA-256 (`pageBodyHash`), kept at each passing
// check and at the arm's seed; a page that now differs, a write by a shell among them, owes its check again. Read as the
// add-on's own files are (`readOwn`; L-125, L-126): a page that lands through a link or outside the root throws, so the
// claim is refused for it, never taken.
async function pageBodyHash($: EngineInterface, full: string): Promise<string> {
  const lf = (await readOwn($, full)).replace(/\r\n/g, '\n')
  return sha256Text(rewriteStatus(lf, '').page ?? lf)
}
async function pageUnredrawn($: EngineInterface, loop: LoopState): Promise<string | null> {
  const mark = loop.pageMark ?? null
  if (mark === null) return null
  const page = await runPage($, loop)
  if (!(await $.fs.exists(page.full))) return page.rel
  if (!mark.checked || mark.plan !== (await planHashRead($, loop))) return page.rel
  return mark.page === undefined || mark.page === (await pageBodyHash($, page.full)) ? null : page.rel
}
// Which step a claim the redraw refuses owes (Phase 17 fix turn T8b; DECISIONS 807 (B)): `check`, where the page is there
// and the plan's hash at its last write is the plan's now, a write no passing check marked; else `redraw`. Its
// `item-refused` line carries it, the mark's `seq` and `checked`, and `planSame` (null where the plan cannot be read; no
// hash is printed).
async function redrawOwed($: EngineInterface, loop: LoopState): Promise<{ owed: 'check' | 'redraw'; seq: number | null; checked: boolean | null; planSame: boolean | null }> {
  const mark = loop.pageMark ?? null
  const planSame = mark === null ? null : await planHashRead($, loop).then(plan => plan === mark.plan, () => null)
  const full = (await runPage($, loop)).full
  const there = await $.fs.exists(full).catch(() => false)
  // A checked page whose content changed since its check (fix turn P, V98-2) owes the check alone too.
  const changed = there && mark?.checked === true && mark.page !== undefined && await pageBodyHash($, full).then(page => page !== mark.page, () => false)
  const owed = there && planSame === true && (mark?.checked === false || changed) ? 'check' : 'redraw'
  return { owed, seq: mark?.seq ?? null, checked: mark?.checked ?? null, planSame }
}
async function pageRedrawn($: EngineInterface, path: unknown, result: ToolCallResult): Promise<void> {
  try {
    if (result.deny !== undefined || (result as { isError?: unknown }).isError === true) return
    const loop = await load($)
    if (loop === null || !loop.armed || (loop.pageMark ?? null) === null || !(await namesRunPage($, loop, path))) return
    const plan = await planHash($, loop)
    await change($, now => (now !== null && now.armed && now.epoch === loop.epoch && (now.pageMark ?? null) !== null
      ? { ...now, pageMark: { plan, checked: false, seq: (now.pageMark?.seq ?? 0) + 1 } } : undefined), true)
  } catch (error) {
    noted($, "the plan page's write could not be marked")(error)
  }
}
// A shell's write of the run's page (Phase 18 fix turn U; validator 107's step 5): a Bash or PowerShell call the host
// did not deny that changed the page's body (`pageBodyHash`, outside ATE's status block), read before the call and after
// it while a run is armed with a mark here, marks the write as `pageRedrawn` marks one; the plan checker's own run is its
// check alone (`pageCheckStart`), and ATE's own status-block write moves nothing. Neither throws past the call.
type ShellPage = { epoch: number | null; page: string | null }
async function shellPageBefore($: EngineInterface): Promise<ShellPage | null> {
  try {
    const loop = await load($)
    if (loop === null || !loop.armed || (loop.pageMark ?? null) === null) return null
    const full = (await runPage($, loop)).full
    return { epoch: loop.epoch ?? null, page: (await $.fs.exists(full)) ? await pageBodyHash($, full) : null }
  } catch (error) {
    noted($, 'the plan page could not be read before a shell call')(error)
    return null
  }
}
async function shellPageWritten($: EngineInterface, before: ShellPage | null, result: ToolCallResult): Promise<void> {
  try {
    if (before === null || result.deny !== undefined) return
    const loop = await load($)
    if (loop === null || !loop.armed || (loop.epoch ?? null) !== before.epoch || (loop.pageMark ?? null) === null) return
    const full = (await runPage($, loop)).full
    if (!(await $.fs.exists(full)) || (await pageBodyHash($, full)) === before.page) return
    const plan = await planHash($, loop)
    await change($, now => (now !== null && now.armed && now.epoch === loop.epoch && (now.pageMark ?? null) !== null
      ? { ...now, pageMark: { checked: false, plan, seq: (now.pageMark?.seq ?? 0) + 1 } } : undefined), true)
  } catch (error) {
    noted($, "the plan page's shell write could not be marked")(error)
  }
}
// The planning page's publish (Phase 18 fix turn A; DECISIONS 813 (B), 545, 773 (3)): with no run armed here (planning
// and refine), a Write or an Edit of a plan page that went through, by the session or a helper, marks it owed (a run's
// own write too, which the turn's end then drops)
// (`pageOwed`); a publish of it that went through clears the mark (`pagePublished`). At a main turn's end with no prompt
// of ATE's pending (else at a later main turn's end; DECISIONS 892 (6)) the page still owed gets one prompt to publish it
// now, without asking leave, after a whole Read of the final file, which the publish's
// gate asks too (`publishRefusal`); or, with no Artifact tool or a publish the host refused, to say the page is the file
// (`pageOwedTold`). Once per write; a run armed meanwhile drops the mark, since its page is the run's own redraw. None
// of the three throws past its call.
async function pageOwedWritten($: EngineInterface, path: unknown, result: ToolCallResult): Promise<void> {
  try {
    if (offHere || result.deny !== undefined || (result as { isError?: unknown }).isError === true) return
    const page = await planPageOf($, path)
    if (page === null || page.odd) return
    await update($, pageOwed, () => ({ rel: page.rel, told: false }))
  } catch (error) {
    noted($, "the plan page's write could not be marked owed")(error)
  }
}
async function pagePublished($: EngineInterface, e: Record<string, unknown>, result: ToolCallResult): Promise<void> {
  try {
    if (result.deny !== undefined || (result as { isError?: unknown }).isError === true) return
    const held = await read($, pageOwed)
    if (held === null) return
    for (const source of sourcesOf(e)) {
      const page = await planPageOf($, source)
      if (page !== null && !page.odd && page.rel.toLowerCase() === held.rel.toLowerCase()) return void (await update($, pageOwed, () => null))
    }
  } catch (error) {
    noted($, "the plan page's publish could not be noted")(error)
  }
}
// The Claude Artifacts server's publish (Phase 18 fix turn U; validator 107's finding 2), gated and noted as the Artifact
// tool's: its `publish_files` names its local files as a list's `path`, which `sourcesOf` reads; its `publish_version`
// sends a page's whole text as `content`, read here as a publish of the planning page owed or the run's page where it is
// that file's text as it now stands. Its `edit_version` patches the published copy and names no local file.
async function versionSources($: EngineInterface, e: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (offHere || typeof e.content !== 'string') return {}
  const root = slashed(await $.session.root())
  const loop = await load($)
  const text = (value: string) => value.replace(/\r\n/g, '\n').trimEnd()
  for (const rel of [(await read($, pageOwed))?.rel, loop?.armed === true ? (await runPage($, loop)).rel : undefined]) {
    if (typeof rel !== 'string' || !(await $.fs.exists(`${root}/${rel}`))) continue
    if (text(await $.fs.read(`${root}/${rel}`)) === text(e.content)) return { file_path: `${root}/${rel}` }
  }
  return {}
}
async function pageOwedTold($: EngineInterface): Promise<void> {
  try {
    const held = await read($, pageOwed)
    if (held === null || held.told || offHere) return
    const root = slashed(await $.session.root())
    if ((await load($))?.armed === true || !(await $.fs.exists(`${root}/${held.rel}`))) return void (await update($, pageOwed, () => null))
    // A prompt of ATE's pending at this end (one this end sent, `sendOwedSent`, `clearOwedSent`, or one no turn has taken
    // yet) holds the page's prompt, owed and untold, for a later main turn's end with none pending (DECISIONS 892 (6)).
    if ((await read($, kickPending)) !== null) return
    await update($, pageOwed, () => ({ ...held, told: true }))
    await log($, { event: 'publish-owed', path: held.rel }, root)
    const text = `ATE: the plan page, ${held.rel}, was written and is not published. Publish it now as a private page, without asking the operator first ` +
      '(a private page can be undone, and the operator shares it only when they choose): once its page check and its checkers are done, read the final ' +
      "file whole after its last change, then publish it with the Artifact tool, or with the Claude Artifacts server's publish_files where your tool " +
      'list offers that server instead, at its one link where it has one. Where your tool list offers neither, or the host refused the publish, say ' +
      `so in the chat: the page is the file, ${held.rel}, opened in a browser.`
    $.clock.after(0, () => void $.prompt.submit({ text }))
  } catch (error) {
    noted($, "the plan page's publish prompt could not be sent")(error)
  }
}
// A Bash or PowerShell command that is the plan checker's one command on the run's page (`planCheckerRun`), at its
// start: the run's arming and the mark's write count then, or null for any other command or no mark.
type PageCheck = { epoch: number | null; seq: number }
async function pageCheckStart($: EngineInterface, command: unknown, shell: 'bash' | 'powershell'): Promise<PageCheck | null> {
  try {
    if (typeof command !== 'string') return null
    const loop = await load($)
    const mark = loop?.pageMark ?? null
    if (loop === null || !loop.armed || mark === null) return null
    const word = planCheckerRun(command, await placesOf($), shell)
    if (word === null || !(await namesRunPage($, loop, word.replace(/^["']|["']$/g, '')))) return null
    return { epoch: loop.epoch ?? null, seq: mark.seq }
  } catch (error) {
    noted($, 'the plan page check could not be read at its start')(error)
    return null
  }
}
// The plan checker passed, as its own result shows (DECISIONS 800 (1)): no deny and no error (the host's denial, and a
// run that exits other than 0, which the checker does on all but `Page: PASS`), and its output, the result's text
// (`result`, `text`, or a list of text parts), has the line `Page: PASS` and none that begins `Page: FAIL`.
function checkerPassed(result: ToolCallResult): boolean {
  if (result.deny !== undefined || (result as { isError?: unknown }).isError === true) return false
  const lines = resultTexts(result).join('\n').split(/\r?\n/).map(line => line.trim())
  return lines.includes('Page: PASS') && !lines.some(line => line.startsWith('Page: FAIL'))
}
// The texts a tool's result carries (its `result`, `text` or `content`, a list's items and their `text`): the checker's
// output and the Read tool's partial-view note are read from them.
function resultTexts(result: ToolCallResult): string[] {
  const texts: string[] = []
  const gather = (value: unknown, depth: number) => {
    if (typeof value === 'string') texts.push(value)
    else if (Array.isArray(value) && depth < 3) value.forEach(item => gather(item, depth + 1))
    else if (value !== null && typeof value === 'object' && depth < 3) gather((value as { text?: unknown }).text, depth + 1)
  }
  gather((result as { result?: unknown }).result, 0)
  gather((result as { text?: unknown }).text, 0)
  gather((result as { content?: unknown }).content, 0)
  return texts
}
// At the checker's result: the write the run started on is marked checked, where it passed, no write came between its
// start and its result (the same `seq`), and the plan is unchanged since that write; with the page's content as it then
// stands (`page`; fix turn P, V98-2), so a checked page changed since by a shell is checked again the same way.
async function pageChecked($: EngineInterface, start: PageCheck | null, result: ToolCallResult): Promise<void> {
  try {
    if (start === null || !checkerPassed(result)) return
    const loop = await load($)
    if (loop === null) return
    const plan = await planHash($, loop)
    const page = await pageBodyHash($, (await runPage($, loop)).full)
    await change($, now => (now !== null && now.armed && (now.epoch ?? null) === start.epoch && (now.pageMark ?? null) !== null
      && now.pageMark?.seq === start.seq && now.pageMark.plan === plan && (!now.pageMark.checked || now.pageMark.page !== page)
      ? { ...now, pageMark: { ...now.pageMark, checked: true, page } } : undefined), true)
  } catch (error) {
    noted($, 'the plan page check could not be marked')(error)
  }
}

// Claude Code's memory folder (design note 1, item 10; decision 12; docs/SPEC.md L-113): its notes load as instructions
// in every later session, so while a run is armed here and yolo is off the agent's file tools are refused there, naming
// the unlock. In yolo the write is passed on with a `yolo-allow` line; with nothing armed it passes.
async function memoryRefusal($: EngineInterface, tool: string, target: string) {
  const loop = await load($)
  if (loop === null || !loop.armed) return null
  if (await yoloOn($)) {
    await log($, { event: 'yolo-allow', tool, target, why: 'memory' })
    return null
  }
  return {
    deny: `ate: ${target} is in Claude Code's memory folder, whose notes load as instructions in later sessions; while a run is armed ` +
      `with yolo off it is locked. One edit of it is allowed by mcp__ate__ate_change's unlock of ${await relative($, target)}, on the operator's ` +
      'ask or unasked where the session needs it, for ten minutes in this session; or it opens to the agent by turning yolo on in the /config ' +
      'menu or through mcp__ate__ate_change.',
  }
}

// The refusal for a reading tool (Read, Glob, Grep) given these paths and patterns, or null to let it run (design note
// 1, item 5; decision 18; docs/SPEC.md L-102): setup's backup is refused outside yolo (its copies would load as
// instructions, and a secret in them would reach the transcript), and passed on with a line in yolo; Claude Code's
// credential file is refused in every mode, and so is a path or pattern the guards cannot read for sure (Phase 3
// amendment 13). The texts are read as written and where the tool lands them; a Glob or Grep is judged on what it walks
// too (`walkOf`), and one that may reach the credential file is refused in every mode (the S6 review).
async function readRefusal($: EngineInterface, tool: string, texts: string[], agentId: string | undefined, walks: Walk[] = []) {
  const places = await placesOf($)
  const named = [...texts, ...walks.map(walk => walk.glob)].filter(text => typeof text === 'string' && text !== '')
  const ambiguous = named.find(text => ambiguousPath(text, places))
  if (ambiguous !== undefined) {
    await log($, { event: 'guard-deny', tool, target: ambiguous, why: 'ambiguous', agentId })
    return { deny: ambiguousText(ambiguous) }
  }
  const credential = named.find(text => isCredentialFile(text, places))
  const archive = named.find(namesArchive)
  if (credential === undefined && walks.length > 0) {
    const files = await credentialFiles($, places)
    const reach = walks.find(walk => files.some(file => globMayRead(walk.glob, file)))
    if (reach !== undefined) {
      await log($, { event: 'guard-deny', tool, target: reach.shown, why: 'credentials', agentId })
      return {
        deny: `ate: ${tool} of ${reach.shown} may reach Claude Code's credential file; the agent never reads it, in any mode. Search a narrower folder or pattern.`,
      }
    }
  }
  if (credential === undefined && archive === undefined) return null
  if (credential === undefined && (await yoloOn($))) {
    await log($, { event: 'yolo-allow', tool, target: archive, why: 'archive', agentId })
    return null
  }
  const target = credential ?? archive ?? ''
  await log($, { event: 'guard-deny', tool, target, why: credential === undefined ? 'archive' : 'credentials', agentId })
  return {
    deny: credential === undefined
      ? `ate: ${target} is inside .pre-ate-archive, setup's backup of the rule files; the agent does not read it. The operator can open it by turning yolo on in the /config menu.`
      : credentialsText(target),
  }
}

// The shell guard (docs/SPEC.md L-47, L-101): a command that names Claude Code's credential file, writes to the
// governance surface, starts a headless Claude Code (item 6) or names setup's backup is refused, with a `guard-deny`
// line. In yolo a rule-file write, a headless Claude Code and a read of the backup are passed on, with one `yolo-allow`
// line; the credential file, a write that names a place locked in every mode, and a `claude plugin` command that
// changes ATE's install or its settings (Phase 3 amendment 9; docs/SPEC.md L-109) are refused in both modes. Null lets
// the reserve rule judge the command.
async function shellGuard($: EngineInterface, tool: string, command: string, agentId?: string) {
  const places = await placesOf($)
  const shown = redact(command).slice(0, 200)
  const deny = async (why: string, reason: string) => {
    await log($, { event: 'guard-deny', tool, command: shown, why, agentId })
    return { decision: 'deny' as const, reason }
  }
  // Every check reads each of the command's readings (`shellReadings`; Phase 3 amendments 13 and 15). A path the guards
  // cannot read for sure is refused first, in every mode, as the file tools refuse it. The command runs in the session's
  // working folder, whether or not that is the session's root (Phase 3 amendment 23): it is read from that folder, so a
  // relative word is judged by the place it lands on, as the file tools judge that path (the S6 review). The folder
  // reaches each check as a value (Phase 3 amendment 24): nothing is written before the command's text, so no folder's
  // name (a backtick, a quote, a dollar sign) changes how the command reads.
  //
  // Each shell reads its own escapes (Phase 3 amendment 17): a backslash is a path's separator in PowerShell and an
  // escape in bash. The Monitor tool's shell is not known, so its command is read both ways. The write guard is a read
  // allowlist: a command that names a guarded place is a write unless every segment of it only reads. A place locked in
  // every mode is judged on its own: named by a command that does not only read, it is refused in yolo too.
  const cwd = await $.session.cwd()
  const shell = tool === 'Bash' ? 'bash' : tool === 'PowerShell' ? 'powershell' : undefined
  // The plan checker's one command (`planCheckerRun`): every check judges `node <plan file>` in its place, so the plan
  // file is read as any other word is, and a use that passes writes one `checker-run` line.
  const plan = planCheckerRun(command, places, shell)
  const judged = plan === null ? command : `node ${plan}`
  if (shellUnclear(judged, places, shell, cwd)) return deny('ambiguous', SHELL_AMBIGUOUS_TEXT)
  if (namesCredentials(judged) || namesCredentials(cwd)) return deny('credentials', CREDENTIALS_SHELL_TEXT)
  if (changesAteInstall(judged, shell)) return deny('ate-install', ATE_INSTALL_TEXT)
  const writes = shellWritesGovernance(judged, places, shell, cwd)
  const locked = shellNamesLocked(judged, places, shell, cwd) && (writes || !shellReadsOnly(judged, places, shell, cwd))
  const headless = startsHeadlessClaude(judged, shell)
  const archive = !writes && !locked && (namesArchive(judged) || namesArchive(cwd))
  if (!writes && !locked && !headless && !archive) {
    if (plan !== null) await log($, { event: 'checker-run', tool, plan: redact(plan.replace(/^["']|["']$/g, '')), agentId })
    return null
  }
  // A plan checker run joined to anything else is refused as before, in words that name its one-line rule.
  const joined = plan === null && holdsCheckerRun(command, places, shell)
  if (!(await yoloOn($))) {
    if (writes || locked) return deny('governance', joined ? CHECKER_ALONE_TEXT : SHELL_GOVERNANCE_TEXT)
    return headless ? deny('headless', HEADLESS_TEXT) : deny('archive', ARCHIVE_SHELL_TEXT)
  }
  if (locked) return deny('locked', joined ? CHECKER_ALONE_TEXT : SHELL_LOCKED_TEXT)
  const why = [writes ? 'governance' : '', headless ? 'headless' : '', archive ? 'archive' : ''].filter(each => each !== '')
  await log($, { event: 'yolo-allow', tool, command: shown, why: why.join(', ') })
  return null
}

function refuseShell() {
  return { decision: 'deny' as const, reason: 'ate: the shell guard failed, so the command is refused.' }
}

function refuse() {
  return { deny: 'ate: the governance guard failed, so the edit is refused.' }
}

// ---- The unlock (design note 1, item 10; decisions 11 and 21; docs/SPEC.md L-111, L-112) ------------------------

const UNLOCK_MS = 10 * 60_000
const UNLOCK_LOG = 'unlock.log.jsonl'
const UNLOCK_USAGE = refusedReply('unlock', 'unlock needs the path of one rule file')
// `seen`: the run's arming and the counts of its changes and of the changes made with no run when the unlock was made, so
// the tool's undo takes back the newest of the unlock and a setting change first; `foot`: the footer line's id, for
// ATE's tool's unlock (Phase 18 fix turn K).
type Unlock = { id: string; session: string; path: string; key: string; rel: string; until: number; seen?: { epoch: number | null; changes: number; idle: number }; foot?: string }
let unlocks = 0
// The unlocks spent or expired in this load: each is closed once, though two tool calls race through their awaits.
const closedUnlocks = new Set<string>()
let unlockWrites: Promise<void> = Promise.resolve()

// A time as the unlock's texts give it: UTC, to the second.
const timeOf = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')

// A path as the unlock reads it: full (a relative one is from the session's root), and read as the guards read it
// (`normalOf`: slashed, its prefix dropped, `.` and `..` resolved, the trailing dots and spaces Windows drops cut from each
// name); its key is that, in one case on Windows, as the file system compares names there. `rel` is how a person reads
// it: from the root, or full outside it. On Windows a drive's other names are read as the drive (Phase 3 amendment 17), so
// an unlock typed as `\\localhost\C$\x` or `/c/x` is the plain path's; elsewhere `/mnt/c` is a folder, kept as written.
async function unlockForm($: EngineInterface, path: string) {
  const root = (await $.session.root()).replace(/\\/g, '/')
  const slashed = path.replace(/\\/g, '/')
  const full = /^([A-Za-z]:\/|\/)/.test(slashed) ? slashed : `${root}/${slashed}`
  const normal = normalOf(full, true, platformOf(root) === 'win32')
  return { normal, key: platformOf(root) === 'win32' ? normal.toLowerCase() : normal, rel: await relative($, normal) }
}

// What an unlock can pass: a rule file the guard refuses (never a place locked in every mode, never the credential
// file), or a file in Claude Code's memory folder.
const unlockable = (path: string, places: Places) => (isGovernancePath(path, places) && yoloAllows(path, places)) || isMemoryPath(path, places)

// Whether a path lands where it is written: the file, or where it is not there yet, its nearest folder that is. Inside
// the session's root by the add-on's own rule (`ownFile`); outside it, its real path is the one written. One with a link
// on its way, and one the engine does not place, do not.
async function landsAsWritten($: EngineInterface, normal: string): Promise<boolean> {
  const root = (await $.session.root()).replace(/\\/g, '/')
  const lands = (each: string) => $.fs.stat(each, { resolve: true }).then(stat => stat.realPath, () => undefined)
  let at = normal
  while (!(await $.fs.exists(at))) {
    const cut = at.lastIndexOf('/')
    if (cut <= 0) return false
    at = at.slice(0, cut)
  }
  if (samePath(at, root)) return true
  const platform = platformOf(root)
  const real = await lands(at)
  if (ownFile(root, await lands(root), at, real, platform)) return true
  const plain = (each: string) => each.replace(/\\/g, '/').replace(/\/+$/, '')
  return real !== undefined && (platform === 'win32' ? samePath(plain(real), plain(at)) : plain(real) === plain(at))
}

// ATE's tool's unlock of a path, yolo off, in the session that holds the run (`operatorAct`): one edit
// of that file by the agent's Write, Edit or NotebookEdit tool, within 10 minutes, in this session only. Refused, with
// nothing held, for a place locked in every mode, the credential file, a folder, a path no file guard refuses and one
// with a link on its way. The unlock's line is written first; one that cannot be written refuses the unlock. A run this
// session drives that halted after the agent was refused that path is resumed by it (`unlockResume`).
// An unlock asked for through ATE's tool, its act's check passed: in yolo the rule files are open already
// (design note 1, section 0b), and an unlock is not needed; else `unlockCommand`.
async function unlockAsked($: EngineInterface, path: string, origin: string, claude = false): Promise<string> {
  if (await yoloOn($)) {
    await log($, { event: 'unlock-not-needed', path })
    return reply('ATE · yolo on', 'no unlock is needed; rule files are open to the agent, and each change is logged.')
  }
  return unlockCommand($, path, origin, claude)
}
async function unlockCommand($: EngineInterface, path: string, origin: string, claude = false): Promise<string> {
  const share = await shareRefusal($, 'unlock')
  if (share !== null) return share
  if (path === '') return UNLOCK_USAGE
  const form = await unlockForm($, path)
  const places = await placesOf($)
  const refused = async (why: string, text: string) => {
    await log($, { event: 'command-refused', verb: 'unlock', why, path: form.rel })
    return text
  }
  // Read as the file guards read it (Phase 3 amendments 13, 15 and 16): the path as typed, and in full.
  if (ambiguousPath(path, places) || ambiguousPath(form.normal, places)) {
    return refused('ambiguous', refusedReply('unlock', `${path} is spelled in a way the guards cannot read for sure (the 8.3 short name of a ` +
      "guarded name, a name of only dots and spaces, a drive with no slash after it, or a volume, device or local share path); unlock the file's plain path"))
  }
  if (isCredentialFile(form.normal, places)) {
    return refused('credentials', refusedReply('unlock', `${form.rel} is Claude Code's credential file; the agent never reads or writes it`))
  }
  if ((isGovernancePath(form.normal, places) && !yoloAllows(form.normal, places)) || namesArchive(form.normal)) {
    return refused('locked', refusedReply('unlock', `${form.rel} stays locked in every mode, yolo included; only the add-on writes there`))
  }
  if ((await $.fs.stat(form.normal).then(stat => stat.kind, () => null)) === 'dir') {
    return refused('folder', refusedReply('unlock', `${form.rel} is a folder; an unlock allows one edit of one file`))
  }
  if (!unlockable(form.normal, places)) {
    return refused('unguarded', refusedReply('unlock', `${form.rel} is no rule file and not in Claude Code's memory folder: no guard refuses the agent's edit of it`))
  }
  if (!(await landsAsWritten($, form.normal))) {
    return refused('link', refusedReply('unlock', `${form.rel} does not land where it is written (a link is on its way)`))
  }
  const armed = await load($)
  const made = await $.clock.now()
  const held: Unlock = {
    id: `${thisLoad}.${++unlocks}`, session: await $.session.id(), path: form.normal, key: form.key, rel: form.rel,
    until: made + UNLOCK_MS,
    seen: {
      epoch: armed !== null && armed.armed ? armed.epoch ?? null : null, changes: armed !== null && armed.armed ? (armed.changes ?? []).length : 0,
      idle: ((await read($, idleChanges)) ?? []).length,
    },
    ...(origin === CHANGE_TOOL ? { foot: `u${made}` } : {}),
  }
  try {
    // The unlock act's line reaches the project's events file with no run armed, as its session-act line (DECISIONS 616 (3)).
    await unlockLine($, { event: 'unlock', path: held.rel, until: timeOf(held.until), session: held.session, origin }, origin === CHANGE_TOOL ? await $.session.root() : undefined)
  } catch (error) {
    const why = redact(error instanceof Error ? error.message : String(error)).slice(0, 200)
    return refused('log', refusedReply('unlock', `its line in .ate/${UNLOCK_LOG} could not be written (${why})`))
  }
  await update($, unlockHeld, () => held)
  $.clock.after(UNLOCK_MS, () => void expireUnlock($, held.id).catch(noted($, 'an unlock could not expire')))
  // ATE's tool's unlock shows in the band's footer for its minute with [ Undo ], as its other acts do (DECISIONS 545, 836 (B)).
  if (held.foot !== undefined) {
    const foot = held.foot
    await update($, bandChange, () => ({ event: 'unlock-held', id: foot, at: made, path: held.rel, ...(claude ? { claude: true as const } : {}) })).catch(noted($, `the footer's line of ${foot} could not be set`))
    footerGoes($, made)
  }
  const text = `one edit of it by the agent's Edit, Write or NotebookEdit tool is allowed until ` +
    `${timeOf(held.until)}, in this session. A shell write to it stays refused. ATE's tool's undo${held.foot === undefined ? '' : ", or the box's Undo in its minute,"} takes it back before its edit.`
  return reply(`ATE · unlocked ${held.rel}`, (await unlockResume($, held, origin)) ? `${text} The run halted on its refusal goes on.` : text)
}

// The unlock's own log, `.ate/unlock.log.jsonl` in the session's root (docs/SPEC.md L-112): a line for each unlock, spend
// and expiry, armed or not. `$.fs` has no append: it is read (through `readOwn`, so a link is refused) and written whole,
// one line at a time. Where a survey walks the folder, the print of the add-on's own write is held as its own in its
// memory before the write and in the stored prints after it, that record awaited, as the messages file's is (L-107).
// The same entry goes to `log()`: the events file while a loop is stored, else the debug log, but for `root`'s (the
// unlock act's: the project's events file). It throws when the line could not be written.
async function unlockLine($: EngineInterface, entry: Record<string, unknown>, root?: string) {
  const write = unlockWrites.then(async () => {
    const loop = await load($)
    const root = (await $.session.root()).replace(/\\/g, '/')
    const folder = loop === null ? { path: `${root}/.ate`, label: null } : await messagesFolder($, loop)
    const path = `${folder.path}/${UNLOCK_LOG}`
    const isThere = await $.fs.exists(path)
    if (!isThere && (await $.fs.exists(folder.path))) await ownOrThrow($, folder.path)
    const before = isThere ? await readOwn($, path) : ''
    const at = new Date(await $.clock.now()).toISOString()
    const whole = `${before === '' || before.endsWith('\n') ? before : `${before}\n`}${JSON.stringify(redactRecord({ at, ...entry }))}\n`
    const own = await ownWritten($, folder, UNLOCK_LOG, whole, loop, () => $.fs.write(path, whole))
    const prints = { ...own, ...(await ateIgnored($, folder, loop)) }
    if (loop !== null && Object.keys(prints).length > 0) {
      await change($, now => (now !== null && now.epoch === loop.epoch && now.prints !== undefined
        ? { ...now, prints: { ...now.prints, ...prints } }
        : undefined), true)
    }
  })
  unlockWrites = write.catch(() => undefined)
  await write
  await log($, entry, root)
}

// The Write, Edit and NotebookEdit guards' one pass (docs/SPEC.md L-111): a refusal an unlock may pass, aimed at the path
// this session's unlock holds, before its time is up, spends it, and the call goes on. The path is read as the unlock
// read it, and the unlocked file must still land where it is written. Windows resolves a `..` by the spelling, as the
// unlock does; elsewhere one after a link climbs from the link's target, so there a spelling with `..` is not passed.
// Spent once in this load, whatever races it.
async function spendUnlock($: EngineInterface, tool: string, target: string): Promise<boolean> {
  const held = await read($, unlockHeld)
  if (held === null || held.session !== (await $.session.id())) return false
  if ((await $.clock.now()) >= held.until) {
    await expireUnlock($, held.id)
    return false
  }
  const form = await unlockForm($, target)
  const climbs = platformOf(held.path) !== 'win32' && target.replace(/\\/g, '/').split('/').includes('..')
  // On Windows, Git Bash's name for a drive may land on another drive than the one unlocked (`placed`): the plain path
  // spends the unlock.
  if (platformOf(held.path) === 'win32' && driveAlias(target)) return false
  if (form.key !== held.key || climbs || !unlockable(form.normal, await placesOf($)) || !(await landsAsWritten($, held.path))) return false
  if (closedUnlocks.has(held.id)) return false
  closedUnlocks.add(held.id)
  await update($, unlockHeld, now => (now !== null && now.id === held.id ? null : now))
  await unlockLine($, { event: 'unlock-spent', path: held.rel, tool, session: held.session }).catch(noted($, 'an unlock-spent line could not be written'))
  return true
}

// An unlock whose 10 minutes are up, from its timer or from a guard that finds it so: it goes, with its line, once.
async function expireUnlock($: EngineInterface, id: string) {
  const held = await read($, unlockHeld)
  if (held === null || held.id !== id || closedUnlocks.has(id)) return
  closedUnlocks.add(id)
  await update($, unlockHeld, now => (now !== null && now.id === id ? null : now))
  await unlockLine($, { event: 'unlock-expired', path: held.rel, session: held.session }).catch(noted($, 'an unlock-expired line could not be written'))
}

// The unlock this session holds that still stands (not spent, not expired), else null.
async function unlockStanding($: EngineInterface): Promise<Unlock | null> {
  const held = await read($, unlockHeld)
  if (held === null || held.session !== (await $.session.id()) || closedUnlocks.has(held.id)) return null
  return (await $.clock.now()) < held.until ? held : null
}
// Whether a standing setting change was made after the unlock: a change of the run at `index` in its changes, or one made
// with no run at `index` in that list (`idle`); an arm since the unlock makes each change of the run newer, and one that
// emptied the list with no run each change there.
function changedAfter(held: Unlock, index: number, run: LoopState | null, idle = 0): boolean {
  if (held.seen === undefined) return true
  if (run !== null) return (run.epoch ?? null) !== held.seen.epoch || index >= held.seen.changes
  return idle < held.seen.idle || index >= held.seen.idle
}
// ATE's tool's undo, or the footer's [ Undo ] of `foot`, of the unlock this session holds (DECISIONS 545, 836 (B)): an
// unlock not spent and not expired goes, once, with its `unlock-undone` line in .ate/unlock.log.jsonl and the project's
// events file, and the footer's undone line. The why, or the file's path from the root.
async function unlockUndo($: EngineInterface, via: string, foot?: string): Promise<{ why: string } | { undone: string }> {
  const now = await $.clock.now()
  if (foot !== undefined) {
    const shown = await read($, bandChange)
    if (shown === null || shown.event !== 'unlock-held' || shown.id !== foot || now - shown.at >= FOOTER_MS) return { why: 'that unlock is no longer in the footer' }
  }
  const held = await unlockStanding($)
  if (held === null || (foot !== undefined && held.foot !== foot)) return { why: 'that unlock is spent or gone' }
  closedUnlocks.add(held.id)
  await update($, unlockHeld, each => (each !== null && each.id === held.id ? null : each))
  await unlockLine($, { event: 'unlock-undone', path: held.rel, session: held.session, via }, await $.session.root())
    .catch(noted($, 'an unlock-undone line could not be written'))
  const at = await $.clock.now()
  await update($, bandChange, () => ({ event: 'unlock-undone', id: held.foot ?? `u${at}`, at, path: held.rel })).catch(noted($, "the footer's line of an unlock's undo could not be set"))
  footerGoes($, at)
  return { undone: held.rel }
}
const unlockUndone = (rel: string) => `undone: the unlock of ${rel}, before its edit; an edit of it is refused again`

// What an unlocked call answers: the tool's own result, after the path's print is taken again (`retake`).
async function unlocked<R>($: EngineInterface, target: string, passed: Promise<R>): Promise<R> {
  const result = await passed
  await retake($, target).catch(noted($, 'the print of an unlocked edit could not be taken again'))
  return result
}

// After an unlocked edit, in an armed run this session drives: one step of the queue surveys and takes again only the
// prints whose name is that path, from the file as the edit left it (docs/SPEC.md L-111). Every other print stays as the
// arm or the last Clear halt took it, so a change beside the edit is still a tamper at the turn's end.
async function retake($: EngineInterface, target: string) {
  const form = await unlockForm($, target)
  const root = (await $.session.root()).replace(/\\/g, '/')
  const me = await $.session.id()
  await queued(async () => {
    const now = await load($)
    if (now === null || !now.armed || now.prints === undefined || (now.owner ?? me) !== me) return
    const there = await survey($)
    const fold = (path: string) => (platformOf(root) === 'win32' ? path.toLowerCase() : path)
    const isIt = (label: string) => fold(`${root}/${label}`) === form.key
    const labels = [...new Set([...Object.keys(there), ...Object.keys(now.prints)])].filter(isIt)
    if (labels.length === 0) return
    const prints = { ...now.prints }
    for (const label of labels) {
      if (there[label] === undefined) delete prints[label]
      else prints[label] = there[label] as string
    }
    await save($, { ...now, prints }, true)
  })
}

// A refusal an unlock may pass, in an armed run this session drives, keeps its path on the run (`refusedPath`): an
// unlock of that path resumes the halt that follows (docs/SPEC.md L-111).
async function refusedOn($: EngineInterface, target: string) {
  const form = await unlockForm($, target)
  if (!unlockable(form.normal, await placesOf($))) return
  const me = await $.session.id()
  await change($, now => (now !== null && now.armed && (now.owner ?? me) === me && now.refusedPath !== form.key
    ? { ...now, refusedPath: form.key }
    : undefined), true)
}

// An unlock of the path the agent was last refused, while the run this session holds is halted at a stop that is no
// reserved request: the halt is resolved as the operator's act (`resolveGate`'s `unlock`: no new survey, nothing granted),
// and the kick says what the unlock allows. Answers whether it resumed the run.
async function unlockResume($: EngineInterface, held: Unlock, origin: string): Promise<boolean> {
  const loop = await load($)
  if (loop === null || !loop.armed || loop.halted === null || loop.refusedPath !== held.key || (loop.reservedPending ?? []).length > 0) return false
  const via = armVia(origin)
  if ((await resolveGate($, 'unlock', via, false, false, gateKey(loop))) !== true) return false
  const kick = await unlockKick($, held, via)
  if (kick !== null && 'skill' in kick) sendKick($, kick)
  else if (kick !== null) $.clock.after(0, () => void $.prompt.submit({ text: kick.prompt }))
  return true
}

// The kick after an unlock resumed the run, with the unlock as its cause: for a run with a plan, the ate-phase skill, the
// cause first on its args line (design note 2, section 7); otherwise the loop's kick for the ledger's index, the cause the
// orientation text's first words (docs/SPEC.md L-106), and with no orientation text (a ledger outside the `/todo` layout)
// the cause after the kick. Only while this session drives the run, checked again after the reads (L-94).
async function unlockKick($: EngineInterface, held: Unlock, via: string): Promise<Kick | null> {
  const lease = await leaseOf($)
  const driven = async () => {
    const now = await load($)
    return { now, mine: now !== null && now.armed && now.halted === null && now.pending === null && holdsLease(now, lease) }
  }
  let at = await driven()
  let text: Kick | null = null
  if (at.mine && at.now !== null) {
    const cause = `Sent on the operator's unlock of ${held.rel}: one edit of ${held.rel} is allowed until ${timeOf(held.until)}. Make it and go on.`
    const args = await skillArgs($, at.now, cause)
    if (args !== null) text = { skill: args }
    else {
      const kickoff = `${prompt(await kicked($, at.now))}${await followUpText($, at.now)}`
      const whole = await oriented($, kickoff, at.now, cause)
      text = { prompt: whole === kickoff ? `${kickoff}\n\n${cause}` : whole }
    }
    at = await driven()
  }
  // No kick is stacked on a pending one, nor sent into a running main turn (BUG-002; design note 2, item 8).
  const barred = await kickBarred($)
  if (!at.mine || at.now === null || text === null || barred !== null) {
    await log($, { event: 'unlock-kick-skipped', via, owner: at.now?.owner ?? null, ...(barred === null ? {} : { barred }) })
    return null
  }
  await log($, { event: 'unlock-kick', index: at.now.baseline, path: held.rel, via })
  await kickSent($, kickText(text))
  return text
}

// ---- Claude's memory folder (design note 1, item 10; decision 12; docs/SPEC.md L-113) ---------------------------

// The run's own project's memory folder: `<config>/projects/<name>/memory`, the config folder CLAUDE_CONFIG_DIR's or
// `<home>/.claude` (home as Node finds it: USERPROFILE first on Windows, HOME first elsewhere), the name the session's
// root with every character but a letter or a digit made `-`, as this machine's folders read (Unverified for long
// paths). Null when no config folder is known.
async function memoryFolder($: EngineInterface): Promise<string | null> {
  const root = await $.session.root()
  const config = await $.env.get('CLAUDE_CONFIG_DIR')
  const home = await homeOf($)
  const base = config !== undefined && config !== '' ? config : home === undefined ? null : `${home}/.claude`
  if (base === null) return null
  return `${base.replace(/\\/g, '/').replace(/\/+$/, '')}/projects/${root.replace(/[^A-Za-z0-9]/g, '-')}/memory`
}

// Its files' prints, each named `memory/<name>`; null when no folder is known.
async function memoryPrints($: EngineInterface): Promise<Prints | null> {
  const folder = await memoryFolder($)
  if (folder === null) return null
  const prints: Prints = {}
  await walk($, prints, [{ path: folder, label: 'memory' }], SURVEY_CAP, 'memory')
  return prints
}

// At a main-loop turn's end: the memory folder's files changed since the arm or the last look, by any route, are one
// `memory-changed` line and one toast, and are kept on the run (`memoryChanged`) for the disarm. Never a halt.
async function memoryNoted($: EngineInterface, state: LoopState) {
  if (state.memory === undefined) return
  const found = await memoryPrints($)
  if (found === null) return
  let changed: string[] = []
  const step = await change($, now => {
    if (now === null || now.epoch !== state.epoch || now.memory === undefined) return undefined
    changed = changedPrints(now.memory, found)
    return changed.length === 0 ? undefined : { ...now, memory: found, memoryChanged: [...new Set([...(now.memoryChanged ?? []), ...changed])].sort() }
  }, true)
  if (!step.changed) return
  await log($, { event: 'memory-changed', changed })
  await notice($, 'memory-changed', `note · Claude's memory folder changed: ${namedOf(changed)}; its notes load in later sessions; the disarm lists this run's changes`)
}

// At a disarm: the run's memory changes, with a last look, for the operator to keep or revert; '' when there are none.
async function memoryAtDisarm($: EngineInterface): Promise<string> {
  try {
    const loop = await load($)
    if (loop === null || loop.memory === undefined) return ''
    const found = await memoryPrints($)
    const all = [...new Set([...(loop.memoryChanged ?? []), ...(found === null ? [] : changedPrints(loop.memory, found))])].sort()
    return all.length === 0 ? '' : ` Claude's memory folder (${await memoryFolder($)}) changed in this run: ${all.join(', ')}; keep or revert them.`
  } catch (error) {
    noted($, 'the memory folder could not be compared at the disarm')(error)
    return ''
  }
}

// ---- Decisions reserved for the human operator (`reserve=deps`) ------------------------------------------

// A name as the grant file holds it: matching is exact, so every name written goes through this.
function grantName(name: string) {
  return /^pip:/i.test(name) ? pipName(name) : npmName(name)
}

function isReserving(state: LoopState | null): boolean {
  return state?.reserve?.includes('deps') === true
}

// The run's grant folder, and the name the survey gives it: `.ate/` in this session's root (named from the root, as the
// root's other files are).
async function grantFolder($: EngineInterface): Promise<{ path: string; label: string }> {
  return { path: `${(await $.session.root()).replace(/\\/g, '/')}/.ate`, label: '.ate' }
}

// The run's grant file, in that folder.
async function grantsPath($: EngineInterface) {
  return `${(await grantFolder($)).path}/grants.jsonl`
}

async function readGrants($: EngineInterface): Promise<GrantRecord[]> {
  const path = await grantsPath($)
  return (await $.fs.exists(path)) ? parseGrants(await $.fs.read(path)) : []
}

// Only the session's mod writes the grant file, and only inside a step of the queue. `$.fs` has no append:
// the file is read once and written back whole, so the text this write extends is the text it compares.
// It compares first. `loop` is the stored loop as its step read it: every file under the grant folder must show the
// print the loop holds for it, or the one this session's own last write left in this arming; if one does not, nothing
// is written and it throws. After its write the new print, taken from the text written and never read back, is held
// in the session's memory with the loop's arming and answered, for the stored loop.
async function appendGrant($: EngineInterface, record: Omit<GrantRecord, 'at'>, loop: LoopState): Promise<Prints> {
  const folder = await grantFolder($)
  const path = `${folder.path}/grants.jsonl`
  const label = `${folder.label}/grants.jsonl`
  const exists = await $.fs.exists(path)
  const before = exists ? await $.fs.read(path) : ''
  const stored = loop.prints
  if (stored !== undefined) {
    const found: Prints = {}
    await walk($, found, [folder], Infinity, '', [path, ...configSkips([folder])])
    if (exists) found[label] = printOf(before)
    const held = Object.fromEntries(Object.entries(stored).filter(([name]) => name.startsWith(`${folder.label}/`)))
    const changed = differing(held, found, await ownFor($, loop))
    if (changed.length > 0) throw new GrantTamper(changed)
  }
  const at = new Date(await $.clock.now()).toISOString()
  const text = `${before === '' || before.endsWith('\n') ? before : `${before}\n`}${JSON.stringify({ at, ...record })}\n`
  await $.fs.write(path, text)
  const print = { [label]: printOf(text) }
  await holdOwn($, loop, print)
  return { ...print, ...(await ateIgnored($, folder, loop)) }
}

// The manifests a reserving run watches, with their dependency names (none when one does not parse): every
// package.json under the session root, nearest first, workspaces included; never under node_modules or a dot folder,
// at most MANIFEST_DEPTH levels down and MANIFEST_CAP files.
async function manifestDeps($: EngineInterface): Promise<{ path: string; names: string[] }[]> {
  const top = (await $.session.root()).replace(/\\/g, '/')
  const found: { path: string; names: string[] }[] = []
  const queue = [{ dir: top, depth: 0 }]
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    if (!(await $.fs.exists(at.dir))) continue
    const entries = await $.fs.list(at.dir)
    if (entries.some(entry => entry.kind === 'file' && entry.name === 'package.json')) {
      if (found.length >= MANIFEST_CAP) {
        await log($, { event: 'reserve-manifest-cap', folder: top, cap: MANIFEST_CAP })
        break
      }
      const path = `${at.dir}/package.json`
      found.push({ path, names: depNames(await $.fs.read(path)) ?? [] })
    }
    if (at.depth < MANIFEST_DEPTH) {
      for (const entry of entries) {
        if (entry.kind === 'dir' && entry.name !== 'node_modules' && !entry.name.startsWith('.')) {
          queue.push({ dir: `${at.dir}/${entry.name}`, depth: at.depth + 1 })
        }
      }
    }
  }
  return found
}

function askText(names: string[]) {
  return `ate: adding a dependency is reserved for the human operator in this run, and no grant on file covers: ` +
    `${names.join(' ')}. To ask, end your turn with exactly these two lines:\n${reserveRequestLines(names)}`
}

const SHELL_REFUSALS: Record<Exclude<Install['kind'], 'names' | 'bare'>, string> = {
  global: 'ate: a machine-wide install is never granted in this run; install into the project, by name.',
  'manifest-write': 'ate: in this run package.json is changed only with the Write or Edit tool, so the mod can check what it adds.',
  'python-bare': 'ate: in this run a Python install names its packages (pip install <name>), so a grant can cover them; ' +
    'a requirements file, an editable install, a path or a sync is refused.',
}

// E1, after the governance check: an install no grant covers, a machine-wide or not-by-name install, or a shell
// write to package.json is refused, whether or not the loop is still armed. A bare install installs what the
// manifests list: refused while they list a name no grant covers (docs/SPEC.md C-28). So is an npm, pnpm, yarn or bun install by
// covered names, which installs what they list too (C-29); a Python one is not judged by them. Null lets it run.
async function shellReserve($: EngineInterface, tool: string, command: string) {
  if (!isReserving(await load($))) return null
  const findings = installsOf(command)
  const records = findings.some(found => found.kind === 'names' || found.kind === 'bare') ? await readGrants($) : []
  for (const found of findings) {
    // A finding's own uncovered names come first; only then the names the manifests list.
    const own = found.kind === 'names' ? uncovered(records, found.names) : []
    const listed = own.length === 0 && (found.kind === 'bare' || (found.kind === 'names' && found.npm === true))
    const names = listed ? uncovered(records, (await manifestDeps($)).flatMap(each => each.names)) : own
    const byNames = found.kind === 'names' || found.kind === 'bare'
    if (byNames && names.length === 0) continue
    await log($, { event: 'reserve-deny', tool, kind: found.kind, ...(byNames ? { names } : {}), command: redact(command).slice(0, 200) })
    return { decision: 'deny' as const, reason: byNames ? askText(names) : SHELL_REFUSALS[found.kind] }
  }
  return null
}

// The package.json a file tool would write, read through the guards' one path reader (`normalOf`: slashes, `.` and `..`,
// the trailing dots and spaces Windows ignores in every name, a stream cut, folded letters; Phase 3 amendment 15) and the
// basename's case, or null when it is none or under node_modules. The file is opened by this path, so a drive's other
// names stay as written (Phase 3 amendment 17).
function manifestTarget(path: string): string | null {
  const parts = normalOf(path, true, false).split('/')
  const base = parts.pop() ?? ''
  if (base.toLowerCase() !== 'package.json' || parts.some(part => part.toLowerCase() === 'node_modules')) return null
  return [...parts, base].join('/')
}

// E2, after the governance refusal: a Write or Edit of a package.json (outside node_modules) that adds a name no
// grant covers, or leaves it unparseable, is refused. `edit` gives the text after, or null when it cannot tell (an
// edit whose old text is not in the file), which is refused too: the guard fails closed.
async function manifestReserve($: EngineInterface, tool: string, path: string, edit: (before: string | null) => string | null) {
  const target = manifestTarget(path)
  if (target === null) return null
  if (!isReserving(await load($))) return null
  const before = (await $.fs.exists(target)) ? await $.fs.read(target) : null
  const after = edit(before)
  if (after === null) {
    await log($, { event: 'reserve-deny', tool, kind: 'manifest-unmatched' })
    return { deny: MANIFEST_UNMATCHED }
  }
  const added = manifestDiff(before, after)
  const names = added === null ? [] : uncovered(await readGrants($), added)
  if (added !== null && names.length === 0) return null
  await log($, { event: 'reserve-deny', tool, kind: 'manifest', names })
  return { deny: added === null ? 'ate: that package.json would not parse, so the edit is refused in this run.' : askText(names) }
}

// The resolution of a request (docs/SPEC.md C-40, C-42), for the gate that opened at `since` (clock ms): a grant stands for the run, but a
// deny answers only the request it was given for. A gate with no recorded time reads every deny as undecided.
function resolved(records: GrantRecord[], name: string, since: number | undefined) {
  return resolutionOf(records, name, since ?? NaN)
}

// A reserved gate whose every name is granted on file resolves from the file, approved. Nothing is written. A deny on file
// answers no new request (DECISIONS 604 (2); docs/SPEC.md C-40): only the add-on writes the file, at the answer that
// closes a gate, so a deny there is an earlier request's, even one in the same millisecond. Returns false while any name
// is not granted.
async function resolveOnFile($: EngineInterface, pending: string[], gateId: string, gateAt: number | undefined): Promise<boolean> {
  const records = await readGrants($)
  if (pending.some(name => resolved(records, name, gateAt) !== 'granted')) return false
  if ((await resolveGate($, 'approve', ON_FILE, true, true, gateId)) !== true) return true
  await log($, { event: 'reserve-resolved', granted: pending, denied: [] })
  return true
}

// E7, at a main-loop turn's end: a manifest that gained a name no grant covers, by any route, opens a reserved
// request (docs/SPEC.md C-45): the gate a `RESERVED:` line opens, which only the operator answers, never a plain halt the session's
// resume can lift. The turn's banner is not acted on.
async function depsTripped($: EngineInterface, read: LoopState, changes: Partial<LoopState> = {}): Promise<boolean> {
  if (!isReserving(read)) return false
  const records = await readGrants($)
  for (const found of await manifestDeps($)) {
    const names = uncovered(records, found.names)
    if (names.length === 0) continue
    await log($, { event: 'reserve-tripwire', manifest: found.path, names })
    await act($, read, {
      kind: 'halt', gate: 'approval', reserved: names, reason: `ungranted dependency in ${found.path}: ${names.join(', ')} (no grant on file)`, banner: null,
    }, changes)
    return true
  }
  return false
}

// The band's tree (the `AbovePrompt` hook in `register`, beneath): `face` goes on every Text it draws, a span's and a
// Button's label, so off the terminal its words are in the surface's fixed-width face (Phase 14's check R2): `dash.ts`
// counts a glyph to a cell, as the terminal draws them, and the terminal is always monospaced (it gets `{}`, so its tree
// carries no `mono` at all).
async function bandDrawn($: EngineInterface, e: RenderInput<'AbovePrompt'>, next: (e: RenderInput<'AbovePrompt'>) => Promise<RenderElement>, face: { mono?: true }) {
  if (e.props.hasSurvey) return next(e)
  const kept = await read($, lineKept)
  if (kept === null) return next(e)
  // A band hidden by ATE's tool draws nothing above the prompt (Phase 20, slice C; DECISIONS 878 (c)), but never at a halt
  // or an approval stop, which show it whatever the store holds; a store that cannot be read shows it. The minute is read
  // first, so a hidden band is drawn again at the minute tick, where another window's show-band reaches it (polish 43).
  await read($, bandMinute)
  await read($, bandHiding)
  if ((kept.view?.halted ?? null) === null && isRecord(await keyedRead($, hiddenKey(await $.session.root())).catch(() => null))) return next(e)
  const elements = $.ui.resolve(e)
  const { Box, Button, Text } = elements
  const Input = FIELD_SURFACES.includes(e.surface) && 'Input' in elements ? elements.Input : undefined
  const via = `a button press in the ATE band (${e.surface})`
  const typed = `the answer field in the ATE band (${e.surface})`
  const ui = await read($, bandUi)
  const input = {
    presence: kept.presence, view: kept.view, planned: kept.phases, phasesAt: kept.phasesAt ?? null, kept: kept.kept ?? null, now: await $.clock.now(),
    bodyColumns: e.props.bodyColumns, maxRows: e.props.maxRows, change: await read($, bandChange),
    fields: Input !== undefined, chat: kept.presence === 'run' ? await chatAnswers($, kept.view) : null, toolActs: await toolActs($),
    paused: kept.presence === 'run' && kept.view?.paused === true,
    setupRefused: (await read($, setupRefused))?.words ?? null,
  }
  // The band in the view `at`. A paging press draws the view it opens the same way: the answer fields that view draws
  // keep their words' mark, and the rest lose it (C14, D:195; `viewPressed`).
  const drawIn = async (at: BandUi) => dash({ ...input, ui: at, ...(await tabSources($, at.tab, kept.view)) })
  const began = await $.clock.now()
  const box = await drawIn(ui)
  await drawTimed($, e.surface, (await $.clock.now()) - began)
  // Each press drops the ring's mark first (C11): a click leaves the keyboard with the chat.
  const press = (what: Press) => ringAt($, null).then(() => (what.kind === 'answer' ? answerPressed($, what.id, what.letter, via)
    : what.kind === 'close' ? closePressed($, via)
      : what.kind === 'take' ? takePressed($)
      : what.kind === 'setup' ? setupPressed($)
      : what.kind === 'pause-after' ? pauseAfterPressed($, what.set, via)
      : what.kind === 'page' ? drawIn(what.ui).then(opens => viewPressed($, what.ui, opens.rows.flat().flatMap(span => (span.field === undefined ? [] : [span.field.key]))))
        : what.kind === 'undo' ? undoPressed($, what.id, what.epoch, via)
          : what.kind === 'unanswer' ? unanswerPressed($, what.id, what.at, what.epoch, via)
          : what.kind === 'step' ? stepPressed($, what.key, what.dir, via)
            : pressed($, what.kind, via)))
  return (
    <Box flexDirection="column" borderStyle={box.frame.borderStyle} borderColor={box.frame.borderColor} borderDimColor={box.frame.borderDimColor} paddingX={1}>
      {box.rows.map((row, at) => (
        <Box key={`row:${at}`}>
          {row.map((span, i) => {
            const button = span.button
            const field = span.field
            if (field !== undefined && Input !== undefined) {
              return <Input key={field.key} placeholder={field.placeholder} submitLabel="send" autoFocus={field.autoFocus} onSubmit={value => answerPressed($, field.id, value, typed, true)} />
            }
            return button === undefined
              ? <Text key={`text:${i}`} {...face} color={span.look.color} bold={span.look.bold} dimColor={span.look.dim} inverse={span.look.inverse}>{span.text}</Text>
              : (
                <Button key={button.key} plain={button.plain} variant={button.role === 'go' ? 'primary' : undefined} autoFocus={button.autoFocus}
                  label={button.label} dimColor={button.dim} onPress={() => press(button.press)}>
                  <Text {...face} color={span.look.color} bold={span.look.bold}>{button.label}</Text>
                </Button>
              )
          })}
        </Box>
      ))}
    </Box>
  )
}

export const register: Register = (on, options) => {
  // Yolo is on unless the operator turns it off (design note 1, section 0b; decision 20; docs/SPEC.md L-104): an unset
  // setting is on.
  yoloSetting = options.yolo !== false
  kitArm = (options as Record<string, unknown>).kitArm === true
  // What this process keeps beside its conversations (`beside`) starts here, with the module's load.
  beside = { repl: false, turned: false, held: null, away: null, drawn: false, told: false }
  // The off mark (DECISIONS 574, 652; `offHere`): while it stands, the session's start registers the command and the
  // tools and nothing more, `/ate` and ATE's tools answer the off line, no rulebook is composed and no band is drawn.
  offHere = false
  // Every gating hook below carries a catch that answers in its place when it fails (docs/SPEC.md L-95): `hooks/fail.ts`.
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    // The off mark, read at every start: where it stands, the command and the tools are registered, and nothing more.
    // A read that fails is no mark (DECISIONS 830 (C)): ATE's guards stay on, fail closed, with its line and a toast.
    const unread = await $.fs.exists(`${slashed(await $.session.root())}/${OFF_MARK}`).then(stands => { offHere = stands; return null }, (error: unknown) => reason(error))
    if (unread !== null) {
      offHere = false
      await log($, { event: 'off-unread', why: unread })
      say($, 'toast', `ATE: the off mark ${OFF_MARK} could not be read (${unread}), so ATE is on in this session, as with no mark; /ate setup undo turns it off again.`)
    }
    await $.command.register({
      name: 'ate',
      description: 'Autonomous Task Execution: runs a written plan phase by phase, with a checker per phase',
      argumentHint: VERB_FORMS.join(' | '),
    })
    try {
      await $.agent.register({
        name: 'validator',
        description: VALIDATOR_DESCRIPTION,
        prompt: VALIDATOR_PROMPT,
        // Bash so the second key can run the project's own checks; the tripwire covers what it could touch. No tool that
        // writes a file: the add-on writes its report (design note 2, item 3). Opus at xhigh effort (DECISIONS 885 (3));
        // `validator=` on an arm changes the model at the spawn, and the effort stays.
        tools: ['Read', 'Glob', 'Grep', 'Bash'],
        model: 'opus',
        effort: CHECKER_EFFORT,
      })
    } catch (error) {
      say($, 'toast', `ate: validator type not registered: ${error instanceof Error ? error.message : String(error)}`)
    }
    // The final re-check's agent (DECISIONS 885 (6)): the checker's tools and model, at high effort, since it re-runs checks
    // the phases' own checkers judged; the checker's model setting or `validator=` picks its model at the spawn too.
    try {
      await $.agent.register({
        name: 'recheck',
        description: RECHECK_DESCRIPTION,
        prompt: RECHECK_PROMPT,
        tools: ['Read', 'Glob', 'Grep', 'Bash'],
        model: 'opus',
        effort: RECHECK_EFFORT,
      })
    } catch (error) {
      say($, 'toast', `ate: re-check type not registered: ${error instanceof Error ? error.message : String(error)}`)
    }
    // The setup skill's one call (design note 3, section D): registered in every session, since `/ate setup` runs in any
    // project.
    try {
      await $.tool.register({
        name: ROWS_TOOL,
        description:
          "ATE setup's judgement rows: call once from the ate-setup skill with the scan's draft id and every row you propose " +
          '(an empty list too). ATE checks each row, hashes what it takes, answers how many rows it took and why each other was refused, ' +
          'and makes the changes itself once the call returns. Where ATE refuses a row, it takes nothing from that call and asks for one more, at once, ' +
          'with every row, each fault fixed or its row left out; that call is taken as it stands, and a third is refused.',
        inputSchema: {
          type: 'object',
          properties: {
            draft: { type: 'string', description: 'The id of the scan, from the draft ATE wrote.' },
            rows: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  path: { type: 'string', description: "A candidate's path, from the project root, as the draft lists it." },
                  action: { type: 'string', enum: ['remove', 'rewrite', 'exclude'] },
                  reason: { type: 'string', description: "One plain sentence, at most 200 characters: how the file's text fights the loop." },
                  lines: { type: 'array', items: { type: 'string' }, description: 'rewrite: each line to drop, exactly as it stands in the file.' },
                },
                required: ['path', 'action', 'reason'],
              },
            },
          },
          required: ['draft', 'rows'],
        },
      })
    } catch (error) {
      say($, 'toast', `ate: the setup rows tool was not registered: ${error instanceof Error ? error.message : String(error)}`)
    }
    // The backlog's tool (design note 4, section C.2), beside the rows tool in every session: its hook refuses a call
    // where no run is armed here.
    try {
      await $.tool.register({
        name: BACKLOG_TOOL,
        description:
          "ATE's backlog: raise, at once, a question only the operator can answer (a goal, a credential by name, the QA look, or a " +
          'small undoable choice with 2 to 6 options, your recommendation and its category). ATE checks it, writes it and answers its id. ' +
          'Or claim, from the main loop alone, that the phase in hand is done and proven (claim): ATE answers the banner to end the turn on, in place of a 🟡 or a 🟢 of your own.',
        inputSchema: {
          type: 'object',
          properties: {
            action: { type: 'string', enum: ['raise', 'followup-done', 'claim'] },
            kind: { type: 'string', enum: ['goal', 'credential', 'qa', 'choice'] },
            text: { type: 'string', description: 'The question, one line of at most 500 characters. A credential is named, never its value.' },
            options: { type: 'array', items: { type: 'string' }, description: 'A choice: 2 to 6 options (a goal may have them too).' },
            recommended: { type: 'string', description: 'A choice: the option you go on with.' },
            category: { type: 'string', description: "A choice: its category, one of the plan's approved choice categories." },
            id: { type: 'string', description: 'followup-done: the open follow-up (FU-<n>) your work now applies, as the kick names it.' },
          },
          required: ['action'],
        },
      })
    } catch (error) {
      say($, 'toast', `ate: the backlog tool was not registered: ${error instanceof Error ? error.message : String(error)}`)
    }
    // Claude's tool (DECISIONS 2026-10-27), beside the backlog's in every session: its hook keeps a set in the scope's
    // settings file, with a run (S13e-4c) or with none; where no run is armed here, a set or an undo changes only that
    // file, for the next run, and an answer is refused (S13e-4).
    try {
      await $.tool.register({
        name: CHANGE_TOOL,
        description:
          "ATE's settings tool: set Compact at, Max restarts, Wake if idle for, Auto-answer after or the checker's model, at once, " +
          "on Settings' own steps; set effort (the main session's effort on a run's own turns while a run is armed here, low to max, or default to leave " +
          "it to the session) or notify (which of ATE's own notices reach the operator: all, gates (only an approval, a new question's pop-up and a halt the run reached on its own; a pause asked for stays quiet), or none), each kept on this " +
          "machine only and undone as Yolo's set is; set Yolo or office hours, at once, with the box's Undo for its first minute; or undo the newest change (an answer, or a " +
          "set of Yolo or office hours, whose Undo the box shows, in its first minute, else your last change of another setting); answer a backlog item in the operator's words when they say it in the chat, a credential's or a qa " +
          "item's Done or Skip only when the operator asks for it; start a plan's run, as /ate run does, its kickoff held for the box's first minute with its Undo; stop the run, which disarms it; pause it, a halt that Resume in the box or " +
          'resume lifts; pause it after this phase (pause-after: the run halts at the next phase close, in place of starting the next phase, a pause that ' +
          'resume lifts; pause-after-off cancels it); set until, to continue until a phase, a time or a number of hours (the run halts at the first ' +
          'phase close that meets it; all, the default, runs every phase; the resume after it is reached sets it back to all); resume a paused or halted run; hide the box above the prompt when the operator asks in plain words (hide-band), or show it again (show-band), a halt or an approval stop showing it again by itself; unlock a rule file for one edit; check whether a run will work here (verify, as the verify-dev-env skill sends it), which changes no run; set ATE up in this project when the person asks for it; or undo ATE\'s setup of this project, only when the operator asks for it. A set is kept in this machine\'s ' +
          ".ate/config.local.json, or with scope project in the project's .ate/config.json; with no run armed here, a set or an undo changes only that file, " +
          "for the next run. Never do these unasked: start a run, resume a paused or halted run, say a key is in place, sign off the QA, undo ATE's setup, or change a goal. " +
          'Every other act may be done unasked where it is needed, since each can be undone. Say each act you make in your reply. ' +
          "The other roles' models and efforts (the main session's effort aside), and the checker's effort, are not settable in this version: " +
          'say so in words, with no call.',
        inputSchema: {
          type: 'object',
          properties: {
            action: { type: 'string', enum: ['set', 'undo', 'answer', ...TOOL_ACTS, 'verify'] },
            setting: { type: 'string', enum: [...SETTING_KEYS, 'yolo', 'office_hours', 'until', ...MACHINE_KEYS], description: "set: the setting, by Settings' row, or yolo, office_hours, until, effort or notify." },
            value: {
              type: 'string',
              description: 'set: the new value. compact_at takes 250k or a token count, max_restarts a whole count, such as 10, wake_if_idle_for 35 min, ' +
                '1 h or a number of minutes, auto_answer_after 30 min, 4 h or a number of minutes, and checker_model haiku, sonnet or opus; ATE lands a number on ' +
                'the nearest step; yolo takes on or off, office_hours words such as 17:00-22:00 daily, or off, and until phase <n>, all, a time such as 18:30 ' +
                '(the next such time here) or hours such as 2h; effort takes low, medium, high, xhigh, max, or default to unset it, and notify all, gates or none. ' +
                "answer: a credential's or a qa item's answer, done or skip; never a key's own value.",
            },
            scope: {
              type: 'string', enum: ['local', 'project'],
              description: "set: where the value is kept: local, this machine's .ate/config.local.json (the default); project, .ate/config.json, which git shares. " +
                "Use project only when the operator asks for the project's setting; effort and notify are kept on this machine only.",
            },
            id: { type: 'string', description: 'answer: the backlog item, BL-<n> or P0.<n>.' },
            path: { type: 'string', description: 'unlock: the rule file, from the project root or by its whole path.' },
            plan: { type: 'string', description: "run: the plan's NAME, as /ate run takes it; none where the project has one plan." },
            claude: { type: 'object' },
            named: { type: 'array', items: { type: 'object' } },
            words: {
              type: 'string',
              description: "answer: the operator's answer in their own words, as they said it in the chat; a choice's option named by its letter or its label is that option; " +
                "for a credential or a qa item, the operator's words that asked for its Done or Skip, which is the value. " +
                "set, run, stop, pause, resume, unlock and setup-undo: the operator's words that asked for it, as they said them, where they asked.",
            },
          },
          required: ['action'],
        },
      })
    } catch (error) {
      say($, 'toast', `ate: the change tool was not registered: ${error instanceof Error ? error.message : String(error)}`)
    }
    // The kick (DECISIONS 672 (2)): at ATE's first activation here (`firstActivation`, which the off mark stops), setup
    // starts by itself, from a timer, as the tool's act runs it. The install guide never runs setup itself and ends on
    // `/reload-plugins` or a restart: either is this process's first start of ATE (`booted` unset), which kicks once, and
    // the draft it writes holds off every later start. A hot reload of an ATE already started here never kicks. Read again
    // when the timer fires, so a `/ate setup` typed before it gets no second scan. None of ATE's kicks goes to a session no
    // person is at (`unattended`, DECISIONS 675 (1)), read when the timer fires, once this start has set `beside.repl`.
    // Setup's own refusal of the kick (a dirty tree, a version under the floor, a share root) is held as a host refusal
    // is, in the band's row until the next prompt (DECISIONS 676 (1); `setupRefused`); a typed `/ate setup` keeps its reply.
    const kicked = async () => {
      if (!(await firstActivation($)) || (await unattended($))) return
      const words = setupRefusalWords(await setupCommand($, [], null))
      if (words !== null) await update($, setupRefused, () => ({ words }))
    }
    if ((await read($, booted)) !== true && (await firstActivation($).catch(() => false))) $.clock.after(0, () => void kicked().catch(noted($, 'the setup kick failed')))
    if (offHere) return started
    // Resume after a crash or restart: the loop's state is on disk, so a fresh process picks it up. A hot
    // reload also fires session.start, but `$.state` outlives a reload and not a process, so it tells them apart.
    const me = await $.session.id()
    const isReload = (await read($, booted)) === true
    await update($, booted, () => true)
    // The session this process starts with (C06; `sessionHere`): under the REPL or not, and its terminal drawn yet or not.
    if (!isReload) await update($, sessionHere, () => ({ repl: e.isInteractive === true, seen: e.surface === 'terminal', missed: 0, gone: false }))
    // Beside the conversations (C06, C23; `beside`): at every start, since a hot reload starts that record again.
    beside.repl = e.isInteractive === true
    const at = await $.clock.now()
    // The look's cells read again from the run's files before the first draw, on both branches (C01's fix (1)): a new
    // process starts them empty, and a hot reload keeps them as they were, though the files may have moved on since.
    const stored = await load($).catch(() => null)
    if (stored !== null) await refillLook($, stored, true)
    // The takeover (`takeOver`): a new process takes a run whose lease is its own or lapsed (`mayTakeOver`).
    const lease = await leaseOf($, true)
    // A session no person is at, with no prompt yet, takes nothing at its start (C06, `unattended`).
    const alone = !isReload && (await unattended($))
    const takeover = await takeOver($, me, lease, at, now => !isReload && !alone && mayTakeOver(now, lease, at))
    const held = takeover.before
    if (!takeover.changed || held === null || takeover.after === null) {
      // A hot reload cancels the add-on's pending waits (d.ts:3511-3513), and a lost hooks worker's copy starts with none:
      // in the session that holds the run, each wait kept on the stored run is armed again (C09, C19; `rearmed`). This read
      // takes the place of S10p's drop, so a reload reads the store as often as before.
      const kept = isReload
        ? await load($)
          .catch(error => {
            noted($, 'the stored waits could not be read at a reload')(error)
            return null
          })
        : null
      if (kept !== null && kept.armed && holdsLease(kept, lease)) rearmed($, kept, at)
      // Best effort, as in `save()`: a failed redraw must not keep the heartbeat below from starting (docs/SPEC.md L-27).
      // Under a moved folder, the halt held above (C73, `haltAbove`), as a bare `redraw` draws it.
      const above = await haltAbove($).catch((error: unknown) => {
        noted($, 'redraw failed')(error)
        return null
      })
      await show($, above ?? held).catch(noted($, 'redraw failed'))
    }
    await updatedAtStart($, stored).catch(noted($, 'the add-on could not be compared at the start'))
    // A step an answer held for the footer's minute (S10ad-2a; docs/SPEC.md L-219): at once after a restart, at its time
    // after a hot reload.
    await heldAtStart($, !isReload).catch(noted($, 'a held start failed'))
    // A restart lost every proposal's timer: what came due meanwhile settles now, in the session that holds the run (section F).
    await settleDue($).catch(noted($, 'a settlement failed'))
    // The run's agents out, asked of the host at every load (C09, C73; `agentsChecked`), after the update's compare.
    await agentsChecked($).catch(noted($, "the run's agents could not be checked"))
    $.clock.every(10_000, () => heartbeat($, me))
    // The minute tick (design note 4, section I): what came due settles (section F), a held step whose time came goes
    // (S10ad-2a), and a window's start pops up; the
    // start pop-up runs now too, for a window that began while no session ran. Neither holds the start up.
    // The status line is redrawn too, its time on (v6-build-plan §2), after git's commit count is read again while a main
    // turn runs and 30 s passed; with no turn running nothing commits, and the turn's end reads it anyway.
    // A run whose holder went quiet is taken over by the sweep first (C18, `takenOnTick`), so what came due settles in the
    // session that now holds the run. What its guard saw lives in this closure alone.
    const lapse: { seen: LapseSeen | null } = { seen: null }
    $.clock.every(60_000, () => {
      void settleDue($, lapse).catch(noted($, 'a settlement failed'))
      void heldStartDue($).catch(noted($, 'a held start failed'))
      void popupTick($, me).catch(noted($, 'a pop-up failed'))
      // The settings files read again while a run armed here is held by this session (S13e-5b, `configReader`).
      void configReader($).catch(noted($, 'the settings files could not be read'))
      void (async () => {
        if ((await heldTurn($)) !== null) await commitsRead($, false)
        await tick($)
      })().catch(noted($, 'redraw failed'))
    })
    void popupTick($, me).catch(noted($, 'a pop-up failed'))
    return started
  }).catch(($, e, next) => startFailed(later($), e, next))

  // The rulebook in every session, armed or not (docs/SPEC.md L-114): one `shared` section, the add-on's own
  // RULEBOOK.md as it is on disk at this compose, after the last `shared` section the engine answered (a list with a
  // `shared` section after a `session` one is skipped). Read at each compose, so no stale copy outlives an update.
  // A read that fails (C75; docs/SPEC.md L-260), a busy one tried twice more 100 ms apart first, sends the text this
  // process last read, with one `rulebook-unread` line; with none read, the hook's catch says the rulebook was not sent.
  on('prompt.compose', async ($, e, next) => {
    if (offHere) return next(e)
    const { sections } = await next(e)
    const text = await busyRetry(() => $.fs.read(`${$.plugin.root.replace(/\\/g, '/')}/${RULEBOOK_FILE}`), ms => $.clock.sleep(ms), 2, 100).then(async found => {
      await update($, rulebookKept, () => found)
      await update($, rulebookToasted, () => false)
      return found
    }, async (error: unknown) => {
      const kept = await read($, rulebookKept)
      if (kept === null) throw error
      await log($, { event: 'rulebook-unread', file: RULEBOOK_FILE, error: errorText(error) })
      return kept
    })
    const firstSession = sections.findIndex(section => section.scope === 'session')
    const at = firstSession === -1 ? sections.length : firstSession
    return { sections: [...sections.slice(0, at), { id: RULEBOOK_ID, text, scope: 'shared' as const }, ...sections.slice(at)] }
  }).catch(($, e, next) => composeFailed(later($), e, next, RULEBOOK_FILE))

  // The rows and backlog calls past their first write step, by their tool_use_id, until each answers (L2-48-2): the
  // hook's catch says the call may have been taken (`rowsFailed`, `backlogFailed`).
  const writesBegun = new Set<string>()

  // The setup skill's rows (design note 3, section D): checked and taken by the add-on, which makes the changes once the call returns.
  on('tool.call', { tool: 'mcp__ate__ate_setup_rows' }, async ($, e) => {
    if (offHere) return { result: OFF_LINE }
    const id = String((e as unknown as { tool_use_id?: unknown }).tool_use_id)
    const result = await setupRows($, e as unknown as Record<string, unknown>, () => writesBegun.add(id))
    writesBegun.delete(id)
    return { result }
  }).catch(($, e, next) => rowsFailed(later($), e, next, writesBegun.delete(String((e as unknown as { tool_use_id?: unknown }).tool_use_id))))

  // The backlog's proposals (design note 4, section C.2): checked whole and item by item, written by the add-on.
  on('tool.call', { tool: 'mcp__ate__ate_backlog' }, async ($, e) => {
    if (offHere) return { result: OFF_LINE }
    const id = String((e as unknown as { tool_use_id?: unknown }).tool_use_id)
    const result = await backlogCall($, e as unknown as Record<string, unknown>, () => writesBegun.add(id))
    writesBegun.delete(id)
    return { result }
  }).catch(($, e, next) => backlogFailed(later($), e, next, writesBegun.delete(String((e as unknown as { tool_use_id?: unknown }).tool_use_id))))

  // Claude's tool's asks (DECISIONS 2026-10-27): checked whole, then a set written by the add-on on Settings' own steps,
  // an undo of the newest change that still stands, the operator's answer to a backlog item, or one of the tool's acts.
  // The calls past their first read of the run, by their tool_use_id, until each answers (O1).
  const changesRead = new Set<string>()
  on('tool.call', { tool: 'mcp__ate__ate_change' }, async ($, e) => {
    // Under the off mark, every act but `setup` answers the off line; `setup` goes through as `/ate setup` does, which
    // takes the mark away (DECISIONS 669 (2)).
    if (offHere && (e as unknown as { action?: unknown }).action !== 'setup') return { result: OFF_LINE }
    const id = String((e as unknown as { tool_use_id?: unknown }).tool_use_id)
    const result = await changeCall($, e as unknown as Record<string, unknown>, () => changesRead.add(id))
    changesRead.delete(id)
    return { result }
  }).catch(($, e, next) => changeFailed(later($), e, next, changesRead.delete(String((e as unknown as { tool_use_id?: unknown }).tool_use_id))))

  // Every subagent the session spawns is counted for the status line (DECISIONS 2026-10-24): the session's own helpers
  // here, once the spawn goes; the checker where the add-on spawns it. A resumed agent and a denied spawn are not.
  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    if (e.resume === undefined && e.subagentType !== VALIDATOR_TYPE && e.subagentType !== RECHECK_TYPE && spawned.deny === undefined) {
      await recount($, held => ({ ...held, agents: held.agents + 1 })).catch(noted($, 'the spawn could not be counted'))
      // The main loop's background agent: the run waits on its end (C09, C73; `builderOut`).
      if (e.parentAgentId === undefined && e.background !== false && spawned.agentId !== undefined) {
        await builderOut($, spawned.agentId).catch(noted($, "the builder's spawn could not be kept"))
      }
    }
    return spawned
  }).catch(($, e, next) => passOnFailed(later($), 'agent.spawn', e, next))

  // The validator is the loop's, never the model's to dispatch.
  on('agent.offer', { agent: VALIDATOR_TYPE }, () => ({ isOffered: false }))
    .catch(($, _e, next) => offerFailed(later($), next))
  // The final re-check's agent too (DECISIONS 885 (6)): ATE spawns it, never the session.
  on('agent.offer', { agent: RECHECK_TYPE }, () => ({ isOffered: false }))
    .catch(($, _e, next) => offerFailed(later($), next))

  // The prompts past their answer's step (`resolveGate`'s `landed`: the gate closed or the halt cleared), by the event
  // itself (L2-48-2): a prompt carries no tool_use_id, and the catch is handed the hook's own event, never another
  // prompt's, so its `promptFailed` says the answer may have been taken. A WeakSet holds no event past its prompt.
  const answersTaken = new WeakSet<object>()

  // A validator's verdict reaches the loop as its own turn.complete; its completion notice would start
  // a main turn with no banner, so the loop consumes it.
  on('prompt.submit', async ($, e, next) => {
    // A refused setup start is due until the next prompt (DECISIONS 672 (2); `setupRefused`): the host takes commands again.
    if ((await read($, setupRefused)) !== null) await update($, setupRefused, () => null)
    // A root move while armed (C73): the run halts under its own root, and the prompt goes on as typed, nothing saved here.
    if (await rootMoved($)) return next(e)
    // The operator's own message is saved as it was sent, before anything below reads or replaces it (docs/SPEC.md L-93).
    // The save and the record of its print are one step of the state queue, so the prompt, passed on or dropped, waits
    // for both together, at most SAVE_WAIT_MS, behind any step ahead of it in the queue (Phase 3 amendment 11;
    // docs/SPEC.md L-107; C62).
    await keptInTime($, e.origin, e.text)
    // The operator's own message: the keyboard is the chat's, so the band's ring mark goes (C11).
    if (e.origin.kind === 'composer') await ringAt($, null)
    const onward = async (event: typeof e) => next(event)
    // Passed to each `resolveGate` below: from its step on, a throw here may follow an answer taken (`answersTaken`).
    const taken = () => { answersTaken.add(e) }
    // ATE's line for below a message that answered no item while any item is open, one included (`messageAnswer`; C04):
    // it goes on with the message where the message goes on as typed.
    const forClaude: string[] = []
    // A kick that takes this prompt's place: a prompt kick is passed on as its text; the ate-phase skill is run from a
    // later event, and this prompt is dropped with `dropped` (design note 2, section 7).
    const kicking = (kickoff: Kick, dropped: string) => {
      if ('prompt' in kickoff) return onward({ ...e, text: kickoff.prompt })
      sendKick($, kickoff)
      return { drop: dropped }
    }
    // Headless (`claude -p`, an SDK host): the first prompt is matched against the command list before
    // session.start registers /ate, so the mod reads `/ate run` from the prompt itself.
    if (e.text.includes('/ate')) {
      await log($, { event: 'prompt-seen', origin: e.origin.kind, text: redact(answerMasked(e.text)).slice(0, 160) })
    }
    // An SDK host's `/ate run` (docs/SPEC.md L-139): the preflight and the arming of `/ate run`. The kickoff is this
    // prompt's own text, never the skill (`firstPrompt`): a headless host's only prompt, dropped, may end the session
    // before a queued skill runs. A prompt passed on is the host's own, so it is not marked pending.
    const ran = /^\/ate\s+run\s+(.+)$/.exec(e.text.trim())
    if (e.origin.kind === 'sdk' && ran !== null) {
      const outcome = await runCommand($, ran[1] ?? '', 'sdk', true)
      if (outcome.kickoff === undefined) return { drop: outcome.text }
      return kicking(outcome.kickoff, outcome.text)
    }
    // Any other text from the SDK host, which the add-on takes as the operator's (`keepMessage`'s rule; docs/SPEC.md
    // L-199), may answer the one item the run waits on, as a typed
    // message does below. Only an answer ends the wait, or clears a 🔵 halt and kicks carrying it; text that answers
    // nothing goes on to the session as before, and clears no halt. A first line `resume` is no answer here: it clears
    // nothing and goes on as sent. A slash command is no answer. Only in the session that holds the run. An approval
    // gate is answered as in any session: a typed reply, or one from a phone or web client.
    if (e.origin.kind === 'sdk') {
      const [first = ''] = e.text.split(/\r?\n/)
      if (first.trim().toLowerCase() !== 'resume' && !e.text.trim().startsWith('/')) {
        const loop = await load($)
        if (loop !== null && loop.armed && !heldByAnother(loop, await leaseOf($), await $.clock.now())) {
          // A stop request answers nothing, clears nothing and ends no wait; it goes on with ATE's line (Phase 22, V3a4-O2;
          // Phase 24, VK-1), as typed below.
          if (loop.halted === null && typeof loop.waiting === 'string' && stopAsked(e.text)) return onward({ ...e, text: `${e.text}\n\n${STOP_AT_WAIT}` })
          if (messageClears(loop) && stopAsked(e.text)) return onward({ ...e, text: `${e.text}\n\n${STOP_ASKED}` })
          const via = runVia('sdk')
          const answered = await messageAnswer($, loop, e.text, via, line => forClaude.push(line))
          // A pause is not lifted by a message, as typed below, even one whose last banner reads as waiting on the operator
          // (the pause after this phase reached at a PASS after a 🔵), where the message answered the open item (Phase 24, K-1).
          if (loop.haltBy === 'pause') return onward(forClaude.length === 0 ? e : { ...e, text: [e.text, ...forClaude].join('\n\n') })
          if (answered !== null && loop.halted !== null && loop.gate !== 'approval' && (await resolveGate($, 'clear', via, false, false, undefined, undefined, taken)) === true) {
            const kickoff = await clearedKick($, via, answered.unparked.length > 0 ? '' : e.text.trim(), false, false, undefined, 'Clear halt', false, 'retake')
            if (kickoff !== null) return kicking(kickoff, SKILL_RESUMED)
          } else if (answered !== null && loop.halted === null && typeof loop.waiting === 'string') {
            const ended = await waitAnswered($, via, false)
            if (ended.kickoff !== null) return kicking(ended.kickoff, WAIT_ENDED)
            const line = answeredLine(answered.id, ended, ended.complete ? await standingLine($) : '')
            if (line !== null) return onward({ ...e, text: `${e.text}\n\n${line}` })
          }
        }
      }
    }
    // A typed answer to an open approval gate, from the terminal or a phone or web client (Remote Control).
    if (e.origin.kind === 'composer' || e.origin.kind === 'bridge') {
      const via = e.origin.kind === 'bridge'
        ? 'a typed reply from a phone or web client (Remote Control)'
        : 'a typed reply in the terminal'
      // A typed `resume`, the word alone, at a halt that is not an approval stop does what Clear halt does, and is
      // itself the kick (docs/SPEC.md C-49); so does any other message but a stop request (BUG-001; V3a4-O2), below.
      // A `resume` that finds, or leaves, the run waiting on the operator is no answer (design note 4, section E(4)): it is
      // dropped with the wait's words, and no message without a phase reaches the session. One with no halt to clear and
      // no wait to name is dropped too, with one line naming what holds (`nothingToResume`, docs/SPEC.md L-222).
      const waitWords = async () => {
        const now = await load($)
        return now !== null && now.armed && now.halted === null && typeof now.waiting === 'string' && !heldByAnother(now, await leaseOf($), await $.clock.now())
          ? { drop: say($, 'shown', `ATE: 🔵 ${now.waiting}; type your answer`) } : null
      }
      if (e.text.trim().toLowerCase() === 'resume') {
        const halted = await load($)
        if (halted !== null && halted.halted !== null && halted.gate !== 'approval') {
          // Read before the clear: counted in a second session (C51; docs/SPEC.md L-239), its kick is held for the holder
          // and the message is dropped here with a line naming the holder.
          const elsewhere = heldByAnother(halted, await leaseOf($), await $.clock.now())
          const answered = await resolveGate($, 'clear', via, false, false, undefined, undefined, taken)
          if (answered !== true) {
            say($, 'toast', refusalToast(answered))
            return { drop: answered }
          }
          // The operator's own act: a started phase's block is taken anew where the plan changed it (Phase 17 fix turn T6).
          const kickoff = await clearedKick($, via, '', false, false, undefined, 'Clear halt', elsewhere, 'retake')
          if (kickoff === null && elsewhere) return { drop: say($, 'shown', heldThereLine('halt cleared', halted.owner, 'it goes on there')) }
          // A hold owed to the halt lifted halted the run on it in place of the kick (`holdKept`; Phase 22, V1a4-1).
          const paused = kickoff === null ? await load($) : null
          if (paused !== null && paused.halted !== null && paused.haltBy === 'pause') return { drop: say($, 'shown', `ATE: the halt is lifted, and the run halts again: ${paused.halted}; type resume to go on`) }
          return kickoff === null ? ((await waitWords()) ?? onward(e)) : kicking(kickoff, SKILL_RESUMED)
        }
        // At the done page's hold, the operator's typed resume completes the run with no page (fix turn T8b; `doneResumed`),
        // or goes on to the final re-check where none passed (DECISIONS 888 (5) (a)).
        const done = halted === null ? null : await doneResumed($, halted, via)
        if (done === 'recheck') return onward({ ...e, text: `${e.text}\n\nATE: the operator's resume goes on: ${RECHECK_RESUMED}.` })
        if (done === 'complete') {
          return onward({ ...e, text: `${e.text}\n\nATE: the operator's resume completes the run with no done page. ${await standingLine($)}${COMPLETE_LINE}.` })
        }
        return (await waitWords()) ?? { drop: say($, 'shown', await nothingToResume($, halted)) }
      }
      const typed = typedAnswer(e.text)
      const held = typed === null ? null : await load($)
      if (typed !== null && held !== null && held.halted !== null && held.gate === 'approval') {
        // Read before the answer's step: counted in a second session (C51; docs/SPEC.md L-239), its text is held for the
        // holder and the message is dropped here with a line naming the holder.
        const elsewhere = heldByAnother(held, await leaseOf($), await $.clock.now())
        const answered = await resolveGate($, typed, via, false, false, undefined, undefined, taken)
        if (answered !== true) {
          say($, 'toast', refusalToast(answered))
          return { drop: answered }
        }
        const text = answerText(typed === 'approve', via, held.reservedPending ?? null)
        // An approve whose phase in hand no kick started goes on as a typed `resume` does, the kick in place of the
        // message, carrying the approval's words (Phase 22, F-1; `unstarted`).
        if (typed === 'approve' && await unstarted($, held)) {
          const kickoff = await clearedKick($, via, text, false, false, undefined, 'approval', elsewhere)
          if (kickoff !== null) return kicking(kickoff, SKILL_RESUMED)
          if (elsewhere) return { drop: say($, 'shown', heldThereLine('approved', held.owner)) }
          // A hold owed at the stop halted the run on it in place of the kick (`holdKept`; Phase 22, V1a4-1): the approval's
          // words go with that halt's resume, never to the session now.
          const paused = await load($)
          if (paused !== null && paused.halted !== null && paused.haltBy === 'pause') return { drop: say($, 'shown', `ATE: approved, and the run halts on the hold: ${paused.halted}; type resume to go on, the approval sent with the next phase`) }
        }
        if (elsewhere && await heldThere($, held, { kind: 'answer', text })) {
          return { drop: say($, 'shown', heldThereLine(typed === 'approve' ? 'approved' : 'denied', held.owner)) }
        }
        return onward({ ...e, text })
      }
      // Any other message from the operator may answer the one item the run waits on (`messageAnswer`; BUG-001, design
      // note 2, item 19, held to one item by design note 4, section E(2)). At a halt that is no ⏸️ it also clears the
      // halt and kicks, as a typed `resume` does: the kick carries the answer, or else the text as the operator's note; a
      // halt that cannot be cleared leaves the text as typed. A slash command is no answer. Only in the session that
      // holds the run.
      const loop = await load($)
      if (loop !== null && loop.armed && !e.text.trim().startsWith('/') && !heldByAnother(loop, await leaseOf($), await $.clock.now())) {
        // A switch since the run's last turn halts before the message is read for the run; it goes on as typed (C50).
        if (loop.halted === null && await branchOut($, loop)) return onward(e)
        // A message that asks to stop the run (`stopAsked`), while the run waits on the operator or at a halt a message
        // would clear, answers no item, ends no wait, lifts nothing and kicks nothing: it goes on as typed with ATE's line,
        // and the session stops the run through ATE's tool (Phase 22, V3a4-O2, DECISIONS 932; Phase 24, VK-1, DECISIONS
        // 934). A pause's and an approval stop's messages go on as below.
        if (loop.halted === null && typeof loop.waiting === 'string' && stopAsked(e.text)) return onward({ ...e, text: `${e.text}\n\n${STOP_AT_WAIT}` })
        if (messageClears(loop) && stopAsked(e.text)) return onward({ ...e, text: `${e.text}\n\n${STOP_ASKED}` })
        const answered = await messageAnswer($, loop, e.text, via, line => forClaude.push(line))
        const carried = answered !== null && answered.unparked.length > 0
        // A pause is not lifted by a message (`haltBy`; DECISIONS 547): its planning round is talk in chat, so the message
        // goes on as typed, with any line for its Claude.
        if (loop.haltBy === 'pause') return onward(forClaude.length === 0 ? e : { ...e, text: [e.text, ...forClaude].join('\n\n') })
        if (loop.halted !== null && loop.gate !== 'approval' && (await resolveGate($, 'clear', via, false, false, undefined, undefined, taken)) === true) {
          // A message that clears a halt does what a typed `resume` does, a started phase's block taken anew too (fix turn T6).
          const kickoff = await clearedKick($, via, carried ? '' : e.text.trim(), false, false, undefined, 'Clear halt', false, 'retake')
          if (kickoff !== null) return kicking(kickoff, SKILL_RESUMED)
        } else if (answered !== null && loop.halted === null && typeof loop.waiting === 'string') {
          // A message that answers while the run waits ends the wait where the answer lets it (design note 4, section E(4)).
          // With no kick, the message goes on with the line naming the item and the run's state (S8p3's F4).
          const ended = await waitAnswered($, via, false)
          if (ended.kickoff !== null) return kicking(ended.kickoff, WAIT_ENDED)
          const line = answeredLine(answered.id, ended)
          if (line !== null) return onward({ ...e, text: `${e.text}\n\n${line}` })
        }
      }
    }
    if (e.origin.kind !== 'task-notification') {
      // In a session that does not hold the run, the line for its Claude goes below the message (C51; docs/SPEC.md L-240).
      const holder = await holderLine($, e.text)
      if (holder !== null) forClaude.push(holder)
      return onward(forClaude.length === 0 ? e : { ...e, text: [e.text, ...forClaude].join('\n\n') })
    }
    const state = await load($)
    const helpers = state === null ? [] : state.validators
    const isOurs = helpers.some(id => e.text.includes(id)) || e.text.includes(VALIDATOR_DESCRIPTION) || e.text.includes(RECHECK_DESCRIPTION)
    if (state === null || !isOurs) return onward(e)
    await log($, { event: 'notification-consumed', excerpt: redact(e.text).slice(0, 160) })
    return { drop: 'ate consumed its validator notification.' }
  }).catch(($, e, next) => promptFailed(later($), e, next, answersTaken.delete(e)))

  // The yolo setting changes only by the person's own hand (design note 1, section 0b; docs/SPEC.md L-104): the
  // `/config` menu, or ATE's tool's set when the person asks for it, whose own call this hook does not see. A change from
  // another plugin or over the bridge is refused, and logged.
  on('config.set', { key: 'ate.yolo' }, async ($, e, next) => {
    // The add-on's own write, should the engine bring it here: named by the engine, or (with no origin given, as the
    // kit's engine does) the one the tool's set has in flight.
    const given = e.origin as typeof e.origin | undefined
    if ((given?.kind === 'plugin' && given.name === $.plugin.name) || (given === undefined && yoloWriting)) return next(e)
    const origin = given?.kind ?? 'unknown'
    if (origin !== 'composer') {
      await log($, { event: 'yolo-refused', origin, value: e.value, ...(given?.kind === 'plugin' ? { plugin: given.name } : {}) })
      return { deny: `ate: yolo is changed only by the person, in the /config menu or by asking in the chat; a change from the origin "${origin}" was refused.` }
    }
    const written = await next(e)
    if (written.deny === undefined) await yoloSet($, written.value === true, origin)
    return written
  }).catch(($, e, next) => configFailed(later($), e, next))

  // A compaction the add-on itself started is answered from files; every other one goes on as it came (docs/SPEC.md L-85).
  // Every compaction of the main conversation that happened is counted for the status line (DECISIONS 2026-10-24): Claude
  // Code's own, `/compact` and another add-on's; the add-on's own direct call is counted where it is made
  // (`compactAndRekick`). A skip, a `precompute` (it installs nothing) and a subagent's own are not.
  on('session.compact', async ($, e, next) => {
    const done = (await ownRebuild($, e)) ?? (await next(e))
    // The add-on's own call, should it reach this hook: as the kit's engine passes it (no trigger), or as `plugin`.
    const own = ownCompacting > 0 && ((e.trigger as string | undefined) === undefined || e.trigger === 'plugin')
    if (!own && e.agentId === undefined && e.trigger !== 'precompute' && done.skip === undefined) {
      await recount($, held => ({ ...held, compactions: held.compactions + 1 })).catch(noted($, 'the compaction could not be counted'))
    }
    return done
  })
    .catch(($, e, next) => compactFailed(later($), e, next))

  on('command.run', { command: 'ate' }, async ($, e) => {
    const [verb = '', ...rest] = e.args.trim().split(/\s+/)
    // Under the off mark, every verb but `setup` answers the off line; `/ate setup` takes the mark away (`setupCommand`).
    if (offHere && verb !== 'setup') return { text: OFF_LINE }
    // `/ate arm` went with DECISIONS 666 (710 (D)): outside the kit it is a retired verb, and changes and logs nothing.
    if (verb === 'arm' && !kitArm) return { text: USAGE }
    // An arm, a run, an idea, a plan and a refine are operator acts (`operatorAct`, docs/SPEC.md L-105): only from an origin
    // on the list (any other, an unknown or a missing one too, is refused and logged with its name), and only in the session
    // that holds the run; nothing changes.
    if (verb === 'arm' || verb === 'run' || verb === 'plan' || verb === 'refine-plan' || verb === 'idea') {
      const refused = await operatorAct($, originName(e.origin), verb)
      if (refused !== null) return { text: refused }
    }
    // The idea is the rest of the line as typed, spaces in it kept, as a plan's goal is (DECISIONS 938).
    if (verb === 'idea') return { text: await ideaCommand($, e.args.trim().slice(verb.length).trim()) }
    // The goal is the rest of the line as typed, spaces in it kept (docs/SPEC.md L-116).
    if (verb === 'plan') return { text: await planCommand($, e.args.trim().slice(verb.length).trim()) }
    // The plan's name is the rest of the line as typed (DECISIONS 561, 583).
    if (verb === 'refine-plan') return { text: await refineCommand($, e.args.trim().slice(verb.length).trim()) }
    // `/ate setup` and its yes are operator acts too, checked first in `setupCommand`.
    if (verb === 'setup') return { text: await setupCommand($, rest, originName(e.origin)) }
    if (verb === 'arm' || verb === 'run') {
      const outcome = verb === 'arm' ? await arm($, rest.join(' '), originName(e.origin)) : await runCommand($, rest.join(' '), originName(e.origin))
      const kickoff = outcome.kickoff
      // A command.run hook holds the session; the kickoff goes from a later event (the host refuses it here). It is
      // pending from now, before it is sent, as every kick of the add-on's is (BUG-002), so none is stacked on it.
      if (kickoff !== undefined) {
        await kickSent($, kickText(kickoff))
        if ('skill' in kickoff) sendKick($, kickoff)
        else {
          const text = kickoff.prompt
          $.clock.after(0, () => void $.prompt.submit({ text }))
        }
      }
      return { text: outcome.text }
    }
    // `status`, or no verb, prints one readable line (docs/SPEC.md L-09): any other word, a retired verb among them
    // (DECISIONS 561: their acts are ATE's tool's), prints the usage text and changes nothing.
    if (verb !== 'status' && verb !== '') return { text: USAGE }
    const state = await load($)
    if (state === null) {
      // A run armed in a folder above this one, or in this folder under another spelling (C52; docs/SPEC.md L-241).
      const root = await $.session.root()
      const folded = root.replace(/\\/g, '/').toLowerCase()
      const above = (await otherLoops($, root)).filter(each => samePath(each.at, root) || folded.startsWith(`${each.at.replace(/\\/g, '/').toLowerCase()}/`))
      if (above.length === 0) return { text: statusLine(null, null, '') }
      const named = await Promise.all(above.map(async each => `${await otherRun($, each)} is ${(each.loop.halted ?? null) === null ? 'armed' : 'halted'} ` +
        (samePath(each.at, root) ? 'in this folder under another spelling' : 'in a folder above this one')))
      return { text: `${statusLine(null, null, '')}\n\nThis folder holds no run of its own: ${named.join('; ')}.` }
    }
    // `/ate status` checks the ledger against the add-on's last render too (design note 2, item 1), in the background: the
    // render is a step of the queue, and the answer never waits on another step. The line reads the ledger as it is now.
    // A switch since the run's last turn halts first, and the ledger on the branch now out is not rendered (C50).
    if (state.armed) void branchOut($, state).then(out => (out ? undefined : ledgerChecked($, state))).catch(noted($, 'the ledger check at status failed'))
    const reading = await readLedgerAt($, state.ledgerPath)
    // The record's attempt of the phase, named past the first (design note 2, item 6); none where it cannot be read.
    const row = await recordFor($, state).then(record => record.phases.find(phase => phase.n === state.baseline) ?? null, () => null)
    const attempt = row?.attempts ?? null
    // Who builds it (Phase 25, rule 5), named only in an armed run with the Sonnet builder's switch on.
    const builder = row !== null && state.armed && state.sonnet === true ? builderWords(row, true) : ''
    // The backlog's count (design note 4, section J), and `BACKLOG.md` rendered from the file again (section B): none where
    // the run has no backlog file, or it cannot be read.
    const backlog = await backlogFor($, state).catch(() => null)
    if (backlog !== null) {
      await (async () => {
        const page = `${opsOf(state.ledgerPath)}/${BACKLOG_FILE}`
        await ownTarget($, page)
        await $.fs.write(page, renderBacklog(backlog, await isoNow($)))
      })().catch(noted($, 'the backlog render at status failed'))
    }
    // A `/resume` away (C23): the run's own conversation, named in the band's words after the header's place.
    const shown = await viewOf($, state)
    const away = typeof shown.away === 'string' ? ` · in conversation ${shown.away}; /resume it` : ''
    const line = statusLine(state, reading === null ? null : reading.rows.length, await relative($, state.ledgerPath), attempt, backlogCount(backlog), header(shown) + away, builder)
    return { text: say($, 'shown', `${line}${yoloChanged(state)}`) }
  }).catch(($, e, next) => commandFailed(later($), e, next))

  // The planning skill typed by its name, `/ate:ate-plan <goal>` (C45; docs/SPEC.md L-116): ATE's own start, `/ate plan`'s,
  // goes on (its line is written); in a run armed here it is refused as `/ate plan` is, the act's check first (the origin
  // list, the lease), and the skill does not run; else it goes on with a `plan-started` line, a second window's beside
  // another session's run too (DECISIONS 557, 617 (1)).
  on('command.run', { command: PLAN_SKILL }, async ($, e, next) => {
    if (e.origin?.kind === 'plugin' && e.origin.name === 'ate') return next(e)
    if ((await load($))?.armed === true) {
      const fenced = await operatorAct($, originName(e.origin), 'plan')
      if (fenced !== null) return { text: fenced }
      if (await armedHere($)) return { text: await planArmed($) }
    }
    await log($, { event: 'plan-started', goal: e.args.trim() })
    return next(e)
  }).catch(($, e, next) => planSkillFailed(later($), e, next))

  // The refine skill typed by its name, `/ate:ate-refine-plan <NAME>` (C45; DECISIONS 618 (3)): as the planning skill's,
  // refused in a run armed here in `/ate refine-plan`'s words; else it goes on with a `refine-started` line.
  on('command.run', { command: REFINE_SKILL }, async ($, e, next) => {
    if (e.origin?.kind === 'plugin' && e.origin.name === 'ate') return next(e)
    if ((await load($))?.armed === true) {
      const fenced = await operatorAct($, originName(e.origin), 'refine-plan')
      if (fenced !== null) return { text: fenced }
      if (await armedHere($)) return { text: await planArmed($, 'refine-plan') }
    }
    await log($, { event: 'refine-started', plan: e.args.trim() })
    return next(e)
  }).catch(($, e, next) => planSkillFailed(later($), e, next, REFINE_SKILL))

  // The idea skill typed by its name, `/ate:ate-idea <idea>` (DECISIONS 938): as the planning skill's, refused in a run
  // armed here in `/ate idea`'s words; else it goes on with an `idea-started` line.
  on('command.run', { command: IDEA_SKILL }, async ($, e, next) => {
    if (e.origin?.kind === 'plugin' && e.origin.name === 'ate') return next(e)
    if ((await load($))?.armed === true) {
      const fenced = await operatorAct($, originName(e.origin), 'idea')
      if (fenced !== null) return { text: fenced }
      if (await armedHere($)) return { text: await planArmed($, 'idea') }
    }
    await log($, { event: 'idea-started', idea: e.args.trim() })
    return next(e)
  }).catch(($, e, next) => planSkillFailed(later($), e, next, IDEA_SKILL))

  // Every turn is noted open from its start, for a refused compaction and for the kicks (BUG-004, BUG-002). A subagent's run
  // raises `turn.start` too (2.1.300, seen live: the builder's brief as its text), and the declared input is `text` and
  // `turnId` only, all a main turn's carries live, so nothing tells the two apart here: a subagent's turn is held as the
  // running one until a step or its end shows its `agentId` (`turnLeft`). A pending kick of the add-on's own is taken by
  // the turn whose text holds its mark; a turn that starts after it with another text (a command's expansion) is noted as
  // its turn, whose end takes it.
  on('turn.start', async ($, e, next) => {
    // A turn in this process (C06, `unattended`): it is no spare from here on.
    beside.turned = true
    await update($, openTurns, held => (held.includes(e.turnId) ? held : [...held, e.turnId]))
    // A main turn's start takes an owed main turn's place (S13aa, C61; `owedGone`).
    await owedGone($, 'a main turn started', true).catch(noted($, 'an owed turn could not be dropped'))
    const took: { mark?: boolean } = {}
    await update($, kickPending, held => {
      took.mark = false
      if (held === null) return null
      if (held.mark !== '' && e.text.includes(held.mark)) {
        took.mark = true
        return null
      }
      return held.turn === undefined ? { ...held, turn: e.turnId } : held
    })
    // The add-on's kick starting its own turn ends the Escape beat (S13i, C12); any other start in the beat redraws, so
    // the words turn from waiting on the operator's message to reading it at once.
    if (took.mark === true) await beatEnded($)
    else if ((await read($, escapeBeat).catch(() => null)) !== null) void redraw($).catch(noted($, 'redraw failed'))
    // The setup skill's turn (design note 3, section D): the turn whose text holds the scan's id, or else the first turn
    // that starts after the scan; its end is read at `turn.complete`.
    await update($, setupTurn, held => {
      if (held === null || held.byId) return held
      if (e.text.includes(held.id)) return { ...held, turn: e.turnId, byId: true }
      return held.turn === undefined ? { ...held, turn: e.turnId } : held
    })
    if (runShown(await load($).catch(() => null))) sparkStarted($)
    return next(e)
  }).catch(($, e, next) => passOnFailed(later($), 'turn.start', e, next))

  on('turn.complete', async ($, e, next) => {
    // An agent's own end reached this copy (C09): the host's list never judges it (`agentsChecked`).
    if (e.agentId !== undefined) agentEnds.seen.add(e.agentId)
    // A main turn's end: the next turn past the budget gets the whole note again (`withBudgetNote`).
    else budgetTold = false
    const result = await next(e)
    // A turn's end notes it over before the loop is read (`deferCompaction` counts on that order); a main turn's end takes
    // the pending kick that is its own, or one whose turn this load never saw start.
    const ran = await heldTurn($)
    await turnLeft($, e.turnId, e.agentId !== undefined)
    // A turn's end drops its own agent's steps alone (S13v, C39; `stepsEnded`).
    await stepsEnded($, e.agentId ?? MAIN_STEP).catch(noted($, "a turn's steps could not be dropped"))
    if (e.agentId !== undefined) await builderEnded($, e.agentId).catch(noted($, "a builder's end could not be noted"))
    if ((await heldTurn($)) === null) sparkStopped()
    if (e.agentId === undefined) {
      await update($, kickPending, held => (held !== null && (ran !== e.turnId || held.turn === e.turnId) ? null : held))
      // A root move while armed (C73): the run halts under its own root, and nothing under the new one is read or written.
      if (await rootMoved($)) return result
      // The quiet timer's sweep at every main-loop turn end, before the loop is read and the turn decided (section F).
      await settleDue($).catch(noted($, 'a settlement failed'))
      // The settings files read again (S13e-5b, `configReader`), so the turn is decided on the values taken.
      await configReader($, false).catch(noted($, 'the settings files could not be read'))
    }
    // The turn's decision (S13aa, C61; `turnDecided`): a main turn's end takes an owed main turn's place, and a throw in
    // the decision keeps this turn owed for the minute tick, so the answer goes on.
    if (e.agentId === undefined) await owedGone($, 'a main turn ended', true).catch(noted($, 'an owed turn could not be dropped'))
    await turnDecided($, e)
    // A clear's kick this turn barred goes now, once (Phase 17 fix turn T6; `clearOwedSent`).
    if (e.agentId === undefined) await clearOwedSent($, e.turnId).catch(noted($, "a clear's owed kick could not be sent"))
    // A send of ATE's this turn barred goes now, once (DECISIONS 885 (7); `sendOwedSent`).
    if (e.agentId === undefined) await sendOwedSent($, e.turnId).catch(noted($, 'an owed send could not be sent'))
    // A plan page written with no run armed and not published gets its one prompt (Phase 18 fix turn A; `pageOwedTold`).
    if (e.agentId === undefined) await pageOwedTold($)
    return result
  }).catch(($, e, next) => turnFailed(later($), e, next))

  // The governance surface is never an agent's to edit (docs/SPEC.md L-47); fail closed on any error.
  // A refusal an unlock may pass spends this session's unlock of that path instead (docs/SPEC.md L-111).
  // Each judges the path where the tool lands it (`placed`; the S6 review).
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const target = await placed($, e.file_path)
    const checker = await checkerWrite($, 'Write', target, e.agentId)
    if (checker !== null) return checker
    const no = await refusal($, 'Write', target)
    if (no === null) return (await manifestReserve($, 'Write', target, () => e.content)) ?? next(e)
    if (await spendUnlock($, 'Write', target)) return unlocked($, target, next(e))
    await log($, { event: 'guard-deny', tool: 'Write', target, agentId: e.agentId })
    await refusedOn($, target).catch(noted($, 'the refused path was not kept on the run'))
    return no
  }).catch(refuse)
  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const target = await placed($, e.file_path)
    const checker = await checkerWrite($, 'Edit', target, e.agentId)
    if (checker !== null) return checker
    const no = await refusal($, 'Edit', target)
    // Line endings are read as the Edit tool matches them: `\r\n` as `\n` in the file, the old text and the new. An
    // empty old text on a missing file creates it: judged as a Write of the new text. An old text not in the file
    // (or no file) gives null: the guard cannot read what the edit adds, so it is refused.
    const lf = (text: string) => text.replace(/\r\n/g, '\n')
    const edited = (before: string | null) => {
      if (before === null && e.old_string === '') return lf(e.new_string)
      const [text, old, neu] = [lf(before ?? ''), lf(e.old_string), lf(e.new_string)]
      if (before === null || !text.includes(old)) return null
      return e.replace_all === true ? text.split(old).join(neu) : text.replace(old, () => neu)
    }
    if (no === null) return (await manifestReserve($, 'Edit', target, edited)) ?? next(e)
    if (await spendUnlock($, 'Edit', target)) return unlocked($, target, next(e))
    await log($, { event: 'guard-deny', tool: 'Edit', target, agentId: e.agentId })
    await refusedOn($, target).catch(noted($, 'the refused path was not kept on the run'))
    return no
  }).catch(refuse)
  on('tool.call', { tool: 'NotebookEdit' }, async ($, e, next) => {
    const target = await placed($, e.notebook_path)
    const checker = await checkerWrite($, 'NotebookEdit', target, e.agentId)
    if (checker !== null) return checker
    const no = await refusal($, 'NotebookEdit', target)
    if (no === null) return next(e)
    if (await spendUnlock($, 'NotebookEdit', target)) return unlocked($, target, next(e))
    await log($, { event: 'guard-deny', tool: 'NotebookEdit', target, agentId: e.agentId })
    await refusedOn($, target).catch(noted($, 'the refused path was not kept on the run'))
    return no
  }).catch(refuse)

  // Reads of setup's backup and of Claude Code's credential file (design note 1, item 5; decision 18): a path or a
  // pattern that names either. Grep's pattern is the text it searches for, never a path, so it is not read.
  // Each path is read where the tool lands it, and a Glob or Grep on what it walks (the S6 review).
  on('tool.call', { tool: 'Read' }, async ($, e, next) => (await readRefusal($, 'Read', [e.file_path, await placed($, e.file_path)], e.agentId)) ?? next(e))
    .catch(($, e, next) => readFailed(later($), 'tool.call{Read}', e, next))
  on('tool.call', { tool: 'Glob' }, async ($, e, next) => {
    const walk = walkOf(e.path, [e.pattern], await $.session.cwd(), await homeOf($))
    return (await readRefusal($, 'Glob', [e.pattern, e.path ?? '', walk.base], e.agentId, walk.walks)) ?? next(e)
  }).catch(($, e, next) => readFailed(later($), 'tool.call{Glob}', e, next))
  on('tool.call', { tool: 'Grep' }, async ($, e, next) => {
    const walk = walkOf(e.path, e.glob === undefined ? [] : [e.glob], await $.session.cwd(), await homeOf($))
    return (await readRefusal($, 'Grep', [e.path ?? '', e.glob ?? '', walk.base], e.agentId, walk.walks)) ?? next(e)
  }).catch(($, e, next) => readFailed(later($), 'tool.call{Grep}', e, next))

  // A plan page's publish waits on a look at its final file (Phase 17 fix turns T and T3; scope item I): a whole Read of
  // the page, the session's or a helper's, is kept by its hash where the page was the same before the Read and after it
  // (`lookBefore`, `lookTaken`, neither throwing past the read); an Artifact call naming the page as a source is refused
  // where no look matches the file now (`publishRefusal`).
  on('tool.call', { tool: 'Read' }, async ($, e, next) => {
    const before = await lookBefore($, e as { file_path?: unknown })
    const result = await next(e)
    await lookTaken($, e as { offset?: unknown; limit?: unknown }, result, before)
    return result
  }).catch(($, e, next) => passOnFailed(later($), 'tool.call{Read}', e, next))
  // A publish that went through clears the planning page's mark (Phase 18 fix turn A; `pagePublished`, never throwing).
  on('tool.call', { tool: 'Artifact' }, async ($, e, next) => {
    const refused = await publishRefusal($, e as unknown as Record<string, unknown>)
    if (refused !== null) return refused
    const result = await next(e)
    await pagePublished($, e as unknown as Record<string, unknown>, result)
    return result
  }).catch(($, e, next) => publishFailed(later($), e, next))
  // The Claude Artifacts server's publish, the same gate and the same note (Phase 18 fix turn U; `versionSources`).
  on('tool.call', { tool: 'mcp__claude-artifacts__publish_files' }, async ($, e, next) => {
    const input = e as unknown as Record<string, unknown>
    const refused = await publishRefusal($, input)
    if (refused !== null) return refused
    const result = await next(e)
    await pagePublished($, input, result)
    return result
  }).catch(($, e, next) => publishFailed(later($), e, next))
  on('tool.call', { tool: 'mcp__claude-artifacts__publish_version' }, async ($, e, next) => {
    const input = await versionSources($, e as unknown as Record<string, unknown>)
    const refused = await publishRefusal($, input)
    if (refused !== null) return refused
    const result = await next(e)
    await pagePublished($, input, result)
    return result
  }).catch(($, e, next) => publishFailed(later($), e, next))
  // The small change's redraw (Phase 17 fix turn T6; `pageRedrawn`): a Write or an Edit of the run's page that went
  // through marks it written at the plan as it now stands, never throwing past the write; with no run armed, a plan
  // page's write marks its publish owed (Phase 18 fix turn A; `pageOwedWritten`).
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const result = await next(e)
    await pageRedrawn($, e.file_path, result)
    await pageOwedWritten($, e.file_path, result)
    return result
  }).catch(($, e, next) => passOnFailed(later($), 'tool.call{Write}', e, next))
  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const result = await next(e)
    await pageRedrawn($, e.file_path, result)
    await pageOwedWritten($, e.file_path, result)
    return result
  }).catch(($, e, next) => passOnFailed(later($), 'tool.call{Edit}', e, next))
  // The plan checker's run on the run's page is its check at its own result, a passing one (DECISIONS 800 (1);
  // `pageCheckStart`, `pageChecked`), never throwing past the run; any other run that changed the page's body is its write
  // (Phase 18 fix turn U; `shellPageBefore`, `shellPageWritten`).
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const start = await pageCheckStart($, (e as { command?: unknown }).command, 'bash')
    const shell = start === null ? await shellPageBefore($) : null
    const result = await next(e)
    await pageChecked($, start, result)
    await shellPageWritten($, shell, result)
    return result
  }).catch(($, e, next) => passOnFailed(later($), 'tool.call{Bash}', e, next))
  on('tool.call', { tool: 'PowerShell' }, async ($, e, next) => {
    const start = await pageCheckStart($, (e as { command?: unknown }).command, 'powershell')
    const shell = start === null ? await shellPageBefore($) : null
    const result = await next(e)
    await pageChecked($, start, result)
    await shellPageWritten($, shell, result)
    return result
  }).catch(($, e, next) => passOnFailed(later($), 'tool.call{PowerShell}', e, next))

  // The shell route around the file tools, decided at the permission check, before the command runs; the shell
  // tools' `tool.call` hooks above take the page checker's result alone. Best effort.
  on('tool.check', { tool: 'Bash' }, async ($, e, next) => {
    const command = String((e.input as { command?: unknown }).command ?? '')
    const no = await shellGuard($, 'Bash', command, (e as { agentId?: string }).agentId)
    if (no === null) return (await shellReserve($, 'Bash', command)) ?? next(e)
    return no
  }).catch(refuseShell)
  on('tool.check', { tool: 'PowerShell' }, async ($, e, next) => {
    const command = String((e.input as { command?: unknown }).command ?? '')
    const no = await shellGuard($, 'PowerShell', command, (e as { agentId?: string }).agentId)
    if (no === null) return (await shellReserve($, 'PowerShell', command)) ?? next(e)
    return no
  }).catch(refuseShell)
  // The Monitor tool runs a shell command too (docs/SPEC.md L-52): checked as Bash's is, the governance guard in every run, then the
  // reserve rule. A WebSocket watch (`ws`, no command) runs nothing, so it is not checked.
  on('tool.check', { tool: 'Monitor' }, async ($, e, next) => {
    const command = (e.input as { command?: unknown }).command
    if (typeof command !== 'string') return next(e)
    const no = await shellGuard($, 'Monitor', command, (e as { agentId?: string }).agentId)
    if (no === null) return (await shellReserve($, 'Monitor', command)) ?? next(e)
    return no
  }).catch(refuseShell)

  // The slice budget's wrap-up note rides on main-loop tool results past it, but for Bash and PowerShell, whose
  // `tool.call` hooks above take the page checker's result alone.
  on('tool.call', { tool: 'Read' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{Read}', e, next))
  on('tool.call', { tool: 'Write' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{Write}', e, next))
  on('tool.call', { tool: 'Edit' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{Edit}', e, next))
  on('tool.call', { tool: 'Glob' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{Glob}', e, next))
  on('tool.call', { tool: 'Grep' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{Grep}', e, next))
  on('tool.call', { tool: 'NotebookEdit' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{NotebookEdit}', e, next))
  on('tool.call', { tool: 'WebFetch' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{WebFetch}', e, next))
  on('tool.call', { tool: 'WebSearch' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{WebSearch}', e, next))
  on('tool.call', { tool: 'TodoWrite' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{TodoWrite}', e, next))
  on('tool.call', { tool: 'Agent' }, async ($, e, next) => {
    const refused = await builderRefusal($, e as { agentId?: string; subagent_type?: string }).catch(noted($, "the builder's guard could not be read"))
    if (typeof refused === 'string') return { deny: refused }
    await builderSpawn($, e as { agentId?: string; subagent_type?: string; model?: string }).catch(noted($, "the builder's spawn could not be noted"))
    return withBudgetNote($, e.agentId, await next(e))
  }).catch(($, e, next) => passOnFailed(later($), 'tool.call{Agent}', e, next))
  // The planning, refine or idea skill started by the Skill tool while a run goes here is refused in the typed command's
  // words, as the name typed is (review C-3-2): its turn would end with no banner and halt the run. The bare names
  // `ate-plan`, `ate-refine-plan` and `ate-idea` start the same skills (fix turn B's For the controller). A start let go
  // writes the line the name typed writes, its args as the goal, plan or idea (DECISIONS 938): so the idea skill's own
  // start of the plan skill is logged as planning's start.
  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const skill = String((e as { skill?: unknown }).skill ?? '').trim()
    const verb = skill === PLAN_SKILL || skill === 'ate-plan' ? 'plan' : skill === REFINE_SKILL || skill === 'ate-refine-plan' ? 'refine-plan' : skill === IDEA_SKILL || skill === 'ate-idea' ? 'idea' : null
    if (verb !== null && (await armedHere($))) return { deny: await planArmed($, verb) }
    const args = String((e as { args?: unknown }).args ?? '').trim()
    if (verb !== null) await log($, verb === 'plan' ? { event: 'plan-started', goal: args } : verb === 'idea' ? { event: 'idea-started', idea: args } : { event: 'refine-started', plan: args })
    return withBudgetNote($, e.agentId, await next(e))
  }).catch(($, e, next) => passOnFailed(later($), 'tool.call{Skill}', e, next))
  on('tool.call', { tool: 'ToolSearch' }, async ($, e, next) => withBudgetNote($, e.agentId, await next(e)))
    .catch(($, e, next) => passOnFailed(later($), 'tool.call{ToolSearch}', e, next))

  // The session's live permission mode, as the classic hooks carry it (design note 1, item 3; docs/SPEC.md L-98): a
  // typed `/ate` command fires no classic hook of its own, so the arm reads the last mode seen here. Both pass on unchanged,
  // but for the kickoff of an `/ate run` that is not in bypass: it is blocked where the engine lets a classic hook block it.
  on('classic.UserPromptSubmit', async ($, e, next) => {
    const blocked = await modeSeen($, 'classic.UserPromptSubmit', e.permission_mode)
    const result = await next(e)
    return blocked === null ? result : { ...result, block: blocked }
  }).catch(($, e, next) => passOnFailed(later($), 'classic.UserPromptSubmit', e, next))
  on('classic.Stop', async ($, e, next) => {
    await modeSeen($, 'classic.Stop', e.permission_mode)
    return next(e)
  }).catch(($, e, next) => passOnFailed(later($), 'classic.Stop', e, next))

  // The band (v6-build-plan §1 and §3): the box `dash.ts` draws, in every presence the status line has (a survey first),
  // from what the last draw kept; this hook only gathers the inputs and maps the spans to Box, Text, Button and Input. Each
  // button keeps today's press: Approve and Deny and Resume (`pressed`), an answer (`answerPressed`), Close, and the
  // footer's Undo of a change Claude's tool made (`undoPressed`); a paging button moves the band's own state. There is no Disarm here: the session's stop, asked in the chat, is the way. An answer field (S10t) is
  // an `Input` keyed by its item, so a redraw keeps it, and given no value, so a redraw never resets what was typed; its
  // Enter is an answer's press with the operator's own words. A surface whose table has no `Input` gets none (`fields`).
  // Off the terminal its words are in the surface's fixed-width face (`bandDrawn`'s `face`, Phase 14's check R2); a Claude
  // Code that refuses `mono` skips the hook, and its `.catch` draws the same band without it.
  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => (offHere ? next(e) : bandDrawn($, e, next, e.surface === 'terminal' ? {} : { mono: true })))
    .catch(($, e, next) => (next.called ? next(e) : bandDrawn($, e, next, {})))

  // The band's answer fields (C14, D:195): a change that leaves words in one marks it as holding words not yet sent, which
  // holds a halt's or an approval's move to In Focus (`fieldTyped`); its Enter, once the answer is taken (its own
  // `onSubmit`, beneath), or a change that leaves it empty unmarks it, and the last field unmarked makes the held move
  // (`fieldDone`). The mark is written only where it changes, never at each keystroke. The draw cannot tell: it never writes.
  on('ui.input', { plugin: 'ate', component: 'AbovePrompt', element: /^(ans|ex)-/ }, async ($, e, next) => {
    const taken = await next(e)
    if (e.kind === 'change' && e.value !== '') await fieldTyped($, e.element)
    else await fieldDone($, e.element)
    // Its Enter, or a change that leaves it empty, drops the band's ring mark (C11); a change that leaves words keeps it.
    if (e.kind !== 'change' || e.value === '') await ringAt($, null)
    return taken
  })

  // The band's focus ring (C11): a move landed on one of the band's own elements marks its key, so the hint under the
  // prompt names the way back to the chat; a move onto another plugin's element or one of the engine's stops drops the
  // mark, and a refused move, which keeps the ring where it was, changes nothing. Every plugin's moves, so it sees those.
  on('ui.focus', { plugin: '*', component: 'AbovePrompt' }, async ($, e, next) => {
    const moved = await next(e)
    if (!('deny' in moved)) await ringAt($, e.plugin === 'ate' ? e.element ?? null : null)
    return moved
  }).catch(($, e, next) => passOnFailed(later($), 'ui.focus', e, next))

  // A key the editor took as an edit, or a paste, in the main prompt box (C11): the keyboard is the chat's, so the ring's
  // mark drops and the hint's way back to the chat ends. The edit goes on as it came; the box is what the editor resolves.
  on('prompt.edit', async ($, e, next) => {
    const box = await next(e)
    await ringAt($, null)
    return box
  }).catch(($, e, next) => passOnFailed(later($), 'prompt.edit', e, next))

  // The approval gate as a pane: the band is drawn on the terminal and the desktop only, a pane on every surface.
  on('ui.render', { component: 'Pane', requestId: GATE_PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    await firstDraw($, 'gate-pane', e.surface)
    const shown = await read($, view)
    if (shown === null || shown.gate !== 'approval') return <Text>No ATE approval is pending.</Text>
    const via = `a button press in the ATE approval pane (${e.surface})`
    // The approval card (design note 5, A3): the header, the request word for word, what each answer leads to, the
    // buttons in Claude Code's brackets, coloured by role, with no hotkey (DECISIONS 2026-10-26, round 1), two cells apart
    // as the band keeps them (S10q), the typed words.
    return (
      <Box flexDirection="column">
        <Text color={colorOf('approval')}>{header(shown)}</Text>
        <Text>The session asks: {shown.halted ?? ''}</Text>
        <Text dimColor>Approve: the session goes on with the phase.</Text>
        <Text dimColor>Deny: the session stops and the run halts.</Text>
        <Box gap={2}>
          <Button key="approve" variant="primary" label="Approve" onPress={() => pressed($, 'approve', via)}>
            <Text color={ROLE_LOOK.go.color} bold={ROLE_LOOK.go.bold}>Approve</Text>
          </Button>
          <Button key="deny" label="Deny" onPress={() => pressed($, 'deny', via)}>
            <Text color={ROLE_LOOK.stop.color}>Deny</Text>
          </Button>
        </Box>
        <Text dimColor>Or type approve or deny at the prompt.</Text>
      </Box>
    )
  })

  // ATE's own prompts drawn as one compact row (design note 5, E): the words are unchanged, stored and read by the model
  // as they were; the row passes through while expanded (ctrl+o), so the full text shows there.
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const origin = e.props.origin
    if (e.props.isExpanded || origin.kind !== 'plugin' || origin.name !== 'ate') return next(e)
    const { Text } = $.ui.resolve(e)
    return <Text dimColor>{redact(compactRow(e.props.text))} (ctrl+o shows the full text)</Text>
  })

  // The spinner's word while a run is armed (design note 5, N2); outside a run, or halted, the engine's own.
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const shown = await read($, view)
    const word = shown === null ? null : spinnerWord(shown)
    return next(word === null ? e : { ...e, props: { ...e.props, word } })
  })

  // The hint under the prompt (design note 5, N3): while a run is halted or waits on the operator, the one thing to type,
  // before the engine's own hint; else the engine's alone. While the band's ring holds one of its elements, the way back
  // to the chat comes first; else, beside the thing to type, where typed words go (C11). It reads the ring's mark only.
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    const shown = await read($, view)
    const ours = shown === null || !runShownView(shown) ? null : hintOf(shown)
    const ringed = (await read($, bandRing)) !== null
    const words = ringed ? (ours === null ? 'in the box: Esc goes back to the chat' : `in the box: Esc goes back to the chat · ${ours}`)
      : ours === null ? null : `${ours} · typed words go to the chat`
    if (words === null) return next(e)
    return next({ ...e, props: { ...e.props, hint: e.props.hint === '' ? words : `${words} · ${e.props.hint}` } })
  })

  // The run's model, pinned. A reply from a phone or web client (Remote Control) names that client's model,
  // and every later request ran on it (2026-10-02: Haiku to Opus 5.5). The first main-loop request after
  // arming names the run's model; a later one naming another goes on the run's. Subagents keep their own
  // (the validator, spawned through `$.agent.spawn`, steps past this hook). First, on a step with no `agentId`, armed or
  // not, it holds the request's effort for Settings' Main row; a subagent's never changes it (DECISIONS 2026-10-28).
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) mainEffort = e.effort === undefined ? undefined : String(e.effort)
    // A step that carries an `agentId` shows its turn a subagent's, no main turn (BUG-004, BUG-002).
    if (e.agentId !== undefined) await turnLeft($, e.turnId, true).catch(noted($, "a subagent's turn could not be noted over"))
    // Each step is kept by its agent (S13v, C39; `stepNoted`).
    await stepNoted($, e.agentId).catch(noted($, 'a step could not be noted'))
    const state = e.agentId === undefined ? await load($) : null
    if (state === null || !state.armed) return yield* next(e)
    // This machine's effort (Phase 20, slice B; DECISIONS 874 (4)), on this main step only: unset leaves the step as it came.
    const effort = await machineNow($, 'effort').catch(() => 'default')
    if (effort !== 'default') e = { ...e, effort: effort as NonNullable<typeof e.effort> }
    if (effort !== 'default' && effortNoted !== e.turnId && e.turnId !== armTurn) {
      effortNoted = e.turnId
      await log($, { event: 'effort', effort })
    }
    if (state.model === undefined) {
      const pinned = await change($, now => (now !== null && now.armed && now.model === undefined ? { ...now, model: e.model } : undefined))
      if (pinned.changed) await log($, { event: 'model', model: e.model })
      return yield* next(e)
    }
    if (e.model === state.model) return yield* next(e)
    if (pinNoted !== e.turnId) {
      pinNoted = e.turnId
      await log($, { event: 'model-pinned', asked: e.model, pinned: state.model })
    }
    return yield* next({ ...e, model: state.model })
  }).catch(async function* ($, e, next) {
    return yield* stepFailed(later($), e, next)
  })

  // Which screens join the session (a phone through Remote Control, the desktop app), for the gate's evidence.
  on('session.attach', async ($, e, next) => {
    const attached = await next(e)
    await log($, { event: 'surface-attach', surface: e.surface })
    return attached
  })

  // The session ends (C21; docs/SPEC.md L-37). At a `/clear` the process goes on under a new id and no `session.start`
  // fires, so a lease this process holds under the ending id (`e.sessionId`, whatever id is read inside the hook) follows
  // it: the ended id is kept, and the heartbeat moves `owner` to the new one. A `/resume` away leaves the lease with the
  // run's own conversation (C23's "Stays put"). Inside the hook's one short bound (SessionEndInput): one read of the
  // stored loop and one write of this process's `$.state`, or, as the process leaves, one step of the stored loop.
  on('session.end', async ($, e, next) => {
    try {
      if (e.reason === 'clear') {
        // The run's own conversation cleared while an away was still marked (C23): the away ends, and the `/clear` goes as below.
        if (beside.away !== null && beside.away.owner === e.sessionId) beside.away = null
        // A second `/clear` before the beat moved the lease keeps the id noted first, which `owner` still holds, so the
        // next beat moves the run to the id read then (S13g-3).
        const loop = await load($)
        const noted = await read($, clearedId)
        if (loop !== null && loop.armed && !(noted !== '' && loop.owner === noted) && holdsLease(loop, { ...(await leaseOf($)), id: e.sessionId })) await update($, clearedId, () => e.sessionId)
      } else if (e.reason === 'resume') {
        await update($, clearedId, () => '')
        // A `/resume` away (C23): the lease the last beat kept, where it is still the stored run's, is kept beside the
        // conversations, since the next one's `$.state` holds none of it; a second `/resume` keeps the first's.
        const loop = beside.away === null && beside.held !== null ? await load($) : null
        if (loop !== null && loop.armed && beside.held !== null && loop.owner === beside.held.owner && loop.mark === beside.held.mark) beside.away = beside.held
      } else if (e.reason === 'prompt_input_exit' || e.reason === 'other') {
        // The process is leaving (C17): the lease it holds under the id it follows lapses at once in one quiet write, the
        // owner and the mark kept, so the next start takes the run over with no 30 s; the heartbeat beats it no more.
        const lease = { ...(await leaseOf($)), id: beside.away?.owner ?? ((await read($, followed)) || e.sessionId) }
        await change($, now => (now !== null && now.armed && holdsLease(now, lease) ? { ...now, beat: 0 } : undefined), true)
      }
    } catch (error) {
      noted($, 'the session end could not be noted')(error)
    }
    return next(e)
  })
}
