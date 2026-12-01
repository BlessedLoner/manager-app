// src/components/Filters/CountryFilter.jsx
import { useState, useRef, useEffect } from "react";
import Icon from "../ui/Icon";

const FLAGS = {
  GB: "🇬🇧",
  US: "🇺🇸",
  CA: "🇨🇦",
  AU: "🇦🇺",
  ZA: "🇿🇦",
};

const flagFor = (code) => FLAGS[code] || "🌍";

export default function CountryFilter({ countries, value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const selectedCountry =
    countries.find((c) => c.code === value) || countries[0];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`flex h-10 min-w-[170px] items-center justify-between gap-2 rounded-xl border bg-white px-3 text-sm transition ${
          isOpen
            ? "border-plum-500/40 ring-4 ring-plum-500/10"
            : "border-gray-200 hover:border-plum-500/40"
        }`}
      >
        <span className="flex items-center gap-2">
          {selectedCountry.code !== "all" ? (
            <span className="text-base leading-none">
              {flagFor(selectedCountry.code)}
            </span>
          ) : (
            <Icon name="globe" className="h-4 w-4 text-plum-400" />
          )}
          <span className="font-medium text-gray-700">
            {selectedCountry.name}
          </span>
        </span>
        <Icon
          name="chevronDown"
          className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute top-full left-0 z-40 mt-1.5 max-h-72 w-full min-w-[200px] overflow-y-auto rounded-xl border border-plum-100 bg-white p-1 shadow-pop"
        >
          {countries.map((country) => (
            <button
              type="button"
              key={country.code}
              onClick={() => {
                onChange(country.code);
                setIsOpen(false);
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                value === country.code
                  ? "bg-plum-50 font-semibold text-plum-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {country.code !== "all" ? (
                <span className="text-base leading-none">
                  {flagFor(country.code)}
                </span>
              ) : (
                <Icon name="globe" className="h-4 w-4 text-plum-400" />
              )}
              <span>{country.name}</span>
              {value === country.code && (
                <Icon name="check" className="ml-auto h-4 w-4 text-plum-500" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
