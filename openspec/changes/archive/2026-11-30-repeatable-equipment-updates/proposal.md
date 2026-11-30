# Proposal

## Why

Equipment updates should be a repeatable command with a quick current-version
check, complete review evidence and dependable failure recovery. The existing
updater already imports and validates data, but always rebuilds, omits upgrade
links from its comparison, and can abandon file restoration if Git recovery fails.

## What Changes

- Add a read-only stable-release check and skip already-imported updates.
- Protect locally edited generated data and upstream work without requiring
  unrelated working-tree edits to be committed.
- Save a concise versioned change report covering item semantics, upgrades,
  ammunition quantities and materials, with verification results.
- Restore generated sources and the upstream pointer independently on failure,
  report incomplete recovery honestly and prevent deployment of failed output.
- Document one short update/review/publish procedure and exercise a real update.

Non-goals: automatic releases, app UI changes, dependency upgrades, custom rules
enforcement, manual data corrections, or a second planning system.

## Capabilities

### New Capabilities

- `equipment-updates`: checking, preparing, reporting and recovering PF2e data updates.

### Modified Capabilities

None.

## Impact

`scripts/pf2e.cjs`, package commands, updater regression tests and equipment
documentation; real execution advances the submodule pointer and generated data.
No new packages. Network and Git access are needed for the real update.
