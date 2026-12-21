# Contributor workflow

OpenSpec owns requirements and planning. Superpowers supplies implementation,
debugging, review and verification. Keep one plan, with effort proportional to
the change. Standing rules live in [AGENTS.md](../AGENTS.md).

Adapted from Robert's [Reusable Codex Workflow](<C:/Users/rober/OneDrive/Documents/Obsidian Vault/02 - Projects/Coding Projects/SFC Modernization Project/Reusable Codex Workflow - OpenSpec and Superpowers.md>)
(2026-11-28). That personal source link requires his existing vault. This repo's
instructions are self-contained; no SFC requirements or unfinished tasks apply.

## Where information belongs

| Information | Authoritative record |
| --- | --- |
| Accepted behavior and scoped requirements | [OpenSpec specs](../openspec/specs) and active changes |
| Purpose, decisions and implementation tasks | That change's proposal, design and tasks |
| Standing contributor rules | [AGENTS.md](../AGENTS.md) |
| Entry points and file responsibilities | [Repository map](REPOSITORY-MAP.md) |
| Actual checks and limitations | Dated records under [verification](verification) |
| Current checkpoint and next action | [NEXT-SESSION.md](../NEXT-SESSION.md), newest first |
| Ideas, priorities and deferred features | [FEATURE-BACKLOG.md](../FEATURE-BACKLOG.md) |
| User operation and getting started | [README.md](../README.md) |
| Equipment updates and publishing procedure | [UPDATING-PF2E.md](../UPDATING-PF2E.md) |

Use the existing README and backlog for product context; they are not a second
requirements/task plan. Add requirements to the relevant OpenSpec change when
an idea becomes approved substantial work. Link records instead of copying them.

## Start and plan

1. Read instructions and latest handoff; inspect branch, HEAD, dirty paths and
   active OpenSpec changes. Reconcile stale notes with the actual checkout.
2. Read the shared daily ledger and run the Fuel Guard doctor specified in
   global AGENTS.md. Hooks monitor automatically. For storage-unavailable,
   retry the same read-only check outside the sandbox through normal approval.
   Report unresolved uncertainty. Leave the retired daemon untouched.
3. Check installed tools and their help before relying on features. Useful
   discovery commands are `openspec --version`, `openspec list --json` and
   `openspec context --json`. Do not install or upgrade tools incidentally.
4. For substantial behavior, use the existing or a scoped new OpenSpec change:
   explore unknowns, propose purpose/non-goals, capture affected interfaces,
   failure/recovery, acceptance evidence and documentation tasks, then apply.
   Superpowers brainstorming/planning refines those artifacts, never creates
   a duplicate plan in `docs/superpowers` or another task tracker.
5. For routine fixes or docs, a short outline is sufficient. Process-only work
   does not need fictional application requirements. If it needs an OpenSpec
   change, first inspect the installed version's supported spec-skipping facility.
   Prior approval remains valid for the same scope; clarify consequential scope
   changes rather than restarting approval for each step.

## Implement, debug and review

Choose a contained incomplete task and its acceptance evidence. Preserve app
flexibility, stored profiles, backups and templates. Debug from a reproduction
and the last good state; distinguish observations from hypotheses. Where a
regression test is warranted, observe its failure before applying the fix.
Exercise the actual affected boundary rather than trusting matching metadata.

Lead does coupled work inline and owns integration and acceptance. A substantial
integrated patch gets one independent review by someone who did not author it;
resolve findings and report any missing review. Routine documentation does not
need a review team. Worktrees are optional isolation, not automatic duplicate
dependency installations. Never perform unrelated cleanup or modify generated
skill files to implement project policy.

## Delegation and model limits

Normally use no helper, or at most one for a complete independent outcome.
Follow AGENTS.md: explain the benefit and obtain Robert's approval first.
Extra helpers require distinct outcomes/resources and available capacity, not
a fixed team roster. One writer owns each file; keep shared contracts lead-owned
unless explicitly handed off. Serialize shared builds, dependency installs,
device sessions and other exclusive resources. Keep inputs stable while checking
a build. These are coordination rules, not OS locks.

| Assignment | Model preference | Thinking |
| --- | --- | --- |
| Lead, selected in the app | Sol, ceiling GPT 6.1 Sol | Medium |
| Bounded helper | `gpt-6.1-sol` | Medium |
| Concrete difficult synchronization/identity/native issue or risky final review | `gpt-6.1-sol` | High, with recorded reason |

No Astra or 6.2 models, silent substitutions, assumed inheritance or automatic
escalation. Extra High requires separate approval. Set helper model/thinking
explicitly and use `fork_turns=none` with focused context when supported. Verify
tool capabilities first; do work inline or report a missing capability rather
than silently choosing another helper model. Markdown cannot select or verify
the lead model. A model mismatch needs disclosure and user direction, not a
claim that repository policy switched the runtime.

If delegation is useful, put its compact assignment and return in the current
verification/run record, not a new requirements tracker:

- Assignment: ID, role, explicit model/thinking, complete outcome and OpenSpec
  task (if applicable), why delegation helps, branch/HEAD/dirty baseline,
  focused evidence, exclusive writable paths or read-only scope, dependencies,
  acceptance checks, reserved resources, budget/stop conditions and prohibited
  side effects.
- Return: verified/partial/blocked outcome, files/reasons, actual commands and
  results, unrun checks, findings with severity/location/evidence/implication/
  recommendation, remaining gaps and resource cleanup. Record elapsed time and
  available usage, or state unavailable, plus integration/rework observations.

