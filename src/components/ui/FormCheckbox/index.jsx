export default function FormCheckbox({
  labelText,
  checked,
  onChange,
  name,
  value,
  disabled,
  className = "",
  rootClassName = "",
  id,
  errors = {},
}) {
  return (
    <div className={`flex flex-col items-start ${rootClassName}`}>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          id={id}
          type="checkbox"
          name={name}
          value={value ?? ""}
          checked={!!checked}
          onChange={onChange}
          disabled={disabled}
          className={`w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary/20 focus:ring-2 dark:bg-gray-700 dark:border-gray-600 ${className}`}
        />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 text-start">
          {labelText}
        </span>
      </label>

      {errors[name] && (
        <p className="mt-1 text-sm text-red-600">{errors[name]}</p>
      )}
    </div>
  );
}
