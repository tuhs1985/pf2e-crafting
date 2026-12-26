# Design

## Context

Game Summary at e4fe543 is the interaction reference. See its src/ui/Designer.tsx for separate samples, undo and save actions, src/ui/Layout.tsx for arranging content, src/core/model.ts and src/core/message.ts for validated references and rendering, and tests/browser/designer.test.mjs for phone checks. Adapt those patterns locally. Crafting has a fixed form, computed outcomes, editable batches and existing sheet files.

## Goals / Non-Goals

Give a character independent layouts for Discord and spreadsheets. Keep familiar defaults and make editing safe during an order. Exclude custom form fields, expressions, shared libraries, cross-app file compatibility and changes to game math.

## Decisions

### One editor with two tabs

Expose Designer without requiring a generated order. Keep Edit columns as a shortcut to the same Sheet editor. Reuse the workspace shell and SheetEditor controls. Keep the form mounted and retain its scroll position, active output and edit state. Wide screens pair controls with preview. Narrow screens use jump and return links, with accessible move buttons. Keep sample selection and a bounded 50-step undo history per draft in memory. Confirm before abandoning dirty work.

### Capture once and render on demand

Extend useOutput beyond formatted summary and row strings. Capture submitted values and resolved results by value on success. Adapt batchOrders to use the same presentation interface with each saved order. Leave persisted batch records unchanged. Keep crafting.ts responsible for quantities, charges, dates, DC and outcome. Preserve existing default renderers as compatibility references. Parsing finished Markdown or TSV would lose field types and conditional details.

Define stable field keys with display labels, applicability and output-specific formatting. Map sheet IDs 0 through 14 without reassigning them. Include character, client, activity, item and quantity, dates and days, level, DC, roll, outcome, link, cost, material amount, fee and total. Distinguish missing values from zero. Use typed links and mentions only through existing validated formatters. Keep literal text inert and suppress unsolicited pings.

### Different containers, shared values

Summary uses ordered lines containing fields and literals with labels, emphasis and separators. Include headings, dividers and explicit blank lines. Restrict visibility choices to presence, activity and outcome. Compose after filtering so a missing field leaves no stray punctuation. Offer a rendered approximation and exact Discord source with an optional plain view.

Sheet uses ordered columns, each blank or containing one or more fields. Preserve the existing numeric sign setting for eligible single values. Treat joined cells as text. Normalize tabs and line breaks and neutralize spreadsheet formula prefixes on final cells and headers, preserving typed negative numbers. Keep a labeled table preview and both copy commands. Format each committed order independently before joining the batch.

### Save and recover

Extend useSheetTemplates, characterProfiles and profileStorage with separate named collections and active selections. Retain the existing editable, non-deletable Default and limits of ten templates per output and 50 characters per name. Duplicate for variations. Save changes the named layout, Save and use also selects it. An active layout reflects saved changes. Without a saved profile allow session use and file export. Update only the target profile's layout data.

Read existing version 1 profiles and layout files through adapters, retaining legacy IDs, blanks, labels and signs. Keep legacy exports for representable data. Version extended backups and identify layout kind explicitly. Validate shape, field allowlist, lengths, counts, unique IDs, separators and version before previewing imported drafts. Confirm replacements. Stage complete updates before committing storage and retain previous data on failure. Never rewrite storage on read. Provide reset to built-in defaults and retain old backup import as a recovery path.

## Risks / Trade-offs

- Older standalone builds cannot read extended layouts. Explain compatibility on export and keep original files usable.
- A custom post may omit relevant costs or outcomes. Offer success and failure samples and a one-step route to the default.
- Discord rendering varies by client. The raw copy preview is authoritative. Keep samples isolated from generation, clipboard and storage.
- Avoid a second editor drifting from the first. Retire duplicated controls only after legacy layout fixtures pass.

## Shared interactions

Follow docs/TUHSRPG-DESIGNER.md revision 1 and the approved prototype. Use a native modal with a private row draft, stable list keys, pointer capture on grips, one history entry on drop and the existing accessible arrow path. Use the closest dialog, pane or page for edge scrolling. Keep the existing numeric sheet slots. Assign distinct custom IDs for extra value columns within the current 35-column cap. Use once keeps an independent session override out of character saves and backups.
