# Working on PF2e Crafting

Follow [the project workflow](docs/WORKFLOW.md) and use the installed OpenSpec
and Superpowers skills. Start by inspecting the actual checkout, branch, HEAD,
dirty files, [latest handoff](NEXT-SESSION.md), active changes and available
tools. Preserve existing work, attachments, browser data and upstream data.
Do not silently install, initialize or upgrade workflow tools.

OpenSpec owns requirements, approved scope, design and task status. Use its core
skills for substantial workflows, data formats and cross-device behavior.
Explore unclear behavior, then propose and apply a scoped change. Sync/archive
only verified completed scope when authorized; archiving is not release approval.
Superpowers supplies implementation, debugging, review and verification within
that change. Do not create a second plan under docs/superpowers or elsewhere.
Routine fixes, cosmetic edits and documentation use a short outline; do not
invent application specs for process-only work. Keep policy here and in supported
configuration, not generated skill files. Existing approval covers the same scope.

Implement coupled work inline. Normally use at most one helper, only for a
complete independent outcome worth delegating. Explain the benefit and obtain
Robert's approval before starting any helper. Keep one writer per file and
serialize shared builds, installs and device sessions. Use worktrees only when
isolation helps. Independently review substantial integrated patches, rather
than every small edit; report missing independent coverage.

Model preference: app-selected Sol lead, ceiling GPT 6.1 Sol / Medium; helpers
explicitly gpt-6.1-sol / Medium with focused context and fork_turns=none. High
requires a recorded concrete difficulty or risky review. Extra High requires
separate approval. No Astra, 6.2, silent substitution or assumed inheritance.
Repository instructions cannot select or verify the lead model: report a
mismatch or unavailable capability rather than claiming enforcement.

Use systematic debugging for unexpected behavior. Add meaningful focused
regression tests for crafting math, dates and saved data when warranted. Keep
testing proportional; do not add tests that mirror trivial edits or repeat
expensive checks without a reason. Inspect actual results before claiming
success or completing tasks. OpenSpec validation is not application testing.
Record checks and gaps in a dated verification record, update affected docs and
the handoff, and keep deferred ideas in FEATURE-BACKLOG.md.

Attach the existing Fuel Guard at substantive startup using the actual current
thread; never guess a session or start another daemon. Report unavailability
once and continue. Its guidance is advisory under the active user policy;
explicit continuation takes precedence over allowance recommendations. Credit
exceptions are task-scoped. Actual runtime denials still apply. Preserve work
and a precise handoff when stopping.

This repo publishes an active site. Do not stage, commit, push, merge, deploy or
delete historical work without authorization. Keep workflow artifacts outside
production inputs; do not change app behavior or user settings incidentally.
