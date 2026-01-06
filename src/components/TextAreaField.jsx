import React from "react";

export const TextAreaField = ({
  name,
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  onKeyDown,
  className = "",
  disabled = false,
  error,
  required = false,
  min,
  max,
}) => {
  return (
    <div className={`mb-2 ${className}`}>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
        >
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <textarea
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        disabled={disabled}
        required={required}
        min={min}
        max={max}
        className={`w-full px-3 py-2 border text-sm resize-none placeholder-gray-400 ${
          disabled
            ? "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
            : ""
        } ${
          error
            ? "border-red-500 focus:ring-red-200"
            : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 focus:border-primary"
        } rounded-lg focus:ring-2 focus:outline-none dark:bg-gray-800 dark:text-white transition-all duration-200`}
      ></textarea>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default TextAreaField;
