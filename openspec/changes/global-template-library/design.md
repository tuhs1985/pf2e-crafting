## Context

2.5.1 stores browser templates under versioned guest keys and individual layouts in character profiles. Earn Income now uses a library selector in Designer.

## Goals / Non-Goals

Reuse existing data without rewriting on read. Keep each app’s storage separate. No sync service, shared file format, publication or character-to-global transfer.

## Decisions

Keep one independent editor per destination and output, using the same validated collection operations. Switching preserves pending drafts. Resolve the character destination by loaded identity. Keep the calculator on its character library while editing Global. Applying a global layout creates a session snapshot when a character is loaded. Character save and backup only see persisted choices. A new character inherits global copies. Compare against stored data before writing and validate both reads and copies.

## Risks / Trade-offs

Two layouts can have identical names. Show the destination and active source. Preserve older profiles with no explicit choices. Fail closed on corrupt or conflicting data. A global change cannot update private copies.
