# output-designer Specification

## Purpose

Let crafters design reusable Discord summaries and spreadsheet rows from submitted crafting orders while retaining existing output defaults.

## Requirements

### Requirement: Independent output design
The app SHALL offer Summary and Sheet in one Designer with independent drafts, named selections and previews.

#### Scenario: First visit
- **WHEN** a user opens Designer before generating an order
- **THEN** they can preview both defaults with sample data and switch tabs without losing edits or copying anything

#### Scenario: Existing sheet shortcut
- **WHEN** a user chooses Edit columns
- **THEN** the same Designer opens on Sheet with their current layout

#### Scenario: Recover edits
- **WHEN** a user reorders content, resets a draft or leaves with unsaved edits
- **THEN** changes including reset can be undone and discarding unsaved edits requires confirmation

### Requirement: Summary composition
The Summary editor SHALL support ordering, hiding and formatting fields, custom labels, text, headings, dividers, blank lines and multiple fields per line with preset or custom separators.

#### Scenario: Join fields
- **WHEN** a user joins Item Level and DC with a pipe and custom labels
- **THEN** the preview and Discord source reflect the chosen order, labels, spacing and emphasis

#### Scenario: Optional values
- **WHEN** a line depends on an activity, outcome or missing optional field
- **THEN** only applicable parts appear, without dangling separators or empty automatic lines, and valid zero values remain visible

#### Scenario: Safe formatting
- **WHEN** a layout contains custom text alongside a client mention or linked result
- **THEN** the app displays text without executing markup or introducing unintended mentions and retains supported typed links and mentions

### Requirement: Spreadsheet composition
The Sheet editor SHALL preserve existing column controls and support ordered combinations of fields in a single cell.

#### Scenario: Combined column
- **WHEN** the user joins item name, client and status with a comma and space and the client is absent
- **THEN** a single labeled cell contains the item name and status separated once, and subsequent columns stay aligned

#### Scenario: Copy safety
- **WHEN** headers or combined values contain tabs, line breaks or formula-like text
- **THEN** pasted data stays in the intended cells as inert text and eligible single numeric values retain their selected sign

### Requirement: Generated results and batches
The app SHALL apply selected layouts to submitted orders independently of draft form edits and sample previews.

#### Scenario: Uncustomized output
- **WHEN** a user generates with the default layouts
- **THEN** Discord text, automatic copy behavior, default sheet columns and optional headers match the existing application

#### Scenario: Change layout after editing
- **WHEN** the user edits a field or submits an invalid adjustment after generating and then switches templates
- **THEN** the displayed result uses the last successful submission and the clipboard remains unchanged until explicit copy

#### Scenario: Batch copy
- **WHEN** a batch contains saved orders and an unfinished edit
- **THEN** the chosen layouts render saved orders in order with a blank line between summaries and one sheet row per order, with headers once only when requested

### Requirement: Character templates and portable files
The app SHALL isolate templates by character and output, support creation, duplication, naming, selection, reset and deletion, and preserve existing profiles and backups.

#### Scenario: Save and use
- **WHEN** a user saves a new summary layout
- **THEN** Save preserves the existing selection while Save and use activates the layout for that character without altering sheet selection or unrelated profile data

#### Scenario: Default recovery
- **WHEN** a user removes an active custom layout
- **THEN** the protected Default remains available and becomes selected for that output

#### Scenario: Existing data
- **WHEN** a user loads a legacy profile, sheet layout or batch
- **THEN** it works without a forced rewrite and existing labels, signs, ordering, blanks, enabled columns and pending edits survive

#### Scenario: Portable settings
- **WHEN** a user exports and reimports a character backup or an individual layout
- **THEN** the backup restores both collections and selections, and a standalone layout carries only its design without order, sample or profile values

#### Scenario: Failed replacement
- **WHEN** a file has unsupported versions, mismatched kinds, invalid fields or excessive content, a replacement is declined, or storage fails
- **THEN** the user gets clear feedback and previous saved data, selections and drafts remain intact

### Requirement: Responsive editing
Designer SHALL follow the existing responsive workspace and support keyboard and touch editing.

#### Scenario: Resize mid-edit
- **WHEN** the viewport crosses 830 CSS pixels
- **THEN** the wide editor and preview scroll independently, narrow screens use one page with preview and return controls, and resizing preserves the draft, order, batch edit and output tab

#### Scenario: Move without dragging
- **WHEN** a keyboard or touch user moves a line, field or column
- **THEN** labeled controls allow reordering without dragging and keep focus on the moved content

### Requirement: Shared Designer controls
Crafting SHALL follow revision 3 of the shared Designer standard for both outputs.

#### Scenario: Edit and cancel
- **WHEN** the user opens a named row or Edit
- **THEN** a dialog shows field examples and availability, Apply updates the draft, and Cancel or Escape restores focus without changing it

#### Scenario: Pointer reordering
- **WHEN** the user drags a grip within a list
- **THEN** the source and insertion line are visible, edge scrolling targets the current container, release moves once with one Undo, and cancellation or an invalid drop leaves the draft unchanged

#### Scenario: Applying templates
- **WHEN** the user chooses Save template, Save and use, or Use once
- **THEN** saving alone stays in Designer, saving and activating returns to Crafting on success, and temporary use returns without writing the layout to stored data

#### Scenario: Extra columns
- **WHEN** the user duplicates a value column and saves the sheet
- **THEN** both independent columns retain their fields, sign, order and labels across export and import

#### Scenario: Start without a copy
- **WHEN** New is selected instead of Duplicate
- **THEN** a named empty draft opens without changing the active template

#### Scenario: Compose a line or cell
- **WHEN** adding or editing a row
- **THEN** one dialog offers ordered text and grouped fields, an initially empty field choice for new values, editable suggested labels, formatting, a live example and one undoable Apply

#### Scenario: Optional parts
- **WHEN** a value is missing
- **THEN** omit its label and punctuation, use each remaining part's separator only after earlier content, preserve zero and keep sheet positions

#### Scenario: Existing templates
- **WHEN** opening existing character saves, backups and exported layouts
- **THEN** preserve their selections, ordering, signs, labels, conditions and rendered content without requiring conversion

### Requirement: Individual order components
Both editors SHALL offer the 25 additional fields in the existing groups, with blank inapplicable values, explicit applicable zeros and unchanged default layouts.

#### Scenario: Financial breakdown
- **WHEN** an order is submitted
- **THEN** base and modified unit cost, order cost, actual reduction, formula and runestone purchases, minimum cost and lost and recoverable materials follow the existing charges and estimates
- **AND** money uses gp in summaries and numeric values in individual sheet cells

#### Scenario: Custom work log
- **WHEN** a user chooses individual components
- **THEN** the available choices include total and additional days spent, days to minimum, grade, bulk, natural roll, unlinked result, custom and rarity adjustments, base DC, client-free activity, transfer destination, pack size, ammunition total, formula ownership and formula option
- **AND** failed attempts record setup days only
