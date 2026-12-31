# PF2e Crafting Calculator

A mobile-friendly Pathfinder 2e crafting builder. Calculate costs, downtime, and outcomes, then copy a summary for Discord or a spreadsheet row for Excel and Google Sheets. Custom items and GM adjustments are supported; the app leaves build legality to your group.

[Live app](https://crafting.tuhsrpg.com) · [Release history](CHANGELOG.md) · [Feature checklist](FEATURE-BACKLOG.md)

## Offline download

Each [GitHub release](https://github.com/tuhs1985/pf2e-crafting/releases) includes a single HTML file. Under **Assets**, download **PF2e-Crafting-vX.Y.0.html** and open it in Chrome or Edge on your computer. It contains the calculator and equipment catalogue.

The first download was v2.1.0. New downloads follow half-version milestones such as v2.5.0, v3.0.0 and v3.5.0. Use the [live app](https://crafting.tuhsrpg.com) for equipment updates, bug fixes and features between downloads. Offline files keep the data they shipped with.

Use **Export** on the website and **Import** in the file to bring your saved characters and sheet templates along. Back up again before moving, renaming or replacing the file. Local saves depend on browser and file location. Finish or copy batches separately. If clipboard access is blocked, select the summary and copy it manually. On phones, use the installed web app if your file viewer won't run HTML.

## Quick start

1. Enter or load a character's name, level, and proficiency.
2. Search for an item or enter one manually. Set quantity and any item customization.
3. Choose a formula option, start date, and additional work days.
4. Enter the total Crafting check or enable Assurance. Select Nat 20/1 only when applicable.
5. Choose **Generate Summary** to preview and copy the result. Switch to **Sheet row** for spreadsheet output.

The in-app Instructions contain expandable sections for each area below. The app can also be installed as a PWA for offline use.

## Batch orders

Choose **Start batch**, fill out an order, and use **Add to batch**. Each order keeps its own client, dates, roll, and costs. The next draft keeps the character and client (name and Discord ID) and suggests a start date one day after the latest actual completion in the batch. You can edit or clear the suggested values, and undated orders do not affect the suggestion. Item and roll fields reset. Once an order is added, clear the batch before changing characters.

If you edit a previous order, saving or canceling the edit brings back your unfinished draft, even after a page reload.

Edit or remove orders from the list. Dates include both the start and completion day; failed attempts spend only setup days. If dates overlap, choose **Edit dates** or **Add anyway** for that order.

**Copy Discord batch** combines the summaries. **Sheet rows → Copy sheet batch** copies multiple spreadsheet rows using the current column layout, without headers. **Copy with headers** adds one header row. Orders keep the order in which they were added.

The batch and current draft are saved in this browser until **Clear batch**, which asks for confirmation. They are separate from character backups and are erased if browser data is cleared.

## Characters and backups

**Save**, **Load**, **Delete**, **Export**, and **Import** manage characters in this browser on this device. Saves contain name, level, proficiency, and both sets of output templates. They do not contain the item or crafting project.

A new name creates a separate save. A matching name updates level and proficiency after confirmation and keeps that character’s saved templates. Use Designer to edit templates. Export downloads all saved characters; Import validates the backup and asks before replacing matching names. Clearing browser data can erase saves, so keep an exported backup.

## Items and customization

The item search uses equipment imported from a pinned stable release of Foundry PF2e. Custom items can be entered manually. Consumables and ammunition allow quantities up to 24.

### Upgrades

Choose a recognized permanent target item, enable **Upgrade**, and select the version you own. The price becomes the difference between their listed prices; Cost Mod and downtime apply afterward. The target's level and DC remain in effect. The summary names both versions. Consumables are excluded.

The importer supplies the published Handwraps of Mighty Blows rune combinations that are not separate Foundry equipment entries.

Imported runes offer mutually exclusive **Transfer to item** and **Transfer to runestone** choices. The transfer costs 10% of the rune price; a new runestone adds its imported 3 gp price. Cost Mod and downtime adjust the transfer cost, while the runestone purchase remains separate.

### Magic weapons and armor

Eligible base weapons and armor offer fundamental-rune presets. The listed price includes the base item, and level and automatic DC update. These presets cannot be paired with precious-material customization. Named magical equipment keeps its listed price.

### Precious materials

Eligible nonmagical weapons, armor, and shields offer material and grade selectors. These update price, level, rarity, and automatic DC. Unchecking the option restores the base item. Named magical or rune-bearing equipment cannot use this customization; precious-material ammunition is not supported yet.

For custom equipment, use Category `weapon`, `armor`, or `shield`. Enter normal Bulk; armor pricing accounts for carried Bulk. Shields use their Foundry pricing group rather than Bulk; custom shields use the ordinary shield table.

The summary's material amount is included in the price, not added to it:
`Cost: 44 gp (includes at least 2.2 gp of silver)`.
Cost Mod and downtime do not reduce that published material minimum. Quantity scales both amounts.

## Crafting costs, downtime, and rolls

- **Formula:** Owning or buying one uses 1 setup day. Working an extra day uses 2 setup days. Buying adds the formula price.
- **Cost Mod:** Applies to each item before quantity and downtime. Enter a GP adjustment such as `5` or arithmetic such as `-25+10` and `(50-25+10)`. Operators are `+`, `-`, `*`, `/`; decimals and parentheses are supported. Multiplication and division happen first.
- **Percentages:** Use one percentage instead of arithmetic: `-20%` discounts 20%; `50%` or `+50%` adds 50%. Do not mix percentages with arithmetic.
- **Additional days:** Successful work reduces the whole order's cost using the Earn Income table, up to the half-price cap. Critical success uses the next level's table value. Live estimates show current cost, minimum cost, and total additional days needed to reach it.
- **+ Crafting fee:** A blank Fee uses actual downtime savings. Enter an amount, including zero, to override it. The fee applies once per order. Cost is the expense; Total charged adds the fee. Failed attempts have no automatic fee.
- **Assurance and Nat:** Enter the total check or use Assurance. Nat 20/1 shifts the outcome one degree; leave it blank for other rolls. Assurance has no natural roll.
- **Failure:** Only setup days are spent. Materials are recoverable; critical failure loses 10% of the initial half-price supply. Purchased formulas remain an expense.

DC is based on item level, with rarity and custom adjustments. Custom prices, DCs, and equipment combinations remain available for GM-approved situations.

### Clients and Discord roll links

Enter a client name for the sheet and an optional Discord user ID for a mention in the summary. If both are empty, the sheet uses `None`.

An optional Discord message link makes the summary's Result text clickable when pasted into Discord. It is not included in the default sheet layout.

## Output Designer

Summary and Sheet offer 61 fields grouped by topic. **Base cost** is for one item or pack before Cost Mod. Upgrades use the price difference and transfers use 10% of the rune price. **Modified cost** applies Cost Mod per unit. **Order cost** multiplies that by quantity before downtime savings and separate formula or runestone purchases. **Cost** is the amount actually spent, including on failed attempts.

**Additional days** shows the requested days. **Additional days spent** is zero on failure, when **Total days** counts only setup. **Days to minimum** counts from the end of setup. Minimum estimates are blank for failures. **Base DC** and **Rarity adjustment** describe the standard calculation even if you override the final DC.

**Client name**, **Client Discord ID** and **Client Discord mention** can be used separately in either output. Each stays blank when its input is missing. Mentions require a 17–20 digit ID. Try the **Client with Discord ID** sample. Format spreadsheet ID columns as text before pasting to preserve every digit.

**Client** prefers the name and falls back to the ID. **Activity with client** prefers the Discord mention and falls back to the name. **Discord roll link** is the roll message URL.

Open **Designer** below Show Instructions, even before generating. Choose a sample and outcome to preview changes. Samples never replace your order or copy themselves. On phones use **Preview ↓** and **↑ Editor**. From 830 CSS pixels the editor and preview scroll independently.

- **Summary** arranges Discord lines. Click **+ Add line** and choose a field. Under **Line formatting**, change **Line type** to Heading, Text, Divider or Blank. Use **+ Field** to combine values on one line. Filter by activity or outcome. **Preview** approximates formatting, **Markdown** shows the copy text and **Plain text** omits the added styling.
- Use **+ Field** and **+ Text** to mix values and fixed text. The suggested line label or header follows the first field until you edit or clear it. Expand **Formatting** on the second or later part to choose its separator. Use **Before** and **After** for punctuation that disappears with a missing value. Literal text always prints.
- For example, choose **Client name**, change the line label to **Client**, then add **Client Discord mention** with a space separator, `(` before and `)` after. Switch the live example to **Name only** to check that the parentheses disappear.
- **Sheet** edits spreadsheet columns. Use **+ Field** to combine values in one cell. For example, item name, client and status joined by a comma produce `Striking, Success` when the client is missing. Combined cells are text.
- Select a row name or **Edit** to open its dialog. **Apply** adds the row edits to the draft. Cancel or Escape discards the row edits. Checkboxes show or hide rows. Drag the six dots or use the arrows to reorder rows and combined fields. **Undo** reverses up to 50 edits per draft, including **Reset layout**. Choose **Crafting** to return to the order. Changing the selected layout reformats the submitted order or saved batch without copying it again.

## Spreadsheet output and templates

After generating, select **Sheet row** to preview labeled values. **Copy sheet row** copies one tab-separated data row. **Copy with headers** adds a header row above it. Paste into the first destination cell in Excel or Google Sheets.

The default columns are:
Activity, Date, Character, Description, Status, Level, DC Mod (rarity, etc.), DC, Assured?, Roll Result, Client.

### Customize columns

In **Designer**, choose **Sheet** to show or hide values, rename headers and reorder columns. **Add blank column** inserts an empty cell that can be moved or removed. Blank cells also have empty copied headers. **Reset layout** restores the original arrangement.

Discord roll link, Cost (after reduction), Crafting fee, and Total charged start hidden. Money values have no `gp` suffix; fee and total charged stay blank when the fee option is off. **Negative** changes the sign of a selected numeric sheet value without changing the crafting summary.

### Named templates

**Global** holds this browser’s Crafting templates, including existing guest layouts. Anyone using this browser profile can access them. **Character** appears when you load or save a character. Use the **Library** dropdown in Designer to switch without losing your draft. Each library holds up to ten templates per output, including Default. Default can be edited and reset, and cannot be deleted.

**New** starts empty. **Duplicate** copies the draft in the current library. **Copy to character** starts an independent character draft from Global. Give the copy a unique name and save it. Later changes to the original leave the copy intact.

- **Save template** keeps the active selection and stays in Designer.
- **Save and use** selects the layout in its library and returns to Crafting. When you use a Global template with a loaded character, it applies for this session. Reloading the character restores their own choices.
- **Use once** applies the draft temporarily without saving it, even when the library is full.

New characters inherit independent copies of Global templates and selections. Updating an existing character keeps their saved layouts. Use **Files** to back up individual Global templates.

Character backups include the character’s own templates and active selections. The separate Global library stays in the browser. Older single-layout saves load as Default. Under **Files**, **Export layout** downloads the current layout alone. **Import layout** previews one for review before saving it to the chosen library.

Imported files are validated as data. Text containing tabs/newlines is flattened for sheet cells, and formula-looking text is escaped before copying. Keep older backups if you use older standalone builds. Layouts and backups that need the new formatting use file version 3. Existing version 1 and 2 files remain readable. Older builds may reject newer files.

## Development and equipment updates

Contributors: follow [AGENTS.md](AGENTS.md) and the [project workflow](docs/WORKFLOW.md).
OpenSpec owns requirements and planning; Superpowers supports implementation and
verification. See the [repository map](docs/REPOSITORY-MAP.md),
[latest handoff](NEXT-SESSION.md) and [verification records](docs/verification).

To preview the foldable layout, run `npm run dev` and open the local URL in Chrome. In DevTools, open the device toolbar and choose **Responsive**. Try **410 × 850** for the cover screen, **860 × 850** unfolded, and **829 → 830** to check the exact switch. Add a batch order or generate a summary, then resize without reloading to check that your draft and output stay put. The local preview has separate browser storage from the live site.

### Run locally

```bash
git clone https://github.com/tuhs1985/pf2e-crafting.git
cd pf2e-crafting
npm install
npm run dev
```

Open the address shown by the development server. The generated database is included, so upstream equipment is only needed for rebuilding data.

### Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development app |
| `npm run build` | Build production files |
| `npm run build:standalone` | Create the offline HTML in `dist-single/vX.Y.Z/` |
| `npm run test:standalone` | Check the local file offline in installed Edge |
| `npm run release:prepare` | Prepare versioned notes and eligible downloads locally |
| `npm run preview` | Preview the production build |
| `npm test` | Run calculation, backup, and importer checks |
| `npm run lint` | Run ESLint |
| `npm run deploy` | Build and publish to GitHub Pages |
| `npm run setup:pf2e` | Set up the pinned upstream checkout |
| `npm run check:pf2e` | Check for a stable equipment update without changing files |
| `npm run update:pf2e` | Select the latest stable PF2e release and rebuild equipment data |
| `npm run import:pf2e` | Rebuild data from the pinned PF2e release |

Follow [plain-language update and publishing directions](UPDATING-PF2E.md). See [database details](data/README.md) for the importer and generated files.

### Architecture

React, TypeScript, Vite, and `vite-plugin-pwa` power the app. Equipment comes from the Foundry PF2e Git submodule. The importer creates a compressed database with deduplicated lookup tables, indexed item records, material metadata, and recognized upgrade links. It also generates the handwrap supplement.

Date calculations use local date parsing to avoid timezone shifts. Crafting calculations, sheet layouts, and character backups have dedicated utilities and tests. Match existing patterns, preserve old backups, and verify mobile controls when contributing.

## Known limitations

- Equipment coverage follows Foundry's equipment pack plus the importer supplement; missing items can be entered manually.
- Upgrade links cover clear permanent-item progressions recognized by the importer. Other changes can be handled with Cost Mod.
- Character saves and templates stay in this browser unless exported.
- The builder does not enforce every equipment or crafting restriction.

## License and attribution

[MIT License](LICENSE).

This project uses trademarks and/or copyrights owned by Paizo Inc., used under [Paizo's Community Use Policy](https://paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access this content. This project is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit [paizo.com](https://paizo.com).

Thanks to Paizo for Pathfinder 2e, Foundry VTT PF2e for equipment data, and GitHub Copilot and Codex for development assistance.

[Live app](https://crafting.tuhsrpg.com) · [Report an issue](https://github.com/tuhs1985/pf2e-crafting/issues) · [PF2e Tools Hub](https://tools.tuhsrpg.com)
