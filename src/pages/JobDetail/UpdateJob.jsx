import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import FormSelectInput from "../../components/ui/FormSelectInput";
import FormTextInput from "../../components/ui/FormTextInput";
import FormTextArea from "../../components/ui/FormTextArea";
import PhoneInput from "../../components/ui/PhoneInput";
import MUIDataTable from "../../components/DataTable/muigrid";
import {
  FileText,
  DollarSign,
  Calendar,
  Users,
  Phone,
  Globe,
  Save,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { validateEmail } from "../../utils/emailValidation";
import toast from "react-hot-toast";
import api from "../../lib/api";
import { getIndustryDrd } from "../../services/industryService";
export default function UpdateJob() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [leadData, setLeadData] = useState(null);
  const [cardType, setCardType] = useState([]);
  const [errors, setErrors] = useState({});
  const [showJobDetailSkeleton, setShowJobDetailSkeleton] = useState(true);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [industries, setIndustries] = useState([]);
  const [jobCategories, setJobCategories] = useState([]);
  const [month, setMonth] = useState([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState("creditCard");
  const [uploadedImages, setUploadedImages] = useState([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const fileInputRef = useRef(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const [cardNumberFocused, setCardNumberFocused] = useState(false);
  const [cardNumberEdited, setCardNumberEdited] = useState(false);
  const [cvvFocused, setCvvFocused] = useState(false);
  const [cvvEdited, setCvvEdited] = useState(false);
  const [formData, setFormData] = useState({
    scheduledOn: "",
    tech: "",
    status: "",
    industry: "",
    callType: "",
    siteName: "",
    clientName: "",
    email: "",
    phone: "",
    altPhone: "",
    deliveryType: "",
    specialInstruction: "",
    pickupLocation: "",
    scheduledDate: "",
    scheduledTime: "",
    jobIndustry: "",
    jobCategory: "",
    customerZip: "",
    techDistanceFromCustomer: "",
    notesForDriver: "",
    // Payment Options fields - Credit Card
    cardType: "",
    cardNumber: "",
    cardHolderName: "",
    month: "",
    year: "",
    cvv: "",
    zip: "",
    state: "",
    city: "",
    // Payment Options fields - Other methods
    zelleAuthNumber: "",
    venmo: "",
    cashApp: "",
    vendorPay: "",
    // Close Job fields
    closeCardType: "",
    closeCardCustomer: "",
    closeLast4Digits: "",
    closeMonth: "",
    closeYear: "",
    closeCvv: "",
    closeZip: "",
    closeState: "",
    closeCity: "",
  });

  const [serviceTechnicians] = useState([
    {
      id: "tech-1",
      phone: "+1781905832",
      city: "ALABASTER",
      state: "ALABASTER",
      zip: "ALABASTER",
      distance: 0,
      missing: 0,
    },
    {
      id: "tech-2",
      phone: "+1781905832",
      city: "ALABASTER",
      state: "ALABASTER",
      zip: "ALABASTER",
      distance: 0,
      missing: 0,
    },
    {
      id: "tech-3",
      phone: "+1781905832",
      city: "ALABASTER",
      state: "ALABASTER",
      zip: "ALABASTER",
      distance: 0,
      missing: 0,
    },
  ]);

  const serviceTechnicianColumnDefs = [
    { headerName: "Phase", field: "phone", minWidth: 120, flex: 1 },
    { headerName: "City", field: "city", minWidth: 120, flex: 1 },
    { headerName: "State", field: "state", minWidth: 120, flex: 1 },
    { headerName: "ZIP", field: "zip", minWidth: 120, flex: 1 },
    { headerName: "Distance", field: "distance", minWidth: 120, flex: 1 },
    { headerName: "Missing", field: "missing", minWidth: 120, flex: 1 },
  ];

  const serviceTechnicianItems = serviceTechnicians.map((tech) => ({
    id: tech.id,
    phone: tech.phone,
    city: tech.city,
    state: tech.state,
    zip: tech.zip,
    distance: tech.distance,
    missing: tech.missing,
  }));

  const [invoiceDetails] = useState([
    {
      description: "Jump Start",
      quantity: 1,
      serviceCost: 141,
      taskFees: 0,
      gstPrice: 0,
      eotMiles: 0,
      amount: 0,
    },
  ]);

  const [paymentDetails] = useState({
    totalPaid: 0,
    paidBy: 141,
    vendorPayment: 0,
    naTotal: 0,
    refundAmount: 0,
    discount: 0,
    clientPaid: 0,
    netAmount: 0,
  });

  useEffect(() => {
    if (id) {
      setIsInitialLoading(true);
      setShowJobDetailSkeleton(true);
    }
  }, [id]);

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

  const getleadbyid = async () => {
    try {
      setIsInitialLoading(true);
      setShowJobDetailSkeleton(true);
      const response = await api.get(`lead/${id}`);
      if (response.status === 200 || response.status === 201) {
        setLeadData(response.data.data);
        // Log attachments to verify they're being fetched from API response
        console.log(
          "Lead data fetched, attachments:",
          response.data.data?.attachments
        );
      } else {
        toast.error("Failed to fetch lead details");
      }
    } catch (err) {
      console.error("Error fetching lead:", err);
      toast.error("Failed to fetch lead details");
    } finally {
      setIsInitialLoading(false);
      setShowJobDetailSkeleton(false);
    }
  };

  const getCardType = async () => {
    try {
      const response = await api.post("job_helpers/card_type/getAll");
      if (response.status === 200 || response.status === 201) {
        // Handle both response structures: direct array or object with cardTypes property
        const cardTypesData =
          response?.data?.data?.cardTypes || response?.data?.data || [];
        setCardType(Array.isArray(cardTypesData) ? cardTypesData : []);
      } else {
        setCardType([]);
        toast.error("Failed to fetch card types");
      }
    } catch (error) {
      console.error("Error fetching card types:", error);
      toast.error("Failed to fetch card types");
      setCardType([]);
    }
  };

  const getMonth = async () => {
    try {
      const response = await api.get("lead/months/drd");
      if (response.status === 200 || response.status === 201) {
        setMonth(response?.data?.data);
      } else {
        toast.error("Failed to fetch months");
        setMonth([]);
      }
    } catch (error) {
      console.error("Error fetching months:", error);
      toast.error("Failed to fetch months");
      setMonth([]);
    }
  };

  useEffect(() => {
    fetchIndustryDrd();
    getCardType();
    getMonth();
  }, []);

  useEffect(() => {
    if (id) {
      getleadbyid();
    }
  }, [id]);

  // Map lead data to form when leadData is available
  useEffect(() => {
    if (leadData && !isInitialLoading) {
      setShowJobDetailSkeleton(false);
    }
    if (leadData) {
      const industryId = leadData.industry_id?._id || "";
      const jobCategoryId = leadData.job_category_id?._id || "";
      const jobCategory = leadData.job_category_id;

      setFormData((prev) => ({
        ...prev,
        clientName: `${leadData.first_name || ""} ${
          leadData.last_name || ""
        }`.trim(),
        email: leadData.email || "",
        phone: leadData.phone || "",
        altPhone: leadData.alternate_phone || "",
        industry: industryId,
        jobIndustry: industryId,
        jobCategory: jobCategoryId,
        // Payment Options fields - Credit Card
        cardType: leadData.card_type_id || "",
        cardNumber: "", // Don't show encrypted value, user needs to enter new one
        cardHolderName: leadData.card_holder_name || "",
        // Track if card number exists (encrypted) to show masked placeholder
        _hasEncryptedCardNumber: !!leadData.card_number,
        month: leadData.card_month_id || "",
        year: leadData.card_year || "",
        cvv: "", // Don't show encrypted value, user needs to enter new one
        zip: leadData.card_zip || "",
        state: leadData.card_state || "",
        city: leadData.card_city || "",
        // Payment Options fields - Other methods
        zelleAuthNumber: leadData.zelle_auth_number || "",
        // Track if CVV exists (encrypted) to show masked placeholder
        _hasEncryptedCvv: !!leadData.card_CVV,
        venmo: leadData.venmo || "",
        cashApp: leadData.cash_app || "",
        vendorPay: leadData.vendor_pay || "",
        // Close Job fields
        closeCardType: leadData.card_type_id || "",
        closeLast4Digits: leadData.card_last_4_digits || "",
        closeMonth: leadData.card_month_id || "",
        closeYear: leadData.card_year || "",
        closeCvv: leadData.card_CVV || "",
        closeZip: leadData.card_zip || "",
        closeState: leadData.card_state || "",
        closeCity: leadData.card_city || "",
        // Other fields
        scheduledOn: leadData.scheduled_on || "",
        scheduledDate: leadData.scheduled_on
          ? new Date(leadData.scheduled_on).toISOString().split("T")[0]
          : "",
        scheduledTime: leadData.scheduled_on
          ? new Date(leadData.scheduled_on).toTimeString().slice(0, 5)
          : "",
        specialInstruction:
          leadData.special_instruction || leadData.additional_data || "",
        customerZip: leadData.customer_zip || "",
        notesForDriver: leadData.notes_for_driver || "",
      }));

      // Set job category from lead data instead of making API call
      if (jobCategory && jobCategory._id) {
        setJobCategories([jobCategory]);
      } else {
        setJobCategories([]);
      }

      // Reset card number and CVV edit state when new lead data is loaded
      setCardNumberEdited(false);
      setCvvEdited(false);
    }
  }, [leadData]);

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
    // Clear error for this field
    if (errors[field]) {
      setErrors({ ...errors, [field]: null });
    }
  };

  const handleEmailChange = (e) => {
    const emailValue = e.target.value;
    setFormData({ ...formData, email: emailValue });
    // Validate email if provided
    if (emailValue && emailValue.trim()) {
      const emailError = validateEmail(emailValue, false);
      if (emailError) {
        setErrors({ ...errors, email: emailError });
      } else {
        // Clear error if email is valid
        if (errors.email) {
          const newErrors = { ...errors };
          delete newErrors.email;
          setErrors(newErrors);
        }
      }
    } else {
      // Clear error if field is empty (since it's optional)
      if (errors.email) {
        const newErrors = { ...errors };
        delete newErrors.email;
        setErrors(newErrors);
      }
    }
  };

  const handleInputChangeEvent = (field) => (e) => {
    handleInputChange(field, e.target.value);
  };

  const handleRefresh = () => {
    getleadbyid();
    getCardType();
    getMonth();
  };

  // Convert file to base64
  const convertFileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result;
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  };

  // Handle file selection
  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    // Filter only image files
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));

    if (imageFiles.length === 0) {
      toast.error("Please select image files only");
      return;
    }

    if (!id) {
      toast.error("Lead ID not found. Please refresh the page.");
      return;
    }

    setIsUploadingImages(true);

    try {
      // Convert all images to base64
      const base64Images = await Promise.all(
        imageFiles.map((file) => convertFileToBase64(file))
      );

      // Prepare payload
      const payload = {
        id: id,
        img: base64Images,
      };

      // Call upload API
      const response = await api.post(
        "job_helpers/job_detail/upload_imgs",
        payload
      );

      if (response.status === 200 || response.status === 201) {
        toast.success("Images uploaded successfully");
        await handleJobCreatedUpdate();
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        // Refresh lead data to get updated attachments from API response
        await getleadbyid();
      } else {
        toast.error("Failed to upload images");
      }
    } catch (error) {
      console.error("Error uploading images:", error);
      const errorMessage =
        error?.response?.data?.message || "Failed to upload images";
      toast.error(errorMessage);
    } finally {
      setIsUploadingImages(false);
    }
  };

  // Handle browse button click
  const handleBrowseClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Get attachments from leadData
  const getAttachments = () => {
    console.log("lead data is ", leadData?.attachments);
    if (!leadData?.attachments || !Array.isArray(leadData?.attachments)) {
      return [];
    }
    return leadData?.attachments;
  };

  // Construct full image URL from attachment path
  const getImageUrl = (attachmentPath) => {
    if (!attachmentPath) return "";
    // If it's already a full URL, return as is
    if (
      attachmentPath.startsWith("http://") ||
      attachmentPath.startsWith("https://")
    ) {
      return attachmentPath;
    }
    // Construct full URL from API base URL
    const baseApiUrl = import.meta.env.VITE_PUBLIC_API || "";
    const apiBase = baseApiUrl.endsWith("/api")
      ? baseApiUrl.slice(0, -4)
      : baseApiUrl;
    // Remove leading slash from attachment path if present
    const cleanPath = attachmentPath.startsWith("/")
      ? attachmentPath.slice(1)
      : attachmentPath;
    return `${apiBase}/${cleanPath}`;
  };

  // Get all images from attachments in lead response
  const getAllImages = () => {
    const attachments = getAttachments();
    const attachmentUrls = attachments.map((path) => getImageUrl(path));
    // Only use attachments from API response, not base64 images from state
    return attachmentUrls;
  };

  // Handle image click to open modal
  const handleImageClick = (index) => {
    setCurrentImageIndex(index);
    setShowImageModal(true);
  };

  // Handle carousel navigation in card
  const handlePreviousCarousel = () => {
    const images = getAllImages();
    setCurrentCarouselIndex((prev) =>
      prev > 0 ? prev - 1 : images.length - 1
    );
  };

  const handleNextCarousel = () => {
    const images = getAllImages();
    setCurrentCarouselIndex((prev) =>
      prev < images.length - 1 ? prev + 1 : 0
    );
  };

  // Handle modal navigation
  const handlePreviousImage = () => {
    const images = getAllImages();
    setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNextImage = () => {
    const images = getAllImages();
    setCurrentImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  // Handle keyboard navigation in modal
  useEffect(() => {
    if (!showImageModal) return;

    const handleKeyDown = (e) => {
      const images = getAllImages();
      if (e.key === "ArrowLeft") {
        setCurrentImageIndex((prev) =>
          prev > 0 ? prev - 1 : images.length - 1
        );
      } else if (e.key === "ArrowRight") {
        setCurrentImageIndex((prev) =>
          prev < images.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === "Escape") {
        setShowImageModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showImageModal]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      if (!id) {
        toast.error("Lead ID not found. Please refresh the page.");
        setLoading(false);
        return;
      }

      // Prepare payload for add_card_details API
      // Include all payment method fields, even if empty strings
      // Ensure all values are strings as required by the API
      const payload = {
        id: String(id || ""), // Lead ID
        card_type_id: String(formData.cardType || ""),
        card_month_id: String(formData.month || ""),
        card_number: String(formData.cardNumber || ""),
        card_year: String(formData.year || ""),
        card_CVV: String(formData.cvv || ""),
        card_holder_name: String(formData.cardHolderName || ""),
        card_zip: String(formData.zip || ""),
        card_city: String(formData.city || ""),
        card_state: String(formData.state || ""),
        zelle_auth_number: String(formData.zelleAuthNumber || ""),
        venmo: String(formData.venmo || ""),
        cash_app: String(formData.cashApp || ""),
        vendor_pay: String(formData.vendorPay || ""),
      };

      const response = await api.post("lead/add_card_details", payload);

      if (response.status === 200 || response.status === 201) {
        toast.success("Card details saved successfully");
        // Refresh the lead data to get updated values
        await handleJobCreatedUpdate();
        await getleadbyid();
      } else {
        toast.error("Failed to save card details");
      }
    } catch (error) {
      console.error("Error saving card details:", error);
      const apiErrors = error.response?.data;

      if (apiErrors?.error && Array.isArray(apiErrors.error)) {
        const errorMessages = apiErrors.error
          .map((err) => (typeof err === "string" ? err : JSON.stringify(err)))
          .join(", ");
        toast.error(
          `${apiErrors.message || "Validation error"}: ${errorMessages}`
        );
      } else if (apiErrors?.error && typeof apiErrors.error === "object") {
        const errorObj = {};
        Object.entries(apiErrors.error).forEach(([field, msg]) => {
          errorObj[field] = msg;
        });
        setErrors(errorObj);
        toast.error(apiErrors.message || "Failed to save card details");
      } else {
        const errorMessage =
          apiErrors?.message ||
          apiErrors?.error ||
          "Failed to save card details";
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      if (!leadData) {
        toast.error("Lead data not loaded. Please refresh the page.");
        setLoading(false);
        return;
      }

      // Start with existing lead data to preserve all fields including:
      // - zelle_auth_number, venmo, cash_app, vendor_pay
      // - All other existing fields from the API response
      const payload = {
        ...leadData,
      };

      // Map form fields to API field names
      // Basic Information
      if (formData.scheduledOn !== undefined)
        payload.scheduled_on = formData.scheduledOn || null;
      if (formData.tech !== undefined) payload.tech = formData.tech || null;
      if (formData.status !== undefined)
        payload.status = formData.status || null;
      if (formData.callType !== undefined)
        payload.call_type = formData.callType || null;
      if (formData.siteName !== undefined)
        payload.site_name = formData.siteName || null;

      // Summary fields
      if (formData.email !== undefined) payload.email = formData.email || null;
      if (formData.phone !== undefined) payload.phone = formData.phone || null;
      if (formData.altPhone !== undefined)
        payload.alternate_phone = formData.altPhone || null;
      if (formData.deliveryType !== undefined)
        payload.delivery_type = formData.deliveryType || null;
      if (formData.specialInstruction !== undefined)
        payload.special_instruction = formData.specialInstruction || null;

      // Client Location
      if (formData.pickupLocation !== undefined)
        payload.pickup_location = formData.pickupLocation || null;
      if (formData.scheduledDate !== undefined)
        payload.scheduled_date = formData.scheduledDate || null;
      if (formData.scheduledTime !== undefined)
        payload.scheduled_time = formData.scheduledTime || null;

      // Assign Tech
      if (formData.jobIndustry !== undefined)
        payload.industry_id = formData.jobIndustry || null;
      if (formData.jobCategory !== undefined)
        payload.job_category_id = formData.jobCategory || null;
      if (formData.customerZip !== undefined)
        payload.customer_zip = formData.customerZip || null;
      if (formData.techDistanceFromCustomer !== undefined)
        payload.tech_distance_from_customer =
          formData.techDistanceFromCustomer || null;
      if (formData.notesForDriver !== undefined)
        payload.notes_for_driver = formData.notesForDriver || null;

      delete payload.card_type_id;
      delete payload.card_month_id;
      delete payload.card_number;
      delete payload.card_year;
      delete payload.card_CVV;
      delete payload.card_holder_name;
      delete payload.card_zip;
      delete payload.card_city;
      delete payload.card_state;
      delete payload.card_last_4_digits;
      delete payload._id;
      delete payload.__v;
      delete payload.createdAt;
      delete payload.updatedAt;

      // Remove nested objects and keep only IDs where needed
      if (payload.industry_id && typeof payload.industry_id === "object") {
        payload.industry_id = payload.industry_id._id;
      }
      if (
        payload.job_category_id &&
        typeof payload.job_category_id === "object"
      ) {
        payload.job_category_id = payload.job_category_id._id;
      }

      const response = await api.put(`lead/${id}`, payload);

      if (response.status === 200 || response.status === 201) {
        toast.success("Lead updated successfully");
        // Refresh the lead data to get updated values
        await getleadbyid();
      } else {
        toast.error("Failed to update lead");
      }
    } catch (error) {
      console.error("Error updating lead:", error);
      const apiErrors = error.response?.data;

      if (apiErrors?.error && Array.isArray(apiErrors.error)) {
        const errorMessages = apiErrors.error
          .map((err) => (typeof err === "string" ? err : JSON.stringify(err)))
          .join(", ");
        toast.error(
          `${apiErrors.message || "Validation error"}: ${errorMessages}`
        );
      } else if (apiErrors?.error && typeof apiErrors.error === "object") {
        const errorObj = {};
        Object.entries(apiErrors.error).forEach(([field, msg]) => {
          errorObj[field] = msg;
        });
        setErrors(errorObj);
        toast.error(apiErrors.message || "Failed to update lead");
      } else {
        const errorMessage =
          apiErrors?.message || apiErrors?.error || "Failed to update lead";
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/job");
  };

  const handleJobCreatedUpdate = async (payload) => {
    try {
      await api.put(`lead/${leadData?._id}`, {
        job_created: true,
      });
    } catch (error) {
      console.error("Error updating job:", error);
      toast.error("Failed to update job");
    }
  };

  return (
    <div className="pb-10 mb-[73px]">
      <PageHeader
        onClick={handleBack}
        buttonTitle="Back"
        addIcon="back"
        title={
          <span className="flex items-center gap-2">
            <FileText className="w-6 h-6" />
            {leadData?.job_created ? "Update " : "Create"} job
          </span>
        }
        isAllowed
        handleRefresh={handleRefresh}
        showRefresh={true}
      />
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 sm:p-4 md:p-4 mt-3 space-y-3">
        {/* Job Detail Section */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Basic Information
          </h4>
          {showJobDetailSkeleton ? (
            <div className="grid grid-cols-2 gap-y-[15.5px] md:grid-cols-4 rounded-sm gap-[0px] gap-x-3 mt-5 animate-pulse">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className=" ">
                  <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                  <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <FormTextInput
                name="scheduledOn"
                label="Scheduled on"
                placeholder="Select scheduled on"
                value={formData.scheduledOn}
                onChange={handleInputChangeEvent("scheduledOn")}
                errors={errors}
              />
              <FormTextInput
                name="tech"
                label="Tech"
                value={formData.tech}
                onChange={handleInputChangeEvent("tech")}
                errors={errors}
              />
              <FormSelectInput
                name="status"
                label="Status"
                options={[
                  { id: "submitted", name: "Submitted" },
                  { id: "interested", name: "Interested" },
                  { id: "pending", name: "Pending" },
                ]}
                valueProp="id"
                labelProp="name"
                value={formData.status}
                onChange={(value) => handleInputChange("status", value)}
                defaultOption="Submitted"
                errors={errors}
                disabled={false}
              />
              <FormSelectInput
                name="industry"
                label="Industry"
                options={industries}
                valueProp="_id"
                labelProp="name"
                value={formData.industry}
                onChange={(value) => handleInputChange("industry", value)}
                defaultOption="Select Industry"
                errors={errors}
                disabled={true}
              />
              <FormTextInput
                name="callType"
                label="Call Type"
                value={formData.callType}
                onChange={handleInputChangeEvent("callType")}
                errors={errors}
              />
              <FormTextInput
                name="siteName"
                label="Site Name"
                placeholder="Enter site name"
                value={formData.siteName}
                onChange={handleInputChangeEvent("siteName")}
                errors={errors}
              />
            </div>
          )}
        </div>
        {/* Summary Section */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Summary
          </h4>
          {showJobDetailSkeleton ? (
            <>
              <div className="grid grid-cols-2 gap-y-[15.5px] md:grid-cols-4 rounded-sm gap-[0px] gap-x-3 mt-5 animate-pulse">
                {[...Array(4)].map((_, idx) => (
                  <div key={idx} className=" ">
                    <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-y-[15.5px] md:grid-cols-4 rounded-sm gap-[0px] gap-x-3 mt-5 animate-pulse">
                {[...Array(1)].map((_, idx) => (
                  <div key={idx} className="flex flex-row items-center gap-18">
                    <div className="h-3 w-3 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-3 w-3 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                  </div>
                ))}
              </div>
              <div className=" col-span-2 md:col-span-4 w-full gap-y-[15.5px] md:grid-cols-4 rounded-sm gap-[0px] gap-x-3 animate-pulse">
                {[...Array(1)].map((_, idx) => (
                  <div key={idx} className=" w-full">
                    <div className="h-3 w-32 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md min-h-[80px]" />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="">
              <div className=" grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <FormTextInput
                  name="clientName"
                  label="Client Name"
                  placeholder="Client Name"
                  value={formData.clientName}
                  onChange={handleInputChangeEvent("clientName")}
                  errors={errors}
                  disabled={true}
                />
                <FormTextInput
                  name="email"
                  label="Email"
                  type="email"
                  placeholder="example@gmail.com"
                  value={formData.email || ""}
                  onChange={handleEmailChange}
                  errors={errors}
                  disabled={true}
                />
                <PhoneInput
                  name="phone"
                  label="Phone"
                  placeholder="+111 655 241 870"
                  value={formData.phone}
                  onChange={(value) => handleInputChange("phone", value || "")}
                  error={errors.phone}
                  defaultIso="us"
                  disabled={true}
                />
                <PhoneInput
                  name="altPhone"
                  label="Alternate Phone"
                  placeholder="(303) 632 -1000"
                  value={formData.altPhone}
                  onChange={(value) =>
                    handleInputChange("altPhone", value || "")
                  }
                  error={errors.altPhone}
                  defaultIso="us"
                  disabled={true}
                />
                <div className=" flex items-center gap-3">
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <div className="relative flex items-center">
                      <input
                        type="radio"
                        name="delivery"
                        checked={formData.deliveryType === "cod"}
                        onChange={() =>
                          handleInputChange("deliveryType", "cod")
                        }
                        className="w-4 h-4 text-primary border-gray-300 focus:ring-primary"
                      />
                    </div>
                    <span className="ml-1">C.O.D</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <div className="relative flex items-center">
                      <input
                        type="radio"
                        name="delivery"
                        checked={formData.deliveryType === "insurance"}
                        onChange={() =>
                          handleInputChange("deliveryType", "insurance")
                        }
                        className="w-4 h-4 text-primary border-gray-300 focus:ring-primary"
                      />
                      <FileText className="w-4 h-4 ml-1 text-gray-600 dark:text-gray-400" />
                    </div>
                    <span className="ml-1">Insurance</span>
                  </label>
                </div>
              </div>

              <div className="md:col-span-4 mb-[-6px]">
                <FormTextArea
                  name="specialInstruction"
                  label="Special Instruction"
                  placeholder="Special Instruction"
                  value={formData.specialInstruction}
                  onChange={handleInputChangeEvent("specialInstruction")}
                  errors={errors}
                  rows={3}
                />
              </div>
            </div>
          )}
        </div>
        {/* Client Location Section */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Client Location
          </h4>
          {showJobDetailSkeleton ? (
            <div className="grid grid-cols-2 gap-y-[15.5px] md:grid-cols-3 rounded-sm gap-[0px] gap-x-3 mt-5 animate-pulse">
              {[...Array(3)].map((_, idx) => (
                <div key={idx} className=" ">
                  <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                  <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormTextInput
                name="pickupLocation"
                label="Pickup Location"
                placeholder="Pickup Location"
                value={formData.pickupLocation}
                onChange={handleInputChangeEvent("pickupLocation")}
                errors={errors}
              />
              <FormTextInput
                name="scheduledDate"
                label="Schedule On Date"
                placeholder="Schedule On Date"
                value={formData.scheduledDate}
                onChange={handleInputChangeEvent("scheduledDate")}
                errors={errors}
              />
              <FormTextInput
                name="scheduledTime"
                label="Schedule On Time"
                placeholder="Schedule On Time"
                value={formData.scheduledTime}
                onChange={handleInputChangeEvent("scheduledTime")}
                errors={errors}
              />
            </div>
          )}
        </div>
        {/* Assign Tech Section */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Assign Tech
          </h4>
          {showJobDetailSkeleton ? (
            <div className="space-y-4 animate-pulse">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {[...Array(5)].map((_, idx) => (
                  <div key={idx}>
                    <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-4">
                <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-md" />
                <div className="md:col-span-4">
                  <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                  <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <FormSelectInput
                  name="jobIndustry"
                  label="Job Industry"
                  options={industries}
                  valueProp="_id"
                  labelProp="name"
                  value={formData.jobIndustry}
                  onChange={(value) => handleInputChange("jobIndustry", value)}
                  defaultOption="Select Job Industry"
                  errors={errors}
                  disabled={true}
                />
                <FormSelectInput
                  name="jobCategory"
                  label="Job Category"
                  options={jobCategories}
                  valueProp="_id"
                  labelProp="name"
                  value={formData.jobCategory}
                  onChange={(value) => handleInputChange("jobCategory", value)}
                  defaultOption="Select Job Category"
                  errors={errors}
                  disabled={true}
                />
                <FormTextInput
                  name="customerZip"
                  label="Customer Zip"
                  placeholder="Customer Zip"
                  value={formData.customerZip}
                  onChange={handleInputChangeEvent("customerZip")}
                  errors={errors}
                />
                <FormTextInput
                  name="techDistanceFromCustomer"
                  label="Tech Radius from Customer Zip"
                  placeholder="Tech Radius from Customer Zip"
                  value={formData.techDistanceFromCustomer}
                  onChange={handleInputChangeEvent("techDistanceFromCustomer")}
                  errors={errors}
                />

                <div className="flex  gap-2 ">
                  <button className="px-6 w-full   bg-gray-800 dark:bg-gray-700 text-white rounded-md hover:bg-gray-700 dark:hover:bg-gray-600 text-sm font-medium">
                    Reset
                  </button>
                  <button className="px-6 w-full  bg-primary text-white rounded-md hover:bg-primary/90 text-sm font-medium flex items-center justify-center gap-4">
                    Send
                    <svg
                      className="w-4 h-4"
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
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-4">
                <div className="bg-primary rounded-md px-3 flex items-center gap-3">
                  <span className="text-white font-medium text-sm">Vishnu</span>
                  <div className="flex items-center gap-2 ml-auto">
                    <button className="p-1.5 bg-white/20 hover:bg-white/30 rounded text-white">
                      <Phone className="w-4 h-4" />
                    </button>
                    <button className="p-1.5 bg-white/20 hover:bg-white/30 rounded text-white">
                      <FileText className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <FormTextInput
                  name="notesForDriver"
                  label="Notes for driver"
                  placeholder="Notes for driver"
                  value={formData.notesForDriver}
                  onChange={handleInputChangeEvent("notesForDriver")}
                  errors={errors}
                />
              </div>
            </>
          )}
        </div>
        {/* Service Technician Table */}
        <div className="">
          <div className="border border-gray-200 dark:border-gray-700 p-4 border-b-0 rounded-t-sm bg-white dark:bg-gray-800">
            <h4 className="text-base font-semibold text-gray-800 dark:text-white">
              Select Technician
            </h4>
          </div>
          <div className="-mx-4 -mt-2 ">
            <MUIDataTable
              items={serviceTechnicianItems}
              columnDefs={serviceTechnicianColumnDefs}
              paginationModel={{ pageSize: 10, page: 1 }}
              onPaginationModelChange={() => {}}
              searchable="Yes"
              pagination="No"
              disableColumnMenu="No"
              height="auto"
              getRowId={(row) => row.id}
              CustomFooter={() => (
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
                  <button className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 text-sm">
                    Apply
                  </button>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Place Submit
                  </span>
                </div>
              )}
            />
          </div>
        </div>

        {/* Client History */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Client History
          </h4>
          {showJobDetailSkeleton ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-pulse">
              {[...Array(2)].map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-8 w-20 bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                  <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded min-h-[154px]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Verification History Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Verification History
                  </h3>
                  <button className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 text-sm font-medium flex items-center gap-2">
                    Action
                    <svg
                      className="w-4 h-4"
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
                  </button>
                </div>
                <div className="h-32 bg-gray-50 dark:bg-gray-700 rounded border-2 border-dashed min-h-[154px] border-gray-300 dark:border-gray-600 flex items-center justify-center">
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    No verification history
                  </span>
                </div>
              </div>

              {/* Image History Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Image History
                  </h3>
                  <div className="flex gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={handleBrowseClick}
                      disabled={isUploadingImages}
                      className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploadingImages ? "Uploading..." : "Browse"}
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 bg-gray-800 dark:bg-gray-700 text-white rounded-md hover:bg-gray-700 dark:hover:bg-gray-600 text-sm font-medium"
                    >
                      Send Link
                    </button>
                  </div>
                </div>
                {(() => {
                  const allImages = getAllImages();
                  if (allImages.length > 0) {
                    return (
                      <div className="relative">
                        {/* Carousel Container */}
                        <div className="relative overflow-hidden rounded border-2 border-dashed border-gray-300 dark:border-gray-600">
                          <div
                            className="flex transition-transform duration-300 ease-in-out"
                            style={{
                              transform: `translateX(-${
                                currentCarouselIndex * 100
                              }%)`,
                            }}
                          >
                            {allImages.map((image, index) => (
                              <div
                                key={index}
                                className="min-w-full aspect-video  max-h-[150px] bg-gray-100 dark:bg-gray-700 flex items-center justify-center cursor-pointer"
                                onClick={() => handleImageClick(index)}
                              >
                                <img
                                  src={image}
                                  alt={`Image ${index + 1}`}
                                  className="w-full max-h-[150px] object-contain hover:opacity-90 transition-opacity"
                                  onError={(e) => {
                                    e.target.src =
                                      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23ddd'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999'%3EImage%3C/text%3E%3C/svg%3E";
                                  }}
                                />
                              </div>
                            ))}
                          </div>

                          {/* Navigation Arrows */}
                          {allImages.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePreviousCarousel();
                                }}
                                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all z-10"
                                aria-label="Previous image"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNextCarousel();
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all z-10"
                                aria-label="Next image"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>
                            </>
                          )}
                        </div>

                        {/* Carousel Indicators */}
                        {allImages.length > 1 && (
                          <div className="flex justify-center gap-2 mt-3">
                            {allImages.map((_, index) => (
                              <button
                                key={index}
                                type="button"
                                onClick={() => setCurrentCarouselIndex(index)}
                                className={`h-2 rounded-full transition-all ${
                                  index === currentCarouselIndex
                                    ? "w-8 bg-primary"
                                    : "w-2 bg-gray-300 dark:bg-gray-600"
                                }`}
                                aria-label={`Go to image ${index + 1}`}
                              />
                            ))}
                          </div>
                        )}

                        {/* Image Count */}
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                          {allImages.length} image
                          {allImages.length !== 1 ? "s" : ""}
                        </div>
                      </div>
                    );
                  } else {
                    return (
                      <div className="h-32 bg-gray-50 min-h-[154px] dark:bg-gray-700 rounded border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          No image history
                        </span>
                      </div>
                    );
                  }
                })()}
              </div>
            </div>
          )}
        </div>
        {/* Invoice Detail */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Invoice Detail
          </h4>
          {showJobDetailSkeleton ? (
            <div className="overflow-x-auto animate-pulse">
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-md mb-2" />
              <div className="space-y-2">
                {[...Array(3)].map((_, idx) => (
                  <div
                    key={idx}
                    className="h-12 bg-gray-200 dark:bg-gray-700 rounded-md"
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Item Description
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Quantity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Service Cost ($)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Task Fees ($)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      GST Price $
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      EOT Mileag
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Amount ($)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Missing
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {invoiceDetails.map((item, index) => (
                    <tr
                      key={index}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.description}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.serviceCost}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.taskFees}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.gstPrice}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.eotMiles}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.amount}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        0
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {/* Payment Detail */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Payment Detail
          </h4>
          {showJobDetailSkeleton ? (
            <div className="overflow-x-auto animate-pulse">
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-md mb-2" />
              <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-md" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Total Paid
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Paid by
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Vendor Payment ($)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      NA Total ($)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Refund Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Discount ($)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Client Paid ($)
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                      Net Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.totalPaid}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.paidBy}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.vendorPayment}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.naTotal}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.refundAmount}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.discount}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.clientPaid}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {paymentDetails.netAmount}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
        {/* Payment Options */}
        <div className="border border-gray-200 min-h-[277px] dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Payment Options
          </h4>
          {showJobDetailSkeleton ? (
            <div className="animate-pulse">
              <div className="flex flex-wrap gap-2 mb-4">
                {[...Array(5)].map((_, idx) => (
                  <div
                    key={idx}
                    className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded-md"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                {[...Array(6)].map((_, idx) => (
                  <div key={idx}>
                    <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col lg:flex-row lg:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod("creditCard")}
                      className={`px-3 py-2 rounded-md text-sm whitespace-nowrap ${
                        selectedPaymentMethod === "creditCard"
                          ? "bg-gray-800 dark:bg-gray-700 text-white"
                          : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                    >
                      Credit Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod("zelle")}
                      className={`px-3 py-2 rounded-md text-sm whitespace-nowrap ${
                        selectedPaymentMethod === "zelle"
                          ? "bg-gray-800 dark:bg-gray-700 text-white"
                          : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                    >
                      Zelle
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod("venmo")}
                      className={`px-3 py-2 rounded-md text-sm whitespace-nowrap ${
                        selectedPaymentMethod === "venmo"
                          ? "bg-gray-800 dark:bg-gray-700 text-white"
                          : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                    >
                      Venmo
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod("cashApp")}
                      className={`px-3 py-2 rounded-md text-sm whitespace-nowrap ${
                        selectedPaymentMethod === "cashApp"
                          ? "bg-gray-800 dark:bg-gray-700 text-white"
                          : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                    >
                      CashApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod("vendorPay")}
                      className={`px-3 py-2 rounded-md text-sm whitespace-nowrap ${
                        selectedPaymentMethod === "vendorPay"
                          ? "bg-gray-800 dark:bg-gray-700 text-white"
                          : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                    >
                      Vendor Pay
                    </button>
                  </div>
                </div>

                <div className="flex items-start mb-4 lg:mb-0">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={loading}
                    className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 text-sm flex items-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>

              {/* Credit Card Fields */}
              {selectedPaymentMethod === "creditCard" && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                    <div className="md:col-span-2">
                      <FormSelectInput
                        name="cardType"
                        label="Card Type"
                        options={cardType}
                        valueProp="_id"
                        labelProp="name"
                        value={formData.cardType}
                        onChange={(value) =>
                          handleInputChange("cardType", value)
                        }
                        defaultOption="Card Type"
                        errors={errors}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <div className="w-full">
                        <label
                          htmlFor="cardNumber"
                          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                        >
                          Card Number
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            name="cardNumber"
                            id="cardNumber"
                            value={
                              cardNumberFocused || cardNumberEdited
                                ? formData.cardNumber || ""
                                : ""
                            }
                            onChange={(e) => {
                              setCardNumberEdited(true);
                              handleInputChange("cardNumber", e.target.value);
                            }}
                            onFocus={() => {
                              setCardNumberFocused(true);
                              // Clear the field when focusing if it has encrypted value and not edited yet
                              if (
                                formData._hasEncryptedCardNumber &&
                                !cardNumberEdited &&
                                !formData.cardNumber
                              ) {
                                handleInputChange("cardNumber", "");
                              }
                            }}
                            onBlur={() => {
                              setCardNumberFocused(false);
                            }}
                            placeholder={
                              formData._hasEncryptedCardNumber &&
                              !cardNumberFocused &&
                              !cardNumberEdited
                                ? "**** **** **** ****"
                                : "Card Number"
                            }
                            className={`w-full px-3 py-2 border text-sm ${
                              errors.cardNumber
                                ? "border-red-500 focus:ring-red-200"
                                : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 hover:border-gray-400 dark:hover:border-gray-600"
                            } rounded-lg focus:ring-2 focus:border-primary dark:bg-gray-800 focus:outline-none dark:text-white transition-all duration-200`}
                          />
                        </div>
                        {errors.cardNumber && (
                          <p className="mt-1 text-sm text-red-600">
                            {errors.cardNumber}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <FormTextInput
                        name="cardHolderName"
                        label="Card Holder Name"
                        placeholder="Card Holder Name"
                        value={formData.cardHolderName}
                        onChange={handleInputChangeEvent("cardHolderName")}
                        errors={errors}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mt-4">
                    <FormSelectInput
                      name="month"
                      label="Month"
                      options={month}
                      valueProp="_id"
                      labelProp="shortName"
                      value={formData.month}
                      onChange={(value) => handleInputChange("month", value)}
                      defaultOption="Month"
                      errors={errors}
                    />
                    <FormSelectInput
                      name="year"
                      label="Year"
                      options={[
                        { id: "2024", name: "2024" },
                        { id: "2025", name: "2025" },
                        { id: "2026", name: "2026" },
                        { id: "2027", name: "2027" },
                        { id: "2028", name: "2028" },
                      ]}
                      valueProp="id"
                      labelProp="name"
                      value={formData.year}
                      onChange={(value) => handleInputChange("year", value)}
                      defaultOption="Year"
                      errors={errors}
                    />
                    <div className="w-full">
                      <label
                        htmlFor="cvv"
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                      >
                        CVV
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          name="cvv"
                          id="cvv"
                          value={
                            cvvFocused || cvvEdited ? formData.cvv || "" : ""
                          }
                          onChange={(e) => {
                            setCvvEdited(true);
                            handleInputChange("cvv", e.target.value);
                          }}
                          onFocus={() => {
                            setCvvFocused(true);
                            // Clear the field when focusing if it has encrypted value and not edited yet
                            if (
                              formData._hasEncryptedCvv &&
                              !cvvEdited &&
                              !formData.cvv
                            ) {
                              handleInputChange("cvv", "");
                            }
                          }}
                          onBlur={() => {
                            setCvvFocused(false);
                          }}
                          placeholder={
                            formData._hasEncryptedCvv &&
                            !cvvFocused &&
                            !cvvEdited
                              ? "***"
                              : "Cvv"
                          }
                          className={`w-full px-3 py-2 border text-sm ${
                            errors.cvv
                              ? "border-red-500 focus:ring-red-200"
                              : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 hover:border-gray-400 dark:hover:border-gray-600"
                          } rounded-lg focus:ring-2 focus:border-primary dark:bg-gray-800 focus:outline-none dark:text-white transition-all duration-200`}
                        />
                      </div>
                      {errors.cvv && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.cvv}
                        </p>
                      )}
                    </div>
                    <FormTextInput
                      name="zip"
                      label="Zip"
                      placeholder="Zip"
                      value={formData.zip}
                      onChange={handleInputChangeEvent("zip")}
                      errors={errors}
                    />
                    <FormTextInput
                      name="state"
                      label="State"
                      placeholder="State"
                      value={formData.state}
                      onChange={handleInputChangeEvent("state")}
                      errors={errors}
                    />
                    <FormTextInput
                      name="city"
                      label="City"
                      placeholder="City"
                      value={formData.city}
                      onChange={handleInputChangeEvent("city")}
                      errors={errors}
                    />
                  </div>
                </>
              )}

              {/* Zelle Field */}
              {selectedPaymentMethod === "zelle" && (
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                  <div className="md:col-span-2">
                    <FormTextInput
                      name="zelleAuthNumber"
                      label="Zelle Auth Number"
                      placeholder="Enter Zelle Auth Number"
                      value={formData.zelleAuthNumber}
                      onChange={handleInputChangeEvent("zelleAuthNumber")}
                      errors={errors}
                    />
                  </div>
                </div>
              )}

              {/* Venmo Field */}
              {selectedPaymentMethod === "venmo" && (
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                  <div className="md:col-span-2">
                    <FormTextInput
                      name="venmo"
                      label="Venmo"
                      placeholder="Enter Venmo"
                      value={formData.venmo}
                      onChange={handleInputChangeEvent("venmo")}
                      errors={errors}
                    />
                  </div>
                </div>
              )}

              {/* CashApp Field */}
              {selectedPaymentMethod === "cashApp" && (
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                  <div className="md:col-span-2">
                    <FormTextInput
                      name="cashApp"
                      label="CashApp"
                      placeholder="Enter CashApp"
                      value={formData.cashApp}
                      onChange={handleInputChangeEvent("cashApp")}
                      errors={errors}
                    />
                  </div>
                </div>
              )}

              {/* Vendor Pay Field */}
              {selectedPaymentMethod === "vendorPay" && (
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                  <div className="md:col-span-2">
                    <FormTextInput
                      name="vendorPay"
                      label="Vendor Pay"
                      placeholder="Enter Vendor Pay"
                      value={formData.vendorPay}
                      onChange={handleInputChangeEvent("vendorPay")}
                      errors={errors}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        {/* Close Job Section */}
        <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Close Job
          </h4>
          {showJobDetailSkeleton ? (
            <div className="animate-pulse">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                {[...Array(3)].map((_, idx) => (
                  <div key={idx}>
                    <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mt-4">
                {[...Array(6)].map((_, idx) => (
                  <div key={idx}>
                    <div className="h-3 w-24 mb-[15px] bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full mt-[13px] bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                <FormSelectInput
                  name="closeCardType"
                  label="Card Type"
                  options={cardType}
                  valueProp="_id"
                  labelProp="name"
                  value={formData.closeCardType}
                  onChange={(value) =>
                    handleInputChange("closeCardType", value)
                  }
                  defaultOption="Select Card Type"
                  errors={errors}
                />
                <FormSelectInput
                  name="closeCardCustomer"
                  label="Card Customer"
                  options={[
                    { id: "customer1", name: "Customer 1" },
                    { id: "customer2", name: "Customer 2" },
                  ]}
                  valueProp="id"
                  labelProp="name"
                  value={formData.closeCardCustomer}
                  onChange={(value) =>
                    handleInputChange("closeCardCustomer", value)
                  }
                  defaultOption="Select Card Customer"
                  errors={errors}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mt-4">
                <FormSelectInput
                  name="closeMonth"
                  label="Month"
                  options={month}
                  valueProp="_id"
                  labelProp="shortName"
                  value={formData.closeMonth}
                  onChange={(value) => handleInputChange("closeMonth", value)}
                  defaultOption="Month"
                  errors={errors}
                />
                <FormSelectInput
                  name="closeYear"
                  label="Year"
                  options={[
                    { id: "2024", name: "2024" },
                    { id: "2025", name: "2025" },
                    { id: "2026", name: "2026" },
                    { id: "2027", name: "2027" },
                    { id: "2028", name: "2028" },
                  ]}
                  valueProp="id"
                  labelProp="name"
                  value={formData.closeYear}
                  onChange={(value) => handleInputChange("closeYear", value)}
                  defaultOption="Year"
                  errors={errors}
                />
                <div className="w-full">
                  <label
                    htmlFor="cvv"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                  >
                    CVV
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="cvv"
                      id="cvv"
                      value={cvvFocused || cvvEdited ? formData.cvv || "" : ""}
                      onChange={(e) => {
                        setCvvEdited(true);
                        handleInputChange("cvv", e.target.value);
                      }}
                      onFocus={() => {
                        setCvvFocused(true);
                        // Clear the field when focusing if it has encrypted value and not edited yet
                        if (
                          formData._hasEncryptedCvv &&
                          !cvvEdited &&
                          !formData.cvv
                        ) {
                          handleInputChange("cvv", "");
                        }
                      }}
                      onBlur={() => {
                        setCvvFocused(false);
                      }}
                      placeholder={
                        formData._hasEncryptedCvv && !cvvFocused && !cvvEdited
                          ? "***"
                          : "Cvv"
                      }
                      className={`w-full px-3 py-2 border text-sm ${
                        errors.cvv
                          ? "border-red-500 focus:ring-red-200"
                          : "border-gray-300 dark:border-gray-700 focus:ring-primary/20 hover:border-gray-400 dark:hover:border-gray-600"
                      } rounded-lg focus:ring-2 focus:border-primary dark:bg-gray-800 focus:outline-none dark:text-white transition-all duration-200`}
                    />
                  </div>
                  {errors.cvv && (
                    <p className="mt-1 text-sm text-red-600">{errors.cvv}</p>
                  )}
                </div>
                <FormTextInput
                  name="closeZip"
                  label="Zip"
                  placeholder="Zip"
                  value={formData.closeZip}
                  onChange={handleInputChangeEvent("closeZip")}
                  errors={errors}
                />
                <FormTextInput
                  name="closeState"
                  label="State"
                  placeholder="State"
                  value={formData.closeState}
                  onChange={handleInputChangeEvent("closeState")}
                  errors={errors}
                />
                <FormTextInput
                  name="closeCity"
                  label="City"
                  placeholder="City"
                  value={formData.closeCity}
                  onChange={handleInputChangeEvent("closeCity")}
                  errors={errors}
                />
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 border-t pt-6 border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px] bg-gray-100 hover:bg-gray-200 cursor-pointer text-gray-700 border border-gray-300 focus:ring-gray-500 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 dark:border-gray-600"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px] bg-primary hover:bg-primary/90 text-white border border-primary focus:ring-primary shadow-sm"
          >
            {loading ? (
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

      {/* Image Carousel Modal */}
      {showImageModal &&
        (() => {
          const allImages = getAllImages();
          if (allImages.length === 0) return null;

          return (
            <div
              className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50"
              onClick={() => setShowImageModal(false)}
            >
              <div className="relative w-full h-full flex items-center justify-center p-4">
                {/* Close Button */}
                <button
                  onClick={() => setShowImageModal(false)}
                  className="absolute top-4 right-4 z-20 text-white hover:text-gray-300 bg-black/50 hover:bg-black/70 rounded-full p-2 transition-all"
                  aria-label="Close modal"
                >
                  <X className="w-6 h-6" />
                </button>

                {/* Previous Button */}
                {allImages.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePreviousImage();
                    }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-20 text-white hover:text-gray-300 bg-black/50 hover:bg-black/70 rounded-full p-3 transition-all"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-8 h-8" />
                  </button>
                )}

                {/* Next Button */}
                {allImages.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNextImage();
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 text-white hover:text-gray-300 bg-black/50 hover:bg-black/70 rounded-full p-3 transition-all"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-8 h-8" />
                  </button>
                )}

                {/* Image Container */}
                <div
                  className="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <img
                    src={`${import.meta.env.VITE_PUBLIC_API}/api/${
                      allImages[currentImageIndex]
                    }`}
                    alt={`Image ${currentImageIndex + 1} of ${
                      allImages.length
                    }`}
                    className="max-w-full max-h-[90vh] object-contain"
                    onError={(e) => {
                      e.target.src =
                        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='400' height='300' fill='%23ddd'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='20'%3EFailed to load image%3C/text%3E%3C/svg%3E";
                    }}
                  />
                </div>

                {/* Image Counter */}
                {allImages.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-black/50 text-white px-4 py-2 rounded-full text-sm">
                    {currentImageIndex + 1} / {allImages.length}
                  </div>
                )}

                {/* Thumbnail Strip */}
                {allImages.length > 1 && (
                  <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex gap-2 max-w-[90vw] overflow-x-auto px-4 py-2 bg-black/50 rounded-lg">
                    {allImages.map((image, index) => (
                      <button
                        key={index}
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex(index);
                        }}
                        className={`flex-shrink-0 w-16 h-16 rounded border-2 overflow-hidden transition-all ${
                          index === currentImageIndex
                            ? "border-primary scale-110"
                            : "border-transparent hover:border-gray-400 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={image}
                          alt={`Thumbnail ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src =
                              "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' fill='%23ddd'/%3E%3C/svg%3E";
                          }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
    </div>
  );
}
