# DECISIONS — «NAME» (append-only)
| Date | Decision | Status (MADE / PENDING) | Who / evidence |
|---|---|---|---|
| «date» | «the question as asked, then the answer in the operator's words» | MADE | operator |

*Append-only: never edit or delete a row; a decision's current state is its last row in the file. The planner writes the operator's answers and its own small choices (author `planner`) as MADE rows, and a question left to Phase 0 as a PENDING row carrying its `P0.<k>` id. Never a credential's value.*
