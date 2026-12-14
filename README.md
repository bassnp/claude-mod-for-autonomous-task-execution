<p align="center">
  <img src="docs/images/ate-icon.png" alt="ATE's icon: a circular arrow around a check mark" width="120" height="120">
</p>

<h1 align="center">ATE · Autonomous Task Execution</h1>

<p align="center">
  <strong>Formalizing autonomy for trusted<br>coding agent dev environments</strong>
</p>

<p align="center">
  <a href="docs/CHANGELOG.md"><img src="https://img.shields.io/badge/version-1.0.0-2563eb" alt="Version 1.0.0"></a>
  <a href="ATE_OVERVIEW.md#requirements"><img src="https://img.shields.io/badge/Claude_Code-2.1.295%2B-2563eb" alt="Claude Code 2.1.295 or later"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2563eb" alt="MIT license"></a>
  <a href="ATE_OVERVIEW.md#license-costs-and-platforms"><img src="https://img.shields.io/badge/platform-Windows_11-2563eb" alt="Windows 11"></a>
</p>

## Why ATE

A long build with a coding agent still needs a person at every turn. Each turn ends with Claude waiting for you: to say what comes next, to check what it just did, to answer the question it raised. Step away for an hour, and the work waits for you.

ATE turns the build into a written plan, run one phase per turn. You and Claude write the plan together; then ATE starts each phase in a turn of its own, built test first. Before the next phase may start, a separate checker, a Claude Code agent with no tool that writes a file, judges the work against the phase's contract, and a phase it fails goes back with its report.

Autonomy here is earned, phase by phase: each step is small, tested and checked before the run moves on, and every decision is on record. ATE stops for what is yours to decide, such as a goal, a key, the final sign-off or a choice you kept for yourself, and runs the rest by itself. It sends nothing of its own over the network: its records stay in your project, and its agents run on your own Claude Code login.

> [!WARNING]
> **Experimental.** ATE is for people experienced in orchestrating autonomous coding agents. It runs Claude Code in bypass permissions mode, where the agent's tool calls run without asking you first, and native Windows has no sandbox for Claude Code. ATE's guards are a best effort against a model's mistakes, not a sandbox. Read [Experimental](ATE_OVERVIEW.md#experimental) and [Bypass mode and the sandbox](ATE_OVERVIEW.md#bypass-mode-and-the-sandbox) before you start.

## See it work

Four views of ATE's band, captured live from Claude Code in the classic Windows console, which draws ATE's state marks (🔵 🟢 🛠️ ⏳) without colour; most other terminals draw them in colour.

<p align="center">
  <img src="docs/images/ate-running.png" width="100%" alt="ATE's band on its In Focus tab: running, the session builds phase 2, The tipcalc command, at 1 minute and try 1; the main session's context at 69k of 300k; next, the check, then phase 3; 2 of 4 phases done.">
  <br>
  <em>A phase at work: the phase in hand, its time and try, the session's context, and what comes next.</em>
</p>

<p align="center">
  <img src="docs/images/ate-decision.png" width="100%" alt="ATE's band on its In Focus tab, framed in amber: needs you, phase 3 waits on BL-3. Needs an answer: publish tipcalc 1.0 to the npm registry, or keep it private for now? Three buttons: Publish 1.0 now, Keep it private, Type to explain.">
  <br>
  <em>A choice that is yours: the phase waits, and the band asks, with a button for each answer and a field for your own words.</em>
</p>

<p align="center">
  <img src="docs/images/ate-timeline.png" width="100%" alt="ATE's Timeline tab: 3 of 4 done, 40 minutes, 5 restarts, 5 compactions. Phase 0, Prerequisites, done in 26 minutes and 3 tries; phase 1, Split the bill, 4 minutes; phase 2, The tipcalc command, 5 minutes; phase 3, Release 1.0, waiting at 1 minute.">
  <br>
  <em>The run's story: every phase with its time, and its tries where the checker sent it back.</em>
</p>

<p align="center">
  <img src="docs/images/ate-settings.png" width="100%" alt="ATE's Settings tab at its defaults: Compact at 300k, Max restarts 30, Wake if idle for 20 minutes, the checker's model opus, Auto-answer after 1 hour, Yolo on.">
  <br>
  <em>Every run setting in one place, here at ATE's defaults with Yolo on: ask Claude in plain words to change one.</em>
</p>

## What you get

<table>
<tr>
<td width="50%" valign="top">

**A written plan, one phase per turn**

