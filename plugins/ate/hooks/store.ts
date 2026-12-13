// The run's record on disk (docs/SPEC.md L-118, L-124): `<project>/.ate/run/<NAME>.json`,
// one file per plan, and the decisions log `<project>/.ate/decisions/<NAME>.jsonl`. Here are their names and the
// record's shape on disk; when they are written, and with whose print, is `register.tsx`'s. The record is read from disk
// on every use and never cached across processes.
import type { EngineInterface } from 'claude-code'

import { RECORD_CAP, slimmed } from './loop'
import type { RunRecord } from './loop'

// The run's name: <NAME> of a ledger at `todo-ops/<NAME>/LEDGER.md`, else the ledger file's own name. A character
// that is not a letter, a digit, `_` or `-` becomes `_`, so the name is a file name.
export function runName(ledgerPath: string): string {
  const normal = ledgerPath.replace(/\\/g, '/')
  const found = /(?:^|\/)todo-ops\/([^/]+)\/LEDGER\.md$/i.exec(normal)
  const name = found?.[1] ?? (normal.split('/').pop() ?? '').replace(/\.md$/i, '')
  return name.replace(/[^A-Za-z0-9_-]/g, '_') || 'LEDGER'
}

// The two files' names inside the session's `.ate/` folder.
export const recordName = (name: string) => `run/${name}.json`
export const decisionsLogName = (name: string) => `decisions/${name}.jsonl`
// The run's backlog, beside its record (design note 4, section B; docs/SPEC.md L-171).
export const backlogName = (name: string) => `backlog/${name}.json`

// The prints of the rows the decisions log holds, one per line, in order (design note 2, item 5): the rows the add-on wrote.
export function loggedPrints(log: string): string[] {
  return log.split('\n').filter(line => line.trim() !== '').map(line => {
    try {
      return String((JSON.parse(line) as { print?: unknown }).print ?? '')
    } catch {
      return ''
    }
  })
}

// `DECISIONS.md` with one row more, just after its last table line (at the end where it has none).
export function appendedRow(text: string, row: string): string {
  const lines = text.split('\n')
  let last = -1
  lines.forEach((line, index) => {
    if (line.trim().startsWith('|')) last = index
  })
  lines.splice(last === -1 ? lines.length : last + 1, 0, row)
  return lines.join('\n')
}

// The ledger's own folder: where the plan's `DECISIONS.md`, `evidence/` and `handoff/` sit.
export function opsOf(ledgerPath: string): string {
  const normal = ledgerPath.replace(/\\/g, '/')
  return normal.slice(0, normal.lastIndexOf('/'))
}

// The record as written: JSON, its done rows slimmed (`slimmed`), at most RECORD_CAP characters (a record past it is not
// written: it throws).
export function recordText(record: RunRecord): string {
  const text = `${JSON.stringify(slimmed(record), null, 2)}\n`
  if (text.length > RECORD_CAP) throw new Error(`the run's record would be ${text.length} characters, over its cap of ${RECORD_CAP}`)
  return text
}

// A record read back: schema 1 with its phases, or it throws.
export function parseRecord(text: string): RunRecord {
  const value = JSON.parse(text) as Partial<RunRecord> | null
  if (value === null || value.schema !== 1 || !Array.isArray(value.phases)) throw new Error("the run's record is not a schema 1 record")
  return value as RunRecord
}

// The record at `path`, or null where there is none.
export async function readRecord($: EngineInterface, path: string): Promise<RunRecord | null> {
  if (!(await $.fs.exists(path))) return null
  return parseRecord(await $.fs.read(path))
}
