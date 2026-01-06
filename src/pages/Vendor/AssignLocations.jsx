import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Search,
  X,
  Trash,
  ChevronDown,
  ChevronUp,
  Save,
  LoaderCircle,
} from "lucide-react";
import PageHeader from "../../components/PageHeader";
import FormTextInput from "../../components/ui/FormTextInput";
import FormSelectInput from "../../components/ui/FormSelectInput";
import MultiSelectBox from "../../components/ui/MultiSelectBox";
import CustomTagsInput from "../../components/ui/CustomTagsInput";
import Modal from "../../components/ui/Modal";
import toast, { Toaster } from "react-hot-toast";
import api from "../../lib/api";
import { getIndustryDrd } from "../../services/industryService";

export default function AssignLocations() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    vendorId,
    vendorName,
    industryId,
    industryName,
    countryId,
    countryName,
    isEditExistingLocations,
  } = location.state || {};

  // Redirect if no state data
  useEffect(() => {
    if (!location.state) {
      toast.error("Invalid access. Please select an industry first.");
      navigate("/settings/vendor");
    }
  }, [location.state, navigate]);

  const [searchType, setSearchType] = useState("State");
  const [radius, setRadius] = useState("");
  const [selectedStates, setSelectedStates] = useState([]);
  const [states, setStates] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedZipCodes, setSelectedZipCodes] = useState([]);
  const [copyToIndustry, setCopyToIndustry] = useState(false);
  const [targetIndustries, setTargetIndustries] = useState([]);
  const [selectedTargetIndustry, setSelectedTargetIndustry] = useState("");
  const [cityName, setCityName] = useState([]);
  const [cityAlias, setCityAlias] = useState([]);
  const [zipCodes, setZipCodes] = useState([]);
  const [selectedCitiesForCityTab, setSelectedCitiesForCityTab] = useState([]);
  const [selectedStatesForCityTab, setSelectedStatesForCityTab] = useState("");
  const [selectedStateForCityAlias, setSelectedStateForCityAlias] =
    useState("");
  const [aliasesFromAPI, setAliasesFromAPI] = useState([]);
  const [selectedAliasesForCityAlias, setSelectedAliasesForCityAlias] =
    useState([]);
  const [isLoadingAliases, setIsLoadingAliases] = useState(false);
  const [citiesFromAPI, setCitiesFromAPI] = useState([]);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [stateSearchData, setStateSearchData] = useState([]);
  const [expandedStateCards, setExpandedStateCards] = useState({});
  const [citySearchData, setCitySearchData] = useState([]);
  const [expandedCityCards, setExpandedCityCards] = useState({});
  const [cityAliasSearchData, setCityAliasSearchData] = useState([]);
  const [expandedCityAliasCards, setExpandedCityAliasCards] = useState({});
  const [zipSearchData, setZipSearchData] = useState([]);
  const [expandedZipCards, setExpandedZipCards] = useState({});
  const [vendorIndustries, setVendorIndustries] = useState([]);
  const [industriesWithLocations, setIndustriesWithLocations] = useState([]);
  const [isLoadingVendorIndustries, setIsLoadingVendorIndustries] =
    useState(false);
  const [showIndustryDropdown, setShowIndustryDropdown] = useState(false);
  const industryDropdownRef = useRef(null);
  const [existingAssignedStateData, setExistingAssignedStateData] = useState(
    []
  );
  const [isLoadingExistingAssignments, setIsLoadingExistingAssignments] =
    useState(false);
  const [expandedExistingAssignedStates, setExpandedExistingAssignedStates] =
    useState({});
  const [expandedSearchResults, setExpandedSearchResults] = useState({});
  const [showDeleteCityModal, setShowDeleteCityModal] = useState(false);
  const [selectedCityForDelete, setSelectedCityForDelete] = useState(null);
  const [isDeletingCity, setIsDeletingCity] = useState(false);
  const [showDeleteStateModal, setShowDeleteStateModal] = useState(false);
  const [selectedStateForDelete, setSelectedStateForDelete] = useState(null);
  const [isDeletingState, setIsDeletingState] = useState(false);
  const cancelButtonRef = useRef(null);

  // Use cities from API instead of static data for City tab
  const filteredCitiesForCityTab = citiesFromAPI;

  // Helper function to prevent duplicates in cityName array (case-insensitive)
  const setCityNameWithoutDuplicates = (newTags) => {
    if (!Array.isArray(newTags)) {
      setCityName([]);
      return;
    }
    // Remove duplicates case-insensitively
    const seen = new Set();
    const uniqueTags = newTags.filter((tag) => {
      const normalized = tag.trim().toLowerCase();
      if (seen.has(normalized)) {
        return false;
      }
      seen.add(normalized);
      return true;
    });
    setCityName(uniqueTags);
  };

  // Helper function to prevent duplicates in cityAlias array (case-insensitive)
  const setCityAliasWithoutDuplicates = (newTags) => {
    if (!Array.isArray(newTags)) {
      setCityAlias([]);
      return;
    }
    // Remove duplicates case-insensitively
    const seen = new Set();
    const uniqueTags = newTags.filter((tag) => {
      const normalized = tag.trim().toLowerCase();
      if (seen.has(normalized)) {
        return false;
      }
      seen.add(normalized);
      return true;
    });
    setCityAlias(uniqueTags);
  };

  // Helper function to prevent duplicates in zipCodes array (case-insensitive)
  const setZipCodesWithoutDuplicates = (newTags) => {
    if (!Array.isArray(newTags)) {
      setZipCodes([]);
      return;
    }
    // Remove duplicates case-insensitively
    const seen = new Set();
    const uniqueTags = newTags.filter((tag) => {
      const normalized = tag.trim().toLowerCase();
      if (seen.has(normalized)) {
        return false;
      }
      seen.add(normalized);
      return true;
    });
    setZipCodes(uniqueTags);
  };

  // Clear tab-specific selections when search type changes
  // NOTE: Do NOT clear stateSearchData / citySearchData / zipSearchData here,
  // so previously searched cards remain visible across tabs.
  useEffect(() => {
    setSearchResults([]);
    setSelectedZipCodes([]);
    setSelectedCitiesForCityTab([]);
    setSelectedStatesForCityTab("");
    setSelectedStateForCityAlias("");
    setSelectedAliasesForCityAlias([]);
    setCitiesFromAPI([]);
    setAliasesFromAPI([]);
    setZipCodes([]);
    setCityAlias([]);
    setCityName([]);
  }, [searchType]);

  // Fetch cities from API when state is selected in City tab
  useEffect(() => {
    const fetchCitiesForState = async () => {
      if (searchType === "City" && selectedStatesForCityTab && countryId) {
        setIsLoadingCities(true);
        setCitiesFromAPI([]);
        setSelectedCitiesForCityTab([]);

        try {
          const selectedState = states.find(
            (s) => s._id === selectedStatesForCityTab
          );
          if (!selectedState) {
            setIsLoadingCities(false);
            return;
          }

          const payload = {
            type: "state",
            locations: selectedState.name,
            radiusInMeters: null,
            state_mongo_id: selectedStatesForCityTab,
            country_mongo_id: countryId,
          };

          const response = await api.post(
            "vendor/domain_prime_time/get_location_details",
            payload
          );

          if (
            response &&
            (response.status === 200 || response.status === 201) &&
            response?.data?.success !== false
          ) {
            let cities = [];

            // Handle different response structures
            if (
              response?.data?.success &&
              Array.isArray(response?.data?.data)
            ) {
              // New state search response structure - can have multiple states
              const stateDataArray = response.data.data || [];
              stateDataArray.forEach((stateData) => {
                if (
                  stateData?.data?.cities &&
                  Array.isArray(stateData.data.cities)
                ) {
                  cities = [...cities, ...stateData.data.cities];
                }
              });
            } else if (
              response?.data?.data?.cities &&
              Array.isArray(response?.data?.data?.cities)
            ) {
              cities = response.data.data.cities;
            } else if (Array.isArray(response?.data?.data)) {
              // Check if it's an array of cities
              cities = response.data.data;
            }

            // Normalize cities to ensure they have _id property
            // If cities don't have _id, use city_id or create a unique identifier
            const usedIds = new Set();
            const normalizedCities = cities.map((city, index) => {
              // Ensure each city has a unique _id
              let cityId = city._id;

              if (!cityId) {
                // Try different possible ID fields
                cityId = city.city_id?._id || city.city_id || city.id;
              }

              // Ensure name property exists
              const cityName =
                city.name ||
                city.city_name ||
                city.city_id?.name ||
                `City ${index}`;

              // If still no ID, create a unique one using name and index
              if (!cityId) {
                cityId = `${cityName}_${index}`;
              }

              // Ensure ID is unique - if duplicate found, append index
              let finalId = cityId;
              let counter = 0;
              while (usedIds.has(finalId)) {
                finalId = `${cityId}_${counter}`;
                counter++;
              }
              usedIds.add(finalId);

              return {
                ...city,
                _id: finalId,
                name: cityName,
              };
            });

            setCitiesFromAPI(normalizedCities);
          } else {
            setCitiesFromAPI([]);
          }
        } catch (err) {
          console.error("Error fetching cities for state:", err);
          setCitiesFromAPI([]);
          toast.error("Failed to fetch cities");
        } finally {
          setIsLoadingCities(false);
        }
      }
    };

    fetchCitiesForState();
  }, [selectedStatesForCityTab, searchType, countryId, states]);

  // Fetch aliases from API when state is selected in City Alias tab
  useEffect(() => {
    const fetchAliasesForState = async () => {
      if (
        searchType === "City Alias" &&
        selectedStateForCityAlias &&
        countryId
      ) {
        setIsLoadingAliases(true);
        setAliasesFromAPI([]);
        setSelectedAliasesForCityAlias([]);

        try {
          const selectedState = states.find(
            (s) => s._id === selectedStateForCityAlias
          );
          if (!selectedState) {
            setIsLoadingAliases(false);
            return;
          }

          const payload = {
            type: "state",
            locations: selectedState.name,
            radiusInMeters: null,
            state_mongo_id: selectedStateForCityAlias,
            country_mongo_id: countryId,
          };

          const response = await api.post(
            "vendor/domain_prime_time/get_location_details",
            payload
          );

          if (
            response &&
            (response.status === 200 || response.status === 201) &&
            response?.data?.success !== false
          ) {
            let cities = [];

            // Handle different response structures
            if (
              response?.data?.success &&
              Array.isArray(response?.data?.data)
            ) {
              // New state search response structure - can have multiple states
              const stateDataArray = response.data.data || [];
              stateDataArray.forEach((stateData) => {
                if (
                  stateData?.data?.cities &&
                  Array.isArray(stateData.data.cities)
                ) {
                  cities = [...cities, ...stateData.data.cities];
                }
              });
            } else if (
              response?.data?.data?.cities &&
              Array.isArray(response?.data?.data?.cities)
            ) {
              cities = response.data.data.cities;
            } else if (Array.isArray(response?.data?.data)) {
              // Check if it's an array of cities
              cities = response.data.data;
            }

            // Extract all unique aliases from cities
            const aliasSet = new Set();
            cities.forEach((city) => {
              if (city?.alias) {
                // Split comma-separated aliases
                const aliases = city.alias
                  .split(",")
                  .map((a) => a.trim())
                  .filter(Boolean);
                aliases.forEach((alias) => {
                  aliasSet.add(alias);
                });
              }
            });

            // Convert to array of objects with _id and name
            const aliasesArray = Array.from(aliasSet).map((alias, index) => ({
              _id: `alias_${index}_${alias}`,
              name: alias,
            }));

            setAliasesFromAPI(aliasesArray);
          } else {
            setAliasesFromAPI([]);
          }
        } catch (err) {
          console.error("Error fetching aliases for state:", err);
          setAliasesFromAPI([]);
          toast.error("Failed to fetch aliases");
        } finally {
          setIsLoadingAliases(false);
        }
      }
    };

    fetchAliasesForState();
  }, [selectedStateForCityAlias, searchType, countryId, states]);

  // Sync selected aliases from multiselector to CustomTagsInput
  useEffect(() => {
    if (searchType === "City Alias" && aliasesFromAPI.length > 0) {
      // Get selected alias names from multiselector
      const selectedAliasNames = selectedAliasesForCityAlias
        .map((aliasId) => {
          const alias = aliasesFromAPI.find((a) => a._id === aliasId);
          return alias?.name;
        })
        .filter(Boolean);

      // Get current manual tags that are NOT in the multiselector options
      const manualTags = (cityAlias || []).filter((tag) => {
        // Check if this tag exists in aliasesFromAPI
        const existsInAPI = aliasesFromAPI.some(
          (a) => a.name.trim() === tag.trim()
        );
        return !existsInAPI;
      });

      // Combine selected aliases from multiselector with manual tags
      const combinedAliases = [...selectedAliasNames, ...manualTags];

      // Update cityAlias only if it's different to avoid infinite loops
      const currentAliases = cityAlias || [];
      const currentAliasesSet = new Set(
        currentAliases.map((a) => a.trim().toLowerCase())
      );
      const combinedAliasesSet = new Set(
        combinedAliases.map((a) => a.trim().toLowerCase())
      );

      // Check if sets are different
      if (
        currentAliasesSet.size !== combinedAliasesSet.size ||
        !Array.from(combinedAliasesSet).every((alias) =>
          currentAliasesSet.has(alias)
        )
      ) {
        // Use wrapper function to prevent duplicates
        setCityAliasWithoutDuplicates(combinedAliases);
      }
    }
  }, [selectedAliasesForCityAlias, aliasesFromAPI, searchType]);

  // Sync manual tag removals back to multiselector (only for API aliases)
  useEffect(() => {
    if (searchType === "City Alias" && cityAlias && aliasesFromAPI.length > 0) {
      const currentAliasNames = new Set(
        (cityAlias || []).map((a) => a.trim().toLowerCase())
      );

      // Find selected aliases that are no longer in cityAlias
      const aliasesToRemove = selectedAliasesForCityAlias.filter((aliasId) => {
        const alias = aliasesFromAPI.find((a) => a._id === aliasId);
        return alias && !currentAliasNames.has(alias.name.trim().toLowerCase());
      });

      // If there are aliases to remove from multiselector, update it
      if (aliasesToRemove.length > 0) {
        setSelectedAliasesForCityAlias((prev) =>
          prev.filter((id) => !aliasesToRemove.includes(id))
        );
      }
    }
  }, [cityAlias, aliasesFromAPI, searchType]);

  // Sync selected cities from multiselector to CustomTagsInput
  useEffect(() => {
    if (searchType === "City" && citiesFromAPI.length > 0) {
      // Get selected city names from multiselector
      const selectedCityNames = selectedCitiesForCityTab
        .map((cityId) => {
          const city = citiesFromAPI.find((c) => c._id === cityId);
          return city?.name;
        })
        .filter(Boolean);

      // Get current manual tags that are NOT in the multiselector options
      const manualTags = (cityName || []).filter((tag) => {
        // Check if this tag exists in citiesFromAPI
        const existsInAPI = citiesFromAPI.some(
          (c) => c.name.trim() === tag.trim()
        );
        return !existsInAPI;
      });

      // Combine selected cities from multiselector with manual tags
      const combinedCities = [...selectedCityNames, ...manualTags];

      // Update cityName only if it's different to avoid infinite loops
      const currentCities = cityName || [];
      const currentCitiesSet = new Set(
        currentCities.map((c) => c.trim().toLowerCase())
      );
      const combinedCitiesSet = new Set(
        combinedCities.map((c) => c.trim().toLowerCase())
      );

      // Check if sets are different
      if (
        currentCitiesSet.size !== combinedCitiesSet.size ||
        !Array.from(combinedCitiesSet).every((city) =>
          currentCitiesSet.has(city)
        )
      ) {
        // Use wrapper function to prevent duplicates
        setCityNameWithoutDuplicates(combinedCities);
      }
    }
  }, [selectedCitiesForCityTab, citiesFromAPI, searchType]);

  // Sync manual tag removals back to multiselector (only for API cities)
  useEffect(() => {
    if (searchType === "City" && cityName && citiesFromAPI.length > 0) {
      const currentCityNames = new Set(
        (cityName || []).map((c) => c.trim().toLowerCase())
      );

      // Find selected cities that are no longer in cityName
      const citiesToRemove = selectedCitiesForCityTab.filter((cityId) => {
        const city = citiesFromAPI.find((c) => c._id === cityId);
        return city && !currentCityNames.has(city.name.trim().toLowerCase());
      });

      // If there are cities to remove from multiselector, update it
      if (citiesToRemove.length > 0) {
        setSelectedCitiesForCityTab((prev) =>
          prev.filter((id) => !citiesToRemove.includes(id))
        );
      }
    }
  }, [cityName, citiesFromAPI, searchType]);

  // Initialize expanded state for new cards (default to closed)
  useEffect(() => {
    if (Array.isArray(stateSearchData) && stateSearchData.length > 0) {
      setExpandedStateCards((prev) => {
        const updated = { ...prev };
        stateSearchData.forEach((_, index) => {
          if (updated[index] === undefined) {
            updated[index] = false; // Default to closed
          }
        });
        return updated;
      });
    }
  }, [stateSearchData]);

  // Initialize expanded state for new city cards (default to closed)
  useEffect(() => {
    if (Array.isArray(citySearchData) && citySearchData.length > 0) {
      setExpandedCityCards((prev) => {
        const updated = { ...prev };
        citySearchData.forEach((_, index) => {
          if (updated[index] === undefined) {
            updated[index] = false; // Default to closed
          }
        });
        return updated;
      });
    }
  }, [citySearchData]);

  // Initialize expanded state for new zip cards (default to closed)
  useEffect(() => {
    if (Array.isArray(zipSearchData) && zipSearchData.length > 0) {
      setExpandedZipCards((prev) => {
        const updated = { ...prev };
        zipSearchData.forEach((_, index) => {
          if (updated[index] === undefined) {
            updated[index] = false; // Default to closed
          }
        });
        return updated;
      });
    }
  }, [zipSearchData]);

  // Auto-select all zip codes from state cards by default
  useEffect(() => {
    if (Array.isArray(stateSearchData) && stateSearchData.length > 0) {
      const allZipCodes = [];
      stateSearchData.forEach((stateData) => {
        if (stateData?.data?.zips && Array.isArray(stateData.data.zips)) {
          const stateZipCodes = stateData.data.zips.map((zip) => zip.zip);
          allZipCodes.push(...stateZipCodes);
        }
      });
      // Only update if we have zip codes and they're different from current selection
      if (allZipCodes.length > 0) {
        setSelectedZipCodes((prev) => {
          // Check if all zip codes are already selected
          const allSelected = allZipCodes.every((zip) => prev.includes(zip));
          if (!allSelected) {
            return [...new Set([...prev, ...allZipCodes])]; // Merge and remove duplicates
          }
          return prev;
        });
      }
    }
  }, [stateSearchData]);

  // Auto-select all zip codes from city cards by default
  useEffect(() => {
    if (Array.isArray(citySearchData) && citySearchData.length > 0) {
      const allZipCodes = [];
      citySearchData.forEach((cityData) => {
        if (cityData?.data?.zips && Array.isArray(cityData.data.zips)) {
          const cityZipCodes = cityData.data.zips.map((zip) => zip.zip);
          allZipCodes.push(...cityZipCodes);
        }
      });
      // Only update if we have zip codes and they're different from current selection
      if (allZipCodes.length > 0) {
        setSelectedZipCodes((prev) => {
          // Check if all zip codes are already selected
          const allSelected = allZipCodes.every((zip) => prev.includes(zip));
          if (!allSelected) {
            return [...new Set([...prev, ...allZipCodes])]; // Merge and remove duplicates
          }
          return prev;
        });
      }
    }
  }, [citySearchData]);

  // Auto-select all zip codes from zip cards by default
  useEffect(() => {
    if (Array.isArray(zipSearchData) && zipSearchData.length > 0) {
      const allZipCodes = [];
      zipSearchData.forEach((zipData) => {
        if (zipData?.data?.zips && Array.isArray(zipData.data.zips)) {
          const zipZipCodes = zipData.data.zips.map((zip) => zip.zip);
          allZipCodes.push(...zipZipCodes);
        }
      });
      // Only update if we have zip codes and they're different from current selection
      if (allZipCodes.length > 0) {
        setSelectedZipCodes((prev) => {
          // Check if all zip codes are already selected
          const allSelected = allZipCodes.every((zip) => prev.includes(zip));
          if (!allSelected) {
            return [...new Set([...prev, ...allZipCodes])]; // Merge and remove duplicates
          }
          return prev;
        });
      }
    }
  }, [zipSearchData]);

  // Clear selected cities when state changes in City tab
  useEffect(() => {
    if (searchType === "City") {
      setSelectedCitiesForCityTab([]);
    }
  }, [selectedStatesForCityTab, searchType]);

  useEffect(() => {
    if (countryId) {
      fetchStates();
    }
    fetchIndustries();
    // Only fetch existing locations when in edit mode (not when adding new locations)
    if (vendorId && industryId && isEditExistingLocations) {
      fetchExistingIndustryLocations();
    }
  }, [countryId, isEditExistingLocations]);

  const fetchExistingIndustryLocations = async () => {
    if (!vendorId || !industryId) {
      return;
    }

    setIsLoadingExistingAssignments(true);
    try {
      const response = await api.get(
        `vendor/${vendorId}/get_industry_locations/${industryId}`
      );

      if (response.status === 200 || response.status === 201) {
        const rows = Array.isArray(response?.data?.data)
          ? response.data.data
          : [];

        // Group by state and collect cities with their own zip codes and aliases
        const stateMap = new Map();

        rows.forEach((row) => {
          const stateObj = row.state_id || {};
          const stateKey =
            stateObj._id || stateObj.id || stateObj.state_id || "unknown";
          const stateName = stateObj.name || "Unknown State";
          const stateShortName = stateObj.short_name || stateObj.shortName;

          const cityObj = row.city_id || {};
          const cityName =
            cityObj.name || row.city_name || row.city || "Unknown City";
          const alias =
            cityObj.alias ||
            cityObj.aliases ||
            row.alias ||
            row.city_alias ||
            "";
          const zipCode = row.zip || row.zip_code || "";

          if (!stateMap.has(stateKey)) {
            stateMap.set(stateKey, {
              stateId: stateKey,
              stateName,
              stateShortName,
              // cityMap keeps per‑city details so we can render city cards with zips
              cityMap: new Map(),
              aliases: new Set(),
              zips: new Set(), // all zips in this state (union of city zips)
            });
          }

          const entry = stateMap.get(stateKey);
          // Track state‑level sets
          if (alias) entry.aliases.add(alias);
          if (zipCode) entry.zips.add(zipCode);

          // Track city‑level data (name, alias, zips)
          if (cityName) {
            if (!entry.cityMap.has(cityName)) {
              entry.cityMap.set(cityName, {
                name: cityName,
                alias: alias || "",
                zips: new Set(),
              });
            }
            const cityEntry = entry.cityMap.get(cityName);
            if (alias) {
              // Prefer first non‑empty alias
              if (!cityEntry.alias) {
                cityEntry.alias = alias;
              }
            }
            if (zipCode) {
              cityEntry.zips.add(zipCode);
            }
          }
        });

        const groupedByState = Array.from(stateMap.values()).map((item) => ({
          stateId: item.stateId,
          stateName: item.stateName,
          stateShortName: item.stateShortName,
          // Convert cityMap to array of city objects with their own zips
          cities: Array.from(item.cityMap.values()).map((city) => ({
            name: city.name,
            alias: city.alias,
            zips: Array.from(city.zips),
          })),
          aliases: Array.from(item.aliases),
          zips: Array.from(item.zips),
        }));

        setExistingAssignedStateData(groupedByState);
      } else {
        setExistingAssignedStateData([]);
      }
    } catch (err) {
      console.error("Error fetching existing industry locations:", err);
      setExistingAssignedStateData([]);
    } finally {
      setIsLoadingExistingAssignments(false);
    }
  };

  const fetchIndustries = async () => {
    try {
      const res = await getIndustryDrd();
      if (res.status === 200 && res.data?.success) {
        const industriesList =
          res.data?.data?.industries || res.data?.data || [];
        // Filter out the current industry
        const filteredIndustries = industriesList.filter(
          (ind) => ind._id !== industryId
        );
        setTargetIndustries(filteredIndustries);
      }
    } catch (err) {
      console.error("Error fetching industries:", err);
    }
  };

  // Fetch vendor industries when checkbox is checked
  const fetchVendorIndustries = async () => {
    if (!vendorId) {
      toast.error("Vendor ID is missing");
      return;
    }

    setIsLoadingVendorIndustries(true);
    try {
      const response = await api.get(`vendor/${vendorId}`);
      if (response.status === 200 && response?.data?.success) {
        const vendorData = response?.data?.data || {};

        // Get all industries from vendor
        let allIndustries = [];
        if (
          Array.isArray(vendorData?.industries) &&
          vendorData.industries.length > 0
        ) {
          allIndustries = vendorData.industries
            .map((ind) => {
              // Handle different industry data structures
              const industryId =
                ind.id || ind._id || ind.industry_id?._id || ind.industry_id;
              const industryName =
                ind.name ||
                ind.industry_name ||
                ind.industry_id?.name ||
                ind.industry?.name ||
                "Unknown";
              return {
                _id: industryId,
                name: industryName,
              };
            })
            .filter((ind) => ind._id); // Filter out entries without IDs
        }

        // Get industries that have locations
        const industriesWithLocationsIds = [];
        if (Array.isArray(vendorData?.industries_has_locations)) {
          industriesWithLocationsIds.push(
            ...vendorData.industries_has_locations
          );
        } else if (
          Array.isArray(vendorData?.industries_with_unique_locations)
        ) {
          const industryIds = vendorData.industries_with_unique_locations.map(
            (item) => item.industry_id
          );
          industriesWithLocationsIds.push(...industryIds);
        }

        // Categorize industries
        const withLocations = allIndustries.filter((ind) =>
          industriesWithLocationsIds.includes(ind._id)
        );
        const withoutLocations = allIndustries.filter(
          (ind) => !industriesWithLocationsIds.includes(ind._id)
        );

        // Filter out current industry from both lists
        const filteredWithLocations = withLocations.filter(
          (ind) => ind._id !== industryId
        );
        const filteredWithoutLocations = withoutLocations.filter(
          (ind) => ind._id !== industryId
        );

        setVendorIndustries(filteredWithoutLocations);
        setIndustriesWithLocations(filteredWithLocations);
      } else {
        toast.error("Failed to fetch vendor industries");
        setVendorIndustries([]);
        setIndustriesWithLocations([]);
      }
    } catch (err) {
      console.error("Error fetching vendor industries:", err);
      toast.error(
        err?.response?.data?.message || "Failed to fetch vendor industries"
      );
      setVendorIndustries([]);
      setIndustriesWithLocations([]);
    } finally {
      setIsLoadingVendorIndustries(false);
    }
  };

  // Fetch vendor industries when checkbox is checked
  useEffect(() => {
    if (copyToIndustry && vendorId) {
      fetchVendorIndustries();
    } else {
      setShowIndustryDropdown(false);
      setSelectedTargetIndustry("");
      setVendorIndustries([]);
      setIndustriesWithLocations([]);
    }
  }, [copyToIndustry, vendorId]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        industryDropdownRef.current &&
        !industryDropdownRef.current.contains(event.target)
      ) {
        setShowIndustryDropdown(false);
      }
    };

    if (showIndustryDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showIndustryDropdown]);

  const fetchStates = async () => {
    try {
      const response = await api.get(`location_db/states/${countryId}`);
      if (response.status === 200 || response.status === 201) {
        setStates(response?.data?.data || []);
      }
    } catch (err) {
      console.error("Error fetching states:", err);
    }
  };

  const handleSearch = async () => {
    if (!countryId) {
      toast.error("Country is required");
      return;
    }

    setIsSearching(true);
    let allResults = [];
    try {
      switch (searchType) {
        case "State":
          if (selectedStates.length === 0) {
            toast.error("Please select at least one state");
            setIsSearching(false);
            return;
          }
          // Get all selected state names as comma-separated string
          const selectedStateNames = selectedStates
            .map((stateId) => {
              const state = states.find((s) => s._id === stateId);
              return state?.name;
            })
            .filter(Boolean)
            .join(",");

          const payload = {
            type: "state",
            locations: selectedStateNames,
            radiusInMeters: null,
            state_mongo_id: null,
            country_mongo_id: countryId,
          };

          try {
            const response = await api.post(
              "vendor/domain_prime_time/get_location_details",
              payload
            );
            if (
              response &&
              (response.status === 200 || response.status === 201)
            ) {
              // Check if response indicates an error (only if success is explicitly false)
              if (response?.data?.success === false) {
                console.warn(
                  "Error in response for states:",
                  response?.data?.message
                );
                allResults = [];
                setStateSearchData(null);
              } else {
                // Handle state search response structure
                let results = [];
                let stateDataArray = [];
                try {
                  if (
                    response?.data?.success &&
                    Array.isArray(response?.data?.data)
                  ) {
                    // New state search response structure - can have multiple states
                    stateDataArray = response.data.data || [];
                    // Extract zips from all states for the results list
                    stateDataArray.forEach((stateData) => {
                      if (stateData?.data?.zips) {
                        const stateZips = stateData.data.zips.map((zip) => ({
                          zip: zip.zip,
                          zip_population: zip.zip_population,
                          zip_latitude: zip.zip_latitude,
                          zip_longitude: zip.zip_longitude,
                        }));
                        results = [...results, ...stateZips];
                      }
                    });
                  } else if (Array.isArray(response?.data)) {
                    // Direct array response
                    results = response.data;
                  } else if (Array.isArray(response?.data?.data)) {
                    // Nested data array: { data: [...] }
                    results = response.data.data;
                  } else if (response?.data?.data !== undefined) {
                    // Single object in data field
                    results = Array.isArray(response.data.data)
                      ? response.data.data
                      : [response.data.data];
                  } else if (response?.data && !response?.data?.success) {
                    // If data exists but doesn't have success field, might be direct data
                    results = Array.isArray(response.data)
                      ? response.data
                      : [response.data];
                  }
                  allResults = results;
                  setStateSearchData(stateDataArray);

                  // Check for missing states
                  if (selectedStateNames) {
                    // Extract state names from payload (comma-separated)
                    const requestedStates = selectedStateNames
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean);

                    // Extract state names from response (case-insensitive comparison)
                    const returnedStates = stateDataArray
                      .map((stateData) => stateData?.name?.trim())
                      .filter(Boolean)
                      .map((s) => s.toLowerCase());

                    // Find missing states (case-insensitive comparison)
                    const missingStates = requestedStates.filter(
                      (state) => !returnedStates.includes(state.toLowerCase())
                    );

                    // Show message for each missing state
                    if (missingStates.length > 0) {
                      missingStates.forEach((stateName) => {
                        toast.error(`${stateName} has no records`);
                      });
                    }
                  }
                } catch (parseErr) {
                  console.warn("Error parsing response:", parseErr);
                  allResults = [];
                  setStateSearchData([]);
                }
              }
            }
          } catch (err) {
            console.error("Error searching for states:", err);
            setStateSearchData([]);
            throw err;
          }
          break;
        case "City":
          if (!selectedStatesForCityTab) {
            toast.error("Please select a state");
            setIsSearching(false);
            return;
          }
          // Use cityName array directly since it already contains selected cities (synced from multiselector) + manual entries
          // Deduplicate to prevent duplicate API calls
          const allCityNames = [
            ...new Set(
              (cityName || []).map((name) => name.trim()).filter(Boolean)
            ),
          ];

          if (allCityNames.length === 0) {
            toast.error("Please select or enter at least one city");
            setIsSearching(false);
            return;
          }

          // Filter out cities that don't exist in citiesFromAPI (invalid cities)
          const validCityNames = allCityNames.filter((cityNameItem) => {
            const existsInAPI = citiesFromAPI.some(
              (c) =>
                c.name.trim().toLowerCase() ===
                cityNameItem.trim().toLowerCase()
            );
            return existsInAPI;
          });

          if (validCityNames.length === 0) {
            toast.error("Please select or enter at least one valid city");
            setIsSearching(false);
            return;
          }

          try {
            // Use selected state's ID for state_mongo_id
            const stateIdForCity = selectedStatesForCityTab;

            // Make separate API call for each city to create separate cards
            const cityDataArray = [];
            const allCityResults = [];

            for (const cityNameItem of validCityNames) {
              try {
                const cityPayload = {
                  type: "city",
                  locations: cityNameItem, // Single city name
                  radiusInMeters: radius || null,
                  state_mongo_id: stateIdForCity,
                  country_mongo_id: countryId,
                };

                const cityResponse = await api.post(
                  "vendor/domain_prime_time/get_location_details",
                  cityPayload
                );

                if (
                  cityResponse &&
                  (cityResponse.status === 200 || cityResponse.status === 201)
                ) {
                  // Check if response has error in body
                  if (
                    cityResponse?.data?.error ||
                    cityResponse?.data?.status === "error" ||
                    cityResponse?.data?.success === false
                  ) {
                    const errorMsg =
                      cityResponse?.data?.message || "Error in response";
                    console.warn(
                      `Error in city search response for ${cityNameItem}:`,
                      errorMsg
                    );
                    // Continue with next city instead of stopping
                    continue;
                  } else {
                    // Handle city search response structure
                    try {
                      if (
                        cityResponse?.data?.success &&
                        Array.isArray(cityResponse?.data?.data)
                      ) {
                        // City search response structure - should have one entry per city
                        const responseData = cityResponse.data.data || [];
                        if (responseData.length > 0) {
                          // Use the first entry (should be the city we searched for)
                          const cityData = responseData[0];
                          cityDataArray.push(cityData);

                          // Extract zips for results list
                          if (cityData?.data?.zips) {
                            const cityZips = cityData.data.zips.map((zip) => ({
                              zip: zip.zip,
                              zip_population: zip.zip_population,
                              zip_latitude: zip.zip_latitude,
                              zip_longitude: zip.zip_longitude,
                            }));
                            allCityResults.push(...cityZips);
                          }
                        }
                      } else if (Array.isArray(cityResponse?.data?.data)) {
                        // Nested data array: { data: [...] }
                        if (cityResponse.data.data.length > 0) {
                          const cityData = cityResponse.data.data[0];
                          cityDataArray.push(cityData);
                        }
                      } else if (cityResponse?.data?.data !== undefined) {
                        // Single object in data field
                        const cityData = Array.isArray(cityResponse.data.data)
                          ? cityResponse.data.data[0]
                          : cityResponse.data.data;
                        if (cityData) {
                          cityDataArray.push(cityData);
                        }
                      }
                    } catch (parseErr) {
                      console.warn(
                        `Error parsing city response for ${cityNameItem}:`,
                        parseErr
                      );
                    }
                  }
                }
              } catch (cityErr) {
                console.error(
                  `Error searching for city ${cityNameItem}:`,
                  cityErr
                );
                // Continue with next city instead of stopping
                continue;
              }
            }

            allResults = allCityResults;
            setCitySearchData(cityDataArray);
          } catch (err) {
            console.error("Error searching for cities:", err);
            throw err;
          }
          break;
        case "City Alias":
          // Use cityAlias directly since it already contains selected aliases (synced from multiselector) + manual entries
          // Deduplicate to prevent duplicate API calls
          const allAliases = [
            ...new Set(
              (cityAlias || []).map((alias) => alias.trim()).filter(Boolean)
            ),
          ];

          if (allAliases.length === 0) {
            toast.error("Please select or enter at least one city alias");
            setIsSearching(false);
            return;
          }
          if (!selectedStateForCityAlias) {
            toast.error("Please select a state");
            setIsSearching(false);
            return;
          }

          // Filter out aliases that don't exist in aliasesFromAPI (invalid aliases)
          const validAliases = allAliases.filter((alias) => {
            const existsInAPI = aliasesFromAPI.some(
              (a) => a.name.trim().toLowerCase() === alias.trim().toLowerCase()
            );
            return existsInAPI;
          });

          if (validAliases.length === 0) {
            toast.error("Please select or enter at least one valid city alias");
            setIsSearching(false);
            return;
          }

          try {
            // Make separate API call for each city alias to create separate cards
            const cityAliasDataArray = [];
            const allCityAliasResults = [];

            for (const alias of validAliases) {
              const trimmedAlias = alias.trim();
              if (!trimmedAlias) continue;

              try {
                const cityAliasPayload = {
                  type: "city_alias",
                  locations: trimmedAlias,
                  radiusInMeters: radius || null,
                  state_mongo_id: selectedStateForCityAlias,
                  country_mongo_id: countryId,
                };

                const cityAliasResponse = await api.post(
                  "vendor/domain_prime_time/get_location_details",
                  cityAliasPayload
                );

                if (
                  cityAliasResponse &&
                  (cityAliasResponse.status === 200 ||
                    cityAliasResponse.status === 201)
                ) {
                  // Check if response has error in body
                  if (
                    cityAliasResponse?.data?.error ||
                    cityAliasResponse?.data?.status === "error" ||
                    cityAliasResponse?.data?.success === false
                  ) {
                    const errorMsg =
                      cityAliasResponse?.data?.message || "Error in response";
                    console.warn(
                      `Error in city alias search response for ${trimmedAlias}:`,
                      errorMsg
                    );
                    // Continue with next alias instead of stopping
                    continue;
                  } else {
                    // Handle city alias search response structure similar to city search
                    try {
                      if (
                        cityAliasResponse?.data?.success &&
                        Array.isArray(cityAliasResponse?.data?.data)
                      ) {
                        // City alias search response structure - should have one entry per alias
                        const responseData = cityAliasResponse.data.data || [];
                        if (responseData.length > 0) {
                          // Use the first entry (should be the alias we searched for)
                          const aliasData = responseData[0];
                          cityAliasDataArray.push(aliasData);

                          // Extract zips for results list
                          if (aliasData?.data?.zips) {
                            const aliasZips = aliasData.data.zips.map(
                              (zip) => ({
                                zip: zip.zip,
                                zip_population: zip.zip_population,
                                zip_latitude: zip.zip_latitude,
                                zip_longitude: zip.zip_longitude,
                              })
                            );
                            allCityAliasResults.push(...aliasZips);
                          }
                        }
                      } else if (Array.isArray(cityAliasResponse?.data?.data)) {
                        // Nested data array: { data: [...] }
                        if (cityAliasResponse.data.data.length > 0) {
                          const aliasData = cityAliasResponse.data.data[0];
                          cityAliasDataArray.push(aliasData);
                        }
                      } else if (cityAliasResponse?.data?.data !== undefined) {
                        // Single object in data field
                        const aliasData = Array.isArray(
                          cityAliasResponse.data.data
                        )
                          ? cityAliasResponse.data.data[0]
                          : cityAliasResponse.data.data;
                        if (aliasData) {
                          cityAliasDataArray.push(aliasData);
                        }
                      }
                    } catch (parseErr) {
                      console.warn(
                        `Error parsing city alias response for ${trimmedAlias}:`,
                        parseErr
                      );
                    }
                  }
                }
              } catch (aliasErr) {
                console.error(
                  `Error searching for city alias ${trimmedAlias}:`,
                  aliasErr
                );
                // Continue with next alias instead of stopping
                continue;
              }
            }

            allResults = allCityAliasResults;
            setCityAliasSearchData(cityAliasDataArray);
          } catch (err) {
            console.error("Error searching for city aliases:", err);
            throw err;
          }
          break;
        case "Zip":
          if (!zipCodes || zipCodes.length === 0) {
            toast.error("Please enter at least one zip code");
            setIsSearching(false);
            return;
          }
          try {
            // Join all zip codes with comma
            const zipCodesString = zipCodes
              .map((zip) => zip.trim())
              .filter((zip) => zip.length > 0)
              .join(",");

            if (!zipCodesString) {
              toast.error("Please enter at least one valid zip code");
              setIsSearching(false);
              return;
            }

            const zipPayload = {
              type: "zip",
              locations: zipCodesString,
              radiusInMeters: "",
              state_mongo_id: null,
              industries: [],
              country_mongo_id: countryId,
            };
            const zipResponse = await api.post(
              "vendor/domain_prime_time/get_location_details",
              zipPayload
            );
            if (
              zipResponse &&
              (zipResponse.status === 200 || zipResponse.status === 201)
            ) {
              // Check if response has error in body
              if (
                zipResponse?.data?.error ||
                zipResponse?.data?.status === "error" ||
                zipResponse?.data?.success === false
              ) {
                const errorMsg =
                  zipResponse?.data?.message || "Error in response";
                console.warn("Error in zip search response:", errorMsg);
                allResults = [];
                setZipSearchData([]);
              } else {
                // Handle zip search response structure similar to city search
                let results = [];
                let zipDataArray = [];
                try {
                  if (
                    zipResponse?.data?.success &&
                    Array.isArray(zipResponse?.data?.data)
                  ) {
                    // Zip search response structure - can have multiple zip entries
                    zipDataArray = zipResponse.data.data || [];
                    // Extract zips from all zip entries for the results list
                    zipDataArray.forEach((zipData) => {
                      if (zipData?.data?.zips) {
                        const zipZipCodes = zipData.data.zips.map((zip) => ({
                          zip: zip.zip,
                          zip_population: zip.zip_population,
                          zip_latitude: zip.zip_latitude,
                          zip_longitude: zip.zip_longitude,
                        }));
                        results = [...results, ...zipZipCodes];
                      }
                    });
                  } else if (Array.isArray(zipResponse?.data)) {
                    // Direct array response
                    results = zipResponse.data;
                  } else if (Array.isArray(zipResponse?.data?.data)) {
                    // Nested data array: { data: [...] }
                    results = zipResponse.data.data;
                  } else if (zipResponse?.data?.data !== undefined) {
                    // Single object in data field
                    results = Array.isArray(zipResponse.data.data)
                      ? zipResponse.data.data
                      : [zipResponse.data.data];
                  } else if (zipResponse?.data && !zipResponse?.data?.success) {
                    // If data exists but doesn't have success field, might be direct data
                    results = Array.isArray(zipResponse.data)
                      ? zipResponse.data
                      : [zipResponse.data];
                  }
                  allResults = results;
                  setZipSearchData(zipDataArray);
                } catch (parseErr) {
                  console.warn("Error parsing zip response:", parseErr);
                  allResults = [];
                  setZipSearchData([]);
                }
              }
            }
          } catch (err) {
            console.error("Error searching for zip:", err);
            throw err;
          }
          break;
        default:
          setIsSearching(false);
          return;
      }

      // Remove duplicates based on zip code
      const uniqueResults = allResults.filter(
        (result, index, self) =>
          index ===
          self.findIndex((r) => (r.zip || r._id) === (result.zip || result._id))
      );

      setSearchResults(uniqueResults);
      if (uniqueResults.length > 0) {
      }
      // Note: "No record found" is already displayed in the UI, no need for toast
    } catch (err) {
      console.error("Error searching locations:", err);
      // Only show error toast if:
      // 1. We have no results AND
      // 2. It's a real error (not just empty response)
      if (allResults.length === 0) {
        // Check if this is a network error or API error
        if (err?.response) {
          // API returned an error response (non-200 status)
          const status = err?.response?.status;
          if (status && status !== 200 && status !== 201) {
            const errorMessage = err?.response?.data?.message;
            if (errorMessage) {
              toast.error(errorMessage);
            } else {
              toast.error("Failed to search locations");
            }
          } else {
            // Status is 200/201 but error was thrown - might be response parsing issue
            // Don't show error, just log it
            console.warn("Response parsing issue:", err);
          }
        } else if (err?.message && !err.message.includes("toast")) {
          // Network or other error (but not toast-related)
          toast.error(err.message || "Failed to search locations");
        }
        // If error is toast-related or parsing-related, don't show error toast
      } else {
        // We have some results, just log the error
        console.warn(
          "Partial error during search, but some results found:",
          err
        );
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleZipCodeToggle = (zipCode) => {
    setSelectedZipCodes((prev) => {
      if (prev.includes(zipCode)) {
        return prev.filter((z) => z !== zipCode);
      } else {
        return [...prev, zipCode];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedZipCodes.length === searchResults.length) {
      setSelectedZipCodes([]);
    } else {
      setSelectedZipCodes(
        searchResults.map((result) => result.zip || result._id)
      );
    }
  };

  const handleSubmit = async () => {
    // Get all zip codes from state search data cards, city search data cards, zip search data cards, and already assigned locations
    let allZipCodes = [];

    // Collect zip codes from New Search Locations section
    if (Array.isArray(stateSearchData) && stateSearchData.length > 0) {
      // Collect zip codes from all state cards
      stateSearchData.forEach((stateData) => {
        if (stateData?.data?.zips && Array.isArray(stateData.data.zips)) {
          const stateZipCodes = stateData.data.zips.map((zip) => zip.zip);
          allZipCodes = [...allZipCodes, ...stateZipCodes];
        }
      });
    }

    if (Array.isArray(citySearchData) && citySearchData.length > 0) {
      // Collect zip codes from all city cards
      citySearchData.forEach((cityData) => {
        if (cityData?.data?.zips && Array.isArray(cityData.data.zips)) {
          const cityZipCodes = cityData.data.zips.map((zip) => zip.zip);
          allZipCodes = [...allZipCodes, ...cityZipCodes];
        }
      });
    }

    if (Array.isArray(cityAliasSearchData) && cityAliasSearchData.length > 0) {
      // Collect zip codes from all city alias cards
      cityAliasSearchData.forEach((aliasData) => {
        if (aliasData?.data?.zips && Array.isArray(aliasData.data.zips)) {
          const aliasZipCodes = aliasData.data.zips.map((zip) => zip.zip);
          allZipCodes = [...allZipCodes, ...aliasZipCodes];
        }
      });
    }

    if (Array.isArray(zipSearchData) && zipSearchData.length > 0) {
      // Collect zip codes from all zip cards
      zipSearchData.forEach((zipData) => {
        if (zipData?.data?.zips && Array.isArray(zipData.data.zips)) {
          const zipZipCodes = zipData.data.zips.map((zip) => zip.zip);
          allZipCodes = [...allZipCodes, ...zipZipCodes];
        }
      });
    }

    // Collect zip codes from Already Assigned Locations section
    if (
      Array.isArray(existingAssignedStateData) &&
      existingAssignedStateData.length > 0
    ) {
      existingAssignedStateData.forEach((stateData) => {
        // Check if zips are directly on stateData
        if (stateData?.zips && Array.isArray(stateData.zips)) {
          // zips in existingAssignedStateData are already strings, not objects
          const stateZipCodes = stateData.zips.filter(
            (zip) => typeof zip === "string"
          );
          allZipCodes = [...allZipCodes, ...stateZipCodes];
        }
        // Also collect from cities (nested structure)
        if (stateData?.cities && Array.isArray(stateData.cities)) {
          stateData.cities.forEach((city) => {
            if (city?.zips && Array.isArray(city.zips)) {
              // zips in cities are already strings, not objects
              const cityZipCodes = city.zips.filter(
                (zip) => typeof zip === "string"
              );
              allZipCodes = [...allZipCodes, ...cityZipCodes];
            }
          });
        }
      });
    }

    // Remove duplicates
    allZipCodes = [...new Set(allZipCodes)];

    if (allZipCodes.length === 0) {
      toast.error("Please select at least one location");
      return;
    }

    if (!vendorId) {
      toast.error("Vendor ID is missing");
      return;
    }

    if (!industryId) {
      toast.error("Industry ID is missing");
      return;
    }

    if (!countryId) {
      toast.error("Country ID is missing");
      return;
    }

    try {
      setIsSubmitting(true);
      // Prepare industries array - include current industry and target industry if copying
      const industriesArray = [industryId];
      if (copyToIndustry && selectedTargetIndustry) {
        industriesArray.push(selectedTargetIndustry);
      }

      const payload = {
        industries: industriesArray,
        zips: allZipCodes,
        country_mongo_id: countryId,
      };

      const response = await api.post(
        `vendor/${vendorId}/add_update_industries_locations`,
        payload
      );
      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message || "Locations assigned successfully"
        );
        // Stay on the page instead of navigating away
        // Refresh the existing industry locations immediately after successful submission
        if (vendorId && industryId) {
          await fetchExistingIndustryLocations();
          // Clear New Search Locations since they've been added to Already Assigned Locations
          setStateSearchData([]);
          setCitySearchData([]);
          setCityAliasSearchData([]);
          setZipSearchData([]);
        }
      }
    } catch (err) {
      console.error("Error assigning locations:", err);
      toast.error(err?.response?.data?.message || "Failed to assign locations");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  // Open delete state modal
  const openDeleteStateModal = (stateIndex) => {
    const currentState = existingAssignedStateData[stateIndex];

    if (!currentState) {
      toast.error("State not found");
      return;
    }

    // Collect all zip codes from the state being deleted
    const stateZipCodes = [];
    if (currentState?.zips && Array.isArray(currentState.zips)) {
      stateZipCodes.push(
        ...currentState.zips.filter((zip) => typeof zip === "string")
      );
    }
    if (currentState?.cities && Array.isArray(currentState.cities)) {
      currentState.cities.forEach((city) => {
        if (city?.zips && Array.isArray(city.zips)) {
          stateZipCodes.push(
            ...city.zips.filter((zip) => typeof zip === "string")
          );
        }
      });
    }

    setSelectedStateForDelete({
      stateIndex,
      stateName: currentState?.stateName || "Unknown State",
      stateShortName: currentState?.stateShortName || "",
      zipCodes: [...new Set(stateZipCodes)], // Remove duplicates
    });
    setShowDeleteStateModal(true);
  };

  // Close delete state modal
  const closeDeleteStateModal = () => {
    setShowDeleteStateModal(false);
    setSelectedStateForDelete(null);
  };

  // Delete an already assigned state card and call API
  const handleDeleteExistingStateCard = async (e) => {
    e.preventDefault();
    if (!vendorId || !industryId || !countryId) {
      toast.error(
        "Missing required information (Vendor ID, Industry ID, or Country ID)"
      );
      return;
    }

    if (!selectedStateForDelete) {
      toast.error("No state selected for deletion");
      return;
    }

    const { stateIndex } = selectedStateForDelete;

    // Get the state being removed
    const currentState = existingAssignedStateData[stateIndex];

    if (!currentState) {
      toast.error("State not found");
      closeDeleteStateModal();
      return;
    }

    // Store original state for potential revert
    const originalState = existingAssignedStateData;

    setIsDeletingState(true);

    // Update state: remove the state
    const updatedData = existingAssignedStateData.filter(
      (_, index) => index !== stateIndex
    );

    // Also clean up expanded state indexes
    const updatedExpandedStates = { ...expandedExistingAssignedStates };
    delete updatedExpandedStates[stateIndex];
    const reindexed = {};
    Object.keys(updatedExpandedStates).forEach((key) => {
      const keyNum = parseInt(key);
      if (keyNum > stateIndex) {
        reindexed[keyNum - 1] = updatedExpandedStates[key];
      } else if (keyNum < stateIndex) {
        reindexed[keyNum] = updatedExpandedStates[key];
      }
    });

    // Collect all remaining zipcodes from all states (excluding the deleted state's zipcodes)
    const allRemainingZipCodes = updatedData.flatMap((state) => {
      const stateZips = [];
      // Check if zips are directly on stateData
      if (state?.zips && Array.isArray(state.zips)) {
        stateZips.push(...state.zips.filter((zip) => typeof zip === "string"));
      }
      // Also collect from cities (nested structure)
      if (state?.cities && Array.isArray(state.cities)) {
        state.cities.forEach((city) => {
          if (city?.zips && Array.isArray(city.zips)) {
            stateZips.push(
              ...city.zips.filter((zip) => typeof zip === "string")
            );
          }
        });
      }
      return stateZips;
    });

    // Remove duplicates
    const uniqueZipCodes = [...new Set(allRemainingZipCodes)];

    // Update UI state
    setExistingAssignedStateData(updatedData);
    setExpandedExistingAssignedStates(reindexed);

    // Call API with all remaining zipcodes (excluding the deleted state's zipcodes)
    try {
      const payload = {
        industries: [industryId],
        zips: uniqueZipCodes,
        country_mongo_id: countryId,
      };

      const response = await api.post(
        `vendor/${vendorId}/add_update_industries_locations`,
        payload
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message || "State removed successfully");
        closeDeleteStateModal();

        // Refresh the data from server to ensure consistency
        if (vendorId && industryId) {
          await fetchExistingIndustryLocations();
        }
      } else {
        // Revert state on error
        setExistingAssignedStateData(originalState);
        const errorMessage =
          response?.data?.message || "Unexpected response status";
        toast.error(errorMessage);
      }
    } catch (err) {
      // Revert state on error
      setExistingAssignedStateData(originalState);
      console.error("Error removing state:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to remove state";
      toast.error(errorMessage);
    } finally {
      setIsDeletingState(false);
    }
  };

  // Toggle existing assigned state row expansion (shows cities dropdown)
  const toggleExistingAssignedState = (stateIndex) => {
    setExpandedExistingAssignedStates((prev) => ({
      ...prev,
      [stateIndex]: !prev[stateIndex],
    }));
  };

  // Open delete city modal
  const openDeleteCityModal = (stateIndex, cityIndex) => {
    const currentState = existingAssignedStateData[stateIndex];
    const currentCity = currentState?.cities?.[cityIndex];

    if (!currentCity) {
      toast.error("City not found");
      return;
    }

    setSelectedCityForDelete({
      stateIndex,
      cityIndex,
      cityName: currentCity.name || "Unknown City",
      stateName: currentState?.stateName || "Unknown State",
      zipCodes: currentCity?.zips || [],
    });
    setShowDeleteCityModal(true);
  };

  // Close delete city modal
  const closeDeleteCityModal = () => {
    setShowDeleteCityModal(false);
    setSelectedCityForDelete(null);
  };

  // Delete a single city from an existing assigned state and call API
  const handleDeleteExistingCity = async (e) => {
    e.preventDefault();
    if (!vendorId || !industryId || !countryId) {
      toast.error(
        "Missing required information (Vendor ID, Industry ID, or Country ID)"
      );
      return;
    }

    if (!selectedCityForDelete) {
      toast.error("No city selected for deletion");
      return;
    }

    const { stateIndex, cityIndex } = selectedCityForDelete;

    // Get the city being removed to get its zipcodes
    const currentState = existingAssignedStateData[stateIndex];
    const currentCity = currentState?.cities?.[cityIndex];
    const cityZipCodes = currentCity?.zips || [];

    if (!currentCity) {
      toast.error("City not found");
      closeDeleteCityModal();
      return;
    }

    // Store original state for potential revert
    const originalState = existingAssignedStateData;

    setIsDeletingCity(true);

    // Update state: remove city, remove state if no cities left
    const updatedData = existingAssignedStateData
      .map((state, sIdx) => {
        if (sIdx !== stateIndex) return state;
        const cities = Array.isArray(state.cities) ? state.cities : [];
        const updatedCities = cities.filter((_, idx) => idx !== cityIndex);

        // If state has no cities left, return null to filter it out
        if (updatedCities.length === 0) {
          return null;
        }

        // Recompute state‑level zips from remaining cities
        const updatedZips = updatedCities.flatMap((city) => city?.zips || []);
        return {
          ...state,
          cities: updatedCities,
          zips: updatedZips,
        };
      })
      .filter((state) => state !== null); // Remove states with no cities

    // Collect all remaining zipcodes from all states (excluding the city's zipcodes)
    const allRemainingZipCodes = updatedData.flatMap((state) => {
      return state.cities?.flatMap((city) => city?.zips || []) || [];
    });

    // Update UI state
    setExistingAssignedStateData(updatedData);

    // Call API with all remaining zipcodes (excluding the removed city's zipcodes)
    try {
      const payload = {
        industries: [industryId],
        zips: allRemainingZipCodes,
        country_mongo_id: countryId,
      };

      const response = await api.post(
        `vendor/${vendorId}/add_update_industries_locations`,
        payload
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message || "City removed successfully");
        closeDeleteCityModal();

        // Refresh the data from server to ensure consistency
        if (vendorId && industryId) {
          await fetchExistingIndustryLocations();
        }
      } else {
        // Revert state on error
        setExistingAssignedStateData(originalState);
        const errorMessage =
          response?.data?.message || "Unexpected response status";
        toast.error(errorMessage);
      }
    } catch (err) {
      // Revert state on error
      setExistingAssignedStateData(originalState);
      console.error("Error removing city:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to remove city";
      toast.error(errorMessage);
    } finally {
      setIsDeletingCity(false);
    }
  };

  // Delete a single zip from a city in existing assigned state and call API
  const handleDeleteExistingZip = async (stateIndex, cityIndex, zipIndex) => {
    if (!vendorId || !industryId || !countryId) {
      toast.error(
        "Missing required information (Vendor ID, Industry ID, or Country ID)"
      );
      return;
    }

    // Get the zipcode being removed before updating state
    const currentState = existingAssignedStateData[stateIndex];
    const currentCity = currentState?.cities?.[cityIndex];
    const zipToRemove = currentCity?.zips?.[zipIndex];

    if (!zipToRemove) {
      toast.error("Zip code not found");
      return;
    }

    // Check if this city has only one zipcode (the one we're removing)
    const cityHasOnlyOneZip = currentCity?.zips?.length === 1;

    // Store original state for potential revert
    const originalState = existingAssignedStateData;

    // Update state: remove zipcode, remove city if it has only one zipcode, remove state if no cities left
    const updatedData = existingAssignedStateData
      .map((state, sIdx) => {
        if (sIdx !== stateIndex) return state;
        const cities = Array.isArray(state.cities) ? state.cities : [];

        // If city has only one zipcode, remove the entire city
        const updatedCities = cityHasOnlyOneZip
          ? cities.filter((_, cIdx) => cIdx !== cityIndex)
          : cities.map((city, cIdx) => {
              if (cIdx !== cityIndex) return city;
              const zips = Array.isArray(city?.zips) ? city.zips : [];
              const updatedZips = zips.filter((_, zIdx) => zIdx !== zipIndex);
              return {
                ...city,
                zips: updatedZips,
              };
            });

        // If state has no cities left, return null to filter it out
        if (updatedCities.length === 0) {
          return null;
        }

        // Recompute state‑level zips from updated cities
        const updatedStateZips = updatedCities.flatMap(
          (city) => city?.zips || []
        );
        return {
          ...state,
          cities: updatedCities,
          zips: updatedStateZips,
        };
      })
      .filter((state) => state !== null); // Remove states with no cities

    // Collect all remaining zipcodes from all states
    const allRemainingZipCodes = updatedData.flatMap((state) => {
      return state.cities?.flatMap((city) => city?.zips || []) || [];
    });

    // Update UI state
    setExistingAssignedStateData(updatedData);

    // Call API with all remaining zipcodes
    try {
      const payload = {
        industries: [industryId],
        zips: allRemainingZipCodes,
        country_mongo_id: countryId,
      };

      const response = await api.post(
        `vendor/${vendorId}/add_update_industries_locations`,
        payload
      );

      if (response.status === 200 || response.status === 201) {
        const message = cityHasOnlyOneZip
          ? "Zip code and city removed successfully"
          : "Zip code removed successfully";
        toast.success(response?.data?.message || message);

        // Refresh the data from server to ensure consistency
        if (vendorId && industryId) {
          await fetchExistingIndustryLocations();
        }
      } else {
        // Revert state on error
        setExistingAssignedStateData(originalState);
        const errorMessage =
          response?.data?.message || "Unexpected response status";
        toast.error(errorMessage);
      }
    } catch (err) {
      // Revert state on error
      setExistingAssignedStateData(originalState);
      console.error("Error removing zip code:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to remove zip code";
      toast.error(errorMessage);
    }
  };

  // Process search results into the same format as assigned locations
  const processSearchResults = () => {
    const processedResults = [];

    // Process state search data
    if (Array.isArray(stateSearchData) && stateSearchData.length > 0) {
      stateSearchData.forEach((stateData, index) => {
        const cities = stateData?.data?.cities || [];
        const zips = stateData?.data?.zips || [];
        const states = stateData?.data?.states || [];
        const stateName = stateData?.name || states[0]?.name || "Unknown";
        const stateShortName = states[0]?.short_name || "";

        // Group cities by name and collect their zips
        const cityMap = new Map();
        cities.forEach((city) => {
          const cityName = city?.name || "Unknown";
          if (!cityMap.has(cityName)) {
            cityMap.set(cityName, {
              name: cityName,
              alias: city?.alias || "",
              zips: [],
            });
          }
        });

        // Collect aliases
        const aliases = new Set();
        cities.forEach((city) => {
          if (city?.alias) {
            aliases.add(city.alias);
          }
        });

        processedResults.push({
          stateName,
          stateShortName,
          cities: Array.from(cityMap.values()),
          aliases: Array.from(aliases),
          zips: zips.map((zip) => zip?.zip || zip),
          searchDataIndex: index,
          searchType: "State",
        });
      });
    }

    // Process city search data
    if (Array.isArray(citySearchData) && citySearchData.length > 0) {
      citySearchData.forEach((cityData, index) => {
        const cities = cityData?.data?.cities || [];
        const zips = cityData?.data?.zips || [];
        const states = cityData?.data?.states || [];
        const stateName = states[0]?.name || "Unknown";
        const stateShortName = states[0]?.short_name || "";

        // Group cities by name
        const cityMap = new Map();
        cities.forEach((city) => {
          const cityName = city?.name || "Unknown";
          if (!cityMap.has(cityName)) {
            cityMap.set(cityName, {
              name: cityName,
              alias: city?.alias || "",
              zips: [],
            });
          }
        });

        // Collect aliases
        const aliases = new Set();
        cities.forEach((city) => {
          if (city?.alias) {
            aliases.add(city.alias);
          }
        });

        processedResults.push({
          stateName,
          stateShortName,
          cities: Array.from(cityMap.values()),
          aliases: Array.from(aliases),
          zips: zips.map((zip) => zip?.zip || zip),
          searchDataIndex: index,
          searchType: "City",
        });
      });
    }

    // Process city alias search data
    if (Array.isArray(cityAliasSearchData) && cityAliasSearchData.length > 0) {
      cityAliasSearchData.forEach((aliasData, index) => {
        const cities = aliasData?.data?.cities || [];
        const zips = aliasData?.data?.zips || [];
        const states = aliasData?.data?.states || [];
        const stateName = states[0]?.name || aliasData?.name || "Unknown";
        const stateShortName = states[0]?.short_name || "";
        const aliasName = aliasData?.payload?.locations || "Unknown";

        // Group cities by name
        const cityMap = new Map();
        cities.forEach((city) => {
          const cityName = city?.name || "Unknown";
          if (!cityMap.has(cityName)) {
            cityMap.set(cityName, {
              name: cityName,
              alias: city?.alias || "",
              zips: [],
            });
          }
        });

        // Collect aliases
        const aliases = new Set();
        cities.forEach((city) => {
          if (city?.alias) {
            aliases.add(city.alias);
          }
        });

        processedResults.push({
          stateName,
          stateShortName,
          cities: Array.from(cityMap.values()),
          aliases: Array.from(aliases),
          zips: zips.map((zip) => zip?.zip || zip),
          searchDataIndex: index,
          searchType: "City Alias",
          aliasName: aliasName,
        });
      });
    }

    // Process zip search data
    if (Array.isArray(zipSearchData) && zipSearchData.length > 0) {
      zipSearchData.forEach((zipData, index) => {
        const cities = zipData?.data?.cities || [];
        const zips = zipData?.data?.zips || [];
        const states = zipData?.data?.states || [];
        const stateName = states[0]?.name || "Unknown";
        const stateShortName = states[0]?.short_name || "";

        // Group cities by name
        const cityMap = new Map();
        cities.forEach((city) => {
          const cityName = city?.name || "Unknown";
          if (!cityMap.has(cityName)) {
            cityMap.set(cityName, {
              name: cityName,
              alias: city?.alias || "",
              zips: [],
            });
          }
        });

        // Collect aliases
        const aliases = new Set();
        cities.forEach((city) => {
          if (city?.alias) {
            aliases.add(city.alias);
          }
        });

        processedResults.push({
          stateName,
          stateShortName,
          cities: Array.from(cityMap.values()),
          aliases: Array.from(aliases),
          zips: zips.map((zip) => zip?.zip || zip),
          searchDataIndex: index,
          searchType: "Zip",
        });
      });
    }

    return processedResults;
  };

  // Toggle card expansion
  const toggleStateCard = (stateIndex) => {
    setExpandedStateCards((prev) => ({
      ...prev,
      [stateIndex]: prev[stateIndex] === undefined ? true : !prev[stateIndex],
    }));
  };

  // Delete a state card
  const handleDeleteStateCard = (stateIndex) => {
    setStateSearchData((prev) => {
      const updated = prev.filter((_, index) => index !== stateIndex);
      return updated;
    });
    // Also remove from expanded cards
    setExpandedStateCards((prev) => {
      const updated = { ...prev };
      delete updated[stateIndex];
      // Reindex remaining cards
      const reindexed = {};
      Object.keys(updated).forEach((key) => {
        const keyNum = parseInt(key);
        if (keyNum > stateIndex) {
          reindexed[keyNum - 1] = updated[key];
        } else if (keyNum < stateIndex) {
          reindexed[key] = updated[key];
        }
      });
      return reindexed;
    });
    toast.success("State card removed");
  };

  // Toggle city card expansion
  const toggleCityCard = (cityIndex) => {
    setExpandedCityCards((prev) => ({
      ...prev,
      [cityIndex]: prev[cityIndex] === undefined ? true : !prev[cityIndex],
    }));
  };

  // Delete a city card
  const handleDeleteCityCard = (cityIndex) => {
    setCitySearchData((prev) => {
      const updated = prev.filter((_, index) => index !== cityIndex);
      return updated;
    });
    // Also remove from expanded cards
    setExpandedCityCards((prev) => {
      const updated = { ...prev };
      delete updated[cityIndex];
      // Reindex remaining cards
      const reindexed = {};
      Object.keys(updated).forEach((key) => {
        const keyNum = parseInt(key);
        if (keyNum > cityIndex) {
          reindexed[keyNum - 1] = updated[key];
        } else if (keyNum < cityIndex) {
          reindexed[key] = updated[key];
        }
      });
      return reindexed;
    });
    toast.success("City card removed");
  };

  // Toggle zip card expansion
  const toggleZipCard = (zipIndex) => {
    setExpandedZipCards((prev) => ({
      ...prev,
      [zipIndex]: prev[zipIndex] === undefined ? true : !prev[zipIndex],
    }));
  };

  // Toggle city alias card expansion
  const toggleCityAliasCard = (aliasIndex) => {
    setExpandedCityAliasCards((prev) => ({
      ...prev,
      [aliasIndex]: prev[aliasIndex] === undefined ? true : !prev[aliasIndex],
    }));
  };

  // Delete a city alias card
  const handleDeleteCityAliasCard = (aliasIndex) => {
    setCityAliasSearchData((prev) => {
      const updated = prev.filter((_, index) => index !== aliasIndex);
      return updated;
    });
    // Also remove from expanded cards
    setExpandedCityAliasCards((prev) => {
      const updated = { ...prev };
      delete updated[aliasIndex];
      // Reindex remaining cards
      const reindexed = {};
      Object.keys(updated).forEach((key) => {
        const keyNum = parseInt(key);
        if (keyNum > aliasIndex) {
          reindexed[keyNum - 1] = updated[key];
        } else if (keyNum < aliasIndex) {
          reindexed[key] = updated[key];
        }
      });
      return reindexed;
    });
    toast.success("City alias card removed");
  };

  // Delete a zip card
  const handleDeleteZipCard = (zipIndex) => {
    setZipSearchData((prev) => {
      const updated = prev.filter((_, index) => index !== zipIndex);
      return updated;
    });
    // Also remove from expanded cards
    setExpandedZipCards((prev) => {
      const updated = { ...prev };
      delete updated[zipIndex];
      // Reindex remaining cards
      const reindexed = {};
      Object.keys(updated).forEach((key) => {
        const keyNum = parseInt(key);
        if (keyNum > zipIndex) {
          reindexed[keyNum - 1] = updated[key];
        } else if (keyNum < zipIndex) {
          reindexed[key] = updated[key];
        }
      });
      return reindexed;
    });
    toast.success("Zip card removed");
  };

  // Check if there are zip codes available from state search data, city search data, city alias search data, or zip search data
  const hasZipCodes =
    (Array.isArray(stateSearchData) &&
      stateSearchData.length > 0 &&
      stateSearchData.some((stateData) => stateData?.data?.zips?.length > 0)) ||
    (Array.isArray(citySearchData) &&
      citySearchData.length > 0 &&
      citySearchData.some((cityData) => cityData?.data?.zips?.length > 0)) ||
    (Array.isArray(cityAliasSearchData) &&
      cityAliasSearchData.length > 0 &&
      cityAliasSearchData.some(
        (aliasData) => aliasData?.data?.zips?.length > 0
      )) ||
    (Array.isArray(zipSearchData) &&
      zipSearchData.length > 0 &&
      zipSearchData.some((zipData) => zipData?.data?.zips?.length > 0));

  return (
    <div className="pb-10">
      <Toaster />
      <PageHeader
        onClick={handleBack}
        buttonTitle="Back"
        addIcon="back"
        title={
          <span className="flex items-center gap-2">Assign Locations</span>
        }
        showRefresh={false}
      />

      <div className="bg-white mb-[73px] dark:bg-gray-800 border  border-gray-200 dark:border-gray-700 rounded p-4 mt-3 space-y-3">
        {/* Header with vendor and industry info */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Assign Locations to vendor{" "}
            <span className="text-primary">{vendorName || "N/A"}</span> and
            industry{" "}
            <span className="text-primary">{industryName || "N/A"}</span>
          </h2>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={copyToIndustry}
                onChange={(e) => setCopyToIndustry(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary h-4 w-4 bg-white dark:bg-gray-700"
              />
              <span className="text-sm text-blue-600 dark:text-blue-400">
                Do you want to copy these zip codes to another industry?
              </span>
            </label>
          </div>
          {copyToIndustry && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select Target Industry
              </label>
              {isLoadingVendorIndustries ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Loading industries...
                </div>
              ) : (
                <div className="relative" ref={industryDropdownRef}>
                  <div
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 cursor-pointer"
                    onClick={() =>
                      setShowIndustryDropdown(!showIndustryDropdown)
                    }
                  >
                    <div className="p-3 flex items-center justify-between">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {selectedTargetIndustry
                          ? vendorIndustries.find(
                              (ind) => ind._id === selectedTargetIndustry
                            )?.name ||
                            industriesWithLocations.find(
                              (ind) => ind._id === selectedTargetIndustry
                            )?.name ||
                            "Select industry"
                          : "Select industry"}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-gray-500 dark:text-gray-400 transition-transform ${
                          showIndustryDropdown ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>
                  {showIndustryDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-96 overflow-y-auto">
                      {/* Industries without Locations */}
                      {vendorIndustries.length > 0 && (
                        <div className="p-2">
                          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2 px-2">
                            Industries without Locations
                          </div>
                          {vendorIndustries.map((industry) => (
                            <div
                              key={industry._id}
                              onClick={() => {
                                setSelectedTargetIndustry(industry._id);
                                setShowIndustryDropdown(false);
                              }}
                              className={`px-3 py-2 cursor-pointer text-sm rounded ${
                                selectedTargetIndustry === industry._id
                                  ? "bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300"
                                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                              }`}
                            >
                              {industry.name}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Industries with Locations */}
                      {industriesWithLocations.length > 0 && (
                        <div className="p-2 border-t border-gray-200 dark:border-gray-700">
                          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2 px-2">
                            Industries with Locations
                          </div>
                          {industriesWithLocations.map((industry) => (
                            <div
                              key={industry._id}
                              onClick={() => {
                                setSelectedTargetIndustry(industry._id);
                                setShowIndustryDropdown(false);
                              }}
                              className={`px-3 py-2 cursor-pointer text-sm rounded ${
                                selectedTargetIndustry === industry._id
                                  ? "bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300"
                                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                              }`}
                            >
                              {industry.name}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* No industries message */}
                      {vendorIndustries.length === 0 &&
                        industriesWithLocations.length === 0 && (
                          <div className="p-4 text-sm text-gray-500 dark:text-gray-400 text-center">
                            No industries available
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Search Section */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
            Search Zip Codes for{" "}
            <span className="text-primary">{countryName || "N/A"}</span>
          </h3>

          {/* Search Type Selectors */}
          <div className="flex flex-wrap gap-2 mb-4">
            {["State", "City", "City Alias", "Zip"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSearchType(type)}
                className={`px-4 py-2 rounded-lg min-w-20 cursor-pointer text-sm font-medium transition-all duration-200 ${
                  searchType === type
                    ? "bg-primary text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Search Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            {searchType === "State" && (
              <div className="md:col-span-1">
                <MultiSelectBox
                  label="Select States"
                  options={states}
                  optionLabel="name"
                  optionValue="_id"
                  selectedData={selectedStates}
                  onChange={setSelectedStates}
                  selectLabel="Select states"
                  placeholder="Search states..."
                  selectAllLabel={true}
                />
              </div>
            )}
            {searchType === "City" && (
              <>
                <div className="md:col-span-1">
                  <FormSelectInput
                    name="state_for_city"
                    label="Select State"
                    options={states}
                    valueProp="_id"
                    labelProp="name"
                    value={selectedStatesForCityTab}
                    onChange={(value) => setSelectedStatesForCityTab(value)}
                    defaultOption="Select state"
                  />
                </div>
                <div className="md:col-span-1">
                  <MultiSelectBox
                    label="Select Cities"
                    options={filteredCitiesForCityTab}
                    optionLabel="name"
                    optionValue="_id"
                    selectedData={selectedCitiesForCityTab}
                    onChange={setSelectedCitiesForCityTab}
                    selectLabel={
                      isLoadingCities
                        ? "Loading cities..."
                        : selectedStatesForCityTab
                        ? "Select cities"
                        : "Select a state first"
                    }
                    placeholder={
                      isLoadingCities
                        ? "Loading cities..."
                        : selectedStatesForCityTab
                        ? "Search cities..."
                        : "Select a state first"
                    }
                    selectAllLabel={true}
                  />
                </div>
              </>
            )}
            {searchType === "City Alias" && (
              <>
                <div className="md:col-span-1">
                  <FormSelectInput
                    name="state_for_city_alias"
                    label="Select State"
                    options={states}
                    valueProp="_id"
                    labelProp="name"
                    value={selectedStateForCityAlias}
                    onChange={(value) => setSelectedStateForCityAlias(value)}
                    defaultOption="Select state"
                  />
                </div>
                <div className="md:col-span-1">
                  <MultiSelectBox
                    label="Select City Aliases"
                    options={aliasesFromAPI}
                    optionLabel="name"
                    optionValue="_id"
                    selectedData={selectedAliasesForCityAlias}
                    onChange={setSelectedAliasesForCityAlias}
                    selectLabel={
                      isLoadingAliases
                        ? "Loading aliases..."
                        : selectedStateForCityAlias
                        ? "Select aliases"
                        : "Select a state first"
                    }
                    placeholder={
                      isLoadingAliases
                        ? "Loading aliases..."
                        : selectedStateForCityAlias
                        ? "Search aliases..."
                        : "Select a state first"
                    }
                    selectAllLabel={true}
                  />
                </div>
              </>
            )}
            <div>
              <FormTextInput
                name="radius"
                label="Radius in Miles"
                type="number"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                placeholder="Enter radius"
              />
            </div>
            <div>
              <button
                type="button"
                onClick={handleSearch}
                disabled={isSearching}
                className="w-full max-w-30 inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed gap-2"
              >
                <Search className="w-4 h-4" />
                {isSearching ? "Searching..." : "Search"}
              </button>
            </div>
          </div>
          {/* CustomTagsInput for Zip - positioned last */}
          {searchType === "Zip" && (
            <div className="mt-4">
              <CustomTagsInput
                tags={zipCodes}
                setTags={setZipCodesWithoutDuplicates}
                placeholder="Enter zip code and press Enter or comma"
                name="zip"
                label="Zip Code"
              />
            </div>
          )}
          {/* CustomTagsInput for City - positioned last */}
          {searchType === "City" && (
            <div className="mt-4">
              <CustomTagsInput
                tags={cityName}
                setTags={setCityNameWithoutDuplicates}
                placeholder="Enter city name and press Enter or comma"
                name="city_name"
                label="City Name (Manual Entry)"
                tagBg={(tag) => {
                  // Check if city exists in citiesFromAPI
                  const existsInAPI = citiesFromAPI.some(
                    (c) =>
                      c.name.trim().toLowerCase() === tag.trim().toLowerCase()
                  );
                  // Return red background for invalid cities, yellow/primary for valid ones
                  return existsInAPI
                    ? "bg-primary text-white"
                    : "bg-red-500 text-white";
                }}
              />
            </div>
          )}
          {/* CustomTagsInput for City Alias - positioned last */}
          {searchType === "City Alias" && (
            <div className="mt-4">
              <CustomTagsInput
                tags={cityAlias}
                setTags={setCityAliasWithoutDuplicates}
                placeholder="Enter city alias and press Enter or comma"
                name="city_alias"
                label="City Alias (Manual Entry)"
                tagBg={(tag) => {
                  // Check if alias exists in aliasesFromAPI
                  const existsInAPI = aliasesFromAPI.some(
                    (a) =>
                      a.name.trim().toLowerCase() === tag.trim().toLowerCase()
                  );
                  // Return red background for invalid aliases, yellow/primary for valid ones
                  return existsInAPI
                    ? "bg-primary text-white"
                    : "bg-red-500 text-white";
                }}
              />
            </div>
          )}
        </div>

        {/* New Search Locations Section */}
        {(() => {
          const searchResults = processSearchResults();
          const hasSearchResults =
            (Array.isArray(stateSearchData) && stateSearchData.length > 0) ||
            (Array.isArray(citySearchData) && citySearchData.length > 0) ||
            (Array.isArray(cityAliasSearchData) &&
              cityAliasSearchData.length > 0) ||
            (Array.isArray(zipSearchData) && zipSearchData.length > 0);

          if (!hasSearchResults) return null;

          // Calculate totals for search results
          const totalStates = searchResults.length;
          const totalCities = searchResults.reduce(
            (sum, state) => sum + (state?.cities?.length || 0),
            0
          );
          const totalZips = searchResults.reduce(
            (sum, state) => sum + (state?.zips?.length || 0),
            0
          );

          return (
            <div className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800">
              {/* Summary Bar */}
              <div className="mb-4 rounded-md bg-blue-100 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-800 px-4 py-2 text-xs md:text-sm font-medium text-blue-900 dark:text-blue-100 flex flex-wrap gap-2 md:gap-4">
                <span className="">
                  Total Selected States:{" "}
                  <span className="font-semibold">{totalStates}</span>
                </span>
                <span>
                  Total Selected Cities:{" "}
                  <span className="font-semibold">{totalCities}</span>
                </span>
                <span>
                  Total Selected Zips:{" "}
                  <span className="font-semibold">{totalZips}</span>
                </span>
              </div>

              <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                New Search Locations
              </h3>

              {/* Search Results Cards */}
              <div className="space-y-2">
                {searchResults.map((stateData, stateIndex) => {
                  const cities = stateData?.cities || [];
                  const zips = stateData?.zips || [];
                  const isExpanded = expandedSearchResults[stateIndex];

                  // Build aliases summary
                  const aliasArr = Array.from(stateData.aliases || []);
                  const zipsCount = zips.length;
                  const statesCount = stateData.stateName ? 1 : 0;
                  const citiesCount = cities.length;
                  const aliasCount = aliasArr.length;

                  // Build left-side title based on search type
                  let leftTitle = "";
                  if (stateData.searchType === "Zip") {
                    const firstZip = zips[0] || "";
                    leftTitle = `Search By: Zip | Location: ${
                      firstZip || "N/A"
                    }`;
                  } else if (stateData.searchType === "City") {
                    const firstCityName = cities[0]?.name || "N/A";
                    leftTitle = `Search By: City | Location: ${firstCityName}`;
                  } else if (stateData.searchType === "City Alias") {
                    const aliasName = stateData.aliasName || "N/A";
                    leftTitle = `Search By: City Alias | Location: ${aliasName}`;
                  } else {
                    // Default / State search
                    const stateName = stateData.stateName || "N/A";
                    leftTitle = `Search By: State | State: ${stateName} | Location: ${stateName}`;
                  }

                  return (
                    <div
                      key={`search-${stateIndex}`}
                      className="border border-gray-200 dark:border-gray-700 rounded-md px-2 py-1.5 bg-white dark:bg-gray-900"
                    >
                      {/* Collapsed card header */}
                      <div className="flex items-center justify-between gap-3">
                        {/* Index + left title */}
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-sm text-gray-700 dark:text-gray-200">
                            {stateIndex + 1}.
                          </span>
                          <span className="text-sm text-gray-900 dark:text-white truncate">
                            {leftTitle}
                          </span>
                        </div>

                        {/* Counts + actions */}
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="hidden md:inline text-xs md:text-sm font-medium text-gray-700 dark:text-gray-200 whitespace-nowrap">
                            Zips: {zipsCount} | States: {statesCount} | Cities:{" "}
                            {citiesCount} | Alias: {aliasCount}
                          </span>
                          <span className="md:hidden text-xs font-medium text-gray-700 dark:text-gray-200 whitespace-nowrap">
                            Z:{zipsCount} S:{statesCount} C:{citiesCount} A:
                            {aliasCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedSearchResults((prev) => ({
                                ...prev,
                                [stateIndex]: !prev[stateIndex],
                              }));
                            }}
                            className="p-1.5 rounded text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            aria-label={
                              isExpanded ? "Hide details" : "Show details"
                            }
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (stateData.searchType === "State") {
                                handleDeleteStateCard(
                                  stateData.searchDataIndex
                                );
                              } else if (stateData.searchType === "City") {
                                handleDeleteCityCard(stateData.searchDataIndex);
                              } else if (
                                stateData.searchType === "City Alias"
                              ) {
                                handleDeleteCityAliasCard(
                                  stateData.searchDataIndex
                                );
                              } else if (stateData.searchType === "Zip") {
                                handleDeleteZipCard(stateData.searchDataIndex);
                              }
                            }}
                            className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                            aria-label="Delete search result"
                          >
                            <Trash className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Cities, Zips, States & Alias dropdown content */}
                      {isExpanded && (
                        <div className="col-span-5 mt-2 border-t max-h-72 overflow-y-auto border-gray-200 dark:border-gray-700 pt-3">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            {/* Zipcodes */}
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Zipcodes ({zips.length})
                              </span>
                              <textarea
                                className="w-full h-20 md:h-24 resize-none rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 px-2 py-1 text-xs md:text-sm text-gray-800 dark:text-gray-100"
                                readOnly
                                value={zips.join(", ")}
                                placeholder="No zipcodes"
                              />
                            </div>

                            {/* States */}
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                States ({stateData.stateName ? 1 : 0})
                              </span>
                              <textarea
                                className="w-full h-20 md:h-24 resize-none rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 px-2 py-1 text-xs md:text-sm text-gray-800 dark:text-gray-100"
                                readOnly
                                value={stateData.stateName || ""}
                                placeholder="No states"
                              />
                            </div>

                            {/* Cities */}
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Cities ({cities.length})
                              </span>
                              <textarea
                                className="w-full h-20 md:h-24 resize-none rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 px-2 py-1 text-xs md:text-sm text-gray-800 dark:text-gray-100"
                                readOnly
                                value={cities
                                  .map((city) => city?.name)
                                  .filter(Boolean)
                                  .join(", ")}
                                placeholder="No cities"
                              />
                            </div>

                            {/* Alias */}
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Alias ({aliasArr.length})
                              </span>
                              <textarea
                                className="w-full h-20 md:h-24 resize-none rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 px-2 py-1 text-xs md:text-sm text-gray-800 dark:text-gray-100"
                                readOnly
                                value={aliasArr.join(", ")}
                                placeholder="No alias"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Legacy Search Results Cards - Keeping for reference but hidden */}
        {false &&
          Array.isArray(stateSearchData) &&
          stateSearchData.length > 0 &&
          searchType === "State" &&
          stateSearchData.map((stateData, stateIndex) => {
            const isExpanded = expandedStateCards[stateIndex] === true; // Default to closed
            return (
              <div
                key={stateIndex}
                className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Shared Locations - {stateData.name}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleStateCard(stateIndex)}
                      className="p-1.5 rounded text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      aria-label={isExpanded ? "Collapse" : "Expand"}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5" />
                      ) : (
                        <ChevronDown className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStateCard(stateIndex)}
                      className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                      aria-label="Delete card"
                    >
                      <Trash className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                {isExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* States Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        States ({stateData?.data?.states?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {stateData?.data?.states?.map((state, index) => (
                          <div
                            key={index}
                            className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                          >
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {state.name}
                            </div>
                            {state.short_name && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {state.short_name}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Cities Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Cities ({stateData?.data?.cities?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {stateData?.data?.cities
                          ?.slice(0, 50)
                          .map((city, index) => (
                            <div
                              key={index}
                              className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                            >
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {city.name}
                              </div>
                              {city.alias && (
                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  Alias: {city.alias}
                                </div>
                              )}
                            </div>
                          ))}
                        {stateData?.data?.cities?.length > 50 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
                            +{stateData.data.cities.length - 50} more cities
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Zips Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Zip Codes ({stateData?.data?.zips?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {stateData?.data?.zips
                          ?.slice(0, 50)
                          .map((zip, index) => (
                            <div
                              key={index}
                              className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                            >
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {zip.zip}
                              </div>
                              {zip.zip_population && (
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  Population: {zip.zip_population}
                                </div>
                              )}
                            </div>
                          ))}
                        {stateData?.data?.zips?.length > 50 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
                            +{stateData.data.zips.length - 50} more zip codes
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

        {/* Legacy City Search Results - Hidden */}
        {false &&
          Array.isArray(citySearchData) &&
          citySearchData.length > 0 &&
          searchType === "City" &&
          citySearchData.map((cityData, cityIndex) => {
            const isExpanded = expandedCityCards[cityIndex] === true; // Default to closed
            // Get city name from data.cities[0] or cityArr[0] or fallback to name field
            const cityName =
              cityData?.data?.cities?.[0]?.name ||
              cityData?.cityArr?.[0]?.name ||
              cityData?.name ||
              "City";
            return (
              <div
                key={cityIndex}
                className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Shared Locations - {cityName}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCityCard(cityIndex)}
                      className="p-1.5 rounded text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      aria-label={isExpanded ? "Collapse" : "Expand"}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5" />
                      ) : (
                        <ChevronDown className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCityCard(cityIndex)}
                      className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                      aria-label="Delete card"
                    >
                      <Trash className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                {isExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* States Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        States ({cityData?.data?.states?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {cityData?.data?.states?.map((state, index) => (
                          <div
                            key={index}
                            className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                          >
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {state.name}
                            </div>
                            {state.short_name && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {state.short_name}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Cities Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Cities ({cityData?.data?.cities?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {cityData?.data?.cities
                          ?.slice(0, 50)
                          .map((city, index) => (
                            <div
                              key={index}
                              className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                            >
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {city.name}
                              </div>
                              {city.alias && (
                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  Alias: {city.alias}
                                </div>
                              )}
                            </div>
                          ))}
                        {cityData?.data?.cities?.length > 50 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
                            +{cityData.data.cities.length - 50} more cities
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Zips Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Zip Codes ({cityData?.data?.zips?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {cityData?.data?.zips
                          ?.slice(0, 50)
                          .map((zip, index) => (
                            <div
                              key={index}
                              className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                            >
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {zip.zip}
                              </div>
                              {zip.zip_population && (
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  Population: {zip.zip_population}
                                </div>
                              )}
                            </div>
                          ))}
                        {cityData?.data?.zips?.length > 50 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
                            +{cityData.data.zips.length - 50} more zip codes
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

        {/* Legacy Zip Search Results - Hidden */}
        {false &&
          Array.isArray(zipSearchData) &&
          zipSearchData.length > 0 &&
          searchType === "Zip" &&
          zipSearchData.map((zipData, zipIndex) => {
            const isExpanded = expandedZipCards[zipIndex] === true; // Default to closed
            // Get zip code name from zipData.name or from data.zips[0]
            const zipCodeName =
              zipData?.name || zipData?.data?.zips?.[0]?.zip || "Zip Code";
            return (
              <div
                key={zipIndex}
                className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Shared Locations - {zipCodeName}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleZipCard(zipIndex)}
                      className="p-1.5 rounded text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      aria-label={isExpanded ? "Collapse" : "Expand"}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5" />
                      ) : (
                        <ChevronDown className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteZipCard(zipIndex)}
                      className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                      aria-label="Delete card"
                    >
                      <Trash className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                {isExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* States Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        States ({zipData?.data?.states?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {zipData?.data?.states?.map((state, index) => (
                          <div
                            key={index}
                            className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                          >
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {state.name}
                            </div>
                            {state.short_name && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {state.short_name}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Cities Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Cities ({zipData?.data?.cities?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {zipData?.data?.cities
                          ?.slice(0, 50)
                          .map((city, index) => (
                            <div
                              key={index}
                              className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                            >
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {city.name}
                              </div>
                              {city.alias && (
                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  Alias: {city.alias}
                                </div>
                              )}
                            </div>
                          ))}
                        {zipData?.data?.cities?.length > 50 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
                            +{zipData.data.cities.length - 50} more cities
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Zips Section */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Zip Codes ({zipData?.data?.zips?.length || 0})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {zipData?.data?.zips?.slice(0, 50).map((zip, index) => (
                          <div
                            key={index}
                            className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                          >
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {zip.zip}
                            </div>
                            {zip.zip_population && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                Population: {zip.zip_population}
                              </div>
                            )}
                          </div>
                        ))}
                        {zipData?.data?.zips?.length > 50 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
                            +{zipData.data.zips.length - 50} more zip codes
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

        {/* Already Assigned Locations Section */}
        {/* Skeleton Loading State */}
        {isLoadingExistingAssignments && (
          <div className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800 animate-pulse">
            {/* Summary Bar Skeleton */}
            <div className="mb-4 rounded-md bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800 px-4 py-[10px] flex flex-wrap gap-2 md:gap-4">
              <div className="h-4 bg-amber-200 dark:bg-amber-800 rounded w-32"></div>
              <div className="h-4 bg-amber-200 dark:bg-amber-800 rounded w-36"></div>
              <div className="h-4 bg-amber-200 dark:bg-amber-800 rounded w-32"></div>
            </div>

            {/* Title Skeleton */}
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-3"></div>

            {/* Cards Skeleton */}
            <div className="space-y-[8px]">
              {[1, 2, 3].map((index) => (
                <div
                  key={index}
                  className="border border-gray-200 dark:border-gray-700 rounded-md px-2 py-[8px] bg-white dark:bg-gray-900"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="h-6 w-6 bg-gray-200 dark:bg-gray-700 rounded"></div>
                      <div className="h-6 w-6 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actual Content */}
        {!isLoadingExistingAssignments &&
          existingAssignedStateData &&
          existingAssignedStateData.length > 0 && (
            <div className="border border-gray-200 dark:border-gray-700 rounded-sm p-4 bg-white dark:bg-gray-800">
              {/* Summary Bar */}
              <div className="mb-4 rounded-md bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800 px-4 py-2 text-xs md:text-sm font-medium text-amber-900 dark:text-amber-100 flex flex-wrap gap-2 md:gap-4">
                {(() => {
                  const totalStates = existingAssignedStateData.length;
                  const totalCities = existingAssignedStateData.reduce(
                    (sum, state) => sum + (state?.cities?.length || 0),
                    0
                  );
                  const totalZips = existingAssignedStateData.reduce(
                    (sum, state) =>
                      sum +
                      (state?.cities || []).reduce(
                        (innerSum, city) =>
                          innerSum + (city?.zips?.length || 0),
                        0
                      ),
                    0
                  );
                  return (
                    <>
                      <span className="">
                        Total Selected States:{" "}
                        <span className="font-semibold">{totalStates}</span>
                      </span>
                      <span>
                        Total Selected Cities:{" "}
                        <span className="font-semibold">{totalCities}</span>
                      </span>
                      <span>
                        Total Selected Zips:{" "}
                        <span className="font-semibold">{totalZips}</span>
                      </span>
                    </>
                  );
                })()}
              </div>

              <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                Already Assigned Locations
              </h3>

              {/* Cards */}
              <div className="space-y-2 ">
                {existingAssignedStateData.map((stateData, stateIndex) => {
                  // When coming from fetchExistingIndustryLocations we have
                  // { stateId, stateName, stateShortName, cities: [{ name, alias, zips: string[] }], aliases: string[], zips: string[] }
                  // Fallbacks keep it compatible if backend shape changes.
                  const cities =
                    stateData?.cities || stateData?.data?.cities || [];
                  const zips =
                    stateData?.zips ||
                    stateData?.data?.zips ||
                    (stateData?.cities || []).flatMap(
                      (city) => city?.zips || []
                    );
                  const isExpanded = expandedExistingAssignedStates[stateIndex];

                  // Build aliases list so we can count distinct aliases
                  const aliasSource =
                    stateData?.aliases && Array.isArray(stateData.aliases)
                      ? stateData.aliases
                      : cities.map((c) => c.alias);
                  const aliasSet = new Set(
                    aliasSource.filter(
                      (alias) => typeof alias === "string" && alias.trim()
                    )
                  );
                  const aliasArr = Array.from(aliasSet);

                  // Counts for header
                  const zipsCount = zips.length;
                  const statesCount = 1; // each card is a single state
                  const citiesCount = cities.length;
                  const aliasCount = aliasArr.length;

                  // State display name
                  const stateDisplayName =
                    stateData.stateName ||
                    stateData.state?.name ||
                    stateData.name ||
                    "Unknown";

                  // Header title text (matches screenshot style)
                  const headerTitle = `${
                    stateIndex + 1
                  }. State: ${stateDisplayName} | Total Selected Cities: ${citiesCount} | Total Selected Zips: ${zipsCount} | Total Selected Alias: ${aliasCount}`;

                  return (
                    <div
                      key={`${
                        stateDisplayName || stateData.stateId
                      }-${stateIndex}`}
                      className="border border-gray-200 dark:border-gray-700 rounded-md px-2 py-1.5 bg-white dark:bg-gray-900"
                    >
                      {/* Collapsed card header */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm text-gray-900 dark:text-white truncate">
                            {headerTitle}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              toggleExistingAssignedState(stateIndex)
                            }
                            className="p-1.5 rounded text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            aria-label={
                              isExpanded ? "Hide cities" : "Show cities"
                            }
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteStateModal(stateIndex)}
                            className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                            aria-label="Delete assigned state"
                          >
                            <Trash className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Cities dropdown content as cards with their zip codes */}
                      {isExpanded && cities.length > 0 && (
                        <div className="col-span-5 mt-1 border-t max-h-72 overflow-y-auto border-gray-200 dark:border-gray-700 pt-3 space-y-2">
                          {cities.map((city, idx) => {
                            const cityName = city?.name || "Unknown";
                            const cityZips = Array.isArray(city?.zips)
                              ? city.zips
                              : [];
                            return (
                              <div
                                key={`${stateIndex}-city-${idx}`}
                                className="border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-gray-900/60 px-2 py-1.5"
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <div className="text-xs text-gray-800 dark:text-gray-100">
                                    {idx + 1}. City: {cityName} | Total Selected
                                    Zips: {cityZips.length}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openDeleteCityModal(stateIndex, idx)
                                    }
                                    className="p-1 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                                    aria-label="Remove city from state"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                                {cityZips.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {cityZips.map((zip, zIdx) => (
                                      <button
                                        key={`${stateIndex}-${idx}-zip-${zIdx}`}
                                        type="button"
                                        onClick={() =>
                                          handleDeleteExistingZip(
                                            stateIndex,
                                            idx,
                                            zIdx
                                          )
                                        }
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[11px] font-medium text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 dark:hover:text-red-300 transition-colors"
                                        aria-label={`Remove zip ${zip} from ${cityName}`}
                                      >
                                        <span>{zip}</span>
                                        <X className="h-3 w-3" />
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 pt-6 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px] bg-gray-100 hover:bg-gray-200 cursor-pointer text-gray-700 border border-gray-300 focus:ring-gray-500 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 dark:border-gray-600"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!hasZipCodes || isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px] bg-primary hover:bg-primary/90 text-white border border-primary focus:ring-primary shadow-sm"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="w-4 h-4 animate-spin" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Submit</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Delete City Modal */}
      {showDeleteCityModal && selectedCityForDelete && (
        <Modal
          open={!showDeleteCityModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteCityModal}
          handleModalSubmit={handleDeleteExistingCity}
          isLoading={isDeletingCity}
          modalType="delete"
          deleteButtonText="Delete City"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the city{" "}
            <span className="font-semibold">
              "{selectedCityForDelete.cityName}"
            </span>{" "}
            from{" "}
            <span className="font-semibold">
              {selectedCityForDelete.stateName}
            </span>
            ? This will remove all {selectedCityForDelete.zipCodes.length} zip
            code{selectedCityForDelete.zipCodes.length !== 1 ? "s" : ""}{" "}
            associated with this city. This action cannot be undone.
          </p>
        </Modal>
      )}

      {showDeleteStateModal && selectedStateForDelete && (
        <Modal
          open={!showDeleteStateModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteStateModal}
          handleModalSubmit={handleDeleteExistingStateCard}
          isLoading={isDeletingState}
          modalType="delete"
          deleteButtonText="Delete State"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the state{" "}
            <span className="font-semibold">
              {selectedStateForDelete.stateName}
              {selectedStateForDelete.stateShortName
                ? ` (${selectedStateForDelete.stateShortName})`
                : ""}
            </span>
            ? This will remove all {selectedStateForDelete.zipCodes.length} zip
            code{selectedStateForDelete.zipCodes.length !== 1 ? "s" : ""}{" "}
            associated with this state. This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
