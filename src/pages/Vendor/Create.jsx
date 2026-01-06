import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import PhoneInput from "../../components/ui/PhoneInput";
import "react-phone-number-input/style.css";
import { getIndustryDrd } from "../../services/industryService";
import FormSelectInput from "../../components/ui/FormSelectInput";
import FormTextInput from "../../components/ui/FormTextInput";
import MultiSelectBox from "../../components/ui/MultiSelectBox";
import Modal from "../../components/ui/Modal";
import {
  BadgeCheck,
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  Edit,
  X,
  Trash,
} from "lucide-react";
import { validateEmail } from "../../utils/emailValidation";
import MUIDataTable from "../../components/DataTable/muigrid";

const initialFormState = {
  company_name: "",
  first_name: "",
  last_name: "",
  phone: "",
  alternate_phone: "",
  corporate_phone: "",
  email: "",
  tech_percentage: "",
  address: "",
  locations: "",
  zip: "",
  city: "",
  state: "",
  active: true,
  industries: [],
  zip_status: "",
  parent_id: "",
  vendor_type: "",
};

export default function CreateVendor() {
  const navigate = useNavigate();
  const { id } = useParams(); // Get vendor ID from URL if editing

  // Initialize edit-related state from URL so that skeleton shows
  // immediately when editing a vendor. We also track the "current"
  // vendor id used for loading so that when the route param changes
  // from create -> edit (or between vendors) in the same mounted
  // component, we can show the skeleton straight away instead of
  // briefly flashing empty fields.
  const [vendorId, setVendorId] = useState(id || null);
  const isEditMode = !!id;
  const [countries, setCountries] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [allJobCategories, setAllJobCategories] = useState([]);
  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parentVendors, setParentVendors] = useState([]);
  const [userEnterZipCode, setUserEnterZipCode] = useState("");
  const [zipcodeSuggestions, setZipcodeSuggestions] = useState([]);
  const [isZipcodeDropdownOpen, setIsZipcodeDropdownOpen] = useState(false);
  const [isZipcodeLoading, setIsZipcodeLoading] = useState(false);
  const zipcodeDropdownRef = useRef(null);
  const [hasUserTypedZip, setHasUserTypedZip] = useState(false);
  const [jobCategorySearchQuery, setJobCategorySearchQuery] = useState("");
  const [expandedIndustries, setExpandedIndustries] = useState({});
  const [isJobCategoriesDropdownOpen, setIsJobCategoriesDropdownOpen] =
    useState(false);
  const jobCategoriesDropdownRef = useRef(null);
  const [selectedIndustriesForAssignment, setSelectedIndustriesForAssignment] =
    useState([]);
  // Store pending industry selections (not saved yet)
  const [pendingIndustries, setPendingIndustries] = useState([]);
  // Track if industries were explicitly cleared (to distinguish from initial state)
  const [industriesCleared, setIndustriesCleared] = useState(false);

  const [assignedLocations, setAssignedLocations] = useState([]);
  const [moreThanOneIndustryError, setMoreThanOneIndustryError] =
    useState(false);
  const [industriesWithUniqueLocations, setIndustriesWithUniqueLocations] =
    useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState(null);
  const [isDeletingIndustry, setIsDeletingIndustry] = useState(false);
  const cancelButtonRef = useRef(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 50,
    page: 1,
  });

  // Raw loading flag for vendor fetch
  const [isVendorLoading, setIsVendorLoading] = useState(!!id);
  // Track the id we have already initialized loading for. This lets us
  // detect when the route param changes while the component stays
  // mounted (e.g. navigating from create -> edit) and keep the
  // skeleton visible for that first render.
  const [loadingVendorId, setLoadingVendorId] = useState(id || null);

  // Effective flag to decide when to show skeleton:
  // - when we're in edit mode AND
  //   - either the fetch is currently in progress, OR
  //   - we just switched to a new id that hasn't been fetched yet
  const showVendorSkeleton =
    isEditMode && (isVendorLoading || loadingVendorId !== id);

  const extractPhoneDigits = (phone) => {
    if (!phone) return "";
    return phone;
  };

  const validatePhoneNumber = (phone) => {
    if (!phone) return true;
    return phone.trim().length > 0;
  };

  const getJobCategoriesForIndustry = (
    industryId,
    categoriesToFilter = null
  ) => {
    if (!industryId) {
      return [];
    }
    const categories = categoriesToFilter || allJobCategories;
    return categories.filter((category) => {
      const categoryIndustryId =
        category?.industry_id?._id || category?.industry_id;
      return categoryIndustryId === industryId;
    });
  };

  // Fetch vendor by ID
  const getVendorById = async (vendorId) => {
    try {
      const response = await api.get(`vendor/${vendorId}`);
      if (response.status === 200 && response?.data?.success) {
        return response?.data?.data || {};
      } else {
        toast.error(
          response?.data?.message || "Failed to fetch vendor details"
        );
        return null;
      }
    } catch (err) {
      console.error("Error fetching vendor by ID:", err);
      toast.error(
        err?.response?.data?.message || "Failed to fetch vendor details"
      );
      return null;
    }
  };

  // Delete industry locations for a vendor
  const handleDeleteIndustryLocations = async (industryId, industryName) => {
    const currentVendorId = vendorId || id;
    if (!currentVendorId || !industryId) {
      toast.error("Vendor ID or Industry ID is missing");
      return;
    }

    // Confirm deletion
    const confirmed = window.confirm(
      `Are you sure you want to delete all locations for industry "${industryName}"? This action cannot be undone.`
    );
    if (!confirmed) {
      return;
    }

    try {
      const response = await api.delete(
        `vendor_industries_locations/${currentVendorId}/${industryId}`
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message ||
            `Industry "${industryName}" locations deleted successfully`
        );

        // Refresh vendor data to update the industries list
        const updatedVendorData = await getVendorById(currentVendorId);
        if (updatedVendorData) {
          populateFormFromVendor(updatedVendorData);
        }
      } else {
        toast.error(
          response?.data?.message || "Failed to delete industry locations"
        );
      }
    } catch (err) {
      console.error("Error deleting industry locations:", err);
      toast.error(
        err?.response?.data?.message || "Failed to delete industry locations"
      );
    }
  };

  // Populate form with vendor data
  const populateFormFromVendor = (vendorData) => {
    if (!vendorData) return;

    // Map locations - use first location from array or country_id
    let locations = "";
    if (
      Array.isArray(vendorData?.locations) &&
      vendorData.locations.length > 0
    ) {
      locations = vendorData.locations[0];
    } else if (vendorData?.country_id) {
      locations = vendorData.country_id;
    }

    // Map industries
    let industries = [];
    if (
      Array.isArray(vendorData?.industries) &&
      vendorData.industries.length > 0
    ) {
      industries = vendorData.industries;
    } else if (vendorData?.industry_id) {
      industries = [
        {
          id: vendorData.industry_id,
          categories: vendorData?.categories || [],
        },
      ];
    }

    // Get industries that have locations assigned
    const industriesWithLocations = [];
    if (Array.isArray(vendorData?.industries_has_locations)) {
      // Use industries_has_locations array if available
      industriesWithLocations.push(...vendorData.industries_has_locations);
    } else if (Array.isArray(vendorData?.industries_with_unique_locations)) {
      // Fallback to industries_with_unique_locations
      const industryIds = vendorData.industries_with_unique_locations.map(
        (item) => item.industry_id
      );
      industriesWithLocations.push(...industryIds);
    }

    // Set assigned locations state with industries that have locations
    const assignedIndustries = industries.filter((ind) =>
      industriesWithLocations.includes(ind.id)
    );
    setAssignedLocations(assignedIndustries);

    // Sync pendingIndustries with formData.industries after vendor data is loaded
    setPendingIndustries(industries);
    setIndustriesCleared(false); // Reset cleared flag when loading from API

    // Save industries_with_unique_locations for table display
    if (Array.isArray(vendorData?.industries_with_unique_locations)) {
      setIndustriesWithUniqueLocations(
        vendorData.industries_with_unique_locations
      );
    } else {
      setIndustriesWithUniqueLocations([]);
    }

    // Map parent vendor
    const parentVendorId = vendorData?.parent_id || "";

    setFormData({
      company_name: vendorData?.company_name || "",
      first_name: vendorData?.first_name || "",
      last_name: vendorData?.last_name || "",
      phone: vendorData?.phone || "",
      alternate_phone: vendorData?.alternate_phone || "",
      corporate_phone: vendorData?.corporate_phone || "",
      email: vendorData?.email || "",
      tech_percentage: vendorData?.tech_percentage || "",
      address: vendorData?.address || "",
      locations: locations,
      zip: vendorData?.zip || "",
      city: vendorData?.city || "",
      state: vendorData?.state || "",
      active: vendorData?.active !== false,
      industries: industries,
      zip_status: vendorData?.zip_status || "",
      parent_id: parentVendorId,
      vendor_type: vendorData?.vendor_type || "",
    });

    // Set zipcode for autocomplete
    if (vendorData?.zip) {
      setUserEnterZipCode(vendorData.zip);
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      await Promise.all([
        getCountries(),
        fetchIndustryDrd(),
        fetchAllJobCategories(),
        fetchParentVendors(),
      ]);

      // If editing, fetch vendor data
      if (id) {
        try {
          setLoadingVendorId(id);
          setIsVendorLoading(true);
          const vendorData = await getVendorById(id);
          if (vendorData) {
            populateFormFromVendor(vendorData);
          }
        } finally {
          setIsVendorLoading(false);
        }
      }
    };
    fetchInitialData();
  }, [id]);

  useEffect(() => {
    // Check pendingIndustries first, then formData.industries
    const industriesToCheck =
      pendingIndustries.length > 0 ? pendingIndustries : formData.industries;

    if (industriesToCheck?.length === 1 && allJobCategories.length > 0) {
      const industryId = industriesToCheck[0].id;
      if (industryId) {
        getJobCategoriesForIndustry(industryId);
      }
    }
  }, [allJobCategories, formData.industries, pendingIndustries]);

  // Note: Removed immediate sync of assignedLocations when industries change
  // Now assignedLocations only updates after save when vendor data is fetched

  // Expand all industries initially when they're selected
  useEffect(() => {
    if (formData.industries && formData.industries.length > 0) {
      const initialExpandState = {};
      formData.industries.forEach((industry, index) => {
        initialExpandState[industry.id] = true;
      });
      setExpandedIndustries(initialExpandState);
    }
  }, [formData.industries?.length]);

  // Handle click outside job categories dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        jobCategoriesDropdownRef.current &&
        !jobCategoriesDropdownRef.current.contains(event.target)
      ) {
        setIsJobCategoriesDropdownOpen(false);
      }
    };

    const handleEscPress = (event) => {
      if (event.key === "Escape") {
        setIsJobCategoriesDropdownOpen(false);
      }
    };

    if (isJobCategoriesDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscPress);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscPress);
    };
  }, [isJobCategoriesDropdownOpen]);

  // Handle click outside zipcode dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        zipcodeDropdownRef.current &&
        !zipcodeDropdownRef.current.contains(event.target)
      ) {
        setIsZipcodeDropdownOpen(false);
      }
    };

    const handleEscPress = (event) => {
      if (event.key === "Escape" && isZipcodeDropdownOpen) {
        setIsZipcodeDropdownOpen(false);
      }
    };

    if (isZipcodeDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscPress);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscPress);
    };
  }, [isZipcodeDropdownOpen]);

  const getCountries = async () => {
    try {
      const response = await api.get("location_db/countries");
      if (response.status === 200 || response.status === 201) {
        setCountries(response?.data?.data);
      } else {
        setCountries([]);
        toast.error("Failed to fetch countries");
      }
    } catch (err) {
      console.error("Error fetching countries:", err);
      toast.error(
        err?.response?.data?.message ||
          "An error occurred while fetching countries"
      );
      setCountries([]);
    }
  };

  const getZipcodes = async () => {
    // Get selected country ID from locations
    const selectedCountryId =
      formData.locations && formData.locations.trim() !== ""
        ? formData.locations
        : null;

    // Only make API call if country is selected and zipcode has at least one digit
    if (
      !selectedCountryId ||
      !userEnterZipCode ||
      userEnterZipCode.trim().length === 0 ||
      // On update vendor, skip initial automatic lookup;
      // only run when user has actually typed in the ZIP field.
      (isEditMode && !hasUserTypedZip)
    ) {
      setZipcodeSuggestions([]);
      setIsZipcodeDropdownOpen(false);
      setIsZipcodeLoading(false);
      return;
    }

    setIsZipcodeLoading(true);
    setIsZipcodeDropdownOpen(true);

    try {
      const response = await api.get(
        `location_db/city_zips/${selectedCountryId}/${userEnterZipCode}`
      );
      if (response.status === 200 || response.status === 201) {
        const zipcodeData = response?.data?.data || [];
        setZipcodeSuggestions(zipcodeData);
        // Open dropdown if there are suggestions
        if (zipcodeData.length > 0) {
          setIsZipcodeDropdownOpen(true);
        } else {
          setIsZipcodeDropdownOpen(false);
        }
      } else {
        setZipcodeSuggestions([]);
        setIsZipcodeDropdownOpen(false);
      }
    } catch (err) {
      console.error("Error fetching zipcodes:", err);
      setZipcodeSuggestions([]);
      setIsZipcodeDropdownOpen(false);
    } finally {
      setIsZipcodeLoading(false);
    }
  };
  // Run API on each digit entered in zipcode
  useEffect(() => {
    getZipcodes();
  }, [formData.locations, userEnterZipCode, hasUserTypedZip]);

  const fetchIndustryDrd = async () => {
    try {
      const res = await getIndustryDrd();
      if (res.status === 200 && res.data?.success) {
        const industriesList =
          res.data?.data?.industries || res.data?.data || [];
        setIndustries(industriesList);
      } else {
        toast.error("Failed to fetch industries");
      }
    } catch (err) {
      console.error("Error fetching industries:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to fetch industries";
      toast.error(errorMessage);
    }
  };

  const fetchAllJobCategories = async () => {
    try {
      const response = await api.post("job_helpers/job_category/getAll");
      if (response.status === 200 || response.status === 201) {
        const categories =
          response?.data?.data?.jobCategories || response?.data?.data || [];
        setAllJobCategories(categories);
      } else {
        setAllJobCategories([]);
      }
    } catch (err) {
      console.error("Error fetching all job categories:", err);
      setAllJobCategories([]);
    }
  };

  const fetchParentVendors = async () => {
    try {
      const response = await api.post("vendor/list", { page: 1, size: 200 });
      if (response.status === 200 || response.status === 201) {
        const vendorData = response?.data?.data || response?.data || {};
        setParentVendors(vendorData.records || []);
      } else {
        setParentVendors([]);
      }
    } catch (err) {
      console.error("Error fetching vendors:", err);
      setParentVendors([]);
    }
  };

  const validateForm = () => {
    let valid = true;
    const newErrors = {};

    if (!formData?.company_name?.trim()) {
      newErrors.company_name = "Company name is required";
      valid = false;
    }

    if (!formData?.first_name?.trim()) {
      newErrors.first_name = "First name is required";
      valid = false;
    }

    if (!formData?.last_name?.trim()) {
      newErrors.last_name = "Last name is required";
      valid = false;
    }

    if (!formData?.email || !formData.email.trim()) {
      newErrors.email = "Job notification email is required";
      valid = false;
    } else {
      const emailError = validateEmail(formData.email, false);
      if (emailError) {
        newErrors.email = emailError;
        valid = false;
      }
    }

    // Check pendingIndustries first, then formData.industries
    const industriesToValidate =
      pendingIndustries.length > 0 ? pendingIndustries : formData?.industries;

    if (!industriesToValidate || industriesToValidate.length === 0) {
      newErrors.industries = "At least one industry is required";
      valid = false;
    }

    if (
      !formData?.tech_percentage ||
      formData.tech_percentage < 0 ||
      formData.tech_percentage > 100
    ) {
      newErrors.tech_percentage = "Tech percentage must be between 0 and 100";
      valid = false;
    }

    if (!formData?.phone || !formData.phone.trim()) {
      newErrors.phone = "Job notification phone is required";
      valid = false;
    } else if (!validatePhoneNumber(formData.phone)) {
      newErrors.phone = "Phone number is invalid";
      valid = false;
    }

    if (
      formData?.alternate_phone &&
      !validatePhoneNumber(formData.alternate_phone)
    ) {
      newErrors.alternate_phone = "Alternate phone must be valid";
      valid = false;
    }

    if (
      formData?.corporate_phone &&
      !validatePhoneNumber(formData.corporate_phone)
    ) {
      newErrors.corporate_phone = "Corporate phone must be valid";
      valid = false;
    }

    if (
      !formData?.vendor_type ||
      !["InNet", "OutNet"].includes(formData.vendor_type)
    ) {
      newErrors.vendor_type = "Vendor type must be InNet or OutNet";
      valid = false;
    }

    if (!formData?.address || !formData.address.trim()) {
      newErrors.address = "Address is required";
      valid = false;
    }

    if (!formData?.zip || !formData.zip.trim()) {
      newErrors.zip = "ZIP code is required";
      valid = false;
    } else {
      const zipRegex = /^\d{5}(-\d{4})?$/;
      if (!zipRegex.test(formData.zip.trim())) {
        newErrors.zip = "Please enter a valid zip code";
        valid = false;
      }
    }

    if (!formData?.locations || formData.locations.trim() === "") {
      newErrors.locations = "Locations are required";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const resetForm = () => {
    setFormData(initialFormState);
    setErrors({});
    setPendingIndustries([]);
    setIndustriesCleared(false);
  };

  const handleCreateVendor = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const cleanPhone = extractPhoneDigits(formData.phone || "");
      const cleanAlternatePhone = extractPhoneDigits(
        formData.alternate_phone || ""
      );
      const cleanCorporatePhone = extractPhoneDigits(
        formData.corporate_phone || ""
      );

      // Use pendingIndustries if available, otherwise fallback to formData.industries
      const industriesToSave =
        pendingIndustries.length > 0 ? pendingIndustries : formData.industries;

      const vendorData = {
        company_name: formData.company_name,
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: cleanPhone,
        alternate_phone: cleanAlternatePhone || undefined,
        corporate_phone: cleanCorporatePhone || undefined,
        tech_percentage: formData.tech_percentage,
        address: formData.address,
        street: formData.street || undefined,
        zip: formData.zip,
        city: formData.city,
        state: formData.state,
        active: formData.active !== false,
        zip_status: formData.zip_status || undefined,
        vendor_type: formData.vendor_type,
        locations:
          formData.locations && formData.locations.trim() !== ""
            ? [formData.locations]
            : undefined,
        industries:
          industriesToSave && industriesToSave.length > 0
            ? industriesToSave.map((ind) => ({
                id: ind.id,
                categories: ind.categories || [],
              }))
            : undefined,
        parent_id:
          formData.parent_id && formData.parent_id.trim() !== ""
            ? formData.parent_id
            : undefined,
      };

      Object.keys(vendorData).forEach((key) => {
        if (vendorData[key] === undefined) {
          delete vendorData[key];
        }
      });

      const response = await api.post("vendor/", vendorData);

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message || "Vendor created successfully");

        // Get vendor ID from response
        const createdVendorId =
          response?.data?.data?._id ||
          response?.data?.data?.id ||
          response?.data?._id;
        if (createdVendorId) {
          // Fetch vendor data to update location lists
          try {
            setIsVendorLoading(true);
            const vendorData = await getVendorById(createdVendorId);
            if (vendorData) {
              populateFormFromVendor(vendorData);
              // Clear pending industries after successful save
              setPendingIndustries([]);
            }
          } finally {
            setIsVendorLoading(false);
          }
          // Redirect to update vendor page
          navigate(`/settings/vendor/update/${createdVendorId}`);
        } else {
          // If no ID in response, just reset form
          resetForm();
          setPendingIndustries([]);
        }
      } else {
        const errorMessage =
          response?.data?.message || "Unexpected response status";
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }
    } catch (err) {
      console.error("Error creating vendor:", err);
      const errorData = err?.response?.data;
      let errorMessage = "Failed to create vendor";
      const apiErrors = {};

      if (errorData) {
        if (errorData.message) {
          errorMessage = errorData.message;
          setErrors({ general: errorData.message });
          toast.error(errorData.message);
        }

        if (Array.isArray(errorData.error)) {
          errorData.error.forEach((errorItem) => {
            if (typeof errorItem === "string") {
              if (!errorData.message) {
                setErrors({ general: errorItem });
              }
              toast.error(errorItem);
            } else if (typeof errorItem === "object") {
              Object.entries(errorItem).forEach(([field, msg]) => {
                if (typeof msg === "string") {
                  apiErrors[field] = msg;
                  toast.error(msg);
                }
              });
            }
          });
        } else if (
          errorData.error &&
          typeof errorData.error === "object" &&
          !Array.isArray(errorData.error)
        ) {
          Object.entries(errorData.error).forEach(([field, errorMsg]) => {
            if (errorMsg && typeof errorMsg === "string") {
              apiErrors[field] = errorMsg;
              toast.error(errorMsg);
            }
          });
        } else if (!errorData.message) {
          setErrors({ general: errorMessage });
          toast.error(errorMessage);
        }

        if (Object.keys(apiErrors).length > 0) {
          setErrors((prevErrors) => ({
            ...prevErrors,
            ...apiErrors,
          }));
        }
      } else {
        errorMessage = err?.message || errorMessage;
        setErrors({ general: errorMessage });
        toast.error(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open delete industry modal
  const openDeleteModal = (industryId, industryName) => {
    setSelectedIndustry({
      id: industryId,
      name: industryName,
    });
    setShowDeleteModal(true);
  };

  // Close delete industry modal
  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedIndustry(null);
  };

  // Delete industry locations
  const handleDeleteIndustry = async (e) => {
    e.preventDefault();
    if (!vendorId || !selectedIndustry || !selectedIndustry.id) {
      toast.error("Vendor ID or Industry ID is missing");
      return;
    }

    setIsDeletingIndustry(true);
    try {
      setIsVendorLoading(true);
      const response = await api.delete(
        `vendor/vendor_industries_locations/${vendorId}/${selectedIndustry.id}`
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message ||
            `Industry "${selectedIndustry.name}" locations deleted successfully`
        );
        // Fetch updated vendor data to refresh form and table
        const updatedVendorData = await getVendorById(vendorId);
        if (updatedVendorData) {
          populateFormFromVendor(updatedVendorData);
        }
        closeDeleteModal();
      } else {
        const errorMessage =
          response?.data?.message || "Unexpected response status";
        toast.error(errorMessage);
      }
    } catch (err) {
      console.error("Error deleting industry locations:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to delete industry locations";
      toast.error(errorMessage);
    } finally {
      setIsDeletingIndustry(false);
      setIsVendorLoading(false);
    }
  };

  const handleUpdateVendor = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }

    if (!vendorId) {
      toast.error("Vendor ID is missing");
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const cleanPhone = extractPhoneDigits(formData.phone || "");
      const cleanAlternatePhone = extractPhoneDigits(
        formData.alternate_phone || ""
      );
      const cleanCorporatePhone = extractPhoneDigits(
        formData.corporate_phone || ""
      );

      // Use pendingIndustries if available, otherwise fallback to formData.industries
      const industriesToSave =
        pendingIndustries.length > 0 ? pendingIndustries : formData.industries;

      const vendorData = {
        company_name: formData.company_name,
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: cleanPhone,
        alternate_phone: cleanAlternatePhone || undefined,
        corporate_phone: cleanCorporatePhone || undefined,
        tech_percentage: formData.tech_percentage,
        address: formData.address,
        street: formData.street || undefined,
        zip: formData.zip,
        city: formData.city,
        state: formData.state,
        active: formData.active !== false,
        zip_status: formData.zip_status || undefined,
        vendor_type: formData.vendor_type,
        locations:
          formData.locations && formData.locations.trim() !== ""
            ? [formData.locations]
            : undefined,
        industries:
          industriesToSave && industriesToSave.length > 0
            ? industriesToSave.map((ind) => ({
                id: ind.id,
                categories: ind.categories || [],
              }))
            : undefined,
        parent_id:
          formData.parent_id && formData.parent_id.trim() !== ""
            ? formData.parent_id
            : undefined,
      };

      Object.keys(vendorData).forEach((key) => {
        if (vendorData[key] === undefined) {
          delete vendorData[key];
        }
      });

      const response = await api.put(`vendor/${vendorId}`, vendorData);

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message || "Vendor updated successfully");
        // Fetch updated vendor data to refresh form and update location lists
        try {
          setIsVendorLoading(true);
          const updatedVendorData = await getVendorById(vendorId);
          if (updatedVendorData) {
            populateFormFromVendor(updatedVendorData);
            // Clear pending industries after successful save
            setPendingIndustries([]);
          }
        } finally {
          setIsVendorLoading(false);
        }
      } else {
        const errorMessage =
          response?.data?.message || "Unexpected response status";
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }
    } catch (err) {
      console.error("Error updating vendor:", err);
      const errorData = err?.response?.data;
      let errorMessage = "Failed to update vendor";
      const apiErrors = {};

      if (errorData) {
        if (errorData.message) {
          errorMessage = errorData.message;
          setErrors({ general: errorData.message });
          toast.error(errorData.message);
        }

        if (Array.isArray(errorData.error)) {
          errorData.error.forEach((errorItem) => {
            if (typeof errorItem === "string") {
              if (!errorData.message) {
                setErrors({ general: errorItem });
              }
              toast.error(errorItem);
            } else if (typeof errorItem === "object") {
              Object.entries(errorItem).forEach(([field, msg]) => {
                if (typeof msg === "string") {
                  apiErrors[field] = msg;
                  toast.error(msg);
                }
              });
            }
          });
        } else if (
          errorData.error &&
          typeof errorData.error === "object" &&
          !Array.isArray(errorData.error)
        ) {
          Object.entries(errorData.error).forEach(([field, errorMsg]) => {
            if (errorMsg && typeof errorMsg === "string") {
              apiErrors[field] = errorMsg;
              toast.error(errorMsg);
            }
          });
        } else if (!errorData.message) {
          setErrors({ general: errorMessage });
          toast.error(errorMessage);
        }

        if (Object.keys(apiErrors).length > 0) {
          setErrors((prevErrors) => ({
            ...prevErrors,
            ...apiErrors,
          }));
        }
      } else {
        errorMessage = err?.message || errorMessage;
        setErrors({ general: errorMessage });
        toast.error(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => navigate("/settings/vendor");

  // Handle zipcode selection from dropdown
  const handleZipcodeSelect = (zipcodeData) => {
    setFormData({
      ...formData,
      zip: zipcodeData.zip || "",
      city: zipcodeData.city_id?.name || "",
      state: zipcodeData.state_id?.name || "",
    });
    setUserEnterZipCode(zipcodeData.zip || "");
    setZipcodeSuggestions([]);
    setIsZipcodeDropdownOpen(false);
    if (errors.zip) {
      const newErrors = { ...errors };
      delete newErrors.zip;
      setErrors(newErrors);
    }
  };

  // Toggle expansion of an industry
  const toggleIndustry = (industryId) => {
    setExpandedIndustries((prev) => ({
      ...prev,
      [industryId]: !prev[industryId],
    }));
  };

  // Toggle selection of a job category
  const toggleJobCategory = (industryId, categoryId) => {
    const updatedIndustries = formData.industries.map((ind) => {
      if (ind.id === industryId) {
        const currentCategories = ind.categories || [];
        const isSelected = currentCategories.includes(categoryId);
        const newCategories = isSelected
          ? currentCategories.filter((catId) => catId !== categoryId)
          : [...currentCategories, categoryId];
        return {
          ...ind,
          categories: newCategories,
        };
      }
      return ind;
    });
    setFormData({
      ...formData,
      industries: updatedIndustries,
    });
    // Clear errors if any
    if (errors.industries) {
      setErrors({ ...errors, industries: undefined });
    }
    if (errors.job_categories) {
      setErrors({ ...errors, job_categories: undefined });
    }
  };

  // Toggle all categories for an industry
  const toggleAllCategoriesForIndustry = (industryId) => {
    const industry = formData.industries.find((ind) => ind.id === industryId);
    if (!industry) return;

    const categoriesForIndustry = getJobCategoriesForIndustry(industryId);
    // If industry has no categories, don't allow toggling (should remain checked with empty array)
    if (categoriesForIndustry.length === 0) {
      return;
    }

    const currentCategories = industry.categories || [];
    const allSelected =
      categoriesForIndustry.length > 0 &&
      categoriesForIndustry.every((cat) => currentCategories.includes(cat._id));

    const updatedIndustries = formData.industries.map((ind) => {
      if (ind.id === industryId) {
        return {
          ...ind,
          categories: allSelected
            ? []
            : categoriesForIndustry.map((cat) => cat._id),
        };
      }
      return ind;
    });
    setFormData({
      ...formData,
      industries: updatedIndustries,
    });
    if (errors.industries) {
      setErrors({ ...errors, industries: undefined });
    }
  };

  // Get total selected categories count for dropdown label
  const getTotalSelectedCategoriesCount = () => {
    if (!formData.industries || formData.industries.length === 0) {
      return 0;
    }
    return formData.industries.reduce((total, industry) => {
      return total + (industry.categories?.length || 0);
    }, 0);
  };

  // Select all job categories across all industries
  const selectAllJobCategories = () => {
    if (!formData.industries || formData.industries.length === 0) {
      return;
    }

    const updatedIndustries = formData.industries.map((industry) => {
      const categoriesForIndustry = getJobCategoriesForIndustry(industry.id);
      // If industry has no categories, keep it as empty array (checked by default)
      if (categoriesForIndustry.length === 0) {
        return {
          ...industry,
          categories: [],
        };
      }
      return {
        ...industry,
        categories: categoriesForIndustry.map((cat) => cat._id),
      };
    });

    setFormData({
      ...formData,
      industries: updatedIndustries,
    });

    // Clear errors if any
    if (errors.industries) {
      setErrors({ ...errors, industries: undefined });
    }
  };

  // Clear all job categories across all industries
  const clearAllJobCategories = () => {
    if (!formData.industries || formData.industries.length === 0) {
      return;
    }

    const updatedIndustries = formData.industries.map((industry) => {
      const categoriesForIndustry = getJobCategoriesForIndustry(industry.id);
      // If industry has no categories, keep it as empty array (should remain checked)
      // Otherwise, clear the categories
      return {
        ...industry,
        categories: [],
      };
    });

    setFormData({
      ...formData,
      industries: updatedIndustries,
    });
  };

  // Check if all job categories are selected
  const areAllJobCategoriesSelected = () => {
    if (!formData.industries || formData.industries.length === 0) {
      return false;
    }

    const industriesWithCategories = formData.industries.filter((industry) => {
      const categoriesForIndustry = getJobCategoriesForIndustry(industry.id);
      return categoriesForIndustry.length > 0;
    });

    if (industriesWithCategories.length === 0) {
      // If no industries have categories, consider all selected (they're checked by default with empty array)
      return formData.industries.length > 0;
    }

    return industriesWithCategories.every((industry) => {
      const categoriesForIndustry = getJobCategoriesForIndustry(industry.id);
      const currentCategories = industry.categories || [];
      return (
        categoriesForIndustry.length > 0 &&
        categoriesForIndustry.every((cat) =>
          currentCategories.includes(cat._id)
        )
      );
    });
  };

  // Filter industries and categories based on search query
  const getFilteredIndustriesWithCategories = () => {
    if (!formData.industries || formData.industries.length === 0) {
      return [];
    }

    return formData.industries
      .map((industry) => {
        const industryName =
          industries.find((ind) => ind._id === industry.id)?.name ||
          industry.id;
        const categoriesForIndustry = getJobCategoriesForIndustry(industry.id);

        // Filter categories based on search query
        const filteredCategories = jobCategorySearchQuery
          ? categoriesForIndustry.filter((cat) =>
              (cat.name || "")
                .toLowerCase()
                .includes(jobCategorySearchQuery.toLowerCase())
            )
          : categoriesForIndustry;

        // Check if industry name matches search query
        const industryMatches =
          !jobCategorySearchQuery ||
          industryName
            .toLowerCase()
            .includes(jobCategorySearchQuery.toLowerCase());

        // If search query exists and industry doesn't match, only show if categories match
        if (jobCategorySearchQuery && !industryMatches) {
          if (filteredCategories.length === 0) {
            return null;
          }
        }

        return {
          ...industry,
          name: industryName,
          filteredCategories: filteredCategories,
          allCategories: categoriesForIndustry,
        };
      })
      .filter((ind) => ind !== null);
  };

  return (
    <div className="pb-10 mb-[73px]">
      <Toaster />
      <PageHeader
        onClick={handleBack}
        buttonTitle="Back"
        addIcon="back"
        title={
          <span className="flex items-center gap-2">
            {isEditMode ? (
              <>
                <Edit className="w-6 h-6" /> Update Vendor
              </>
            ) : (
              <>
                <BadgeCheck className="w-6 h-6" /> Create New Vendor
              </>
            )}
          </span>
        }
        showRefresh={false}
      />

      {errors.general && (
        <div className="my-4 mx-2 sm:mx-4 p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-400 text-sm rounded">
          {errors.general}
        </div>
      )}

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 sm:p-4 md:p-4 mt-3">
        <form
          onSubmit={isEditMode ? handleUpdateVendor : handleCreateVendor}
          className="space-y-4"
        >
          <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
            <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              Basic Information
            </h4>
            {/* Show skeleton only while vendor data is loading in edit mode */}
            {showVendorSkeleton ? (
              <div className="grid grid-cols-2 gap-y-[15.5px] md:grid-cols-4 rounded-sm gap-[0px] gap-x-3 mt-5 animate-pulse">
                {[...Array(16)].map((_, idx) => (
                  <div key={idx} className=" ">
                    <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <FormSelectInput
                    name="parent_id"
                    label="Parent Vendor"
                    errors={errors}
                    value={formData.parent_id || ""}
                    onChange={(value) => {
                      const selectedVendorId = value;
                      setFormData({
                        ...formData,
                        parent_id: selectedVendorId,
                      });
                      if (errors.parent_id) {
                        setErrors({ ...errors, parent_id: undefined });
                      }
                    }}
                    options={
                      parentVendors
                        ? parentVendors.map((vendor) => ({
                            _id: vendor._id,
                            name:
                              vendor.company_name ||
                              `${vendor.first_name || ""} ${
                                vendor.last_name || ""
                              }`.trim() ||
                              vendor._id,
                          }))
                        : []
                    }
                    valueProp="_id"
                    labelProp="name"
                    defaultOption="Select Parent Vendor (Optional)"
                    nullOption="Yes"
                  />
                  {/* {parentVendors && parentVendors.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {parentVendors.length} vendor
                    {parentVendors.length !== 1 ? "s" : ""} available
                  </p>
                )} */}
                </div>
                <div>
                  <FormTextInput
                    name="company_name"
                    label="Company Name"
                    required
                    errors={errors}
                    value={formData.company_name || ""}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        company_name: e.target.value,
                      });
                      if (errors.company_name) {
                        setErrors({ ...errors, company_name: undefined });
                      }
                    }}
                    placeholder="Enter company name"
                  />
                </div>

                <div>
                  <FormTextInput
                    name="first_name"
                    label="First Name"
                    required
                    errors={errors}
                    value={formData.first_name || ""}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        first_name: e.target.value,
                      });
                      if (errors.first_name) {
                        setErrors({ ...errors, first_name: undefined });
                      }
                    }}
                    placeholder="Enter first name"
                  />
                </div>

                <div>
                  <FormTextInput
                    name="last_name"
                    label="Last Name"
                    required
                    errors={errors}
                    value={formData.last_name || ""}
                    onChange={(e) => {
                      setFormData({ ...formData, last_name: e.target.value });
                      if (errors.last_name) {
                        setErrors({ ...errors, last_name: undefined });
                      }
                    }}
                    placeholder="Enter last name"
                  />
                </div>
                <div>
                  <FormTextInput
                    name="email"
                    label="Job Notification Email"
                    type="text"
                    required
                    errors={errors}
                    value={formData.email || ""}
                    onChange={(e) => {
                      const emailValue = e.target.value;
                      setFormData({ ...formData, email: emailValue });
                      if (emailValue && emailValue.trim()) {
                        const emailError = validateEmail(emailValue, false);
                        if (emailError) {
                          setErrors({ ...errors, email: emailError });
                        } else if (errors.email) {
                          const newErrors = { ...errors };
                          delete newErrors.email;
                          setErrors(newErrors);
                        }
                      } else if (!errors.email) {
                        setErrors({
                          ...errors,
                          email: "Job notification email is required",
                        });
                      }
                    }}
                    placeholder="Example@gmail.com"
                  />
                </div>

                <div>
                  <FormTextInput
                    name="tech_percentage"
                    label="Tech Percentage (%)"
                    type="number"
                    required
                    errors={errors}
                    value={formData.tech_percentage || ""}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        tech_percentage: e.target.value,
                      });
                      if (errors.tech_percentage) {
                        setErrors({ ...errors, tech_percentage: undefined });
                      }
                    }}
                    placeholder="Enter tech percentage"
                    min="0"
                    max="100"
                  />
                </div>

                <div>
                  <PhoneInput
                    name="phone"
                    label="Job Notification Phone"
                    required
                    defaultIso="us"
                    value={formData.phone}
                    onChange={(value) => {
                      setFormData({ ...formData, phone: value || "" });
                      if (errors.phone) {
                        setErrors({ ...errors, phone: undefined });
                      }
                    }}
                    error={errors.phone}
                    placeholder="Enter phone number "
                  />
                </div>

                <div>
                  <PhoneInput
                    name="alternate_phone"
                    label="Alternate Phone"
                    defaultIso="us"
                    value={formData.alternate_phone}
                    onChange={(value) => {
                      setFormData({
                        ...formData,
                        alternate_phone: value || "",
                      });
                      if (errors.alternate_phone) {
                        setErrors({ ...errors, alternate_phone: undefined });
                      }
                    }}
                    error={errors.alternate_phone}
                    placeholder="Enter alternate phone"
                  />
                </div>

                <div>
                  <PhoneInput
                    name="corporate_phone"
                    label="Corporate Phone"
                    defaultIso="us"
                    value={formData.corporate_phone}
                    onChange={(value) => {
                      setFormData({
                        ...formData,
                        corporate_phone: value || "",
                      });
                      if (errors.corporate_phone) {
                        setErrors({ ...errors, corporate_phone: undefined });
                      }
                    }}
                    error={errors.corporate_phone}
                    placeholder="Enter corporate phone"
                  />
                </div>

                <div className="">
                  <FormTextInput
                    name="address"
                    label="Address"
                    required
                    errors={errors}
                    value={formData.address || ""}
                    onChange={(e) => {
                      setFormData({ ...formData, address: e.target.value });
                      if (errors.address) {
                        const newErrors = { ...errors };
                        delete newErrors.address;
                        delete newErrors.general;
                        setErrors(newErrors);
                      }
                    }}
                    placeholder="Enter address"
                  />
                </div>

                <div className="">
                  <FormSelectInput
                    name="locations"
                    label="Locations"
                    required={true}
                    options={countries || []}
                    valueProp="_id"
                    labelProp="name"
                    value={formData.locations || ""}
                    onChange={(selectedId) => {
                      setFormData({
                        ...formData,
                        locations: selectedId || "",
                      });
                      if (selectedId) {
                        const newErrors = { ...errors };
                        // Clear location error
                        if (errors.locations) {
                          delete newErrors.locations;
                        }
                        delete newErrors.general;
                        setErrors(newErrors);
                      }
                    }}
                    defaultOption="Select location"
                    errors={errors}
                  />
                </div>

                <div className="relative" ref={zipcodeDropdownRef}>
                  <FormTextInput
                    name="zip"
                    label="ZIP Code"
                    required
                    errors={errors}
                    value={formData.zip || ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      setHasUserTypedZip(true);
                      setUserEnterZipCode(value);
                      // Clear city and state when zipcode is manually changed
                      setFormData({
                        ...formData,
                        zip: value,
                        city: "",
                        state: "",
                      });

                      // Check if user is typing without location selected
                      if (value && value.trim().length > 0) {
                        if (
                          !formData.locations ||
                          formData.locations.trim() === ""
                        ) {
                          // Show error on location field
                          setErrors({
                            ...errors,
                            locations: "Please select country",
                          });
                        } else {
                          // Clear location error if location is selected
                          const newErrors = { ...errors };
                          if (newErrors.locations === "Please select country") {
                            delete newErrors.locations;
                          }
                          setErrors(newErrors);
                        }
                      } else {
                        // Clear location error when zipcode is cleared
                        const newErrors = { ...errors };
                        if (newErrors.locations === "Please select country") {
                          delete newErrors.locations;
                        }
                        setErrors(newErrors);
                      }

                      // Clear other zip errors if they exist
                      if (errors.zip) {
                        const newErrors = { ...errors };
                        delete newErrors.zip;
                        delete newErrors.general;
                        setErrors(newErrors);
                      }
                    }}
                    onFocus={() => {
                      if (zipcodeSuggestions.length > 0 || isZipcodeLoading) {
                        setIsZipcodeDropdownOpen(true);
                      }
                    }}
                    placeholder={
                      formData.zip &&
                      formData.zip.trim().length > 0 &&
                      (!formData.locations || formData.locations.trim() === "")
                        ? "Please select location"
                        : "Enter ZIP code"
                    }
                  />

                  {/* Zipcode Suggestions Dropdown */}
                  {isZipcodeDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 w-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                      {isZipcodeLoading ? (
                        // Skeleton Loading State
                        <>
                          {[...Array(5)].map((_, index) => (
                            <div
                              key={index}
                              className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-700 last:border-b-0 animate-pulse"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20 mb-2"></div>
                                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </>
                      ) : zipcodeSuggestions.length > 0 ? (
                        // Actual Results
                        zipcodeSuggestions.map((zipcodeData, index) => (
                          <div
                            key={index}
                            onClick={() => handleZipcodeSelect(zipcodeData)}
                            className="px-4 py-2.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                  {zipcodeData.zip}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                  {zipcodeData.city_id?.name || ""}
                                  {zipcodeData.city_id?.name &&
                                    zipcodeData.state_id?.name &&
                                    ", "}
                                  {zipcodeData.state_id?.name || ""}
                                  {zipcodeData.state_id?.short_name &&
                                    ` (${zipcodeData.state_id.short_name})`}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        // No Results
                        <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                          No zip codes found
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <FormTextInput
                    name="city"
                    label="City"
                    errors={errors}
                    value={formData.city || ""}
                    disabled={true}
                    placeholder="Auto-filled from ZIP code"
                  />
                </div>

                <div>
                  <FormTextInput
                    name="state"
                    label="State"
                    errors={errors}
                    value={formData.state || ""}
                    disabled={true}
                    placeholder="Auto-filled from ZIP code"
                  />
                </div>

                <div>
                  <FormSelectInput
                    name="zip_status"
                    label="Zip Status"
                    errors={errors}
                    value={formData.zip_status || ""}
                    onChange={(value) => {
                      setFormData({ ...formData, zip_status: value });
                      if (errors.zip_status) {
                        setErrors({ ...errors, zip_status: undefined });
                      }
                    }}
                    options={[
                      { _id: "Valid", name: "Valid" },
                      { _id: "Invalid", name: "Invalid" },
                      { _id: "Pending", name: "Pending" },
                      { _id: "Verified", name: "Verified" },
                    ]}
                    valueProp="_id"
                    labelProp="name"
                    defaultOption="Select zip status"
                    nullOption="Yes"
                  />
                </div>

                <div>
                  <FormSelectInput
                    name="vendor_type"
                    label="Vendor Type"
                    required="*"
                    errors={errors}
                    value={formData.vendor_type || ""}
                    onChange={(value) => {
                      setFormData({ ...formData, vendor_type: value });
                      if (errors.vendor_type) {
                        setErrors({ ...errors, vendor_type: undefined });
                      }
                      if (errors.general) {
                        const remainingErrors = Object.keys(errors).filter(
                          (key) => key !== "general" && errors[key]
                        );
                        if (remainingErrors.length === 0) {
                          setErrors({});
                        }
                      }
                    }}
                    options={[
                      { _id: "InNet", name: "InNet" },
                      { _id: "OutNet", name: "OutNet" },
                    ]}
                    valueProp="_id"
                    labelProp="name"
                    defaultOption="Select vendor type"
                    nullOption="Yes"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm space-y-4 bg-white dark:bg-gray-800">
            <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              Location Information
            </h4>
            {/* Show skeleton only while vendor data is loading in edit mode */}
            {showVendorSkeleton ? (
              <div className="grid grid-cols-2 md:grid-cols-4 h-[66px] rounded-sm gap-3 animate-pulse">
                {[...Array(3)].map((_, idx) => (
                  <div
                    key={idx}
                    className="space-y-3 flex flex-col justify-end "
                  >
                    <div
                      className={`h-3 w-24  bg-gray-200 dark:bg-gray-700 rounded ${
                        idx === 2 ? "hidden" : ""
                      }`}
                    />
                    {idx === 2 ? (
                      <div className="flex justify-start">
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center px-5 py-[9px] rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          {isSubmitting ? "Saving..." : "Save Info"}
                        </button>
                      </div>
                    ) : (
                      <div className="h-9 w-full bg-gray-200 dark:bg-gray-700 rounded-md" />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="">
                  <MultiSelectBox
                    label="Industries"
                    options={industries || []}
                    optionLabel="name"
                    optionValue="_id"
                    selectedData={
                      industriesCleared
                        ? []
                        : pendingIndustries?.length > 0
                        ? pendingIndustries.map((ind) => ind.id)
                        : formData.industries?.length > 0
                        ? formData.industries.map((ind) => ind.id)
                        : []
                    }
                    onChange={(selectedIndustryIds) => {
                      if (selectedIndustryIds.length > 0) {
                        const updatedIndustries = selectedIndustryIds.map(
                          (industryId) => {
                            // Check pendingIndustries first, then formData.industries
                            const existingPending = pendingIndustries.find(
                              (ind) => ind.id === industryId
                            );
                            if (existingPending) {
                              return existingPending;
                            }
                            const existing = formData.industries.find(
                              (ind) => ind.id === industryId
                            );
                            if (existing) {
                              return existing;
                            }
                            const categoriesForIndustry =
                              getJobCategoriesForIndustry(industryId);
                            return {
                              id: industryId,
                              categories: [],
                            };
                          }
                        );
                        // Store in pendingIndustries instead of immediately updating formData
                        setPendingIndustries(updatedIndustries);
                        setIndustriesCleared(false); // Reset cleared flag when selecting industries
                        setSelectedIndustriesForAssignment([]);
                      } else {
                        // Clear all: only clear pendingIndustries, don't touch formData.industries
                        // formData.industries should only update from API response
                        setPendingIndustries([]);
                        setIndustriesCleared(true); // Mark as explicitly cleared
                        setSelectedIndustriesForAssignment([]);
                      }
                      if (selectedIndustryIds.length > 0 && errors.industries) {
                        setErrors({ ...errors, industries: undefined });
                      }
                      if (errors.job_categories) {
                        setErrors({ ...errors, job_categories: undefined });
                      }
                    }}
                    selectLabel="Select industries"
                    placeholder="Search industries..."
                    selectAllLabel={true}
                    required={true}
                    error={errors.industries}
                  />
                  {errors.industries && (
                    <p className="mt-1 text-sm text-red-600 ">
                      {errors.industries}
                    </p>
                  )}
                </div>
                {formData.industries && (
                  <div className="w-full">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Job Categories
                    </label>
                    <div
                      ref={jobCategoriesDropdownRef}
                      className="relative w-full"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setIsJobCategoriesDropdownOpen(
                            !isJobCategoriesDropdownOpen
                          )
                        }
                        className={`w-full flex items-center justify-between border px-3 py-2 rounded-lg bg-white dark:bg-gray-800 text-left text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 transition-all duration-200 ${
                          errors.industries
                            ? "border-red-500 focus:border-primary focus-within:ring-2 focus-within:ring-red-200 focus-within:border-primary focus:ring-2 focus:ring-red-200  "
                            : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 focus:border-primary hover:border-gray-400 dark:hover:border-gray-600"
                        }`}
                      >
                        <span className="truncate">
                          {getTotalSelectedCategoriesCount() > 0
                            ? `${getTotalSelectedCategoriesCount()} item${
                                getTotalSelectedCategoriesCount() !== 1
                                  ? "s"
                                  : ""
                              } selected`
                            : "Select job categories"}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-gray-400 transition-transform `}
                        />
                      </button>

                      {isJobCategoriesDropdownOpen && (
                        <>
                          <style>
                            {`
                            .job-category-search-input::placeholder {
                              color: #9ca3af !important;
                            }
                            .job-category-search-input.dark\\:placeholder-gray-400::placeholder {
                              color: #9ca3af !important;
                            }
                          `}
                          </style>
                          <div className="absolute top-full left-0 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg rounded-t-none shadow-lg z-50">
                            <div className="flex items-center p-0 border-b border-gray-300 dark:border-gray-700">
                              <input
                                type="text"
                                placeholder="Search job categories..."
                                className="job-category-search-input w-full p-2 border-none rounded focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-transparent dark:text-white text-sm"
                                value={jobCategorySearchQuery}
                                onChange={(e) =>
                                  setJobCategorySearchQuery(e.target.value)
                                }
                                onClick={(e) => e.stopPropagation()}
                              />
                              {jobCategorySearchQuery && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setJobCategorySearchQuery("");
                                  }}
                                  className="ml-2 p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                                >
                                  <X className="w-5 h-5" aria-hidden="true" />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center justify-between p-2 border-b border-gray-300 dark:border-gray-700">
                              <label className="flex items-center cursor-pointer font-semibold text-sm">
                                <input
                                  type="checkbox"
                                  checked={areAllJobCategoriesSelected()}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      selectAllJobCategories();
                                    } else {
                                      clearAllJobCategories();
                                    }
                                  }}
                                  className="mr-2 h-4 w-4"
                                />
                                Select All
                              </label>
                              <button
                                type="button"
                                onClick={clearAllJobCategories}
                                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 font-semibold text-sm"
                              >
                                Clear All
                              </button>
                            </div>

                            <div className="max-h-[400px] overflow-y-auto">
                              {getFilteredIndustriesWithCategories().length ===
                              0 ? (
                                <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                                  {jobCategorySearchQuery
                                    ? `No job categories found for "${jobCategorySearchQuery}"`
                                    : "No industries selected"}
                                </div>
                              ) : (
                                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                  {getFilteredIndustriesWithCategories().map(
                                    (industry) => {
                                      const isExpanded =
                                        expandedIndustries[industry.id] !==
                                        false;
                                      const selectedCategories =
                                        industry.categories || [];
                                      const allCategories =
                                        industry.allCategories || [];
                                      const filteredCategories =
                                        industry.filteredCategories || [];
                                      const selectedCount =
                                        allCategories.filter((cat) =>
                                          selectedCategories.includes(cat._id)
                                        ).length;
                                      const hasNoCategories =
                                        allCategories.length === 0;
                                      const allSelected =
                                        hasNoCategories ||
                                        (allCategories.length > 0 &&
                                          selectedCount ===
                                            allCategories.length);
                                      const someSelected =
                                        !hasNoCategories &&
                                        selectedCount > 0 &&
                                        !allSelected;

                                      return (
                                        <div
                                          key={industry.id}
                                          className={`bg-white dark:bg-gray-900 ${
                                            allSelected
                                              ? "bg-primary/5 dark:bg-primary/10"
                                              : ""
                                          }`}
                                        >
                                          <div className="flex items-center px-4 py-3">
                                            <div className="flex items-center flex-1">
                                              <label className="flex items-center">
                                                <input
                                                  type="checkbox"
                                                  className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary h-4 w-4 bg-white dark:bg-gray-700"
                                                  checked={allSelected}
                                                  disabled={hasNoCategories}
                                                  ref={(input) => {
                                                    if (input) {
                                                      input.indeterminate =
                                                        someSelected;
                                                    }
                                                  }}
                                                  onChange={() =>
                                                    toggleAllCategoriesForIndustry(
                                                      industry.id
                                                    )
                                                  }
                                                  onClick={(e) =>
                                                    e.stopPropagation()
                                                  }
                                                />
                                                <span
                                                  className={`ml-2 font-medium ${
                                                    allSelected
                                                      ? "text-primary dark:text-primary-300"
                                                      : "text-gray-800 dark:text-white"
                                                  } ${
                                                    hasNoCategories
                                                      ? "opacity-60"
                                                      : ""
                                                  }`}
                                                >
                                                  {industry.name}
                                                  {hasNoCategories && (
                                                    <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                                      (No categories)
                                                    </span>
                                                  )}
                                                </span>
                                              </label>
                                              {someSelected && (
                                                <span className="ml-3 text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                                                  {selectedCount}/
                                                  {allCategories.length}
                                                </span>
                                              )}
                                            </div>

                                            {allCategories.length > 0 && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  toggleIndustry(industry.id);
                                                }}
                                                className={`p-1.5 rounded text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-800 transition-colors ${
                                                  isExpanded
                                                    ? "bg-gray-100 dark:bg-gray-800"
                                                    : ""
                                                }`}
                                                aria-label={
                                                  isExpanded
                                                    ? "Collapse"
                                                    : "Expand"
                                                }
                                              >
                                                {isExpanded ? (
                                                  <ChevronUp className="h-5 w-5" />
                                                ) : (
                                                  <ChevronDown className="h-5 w-5" />
                                                )}
                                              </button>
                                            )}
                                          </div>

                                          {isExpanded &&
                                            filteredCategories.length > 0 && (
                                              <div className="pl-12 pr-4 pb-3 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
                                                {filteredCategories.map(
                                                  (category, catIndex) => {
                                                    const isCategorySelected =
                                                      selectedCategories.includes(
                                                        category._id
                                                      );

                                                    return (
                                                      <div
                                                        key={category._id}
                                                        className={`py-2.5 ${
                                                          catIndex !==
                                                          filteredCategories.length -
                                                            1
                                                            ? "border-b border-gray-100 dark:border-gray-700"
                                                            : ""
                                                        }`}
                                                      >
                                                        <label className="flex items-center">
                                                          <input
                                                            type="checkbox"
                                                            className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary h-4 w-4 bg-white dark:bg-gray-700"
                                                            checked={
                                                              isCategorySelected
                                                            }
                                                            onChange={() =>
                                                              toggleJobCategory(
                                                                industry.id,
                                                                category._id
                                                              )
                                                            }
                                                            onClick={(e) =>
                                                              e.stopPropagation()
                                                            }
                                                          />
                                                          <span
                                                            className={`ml-2 text-sm ${
                                                              isCategorySelected
                                                                ? "text-primary-700 dark:text-primary-300 font-medium"
                                                                : "text-gray-700 dark:text-gray-300"
                                                            }`}
                                                          >
                                                            {category.name}
                                                          </span>
                                                        </label>
                                                      </div>
                                                    );
                                                  }
                                                )}
                                              </div>
                                            )}
                                        </div>
                                      );
                                    }
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                    {errors.industries && (
                      <p className="mt-1 text-sm text-red-600 ">
                        {errors.industries}
                      </p>
                    )}
                  </div>
                )}
                <div className="flex items-start pt-[27.8px] justify-start">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center px-5 py-[9px] rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    {isSubmitting ? "Saving..." : "Save Info"}
                  </button>
                </div>
              </div>
            )}
            {(vendorId || id) && (
              <div className="col-span-4 grid grid-cols-2 gap-3">
                <div className="border border-gray-200 dark:border-gray-700 rounded-sm bg-white dark:bg-gray-800">
                  <div className="bg-secondary dark:bg-secondary px-4 py-3 rounded-t-sm flex items-center justify-between">
                    <h3 className="text-secondary-foreground font-semibold text-sm">
                      Locations Not Assigned
                    </h3>
                    <span className="bg-primary/80 dark:bg-primary/80 text-white text-xs font-medium rounded-full w-6 h-6 flex items-center justify-center">
                      {(() => {
                        const industriesWithoutLocations =
                          formData.industries?.filter(
                            (ind) =>
                              !assignedLocations.some(
                                (assigned) => assigned.id === ind.id
                              )
                          ) || [];
                        return industriesWithoutLocations.length;
                      })()}
                    </span>
                  </div>
                  {moreThanOneIndustryError && (
                    <div className="my-4 mx-2 sm:mx-4 p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-400 text-sm rounded">
                      "You can only select one industry"
                    </div>
                  )}

                  {/* Content Area */}
                  <div className="py-4 ">
                    {(() => {
                      const industriesWithoutLocations =
                        formData.industries?.filter(
                          (ind) =>
                            !assignedLocations.some(
                              (assigned) => assigned.id === ind.id
                            )
                        ) || [];
                      return industriesWithoutLocations.length > 0;
                    })() ? (
                      <>
                        <div className="space-y-2 max-h-[210px] overflow-y-auto px-4">
                          {formData.industries
                            .filter(
                              (ind) =>
                                !assignedLocations.some(
                                  (assigned) => assigned.id === ind.id
                                )
                            )
                            .map((selectedIndustry) => {
                              const industryName =
                                industries.find(
                                  (ind) => ind._id === selectedIndustry.id
                                )?.name || selectedIndustry.id;

                              const isChecked =
                                selectedIndustriesForAssignment.includes(
                                  selectedIndustry.id
                                );

                              return (
                                <label
                                  key={selectedIndustry.id}
                                  className="flex items-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 p-[1px] rounded"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        if (
                                          selectedIndustriesForAssignment.length >=
                                          1
                                        ) {
                                          setMoreThanOneIndustryError(true);

                                          // auto hide after 3 seconds
                                          setTimeout(() => {
                                            setMoreThanOneIndustryError(false);
                                          }, 3000);

                                          return;
                                        }

                                        setMoreThanOneIndustryError(false);
                                        setSelectedIndustriesForAssignment([
                                          selectedIndustry.id,
                                        ]);
                                      } else {
                                        setSelectedIndustriesForAssignment([]);
                                        setMoreThanOneIndustryError(false);
                                      }
                                    }}
                                    className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary h-4 w-4 bg-white dark:bg-gray-700"
                                  />

                                  <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                                    {industryName}
                                  </span>
                                </label>
                              );
                            })}
                        </div>

                        {selectedIndustriesForAssignment.length > 0 && (
                          <div className="mt-4 px-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <button
                              type="button"
                              onClick={() => {
                                const selectedIndustry =
                                  formData.industries.find((ind) =>
                                    selectedIndustriesForAssignment.includes(
                                      ind.id
                                    )
                                  );

                                if (!selectedIndustry) {
                                  toast.error("Please select an industry");
                                  return;
                                }

                                const industryName =
                                  industries.find(
                                    (ind) => ind._id === selectedIndustry.id
                                  )?.name || selectedIndustry.id;

                                const countryName =
                                  countries.find(
                                    (country) =>
                                      formData.locations &&
                                      formData.locations === country._id
                                  )?.name || "N/A";

                                navigate("/settings/vendor/assign-locations", {
                                  state: {
                                    vendorId: vendorId || id,
                                    vendorName: formData.company_name || "N/A",
                                    industryId: selectedIndustry.id,
                                    industryName: industryName,
                                    countryId:
                                      formData.locations &&
                                      formData.locations.trim() !== ""
                                        ? formData.locations
                                        : null,
                                    countryName: countryName,
                                  },
                                });
                              }}
                              className="w-full inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-all duration-200 gap-2"
                            >
                              <Plus className="w-4 h-4" />
                              Add Location
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                        No industries selected
                      </p>
                    )}
                  </div>
                </div>

                <div className="border border-gray-200 dark:border-gray-700 rounded-sm bg-white dark:bg-gray-800">
                  {/* Title Bar */}
                  <div className="bg-secondary dark:bg-secondary px-4 py-3 rounded-t-sm flex items-center justify-between">
                    <h3 className="text-secondary-foreground font-semibold text-sm">
                      Locations Assigned
                    </h3>
                    <span className="bg-primary/80 dark:bg-primary/80 text-white text-xs font-medium rounded-full w-6 h-6 flex items-center justify-center">
                      {assignedLocations.length}
                    </span>
                  </div>
                  {/* Content Area */}
                  <div className="py-4 ">
                    {assignedLocations.length > 0 ? (
                      <div className="space-y-[6px] max-h-[200px] overflow-y-auto px-4 ">
                        {assignedLocations.map((assignedIndustry) => {
                          const industryName =
                            industries.find(
                              (ind) => ind._id === assignedIndustry.id
                            )?.name || assignedIndustry.id;
                          return (
                            <div
                              key={assignedIndustry.id}
                              className="flex items-center p-[1.8px] rounded"
                            >
                              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                                {industryName}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                        No locations assigned
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          {industriesWithUniqueLocations && (
            <div className="col-span-2 -mx-4 -mt-2 dark:bg-gray-700 ">
              <MUIDataTable
                items={industriesWithUniqueLocations
                  .filter((item) => {
                    if (!searchText) return true;
                    const searchLower = searchText.toLowerCase();
                    return (
                      (item.industry_name || "")
                        .toLowerCase()
                        .includes(searchLower) ||
                      String(item.uniqueStates || 0).includes(searchLower) ||
                      String(item.uniqueCities || 0).includes(searchLower) ||
                      String(item.uniqueZips || 0).includes(searchLower)
                    );
                  })
                  .map((item, index) => ({
                    id: item.industry_id || `industry-${index}`,
                    counter: index + 1,
                    industry_name: item.industry_name || "-",
                    uniqueStates: item.uniqueStates ?? 0,
                    uniqueCities: item.uniqueCities ?? 0,
                    uniqueZips: item.uniqueZips ?? 0,
                    industry_id: item.industry_id,
                    _originalItem: item, // Store original item for actions
                  }))}
                columnDefs={[
                  {
                    field: "counter",
                    headerName: "#",
                    width: 10,
                    sortable: true,
                    filterable: false,
                  },
                  {
                    field: "actions",
                    headerName: "Actions",
                    minWidth: 150,
                    sortable: true,
                    filterable: false,
                    renderCell: (params) => {
                      const item = params.row._originalItem;
                      return (
                        <div className="flex items-center justify-start gap-2 mt-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const countryName =
                                countries.find(
                                  (country) =>
                                    formData.locations &&
                                    formData.locations === country._id
                                )?.name || "N/A";

                              navigate("/settings/vendor/assign-locations", {
                                state: {
                                  vendorId: vendorId || id,
                                  vendorName: formData.company_name || "N/A",
                                  industryId: item.industry_id,
                                  industryName:
                                    item.industry_name ||
                                    industries.find(
                                      (ind) => ind._id === item.industry_id
                                    )?.name ||
                                    "N/A",
                                  countryId:
                                    formData.locations &&
                                    formData.locations.trim() !== ""
                                      ? formData.locations
                                      : null,
                                  countryName,
                                  isEditExistingLocations: true,
                                },
                              });
                            }}
                            className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
                            title="Edit Industry Locations"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteModal(
                                item.industry_id,
                                item.industry_name ||
                                  industries.find(
                                    (ind) => ind._id === item.industry_id
                                  )?.name ||
                                  "Unknown Industry"
                              );
                            }}
                            className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                            title="Delete Industry Locations"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    },
                  },
                  {
                    field: "industry_name",
                    headerName: "Industries",
                    flex: 1,
                    minWidth: 150,
                    pinnable: true,
                  },
                  {
                    field: "uniqueStates",
                    headerName: "Total States",
                    flex: 1,
                    minWidth: 120,
                    type: "string",
                    pinnable: true,
                  },
                  {
                    field: "uniqueCities",
                    headerName: "Total Cities",
                    flex: 1,
                    minWidth: 120,
                    type: "string",
                    pinnable: true,
                  },
                  {
                    field: "uniqueZips",
                    headerName: "Total Zip Codes",
                    flex: 1,
                    minWidth: 150,
                    type: "string",
                    pinnable: true,
                  },
                ]}
                onPaginationModelChange={(params) => {
                  setPaginationModel({
                    pageSize: params.pageSize,
                    page: params.page + 1,
                  });
                }}
                onPageSizeChange={(newPageSize) => {
                  setPaginationModel({
                    ...paginationModel,
                    pageSize: newPageSize,
                  });
                }}
                totalItems={
                  industriesWithUniqueLocations.filter((item) => {
                    if (!searchText) return true;
                    const searchLower = searchText.toLowerCase();
                    return (
                      (item.industry_name || "")
                        .toLowerCase()
                        .includes(searchLower) ||
                      String(item.uniqueStates || 0).includes(searchLower) ||
                      String(item.uniqueCities || 0).includes(searchLower) ||
                      String(item.uniqueZips || 0).includes(searchLower)
                    );
                  }).length
                }
                searchText={searchText}
                setSearchText={setSearchText}
                paginationModel={paginationModel}
                searchable="Yes"
                paginationMode="client"
                disableColumnMenu="No"
                height="600px"
                isLoading={isVendorLoading}
              />
            </div>
          )}
        </form>
      </div>

      {/* Delete Industry Locations Modal */}
      {showDeleteModal && selectedIndustry && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDeleteIndustry}
          isLoading={isDeletingIndustry}
          modalType="delete"
          deleteButtonText="Delete Industry Locations"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete all locations for industry{" "}
            <span className="font-semibold">"{selectedIndustry.name}"</span>?
            This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
