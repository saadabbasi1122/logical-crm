import React from "react";

const FormSelectInput = ({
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
  const currentValue = value ?? "";

  const handleChange = (e) => {
    let selectedValue = e.target.value;
    if (convertor) {
      selectedValue = convertor(selectedValue);
    }
    if (onChange) {
      onChange(selectedValue);
    }
  };

  const hasError = errors?.[name];
  const errorStyle = "text-sm mt-1 text-red-600";

  return (
    <div className="">
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-[8px]"
        >
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}

      <select
        id={name}
        name={name}
        value={currentValue}
        onChange={handleChange}
        onFocus={onFocus}
        onClick={onClick}
        disabled={disabled}
        className={`w-full px-3 py-[8px] border text-sm rounded-lg focus:outline-none transition-all duration-200 appearance-none bg-no-repeat bg-right pr-10 cursor-pointer
          ${
            hasError
              ? "border-red-500 focus:border-primary focus-within:ring-2 focus-within:ring-red-200 focus-within:border-primary focus:ring-2 focus:ring-red-200  "
              : "hover:border-gray-400  border-gray-300  dark:border-gray-700 dark:hover:border-gray-600 focus-within:hover:border-primary focus:ring-2 focus:ring-primary/20 focus:border-primary"
          }
          ${
            disabled
              ? "bg-gray-100 dark:bg-gray-700 cursor-not-allowed opacity-60"
              : "bg-white dark:bg-gray-800"
          }
          dark:text-white ${className}`}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
          backgroundPosition: "right 0.5rem center",
          backgroundSize: "1.5em 1.5em",
          color: currentValue === "" ? "#9ca3af" : undefined,
        }}
      >
        {nullOption !== "No" && (
          <option value="" style={{ color: "#9ca3af" }}>
            {defaultOption || label}
          </option>
        )}
        {options.map((option) => {
          const optionValue = option[valueProp];
          const optionLabel =
            option[labelProp] || option[alternatelabelProp] || optionValue;
          const extraLabel = labelProp2 ? ` | ${option[labelProp2] ?? ""}` : "";

          return (
            <option key={optionValue} value={optionValue}>
              {optionLabel + extraLabel}
            </option>
          );
        })}
      </select>

      {hasError && <p className={errorStyle}>{errors[name]}</p>}
    </div>
  );
};

export default FormSelectInput;
