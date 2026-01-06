import React, {
  useState,
  useRef,
  useEffect,
  forwardRef,
  useImperativeHandle,
} from "react";
import { X, ChevronDown } from "lucide-react";

const MultiSelectBox = forwardRef(
  (
    {
      options = [],
      optionLabel = "label",
      optionValue = "value",
      onChange,
      selectedData = [],
      selectLabel = "Select options",
      placeholder = "Filter options...",
      label,
      required,
      onClearAll, // 👈 new prop
      selectAllLabel = true,
      onOpenChange, // 👈 callback when dropdown opens/closes
      error, // 👈 error prop for validation
    },
    ref
  ) => {
    const [filter, setFilter] = useState("");
    const [selectAll, setSelectAll] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [selectedOptions, setSelectedOptions] = useState([]);
    const containerRef = useRef(null);

    const handleSelectAllChange = () => {
      const newSelectedOptions = selectAll
        ? []
        : options.map((option) => option[optionValue]);
      setSelectedOptions(newSelectedOptions);
      setSelectAll(!selectAll);
      if (onChange) onChange(newSelectedOptions);
    };

    const handleOptionChange = (value) => {
      if (selectAllLabel) {
        // Multiple selection mode (checkbox behavior)
        const newSelectedOptions = selectedOptions.includes(value)
          ? selectedOptions.filter((option) => option !== value)
          : [...selectedOptions, value];

        setSelectedOptions(newSelectedOptions);
        if (onChange) onChange(newSelectedOptions);
      } else {
        // Single selection mode (radio behavior)
        const newSelectedOptions = [value];
        setSelectedOptions(newSelectedOptions);
        if (onChange) onChange(newSelectedOptions);
        setIsOpen(false); // Close dropdown after selection
      }
    };

    const handleFilterChange = (event) => setFilter(event.target.value);

    const clearFilter = () => {
      setFilter("");
      setIsOpen(false);
    };

    const toggleDropdown = () => {
      setIsOpen((prev) => {
        const newState = !prev;
        if (onOpenChange) {
          onOpenChange(newState);
        }
        return newState;
      });
    };

    const clearAllSelections = () => {
      setSelectedOptions([]);
      setSelectAll(false);
      setFilter("");
      if (onChange) onChange([]);
      if (onClearAll) onClearAll(); // 👈 notify parent
    };

    const filteredOptions = options.filter((option) =>
      option[optionLabel].toLowerCase().includes(filter.toLowerCase())
    );

    const selectedLabels = selectAllLabel
      ? selectedOptions.length > 1
        ? `${selectedOptions.length} items selected`
        : options
            .filter((option) => selectedOptions.includes(option[optionValue]))
            .map((option) => option[optionLabel])
            .join(", ")
      : selectedOptions.length === 1
      ? options
          .filter((option) => selectedOptions.includes(option[optionValue]))
          .map((option) => option[optionLabel])
          .join("")
      : "";

    useEffect(() => {
      if (JSON.stringify(selectedData) !== JSON.stringify(selectedOptions)) {
        setSelectedOptions(selectedData);
        if (selectAllLabel) {
          setSelectAll(selectedData.length === options.length);
        }
      }
    }, [selectedData, options, selectAllLabel]);

    useEffect(() => {
      const handleClickOutside = (event) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(event.target)
        ) {
          setIsOpen(false);
          if (onOpenChange) {
            onOpenChange(false);
          }
        }
      };

      const handleEscPress = (event) => {
        if (event.key === "Escape") {
          setIsOpen(false);
          if (onOpenChange) {
            onOpenChange(false);
          }
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscPress);

      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        document.removeEventListener("keydown", handleEscPress);
      };
    }, []);

    // 👇 expose clearAll to parent via ref
    useImperativeHandle(ref, () => ({
      clearAll: () => {
        setSelectedOptions([]);
        setSelectAll(false);
        setFilter("");
        if (onChange) onChange([]);
      },
    }));

    return (
      <>
        <div className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-[8px]">
          {label} {required && <span className="!text-red-500">*</span>}
        </div>
        <div
          ref={containerRef}
          className={`relative rounded-lg bg-white dark:bg-gray-800 mt-1 ${
            isOpen ? "rounded-b-none" : ""
          } w-full font-sans`}
        >
          <button
            type="button"
            onClick={toggleDropdown}
            className={`w-full text-left px-3 py-[8px] bg-white dark:bg-gray-800 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 flex items-center justify-between ${
              error
                ? "border-red-500 focus:border-primary focus-within:ring-2 focus-within:ring-red-200 focus-within:border-primary focus:ring-2 focus:ring-red-200  "
                : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 focus:border-primary hover:border-gray-400 dark:hover:border-gray-600"
            }`}
          >
            <span
              className={`truncate  text-sm  ${
                selectedLabels
                  ? "text-black dark:text-white"
                  : "text-gray-400 dark:text-gray-400"
              }`}
            >
              {selectedLabels || selectLabel}
            </span>
            <ChevronDown
              className="w-3.5 h-3.5 text-gray-500 dark:text-gray-300"
              aria-hidden="true"
            />
          </button>

          {isOpen && (
            <div className="absolute top-full left-0 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg rounded-t-none shadow-lg z-50">
              <div className="flex items-center p-0 border-b border-gray-300 dark:border-gray-700">
                <input
                  type="text"
                  className=" w-full p-2 border-none text-sm rounded focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-transparent dark:text-white"
                  placeholder={placeholder}
                  value={filter}
                  onChange={handleFilterChange}
                />
                {filter && (
                  <button
                    type="button"
                    onClick={clearFilter}
                    className="ml-2 p-1 text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {selectAllLabel && (
                <div className="flex items-center justify-between p-2 border-b border-gray-300">
                  <label className="flex items-center cursor-pointer font-semibold text-sm">
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={handleSelectAllChange}
                      className="mr-2 h-4 w-4"
                    />
                    Select All
                  </label>
                  <button
                    type="button"
                    onClick={clearAllSelections}
                    className="text-gray-500 hover:text-gray-700 font-semibold text-sm"
                  >
                    Clear All
                  </button>
                </div>
              )}

              <div className="max-h-48 overflow-y-auto mb-4">
                {filteredOptions.map((option) => (
                  <div
                    key={option[optionValue]}
                    className={`flex items-center mb-1 p-2 cursor-pointer text-sm ${
                      selectedOptions.includes(option[optionValue])
                        ? "bg-slate-100 dark:bg-gray-700 text-black dark:text-white"
                        : "hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                    }`}
                  >
                    <label className="flex items-center w-full cursor-pointer">
                      <input
                        type={selectAllLabel ? "checkbox" : "radio"}
                        name={selectAllLabel ? undefined : "radio-options"}
                        checked={selectedOptions.includes(option[optionValue])}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleOptionChange(option[optionValue]);
                        }}
                        className="mr-2 h-4 w-4"
                      />
                      {option[optionLabel]}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </>
    );
  }
);

export default MultiSelectBox;
