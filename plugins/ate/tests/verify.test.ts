// Phase 17, slice D (DECISIONS 549, 544, 545, 554): verify-dev-env's readiness list, as `hooks/verify.ts` makes it from
// the facts gathered: the skill's shell-side facts (Claude Code's version, each tool and connector the plan names) and
// the hook-side ones slice F's `verify` act adds (the mode, the hooks' answer, the checker's start, a test pop-up). The
// module is pure: nothing calls it yet (slice F wires it into ATE's tool), so these tests call it directly.
import { describe, expect, test } from 'claude-code/testing'
import { VERSION_FLOOR, VERSION_TESTED } from '../hooks/loop'
import { BYPASS_MODE, readiness } from '../hooks/verify'
import type { HookFacts, ReadyList } from '../hooks/verify'

describe('PUB P17 D: the readiness list of verify-dev-env', () => {
  const found = (text: string) => ({ state: 'present' as const, found: text })
  const HOOKS_OK: HookFacts = {
    mode: found(BYPASS_MODE),
    hooks: found("ATE 1.0.0's verify act answered"),
    checker: found('ate:validator started on a one-line task (agent a-1)'),
    popup: found('shown at 17:05 UTC, inside your office hours'),
  }
  const SHELL_OK = {
    claude: found(`${VERSION_TESTED} (Claude Code)`),
    named: [{ name: 'node', kind: 'tool', fact: found('v22.3.0') }, { name: 'github', kind: 'connector', fact: found('mcp__github__get_me and 40 more') }],
  }
  const NAMES = ["Claude Code's version", 'Bypass mode', "ATE's hooks", "ATE's checker", 'A test pop-up']
  const rowD = (list: ReadyList, name: string) => list.rows.find(row => row.name === name) ?? null
  const statusD = (list: ReadyList, name: string) => rowD(list, name)?.status ?? null
  const textD = (list: ReadyList, name: string) => rowD(list, name)?.text ?? ''
  const firstD = (list: ReadyList) => list.text.split('\n')[0] ?? ''

  test('PUB P17: D a fact not gathered is could not check, never ready: left out, of no known shape, or failed', async () => {
    const none = readiness({}, {})
    expect(none.rows.map(row => [row.name, row.status])).toEqual([...NAMES, "The plan's tools and connectors"].map(name => [name, 'could not check']))
    expect(none.ready).toBe(false)
    for (const shell of [null, 'claude 2.1.332', [], 7]) {
      const list = readiness(shell, HOOKS_OK)
      expect([statusD(list, "Claude Code's version"), statusD(list, "The plan's tools and connectors"), list.ready]).toEqual(['could not check', 'could not check', false])
    }
    // A fact of no known shape is no fact: a present with no words found, a state ATE does not know, a bare word.
    for (const claude of [{ state: 'present' }, { state: 'present', found: '   ' }, { state: 'ready', found: '2.1.332' }, 'present', { found: '2.1.332' }]) {
      expect(statusD(readiness({ ...SHELL_OK, claude }, HOOKS_OK), "Claude Code's version")).toBe('could not check')
      // The same shapes for a tool the plan names and for a hook-side fact, which no version check stands behind.
      const list = readiness({ ...SHELL_OK, named: [{ name: 'node', kind: 'tool', fact: claude }] }, { ...HOOKS_OK, checker: claude as unknown as HookFacts['checker'] })
      expect([statusD(list, 'node'), statusD(list, "ATE's checker"), list.ready]).toEqual(['could not check', 'could not check', false])
    }
    // A failed look says why; a tool named with no fact is named and could not be checked.
    const failed = readiness({ ...SHELL_OK, named: [{ name: 'docker', kind: 'tool', fact: { state: 'failed', why: 'docker: permission denied' } }, { name: 'psql', kind: 'tool' }] },
      { ...HOOKS_OK, checker: { state: 'failed', why: 'the spawn threw: busy' } })
    expect([statusD(failed, 'docker'), statusD(failed, 'psql'), statusD(failed, "ATE's checker"), failed.ready]).toEqual(['could not check', 'could not check', 'could not check', false])
    expect([textD(failed, 'docker').includes('docker: permission denied'), textD(failed, "ATE's checker").includes('the spawn threw: busy')]).toEqual([true, true])
  })

  test("PUB P17: D a mode other than bypass is not ready and leaves the restart line to the run's start; the skill's own facts cannot set the mode", async () => {
    expect([statusD(readiness(SHELL_OK, HOOKS_OK), 'Bypass mode'), textD(readiness(SHELL_OK, HOOKS_OK), 'Bypass mode').includes(BYPASS_MODE)]).toEqual(['ready', true])
    for (const mode of ['default', 'acceptEdits', 'plan', 'auto', 'dontAsk']) {
      const list = readiness(SHELL_OK, { ...HOOKS_OK, mode: found(mode) })
      const text = textD(list, 'Bypass mode')
      expect([statusD(list, 'Bypass mode'), list.ready, text.includes(`${mode} mode`), text.includes('bypass mode'), text.includes("the run's start")]).toEqual(['not ready', false, true, true, true])
      // The restart line is built in one place, the run's start: this list never spells it.
      expect(['--dangerously-skip-permissions', '--resume', '--continue', 'claude --'].filter(word => list.text.includes(word))).toEqual([])
    }
    // The hook-side facts are the hooks' alone: the same facts in the skill's input change nothing.
    const claimed = readiness({ ...SHELL_OK, ...HOOKS_OK }, {})
    expect(['Bypass mode', "ATE's hooks", "ATE's checker", 'A test pop-up'].map(name => statusD(claimed, name))).toEqual(['could not check', 'could not check', 'could not check', 'could not check'])
    expect(statusD(readiness(SHELL_OK, { ...HOOKS_OK, mode: { state: 'absent' } }), 'Bypass mode')).toBe('could not check')
  })

  test('PUB P17: D a tool or connector the plan names and the skill did not find is not ready and named; one found passes', async () => {
    const list = readiness({
      ...SHELL_OK,
      named: [
        { name: 'node', kind: 'tool', fact: found('v22.3.0') },
        { name: 'pnpm', kind: 'tool', fact: { state: 'absent', why: 'pnpm: command not found' } },
        { name: 'supabase', kind: 'connector', fact: { state: 'absent' } },
        { name: 'uv', kind: 'tool', fact: { state: 'absent', todo: 'install it with the project\'s own script, scripts/setup.sh' } },
      ],
    }, HOOKS_OK)
    expect(list.rows.slice(NAMES.length).map(row => [row.check, row.name, row.status])).toEqual([
      ['tool', 'node', 'ready'], ['tool', 'pnpm', 'not ready'], ['connector', 'supabase', 'not ready'], ['tool', 'uv', 'not ready'],
    ])
    expect([textD(list, 'node'), textD(list, 'pnpm').includes('pnpm: command not found'), textD(list, 'supabase').includes('/mcp'), textD(list, 'uv').includes('scripts/setup.sh')]).toEqual(['v22.3.0', true, true, true])
    // Each is named in the list's own text, on its row's line.
    expect(['pnpm', 'supabase', 'uv'].map(name => list.text.split('\n').some(line => line.startsWith(`- not ready: ${name}`)))).toEqual([true, true, true])
    expect(list.ready).toBe(false)
    // A plan that names none: one row says so, and it passes.
    const nothing = readiness({ ...SHELL_OK, named: [] }, HOOKS_OK)
    expect([statusD(nothing, "The plan's tools and connectors"), nothing.ready]).toEqual(['ready', true])
  })

  test('PUB P17: D the list is ready only when every row is ready; a row not ready or not checked makes it say not ready', async () => {
    const ok = readiness(SHELL_OK, HOOKS_OK)
    expect([ok.ready, firstD(ok), ok.rows.every(row => row.status === 'ready'), ok.rows.length]).toEqual([true, 'Ready: every check passed.', true, NAMES.length + 2])
    const unchecked = readiness(SHELL_OK, { ...HOOKS_OK, popup: { state: 'failed', why: 'outside your office hours now' } })
    expect([unchecked.ready, firstD(unchecked)]).toEqual([false, 'Not ready yet: 0 not ready, 1 could not be checked, 6 ready.'])
    const missing = readiness({ ...SHELL_OK, named: [...SHELL_OK.named, { name: 'pnpm', kind: 'tool', fact: { state: 'absent' } }] }, HOOKS_OK)
    expect([missing.ready, firstD(missing)]).toEqual([false, 'Not ready yet: 1 not ready, 0 could not be checked, 7 ready.'])
    // One line per row after the first, each with its status and name.
    expect(ok.text.split('\n').slice(1).map(line => line.split(': ').slice(0, 2).join(': '))).toEqual(ok.rows.map(row => `- ready: ${row.name}`))
  })

  test("PUB P17: D the version row reports what was found and judges it by ATE's floor alone", async () => {
    const at = (version: string) => readiness({ ...SHELL_OK, claude: found(version) }, HOOKS_OK)
    expect([statusD(at(`${VERSION_FLOOR} (Claude Code)`), "Claude Code's version"), textD(at(`${VERSION_FLOOR} (Claude Code)`), "Claude Code's version")]).toEqual(['ready', `${VERSION_FLOOR} (Claude Code)`])
    const newer = at('9.0.0 (Claude Code)')
    expect([statusD(newer, "Claude Code's version"), textD(newer, "Claude Code's version").includes('9.0.0'), textD(newer, "Claude Code's version").includes(VERSION_TESTED)]).toEqual(['ready', true, true])
    const older = at('2.1.0 (Claude Code)')
    expect([statusD(older, "Claude Code's version"), textD(older, "Claude Code's version").includes('2.1.0'), textD(older, "Claude Code's version").includes(VERSION_FLOOR)]).toEqual(['not ready', true, true])
    const odd = at('Claude Code, a recent one')
    expect([statusD(odd, "Claude Code's version"), textD(odd, "Claude Code's version").includes('Claude Code, a recent one')]).toEqual(['could not check', true])
    expect(statusD(readiness({ ...SHELL_OK, claude: { state: 'absent', why: 'claude: command not found' } }, HOOKS_OK), "Claude Code's version")).toBe('not ready')
  })

  test("PUB P17: D the checker that did not start, a pop-up not shown, or hooks that did not answer are not ready, each with its why", async () => {
    const list = readiness(SHELL_OK, {
      ...HOOKS_OK,
      checker: { state: 'absent', why: 'validator spawn refused: no agent id' },
      popup: { state: 'absent', why: 'the pop-up could not be shown', todo: 'say when you want to be reached' },
      hooks: { state: 'absent', why: "ATE's tool is not in this session" },
    })
    expect(["ATE's checker", 'A test pop-up', "ATE's hooks"].map(name => statusD(list, name))).toEqual(['not ready', 'not ready', 'not ready'])
    expect([
      textD(list, "ATE's checker").includes('validator spawn refused: no agent id'),
      textD(list, 'A test pop-up').includes('the pop-up could not be shown'),
      textD(list, 'A test pop-up').includes('say when you want to be reached'),
      textD(list, "ATE's hooks").includes("ATE's tool is not in this session"),
    ]).toEqual([true, true, true, true])
    expect(textD(readiness(SHELL_OK, HOOKS_OK), "ATE's checker")).toBe('ate:validator started on a one-line task (agent a-1)')
  })
})
