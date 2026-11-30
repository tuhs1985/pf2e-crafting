# Design

## Context

See proposal.md. Existing scripts directly write four generated/provenance
files, validate with node:test, then build via Vite. The importer already walks
equipment subfolders. Root work includes unrelated uncommitted workflow docs.

## Goals / Non-Goals

**Goals:** Extend existing commands with check, no-op, preflight, semantic
reporting and independent recovery. Keep code testable with injected process,
network and logging boundaries and real temporary files.

**Non-Goals:** Another importer, automatic commits/releases, app behavior changes,
dependency updates, or a copy of the upstream dataset.

## Decisions

- Keep scripts/pf2e.cjs as coordinator. Add check and verify modes and npm
  check:pf2e; existing update/import/setup remain. Use Node built-ins only.
- Keep stable-release filtering/pagination; do not assume GitHub's single latest
  release belongs to PF2e. Check is read-only and needs no submodule setup.
- Protect only generated paths plus upstream dirt; do not require a completely
  clean root. Refuse a checkout/provenance mismatch rather than silently replace
  an intentionally moved pointer. Import explicitly rebuilds the current pin.
- Compare decoded named item values, resolving upgrade indexes to sorted names;
  compare material content and retain per-item change reasons in a JSON report.
- Store latest report and update state in ignored root .pf2e-update-*.json files,
  outside published inputs. A running/failed state blocks predeploy. Successful
  validation clears that block; predeploy still rebuilds before publishing.
- Snapshot all four source files before mutations. On failure attempt each file
  and upstream restoration independently and collect errors. Retain the original
  failure and block deployment even after successful rollback. Do not delete dist
  or unrelated files. A killed process cannot automatically restore memory-only
  snapshots, but its running state still blocks deployment and requires review.
- Existing tests plus a build run once per real update. Unit tests use injected
  process boundaries and temporary files to reproduce failures without network
  or touching the real upstream checkout. No helper review without user approval;
  self-review and disclosed independent-review gap for this run.

## Risks / Trade-offs

- Upstream schema changes -> fail validation and restore; adjust importer only
  on a concrete incompatibility, preserving its intended data semantics.
- Git/network sandbox restrictions -> use authorized access; report true denials.
- Generated edits after a successful update -> preflight refuses another update
  until changes are deliberately saved/reviewed; check remains available.
- Known baseline lint/type errors -> report separately; do not fix unrelated app code.
- Local guard is not a security boundary -> documented npm deployment respects it;
  manually invoking gh-pages can bypass project scripts.

## Migration Plan

No browser migration. Add commands and docs, validate regression scenarios, then
run the authorized real update. Review saved report and representative generated
records. Leave changes uncommitted/unpublished. No automatic archive is needed
until the user reviews the completed increment.