Helpers cannot expand scope or release work. Compare real assignments with
similar inline work only when evidence exists; do not spawn benchmark teams or
claim precise savings from aggregate Fuel Guard allowance changes.

## Proportional verification

| Change | Relevant evidence |
| --- | --- |
| Docs/instructions/configuration | Readback, local links, focused diff and supported config/spec validation |
| Crafting math, dates or stored data | Focused regression tests, boundary cases and compatibility where affected |
| UI/layout | Relevant checks plus local browser previews at affected widths; distinguish emulation from phone/PWA testing |
| Importer/data | Affected importer tests and generated output inspection; stable version/recovery checks where affected |
| Substantial integrated app work | Relevant tests, app type check, lint/build as affected, independent review and functional acceptance |

Use existing `tests/*.test.cjs`; `npm test` runs them all. For a focused file use
`node --test tests/batch-orders.test.cjs` (substitute the affected suite).
The app type check is `npx --no-install tsc -p tsconfig.app.json --noEmit`;
root `tsc --noEmit` alone does not check the referenced app project. `npm run
build` uses Vite and is not a substitute for that type check.

Reuse valid evidence when inputs and relevant boundaries have not changed.
Avoid trivial mirrored tests and repeated expensive checks without a new risk.
Record exact checks, results, assumptions, baseline failures and unrun coverage.
Do not repair unrelated baseline failures incidentally. Distinguish inspection,
tests, browser/packaged execution and user acceptance. OpenSpec validation is
planning/configuration evidence, not proof the app works.

## Versioned releases

Add a short entry under [Unreleased](../CHANGELOG.md#unreleased) with each
user-facing change. When preparing a website update, bump the app version
once for the group of changes and keep `package.json` and `package-lock.json`
together. Use the highest applicable change type.

| Changes in this update | Example | Command |
| --- | --- | --- |
| Equipment database refresh, data corrections or bug fixes | 2.1.0 → 2.1.1 | `npm version patch --no-git-tag-version` |
| New features, even when bundled with fixes or data | 2.1.1 → 2.2.0 | `npm version minor --no-git-tag-version` |

Record the app version beside the relevant Unreleased entries when shipping
the website. A Foundry version jump still counts as a patch for a data-only
update. Skip version bumps for documentation alone, unchanged imports and
redeploys of the same code.

The first standalone release was 2.1.0. After that, publish GitHub releases
with tested HTML only at X.5.0 and X.0.0 milestones, such as 2.5.0, 3.0.0 and
3.5.0. Keep intermediate updates under Unreleased until the next milestone.
Local previews remain available at any version with `npm run build:standalone`.

1. Confirm the approved milestone version. If the website update already set
   it, skip the bump. For a whole-number milestone, use the approved version
   explicitly, for example `npm version 3.0.0 --no-git-tag-version`.
   Move the pending notes under an exact `## X.Y.Z` heading immediately below
   the Unreleased section. Keep the newest version first.
2. Run `npm test` and `npm run release:prepare`. Check the notes under
   `dist-single/vX.Y.Z/`. Run
   `npm run test:standalone` and open the HTML from disk. The tests use
   installed Edge by default. Set `BROWSER_CHANNEL=chrome` to use Chrome.
   Generated files stay outside Git and the website. If preparation fails,
   correct the reported problem and rebuild before using any existing files.
3. After review and authorization, commit and push the source, lockfile and
   notes. Confirm the approved commit, then only with release authorization
   run `git tag -a vX.Y.Z -m "PF2e Crafting vX.Y.Z"` and
   `git push origin refs/tags/vX.Y.Z`, replacing X.Y.Z throughout.
4. The [tag workflow](../.github/workflows/release.yml) checks the version
   and notes, runs tests and publishes the release. Confirm the release
   date, notes and expected asset on GitHub. Open the published download
   offline. Inspect a failed run before retrying. Never overwrite an existing
   release or move an existing tag. Pages deployment is a separate decision.

## Finish and resume

Inspect the diff and actual check output before claiming completion or checking
off tasks. Update affected operating docs, record dated evidence, reconcile
OpenSpec tasks and update the handoff and backlog only where status changed.
Read back the edited records, check links and run applicable validation such as
`openspec validate --all --strict --no-interactive` and `git diff --check`.
Sync/archive only verified completed scope when authorized; never hide partial
work by archiving it. Archiving does not authorize a release.

Keep the newest checkpoint first and preserve historical notes. A parked-session
handoff has two substantive restart paragraphs followed by a compact summary:
branch/dirty state, evidence, blockers and precise next action. Reconcile it with
Git when resuming. Use the existing vault only if requested; do not create another.

Use the shared New York day baseline and preserve existing overrides. Refresh
the meter and ledger before substantial work, delegation and at checkpoints.
Record completion or pause in the ledger. The default daily cap is 15 weekly
percentage points across all projects. Ask before exceeding it, even if credits
are available. Never attribute shared usage to an individual task.
At a user stop or actual blocker, stop assigning work, safely drain owned
helpers/processes, preserve edits and leave a precise handoff. Actual provider
or platform denials remain binding.

Do not stage, commit, push, merge, publish or delete historical work without
authorization. Keep developer docs, skills and evidence outside `src`, `public`
and production dependencies. Build inputs remain the existing app entry point
and assets; workflow adoption does not change app code, data or deployment.