`/ate plan` talks the work through with you, reads your project and writes the plan and its ledger, drawn as a page for your yes. Where a brief, `BRIEF_<NAME>.md`, stands at your project's root, it reads that first and asks only what the brief leaves open; `/ate idea` writes one from your idea, for any kind of project, keys named and never their values. Then each turn builds one phase, test first, and ends.

*In Claude Code:* ATE's idea, planning and phase skills, started by its six commands or by your plain words; a builder agent, one of the five ATE ships, builds each phase, on Opus unless you ask for Sonnet on ordinary phases, or the session itself a small phase the plan marks `inline` at your ask.

</td>
<td width="50%" valign="top">

**A checker that judges every phase**

After each phase, a separate agent reads the project, runs its checks and judges the work against the phase's contract. A PASS starts the next phase, a FAIL sends it back with the report, and a fifth FAIL blocks it for you. Before the run completes, one more fresh agent runs every phase's commands again on the final code, and a phase that fails goes back.

*In Claude Code:* an agent with Read, Glob, Grep and Bash and no tool that writes a file; Opus at xhigh effort, or the model `validator=<model>` names.

</td>
</tr>
<tr>
<td width="50%" valign="top">

**It stops for your decisions**

Every turn ends on one banner line, and ATE acts on it. A question the run cannot settle goes to the backlog, and its phase waits while others run. A choice that can be undone settles on its recommendation after an hour by default; goals, keys and the QA sign-off wait for you.

*In Claude Code:* answer by a button in the band, or in your own words in the chat while the run is armed; on Windows, a desktop pop-up inside the office hours you set.

</td>
<td width="50%" valign="top">

**The band above the prompt**

One box, seven tabs: In Focus, Backlog, Timeline, Usage, Agents, Priorities and Settings. It shows what the run is doing, what needs you and what comes next; a click on a tab's name opens it.

*In Claude Code:* drawn above the prompt, in the terminal and in the desktop app; `[ Undo ]` takes back an answer or a change within about a minute.

</td>
</tr>
<tr>
<td width="50%" valign="top">

**A run that carries on by itself**

When the context passes its budget, ATE compacts it and starts the same phase again; a phase refreshed three times in a row with no progress halts the run. It wakes an idle session after 20 minutes and waits for a usage limit to reset. Started through ATE's launcher, Claude Code comes back after a crash, up to 3 times in a row.

*In Claude Code:* ATE drives the session with short messages of its own, each one dim row in the chat.

</td>
<td width="50%" valign="top">

**Guards, with Yolo on by default**

With Yolo on, rule files such as `CLAUDE.md` are open to the agent and each change is logged; with Yolo off, its writes to them are refused, one unlock at a time. ATE's records, its folder and setup's backups stay locked in every mode, and a tripwire halts the run on a change the guards did not see.

*In Claude Code:* hooks on the agent's tool calls, a best effort against mistakes and not a sandbox; Yolo is in the `/config` menu too.

</td>
</tr>
</table>

## Quick start

