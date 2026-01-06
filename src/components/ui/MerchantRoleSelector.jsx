import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Search,
  Building2,
  UserCheck,
  X,
  AlertCircle,
  CheckCircle2,
  Users,
  UserCog,
} from "lucide-react";
import api from "../../lib/api";
const MerchantRoleSelector = ({
  merchants = [],
  selectedMerchants = [],
  merchantRoles = [],
  primaryMerchant = "",
  onChange,
  onMerchantRoleChange,
  onPrimaryMerchantChange,
  errors = {},
  label = "Merchants & Roles",
  required = false,
  className = "",
}) => {
  const user = JSON.parse(localStorage.getItem("user"));
  const [searchTerm, setSearchTerm] = useState("");
  const [isPrimaryDropdownOpen, setIsPrimaryDropdownOpen] = useState(false);
  const [isSecondaryDropdownOpen, setIsSecondaryDropdownOpen] = useState(false);
  const primaryDropdownRef = useRef(null);
  const secondaryDropdownRef = useRef(null);
  const primarySearchInputRef = useRef(null);
  const secondarySearchInputRef = useRef(null);
  const [merchantRolesMap, setMerchantRolesMap] = useState({});
  const [loadingMerchants, setLoadingMerchants] = useState({});
  const fetchedMerchantsRef = useRef(new Set());
  // Check if there's only one merchant
  const isSingleMerchant = merchants.length === 1;
  const singleMerchant = isSingleMerchant ? merchants[0] : null;

  // Filter merchants based on search term
  const filteredMerchants = merchants.filter((merchant) =>
    merchant.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter merchants for secondary selection (include primary merchant as well)
  const filteredSecondaryMerchants = filteredMerchants.filter(
    (merchant) => merchant._id !== ""
  );

  // Effect to handle when all merchants are removed via the parent component
  useEffect(() => {
    if (selectedMerchants.length === 0) {
      // Clear all fetched merchants when no merchants are selected
      fetchedMerchantsRef.current = new Set();
      // Also clear the merchant roles map
      setMerchantRolesMap({});
    }
  }, [selectedMerchants]);

  // Initialize with single merchant if only one exists
  useEffect(() => {
    if (isSingleMerchant && singleMerchant) {
      // Set as primary merchant if not already set
      if (primaryMerchant !== singleMerchant._id && onPrimaryMerchantChange) {
        onPrimaryMerchantChange(singleMerchant._id);
      }
      // Add to selected merchants if not already present
      if (!selectedMerchants.includes(singleMerchant._id)) {
        onChange([singleMerchant._id]);
      }
    }
  }, [
    isSingleMerchant,
    singleMerchant,
    primaryMerchant,
    selectedMerchants,
    onChange,
    onPrimaryMerchantChange,
  ]);

  // Add primary merchant to selected merchants if not already present
  /*   useEffect(() => {
    if (primaryMerchant && !selectedMerchants.includes(primaryMerchant)) {
      onChange([...selectedMerchants, primaryMerchant]);
    }
  }, [primaryMerchant, selectedMerchants, onChange]); */

  // Get merchant objects
  const primaryMerchantObject = primaryMerchant
    ? merchants.find((m) => m._id === primaryMerchant)
    : null;
  const selectedMerchantObjects = selectedMerchants
    .map((merchantId) => merchants.find((m) => m._id === merchantId))
    .filter(Boolean);

  // Handle primary merchant selection
  const handlePrimaryMerchantSelect = (merchantId) => {
    if (onPrimaryMerchantChange) {
      onPrimaryMerchantChange(merchantId);
    }
    setIsPrimaryDropdownOpen(false);
    setSearchTerm("");
  };

  // Handle secondary merchant selection
  const handleSecondaryMerchantToggle = (merchantId) => {
    let newSelectedMerchants;
    setMerchantRolesMap((prevMap) => {
      const { [merchantId]: _, ...rest } = prevMap;
      return rest;
    });
    if (selectedMerchants.includes(merchantId)) {
      // Remove merchant
      newSelectedMerchants = selectedMerchants.filter(
        (id) => id !== merchantId
      );
      // Also remove from merchant roles and fetched merchants
      const updatedMerchantRoles = merchantRoles.filter(
        (mr) => mr.merchantId !== merchantId
      );
      fetchedMerchantsRef.current.delete(merchantId);
      onMerchantRoleChange(updatedMerchantRoles);
    } else {
      // Add merchant
      newSelectedMerchants = [...selectedMerchants, merchantId];
    }
    onChange(newSelectedMerchants);
    setSearchTerm("");
  };

  // Handle role change for a specific merchant
  const handleRoleChange = (merchantId, roleId) => {
    const updatedMerchantRoles = merchantRoles.filter(
      (mr) => mr.merchantId !== merchantId
    );

    if (roleId) {
      updatedMerchantRoles.push({ merchantId, roleId });
    }

    onMerchantRoleChange(updatedMerchantRoles);
  };

  // Get role for specific merchant
  const getMerchantRole = (merchantId) => {
    const merchantRole = merchantRoles.find(
      (mr) => mr.merchantId === merchantId
    );
    if (!merchantRole) return null;
    // Use merchantRolesMap for the correct merchant
    const merchantRoleList = merchantRolesMap[merchantId] || [];
    return merchantRoleList.find((r) => r._id === merchantRole.roleId) || null;
  };

  // Handle click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        primaryDropdownRef.current &&
        !primaryDropdownRef.current.contains(event.target)
      ) {
        setIsPrimaryDropdownOpen(false);
      }
      if (
        secondaryDropdownRef.current &&
        !secondaryDropdownRef.current.contains(event.target)
      ) {
        setIsSecondaryDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Focus search input when dropdowns open
  useEffect(() => {
    if (isPrimaryDropdownOpen && primarySearchInputRef.current) {
      primarySearchInputRef.current.focus();
    }
  }, [isPrimaryDropdownOpen]);

  useEffect(() => {
    if (isSecondaryDropdownOpen && secondarySearchInputRef.current) {
      secondarySearchInputRef.current.focus();
    }
  }, [isSecondaryDropdownOpen]);

  //const hasErrors = errors.merchants || errors.merchantRoles;

  const fetchRolesForMerchant = useCallback(
    async (merchantId) => {
      if (!merchantId) return;

      try {
        setLoadingMerchants((prev) => ({
          ...prev,
          [merchantId]: true,
        }));

        const response = await api.get(
          `administration/role/getAll/${merchantId}`
        );
        const rolesList = response?.data?.data?.roles || [];
        const visibleRoles = rolesList?.filter(
          (role) => role.level >= user?.role?.level
        );

        setMerchantRolesMap((prev) => ({
          ...prev,
          [merchantId]: visibleRoles,
        }));

        // Mark this merchant as fetched in the ref
        fetchedMerchantsRef.current.add(merchantId);
      } catch (error) {
        console.error("Error fetching roles:", error);
        setMerchantRolesMap((prev) => ({
          ...prev,
          [merchantId]: [],
        }));
      } finally {
        setLoadingMerchants((prev) => ({
          ...prev,
          [merchantId]: false,
        }));
      }
    },
    [user?.role?.level] // Only depend on user.role.level
  );

  useEffect(() => {
    const merchantIdsToFetch = [];

    // Check for single merchant case
    if (
      isSingleMerchant &&
      singleMerchant?._id &&
      !fetchedMerchantsRef.current.has(singleMerchant._id)
    ) {
      merchantIdsToFetch.push(singleMerchant._id);
    }

    // Check for multiple merchants case
    selectedMerchants.forEach((merchantId) => {
      if (
        merchantId &&
        !fetchedMerchantsRef.current.has(merchantId) &&
        !merchantIdsToFetch.includes(merchantId)
      ) {
        merchantIdsToFetch.push(merchantId);
      }
    });

    // Fetch roles for all merchants that need it
    merchantIdsToFetch.forEach((merchantId) => {
      fetchRolesForMerchant(merchantId);
    });
  }, [
    selectedMerchants,
    isSingleMerchant,
    singleMerchant,
    fetchRolesForMerchant,
  ]);

  // Handle role change for single merchant case
  const handleSingleMerchantRoleChange = (roleId) => {
    if (!singleMerchant) return;

    if (roleId) {
      // Update with the selected role
      onMerchantRoleChange([{ merchantId: singleMerchant._id, roleId }]);
    } else {
      // Clear the merchant roles when blank is selected
      onMerchantRoleChange([]);
    }
  };

  // Check if roles are loading for the single merchant
  const isRolesLoading =
    isSingleMerchant &&
    !merchantRolesMap[singleMerchant?._id] &&
    loadingMerchants[singleMerchant?._id] !== false;

  // Get role for single merchant
  const getSingleMerchantRole = () => {
    if (!singleMerchant) return null;
    const merchantRole = merchantRoles.find(
      (mr) => mr.merchantId === singleMerchant._id
    );
    if (!merchantRole) return null;
    const rolesList = merchantRolesMap[singleMerchant._id] || [];
    return rolesList.find((r) => r._id === merchantRole.roleId) || null;
  };

  const [hasSubmitted, setHasSubmitted] = useState(false);
  const singleMerchantRole = isSingleMerchant ? getSingleMerchantRole() : null;
  const hasSingleMerchantRoleError =
    isSingleMerchant &&
    required &&
    !singleMerchantRole &&
    (hasSubmitted || errors.merchantRoles);

  // Update hasSubmitted when errors change (form submission)
  useEffect(() => {
    if (errors.merchantRoles) {
      setHasSubmitted(true);
    }
  }, [errors.merchantRoles]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Main Label */}
      {merchants?.length && merchants?.length > 1 && (
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
        </div>
      )}

      {/* Single Merchant Role Selection */}
      {isSingleMerchant && singleMerchant && (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <UserCog className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Role Assignment
              {required && <span className="text-red-500"> *</span>}
            </h3>
          </div>

          <div className="flex items-center gap-3 p-3 border rounded-lg bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {singleMerchant.name}
              </p>
              {singleMerchant.email && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {singleMerchant.email}
                </p>
              )}
            </div>

            <div className="flex-shrink-0 w-48">
              <div className="relative">
                {isRolesLoading ? (
                  <div className="flex items-center justify-center w-full h-10 bg-white border-2 border-primary rounded-md">
                    <div className="w-5 h-5 border-2 border-gray-300 border-t-primary rounded-full animate-spin"></div>
                  </div>
                ) : (
                  <>
                    <select
                      value={singleMerchantRole?._id || ""}
                      onChange={(e) =>
                        handleSingleMerchantRoleChange(e.target.value)
                      }
                      className={`
                        w-full text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:ring-1 transition-colors
                        ${
                          hasSingleMerchantRoleError
                            ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                            : "border-gray-200 focus:ring-gray-500 focus:border-gray-500"
                        }
                        bg-white text-gray-900 appearance-none pr-8
                        dark:bg-gray-800 dark:border-gray-600 dark:text-white
                      `}
                    >
                      <option value="">Select role...</option>
                      {(merchantRolesMap[singleMerchant._id] || []).map(
                        (role) => (
                          <option
                            key={role._id}
                            value={role._id}
                            className="bg-white text-gray-900 hover:bg-gray-100 focus:bg-gray-100"
                          >
                            {role.name}
                          </option>
                        )
                      )}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <svg
                        className="w-4 h-4 text-gray-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </>
                )}
              </div>
              {hasSingleMerchantRoleError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.merchantRoles?.message || "Please select a role"}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Original Merchant Selection (hidden for single merchant) */}
      {!isSingleMerchant && (
        <>
          {/* Primary Merchant Section */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Primary Merchant{" "}
                {required && <span className="text-red-500">*</span>}
              </h3>
            </div>

            {/* Primary Merchant Dropdown */}
            <div className="relative" ref={primaryDropdownRef}>
              <button
                type="button"
                onClick={() => setIsPrimaryDropdownOpen(!isPrimaryDropdownOpen)}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 focus:outline-none bg-white dark:bg-gray-800 text-left transition-all duration-200 ${
                  errors.primaryMerchantId
                    ? "border-red-500"
                    : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {primaryMerchantObject ? (
                      <>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {primaryMerchantObject.name}
                          </p>
                          {primaryMerchantObject.email && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {primaryMerchantObject.email}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                          Primary
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                          <Building2 className="w-4 h-4 text-gray-400" />
                        </div>
                        <span className="text-gray-500 dark:text-gray-400">
                          Select Primary Merchant
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {primaryMerchantObject && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePrimaryMerchantSelect("");
                        }}
                        className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        title="Remove primary merchant"
                      >
                        <X className="w-3 h-3 text-gray-500 dark:text-gray-400" />
                      </button>
                    )}
                    <div className="flex-shrink-0">
                      <svg
                        className="w-5 h-5 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </button>

              {/* Primary Merchant Dropdown */}
              {isPrimaryDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 max-h-64 overflow-hidden">
                  {/* Search Input */}
                  <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        ref={primarySearchInputRef}
                        type="text"
                        placeholder="Search primary merchant..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Primary Merchant List */}
                  <div className="max-h-48 overflow-y-auto">
                    {filteredMerchants.length > 0 ? (
                      filteredMerchants.map((merchant) => {
                        const isSelected = primaryMerchant === merchant._id;

                        return (
                          <button
                            key={merchant._id}
                            type="button"
                            onClick={() =>
                              handlePrimaryMerchantSelect(merchant._id)
                            }
                            className={`
                          w-full px-4 py-3 text-left border-b border-gray-100 dark:border-gray-700 last:border-b-0 transition-colors
                          ${
                            isSelected
                              ? "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white"
                              : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                          }
                        `}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 rounded-full border-2 border-gray-500 flex-shrink-0">
                                {isSelected && (
                                  <div className="w-full h-full bg-gray-500 rounded-full" />
                                )}
                              </div>
                              <div
                                className={`
                            w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
                            ${
                              isSelected
                                ? "bg-gray-200 dark:bg-gray-600"
                                : "bg-gray-100 dark:bg-gray-700"
                            }
                          `}
                              >
                                <Building2
                                  className={`
                              w-4 h-4 
                              ${
                                isSelected
                                  ? "text-gray-700 dark:text-gray-300"
                                  : "text-gray-600 dark:text-gray-400"
                              }
                            `}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {merchant.name}
                                </p>
                                {merchant.email && (
                                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                    {merchant.email}
                                  </p>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-4 py-6 text-center text-gray-500 dark:text-gray-400">
                        <Building2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">
                          {searchTerm
                            ? `No secondary merchants found for "${searchTerm}"`
                            : primaryMerchant
                            ? "No other merchants available (primary merchant excluded)"
                            : "No merchants available"}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Primary Merchant Error */}
            {errors.primaryMerchantId && (
              <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.primaryMerchantId}</span>
              </div>
            )}
          </div>

          {/* Secondary Merchants Section */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Merchants
                </h3>
              </div>
              {selectedMerchantObjects.length > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedMerchantObjects.length} merchant
                  {selectedMerchantObjects.length !== 1 ? "s" : ""} selected
                </span>
              )}
            </div>

            {/* Secondary Merchant Multi-Select Dropdown */}
            <div className="relative" ref={secondaryDropdownRef}>
              <button
                type="button"
                onClick={() =>
                  setIsSecondaryDropdownOpen(!isSecondaryDropdownOpen)
                }
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 focus:outline-none bg-white dark:bg-gray-800 text-left transition-all duration-200 ${
                  errors.merchants
                    ? "border-red-500"
                    : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex-1 min-w-0">
                      {selectedMerchantObjects.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {selectedMerchantObjects
                            .slice(0, 2)
                            .map((merchant) => (
                              <span
                                key={merchant._id}
                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                              >
                                {merchant.name}
                              </span>
                            ))}
                          {selectedMerchantObjects.length > 2 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                              +{selectedMerchantObjects.length - 2} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500 dark:text-gray-400">
                          Select Merchants
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedMerchantObjects.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onChange([]);
                          onMerchantRoleChange([]);
                          setMerchantRolesMap({});
                        }}
                        className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        title="Clear all selections"
                      >
                        <X className="w-3 h-3 text-gray-500 dark:text-gray-400" />
                      </button>
                    )}
                    <div className="flex-shrink-0">
                      <svg
                        className="w-5 h-5 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </button>

              {/* Secondary Merchant Dropdown */}
              {isSecondaryDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 max-h-64 overflow-hidden">
                  {/* Search Input */}
                  <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        ref={secondarySearchInputRef}
                        type="text"
                        placeholder="Search merchants..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Secondary Merchant List */}
                  <div className="max-h-48 overflow-y-auto">
                    {filteredSecondaryMerchants.length > 0 ? (
                      filteredSecondaryMerchants.map((merchant) => {
                        const isSelected = selectedMerchants.includes(
                          merchant._id
                        );

                        return (
                          <div
                            key={merchant._id}
                            className={`
          w-full px-4 py-3 text-left border-b border-gray-100 dark:border-gray-700 last:border-b-0 transition-colors flex items-center
          ${
            isSelected
              ? "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300"
              : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
          }
        `}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                isSelected
                                  ? handleSecondaryMerchantToggle(merchant._id)
                                  : handleSecondaryMerchantToggle(merchant._id)
                              }
                              className="flex-1 flex items-center gap-3 text-left"
                              disabled={false}
                            >
                              <div
                                className={`
              w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
              ${
                isSelected
                  ? "bg-gray-200 dark:bg-gray-600"
                  : "bg-gray-100 dark:bg-gray-700"
              }
            `}
                              >
                                <Building2
                                  className={`
                            w-4 h-4 
                            ${
                              isSelected
                                ? "text-gray-700 dark:text-gray-300"
                                : "text-gray-600 dark:text-gray-400"
                            }
                          `}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {merchant.name}
                                </p>
                                {merchant.email && (
                                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                    {merchant.email}
                                  </p>
                                )}
                              </div>
                            </button>
                            {isSelected && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSecondaryMerchantToggle(merchant._id)
                                }
                                className="ml-2 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                title="Remove merchant"
                              >
                                <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="px-4 py-6 text-center text-gray-500 dark:text-gray-400">
                        <Building2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">
                          {searchTerm
                            ? `No merchants found for "${searchTerm}"`
                            : "No merchants available"}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            {errors.merchants && (
              <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.merchants}</span>
              </div>
            )}
            {/* Selected Merchants Role Assignment */}
            {selectedMerchantObjects.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center gap-2 mb-3 border-b border-gray-200 dark:border-gray-700 pb-2">
                  <UserCheck className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Selected Merchants
                  </h4>
                </div>

                <div className="space-y-3">
                  {selectedMerchantObjects.map((merchant) => {
                    const assignedRole = getMerchantRole(merchant._id);
                    const hasRoleError = errors.merchantRoles && !assignedRole;

                    return (
                      <div
                        key={merchant._id}
                        className={`flex items-center gap-3 transition-all duration-200 ${
                          hasRoleError
                            ? "border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-500/50"
                            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            handleSecondaryMerchantToggle(merchant._id);
                          }}
                          className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                          title="Remove merchant"
                        >
                          <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        </button>

                        {/* Merchant Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {merchant.name}
                          </p>
                          {merchant.email && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {merchant.email}
                            </p>
                          )}
                        </div>

                        {/* Role Selection */}
                        <div className="flex-shrink-0 w-48 relative">
                          {loadingMerchants[merchant._id] ? (
                            <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-800/80 rounded-md z-10 border-2 border-primary">
                              <div className="w-5 h-5 border-2 border-blue-100 border-t-primary rounded-full animate-spin"></div>
                            </div>
                          ) : null}
                          <div
                            className={`relative ${
                              loadingMerchants[merchant._id] ? "opacity-70" : ""
                            } ${
                              loadingMerchants[merchant._id]
                                ? "border-2 border-primary rounded-md"
                                : ""
                            }`}
                          >
                            <select
                              value={assignedRole?._id || ""}
                              onChange={(e) =>
                                handleRoleChange(merchant._id, e.target.value)
                              }
                              className={`
                            w-full text-sm border rounded-md px-3 py-2 focus:outline-none focus:ring-2 transition-colors
                            ${
                              hasRoleError
                                ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                                : loadingMerchants[merchant._id]
                                ? "border-primary-300 focus:ring-primary-500 focus:border-primary-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-gray-500 focus:border-gray-500"
                            }
                            bg-white dark:bg-gray-800 dark:text-white
                          `}
                              disabled={loadingMerchants[merchant._id]}
                            >
                              <option value="">Select role...</option>
                              {(merchantRolesMap[merchant._id] || []).map(
                                (role) => (
                                  <option key={role._id} value={role._id}>
                                    {role.name}
                                  </option>
                                )
                              )}
                            </select>
                          </div>
                        </div>

                        {/* Status Icon */}
                        <div className="flex-shrink-0">
                          {loadingMerchants[merchant._id] ? (
                            <div className="w-5 h-5 flex items-center justify-center">
                              <div className="w-3 h-3 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin"></div>
                            </div>
                          ) : assignedRole ? (
                            <CheckCircle2 className="w-5 h-5 text-gray-500" />
                          ) : hasRoleError ? (
                            <AlertCircle className="w-5 h-5 text-red-500" />
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-gray-300 dark:border-gray-600" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Error Messages */}
            {errors.merchantRoles && selectedMerchantObjects?.length ? (
              <div className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.merchantRoles}</span>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
};

export default MerchantRoleSelector;
