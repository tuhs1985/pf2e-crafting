## Context

The e3bbac9 release renders one controlled form alongside the results pane. The same character and item data feed editable drafts, priced inputs, one-off outputs and persisted batches. Existing utility tests cover individual rules. Browser checks must cover the connections between them.

## Goals / Non-Goals

Keep the same app with focused modules, traceable state changes and regression evidence. Preserve the DOM order, CSS, user choices, local storage, files, clipboard formats and existing error behavior. No new form fields, state library, schema version, importer edits or deployment.

## Decisions

- Use a local browser with disposable data and a test clipboard for end-to-end comparisons. Retain the Node suites for fast arithmetic, persistence and importer checks.
- Load and index the compressed catalogue once. Keep stable source order for ties, exact matches ahead of prefixes and substrings, and original upgrade indices.
- Keep a single editable order using the existing flat draft fields. Group related changes through typed patches. Form sections own interaction details, while pure functions derive item options, crafting input and estimates. Keep computed values out of editable state.
- Keep the batch lifecycle together. Snapshot accepted orders, preserve unfinished edits and keep the storage key, version and restore behavior. Keep the sheet controller mounted across output switches. Use shared presentation for single and batch rows.
- Leave App responsible for composition, submit routing and coordination across sections. Move shared header and static content out without changing layout. Prefer domain-specific functions and narrow props over a global context or a second form model.

## Risks / Trade-offs

A remount could lose focus, layout edits or drafts. Exercise resize and reload, including a saved edit created on the original version. Compare output and field geometry with the baseline. Check invalid modifiers and overlapping dates before accepting an order. Keep prior results when generation fails. Avoid writing a blank draft during hydration. Use separate phase commits so a regression can be isolated before release. No migration or production rollback is needed for this local branch.