Start Claude Code in your project in bypass mode, which ATE's runs need ([why, and ATE's launcher](ATE_OVERVIEW.md#start-claude-code-in-bypass-mode)):

```
claude --dangerously-skip-permissions
```

1. **Install.** Type this line: the session follows [Install with Claude Code](#install-with-claude-code) below and installs ATE for you, in this project only ([or by hand](#install-by-hand)).

   ```
   Install ATE from github.com/bassnp/claude-mod-for-autonomous-task-execution
   ```

2. **Setup.** ATE sets itself up once, by itself, at its first start in a session a person is at (on Claude Code 2.1.340, at the install), never in a headless `claude -p` session: it reads the project, backs up what it changes and makes one commit. Where it did not start, type:

   ```
   /ate setup
   ```

3. **Plan.** Start the planning talk, or tell Claude what you want to build when setup asks:

   ```
   /ate plan
   ```

4. **Run.** The run starts only on your word: say yes when Claude asks, or type:

   ```
   /ate run
   ```

5. **Watch.** Follow the band and answer what it asks. For the run's state in one line, type:

   ```
   /ate status
   ```

ATE's commands are six, none with required words: `/ate setup`, `/ate idea`, `/ate plan`, `/ate refine-plan`, `/ate run` and `/ate status`. Everything else you ask in plain words: "pause the run", "pause after this phase", "continue until phase 3", "effort xhigh", "notifications gates only", "hide the band", "yolo off", "office hours 17:00-22:00 on weekdays".

### Install by hand

To install by hand instead, type these two commands in Claude Code, one at a time. The second opens the plugin's panel: choose "Install for you, in this repo only (local scope)".

```
/plugin marketplace add bassnp/claude-mod-for-autonomous-task-execution
/plugin install ate@autonomous-task-execution
```

If Claude Code says a userConfig option is not yet set, leave it: that is Yolo, on by default. Then check with `/ate status`. If it does not answer, type `/reload-plugins`, or restart Claude Code. To update later, see [docs/UPGRADING.md](docs/UPGRADING.md).

## Learn more

**[Overview](ATE_OVERVIEW.md)** · **[How it works](docs/HOW_IT_WORKS.md)** · **[Known limits](docs/KNOWN_LIMITS.md)** · **[Changelog](docs/CHANGELOG.md)** · **[Security](docs/SECURITY.md)** · **[Upgrading](docs/UPGRADING.md)**

**Requirements**

- **Claude Code** 2.1.295 or later, tested on 2.1.346.
- **git** and **Node.js 22** or later, on your `PATH`.
- **Windows 11** for the desktop pop-ups; other systems are untested.

**Not affiliated with Anthropic.** ATE is an independent project by bassnp. It is not made, endorsed or supported by Anthropic. Claude and Claude Code are Anthropic's products.

Released under the [MIT license](LICENSE).

<details>
<summary><strong>For Claude Code: installing ATE</strong></summary>

## Install with Claude Code

This section is written for a Claude Code session that a user has asked to install ATE, for example with "Install ATE from github.com/bassnp/claude-mod-for-autonomous-task-execution". Follow the steps in order, and run every command from the project's root directory. ATE is experimental and meant for people who already work with autonomous agents. It installs at local scope: for this user, in this project only. In the project, the install writes only `.claude/settings.local.json`; Claude Code keeps its copy of the plugin and its install records in its own plugins folder. Nothing is written in the user's settings, and nothing is committed for teammates.

### 1. Keep the user's own settings

Before the install, keep a copy of the project's untracked Claude Code settings files, so that what the user had stays as it was:

- `.claude/settings.json`
- `.claude/settings.local.json`

For each of these files that exists, check whether git tracks it:

```
git ls-files .claude/settings.json
git ls-files .claude/settings.local.json
```

A file is untracked when the command prints nothing for it. If the project is not a git repository, treat every existing file as untracked.

Copy each untracked file to the same relative path under `.pre-ate-archive/pre-install/`, creating the folders as needed:

- `.claude/settings.json` becomes `.pre-ate-archive/pre-install/.claude/settings.json`
- `.claude/settings.local.json` becomes `.pre-ate-archive/pre-install/.claude/settings.local.json`

Copy only. Do not move, edit or delete the originals. Skip files that do not exist. Tell the user which files were archived, or that there were none. ATE's own `/ate setup` later records these copies in its backup, and ATE never removes the `pre-install` folder.

### 2. Add the marketplace and install the plugin

Run these two commands in order. Run the second only after the first succeeds.

```
claude plugin marketplace add bassnp/claude-mod-for-autonomous-task-execution --scope local
```

```
claude plugin install ate@autonomous-task-execution -s local
```

The first declares the marketplace in the project's local settings and prints `Successfully added marketplace: autonomous-task-execution (declared in local settings)`. The second installs ATE at local scope and prints `Successfully installed plugin: ate@autonomous-task-execution (scope: local)`. It may add that a userConfig option is not yet set. Leave it: ATE uses its default, yolo on, and `/plugin configure` is not part of the install.

Use the commands as written. Do not use `claude plugin install --marketplace ...`, which declares the marketplace in the user's settings. If either command fails, stop: tell the user which command failed and its exact output, unchanged; do not retry with other flags and do not guess at a fix. Claude Code clones the repo with the git credentials already on the machine and never prompts for them, so a clone that needs credentials the machine does not have fails instead of asking.

### 3. Load the plugin

ATE may not yet be loaded in the running session. Tell the user to run

```
/reload-plugins
```

or to restart Claude Code. ATE's first start in the session starts its setup by itself, once: on Claude Code 2.1.340 that is the install itself, before the reload, and otherwise the reload or the restart; a reload after setup has started starts no second one. Its setup skill reads the project, then ATE makes its changes, says what it changed and asks what the user wants to build; the answer in plain words starts the plan, as `/ate plan` does. Do not run `/ate setup` as part of the install. After that, `/ate status` answers; where no run has been armed in the project, it says `ATE · not armed`, in bold. Then report that the install succeeded and which files step 1 archived.

</details>
