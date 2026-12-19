import PopoverHelp from "../PopoverHelp";
import { materialRows, materialLabel, gradeLabels, findMaterial } from "../utils/materials";
import type { ItemFields } from "../utils/orderForm";
import type { ResolvedItem } from "../utils/resolveItem";

interface Props {
  fields: ItemFields;
  item: ResolvedItem;
  onChange: (patch: Partial<ItemFields>) => void;
}

export default function ItemCustomization({ fields, item, onChange }: Props) {
  const { upgradeChoice, runeTransfer, magicIndex, selectedMaterial, selectedGrade } = fields;
  const {
    matchedItem, kind, showMaterialOption, magicKind, magicOptions, magicEnabled,
    materialEnabled, availableMaterials, availableGrades, upgradeOptions, upgradeEnabled, upgradeCost,
  } = item;

  function toggleMaterial(enabled: boolean) {
    if (!enabled || !kind) {
      onChange({ useMaterial: false });
      return;
    }
    const initial = findMaterial(kind, matchedItem?.materialType ?? "silver", matchedItem?.materialGrade ?? "low")
      ?? materialRows.find(row => row.kind === kind)!;
    onChange({
      useMaterial: true, useUpgrade: false, useMagic: false,
      selectedMaterial: initial.material, selectedGrade: initial.grade,
    });
  }

  function changeMaterial(material: string) {
    const grades = materialRows.filter(row => row.kind === kind && row.material === material);
    onChange({
      selectedMaterial: material,
      selectedGrade: grades.some(row => row.grade === selectedGrade) ? selectedGrade : grades[0].grade,
    });
  }

  return (
    <>
      {(upgradeOptions.length > 0 || matchedItem?.isRune) && <div className="rune-options-row">
        <div>
          {upgradeOptions.length > 0 && <label>
            <input type="checkbox" checked={upgradeEnabled}
              onChange={e => onChange({ useUpgrade: e.target.checked, runeTransfer: "", upgradeChoice: 0 })} />
            Upgrade <PopoverHelp>Choose the version you own; craft the price difference.</PopoverHelp>
          </label>}
          {upgradeEnabled && upgradeCost !== null &&
            <span className="upgrade-price">Upgrade crafting price: {upgradeCost.toLocaleString()} gp</span>}
        </div>
        {matchedItem?.isRune && <label className="rune-transfer-select">Transfer
          <select aria-label="Rune transfer destination" value={upgradeEnabled ? "" : runeTransfer}
            disabled={upgradeEnabled}
            onChange={e => onChange({ runeTransfer: e.target.value as ItemFields["runeTransfer"], useUpgrade: false })}>
            <option value="">No transfer</option>
            <option value="item">To {matchedItem.runeTarget}</option>
            <option value="runestone">To runestone</option>
          </select>
        </label>}
      </div>}

      {(magicKind || showMaterialOption) && <div className="item-options-row">
        {magicKind && <label>
          <input type="checkbox" checked={magicEnabled}
            onChange={e => onChange(e.target.checked
              ? { useMagic: true, useUpgrade: false, useMaterial: false, magicIndex: 0 }
              : { useMagic: false, useUpgrade: false })} />
          Magic {magicKind}{" "}
          <PopoverHelp>
            Choose a magic enhancement. Its listed price, level, and DC replace the base values.
          </PopoverHelp>
        </label>}
        {showMaterialOption && <label>
          <input type="checkbox" checked={materialEnabled} disabled={!kind}
            onChange={e => toggleMaterial(e.target.checked)} />
          Precious Mats.{" "}
          <PopoverHelp>
            Choose a material and grade to update cost, level, rarity, and DC.
          </PopoverHelp>
        </label>}
      </div>}
      {upgradeEnabled && <div className="form-row">
        <select aria-label="Version to upgrade from" value={upgradeChoice}
          onChange={e => onChange({ upgradeChoice: Number(e.target.value) })}>
          {upgradeOptions.map((option, index) =>
            <option key={option.name} value={index}>{option.name} - saves {option.cost.toLocaleString()} gp</option>)}
        </select>
      </div>}
      {magicEnabled && <div className="form-row">
        <label>Magic enhancement
          <select value={magicIndex} onChange={e => onChange({ magicIndex: Number(e.target.value), useUpgrade: false })}>
            {magicOptions.map((option, index) => <option key={option.label} value={index}>
              {option.label} — {option.price.toLocaleString()} gp
            </option>)}
          </select>
        </label>
      </div>}
      {materialEnabled && (
        <div className="form-row">
          <label>Material
            <select value={selectedMaterial} onChange={e => changeMaterial(e.target.value)}>
              {availableMaterials.map(material => <option key={material} value={material}>{materialLabel(material)}</option>)}
            </select>
          </label>
          <label>Grade
            <select value={selectedGrade} onChange={e => onChange({ selectedGrade: e.target.value })}>
              {availableGrades.map(row => <option key={row.grade} value={row.grade}>{gradeLabels[row.grade]}</option>)}
            </select>
          </label>
        </div>
      )}
    </>
  );
}
