# Workflow adoption - 2026-11-30

## Baseline and scope

Checkout: `C:\Project\pf2e-crafting`, branch `main`, starting HEAD
`494303505c059a78b21bde28cd3dca703fc0c51d`. Initial tracked work was clean when
inspected with submodules ignored. Existing untracked `.codex-attachments/` and
`.codex-remote-attachments/` were preserved. No active OpenSpec changes existed.

Read Robert's reusable workflow from the existing Obsidian vault; provenance is
linked in [WORKFLOW.md](../WORKFLOW.md). Updated standing instructions and
supported OpenSpec configuration, added the workflow and repository map, linked
them from README and refreshed the handoff while preserving its earlier note.
This is process-only work: no application requirements, duplicate plan, framework
installation or product backlog changes were needed. No app code, equipment,
dependencies, generated skills or production assets were edited. No staging,
commit, push or deployment was performed.

## Observed tools and checks

| Check | Observed result |
| --- | --- |
| Tool discovery | OpenSpec 1.16.1, Node v24.17.0, npm 11.13.0; Git and GitHub CLI available; installed Superpowers 7.0.1 and repository OpenSpec core skills inspected |
| Fuel Guard attach | Attached to current thread; advisory policy retained |
| `openspec list --json` | No active changes |
| `openspec context --json` | Correct repository root, no additional workspace members |
| CLI help inspection | Confirmed validation, instructions and supported config examples; global `openspec config` is separate from project YAML |
| `openspec validate --all --strict --no-interactive` | One spec passed, zero failed: responsive-workspace |
| YAML and local documentation links | Parsed project config and checked expected fields; checked local links in all changed Markdown files, including the original strategy path |
| Readback and diff | Reviewed edited instructions/config/docs; `git diff --ignore-submodules --check` passed; tracked edits limited to AGENTS, README, NEXT-SESSION and OpenSpec config; new files only under docs |

The plain `git diff --check`/stat attempt failed because Git could not inspect
the upstream submodule; repeating with `--ignore-submodules` checked the project
diff successfully. Git emitted its existing LF-to-CRLF conversion warnings;
they are not whitespace errors. New Markdown files were also checked directly
for trailing whitespace and conflict markers.

## Limits and follow-up

- `git submodule status` failed in this sandbox with an MSYS access-denied
  error; another Git operation reported permission denied under
  `.git/modules/upstream/pf2e`. Upstream status is not verified. Inspect it in a
  working Git environment before an equipment update; no update was attempted.
- No application tests, lint, type check, build, browser preview or deployment
  ran: this change touches developer documentation and workflow config only.
  No independent helper review was needed for this contained documentation edit.
- OpenSpec artifact instructions require an active change. A read-only
  `openspec instructions proposal --json` probe correctly reported no changes.
  YAML shape and existing specs were checked; future generated-artifact content
  was not exercised by creating a dummy application change.
- Repository policy cannot select or verify the app's lead model/thinking.
  The GPT 6.1 Sol / Medium preference is documented, not claimed as enforced.
  Helper tooling advertises explicit `gpt-6.1-sol`, thinking and bounded-context
  options; no helper was started and no model routing was exercised.
- The source's ordinary 5% budget profile defers to the active advisory Fuel
  Guard policy and explicit user continuation. No new hard stopping rule was
  installed. No SFC-specific runtime, tasks, team roster or vault was copied.

No installation prerequisite is missing for this documentation workflow. Next:
review the uncommitted changes with Robert; release actions need authorization.
