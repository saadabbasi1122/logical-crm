import React, { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";

const CustomSelect = ({
  name,
  label,
  options = [],
  valueProp,
  labelProp,
  labelProp2,
  alternatelabelProp,
  convertor,
  disabled,
  onChange,
  errors = {},
  value,
  nullOption,
  required = "",
  onFocus,
  onClick,
  className = "",
  defaultOption = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedValue, setSelectedValue] = useState(value ?? "");
  const dropdownRef = useRef(null);

  useEffect(() => {
    setSelectedValue(value ?? "");
  }, [value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (optionValue) => {
    let finalValue = optionValue;
    if (convertor) {
      finalValue = convertor(finalValue);
    }

    setSelectedValue(optionValue);
    setIsOpen(false);

    if (onChange) {
      onChange(finalValue);
    }
  };

  const getDisplayLabel = () => {
    if (!selectedValue) {
      return defaultOption || `Select ${label}`;
    }

    const selectedOption = options.find(
      (opt) => opt[valueProp] === selectedValue
    );

    if (!selectedOption) return defaultOption || `Select ${label}`;

    const optionLabel =
      selectedOption[labelProp] ||
      selectedOption[alternatelabelProp] ||
      selectedValue;
    const extraLabel = labelProp2
      ? ` | ${selectedOption[labelProp2] ?? ""}`
      : "";

    return optionLabel + extraLabel;
  };

  const hasError = errors?.[name];

  return (
    <div className="mb-0" ref={dropdownRef}>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
        >
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => {
            if (!disabled) {
              setIsOpen(!isOpen);
              onClick?.();
            }
          }}
          onFocus={onFocus}
          disabled={disabled}
          className={`w-full h-[42px] px-3 py-0 border text-sm rounded-md focus:ring-2 transition-all duration-200 flex items-center justify-between cursor-pointer text-left
            ${
              hasError
                ? "border-red-500 focus:ring-red-200"
                : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 focus:border-primary hover:border-gray-400"
            }
            ${
              disabled
                ? "bg-gray-100 cursor-not-allowed opacity-60"
                : "bg-white hover:bg-gray-50"
            }
            dark:bg-gray-800 dark:text-white ${className}`}
        >
          <span
            className={
              selectedValue ? "text-gray-900 dark:text-white" : "text-gray-500"
            }
          >
            {getDisplayLabel()}
          </span>
          <ChevronDown
            size={16}
            className={`transition-transform duration-200 text-gray-500 ${
              isOpen ? "transform rotate-180" : ""
            }`}
          />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md shadow-lg max-h-40 overflow-auto">
            {nullOption !== "No" && (
              <div
                onClick={() => handleSelect("")}
                className="px-3 py-2 text-sm cursor-pointer hover:bg-primary/10 transition-colors duration-150 text-gray-700 dark:text-gray-300"
              >
                {defaultOption || label}
              </div>
            )}

            {options.map((option) => {
              const optionValue = option[valueProp];
              const optionLabel =
                option[labelProp] || option[alternatelabelProp] || optionValue;
              const extraLabel = labelProp2
                ? ` | ${option[labelProp2] ?? ""}`
                : "";
              const isSelected = optionValue === selectedValue;

              return (
                <div
                  key={optionValue}
                  onClick={() => handleSelect(optionValue)}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors duration-150 ${
                    isSelected
                      ? "bg-primary text-white font-medium"
                      : "text-gray-700 dark:text-gray-300 hover:bg-primary/10"
                  }`}
                >
                  {optionLabel + extraLabel}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {hasError && <p className="text-sm mt-1 text-red-600">{errors[name]}</p>}
    </div>
  );
};

export default CustomSelect;
