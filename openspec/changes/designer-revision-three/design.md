## Context

The calculators share interactions with Game Summary but use independent field and file formats.

## Goals / Non-Goals

Use the approved preview for entry, with actual Crafting renderers. Leave order snapshots and existing character storage intact. Do not publish or convert templates automatically.

## Decisions

Share the ordered part editor and optional join logic. Read legacy fields and separators directly. Use explicit version 3 exports for extended data, including sheets composed entirely of custom columns. Keep draft placeholders out of storage. Maintain dialog-local history, committing once on Apply.

## Risks / Trade-offs

Older builds cannot interpret extended files. Check legacy round trips, literal escaping, conditional joins, negative values, focus, small screens and saved choices.
