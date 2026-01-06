import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const FormTextInput = ({
  label,
  name,
  placeholder,
  value,
  onChange,
  errors = {},
  required = false,
  type = "text",
  disabled,
  minLength,
  maxLength,
  pattern,
  title,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="w-full">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <div className="relative">
        <input
          type={isPassword ? (showPassword ? "text" : "password") : type}
          name={name}
          id={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`w-full px-3 py-2 border text-sm pr-10 placeholder-gray-400 ${
            disabled
              ? "bg-gray-100 dark:bg-gray-700 cursor-not-allowed opacity-60"
              : ""
          } ${
            errors[name]
              ? "border-red-500 focus:ring-red-200"
              : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 hover:border-gray-400 dark:hover:border-gray-600"
          } rounded-lg focus:ring-2 focus:border-primary dark:bg-gray-800 focus:outline-none dark:text-white transition-all duration-200`}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          title={title}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-800 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex="-1"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" />
            ) : (
              <Eye className="h-5 w-5" />
            )}
          </button>
        )}
      </div>
      {errors[name] && (
        <p className="mt-1 text-sm text-red-600">{errors[name]}</p>
      )}
    </div>
  );
};

export default FormTextInput;
