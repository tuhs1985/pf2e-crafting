import CharacterSaves from "../CharacterSaves";
import type { CharacterFields } from "../utils/orderForm";
import type { CharacterProfile, SheetTemplate } from "../utils/characterProfiles";
import type { SheetLayout } from "../utils/sheetLayout";

interface Props {
  summarySettings: Pick<CharacterProfile,"summaryTemplates"|"activeSummaryTemplate">;
  fields: CharacterFields;
  onChange: (patch: Partial<CharacterFields>) => void;
  sheetLayout: SheetLayout;
  sheetTemplates: SheetTemplate[];
  activeSheetTemplate: string;
  onSave: (profile: CharacterProfile) => void;
  onLoad: (profile: CharacterProfile) => void;
  batchActive: boolean;
  orderCount: number;
  batchNotice: string;
  startBatch: () => void;
  clearBatch: () => void;
}

export default function CharacterSection({
  summarySettings, fields, onChange, sheetLayout, sheetTemplates, activeSheetTemplate, onSave, onLoad,
  batchActive, orderCount, batchNotice, startBatch, clearBatch,
}: Props) {
  const { character, characterLevel, proficiency } = fields;
  const locked = batchActive && orderCount > 0;

  function loadProfile(profile: CharacterProfile) {
    onChange({
      character: profile.name,
      characterLevel: String(profile.level),
      proficiency: profile.proficiency,
    });
    onLoad(profile);
  }

  return (
    <fieldset className="form-section">
      <legend>Character</legend>
      <label>
        Name
        <input
          type="text"
          value={character}
          readOnly={locked}
          onChange={e => onChange({ character: e.target.value })}
          placeholder="Bob the Barbarian"
        />
      </label>

      <CharacterSaves summarySettings={summarySettings}
        name={character} level={characterLevel} proficiency={proficiency}
        sheetLayout={sheetLayout} sheetTemplates={sheetTemplates} activeSheetTemplate={activeSheetTemplate}
        loadDisabled={locked} onSave={onSave} onLoad={loadProfile}
      />

      <div className="form-row">
        <label>
          Level
          <input
            type="number"
            min={1}
            value={characterLevel}
            readOnly={locked}
            onChange={e => onChange({ characterLevel: e.target.value })}
            placeholder="1"
          />
        </label>
        <label>
          Proficiency Rank
          <select
            value={proficiency}
            disabled={locked}
            onChange={e => onChange({ proficiency: e.target.value as CharacterFields["proficiency"] })}
          >
            <option value="trained">Trained</option>
            <option value="expert">Expert</option>
            <option value="master">Master</option>
            <option value="legendary">Legendary</option>
          </select>
        </label>
      </div>

      <div className="batch-toolbar">
        {batchActive ? <>
          <button type="button" onClick={clearBatch}>Clear batch</button>
          <span>Batch: {orderCount} {orderCount === 1 ? "order" : "orders"}</span>
        </> : <button type="button" onClick={startBatch}>Start batch</button>}
      </div>
      {batchNotice && <p className="batch-notice" role="status">{batchNotice}</p>}
    </fieldset>
  );
}
