## ADDED Requirements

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
