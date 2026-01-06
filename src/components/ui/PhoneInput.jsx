import React from "react";
import PhoneInputCore from "react-phone-number-input";
import "react-phone-number-input/style.css";

/**
 * Wrapper around react-phone-number-input with shared label/error styling.
 * Matches previous design (bordered input with primary focus and red error state).
 */
export default function PhoneInput({
  name,
  label,
  required = false,
  error,
  value = "",
  onChange = () => {},
  placeholder = "",
  defaultIso = "us",
  defaultCountry, // legacy prop name used in some screens
  containerClassName = "",
  inputClassName = "",
  disabled,
  ...props
}) {
  const resolvedCountry =
    (defaultCountry || defaultIso)?.toString().toUpperCase() || "US";

  const wrapperClasses = `w-full rounded-lg text-sm max-[400px]:w-[100%] min-[400px]:w-full border transition-all duration-200 ${
    disabled
      ? "!border-gray-300 dark:!border-none bg-gray-100 dark:bg-gray-700 opacity-60 cursor-not-allowed"
      : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 "
  } px-3 py-[8px] flex items-center gap-2 ${
    error
      ? "border-gray-500 focus:border-gray-200 focus-within:ring-2 focus-within:ring-red-200 focus-within:border-primary focus:ring-2 focus:ring-red-200 "
      : "border-gray-300 dark:border-gray-700 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary hover:border-gray-400 dark:hover:border-gray-600 focus-within:hover:border-primary "
  }`;

  const inputClasses = `w-full text-gray-700 leading-tight bg-transparent border-none dark:text-white placeholder-gray-400 rounded-lg focus:ring-2 focus:border-primary dark:bg-gray-800 dark:text-white transition-all duration-200 ${inputClassName}`;

  return (
    <div
      className={`w-full ${containerClassName} ${
        disabled ? " cursor-not-allowed" : ""
      }`}
    >
      {label ? (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      ) : null}

      <PhoneInputCore
        id={name}
        name={name}
        defaultCountry={resolvedCountry}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={wrapperClasses}
        inputClassName={inputClasses}
        aria-invalid={Boolean(error)}
        disabled={disabled}
        {...props}
      />

      {error ? <p className="mt-1 text-sm text-red-600 ">{error}</p> : null}
    </div>
  );
}
