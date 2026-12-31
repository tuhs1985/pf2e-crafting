# Guest template persistence · December 31, 2026

On 2.5.0, Duplicate followed by Save template without a character lost the Sheet copy after refresh. Separately, typing the same name and confirming a character save after refresh replaced both template collections with defaults. Both regression tests failed before their respective fixes.

The local patch stores each guest output separately in browser storage using the existing template validators. A new character inherits copies. Updating an existing character preserves its stored templates. Guest saves do not create characters. Use once is temporary.

All 19 Edge checks passed against both the development site and isolated local offline HTML. Coverage includes refresh, both save actions, activation, character isolation and Use once. TypeScript, source lint and standalone build passed. Browser checks used disposable profiles. No physical device test or independent review. No publication.
