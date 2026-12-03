import { numberRanges } from "./numbers.js";
import "./range-picker.css";

export function RangePicker({ range, onSelect }) {
  return (
    <div className="number-range-picker" role="group" aria-label="数字范围">
      {numberRanges.map((option) => (
        <button
          key={option.min}
          type="button"
          aria-pressed={option === range}
          onClick={() => onSelect(option)}
        >
          {option.min}–{option.max}
        </button>
      ))}
    </div>
  );
}
