import React, { useState } from "react";

const JsonFormatter = ({
  label,
  name,
  placeholder = "Enter JSON value",
  value,
  onChange,
  errors = {},
  required = false,
  disabled,
  rows = 8,
  ...props
}) => {
  const [jsonError, setJsonError] = useState("");

  const formatJSON = () => {
    try {
      if (!value || value.trim() === "") {
        setJsonError("JSON value cannot be empty");
        return;
      }

      // Parse the JSON string
      const parsed = JSON.parse(value);

      // Format it with proper indentation
      const formatted = JSON.stringify(parsed, null, 2);

      // Update the value through onChange
      const syntheticEvent = {
        target: {
          name: name,
          value: formatted,
        },
      };
      onChange(syntheticEvent);
      setJsonError("");
    } catch (error) {
      setJsonError(`Invalid JSON: ${error.message}`);
    }
  };

  const handleChange = (e) => {
    const newValue = e.target.value;

    // Clear error when user starts typing
    if (jsonError) {
      setJsonError("");
    }

    // Validate JSON on change (optional - can be removed if too strict)
    if (newValue.trim() !== "") {
      try {
        JSON.parse(newValue);
        setJsonError("");
      } catch (error) {
        // Don't set error on every keystroke, only show on blur or format attempt
      }
    }

    onChange(e);
  };

  const hasError = errors[name] || jsonError;

  return (
    <div className="w-full">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <div className="mt-1 relative">
        <textarea
          name={name}
          id={name}
          value={value}
          onChange={handleChange}
          disabled={disabled}
          rows={rows}
          placeholder={placeholder}
          className={`w-full px-3 py-2 pr-24 border text-sm font-mono ${
            disabled ? "bg-gray-200" : ""
          } ${
            hasError
              ? "border-red-500 focus:ring-red-200"
              : "border-gray-300 dark:border-gray-700 focus:ring-primary/20"
          } rounded-lg focus:ring-2 focus:border-primary dark:bg-gray-800 dark:text-white transition-all duration-200`}
          {...props}
        />
        <button
          type="button"
          onClick={formatJSON}
          disabled={disabled || !value || value.trim() === ""}
          className="absolute top-2 right-2 px-3 py-1 text-xs font-medium text-white bg-primary hover:bg-primary/90 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-md transition-colors duration-200 z-10"
        >
          Format JSON
        </button>
      </div>
      {jsonError && <p className="mt-1 text-sm text-red-600">{jsonError}</p>}
      {errors[name] && !jsonError && (
        <p className="mt-1 text-sm text-red-600">{errors[name]}</p>
      )}
    </div>
  );
};

export default JsonFormatter;
