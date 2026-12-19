import PopoverHelp from "../PopoverHelp";
import type { CraftingFields } from "../utils/orderForm";
import type { ResolvedCrafting } from "../utils/resolveCrafting";

interface Props {
  fields: CraftingFields;
  crafting: ResolvedCrafting;
  onChange: (patch: Partial<CraftingFields>) => void;
}

export default function CraftingSection({ fields, crafting, onChange }: Props) {
  const {
    clientName, clientDiscordId, startDate, additionalDays, craftingDC, dcAdjustment,
    useAssurance, craftingRoll, naturalRoll, discordRollLink, addCraftingFee, feeOverride,
  } = fields;
  const { craftingInput, autoDC, minimumEstimate, currentOrderCost, automaticFee } = crafting;

  return (
    <fieldset className="form-section">
      <legend>Crafting</legend>
      <div className="form-row client-row">
        <label>Client name <PopoverHelp>Leave both client fields empty for none.</PopoverHelp>
          <input type="text" value={clientName} onChange={e => onChange({ clientName: e.target.value })}
            placeholder="Name" />
        </label>
        <label>Discord ID
          <input type="text" inputMode="numeric" value={clientDiscordId}
            onChange={e => onChange({ clientDiscordId: e.target.value })} placeholder="User ID" />
        </label>
      </div>
      {/* Start Date, Setup Days, Add'l Downtime Days on same line */}
      <div className="form-row crafting-columns">
        <label>
          Start Date
          <input
            type="date"
            id="craft-start-date"
            value={startDate}
            onChange={e => onChange({ startDate: e.target.value })}
          />
        </label>
        <label>
          Setup
          <input
            type="number"
            value={craftingInput.setupDays}
            readOnly
          />
        </label>
        <label>
          Add'l Days
          <input
            type="number"
            min={0}
            value={additionalDays}
            onChange={e => onChange({ additionalDays: e.target.value })}
            placeholder="0"
          />
        </label>
      </div>

      {/* Crafting check values */}
      <div className="form-row crafting-columns">
        <label>
          Crafting DC
          <input
            type="number"
            min={0}
            value={craftingDC === "" ? autoDC : craftingDC}
            onChange={e => onChange({ craftingDC: e.target.value })}
            placeholder="0"
          />
        </label>
        <label>
          DC Adj.
          <input
            type="number"
            aria-label="Custom DC Adjustment"
            value={dcAdjustment}
            onChange={e => onChange({ dcAdjustment: e.target.value })}
            placeholder="0"
          />
        </label>
        <label>
          Roll
          <input
            type="number"
            aria-label="Crafting Roll Value"
            min={0}
            value={useAssurance ? craftingInput.craftingRoll : craftingRoll}
            onChange={e => onChange({ craftingRoll: e.target.value })}
            placeholder="0"
            disabled={useAssurance}
          />
        </label>
      </div>
      <div className="crafting-options-row">
        <label><input type="checkbox" checked={useAssurance}
          onChange={e => onChange({ useAssurance: e.target.checked, naturalRoll: e.target.checked ? "" : naturalRoll })} />
          Assurance
        </label>
        <label><input type="checkbox" checked={addCraftingFee}
          onChange={e => onChange({ addCraftingFee: e.target.checked, feeOverride: e.target.checked ? feeOverride : "" })} />
          Craft fee
        </label>
        <label className="natural-roll-control">Nat
          <select aria-label="Natural d20 roll" value={naturalRoll} disabled={useAssurance}
            onChange={e => onChange({ naturalRoll: e.target.value as CraftingFields["naturalRoll"] })}>
            <option value="">—</option>
            <option value="20">20</option>
            <option value="1">1</option>
          </select>
        </label>
      </div>
      <label>Discord roll link <PopoverHelp>Paste a Discord message link. Leave blank to omit.</PopoverHelp>
        <input type="text" inputMode="url" value={discordRollLink}
          onChange={e => onChange({ discordRollLink: e.target.value })}
          placeholder="https://discord.com/channels/…" />
      </label>
      {minimumEstimate && <p className="minimum-cost-estimate">
        Current cost: {currentOrderCost} gp after {craftingInput.additionalDays} additional {craftingInput.additionalDays === 1 ? "day" : "days"}
        <br />
        Minimum cost: {minimumEstimate.cost} gp - {minimumEstimate.days} additional {minimumEstimate.days === 1 ? "day" : "days"}
      </p>}
      {addCraftingFee && <div className="form-row"><label>Fee (gp)
          <input type="number" min="0" step="any" value={feeOverride}
            placeholder={String(automaticFee)} aria-label="Crafting fee in gp"
            onChange={e => onChange({ feeOverride: e.target.value })} />
        </label></div>}
    </fieldset>
  );
}
