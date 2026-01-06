import React, { useState, useEffect, useRef } from "react";
import { toast, Toaster } from "react-hot-toast";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import api from "../../lib/api";
import usePermissions from "../../lib/userPermission";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import AddUpdateMerchantModal from "./AddUpdateMerchantModal";
import exportReport from "../../components/exportReport";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";

import { Edit, Trash, Plus, Gem, CheckCircle, XCircle } from "lucide-react";
import * as Yup from "yup";
import { validateEmail } from "../../utils/emailValidation";
export default function Merchants() {
  const [merchants, setMerchants] = useState({ totalItems: 0, records: [] });
  const [loading, setLoading] = useState(true);
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [errors, setErrors] = useState({});
  const [rateLimitError, setRateLimitError] = useState(null);
  const { hasPermission } = usePermissions();
  const [searchText, setSearchText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStatusChangeModal, setShowStatusChangeModal] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  // Unified 10s error toaster
  const showErrorToast = (message) => toast.error(message, { duration: 10000 });

  // Extract meaningful backend error message
  const getBackendError = (error) => {
    try {
      const data = error?.response?.data;
      if (!data) return error?.message || "An unexpected error occurred";
      if (typeof data === "string") return data;
      if (data.error) return data.error;
      if (data.message) return data.message;
      if (Array.isArray(data.errors) && data.errors.length > 0)
        return data.errors.join(", ");
      return error?.message || "An unexpected error occurred";
    } catch {
      return "An unexpected error occurred";
    }
  };
  const selectTheme = {
    primaryColor: [
      {
        name: "blue",
        value: "#007bff",
      },
      {
        name: "green",
        value: "#28a745",
      },
      {
        name: "red",
        value: "#dc3545",
      },
      {
        name: "yellow",
        value: "#ffc107",
      },
      {
        name: "purple",
        value: "#6f42c1",
      },
      {
        name: "orange",
        value: "#fd7e14",
      },
    ],
    secondaryColor: [
      {
        name: "blue",
        value: "#007bff",
      },
      {
        name: "green",
        value: "#28a745",
      },
      {
        name: "red",
        value: "#dc3545",
      },
      {
        name: "yellow",
        value: "#ffc107",
      },
      {
        name: "purple",
        value: "#6f42c1",
      },
      {
        name: "orange",
        value: "#fd7e14",
      },
    ],
    fontFamily: [
      {
        name: "Inter",
        value: "Inter",
      },
      {
        name: "Roboto",
        value: "Roboto",
      },
      {
        name: "Open Sans",
        value: "Open Sans",
      },
      {
        name: "Lato",
        value: "Lato",
      },
      {
        name: "Montserrat",
        value: "Montserrat",
      },
      {
        name: "Poppins",
        value: "Poppins",
      },
      {
        name: "Arial",
        value: "Arial",
      },
      {
        name: "Helvetica",
        value: "Helvetica",
      },
    ],
    borderRadius: [
      {
        name: "0px",
        value: "0px",
      },
      {
        name: "4px",
        value: "4px",
      },
      {
        name: "8px",
        value: "8px",
      },
      {
        name: "12px",
        value: "12px",
      },
      {
        name: "16px",
        value: "16px",
      },
      {
        name: "20px",
        value: "20px",
      },
      {
        name: "24px",
        value: "24px",
      },
      {
        name: "999px",
        value: "999px",
      },
    ],
  };

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    company: "",
    domains: [],
    primaryDomains: "",
    databaseInfo: {
      name: "",
      uri: "",
    },
    supportMail: "",
    initiateTicketName: "",
    statusInfo: {
      isActive: true, // Always true
      isDeleted: false, // Always false
      isAgency: false,
    },
    themeConfiguration: {
      primaryColor: "#3B82F6",
      secondaryColor: "#1F2937",
      fontFamily: "Inter",
      borderRadius: "8px",
      darkMode: true,
    },
  });

  const cancelButtonRef = useRef(null);

  useEffect(() => {
    fetchMerchants();
  }, []);

  // Helper function to refresh merchants with a slight delay
  const refreshMerchants = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      fetchMerchants();
    }, 300);
  };

  const fetchMerchants = async () => {
    setLoading(true);
    try {
      const response = await api.post("merchant/getAll", {});

      if (response.status === 200 || response.status === 201) {
        // Handle response structure: { totalItems, records }
        const responseData = response?.data?.data || response?.data;
        setMerchants({
          totalItems: responseData?.totalItems || 0,
          records: responseData?.records || [],
        });
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setMerchants({ totalItems: 0, records: [] });
        showErrorToast("Failed to fetch merchants");
        setRateLimitError(null);
      }
    } catch (error) {
      console.error("Error fetching merchants:", error);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (error?.response?.status === 429) {
        const errorMessage =
          error?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setMerchants({ totalItems: 0, records: [] });
        showErrorToast(errorMessage);
      } else {
        setMerchants({ totalItems: 0, records: [] });
        showErrorToast(
          error?.response?.data?.message || "Failed to fetch merchants"
        );
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const mongoUriRegex =
    /^mongodb(?:\+srv)?:\/\/(?:[^:@]+:[^:@]+@)?[^:\/\s]+(?::\d+)?(?:\/\S*)?$/;

  const merchantSchema = (record) =>
    Yup.object().shape({
      name: Yup.string().required("Merchant Name is required"),
      email: Yup.string()
        .required("Email is required")
        .test(
          "valid-email",
          "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)",
          function (value) {
            if (!value) return true; // required check is handled above
            const error = validateEmail(value, false);
            return error === null; // Return true if valid (no error)
          }
        ),
      company: Yup.string().required("Company is required"),
      initiateTicketName: Yup.string()
        .required("Initiate Ticket Name is required")
        .matches(
          /^[A-Z]{3,6}$/,
          "Initiate Ticket Name must be minimum 3 and maximum 6 uppercase letters (A-Z)"
        ),
      // domains: Yup.array()
      //   .of(Yup.string())
      //   .test(
      //     "at-least-one-domain",
      //     "At least one domain is required",
      //     function (domains) {
      //       if (!domains || domains.length === 0) return false;
      //       return domains.some((domain) => domain && domain.trim() !== "");
      //     }
      //   ),
      supportMail: Yup.string()
        .required("Support email is required")
        .test(
          "valid-email",
          "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)",
          function (value) {
            if (!value) return true; // required check is handled above
            const error = validateEmail(value, false);
            return error === null; // Return true if valid (no error)
          }
        ),
      databaseInfo: Yup.object().shape({
        name: Yup.string().when([], {
          is: () => !record?.databaseInfo?.name,
          then: (schema) => schema.required("Database name is required"),
          otherwise: (schema) => schema,
        }),
        uri: Yup.string()
          .when([], {
            is: () => !record?.databaseInfo?.uri,
            then: (schema) => schema.required("Database URI is required"),
            otherwise: (schema) => schema,
          })
          .matches(
            mongoUriRegex,
            "Please enter a valid MongoDB URI (e.g., mongodb://user:pass@host:port/)"
          ),
      }),
    });

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    console.log("Form submit triggered", { modalMode, formData });
    setIsSubmitting(true);
    setErrors({});
    try {
      // Validate form data with Yup
      await merchantSchema(selectedMerchant).validate(formData, {
        abortEarly: false,
      });
      console.log("Validation passed, making API call...");

      let response;

      if (modalMode === "create") {
        // Create FormData for create merchant (multipart/form-data)
        const formDataPayload = new FormData();
        formDataPayload.append("name", formData.name);
        formDataPayload.append("email", formData.email);
        formDataPayload.append("company", formData.company);
        formDataPayload.append("supportMail", formData.supportMail);

        // Add domains as array
        formData.domains.forEach((domain, index) => {
          if (domain.trim()) {
            formDataPayload.append(`domains[${index}]`, domain.trim());
          }
        });

        // Add initiateTicketName if provided
        if (formData.initiateTicketName) {
          formDataPayload.append(
            "initiateTicketName",
            formData.initiateTicketName
          );
        }

        // Add statusInfo (isActive and isDeleted are hardcoded)
        formDataPayload.append("statusInfo[isActive]", "true");
        formDataPayload.append("statusInfo[isDeleted]", "false");
        formDataPayload.append(
          "statusInfo[isAgency]",
          formData.statusInfo.isAgency ? "true" : "false"
        );

        // Add themeConfiguration
        formDataPayload.append(
          "themeConfiguration[primaryColor]",
          formData.themeConfiguration.primaryColor
        );
        formDataPayload.append(
          "themeConfiguration[secondaryColor]",
          formData.themeConfiguration.secondaryColor
        );
        formDataPayload.append(
          "themeConfiguration[fontFamily]",
          formData.themeConfiguration.fontFamily
        );
        formDataPayload.append(
          "themeConfiguration[borderRadius]",
          formData.themeConfiguration.borderRadius
        );
        formDataPayload.append(
          "themeConfiguration[darkMode]",
          formData.themeConfiguration.darkMode ? "true" : "false"
        );

        // Add databaseInfo if provided
        if (formData.databaseInfo?.name) {
          formDataPayload.append(
            "databaseInfo[name]",
            formData.databaseInfo.name
          );
        }
        if (formData.databaseInfo?.uri) {
          formDataPayload.append(
            "databaseInfo[uri]",
            formData.databaseInfo.uri
          );
        }

        // Send with multipart/form-data (axios will set Content-Type automatically)
        console.log(
          "Making API call to merchant/create with payload:",
          formDataPayload
        );
        response = await api.post("merchant/create", formDataPayload);
        console.log("API response:", response);
      } else {
        // For update, use JSON payload
        const payload = {
          name: formData.name,
          email: formData.email,
          company: formData.company,
          domains: formData.domains.filter((d) => d.trim() !== ""),
          databaseInfo: {
            name: formData.databaseInfo.name,
            uri: formData.databaseInfo.uri,
          },
          supportMail: formData.supportMail,
          initiateTicketName: formData.initiateTicketName,
          themeConfiguration: formData.themeConfiguration,
          statusInfo: {
            isActive: true, // Always true
            isDeleted: false, // Always false
            isAgency:
              formData.statusInfo?.isAgency ||
              selectedMerchant.statusInfo?.isAgency ||
              false,
          },
        };

        response = await api.put(
          `/merchant/update/${selectedMerchant._id}`,
          payload
        );
      }

      const statusCode = response?.status;
      const isSuccess = statusCode === 200 || statusCode === 201;

      if (isSuccess) {
        toast.success(
          response?.data?.message ||
            `Merchant ${
              modalMode === "create" ? "created" : "updated"
            } successfully`
        );
        closeModal();
        resetForm();
        refreshMerchants();
      } else if (response?.data?.status === "error" && response?.data?.errors) {
        const apiErrorObj = {};
        const errorMessages = Array.isArray(response.data.errors)
          ? response.data.errors.join(", ")
          : response.data.errors;

        // Try to extract field-specific errors if errors is an array of objects
        if (Array.isArray(response.data.errors)) {
          response.data.errors.forEach((err) => {
            if (typeof err === "object" && err !== null) {
              Object.entries(err).forEach(([field, msg]) => {
                apiErrorObj[field] = msg;
              });
            }
          });
        }

        if (response.data.message) {
          const combinedMessage = `${response.data.message}: ${errorMessages}`;
          if (!apiErrorObj.general) {
            apiErrorObj.general = combinedMessage;
          }
          setErrors(apiErrorObj);
          toast.error(combinedMessage);
        } else {
          if (!apiErrorObj.general) {
            apiErrorObj.general = errorMessages;
          }
          setErrors(apiErrorObj);
          toast.error(errorMessages);
        }
      } else {
        const errorMessage =
          response?.data?.message || `Failed to ${modalMode} merchant`;
        setErrors({ general: errorMessage });
        toast.error(errorMessage);
      }
    } catch (error) {
      console.log(
        `Error ${modalMode === "create" ? "creating" : "updating"} merchant:`,
        error
      );

      // Yup validation error
      if (error.name === "ValidationError") {
        console.log("Validation error:", error);
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
          console.log(`Validation error for ${err.path}:`, err.message);
        });
        setErrors(yupErrors);
      }
      // API validation error - similar to User form
      else {
        const apiErrors = error.response?.data;
        const apiErrorObj = {};

        // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          // Extract field-specific errors
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                apiErrorObj[field] = msg;
              });
            } else if (typeof err === "string") {
              // General error string
              if (!apiErrorObj.general) {
                apiErrorObj.general = err;
              }
            }
          });

          // Build error messages for toast
          const errorMessages = Object.values(apiErrorObj)
            .filter((msg, index, arr) => arr.indexOf(msg) === index) // Remove duplicates
            .join(", ");

          // Show both message and error if both exist
          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!apiErrorObj.general) {
              apiErrorObj.general = combinedMessage;
            }
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            if (!apiErrorObj.general && errorMessages) {
              apiErrorObj.general = errorMessages;
            }
            setErrors(apiErrorObj);
            toast.error(errorMessages);
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = Array.isArray(apiErrors.errors)
            ? apiErrors.errors.join(", ")
            : apiErrors.errors;

          // Try to extract field-specific errors if errors is an array of objects
          if (Array.isArray(apiErrors.errors)) {
            apiErrors.errors.forEach((err) => {
              if (typeof err === "object" && err !== null) {
                Object.entries(err).forEach(([field, msg]) => {
                  apiErrorObj[field] = msg;
                });
              }
            });
          }

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!apiErrorObj.general) {
              apiErrorObj.general = combinedMessage;
            }
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            if (!apiErrorObj.general) {
              apiErrorObj.general = errorMessages;
            }
            setErrors(apiErrorObj);
            toast.error(errorMessages);
          }
        }
        // Handle error object format (like {message: "Validation failed", error: {field: "error"}})
        else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          // Extract field-specific errors
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            apiErrorObj[field] = msg;
          });

          // Build error messages for toast
          const errorMessages = Object.values(apiErrorObj).join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!apiErrorObj.general) {
              apiErrorObj.general = combinedMessage;
            }
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            if (!apiErrorObj.general && errorMessages) {
              apiErrorObj.general = errorMessages;
            }
            setErrors(apiErrorObj);
            toast.error(errorMessages);
          }
        }
        // Handle simple message or error string
        else {
          const message =
            apiErrors?.message ||
            apiErrors?.error ||
            `Failed to ${
              modalMode === "create" ? "create" : "update"
            } merchant`;
          apiErrorObj.general = message;
          setErrors(apiErrorObj);

          // If both message and error exist, show both
          if (apiErrors?.message && apiErrors?.error) {
            const errorText =
              typeof apiErrors.error === "string"
                ? apiErrors.error
                : JSON.stringify(apiErrors.error);
            toast.error(`${apiErrors.message}: ${errorText}`);
          } else {
            toast.error(message);
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmStatusChange = (merchant) => {
    if (showModal) closeModal();
    if (showDeleteModal) setShowDeleteModal(false);

    setSelectedMerchant(merchant);
    setShowStatusChangeModal(true);
  };

  const handleToggleStatus = async (e) => {
    e.preventDefault();
    if (!selectedMerchant) return;

    setIsSubmitting(true);
    try {
      const response = await api.put(
        `/merchant/update/status/${selectedMerchant._id}`,
        {
          isActive: !selectedMerchant.statusInfo?.isActive,
        }
      );

      // Handle direct object response (success case)
      if (response?.data?._id || response?.data?.statusInfo) {
        toast.success(
          `Merchant ${
            selectedMerchant.statusInfo?.isActive ? "deactivated" : "activated"
          } successfully`
        );
        setShowStatusChangeModal(false);
        setSelectedMerchant(null);
        refreshMerchants();
      }
      // Handle response with message field
      else if (
        response?.data?.message?.includes("successfully") ||
        response?.data?.data
      ) {
        toast.success(
          response?.data?.message ||
            `Merchant ${
              selectedMerchant.statusInfo?.isActive
                ? "deactivated"
                : "activated"
            } successfully`
        );
        setShowStatusChangeModal(false);
        setSelectedMerchant(null);
        refreshMerchants();
      } else {
        toast.error(
          response?.data?.message || "Failed to update merchant status"
        );
      }
    } catch (error) {
      console.error("Error toggling merchant status:", error);

      if (error.response?.data?.error) {
        showErrorToast(error.response.data.error);
      } else if (error.response?.data?.message) {
        showErrorToast(error.response.data.message);
      } else {
        showErrorToast("Failed to update merchant status");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMerchant = async (e) => {
    e.preventDefault();
    if (!selectedMerchant) return;

    setIsSubmitting(true);
    try {
      const response = await api.delete(
        `/merchant/delete/${selectedMerchant._id}`
      );

      // Handle direct object response (success case)
      if (response?.data?._id) {
        toast.success("Merchant deleted successfully");
        setShowDeleteModal(false);
        refreshMerchants();
      }
      // Handle empty object or success message response
      else if (
        response?.data?.message?.includes("successfully") ||
        response?.data?.data ||
        (typeof response?.data === "object" &&
          Object.keys(response?.data).length === 0)
      ) {
        toast.success(
          response?.data?.message || "Merchant deleted successfully"
        );
        setShowDeleteModal(false);
        refreshMerchants();
      } else {
        showErrorToast(response?.data?.message || "Failed to delete merchant");
      }
    } catch (error) {
      console.error("Error deleting merchant:", error);

      if (error.response?.data?.error) {
        showErrorToast(error.response.data.error);
      } else if (error.response?.data?.message) {
        showErrorToast(error.response.data.message);
      } else {
        showErrorToast("Failed to delete merchant");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCreateModal = () => {
    if (showDeleteModal) setShowDeleteModal(false);

    setModalMode("create");
    setSelectedMerchant(null);
    resetForm();
    setShowModal(true);
  };

  const openUpdateModal = async (merchant) => {
    if (showDeleteModal) setShowDeleteModal(false);
    setErrors({});
    try {
      setLoading(true);
      // Fetch latest merchant data
      const response = await api.get(`/merchant/get/${merchant._id}`);

      let merchantData = null;

      // Handle different response structures
      if (response?.data?.merchant) {
        merchantData = response.data.merchant;
      } else if (response?.data?.data) {
        merchantData = response.data.data;
      } else if (response?.data) {
        merchantData = response.data;
      }

      if (!merchantData) {
        toast.error("Failed to fetch merchant details");
        setLoading(false);
        return;
      }

      setModalMode("edit");
      setSelectedMerchant(merchantData);

      // Extract primary domain
      const primaryDomain = merchantData.primaryDomains || "";

      // Filter out primary domain from domains array
      const allDomains =
        Array.isArray(merchantData.domains) && merchantData.domains.length > 0
          ? merchantData.domains
          : merchantData.domain
          ? [merchantData.domain]
          : [];

      const filteredDomains = primaryDomain
        ? allDomains.filter((domain) => domain !== primaryDomain)
        : allDomains;

      setFormData({
        name: merchantData.name || "",
        email: merchantData.email || "",
        company: merchantData.company || "",
        domains: filteredDomains,
        primaryDomains: primaryDomain,
        databaseInfo: {
          name: merchantData.databaseInfo?.name || "",
          uri: merchantData.databaseInfo?.uri || "",
        },
        supportMail: merchantData.supportMail || "",
        initiateTicketName: merchantData.initiateTicketName || "",
        statusInfo: {
          isActive: true, // Always true
          isDeleted: false, // Always false
          isAgency: merchantData.statusInfo?.isAgency || false,
        },
        themeConfiguration: merchantData.themeConfiguration
          ? {
              ...merchantData.themeConfiguration,
              darkMode:
                typeof merchantData.themeConfiguration.darkMode === "string"
                  ? merchantData.themeConfiguration.darkMode === "true"
                  : merchantData.themeConfiguration.darkMode || false,
            }
          : {
              primaryColor: "#3B82F6",
              secondaryColor: "#1F2937",
              fontFamily: "Inter",
              borderRadius: "8px",
              darkMode: true,
            },
      });
      setShowModal(true);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching merchant details:", error);
      showErrorToast(
        error?.response?.data?.message || "Failed to fetch merchant details"
      );
      setLoading(false);
    }
  };

  const confirmDelete = (merchant) => {
    if (showModal) closeModal();

    setSelectedMerchant(merchant);
    setShowDeleteModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setModalMode("create");
    setSelectedMerchant(null);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      company: "",
      domains: [],
      primaryDomains: "",
      databaseInfo: {
        name: "",
        uri: "",
      },
      supportMail: "",
      initiateTicketName: "",
      statusInfo: {
        isActive: true, // Always true
        isDeleted: false, // Always false
        isAgency: false,
      },
      themeConfiguration: {
        primaryColor: "#3B82F6",
        secondaryColor: "#1F2937",
        fontFamily: "Inter",
        borderRadius: "8px",
        darkMode: true,
      },
    });
    setErrors({});
  };

  const handleDomainChange = (index, value) => {
    const newDomains = [...formData.domains];
    newDomains[index] = value;
    setFormData({
      ...formData,
      domains: newDomains,
    });
  };

  const addDomainField = () => {
    setFormData({
      ...formData,
      domains: [...formData.domains, ""],
    });
  };

  const removeDomainField = (index) => {
    const newDomains = [...formData.domains];
    newDomains.splice(index, 1);
    setFormData({
      ...formData,
      domains: newDomains,
    });
  };

  const formatDate = (date) => {
    return date ? dayjs(date).utc().format("ddd, MMM D, YYYY h:mm A") : "-";
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Name",
      "Company",
      "Email",
      "Domains",
      "Status",
      "Database Name",
      "Support Email",
      "Initiate Ticket Name",
      "Agency",
      "Created At",
      "Updated At",
    ];
    const dataToExport = merchants?.records?.map((merchant, index) => ({
      serial: index + 1,
      name: merchant.name || "-",
      company: merchant.company || "-",
      email: merchant.email || "-",
      domain:
        Array.isArray(merchant.domains) && merchant.domains.length > 0
          ? merchant.domains.length > 1
            ? `${merchant.domains[0]} +${merchant.domains.length - 1}`
            : merchant.domains[0]
          : "-",
      status: merchant.statusInfo?.isActive ? "Active" : "Inactive",
      databaseName: merchant.databaseInfo?.name || "-",
      supportMail: merchant.supportMail || "-",
      initiateTicketName: merchant.initiateTicketName || "-",
      agency: merchant.agency?.name || "-",
      createdAt: formatDate(merchant.createdAt),
      updatedAt: formatDate(merchant.updatedAt),
    }));

    const fileName = `Merchants_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Merchants Report");
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        const merchant = params.row.records;
        return (
          <div className="flex items-center justify-center gap-1 mt-2">
            {hasPermission("MANAGE_MERCHANTS") && (
              <button
                onClick={() => openUpdateModal(merchant)}
                className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
                title="Edit Merchant"
              >
                <Edit className="w-4 h-4" />
              </button>
            )}
            {/* {hasPermission("MANAGE_MERCHANTS") && (
              <button
                onClick={() => confirmStatusChange(merchant)}
                className={`p-1.5 ${
                  merchant.statusInfo?.isActive
                    ? "text-green-600  hover:text-white hover:bg-green-600 dark:text-green-400 dark:hover:text-green-300 bg-green-50 dark:bg-green-900/30"
                    : "text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30"
                } 
                rounded-md transition-colors duration-200`}
                title={
                  merchant.statusInfo?.isActive
                    ? "Deactivate Merchant"
                    : "Activate Merchant"
                }
              >
                {merchant.statusInfo?.isActive ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
              </button>
            )} */}
            {hasPermission("MANAGE_MERCHANTS") && (
              <button
                onClick={() => confirmDelete(merchant)}
                className="p-1.5 text-red-600 hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                title="Delete Merchant"
              >
                <Trash className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
      minWidth: 120,
      filterable: false,
    },
    // {
    //   headerName: "Status",
    //   minWidth: 100,
    //   field: "statusInfo",
    //   flex: 1,
    //   filterable: false,
    //   renderCell: (params) =>
    //     params?.row?.records?.statusInfo?.isActive ? (
    //       <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
    //         Active
    //       </span>
    //     ) : (
    //       <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
    //         Inactive
    //       </span>
    //     ),
    // },
    {
      headerName: "Name",
      field: "name",
      flex: 1,
      pinnable: true,
      minWidth: 180,
    },
    { headerName: "Company", field: "company", flex: 1, minWidth: 180 },
    { headerName: "Email", field: "email", flex: 1, minWidth: 230 },
    {
      headerName: "Domains",
      field: "domains",
      minWidth: 230,
      flex: 1,
      renderCell: (params) => {
        const domains = params?.row?.records?.domains;
        if (Array.isArray(domains) && domains.length > 0) {
          const firstDomain = domains[0];
          const remainingCount = domains.length - 1;
          if (remainingCount > 0) {
            return (
              <span className="text-sm">
                {firstDomain} +{remainingCount}
              </span>
            );
          }
          return <span className="text-sm">{firstDomain}</span>;
        }
        return "-";
      },
    },
    {
      headerName: "Support Email",
      field: "supportMail",
      flex: 1,
      minWidth: 180,
    },
    {
      headerName: "Database Name",
      field: "databaseName",
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        const databaseName = params?.row?.records?.databaseInfo?.name;
        return databaseName || "-";
      },
    },
    {
      headerName: "Initiate Ticket Name",
      field: "initiateTicketName",
      flex: 1,
      minWidth: 150,
    },
    {
      headerName: "Agency",
      field: "agency",
      minWidth: 100,
      flex: 1,
      renderCell: (params) => {
        const agency = params?.row?.records?.agency;
        return agency?.name || "-";
      },
    },
    {
      headerName: "Created At",
      field: "createdAt",
      flex: 1,
      minWidth: 200,
      filterable: false,
      sortable: true,
      renderCell: (params) => {
        const rawDate = params?.row?.createdAt;
        if (rawDate) {
          return rawDate;
        }
        return "";
      },
    },
    {
      headerName: "Updated At",
      field: "updatedAt",
      flex: 1,
      minWidth: 200,
      filterable: false,
      sortable: true,
      renderCell: (params) => {
        const rawDate = params?.row?.updatedAt;
        if (rawDate) {
          return rawDate;
        }
        return "";
      },
    },
  ];
  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };
  const listings = merchants?.records?.filter((record) => {
    const searchTextLower = searchText.toLowerCase();

    const matchesSearch = (value) => {
      if (value == null) return false;

      if (typeof value === "string" || typeof value === "number") {
        return value.toString().toLowerCase().includes(searchTextLower);
      }

      if (Array.isArray(value)) {
        return value.some((item) => matchesSearch(item));
      }

      if (typeof value === "object") {
        return Object.values(value).some((val) => matchesSearch(val));
      }

      return false;
    };

    return matchesSearch(record);
  });

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openCreateModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <Gem className="w-6 h-6" /> Merchants
          </span>
        }
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={refreshMerchants}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded relative">
        {rateLimitError && (!listings || listings.length === 0) && (
          <div
            className="absolute inset-0 flex items-center justify-center z-10"
            style={{ minHeight: "400px" }}
          >
            <div className="text-center p-4">
              <div className="flex justify-center mb-2 ">
                <svg
                  className="h-12 w-12 text-yellow-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <p className="text-base font-medium bg-white dark:bg-gray-900 text-yellow-700 dark:text-yellow-300">
                {rateLimitError}
              </p>
            </div>
          </div>
        )}
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter = index + 1;
            const {
              name,
              company,
              email,
              domains,
              statusInfo,
              databaseInfo,
              supportMail,
              agency,
              initiateTicketName,
              createdAt,
              updatedAt,
            } = record;
            return {
              records: record,
              counter,
              name,
              company,
              email,
              domains:
                Array.isArray(domains) && domains.length > 0
                  ? domains.length > 1
                    ? `${domains[0]} +${domains.length - 1}`
                    : domains[0]
                  : "-",
              statusInfo,
              databaseName: databaseInfo?.name || "-",
              supportMail,
              initiateTicketName: initiateTicketName || "-",
              agency: agency?.name || "-",
              createdAt: createdAt
                ? dayjs(createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
                : "-",
              updatedAt: updatedAt
                ? dayjs(updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
                : "-",
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={merchants?.totalItems}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>

      {showModal && (
        <AddUpdateMerchantModal
          open={!showModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeModal}
          handleFormSubmit={handleFormSubmit}
          isLoading={isSubmitting}
          modalMode={modalMode}
          errors={errors}
          formData={formData}
          setFormData={setFormData}
          addDomainField={addDomainField}
          removeDomainField={removeDomainField}
          handleDomainChange={handleDomainChange}
          selectTheme={selectTheme}
        />
      )}

      {showDeleteModal && selectedMerchant && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={() => setShowDeleteModal(false)}
          handleModalSubmit={handleDeleteMerchant}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Merchant"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete merchant{" "}
            <span className="font-semibold">{selectedMerchant.name}</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}

      {showStatusChangeModal && selectedMerchant && (
        <Modal
          open={!showStatusChangeModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={() => {
            setShowStatusChangeModal(false);
            setSelectedMerchant(null);
          }}
          handleModalSubmit={handleToggleStatus}
          isLoading={isSubmitting}
          modalType="save"
          saveButtonText={
            selectedMerchant.statusInfo?.isActive
              ? "Deactivate Merchant"
              : "Activate Merchant"
          }
          className="max-w-md"
          title="Change Status"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to change the status of merchant{" "}
            <span className="font-semibold">{selectedMerchant.name}</span> to{" "}
            <span className="font-semibold">
              {selectedMerchant.statusInfo?.isActive ? "Inactive" : "Active"}
            </span>
            ?
          </p>
        </Modal>
      )}
    </div>
  );
}
