## Context

The submitted order already contains the inputs used to build each combined value.

## Goals / Non-Goals

Support 61 fields across seven groups without changing default output or saved identifiers. No new rules or formula engine.

## Decisions

Use the existing upgrade difference or transfer rate as the unit basis. Reuse computed charges and minimum estimates. Keep formula and stone purchases separate. Reuse activity and result text before adding the client or link. Numeric options work on individual sheet fields. Retain text for bulk.

## Risks / Trade-offs

Failed attempts consume setup days only. Do not show successful minimum estimates on failure. Base DC is the level table value even when the final DC is manually set. Older versions cannot recognize new field identifiers.
