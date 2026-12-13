# Upgrading ATE

ATE is installed at local scope, for you, in one project. An update is made per project, from that project's root.

## Before you update

Stop any run in this project first (in 1.0, ask the session to stop it; in 0.9, type `/ate disarm`), or wait until it completes. An update does not stop a run: a session that is already running keeps the old version until you restart it or reload its plugins, so the run goes on with the old version's code. Claude Code marks the old copy with an `.orphaned_at` file when the last project leaves it. ATE does not count that file as a change to its own folder: an armed run does not halt for it, but logs one `addon-orphaned` line in ATE's event log, `ate.events.<session id>.jsonl`, and goes on.

From 0.9 with a practice still set: 1.0 no longer knows a practice, so before you update, end the practice run (`/ate disarm`, in 0.9) and remove its worktree and its branch with git, from the project's repository. `git worktree list` shows the worktree if it is still there, in the repository's parent folder as `<repository name>.ate-practice-<id>`, on the branch `ate-practice-<id>`; `git worktree remove <its path>` removes it, then `git branch -D ate-practice-<id>` deletes the branch.

## The two commands

Run these from the project's root, in a terminal, in this order:

```
claude plugin marketplace update autonomous-task-execution
```

```
claude plugin update ate@autonomous-task-execution -s local
```

The first refreshes Claude Code's copy of this repo's marketplace. It installs nothing. The second moves this project's ATE to the newest version, at local scope. It answers that the plugin was updated, from which version to which, and to restart to apply the changes.

## Load the new version

A session that is already running keeps the old version. Restart Claude Code, as the update's own message says, or type this in the session:

```
/reload-plugins
```

Then check with `/ate status`.

From a project set up before 1.0: its `.gitignore` keeps setup's two old lines, `ate.events.jsonl` and `ate.events.1.jsonl`, which do not cover 1.0's event logs, one per window (`ate.events.<session id>.jsonl` and its older `ate.events.<session id>.1.jsonl`). Those stand untracked in git until you run `/ate setup` again, which adds the one line `ate.events*.jsonl`, or until you add that line to `.gitignore` by hand.

## Notes

- Other projects keep the version they have until you update them too. An update in one project does not touch another project's copy.
- Claude Code keeps the old version's folder, marked as no longer in use. When it removes that folder has not been observed.
- The tree of sessions and its relay are gone in this version, and so is their `tree` setting: ATE's `plugin.json` no longer declares it, and ATE no longer reads it, so a `tree` value set before changes nothing ATE does. What Claude Code itself does with a stored value of a setting a plugin no longer declares is **Unverified**.
- The commands are six in this version: `/ate setup`, `/ate idea`, `/ate plan`, `/ate refine-plan`, `/ate run` and `/ate status`, none with required words. Of the older ones, `/ate answer`, `/ate hours`, `/ate unlock`, `/ate yolo` and `/ate disarm` typed get the usage and change nothing; the usage and the slash menu name none of them: ask the session in plain words, and it does their work through ATE's tool (Yolo is also in the `/config` menu, and an item is also answered in the band).
- A typed `/ate arm` or `/ate practice` gets the same usage and changes nothing. A run's two switches come from the plan alone: its `## Constraints` may hold `- New packages: need a yes (fine: <names>)` and `- Context rebuild: off`, said in planning, and `/ate run <NAME>` reads them each time.
- The band's `[ Allow once ]` and `[ No ]` are gone: the session sets Yolo or a run setting at once when you ask, or unasked where it needs to, since each can be undone, and the box shows its `[ Undo ]` for a minute.
- An older `/ate answer` typed from habit answers nothing, but its words may still be kept (read from the code, not run). In an armed run, a text that holds `/ATE answer` in capitals is saved whole to `.ate/OPERATOR_MESSAGES.md`, with only the known secret shapes masked, and no `prompt-seen` line is logged, since ATE's prompt checks match `/ate` in small letters only. A text with words before `/ate answer`, such as `please /ate answer BL-3 yes`, is saved whole the same way, and its `prompt-seen` line keeps the words before the verb and masks the answer after the id. Answer in the band or in the chat.
- Read [CHANGELOG.md](CHANGELOG.md) for what changed.
