import React from "react";
import { X } from "lucide-react";
import PhoneInput from "react-phone-number-input";
const TagsInput = (props) => {
  const {
    tags,
    setTags,
    placeholder,
    className,
    disable,
    readOnly,
    phoneInput,
    label,
    name,
    isFloat,
    tagBg,
    onPaste,
    required = false,
    error,
  } = props;
  const [phoneNumber, setPhoneNumber] = React.useState();
  const [phoneError, setPhoneError] = React.useState("");

  // Helper function to validate phone number (must be less than 20 digits)
  const validatePhoneNumber = (phone) => {
    if (!phone) return false;
    const trimmedPhone = phone.trim();
    if (trimmedPhone.length === 0) return false;
    // Count only digits in the phone number (removing +, spaces, dashes, etc.)
    const digitCount = (trimmedPhone.match(/\d/g) || []).length;
    return digitCount > 0 && digitCount < 20;
  };

  const removeTags = (selectedTag) => {
    setTags([...tags?.filter((tag) => tag !== selectedTag)]);
  };
  const addTags = (event) => {
    event.preventDefault();
    if (event.target.value !== "" && !phoneInput) {
      setTags([...tags, event.target.value]);
      event.target.value = "";
    }
    if (event.target.value !== "" && phoneInput) {
      const phoneValue = event.target.value.trim();
      if (validatePhoneNumber(phoneValue)) {
        setTags([...tags, phoneValue]);
        setPhoneError("");
      } else {
        // Check if phone has too many digits
        const digitCount = (phoneValue.match(/\d/g) || []).length;
        if (digitCount >= 20) {
          setPhoneError("Phone number must be less than 20 digits");
        } else {
          setPhoneError("Phone number is required");
        }
      }
      event.target.value = "";
    }
  };
  const addNumber = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation(); // Prevent form submission
    }
    if (phoneNumber && phoneNumber !== "" && phoneInput) {
      // Keep phone number as-is (with country code if present)
      const phoneValue = phoneNumber.trim();
      if (validatePhoneNumber(phoneValue)) {
        setTags([phoneValue, ...tags]);
        setPhoneError("");
        setPhoneNumber("");
      } else {
        // Check if phone has too many digits
        const digitCount = (phoneValue.match(/\d/g) || []).length;
        if (digitCount >= 20) {
          setPhoneError("Phone number must be less than 20 digits");
        } else {
          setPhoneError("Phone number is required");
        }
      }
      if (event && event.target) {
        event.target.value = "";
      }
    }
  };

  // Handle key down to prevent form submission
  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      // Only add number if there's a value, don't submit form
      if (phoneNumber && phoneNumber.trim() !== "") {
        addNumber(event);
      }
      return false; // Prevent any default behavior
    }
  };
  /* function handlePaste(event) {
      event.preventDefault();
      const text = event.clipboardData.getData("text/plain");
      if (text.trim().indexOf(" ") !== -1) {
        event.preventDefault();
      }
      const demo = text.replaceAll("\n", ",");
      const cities = demo.split(",")?.map((city) => city.trim());
      const uniqueCities = [...new Set(cities)];
      setTags([...tags, ...uniqueCities]);
    } */
  const handlePaste = (event) => {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    const formattedText = text
      .replace(/\n+/g, ",")
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    const uniqueTags = [...new Set(formattedText)];
    setTags([...tags, ...uniqueTags]);
  };

  const containerClasses = `w-full rounded-lg border transition-all duration-200 bg-white dark:bg-gray-800 px-3 py-[6px] min-h-[38px] flex flex-wrap items-center gap-2 ${
    disable ? "bg-gray-100 dark:bg-gray-700 cursor-not-allowed opacity-60" : ""
  } ${
    error
      ? "border-red-500 focus-within:ring-2 focus-within:ring-red-200 focus-within:border-red-500"
      : "border-gray-300 dark:border-gray-700 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary hover:border-gray-400 dark:hover:border-gray-600"
  } ${className || ""}`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className={containerClasses}>
        {tags?.map((tag, index) => (
          <div
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium ${
              typeof tagBg === "function"
                ? tagBg(tag)
                : typeof tagBg === "string"
                ? tagBg
                : "bg-primary text-white"
            }`}
            key={index}
          >
            <span>{tag}</span>
            {!disable && !readOnly && (
              <button
                type="button"
                data-testid="tag-clean-element"
                aria-label="remove tag"
                tabIndex={-1}
                className="ml-1 hover:bg-black/20 rounded p-0.5 transition-colors"
                onClick={() => removeTags(tag)}
              >
                <X size={14} className="cursor-pointer" />
              </button>
            )}
          </div>
        ))}

        {phoneInput ? (
          <div
            className="flex flex-col w-full"
            onKeyDown={(e) => {
              // Prevent form submission when Enter is pressed in this container
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                // Only add number if there's a value, don't submit form
                if (phoneNumber && phoneNumber.trim() !== "") {
                  addNumber(e);
                }
                return false;
              }
            }}
          >
            <PhoneInput
              defaultCountry="US"
              initialValueFormat="national"
              onChange={(e) => {
                setPhoneNumber(e);
                setPhoneError(""); // Clear error when user starts typing
              }}
              onBlur={(event) => {
                // Only add on blur if there's a value, don't prevent default
                if (phoneNumber && phoneNumber !== "") {
                  addNumber(event);
                }
              }}
              onKeyUp={(event) => {
                if (event.key === ",") {
                  event.preventDefault();
                  event.stopPropagation();
                  addNumber(event);
                }
              }}
              inputProps={{
                onKeyDown: (e) => {
                  // Handle Enter key to add number and prevent form submission
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.stopPropagation();
                    // Only add number if there's a value, don't submit form
                    if (phoneNumber && phoneNumber.trim() !== "") {
                      addNumber(e);
                    }
                    return false; // Prevent form submission
                  }
                },
              }}
              value={phoneNumber}
              placeholder="Add Phone Number"
              className={phoneError ? "border-red-500" : ""}
            />
            {phoneError && (
              <p className="mt-1 text-sm text-red-600">{phoneError}</p>
            )}
          </div>
        ) : (
          <input
            type="text"
            id={name}
            name={name}
            onKeyDown={(event) => {
              // Prevent form submission when Enter is pressed
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                // Only add tag if there's a value, don't submit form
                if (event.target.value && event.target.value.trim() !== "") {
                  addTags(event);
                }
                return false;
              }
            }}
            onKeyUp={(event) => (event.key === "," ? addTags(event) : null)}
            placeholder={placeholder ? placeholder : "Add new data"}
            onPaste={onPaste ? onPaste : handlePaste}
            className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-sm text-gray-700 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            onBlur={(event) => addTags(event)}
            readOnly={readOnly}
            disabled={disable}
          />
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default TagsInput;
