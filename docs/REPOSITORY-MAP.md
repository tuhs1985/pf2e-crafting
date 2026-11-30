# Repository map

File responsibilities, not another plan. Follow [the workflow](WORKFLOW.md) for
scope, evidence and assignment ownership. Lead owns integration; when delegating,
assign one writer per affected path and serialize shared build/device resources.

| Area | Entry points and responsibility |
| --- | --- |
| App entry and composition | `index.html`, `src/main.tsx`, `src/App.tsx`; form, instructions, output and responsive workspace |
| Layout and help | `src/App.css`, `src/index.css`, `src/PopoverHelp.tsx`, `src/PopoverHelp.css` |
| Character saves | `src/CharacterSaves.tsx`, `src/utils/characterProfiles.ts`; browser persistence and backups |
| Calculation and orders | `src/utils/crafting.ts`, `src/utils/batchOrders.ts`; crafting math, dates and batching |
| Sheets and templates | `src/utils/sheetOutput.ts`, `src/utils/sheetLayout.ts` |
| Materials and magic equipment | `src/utils/materials.ts`, `src/utils/magicEquipment.ts`, `src/data/magic-equipment.json` |
| Equipment update coordinator | `scripts/pf2e.cjs`; pinned setup, stable-release lookup, import, checks and recovery |
| Import generation | `build-items-db.cjs`, `build-materials-db.cjs`, `upgrade-paths.cjs`, `handwraps-variants.cjs`; change generation here rather than patching generated records |
| Upstream source | `upstream/pf2e` Git submodule, `.gitmodules`; sparse equipment and physical-item source; preserve local edits |
| Generated data and provenance | `src/data/items.db.json`, `src/data/materials.db.json`, `data/materials.source.json`, `data/pf2e-version.json`; see [data README](../data/README.md) |
| Regression suites | `tests/*.test.cjs`; calculations, dates, profiles, sheets, batches, upgrades and importers |
| Build and tooling | `package.json`, lockfile, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`; Vite/PWA build, explicit app type check, lint |
| Published assets | `public/` plus app imports feed the generated, ignored `dist/`; deployment is separate authorization |
| Requirements and plans | `openspec/specs/`, `openspec/changes/`; current specs/active changes govern, archives retain history |
| Workflow configuration | `AGENTS.md`, `openspec/config.yaml`; `.agents/skills/` contains generated OpenSpec skills, not project policy |
| Continuity and evidence | [NEXT-SESSION.md](../NEXT-SESSION.md), [verification records](verification), [feature backlog](../FEATURE-BACKLOG.md) |

Superpowers is installed outside this repository through the Codex plugin.
Do not vendor its runtime into the app. Attachments under `.codex-attachments/`
and `.codex-remote-attachments/` are existing user material, not disposable build
outputs. See [equipment update directions](../UPDATING-PF2E.md) before regenerating
data or publishing.
