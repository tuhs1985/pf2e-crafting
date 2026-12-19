import { useState } from "react";
import { getItemSuggestions, type ItemDbEntry } from "../utils/itemCatalog";
import { itemSelection } from "../utils/resolveItem";
import type { ItemFields } from "../utils/orderForm";

interface Props {
  itemName: string;
  onChange: (patch: Partial<ItemFields>) => void;
}

export default function ItemNameField({ itemName, onChange }: Props) {
  const [itemSuggestions, setItemSuggestions] = useState<ItemDbEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

  function handleItemNameChange(value: string) {
    onChange(itemSelection(itemName, value));
    const matches = getItemSuggestions(value);
    setItemSuggestions(matches);
    setShowSuggestions(matches.length > 0);
    setActiveSuggestionIndex(-1);
  }

  function handleSuggestionClick(item: ItemDbEntry) {
    onChange(itemSelection(itemName, item.name, item));
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
  }

  function handleItemNameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions || itemSuggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestionIndex(i =>
        i < itemSuggestions.length - 1 ? i + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestionIndex(i =>
        i > 0 ? i - 1 : itemSuggestions.length - 1
      );
    } else if (e.key === "Enter" || e.key === "Tab") {
      if (activeSuggestionIndex >= 0 && activeSuggestionIndex < itemSuggestions.length) {
        e.preventDefault();
        handleSuggestionClick(itemSuggestions[activeSuggestionIndex]);
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
    }
  }

  return (
    <label style={{ position: "relative" }}>
      Name
      <input id="item-name"
        type="text"
        value={itemName}
        onChange={e => handleItemNameChange(e.target.value)}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 100)}
        onFocus={() => {
          if (itemSuggestions.length > 0) setShowSuggestions(true);
        }}
        onKeyDown={handleItemNameKeyDown}
        autoComplete="off"
      />
      {showSuggestions && (
        <ul className="autocomplete-suggestions">
          {itemSuggestions.map((item, i) => (
            <li
              key={item.name}
              onMouseDown={() => handleSuggestionClick(item)}
              className={activeSuggestionIndex === i ? "active" : ""}
              style={{
                padding: "0.25rem 0.5rem",
                cursor: "pointer",
                background:
                  activeSuggestionIndex === i ? "#444" : undefined,
                color:
                  activeSuggestionIndex === i ? "#fff" : undefined,
              }}
            >
              {item.name}
            </li>
          ))}
        </ul>
      )}
    </label>
  );
}
