# Repeatable equipment update - 2026-11-30

## Scope and baseline

Branch main, base HEAD 494303505c059a78b21bde28cd3dca703fc0c51d. Earlier workflow
documentation edits and untracked attachment folders were preserved. Robert
authorized implementation and an actual data update, not commit/push/publish.
He confirmed Sol / Medium and requires permission before starting any helper;
none was requested or used. OpenSpec change: repeatable-equipment-updates.

The existing updater now supports a read-only check and already-current no-op,
scoped local-data protection, semantic reports, independent source/Git recovery
and an npm deployment guard for failed/interrupted updates. No packages, app
UI or calculation behavior changed. Documentation is in UPDATING-PF2E.md.

## Verification evidence

- Initial regression run: existing selector passed, 15 new behavior tests failed
  because the new coordinator/comparison exports did not exist. Implemented
  those behaviors, then observed all 16 updater tests pass.
- Added boundary coverage for an individual source restoration failure, actual
  CLI rejection of running state, paginated release lookup/HTTP errors and
  downgrade refusal. All 20 updater tests passed. Fixtures use real temporary
  files and injected Git/process/network boundaries; they do not alter upstream.
- `node --check scripts/pf2e.cjs` and `node scripts/pf2e.cjs verify` passed.
- `npm run check:pf2e` found pf2e-8.7.2 versus imported pf2e-8.5.0.
- Actual `npm run update:pf2e` passed all 101 tests then the Vite production and
  PWA build. The later four boundary tests were checked separately and included
  in the final full-suite check: `npm test` passed all 105 tests. App/data did not
  change after that build.
- Second actual update completed in about 2.3 seconds and skipped generation,
  tests and build. SHA-256 hashes of all four generated/provenance files and both
  local evidence files were identical before/after.
- Git inspection with authorized access confirmed a clean upstream working
  tree and the new gitlink. The earlier sandbox-only access failure was not an
  upstream problem. No installation or dependency upgrade was needed.
- Strict OpenSpec validation passed both the active change and existing main
  spec. `git diff --ignore-submodules --check` passed (only existing CRLF
  conversion warnings). Direct checks passed for nine Markdown files, 34 local
  links, package command wiring and representative generated records. No staging
  or release commands were run.

## Actual import results

| Value | Before | After |
| --- | --- | --- |
| PF2e release | pf2e-8.5.0 | pf2e-8.7.2 |
| Upstream revision | 3601a90ce232134c590d9641df9b62a7254aee6d | 42040d8b7850e7a99389887e2e0d8ae166b08815 |
| Imported items | 5,874 | 6,010 |
| Material grades | 125 | 129 |

136 items added, zero removed, nine changed. Added entries by upstream
publication: Feybound 47; Cheliax, Infernal Inheritance 45; #225: Vaultlines 38;
NPC Core four; Impossible Magic one; Guns & Gears one.

Material additions are standard/high dragonhide for bucklers and shields.
Changes include Energy Vulnerability (Greater), whose corrected level now
enables its earlier upgrade option, and Panaceatic Salve's corrected price.
No unexpected mass deletion or lookup-renumbering noise was reported.

Representative source records inspected: Fairy Cakes (level 1, 3 gp), Tulgey
Wood Breastplate (level 6, 250 gp), Jester's Bell (Greater) (level 7, 340 gp),
and Rounds (Spider Gun) (1 sp per 10). Generated records and upgrade/quantity
semantics were inspected alongside the existing importer regression coverage.
Full local report: .pf2e-update-report.json, intentionally ignored and unshipped.

## Limits and next action

Vite warns that the main JS chunk exceeds 500 kB (778.46 kB, gzip 162.62 kB).
The build still passed. No bundle optimization was attempted in this task.
No phone/PWA UI session or browser acceptance test was performed; sample data
inspection and the actual test/build pipeline are the evidence for this update.
Lint and standalone app type checking were not rerun: no app TS/CSS was edited.
No independent helper review occurred, per the user's approval requirement;
the integrated patch was self-reviewed with explicit failure-boundary tests.

The guard protects the documented npm deployment command, not direct manual
publishing. If a process is killed, the running state blocks deployment, but
memory-only backups cannot restore automatically; review work before recovery.
Do not bypass failed state by deleting it. Future imports refuse dirty generated
files; the already-current no-op safely leaves today's pending update intact.

Robert subsequently confirmed his local check was good and authorized release.
The completed OpenSpec change was synced to the main equipment-updates spec and
archived as 2026-11-30-repeatable-equipment-updates. This record captures the
pre-release evidence; inspect Git/deployment output for the publication result.
