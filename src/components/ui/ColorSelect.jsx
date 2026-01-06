import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

const ColorSelect = ({
  name,
  label,
  options = [],
  value,
  onChange,
  errors = {},
  disabled,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [customColor, setCustomColor] = useState("");
  const [rgbValues, setRgbValues] = useState({ r: 0, g: 0, b: 0 });
  const dropdownRef = useRef(null);
  const colorPickerRef = useRef(null);
  const buttonRef = useRef(null);
  const containerRef = useRef(null);
  const hiddenColorInputRef = useRef(null);
  const [dropdownPosition, setDropdownPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
  });

  // Convert hex to RGB
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 };
  };

  // Convert RGB to hex
  const rgbToHex = (r, g, b) => {
    return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
  };

  // Initialize RGB values when value changes (but don't override customColor if picker is open)
  useEffect(() => {
    if (value && !showColorPicker) {
      const isCustomColor = !options.some((opt) => opt.value === value);
      if (isCustomColor || options.length === 0) {
        // For custom colors or when no options exist, initialize RGB values
        const rgb = hexToRgb(value);
        setRgbValues(rgb);
        setCustomColor(value);
      } else {
        // Reset custom color state when selecting from options
        setCustomColor("");
      }
    } else if (!value && !showColorPicker) {
      // Reset custom color state when value is cleared
      setCustomColor("");
    }
  }, [value, options, showColorPicker]);

  // Calculate dropdown position
  useEffect(() => {
    const updatePosition = () => {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        // Use getBoundingClientRect for fixed positioning (viewport coordinates)
        setDropdownPosition({
          top: rect.bottom + 4, // 4px gap below button
          left: rect.left,
          width: rect.width,
        });
      }
    };

    if (isOpen || showColorPicker) {
      // Initial position calculation
      updatePosition();

      // Update position on scroll (capture phase to catch modal scroll)
      window.addEventListener("scroll", updatePosition, true);
      window.addEventListener("resize", updatePosition);

      return () => {
        window.removeEventListener("scroll", updatePosition, true);
        window.removeEventListener("resize", updatePosition);
      };
    }
  }, [isOpen, showColorPicker]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Only handle if color picker is open
      if (!isOpen && !showColorPicker) {
        return;
      }

      // Check if click is inside any part of the color select component
      const clickedDropdown = dropdownRef.current?.contains(event.target);
      const clickedColorPicker = colorPickerRef.current?.contains(event.target);
      const clickedButton = buttonRef.current?.contains(event.target);
      const clickedContainer = containerRef.current?.contains(event.target);

      // Also check if click is on the hidden color input (which opens native picker)
      const clickedHiddenInput = hiddenColorInputRef.current === event.target;

      // Only close if click is outside all color select elements
      if (
        !clickedDropdown &&
        !clickedColorPicker &&
        !clickedButton &&
        !clickedContainer &&
        !clickedHiddenInput
      ) {
        // Close the color picker
        setIsOpen(false);
        setShowColorPicker(false);

        // IMPORTANT: Stop event propagation to prevent modal from closing
        // This prevents the click from reaching the Dialog's onClose handler
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
    };

    if (isOpen || showColorPicker) {
      // Use capture phase to catch clicks before they bubble to modal
      // This ensures we handle the event before the Dialog component does
      document.addEventListener("mousedown", handleClickOutside, true);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside, true);
    };
  }, [isOpen, showColorPicker]);

  const handleSelect = (optionValue) => {
    setIsOpen(false);
    if (onChange) {
      onChange(optionValue);
    }
    setShowCustomInput(false);
    setCustomColor("");
  };

  const handleCustomColor = () => {
    // Always sync customColor with current value when opening picker
    if (value) {
      // Use current value as starting point
      setCustomColor(value);
      setRgbValues(hexToRgb(value));
    } else {
      // No value set, use default
      setCustomColor("#3b82f6");
      setRgbValues(hexToRgb("#3b82f6"));
    }
    setShowCustomInput(true);
    setShowColorPicker(true);
    setIsOpen(false);
  };

  const handleCustomColorChange = (e) => {
    const colorValue = e.target.value;
    setCustomColor(colorValue);
    setRgbValues(hexToRgb(colorValue));
    if (onChange && colorValue) {
      onChange(colorValue);
    }
  };

  const handleRgbChange = (channel, value) => {
    const numValue = parseInt(value) || 0;
    const clampedValue = Math.max(0, Math.min(255, numValue));
    const newRgb = { ...rgbValues, [channel]: clampedValue };
    setRgbValues(newRgb);
    const hexValue = rgbToHex(newRgb.r, newRgb.g, newRgb.b);
    setCustomColor(hexValue);
    if (onChange) {
      onChange(hexValue);
    }
  };

  const getDisplayLabel = () => {
    if (!value) {
      return `Select ${label}`;
    }

    // Always show the hex code for the selected color
    return value;
  };

  const getSelectedColorValue = () => {
    if (!value) return null;
    // Always return the value (whether from options or custom)
    return value;
  };

  const hasError = errors?.[name];
  const selectedColorValue = getSelectedColorValue();

  return (
    <div className="mb-0" ref={containerRef}>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
        >
          {label}
        </label>
      )}

      <div className="relative ">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => {
            if (!disabled) {
              // If no options, directly open color picker
              if (options.length === 0) {
                if (showColorPicker) {
                  setShowColorPicker(false);
                } else {
                  handleCustomColor();
                }
              } else {
                setIsOpen(!isOpen);
              }
            }
          }}
          disabled={disabled}
          className={`w-full  h-[42px] px-3 py-0 border text-sm rounded-md focus:ring-2 transition-all duration-200 flex items-center justify-between cursor-pointer text-left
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
          <div className="flex items-center gap-2 flex-1">
            {selectedColorValue && (
              <div
                className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600 flex-shrink-0"
                style={{ backgroundColor: selectedColorValue }}
              />
            )}
            {getDisplayLabel() && (
              <span
                className={
                  value ? "text-gray-900 dark:text-white" : "text-gray-500"
                }
              >
                {getDisplayLabel()}
              </span>
            )}
            {!value && <span className="text-gray-500">Select {label}</span>}
          </div>
          <div className="flex items-center gap-2">
            {/* {selectedColorValue && (
              <div
                className="w-6 h-6 rounded-full border-2 border-gray-300 dark:border-gray-600 flex-shrink-0"
                style={{ backgroundColor: selectedColorValue }}
              />
            )} */}
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 text-gray-500 flex-shrink-0 ${
                isOpen || showColorPicker ? "transform rotate-180" : ""
              }`}
            />
          </div>
        </button>

        {/* Dropdown Menu - Rendered via Portal */}
        {isOpen &&
          !showColorPicker &&
          typeof window !== "undefined" &&
          createPortal(
            <div
              ref={dropdownRef}
              className="fixed z-[9999] max-w-[200px] bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md shadow-lg max-h-40 overflow-auto"
              style={{
                top: `${dropdownPosition.top}px`,
                left: `${dropdownPosition.left}px`,
                width: `${dropdownPosition.width}px`,
              }}
            >
              {options.map((option) => {
                const isSelected = option.value === value;

                return (
                  <div
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    className={`px-3 py-2 text-sm cursor-pointer transition-colors duration-150 flex items-center gap-2 ${
                      isSelected
                        ? "bg-primary text-white font-medium"
                        : "text-gray-700 dark:text-gray-300 hover:bg-primary/10"
                    }`}
                  >
                    <div
                      className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600 flex-shrink-0"
                      style={{ backgroundColor: option.value }}
                    />
                    <span>{option.name}</span>
                  </div>
                );
              })}
              <div
                onClick={handleCustomColor}
                className="px-3 py-2 text-sm cursor-pointer transition-colors duration-150 text-gray-700 dark:text-gray-300 hover:bg-primary/10 border-t border-gray-200 dark:border-gray-700 mt-1"
              >
                + Custom Color
              </div>
            </div>,
            document.body
          )}

        {/* Color Picker Dropdown - Rendered via Portal */}
        {showColorPicker &&
          typeof window !== "undefined" &&
          createPortal(
            <div
              ref={colorPickerRef}
              className="fixed z-[9999] max-w-[230px] bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md shadow-lg p-4"
              style={{
                top: `${dropdownPosition.top}px`,
                left: `${dropdownPosition.left}px`,
                width: `${dropdownPosition.width}px`,
              }}
            >
              <div className="space-y-4">
                {/* Color Preview - Clickable */}
                <div className="flex items-center justify-center relative">
                  <div
                    className="w-full h-20 rounded-lg border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
                    style={{
                      backgroundColor:
                        customColor || selectedColorValue || "#000000",
                    }}
                    onClick={() => {
                      // Trigger the hidden color input to open native color picker
                      if (hiddenColorInputRef.current) {
                        hiddenColorInputRef.current.click();
                      }
                    }}
                    title="Click to pick color"
                  />
                  <input
                    ref={hiddenColorInputRef}
                    type="color"
                    value={customColor || selectedColorValue || "#000000"}
                    onChange={handleCustomColorChange}
                    className="absolute opacity-0 w-0 h-0 pointer-events-none"
                    style={{ position: "absolute", visibility: "hidden" }}
                  />
                </div>

                {/* RGB Inputs */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      R
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={rgbValues.r}
                      onChange={(e) => handleRgbChange("r", e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-700 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      G
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={rgbValues.g}
                      onChange={(e) => handleRgbChange("g", e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-700 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      B
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={rgbValues.b}
                      onChange={(e) => handleRgbChange("b", e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-700 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                </div>

                {/* Hex Input */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Hex
                  </label>
                  <input
                    type="text"
                    value={customColor || selectedColorValue || "#000000"}
                    onChange={(e) => {
                      const hexValue = e.target.value;
                      if (/^#[0-9A-Fa-f]{0,6}$/.test(hexValue)) {
                        setCustomColor(hexValue);
                        if (hexValue.length === 7) {
                          setRgbValues(hexToRgb(hexValue));
                          if (onChange) {
                            onChange(hexValue);
                          }
                        }
                      }
                    }}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-700 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white font-mono"
                  />
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>

      {hasError && <p className="text-sm mt-1 text-red-600">{errors[name]}</p>}
    </div>
  );
};

export default ColorSelect;
