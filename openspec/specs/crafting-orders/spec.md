# crafting-orders Specification

## Purpose

Preserve the existing crafting workflow as a character moves from an editable order to saved batches, Discord summaries and spreadsheet rows.

## Requirements

### Requirement: Order entry and customization
The builder SHALL retain flexible manual entry and existing item, pricing, formula, date, fee and roll behavior.

#### Scenario: Search and transfer
- **WHEN** a user searches for an item
- **THEN** at most 50 suggestions appear, ranked by exact, prefix and substring matches, and switching items clears the previous rune transfer

#### Scenario: Invalid adjustment
- **WHEN** a user submits an invalid cost modifier after generating a result
- **THEN** the app reports the error without replacing the last result or adding an order

#### Scenario: Crafting options
- **WHEN** an order uses a material, a magic preset, an upgrade, a transfer or ammunition packs
- **THEN** the displayed customization choices, effective pricing and generated quantities match the published behavior

### Requirement: Saved work and results
The app SHALL preserve existing browser profiles, sheet templates and batch drafts, including in-progress edits, without migration.

#### Scenario: Editing and recovery
- **WHEN** the user edits a saved order and saves or cancels after a reload
- **THEN** the unfinished draft is restored and only a saved edit updates the order

#### Scenario: Multiple orders
- **WHEN** the user adds orders to a batch
- **THEN** the app carries the client forward, suggests the day after the latest completion and asks before accepting overlapping dates

#### Scenario: Output formats
- **WHEN** the user switches between summary and sheet output, copies rows or loads a character
- **THEN** generated results remain snapshots and copies retain the existing Discord formatting, column selection, ordering, signs and optional headers for the selected layout
