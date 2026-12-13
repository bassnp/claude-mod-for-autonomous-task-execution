export type LoopView = {
  armed: boolean
  ledger: string
  index: string
  rekicks: number
  compactions: number
  halted: string | null
  // A main turn that ended at the halt (docs/SPEC.md L-266): its time, its banner, or its reason for an interrupted,
  // refused or failed end.
  haltedTurn?: { at: number; banner: string | null; reason: string | null } | null
  // The run's wait on the operator: the band shows it with 🔵.
  waiting: string | null
  gate: 'approval' | null
  lastBanner: string | null
  // The look: the run's name; from its record, the phase's title and attempt and the phases done and in
  // all (null where the record could not be read); whether the checker is out on a claim; and the open items a wait on
  // the operator waits on, each with its options in `BACKLOG.md`'s order (the band's 🔵 line and its answer buttons).
  run: string
  title: string | null
  attempt: number | null
  done: number | null
  total: number | null
  checking: boolean
  asks: LookAsk[]
  // A usage-limit wait whose kick is due (docs/SPEC.md L-34), and the Escape beat: a turn the operator interrupted, until
  // the next main turn ends or the add-on's kick starts its turn; `escapeIdle`, the
  // beat with no turn running, so the run waits on the operator's message.
  limitWait: boolean
  escape: boolean
  escapeIdle?: boolean
  // A `/resume` away: the run's own conversation, by the first 8 characters of its id, while this process
  // shows another; null or absent otherwise.
  away?: string | null
  // Another session holds the run on a live lease: its session id's first 8 characters and its last beat (clock ms),
  // read from the stored run at each full draw; null or absent otherwise, and while the run is away.
  holder?: { id: string; beat: number } | null
  // An agent of the run told quiet: its words (`the main turn`, or `helper` or `checker` and the first 8
  // characters of its id) and its last step (clock ms), aged at each draw; null or absent where none is told.
  quiet?: { who: string; since: number } | null
  // The box: the record's phases as the add-on last kept them (each phase's first start and its pass, ISO;
  // none where no record is kept), the open items of the run's backlog, when the run halted (clock ms; null where the stored
  // run has no `gateAt`) and when a usage-limit wait ends (clock ms).
  phases: LookPhase[]
  openItems: number
  haltedAt: number | null
  backAt: number | null
  // The moment between a decision and its kick, while the run is armed and not halted; none
  // where the run is in no such moment.
  moment?: LookMoment | null
  // In Focus: the checker is due on the claim and not yet out (its stage reads `starts`), and the run's arm set a
  // re-kick cap of its own (a cap halt reads `, set for this run`).
  checkerDue?: boolean
  // The agent due or out is the final re-check (DECISIONS 885 (6)), which the band and the status line name in place of the
  // checker on a phase; absent or false otherwise.
  recheck?: boolean
  capSet?: boolean
  // A pause's halt (`haltBy: 'pause'`), which the band draws as paused; the pause after this phase's phase while it is
  // set (Phase 20, slice A; DECISIONS 874 (2)), null or absent while none is.
  paused?: boolean
  pauseAfter?: number | null
  // The continue until rule other than all, in its own words (`phase 3`, `18:30`, `2h`), which In Focus's Next names; null
  // or absent under all (Phase 20, slice C; DECISIONS 878 (d)).
  until?: string | null
}

// The moment between a decision and its kick: `compacting` after a PASS (or, with no checker, the record's move), from
// the phase passed to the one the kick runs; `refreshing` for a FAIL's re-kick, a budget refresh or a 🔵's skip-ahead,
// `next` the phase the kick runs (the same phase but for the skip-ahead).
export type LookMoment = { kind: 'compacting' | 'refreshing'; cause: 'pass' | 'move' | 'refresh' | 'fail' | 'skip'; from: number; next: number }

// `parkedOn`: the items a parked row waits on, as the record keeps them (none on an older kept record).
export type LookPhase = { n: number; status: string; attempts: number; startedAt: string | null; doneAt: string | null; parkedOn?: string[] }

// `settlesAt`: when the quiet timer settles a choice on its first option (ISO), as `settles` is its clock time.
export type LookAsk = { id: string; kind: string; text: string; settles: string | null; settlesAt: string | null; options: string[] }

