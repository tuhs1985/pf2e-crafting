## Why

The published app combines form controls, calculation inputs, persistence and output in a single 1,553-line component. Isolate those responsibilities while keeping existing workflows intact.

## What Changes

- Characterize the existing UI and output, then separate item lookup, the three form sections, batch handling and results.
- Share draft transitions and calculation inputs so editing, generation and reloading agree.
- Keep the published behavior, visual layout, storage keys and formats. No new validation, data refresh, redesign, dependency installation or release.

## Capabilities

### New Capabilities

- `crafting-orders` documents existing draft, calculation, batch and export behavior for regression checks.

### Modified Capabilities

None. The existing responsive workspace and equipment update contracts remain unchanged.

## Impact

React components, local utilities, regression checks and contributor documentation. Existing saves, templates and batches must remain readable without migration. No unresolved product decisions.
