import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Search, X } from "lucide-react";

const getOptionLabel = (type, item) => {
  return `${item.extension}` + (item.name ? ` ${item.name}` : '');
};

const DidsActionsSelect = ({
  name,
  label,
  options = {},
  disabled,
  onChange,
  errors = {},
  nullOption,
  value = "",
  required,
  onFocus,
  onClick,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dropdownPosition, setDropdownPosition] = useState({ top: '100%', bottom: 'auto' });
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Calculate dropdown position based on available space
  const calculateDropdownPosition = () => {
    if (!dropdownRef.current) return { top: '100%', bottom: 'auto' };
    
    const triggerRect = dropdownRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - triggerRect.bottom - 20; // 20px buffer
    const spaceAbove = triggerRect.top - 20; // 20px buffer
    const dropdownHeight = 250; // Approximate height of the dropdown
    
    if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
      // Not enough space below, but more space above - position above
      return { 
        top: 'auto',
        bottom: '100%',
        marginBottom: '4px'
      };
    }
    
    // Default: position below
    return { 
      top: '100%',
      bottom: 'auto',
      marginTop: '4px'
    };
  };

  // Update dropdown position when opening
  useEffect(() => {
    if (isOpen) {
      setDropdownPosition(calculateDropdownPosition());
      
      // Recalculate on window resize/scroll
      const handleResize = () => setDropdownPosition(calculateDropdownPosition());
      window.addEventListener('resize', handleResize);
      window.addEventListener('scroll', handleResize, true);
      
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('scroll', handleResize, true);
      };
    }
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Get selected item label
  const getSelectedLabel = () => {
    if (!value) return "";
    
    for (const [category, items] of Object.entries(options)) {
      const item = items.find(item => item.id === value);
      if (item) return getOptionLabel(category, item);
    }
    return "";
  };

  // Handle option selection
  const handleSelect = (item, category) => {
    if (onChange) {
      const event = {
        target: {
          name,
          value: item.id,
          item: { ...item, category },
        },
      };
      onChange(event);
    }
    setIsOpen(false);
    setSearchTerm("");
  };

  // Filter options based on search term
  const getFilteredOptions = () => {
    const filtered = {};
    const searchLower = searchTerm.toLowerCase();

    Object.entries(options).forEach(([category, items]) => {
      const filteredItems = items.filter(
        (item) =>
          item.extension?.toLowerCase().includes(searchLower) ||
          item.name?.toLowerCase().includes(searchLower) ||
          category.toLowerCase().includes(searchLower)
      );
      
      if (filteredItems.length > 0) {
        filtered[category] = filteredItems;
      }
    });

    return filtered;
  };

  const filteredOptions = getFilteredOptions();
  const hasError = Boolean(errors?.[name]);
  const errorMessage = errors?.[name];

  return (
    <div className="mb-0 mt-1 w-full relative" ref={dropdownRef}>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
        >
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}

      <div className="relative w-full">
        <div
          className={`w-full px-3 py-2 border text-sm rounded-lg flex items-center justify-between cursor-pointer transition-all duration-200 ${
            hasError
              ? "border-red-500"
              : "border-gray-300 dark:border-gray-700"
          } ${disabled ? "bg-gray-100 cursor-not-allowed" : ""} ${
            isOpen ? "ring-2 ring-primary/20" : ""
          } dark:bg-gray-800 dark:text-white ${className}`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
        >
          <span className="truncate">
            {getSelectedLabel() || (nullOption !== "No" ? "Select an option" : "")}
          </span>
          <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`} />
        </div>

        {isOpen && (
          <div 
            className="fixed z-[9999] rounded-md bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700 max-h-60 overflow-y-auto flex flex-col" 
            style={{
              width: dropdownRef.current?.offsetWidth,
              left: dropdownRef.current ? dropdownRef.current.getBoundingClientRect().left + window.scrollX : 'auto',
              top: dropdownPosition.top === '100%' 
                ? (dropdownRef.current?.getBoundingClientRect().bottom || 0) + window.scrollY + (dropdownPosition.marginTop || 0)
                : 'auto',
              bottom: dropdownPosition.bottom === '100%'
                ? `calc(100% - ${(dropdownRef.current?.getBoundingClientRect().top || 0) + window.scrollY}px + ${dropdownPosition.marginBottom || 0}px)`
                : 'auto',
              maxHeight: '250px',
              transform: dropdownPosition.bottom === '100%' ? 'translateY(-100%)' : 'none',
              marginTop: dropdownPosition.marginTop || 0,
              marginBottom: dropdownPosition.marginBottom || 0
            }}
          >
            {/* Search Input */}
            <div className="sticky top-0 p-2 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  ref={inputRef}
                  type="text"
                  className="w-full pl-10 pr-8 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none dark:bg-gray-700 dark:text-white"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  autoFocus
                />
                {searchTerm && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchTerm("");
                      inputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Options List */}
            <div className="flex-1 overflow-y-auto">
              {Object.entries(filteredOptions).length > 0 ? (
                Object.entries(filteredOptions).map(([category, items]) => (
                  <div key={category}>
                    <div className="px-4 py-2 text-sm font-medium text-gray-800 dark:text-gray-400 bg-gray-50 dark:bg-gray-700">
                      {category.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim()}
                    </div>
                    <ul>
                      {items?.map((item) => (
                        <li
                          key={item.id}
                          className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 ${
                            value === item.id ? 'bg-primary/10 text-primary dark:bg-primary/20' : 'text-gray-700 dark:text-gray-300'
                          }`}
                          onClick={() => handleSelect(item, category)}
                        >
                          {getOptionLabel(category, item)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 text-sm text-center text-gray-500 dark:text-gray-400">
                  No options found
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {hasError && (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400">
          {errorMessage}
        </p>
      )}
    </div>
  );
};

export default DidsActionsSelect;