// One row of setup's record (docs/SPEC.md L-151 to L-153). `kind`: a settings key the
// add-on drops (`key`), a plugin it switches off (`plugin`), a file the add-on found (`file`) or the setup skill proposed
// (`judgement`), and the two rows always there (`gitignore`, `local`). `what` is the row as the stored record names it, a
// settings file and a key's name, or a file's path from the project root; never a value. `sha256` is the add-on's:
// a file's bytes (the empty text where it is absent), or a key's `<source>:<file>:<key>=<value as JSON, keys sorted>`.
export type SetupRow = {
  kind: 'key' | 'plugin' | 'file' | 'judgement' | 'gitignore' | 'local'
  what: string
  action: 'remove' | 'rewrite' | 'off' | 'exclude' | '(created)'
  reason: string
  sha256: string
  // A file row's path from the project root.
  path?: string
  // A settings row's source, its file as the row names it, and the key.
  source?: 'user' | 'project' | 'local'
  file?: string
  key?: string
  // A judgement rewrite's lines to drop, each as it stands in the file; the `.gitignore` row's lines to add; the local
  // settings row's keys to gain.
  lines?: string[]
  adds?: string[]
}

// Setup's state for one project, in the store under `setup:<root>`: the scan that is open
// (`draft`) or whose rows are taken, its work due (`judged`), in the session that made it. `fixed` is the add-on's rows
// in the work's order (the two always-present rows last), `seen` what it reports and leaves alone, `candidates` the only
// paths a judgement row may name (from the root); `rows` the judgement rows taken. After the work: `done`;
// `commit-failed` (the clean stands, the next `/ate setup` retries the commit, and `work.changed` counts as ATE's own in
// the dirty check meanwhile); `restore-failed` (the next `/ate setup` repeats the restore before it scans), then
// `stopped` once it is back. Work that stopped before the clean, or whose clean was put back, leaves `judged`.
export type SetupState = {
  id: string
  session: string
  at: number
  stage: 'draft' | 'judged' | 'done' | 'commit-failed' | 'restore-failed' | 'stopped' | 'undone'
  fixed: SetupRow[]
  seen: string[]
  candidates: string[]
  rows?: SetupRow[]
  work?: SetupWork
  // A `draft` whose first rows call refused a row and took nothing: its next call is taken as it stands.
  again?: true
  // The works of the setups done here before this one and not yet undone, oldest first (review QA-1): one undo puts
  // back every one of them and this record's own done work, newest first.
  earlier?: SetupWork[]
}
// What a setup's work did: its backup's id, the paths its clean changed (from the root), the commit's
// paths and message lines, the commit's sha (null: none yet, or nothing tracked changed), and what a restore puts back
// (each copy to its place, absolute) and removes (the files setup created).
export type SetupWork = {
  archive: string
  changed: string[]
  commit: { paths: string[]; body: string[] }
  sha: string | null
  restore: { from: string; to: string }[]
  created: string[]
}
// One backup setup made and can prove it wrote, in the store under `archives:<root>` (read to expire old backups):
// its id, its folder, when it was made (clock ms) and the SHA-256 of its MANIFEST.json as written.
export type ArchiveEntry = { id: string; path: string; createdAt: number; manifestSha256: string }
// A claim through ATE's tool refused because the phase's work stood uncommitted in the project's git (Phase 17 fix turn
// Q; DECISIONS 748 (D) (4)), kept on the stored run as `claimUncommitted`: the phase and the attempt it was refused in
// (the record's count, null where it could not be read). The next claim of that phase in that attempt is taken, its
// `claim-taken` line naming the paths left; a claim in a later attempt, or of another phase, is read afresh.
export type ClaimUncommitted = { phase: number; attempt: number | null }

