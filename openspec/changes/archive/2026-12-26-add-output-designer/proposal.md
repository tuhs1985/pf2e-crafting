# Proposal

## Why

A crafter can arrange spreadsheet columns today but must rewrite a Discord post or combine several values in a spreadsheet cell by hand. Give each character reusable output layouts for different servers without changing the crafting rules or the order form.

## What Changes

- Add one Designer mode with Summary and Sheet tabs, guided field pickers, undo, live sample previews and separate named layouts per character.
- Adapt Game Summary's message editor and independent sample data. Let users arrange formatted lines, hide optional details and combine fields with separators in a line or cell.
- Bring the current sheet editor into Designer. Retain existing layouts, exports, negative values, blank columns, labeled previews and explicit copy actions.
- Keep today's results as defaults. Support reversible edits, standalone layout files, character backups and batches.
- Assume separate template selection for each output. Defer a public template library, custom inputs, new formulas, executable expressions and cross-app template conversion.

## Capabilities

### New Capabilities

- `output-designer` covers presentation choices, previews, saved layouts and portable templates for generated crafting orders.

### Modified Capabilities

None. The existing crafting-orders snapshot and compatibility guarantees, responsive workspace, equipment updates and release distribution continue to apply.

## Impact

Touches workspace navigation, order snapshots, output formatting, batch rendering, character persistence and backup validation. No external service or runtime dependency on Game Summary. This proposal does not change the app, assign a release version or authorize publication.

## Approved shared standard

Adopt TUHSRPG Designer revision 1 for Crafting, including optional grip dragging, field dialogs and explicit temporary and persistent actions. The sibling apps receive documentation only in this rollout.
