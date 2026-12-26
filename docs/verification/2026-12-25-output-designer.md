# Output Designer verification, December 25, 2026

Local branch `codex/output-designer` based on `db8d207`. Reviewed the integrated changes inline against [the requirements](../../openspec/changes/archive/2026-12-26-add-output-designer/specs/output-designer/spec.md). No independent reviewer.

- `npm test` passed 118 tests. Pre-change fixtures cover all four outcomes, fees, ammunition, upgrades, transfers, materials, multiple orders and headers. Other checks cover immutability, field validation, Discord mentions and links, signed numeric cells, joined values, legacy files and template selections.
- TypeScript with `-p tsconfig.app.json --noEmit`, ESLint on src, equipment verification, strict OpenSpec validation and Git whitespace checks passed.
- Production build passed with the existing large chunk warning (796.53 kB JS). Built the single-file preview using the release script with only its output root and relative import adjusted in memory. Isolated both builds under ignored dist-single/verification-designer to preserve the 2.1.0 artifact. No version, release or deployment changes.
- Headless Edge passed 13 browser tests on Vite and 13 on the offline HTML with networking disabled. Keyboard focus after reordering, emulated touch jumps, drafts, failed storage writes, deletion, import, export, batch copies, responsive state and horizontal overflow checked. Widths included 320, 390, 829, 830 and 1200 CSS pixels. Visually checked intermediate 390 and 900 px views.
- Fixed stale comparison of equivalent collections, duplicate hidden template controls and focus timing during testing. The Vite suite initially raced the existing autocomplete blur timer. The final development run waits for prior suggestions to close before refocusing. Offline passed before this test-only synchronization change.

Clipboard writes were intercepted. Physical phone, installed PWA, live Discord formatting and actual spreadsheet paste remain unverified. The existing 1 MB character import limit still applies. Keep older backups for use with older builds.