declare module 'claude-code' {
  interface PluginState {
    'ate': {
      view: LoopView | null; booted: boolean; leaseMark: string; clearedId: string; followed: string; awayTurn: string; runRoot: string
      // Whether this process still hosts the session it started with: ← to agent view leaves it with none.
      sessionHere: { repl: boolean; seen: boolean; missed: number; gone: boolean }
      // The look's figures, kept from the run's record and backlog as the add-on itself last read or
      // wrote them, so a redraw of the band or the status line reads no file.
      lookRecord: {
        name: string
        // `parkedOn`: the items a parked row waits on; none on a record kept before it.
        phases: { n: number; title: string; attempts: number; status: string; startedAt: string | null; doneAt: string | null; parkedOn?: string[] }[]
      } | null
      lookItems: {
        name: string
        items: { id: string; kind: string; phase: number; text: string; status: string; settlesAt: string | null; options: string[]; answer: string | null }[]
      } | null
      // The run whose read for the look left each cell empty or another run's, so a redraw reads that cell
      // no more until a draw finds it the run's.
      lookMissed: { record: string | null; items: string | null }
      // Usage's sparkline: the context's tokens sampled every 10 s while a turn is open, the last 21
      // (the sparkline's 20 rates).
      spark: number[]
      // The prints of this session's own writes (the grant folder), by the survey's name of
      // each file, with the arming they were made in: the stored loop's `epoch`.
      ownPrints: { epoch: number | undefined; prints: Record<string, string> } | null
      // The mark of the add-on's own compaction (docs/SPEC.md L-85): null when none is in flight; `used` is what the
      // rebuild answered it with (each part's length in characters, the tail's messages), null until it has; `cause`
      // is the cause of the re-kick it comes before, the rebuilt message's first words.
      ownCompact: { used: { parts: Record<string, number>; tail: number } | null; cause?: string } | null
      // The turns that started and are still open, by id, oldest first; the newest is held as the main loop's running turn,
      // and a turn whose step or end carries an `agentId` leaves (a subagent's). Empty between turns.
      openTurns: string[]
      // The add-on's own kick from its submit until its turn is taken: `mark` is the
      // kick's first line; `turn` the first main-loop turn that started after it, whose end takes it; `at` its submit time
      // on the add-on's clock, and `told` once the minute tick has told it lost.
      kickPending: { mark: string; turn?: string; at?: number; told?: true } | null
      // A send of ATE's that is no loop kick, barred by a running main turn or a pending kick and owed to a main turn's end
      // (DECISIONS 885 (7); `barredSend`): that turn (null: the next main turn's), the send, why it went, the run's arming,
      // and its course where it was armed (its phase and re-kick count; null where it was not).
      sendOwed: { turn: string | null; kick: { prompt: string } | { skill: string }; why: string; epoch: number | null; course: string | null; line?: Record<string, unknown> } | null
      // The last step of each agent of the run: the main turn under `main`, a subagent by its `agentId` (the
      // checker's from its spawn); `told` once the minute tick or a stall wake has told it quiet. A key goes at its own end.
      agentSteps: Record<string, { at: number; told?: true }>
      // The faults the minute tick's sweep has told, each as `<epoch> <fault>`: each is told once a run.
      sweepFailed: string[]
      // The files whose copy a write skipped, each as `<epoch> <label>`: each is told once a run.
      copySkipTold: string[]
      // The owed go's kicks this process has sent, each as `<epoch> <mark's time>`: each mark is sent once.
      owedSent: string[]
      // The turns whose decision threw, for the minute tick to decide again: each turn's end, the stored run's
      // count and arming as its read found them (null where that read threw), its first throw's time, its throws in a row
      // and the last one's words. One an agent, the main turn's with no `agentId`.
      owedTurns: { turnId: string; agentId?: string; reason: string; answer: string; turns: number | null; epoch: number | null; at: number; throws: number; fault: string }[]
      // The faults a turn left undecided has told, each as `<epoch> <fault>`: each is told once a run.
      undecidedTold: string[]
      // The last permission mode a classic hook saw, which hook, and when; and the arming whose kickoff is to warn
      // when its mode is not bypass, or, armed by `/ate run <run>`, to disarm.
      lastMode: { mode: string; hook: string; at: number } | null
      // The holder and the run's epoch this process last told its Claude of in a session that does not hold the run.
      holderTold: { owner: string; epoch: number | null } | null
      // A take's (`resume`): the holder it took the run from, to hand the lease back to where the kick's mode is not bypass.
      modeAwaited: { epoch: number | undefined; run?: string; resume?: { owner: string | null; mark: string | null } } | null
      // The arming whose restart line was said in this session (said once).
      resumeTold: { epoch: number | undefined } | null
      // The plan page's block written since the last kick's args line; the arming and why of the last `page-skipped` line.
      pageStale: boolean
      pageSkipped: string
      // The yolo switch as last changed in this process, and the setting's value when it was;
      // and the arming whose `.orphaned_at` was logged.
      yoloLive: { on: boolean; over: boolean } | null
      orphanNoted: { epoch: number | undefined } | null
      // The one unlock this session holds: its id, the session it was made in, the path's
      // full form, its folded form and the form a person reads, and when it ends (clock ms).
      unlock: { id: string; session: string; path: string; key: string; rel: string; until: number } | null
      // The setup scan whose skill turn is awaited in this process: its id, the main turn
      // taken as the skill's (`byId` when that turn's text held the id), whose end shows the fixed rows alone when the
      // skill made no rows call.
      setupTurn: { id: string; turn?: string; byId: boolean } | null
      // A setup skill start the host refused: the words the refusal gave, due in the band until the next prompt is sent.
      setupRefused: { words: string } | null
      // A plan page written with no run armed here and not published since: its path from the root, and whether the
      // prompt to publish it went (once per write).
      pageOwed: { rel: string; told: boolean } | null
      // The status line: the Escape beat, a main turn the operator interrupted, by the arming and phase
      // it was in; the phases of the plan the root holds for `/ate run` (null: none), as the last full redraw found it: their
      // count and, where every row names one, their numbers (Ready's marks, DECISIONS 732 (B) (7), 736 (C) (1); a count alone
      // is a store written before the numbers rode beside it); this session's first sight (its id, clock ms), until its
      // counts are stored; when git's commit count was last read; and what the last draw drew from: its presence, view,
      // planned phases and their numbers, and counts.
      escapeBeat: { epoch: number | undefined; baseline: number | 'COMPLETE' | null } | null
      lineKept: {
        presence: 'run' | 'done' | 'ready' | 'none'
        view: LoopView | null
        phases: number | null
        // Absent in a store written before the numbers rode beside the count: the band numbers 1 to it until a full redraw.
        phasesAt?: number[] | null
        counts: { since: number; compactions: number; commits: number; agents: number }
        // A run a disarm kept, while Ready draws: its name, its place, its ledger's phases.
        kept?: { run: string; place: string; phases: { n: number; status: string }[] } | null
      } | null
      planned: { count: number; ns: number[] | null } | number | null
      countsSeen: { id: string; since: number } | null
      commitsAt: number | null
      // The box: the band's own state (its open tab, how far its body is paged, whether it is opened,
      // the fold opened in it, the item whose Type to explain field is open), and the minute the band was last
      // redrawn on, so its clocks tick; the newest change the add-on made (an event of `ate.events.jsonl`'s, by its clock
      // ms), the footer's for about a minute, with a change Claude's tool made or took back, its setting.
      bandUi: {
        tab: 'focus' | 'backlog' | 'timeline' | 'usage' | 'agents' | 'priorities' | 'settings'; offset: number; opened: boolean
        fold?: 'answered' | 'settings' | 'roles'; field?: string
      }
      bandMinute: number | null
      // A count written at each hide or show of the band, so it redraws (Phase 20, slice C; DECISIONS 878 (c)).
      bandHiding: number
      // A count written where a read again of the settings the band drew changed them, so it redraws (Phase 22, V2-D).
      settingsRead: number
      // Its other fields are D's `DashChange`'s: a follow-up's phases, an answer's own words
      // and the arming of an answer that holds; a set of office hours the run took (`adopted`, DECISIONS 614 (2)).
      bandChange: {
        event: string; id?: string; at: number; setting?: { key: string; from: number | string; to: number | string; epoch: number | null; adopted?: true }
        follow?: { phases: number[]; chosen: string }; words?: { text: string; option: boolean; who: string }; held?: { epoch: number | null }
        // The run ATE's tool's `run` armed, its kickoff held for the footer's minute.
        run?: string
      } | null
      // Settings' changes made with no run armed here (docs/SPEC.md L-227), in order, until the next arm: each its
      // id, its setting, its value before and after, the settings file it was kept in, the key's raw value there before
      // (absent where the key was not), and whether it is undone.
      idleChanges: { id: string; key: string; from: number | string; to: number | string; file: string; before?: unknown; undone?: true; asked?: true; claude?: true }[] | null
      // The band answer fields holding words not yet sent, by key, and whether a halt's or an approval's move to In Focus
      // is held on them, made once the last one is sent or cleared and dropped at the operator's own paging press, which
      // keeps only the fields the view it opens draws.
      bandFields: { fields: string[]; held: boolean }
      // The key of the band's own element its focus ring was last moved onto, while the band can know the ring holds it:
      // dropped at each band press, a field's Enter or emptying change, the operator's own message, a move of the
      // band's view and each arm. The hint under the prompt reads it.
      bandRing: string | null
      // The held steps this session took off the stored run and could not put back (docs/SPEC.md
      // L-219), each as the stored run holds a step (`StartHeld`), put back at the session's next held start.
      heldKept: { kind: 'halt' | 'wait' | 'run'; rows: number[]; due: number; epoch: number | null; via: string }[]
      // The rulebook's text as this process's last good compose read it, and whether the unarmed toast for a rulebook
      // not sent has shown since (docs/SPEC.md L-260).
      rulebookKept: string | null
      rulebookToasted: boolean
    }
  }
}
