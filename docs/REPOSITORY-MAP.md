# Repository map

File responsibilities, not another plan. Follow [the workflow](WORKFLOW.md) for
scope, evidence and assignment ownership. Lead owns integration; when delegating,
assign one writer per affected path and serialize shared build/device resources.

| Area | Entry points and responsibility |
| --- | --- |
| App entry and composition | `index.html`, `src/main.tsx`, `src/App.tsx` coordinate form submission, the three sections and the results pane |
| Shared header and footer | `src/components/Workspace.tsx` owns instructions, the return button and standalone detection |
| Editable order | `src/utils/orderForm.ts` defines the flat draft and first/next order defaults. `src/hooks/useOrderSession.ts` owns updates, batch saves and edit transitions |
| Form controls | `src/components/CharacterSection.tsx`, `ItemSection.tsx` and `CraftingSection.tsx` send typed patches to the same draft |
| Catalogue and item options | `src/utils/itemCatalog.ts` reads the compressed data and ranks matches. `src/utils/resolveItem.ts` derives customization and prices. `src/components/ItemNameField.tsx` and `ItemCustomization.tsx` handle interactions |
| Shared notices | `src/hooks/useNotice.ts` dismisses profile and layout feedback after interaction and times transient output messages |
| Layout and help | `src/App.css`, `src/index.css`, `src/PopoverHelp.tsx`, `src/PopoverHelp.css` |
| Character saves | `src/CharacterSaves.tsx` handles the picker and backups. `src/utils/characterProfiles.ts` validates records and `profileStorage.ts` reads, writes and downloads JSON |
| Calculation and orders | `src/utils/resolveCrafting.ts` converts drafts to calculation inputs. `crafting.ts` holds math, charges, completion dates and Discord formatting. `batchOrders.ts` handles snapshots, conflicts and multi-order output |
| Results | `src/components/BatchOrders.tsx` and `OutputSection.tsx` display orders and results. `src/hooks/useOutput.ts` stores generated snapshots and copies text |
| Sheets and templates | `src/utils/sheetOutput.ts` and `sheetLayout.ts` format rows. `src/hooks/useSheetTemplates.ts` manages profiles, templates and layout transfers. `src/components/SheetEditor.tsx` renders the editor |
| Materials and magic equipment | `src/utils/materials.ts`, `src/utils/magicEquipment.ts`, `src/data/magic-equipment.json` |
| Equipment update coordinator | `scripts/pf2e.cjs`; pinned setup, stable-release lookup, import, checks and recovery |
| Import generation | `build-items-db.cjs`, `build-materials-db.cjs`, `upgrade-paths.cjs`, `handwraps-variants.cjs`; change generation here rather than patching generated records |
| Upstream source | `upstream/pf2e` Git submodule, `.gitmodules`; sparse equipment and physical-item source; preserve local edits |
| Generated data and provenance | `src/data/items.db.json`, `src/data/materials.db.json`, `data/materials.source.json`, `data/pf2e-version.json`; see [data README](../data/README.md) |
| Regression suites | `npm test` covers utility and importer checks. [Browser regression instructions](verification/2026-12-19-maintainability.md) cover `tests/workspace.browser.cjs` with a separate browser profile |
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
