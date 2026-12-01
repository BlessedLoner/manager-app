// src/components/Filters/DateRangeFilter.jsx
import { useState, useRef, useEffect } from "react";
import Icon from "../ui/Icon";

// allowCustom: the custom range only calls onChange("custom"); keep it off
// unless the caller (and its API) can handle that value.
export default function DateRangeFilter({
  value,
  onChange,
  options,
  allowCustom = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const dropdownRef = useRef(null);

  const selectedOption =
    options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleCustomApply = () => {
    if (customStart && customEnd) {
      // For custom range, we might need to handle differently
      // This is a placeholder - you can expand as needed
      onChange("custom");
      setIsOpen(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`flex h-10 min-w-[160px] items-center justify-between gap-2 rounded-xl border bg-white px-3 text-sm transition ${
          isOpen
            ? "border-plum-500/40 ring-4 ring-plum-500/10"
            : "border-gray-200 hover:border-plum-500/40"
        }`}
      >
        <span className="flex items-center gap-2">
          <Icon name="calendar" className="h-4 w-4 text-plum-400" />
          <span className="font-medium text-gray-700">
            {selectedOption.label}
          </span>
        </span>
        <Icon
          name="chevronDown"
          className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 z-40 mt-1.5 w-64 rounded-xl border border-plum-100 bg-white p-1 shadow-pop">
          {options.map((option) => (
            <button
              type="button"
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setShowCustom(false);
                setIsOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                value === option.value && !showCustom
                  ? "bg-plum-50 font-semibold text-plum-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {option.label}
              {value === option.value && !showCustom && (
                <Icon name="check" className="h-4 w-4 text-plum-500" />
              )}
            </button>
          ))}

          {allowCustom && (
            <>
              <div className="my-1 border-t border-plum-100"></div>

              <button
                type="button"
                onClick={() => setShowCustom(!showCustom)}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
              >
                Custom Range
              </button>

              {showCustom && (
                <div className="space-y-2 border-t border-plum-100 p-2">
                  <div>
                    <label className="field-label">Start Date</label>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="input h-9"
                    />
                  </div>
                  <div>
                    <label className="field-label">End Date</label>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="input h-9"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCustomApply}
                    disabled={!customStart || !customEnd}
                    className="btn btn-primary btn-sm w-full"
                  >
                    Apply Range
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
