import { useState } from "react";
import PopoverHelp from "../PopoverHelp";
import { getRaritySuggestions } from "../utils/itemCatalog";
import type { ItemFields } from "../utils/orderForm";
import type { ResolvedItem } from "../utils/resolveItem";
import ItemNameField from "./ItemNameField";
import ItemCustomization from "./ItemCustomization";

interface Props {
  fields: ItemFields;
  item: ResolvedItem;
  onChange: (patch: Partial<ItemFields>) => void;
}

export default function ItemSection({ fields, item, onChange }: Props) {
  const { itemName, itemLevel, itemCategory, itemBulk, costModifier, quantity, hasFormula, formulaOption } = fields;
  const { effectiveLevel, effectiveCost, effectiveRarity, matchedItem, customized, maxBatch, ammunitionPackSize } = item;
  const [raritySuggestions, setRaritySuggestions] = useState<string[]>([]);
  const [showRaritySuggestions, setShowRaritySuggestions] = useState(false);

  function handleRarityChange(val: string) {
    onChange({ itemRarity: val });
    const suggestions = getRaritySuggestions(val);
    setRaritySuggestions(suggestions);
    setShowRaritySuggestions(!!val && suggestions.length > 0);
  }

  function handleRaritySuggestionClick(rarity: string) {
    onChange({ itemRarity: rarity });
    setShowRaritySuggestions(false);
  }

  return (
    <fieldset className="form-section">
      <legend>Item</legend>
      <div className="form-row">
        <ItemNameField itemName={itemName} onChange={onChange} />
        <label>
          Level
          <input
            type="number"
            min={0}
            max={25}
            value={effectiveLevel}
            readOnly={customized}
            onChange={e => {
              const value = e.target.value;
              onChange({ itemLevel: value === "" ? "" : String(Math.max(0, Math.min(Number(value), 25))) });
            }}
            onBlur={() => {
              if (itemLevel === "" || Number(itemLevel) < 0) onChange({ itemLevel: "0" });
            }}
            placeholder="0"
          />
        </label>
      </div>
      <ItemCustomization fields={fields} item={item} onChange={onChange} />
      <div className="form-row">
        <label style={{ position: "relative" }}>
          Rarity
          <input
            type="text"
            value={effectiveRarity}
            readOnly={customized}
            onChange={e => handleRarityChange(e.target.value)}
            onFocus={e => {
              if (customized) return;
              const suggestions = getRaritySuggestions(e.target.value);
              setRaritySuggestions(suggestions);
              setShowRaritySuggestions(true);
            }}
            onBlur={() => setTimeout(() => setShowRaritySuggestions(false), 120)}
            autoComplete="off"
          />
          {showRaritySuggestions && (
            <ul className="autocomplete-suggestions">
              {raritySuggestions.map(rarity => (
                <li
                  key={rarity}
                  onMouseDown={() => handleRaritySuggestionClick(rarity)}
                  style={{
                    padding: "0.25rem 0.5rem",
                    cursor: "pointer",
                    textTransform: "capitalize",
                  }}
                >
                  {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                </li>
              ))}
            </ul>
          )}
        </label>
        <label>
          Category
          <input
            type="text"
            value={itemCategory}
            onChange={e => onChange({
              itemCategory: e.target.value,
              ...(!matchedItem && { useMaterial: false, useMagic: false }),
            })}
          />
        </label>
        <label>
          Bulk
          <input
            type="text"
            value={itemBulk}
            onChange={e => onChange({ itemBulk: e.target.value })}
          />
        </label>
      </div>
      <div className="form-row">
        <label>
          <span className="field-heading">{ammunitionPackSize > 1 ? `Cost / ${ammunitionPackSize}` : "Cost"} {" "}
            <PopoverHelp>
              {ammunitionPackSize > 1 ? "Base cost in gold pieces, per pack." : "Base cost in gold pieces, per item."}
            </PopoverHelp>
          </span>
          <input
            type="number"
            min={0}
            step={0.01}
            value={effectiveCost}
            readOnly={customized}
            onChange={e => onChange({ itemCost: e.target.value })}
            placeholder="0"
          />
        </label>
        <label>
          <span className="field-heading">Cost Mod{" "}
            <PopoverHelp>
              Adjust each {ammunitionPackSize > 1 ? "pack's" : "item's"} cost. Try -25+10 or -20%. Details are in Instructions.
            </PopoverHelp>
          </span>
          <input
            type="text"
            value={costModifier}
            onChange={e => onChange({ costModifier: e.target.value })}
            placeholder="-20% or -25+10"
          />
        </label>
        <label>
          {ammunitionPackSize > 1 ? "Packs" : "Qty"}
          <input
            type="number"
            min={1}
            max={maxBatch}
            value={quantity}
            onChange={e =>
              onChange({ quantity: Math.max(1, Math.min(Number(e.target.value), maxBatch)) })
            }
          />
        </label>
      </div>

      {/* Formula Checkbox and Options */}
      <label className="formula-checkbox">
        <input
          type="checkbox"
          checked={hasFormula}
          onChange={e => onChange({ hasFormula: e.target.checked, formulaOption: e.target.checked ? "" : "work" })}
        />
        I own the formula
      </label>
      {!hasFormula && (
        <div>
          <label>
            <input
              type="radio"
              name="formulaOption"
              value="buy"
              checked={formulaOption === "buy"}
              onChange={() => onChange({ formulaOption: "buy" })}
            />
            Buy formula (add price to cost)
          </label>
          <label>
            <input
              type="radio"
              name="formulaOption"
              value="work"
              checked={formulaOption === "work"}
              onChange={() => onChange({ formulaOption: "work" })}
            />
            Work extra day (add 1 setup day)
          </label>
        </div>
      )}
    </fieldset>
  );
}
