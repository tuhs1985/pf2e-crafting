## MODIFIED Requirements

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
