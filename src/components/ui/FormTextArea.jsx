import React from "react";

const FormTextArea = ({
  label,
  name,
  placeholder,
  value,
  onChange,
  errors = {},
  required = false,
  disabled,
  rows = 4,
  ...props
}) => {
  return (
    <div className="w-full">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <div className="mt-1">
        <textarea
          name={name}
          id={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          rows={rows}
          placeholder={placeholder}
          className={`w-full px-3 py-2 border text-sm resize-none focus:outline-none placeholder-gray-400 ${
            disabled ? "bg-gray-200 dark:bg-gray-700" : ""
          } ${
            errors[name]
              ? "border-red-500 focus:ring-red-200"
              : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 hover:border-gray-400 dark:hover:border-gray-600"
          } rounded-lg focus:ring-2 focus:border-primary dark:bg-gray-800 dark:text-white transition-all duration-200`}
          {...props}
        />
      </div>
      {errors[name] && (
        <p className="mt-1 text-sm text-red-600">{errors[name]}</p>
      )}
    </div>
  );
};

export default FormTextArea;
