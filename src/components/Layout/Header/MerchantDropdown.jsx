import React, { useEffect, useRef, useState, useCallback } from "react";
import { ChevronDown, Search } from "lucide-react";
import api from "../../../lib/api";
import axios from "axios";
import { toast, Toaster } from "react-hot-toast";
import { useSelector, useDispatch } from "react-redux";
import { get_merchants } from "../../../features/merchantSlice";
export default function MerchantDropdown() {
  const [dropdown, setDropdown] = useState(false);
  const dispatch = useDispatch();
  const storedUser = JSON.parse(localStorage.getItem("user"));
  const { merchants_list } = useSelector((state) => state.merchants_list);
  const dropdownRef = useRef(null);
  const [merchantsDrd, setMerchantDrd] = useState([]);

  // Update merchantsDrd when merchants data is loaded
  useEffect(() => {
    if (merchants_list && merchants_list.length > 0) {
      setMerchantDrd(merchants_list || []);
    }
  }, [merchants_list]);
  const [loading, setLoading] = useState(false);
  const [selectedMerchant, setSelectedMerchant] = useState(
    storedUser?.merchant?._id || null
  );

  const [changing, setChanging] = useState(false);
  const [isAgencyOpen, setIsAgencyOpen] = useState(true);
  // Track which agency groups are expanded
  const [expandedAgencies, setExpandedAgencies] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  // Function to fetch merchants - called on dropdown click
  const fetchMerchants = useCallback(async () => {
    setLoading(true);
    try {
      await dispatch(get_merchants());
    } catch (error) {
      console.error("Error fetching merchants:", error);
      toast.error("Failed to load merchants");
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    fetchMerchants();
  }, []);

  // Handle dropdown toggle - fetch merchants when opening
  const handleDropdownToggle = useCallback(() => {
    if (!dropdown && !loading && !changing) {
      // If dropdown is closed and we're opening it, fetch merchants
      fetchMerchants();
      setDropdown(true);
    } else if (dropdown) {
      // Check if there's a search query - prevent closing if user is searching
      if (searchQuery.trim()) {
        // Don't close if user is actively searching
        return;
      }
      // Clear search when closing dropdown (only if no search query)
      setSearchQuery("");
      setDropdown(false);
    }
  }, [dropdown, loading, changing, fetchMerchants, searchQuery, merchantsDrd]);

  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname.startsWith("127.") ||
    window.location.hostname === "::1";

  // Function to handle post-switch logic for local test only , for live code added in the Router/index.jsx
  const handlePostSwitch = async (session) => {
    try {
      const result = await api.get(`auth/getMerchantSession/${session}`);

      if (result.status === 200 || result.status === 201) {
        const user = result?.data?.data;
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("accessToken", result?.data?.data?.session?.token);
        localStorage.setItem(
          "refreshToken",
          result?.data?.data?.session?.refreshToken
        );
        if (isLocal) {
          window.location.href = `${window.location.origin}/`;
        }
      } else {
        toast.error("Unexpected response while switching merchant.");
      }
    } catch (err) {
      console.error("Error in post-switch logic:", err);
      toast.error("Something went wrong after switching merchant.");
    }
  };

  const switchMerchant = useCallback(
    async (merchant) => {
      setChanging(true);

      toast
        .promise(api.get(`switch_merchants/generateToken/${merchant._id}`), {
          loading: "Changing merchant...",
          success: <b>Merchant Changed To {merchant.name}!</b>,
          error: (err) => (
            <b>Could not change merchant: {err.response?.data?.message}</b>
          ),
        })
        .then(async (res) => {
          // Extract targetDomain and ref from generateToken API response
          const targetDomain =
            res.data?.targetDomain || res.data?.data?.targetDomain;
          const ref = res.data?.ref || res.data?.data?.ref;

          localStorage.clear();

          // Step 2: After generateToken, redirect to targetDomain root with only ref param (same as app-support)
          if (targetDomain && ref) {
            // Build the target URL with only ref param - redirect to root (not login page)
            let redirectDomain = targetDomain;
            if (redirectDomain && !redirectDomain.startsWith("http")) {
              redirectDomain = `https://${redirectDomain}`;
            }

            // Redirect to target domain root with ref param (same as app-support)
            window.location.href = `${redirectDomain}?ref=${ref}`;
            return;
          }

          // If no targetDomain/ref, proceed with normal flow
          if (isLocal) {
            window.location.href = `${window.location.origin}/`;
          } else {
            window.location.reload();
          }
        })
        .finally(() => {
          setChanging(false);
        });
    },
    [api, isLocal]
  );

  // Filter merchants by search query
  const filterMerchants = (merchants) => {
    if (!searchQuery.trim()) return merchants;
    const query = searchQuery.toLowerCase().trim();
    return merchants.filter((m) => m.name?.toLowerCase().includes(query));
  };

  // Organize merchants hierarchically: agencies first, then their merchants
  // 1. Get all agencies (merchants with parentMerchant === null)
  const agencies = merchantsDrd.filter((m) => m.parentMerchant === null);

  // 2. For each agency, get its merchants (merchants with parentMerchant === agency._id)
  const organizedMerchants = agencies.map((agency) => {
    const agencyMerchants = merchantsDrd.filter(
      (m) => m.parentMerchant === agency._id
    );
    return {
      agency,
      merchants: agencyMerchants,
    };
  });

  // Filter organized merchants based on search query
  const filteredOrganizedMerchants = organizedMerchants
    .map((group) => {
      const agencyMatches = filterMerchants([group.agency]);
      const merchantsMatch = filterMerchants(group.merchants);

      // Include group if agency matches or any merchant matches
      if (agencyMatches.length > 0 || merchantsMatch.length > 0) {
        return {
          agency: group.agency,
          merchants: merchantsMatch,
        };
      }
      return null;
    })
    .filter(Boolean);

  // Check if search has results
  const hasSearchResults =
    searchQuery.trim() && filteredOrganizedMerchants.length > 0;

  // Determine if sections are open (only count sections that have merchants)
  const hasAgencySection = filteredOrganizedMerchants.length > 0;

  // Calculate max-height based on number of groups
  const getMaxHeight = (isOpen, hasMerchants) => {
    if (!isOpen || !hasMerchants) return "max-h-0";
    // Adjust max height based on number of groups
    const groupCount = filteredOrganizedMerchants.length;
    if (groupCount <= 2) return "max-h-[430px]";
    if (groupCount <= 4) return "max-h-[350px]";
    return "max-h-[280px]";
  };

  // Auto-open sections when they have search results and ensure dropdown is open
  useEffect(() => {
    if (searchQuery.trim()) {
      // Ensure dropdown is open when searching
      if (!dropdown) {
        setDropdown(true);
      }
      // Auto-open sections that have results
      if (filteredOrganizedMerchants.length > 0 && !isAgencyOpen) {
        setIsAgencyOpen(true);
      }
    }
  }, [searchQuery, filteredOrganizedMerchants.length, isAgencyOpen, dropdown]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if click is outside the dropdown
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        // If there's a search query (with or without results), prevent closing or auto-reopen
        if (searchQuery.trim()) {
          // Auto-reopen after a short delay to keep search active
          setTimeout(() => {
            setDropdown(true);
          }, 100);
        } else if (hasSearchResults) {
          // If search has results but query is cleared, still keep open
          setTimeout(() => {
            setDropdown(true);
          }, 100);
        } else {
          setDropdown(false);
        }
      }
    };

    // Only add listener when dropdown is open
    if (dropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [hasSearchResults, dropdown, searchQuery]);

  // UI for custom select
  return (
    <>
      <div className="relative z-50" ref={dropdownRef}>
        <Toaster />
        <div
          className={`flex items-center gap-2 cursor-pointer select-none pl-2 pr-0 py-1 rounded font-medium w-auto`}
          style={{
            border: "none",
            background: "none",
            boxShadow: "none",
          }}
          onClick={handleDropdownToggle}
        >
          <span className="text-black dark:text-white flex items-center gap-1">
            {merchantsDrd.find(
              (m) => m._id === (selectedMerchant?._id || selectedMerchant)
            )?.name || "Select Merchant"}
            <ChevronDown
              className={`w-4 h-4 ml-1 transition-transform ${
                dropdown ? "rotate-180" : ""
              }`}
            />
          </span>
        </div>
        <div
          style={{
            scrollbarWidth: "none",
          }}
          className={`absolute right-0 mt-2 w-[240px] bg-white dark:bg-gray-900 rounded shadow-lg border border-gray-200 dark:border-gray-700 z-50 overflow-y-hidden  overflow-x-hidden transition-all duration-300 ease-in-out ${
            dropdown
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 -translate-y-2 pointer-events-none invisible"
          }`}
        >
          {/* Search Bar */}
          <div className="px-4 py-2 z-50 sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search merchants..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  // Ensure dropdown is open when user types
                  if (!dropdown) {
                    setDropdown(true);
                  }
                }}
                onFocus={() => {
                  // Ensure dropdown is open when search input is focused
                  if (!dropdown) {
                    setDropdown(true);
                  }
                }}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          {/* Hierarchical Merchants Section */}
          <div className="max-h-[420px]">
            {filteredOrganizedMerchants.length > 0 && (
              <>
                <div
                  className="px-4 py-2 text-gray-500 h-9 dark:text-gray-400 cursor-pointer select-none text-xs font-semibold bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-between"
                  style={{
                    borderTop: "1px solid #eee",
                    borderBottom: "1px solid #eee",
                  }}
                  onClick={() => setIsAgencyOpen(!isAgencyOpen)}
                >
                  <span>Agencie ({filteredOrganizedMerchants.length})</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform duration-200 ease-in-out ${
                      isAgencyOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
                <div
                  className={`overflow-y-scroll transition-all duration-300 ease-in-out ${
                    isAgencyOpen
                      ? `${getMaxHeight(
                          isAgencyOpen,
                          hasAgencySection
                        )} opacity-100`
                      : "max-h-0 opacity-0"
                  }`}
                >
                  {isAgencyOpen &&
                    filteredOrganizedMerchants.map((group) => {
                      const isAgencyExpanded = expandedAgencies.has(
                        group.agency._id
                      );
                      const hasMerchants = group.merchants.length > 0;

                      return (
                        <div key={group.agency._id}>
                          {/* Agency Header */}
                          <div className="flex items-center border-b border-gray-200">
                            <div
                              className={`flex-1 px-4 py-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 text-black dark:text-white text-sm font-medium transition-colors duration-150 ${
                                (selectedMerchant?._id || selectedMerchant) ===
                                group.agency._id
                                  ? "bg-gray-100 dark:bg-gray-800 font-semibold"
                                  : ""
                              }`}
                              onClick={() => {
                                // Switch to agency directly
                                setSelectedMerchant(group.agency);
                                setSearchQuery("");
                                setDropdown(false);
                                switchMerchant(group.agency);
                              }}
                            >
                              <span
                                className="truncate"
                                title={group.agency.name}
                              >
                                {group.agency.name}
                                {hasMerchants && (
                                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                    ({group.merchants.length})
                                  </span>
                                )}
                              </span>
                            </div>
                            {hasMerchants && (
                              <div
                                className="px-2 py-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-150"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Toggle agency expansion
                                  setExpandedAgencies((prev) => {
                                    const newSet = new Set(prev);
                                    if (newSet.has(group.agency._id)) {
                                      newSet.delete(group.agency._id);
                                    } else {
                                      newSet.add(group.agency._id);
                                    }
                                    return newSet;
                                  });
                                }}
                              >
                                <ChevronDown
                                  className={`w-3 h-3 transition-transform duration-200 ease-in-out ${
                                    isAgencyExpanded ? "rotate-180" : ""
                                  }`}
                                />
                              </div>
                            )}
                          </div>

                          {/* Agency Merchants (nested under agency) */}
                          {hasMerchants && (
                            <div
                              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                                isAgencyExpanded
                                  ? "max-h-[300px] opacity-100"
                                  : "max-h-0 opacity-0"
                              }`}
                            >
                              {group.merchants.map((merchant) => (
                                <div
                                  key={merchant._id}
                                  className={`px-6 py-2 border-b border-gray-200 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 text-black dark:text-white text-sm transition-colors duration-150 truncate ${
                                    (selectedMerchant?._id ||
                                      selectedMerchant) === merchant._id
                                      ? "bg-gray-100 dark:bg-gray-800 font-semibold"
                                      : ""
                                  }`}
                                  title={merchant.name}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedMerchant(merchant);
                                    setSearchQuery("");
                                    setDropdown(false);
                                    switchMerchant(merchant);
                                  }}
                                >
                                  <span className="ml-2">
                                    └─ {merchant.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </>
            )}

            {/* Show message if no merchants available */}
            {filteredOrganizedMerchants.length === 0 && !loading && (
              <div className="px-4 py-2 text-gray-400 dark:text-gray-500 text-sm text-center">
                {searchQuery.trim()
                  ? "No merchants found"
                  : "No merchants available"}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
