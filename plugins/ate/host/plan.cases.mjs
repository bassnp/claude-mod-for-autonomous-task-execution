// The ate-plan skill's ledger template, for the kit test that has the add-on read it filled (docs/SPEC.md L-116). The
// kit reads nothing from the disk and loads only files named like code, so the template's text is copied here, and
// host/plan.test.mjs holds the copy to the file (skills/ate-plan/templates/LEDGER.md), byte for byte.
const LEDGER_TEMPLATE = '# LEDGER — «NAME»\n▶ Current Phase Index: 0\n\nPlan: `TODO_«NAME».md` at the project root. A phase is done when both contract lines of its block there are proven.\n\n| Phase | Status | Attempts | Evidence | Validator verdict |\n|---|---|---|---|---|\n| 0 | pending | 0 | — | — |\n| «n» | pending | 0 | — | — |\n\n*One row per `### Phase` heading of the plan, in the same order, so the ledger and the plan agree on what work exists. Status values: pending · in-progress · parked · done · failed · blocked. A row is closed when it reads done. Change the plan, not this file.*\n';

// The template filled as the skill fills it for a plan of `phases` phases (0 to phases - 1): the plan's name in place of
// «NAME», row 0 kept, and one row per later phase in place of the «n» row.
function filledLedger(template, name, phases) {
  const row = '| «n» | pending | 0 | — | — |';
  const rows = Array.from({ length: phases - 1 }, (_, i) => `| ${i + 1} | pending | 0 | — | — |`).join('\n');
  return template.replaceAll('«NAME»', name).replace(`${row}\n`, rows === '' ? '' : `${rows}\n`);
}

export default { LEDGER_TEMPLATE, filledLedger };
