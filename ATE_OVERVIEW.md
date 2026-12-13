# ATE overview

The detail behind the [front page](README.md): starting Claude Code for ATE, what ATE runs, sends and guards, office hours, limits and the checker's model.

## Start Claude Code in bypass mode

ATE runs its loop in bypass permissions mode. Start Claude Code with:

```
claude --dangerously-skip-permissions
```

A session started without this flag cannot enter bypass mode, so start it this way each time. `/ate run` refuses to start a run in a session that is not in bypass mode.

### Start it through ATE's launcher

ATE ships a launcher that starts Claude Code again after a crash. Start it from your project's folder in place of `claude`, with the same options. In bash:

```
ATE=~/.claude/plugins/cache/autonomous-task-execution/ate/<version>
node "$ATE/host/launch.mjs" --dangerously-skip-permissions
```

In PowerShell, set the folder with this line, then run the same `node` line:

```
$ATE = "$HOME/.claude/plugins/cache/autonomous-task-execution/ate/<version>"
```

- **What it does:** it starts Claude Code in this folder, as plain `claude` would. After an unexpected end (a crash, a kill), it waits 5 seconds and starts it again with `claude --continue` and your options, at most 3 times in a row; a session that ran 10 minutes or more counts afresh. ATE then takes the run over, as after any restart. Each line it writes starts `ate launcher:`, and it writes no file.
- **What it does not do:** it starts nothing after a normal end, after Ctrl+C or after you close the window. It cannot help after a power cut or a PC restart, and the desktop app has no launcher. It takes options only: a prompt, `-p` and `--print` are refused, and so is a start inside a Claude Code session. Where two sessions ran in one folder, `--continue` may pick the other's conversation (Unverified). Its tests run it against a stand-in for Claude Code; no live run of it is recorded.
- **ATE's folder** is the copy Claude Code makes at install. `<version>` is ATE's version, such as `1.0.0`: list the `ate` folder above to see it. Claude Code's [plugin loading reference](https://code.claude.com/docs/en/plugins/loading) (read 2026-11-24) says that Claude Code's plugins folder is "~/.claude/plugins unless you set CLAUDE_CODE_PLUGIN_CACHE_DIR", that it holds "One directory per installed version of a marketplace plugin", by marketplace, plugin and version, and: "Because ${CLAUDE_PLUGIN_ROOT} points at a version directory, a plugin’s root path changes with every version." So after each update of ATE, start the launcher from the new version's folder. Under a profile folder that `CLAUDE_CONFIG_DIR` names, the installed copy of ATE is under that folder's `plugins/` instead ([KNOWN_LIMITS](docs/KNOWN_LIMITS.md#the-guards-yolo-and-the-unlock)).

## Experimental

ATE is a plugin for Claude Code. It runs a written plan one phase at a time, and a separate checker reviews each phase before the next one starts. It stops for the decisions that belong to a person.

ATE is experimental. It is meant for people who are experienced in orchestrating autonomous coding agents, and who accept that the agent works without asking before each step.

Its commands are six, none with required words: `/ate setup`, `/ate idea`, `/ate plan`, `/ate refine-plan`, `/ate run` and `/ate status`. Everything else you ask in plain words ("pause the run", "pause after this phase", "continue until 18:30", "effort high", "notifications none", "hide the band", "yolo off", "unlock CLAUDE.md"), and the session does it through ATE's own tool. A pause after this phase, or continue until a phase, a time or a number of hours, halts the run at a phase close, and `resume` goes on; the main session's effort and which of ATE's notices reach you are kept per machine, and Settings' rows step them too: [The run's controls](docs/HOW_IT_WORKS.md#the-runs-controls). While a run is going in a window, `/ate idea`, planning and refine are refused there; while it is paused or halted, they go on. How they fit together: [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md).

**The session's control.** The session may do, unasked, any act that can be undone, each with its `[ Undo ]`, and a short list of acts only on your ask: [The guards](docs/HOW_IT_WORKS.md#the-guards) tells which. The trade-off: [docs/SECURITY.md](docs/SECURITY.md).

## Bypass mode and the sandbox

In bypass mode the agent's tool calls run without asking you first. Anthropic's own guidance on this mode, from [Choose a permission mode](https://code.claude.com/docs/en/permission-modes) (read 2026-10-21):

> "Only use this mode in isolated environments like containers, VMs, or dev containers without internet access, where Claude Code cannot damage your host system."

> "bypassPermissions offers no protection against prompt injection or unintended actions."

**Native Windows has no sandbox for Claude Code.** From [Configure the sandboxed Bash tool](https://code.claude.com/docs/en/sandboxing) (read 2026-10-21): "The sandbox runs on macOS, Linux, and WSL2. On native Windows, Claude Code runs commands unsandboxed."

ATE's guards are a best effort against a model's mistakes. They are not a sandbox, and they do not protect you from a model that works against them on purpose. ATE's safety comes from test-first work, the checker and the plan's stops. Use it only where you accept that.

## Requirements

- Claude Code 2.1.295 or later, tested on 2.1.346. On an older version ATE refuses to arm a run. On a newer one it works and notes the version it was tested on.
- git. Setup reads the project with it and makes one commit.
- Node.js 22 or later, on your `PATH`.
- Windows 11 for the desktop pop-ups. Other systems are untested (see [License, costs and platforms](#license-costs-and-platforms)).

## What ATE runs, sends and fetches

- **Runs:** `git` in your project (setup's scan and its one commit, named "ATE setup"); `node` for its setup helper; and, on Windows only, Windows PowerShell for the pop-up.
- **Starts:** Claude Code agents inside your session: the checker after each phase, the final re-check before the run completes, and the agents a phase asks for. They run on your Claude Code login and use your usage.
- **Sends:** nothing of its own over the network. Its rulebook, about 19 KB of text, is added to the system prompt of every request in every session where ATE is enabled, armed or not, so it goes to Anthropic with your requests.
- **Fetches:** nothing. Installs and updates come through Claude Code's own `plugin` commands, from this GitHub repo.
- **Writes, in your project:** `.ate/` (its records: the run, the decisions, the backlog, your saved messages; git-ignored by its own `.gitignore`, except `.ate/config.json`, which holds the project's shared settings, so git keeps it), `ate.events.<session id>.jsonl` (its event log, one file per window, with that window's `ate.events.<session id>.1.jsonl`, the one older file kept once the file passes about 5 MiB; setup's `.gitignore` line `ate.events*.jsonl` ignores them all), `BACKLOG.md` beside your plan's ledger, and `.pre-ate-archive/` (setup's backups, which ATE deletes after 30 days).
  - Setup starts by itself, once, at ATE's first activation in the project (the first start after the install, where `.claude/settings.local.json` turns ATE on and no setup has run), or when you type `/ate setup` or ask the session for it. Once its setup skill has judged your rule files, setup also changes, at once, the files its rows name, each backed up first: it adds ATE's ignore lines to `.gitignore`, drops hook, output-style and agent keys from `.claude/settings.json` and `.claude/settings.local.json`, switches other plugins off and keeps nested rule files from loading in `.claude/settings.local.json`, and removes or rewrites each other file a row names (rule files, old event logs). It commits nothing but setup's one commit. A file or setting that changed while the skill read it is left out, and the reply names it.
  - `/ate setup undo` puts those files back and writes `.ate/off`, which keeps ATE off in the project until `/ate setup` sets it up again: [Setup](docs/HOW_IT_WORKS.md#setup) tells how. The file and shell guards still run until you uninstall ATE.

### Usage limits

When a turn stops at a usage limit, ATE waits until the limit resets, plus one minute, and then goes on with the run; with no reset time, it waits 1, 5, 15 and then 60 minutes and halts for you at the fifth error in a row. The detail, and what has not been measured: [Context, stalls and usage limits](docs/HOW_IT_WORKS.md#context-stalls-and-usage-limits).

### What ATE draws

**The band.** Above the prompt, in the terminal and in the desktop app, ATE draws one box with seven tabs: In Focus, Backlog, Timeline, Usage, Agents, Priorities and Settings; a click on a tab's name opens it. In Focus shows the run's state, the phase in hand and the one question, approval or halt that needs you, and Backlog shows the open items, each choice a button. For about a minute after an answer or a change, the band's last row says what changed. What each tab and button does: [A run](docs/HOW_IT_WORKS.md#a-run).

**The compact rows.** A message ATE sends the session itself, such as a wake after a context refresh or your answer to a request, shows in the chat as one dim row that says what it is, followed by "(ctrl+o shows the full text)".

## The rule-file guard

Rule files are `CLAUDE.md`, `AGENTS.md`, `CLAUDE.local.md`, `.mcp.json`, `.claude/settings*.json`, and the folders `.claude/hooks`, `skills`, `agents`, `rules`, `commands` and `output-styles`.

- **Yolo is on unless you turn it off.** With yolo on, rule files are open to the agent and each change is logged. Ask the session to turn it off, or turn it off in the `/config` menu, which also shows which it is.
- **With yolo off, ATE refuses the agent's writes to rule files,** so `/init`, the skill-creator skill and other tools that write them are blocked. An unlock allows the agent one edit of one such file, within 10 minutes, in this session: the session makes it through ATE's tool where it needs one, saying so, or when you ask for the unlock of a file, and until its edit the tool's undo, or the box's Undo in its minute, takes it back ([how](docs/HOW_IT_WORKS.md#the-guards)). Yolo on opens them all.
- **Locked in every mode, yolo included:** ATE's own records (`.ate/`), its install folder, setup's backups (`.pre-ate-archive/`), Claude Code's plugin folders and Claude Code's credential file.
- **Local scope:** ATE installs at local scope, for you, in this project only. Nothing is committed for your teammates.

The guard's gaps are listed in [docs/KNOWN_LIMITS.md](docs/KNOWN_LIMITS.md#the-guards-yolo-and-the-unlock).

## Office hours and the quiet timer

ATE reaches you by a Windows desktop pop-up only, and only inside your office hours. The Notifications setting can narrow ATE's own notices, the pop-ups among them, to `gates` (only an approval, a new question's pop-up and a halt the run reached on its own; a pause asked for stays quiet) or `none`; a reply to your own ask always comes.

- **Office hours have no default.** Until you set them, ATE sends no pop-up. The planning talk asks for them once, where none are set; setup and a run's start never ask. You set them once per machine, in plain words to the session (for example "office hours 17:00-22:00 on weekdays"; a window with `weekdays`, `weekends` or a list of days, daily by default). The band's Settings tab shows them, its `[ < ]` `[ > ]` stepping through a few set windows, and asking the session clears them.
- **At the start of your window,** one pop-up lists everything waiting. Inside the window, each new question gets its own pop-up. Outside it, questions wait for the next start, and a window missed while no session ran sends nothing later.
- **The quiet timer:** a choice that can be undone, left unanswered, settles on its recommendation 1 hour after it was proposed. `timer=<minutes>` on `/ate run`, or a timer asked with your office hours, sets another length. A run already armed keeps the hours and the timer of its arm; new ones apply from its next arm, as the session's reply then says. Goals, credentials and the QA sign-off never settle by themselves.
- **Answers:** in the band (an item's buttons or its field, a choice in your own words too) or, while a run is armed in this session, in the chat, in your own words. A credential item takes only `done` or `skip`: the secret goes into your own environment or secret store, never into ATE. While a run is armed, `[ Undo ]` takes an answer back within about a minute. The detail: [The backlog and your answers](docs/HOW_IT_WORKS.md#the-backlog-and-your-answers).
- **The pop-up shows "Windows PowerShell" as its sender.** If you turn off Windows PowerShell's notifications, ATE's pop-ups stop too. Pop-ups pile up in the notification centre, since a new one never replaces an older one.

## License, costs and platforms

- **License:** MIT. See [LICENSE](LICENSE).
- **No costs:** ATE is free. It calls no paid service of its own. It runs on your own Claude Code plan, and its checker and agents use your usage.
- **Platforms:** proven on Windows 11 only. The code is meant to work on macOS and Linux, but nothing was tested there, and no pop-up comes there.

## Known limits

The full list, with what you see and the way round where there is one, is [docs/KNOWN_LIMITS.md](docs/KNOWN_LIMITS.md). In short:

- **Guards can vanish.** Anthropic can switch mods off remotely, and three crashes of the mod worker unload all mods. A session can then run on with no guards. A guard's hook that runs past its 10-second budget is skipped, but ATE's fallback answers in its place and refuses the call; only a fallback that itself takes more than a second lets the call through unguarded.
- **K1 to K13:** K1 and K2, the reading of a helper's reply; K3 to K7, a save that fails while an answer is saved; K8, package runners are not gated; K9, messages from a session's automated host count as yours; K10, moving the project's folder while armed is not followed; K11, a crashed session waits for you, unless you started Claude Code through [ATE's launcher](#start-it-through-ates-launcher); K12, instructions the model writes into its own compaction summaries; K13, helper agents get no reminder of their task after their own compactions.
- **Redaction has gaps.** ATE masks the secret shapes it knows before it saves your messages or its log. It does not mask a secret of another shape, a URL password that holds a slash, a user and password with no scheme, a quoted name and value written with backslashes, or a value written after `PASS:`. Your prompt reaches the session and its transcript as you typed it. Never type a secret into the chat or as an answer.

## Choosing the checker model

After each phase, ATE's checker reviews the work before the next phase starts. It is a Claude Code agent that can read the project and run its checks (Read, Glob, Grep and Bash) but has no tool that writes a file.

- **The default is Opus at xhigh effort.** To use another model, add `validator=<model>` to `/ate run`, for example `/ate run MYPLAN validator=sonnet`. The effort stays at xhigh. The final re-check, which runs every phase's commands once more before the run completes, uses the same model, at high effort.
- **Choose by how much of your usage you want checking to take.** The checker runs once for each attempt at a phase. A FAIL sends the phase back for another attempt, and after five attempts the phase is blocked for you to look at. A lighter model uses less of your usage; the default is the strongest check.
- **The re-kick cap** stops a run that keeps going without finishing; `cap=<n>` sets another than [its default](docs/HOW_IT_WORKS.md#context-stalls-and-usage-limits).
