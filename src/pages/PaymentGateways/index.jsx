import React, { useEffect, useState, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormCheckbox from "../../components/ui/FormCheckbox";
import FormSelectInput from "../../components/ui/FormSelectInput";
import { CreditCard, Edit, Plus, Trash } from "lucide-react";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import * as Yup from "yup";
import exportReport from "../../components/exportReport";
export default function PaymentGateways() {
  const [paymentGateways, setPaymentGateways] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPaymentGateway, setSelectedPaymentGateway] = useState(null);
  const [paymentGateway, setPaymentGateway] = useState({});
  const [paymentGateway_id, setPaymentGateway_id] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewPaymentGatewayModal, setShowNewPaymentGatewayModal] =
    useState(false);

  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    provider_id: "",
    api_key: "",
    api_password: "",
    api_token: "",
    max_amount: "",
    priority: "",
    environment: "",
    gateway_type: "",
    has_auth_feature: false,
  });
  const [deleteError, setDeleteError] = useState(null);
  const [paymentProviders, setPaymentProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);

  const cancelButtonRef = useRef(null);

  // Get all payment providers for dropdown
  const getPaymentProviders = async () => {
    setLoadingProviders(true);
    try {
      const payload = {
        page: 1,
        size: 100,
        sort_field: "createdAt",
        sort_by: "desc",
      };
      const response = await api.post(
        "administration/payment/payment_providers/list",
        payload
      );
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data || {};
        // Ensure we always get an array - check both snake_case and camelCase
        const providers = Array.isArray(data?.payment_providers)
          ? data.payment_providers
          : Array.isArray(data?.paymentProviders)
          ? data.paymentProviders
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
          ? data
          : [];
        setPaymentProviders(providers);
      }
    } catch (err) {
      console.error("Error fetching payment providers:", err);
      setPaymentProviders([]); // Ensure it's always an array even on error
    } finally {
      setLoadingProviders(false);
    }
  };

  // Get all payment gateways
  const getPaymentGateways = async () => {
    setLoading(true);
    try {
      const payload = {
        page: paginationModel.page || 1,
        size: paginationModel.pageSize || 50,
        filters: {},
        sort_field: "priority",
        sort_by: "asc",
      };
      const response = await api.post(
        "administration/payment/payment_gateways/list",
        payload
      );
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data || {};
        // Ensure we extract the array properly - check both snake_case and camelCase
        const gatewaysArray = Array.isArray(data?.payment_gateways)
          ? data.payment_gateways
          : Array.isArray(data?.paymentGateways)
          ? data.paymentGateways
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
          ? data
          : [];
        setPaymentGateways({ paymentGateways: gatewaysArray, ...data });
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setPaymentGateways({ paymentGateways: [] });
        toast.error("Failed to fetch payment gateways");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching payment gateways:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setPaymentGateways({ paymentGateways: [] });
        toast.error(errorMessage);
      } else {
        toast.error(
          err?.response?.data?.message || "Failed to fetch payment gateways"
        );
        setPaymentGateways({ paymentGateways: [] });
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh payment gateways with a slight delay
  const refreshPaymentGateways = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      getPaymentGateways();
    }, 300);
  };

  useEffect(() => {
    getPaymentGateways();
    getPaymentProviders();
  }, [paginationModel.page, paginationModel.pageSize]);

  // Delete payment gateway
  const handleDelete = async (e) => {
    e.preventDefault();
    const gatewayId = selectedPaymentGateway?._id || selectedPaymentGateway?.id;
    if (!selectedPaymentGateway || !gatewayId) {
      toast.error("No payment gateway selected");
      return;
    }

    setIsSubmitting(true);
    setDeleteError(null); // Clear any previous errors
    try {
      const response = await api.delete(
        `administration/payment/payment_gateways/${gatewayId}`
      );

      if (response?.data?.message) {
        toast.success(
          response.data.message || "Payment gateway deleted successfully"
        );
      } else {
        toast.success("Payment gateway deleted successfully");
      }

      closeDeleteModal();
      refreshPaymentGateways();
    } catch (err) {
      console.error("Error deleting payment gateway:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to delete payment gateway";
      setDeleteError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const validationSchema = () =>
    Yup.object().shape({
      provider_id: Yup.string().required("Payment Provider is required"),
      api_key: Yup.string().required("API Key is required"),
      max_amount: Yup.string()
        .required("Max Amount is required")
        .matches(/^\d+$/, "Max Amount must be a number"),
      priority: Yup.number()
        .required("Priority is required")
        .integer("Priority must be an integer")
        .min(1, "Priority must be at least 1"),
      environment: Yup.string().required("Environment is required"),
      gateway_type: Yup.string().required("Gateway Type is required"),
      has_auth_feature: Yup.boolean(),
    });

  // Create payment gateway
  const handleCreatePaymentGateway = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      // Prepare data for API - convert strings to numbers where needed
      const payload = {
        ...formData,
        priority: parseInt(formData.priority) || 1,
        max_amount: formData.max_amount.toString(),
      };
      const response = await api.post(
        "administration/payment/payment_gateways",
        payload
      );
      if (response.status === 200 || response.status === 201) {
        toast.success("Payment gateway created successfully");
        closeNewPaymentGatewayModal();
        resetForm();
        refreshPaymentGateways();
      } else {
        toast.error("Failed to add new payment gateway");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;

        // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          const fieldErrors = {};

          // Extract field-specific errors
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                fieldErrors[field] = msg;
              });
            } else if (typeof err === "string") {
              // General error string
              if (!fieldErrors.general) {
                fieldErrors.general = err;
              }
            }
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors)
            .filter((msg, index, arr) => arr.indexOf(msg) === index) // Remove duplicates
            .join(", ");

          // Show both message and error if both exist
          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = apiErrors.errors.join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            setErrors({ general: combinedMessage });
            toast.error(combinedMessage);
          } else {
            setErrors({ general: errorMessages });
            toast.error(errorMessages);
          }
        }
        // Handle error object format (like {message: "Validation failed", error: {field: "error"}})
        else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          const fieldErrors = {};

          // Extract field-specific errors
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            fieldErrors[field] = msg;
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors).join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle simple message or error string
        else {
          const message =
            apiErrors?.message ||
            apiErrors?.error ||
            "Failed to create PaymentGateways";
          setErrors({ general: message });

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

  // Update payment gateway
  const handleUpdatePaymentGateway = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      // Prepare data for API - convert strings to numbers where needed
      const payload = {
        ...formData,
        priority: parseInt(formData.priority) || 1,
        max_amount: formData.max_amount.toString(),
      };
      const response = await api.put(
        `administration/payment/payment_gateways/${paymentGateway_id}`,
        payload
      );

      if (response.status === 200 || response.status === 201) {
        toast.success("Payment gateway updated successfully");
        closeUpdateModal();
        resetForm();
        refreshPaymentGateways();
      } else {
        toast.error("Failed to update payment gateway");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;

        // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          const fieldErrors = {};

          // Extract field-specific errors
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                fieldErrors[field] = msg;
              });
            } else if (typeof err === "string") {
              // General error string
              if (!fieldErrors.general) {
                fieldErrors.general = err;
              }
            }
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors)
            .filter((msg, index, arr) => arr.indexOf(msg) === index) // Remove duplicates
            .join(", ");

          // Show both message and error if both exist
          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = apiErrors.errors.join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            setErrors({ general: combinedMessage });
            toast.error(combinedMessage);
          } else {
            setErrors({ general: errorMessages });
            toast.error(errorMessages);
          }
        }
        // Handle error object format (like {message: "Validation failed", error: {field: "error"}})
        else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          const fieldErrors = {};

          // Extract field-specific errors
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            fieldErrors[field] = msg;
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors).join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle simple message or error string
        else {
          const message =
            apiErrors?.message ||
            apiErrors?.error ||
            "Failed to create PaymentGateways";
          setErrors({ general: message });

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

  // Reset form
  const resetForm = () => {
    setFormData({
      provider_id: "",
      api_key: "",
      api_password: "",
      api_token: "",
      max_amount: "",
      priority: "",
      environment: "",
      gateway_type: "",
      has_auth_feature: false,
    });
    setErrors({});
  };

  // Modal handlers
  const openNewPaymentGatewayModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setModalType("Add");
    setPaymentGateway({});
    setPaymentGateway_id(null);
    resetForm();
    setShowNewPaymentGatewayModal(true);
  };

  const closeNewPaymentGatewayModal = () => {
    setShowNewPaymentGatewayModal(false);
    resetForm();
  };

  const openUpdateModal = async (paymentGatewayId) => {
    if (showNewPaymentGatewayModal) closeNewPaymentGatewayModal();
    if (showDeleteModal) closeDeleteModal();
    try {
      setLoading(true);
      const response = await api.get(
        `administration/payment/payment_gateways/${paymentGatewayId}`
      );
      if (response.status === 200 || response.status === 201) {
        const paymentGateway = response?.data?.data || response?.data;
        setSelectedPaymentGateway(paymentGateway);
        setPaymentGateway(paymentGateway);
        setPaymentGateway_id(paymentGateway?._id || paymentGateway?.id);
        // Extract provider_id - handle both object and string formats
        const providerId =
          typeof paymentGateway?.provider_id === "object" &&
          paymentGateway?.provider_id?._id
            ? paymentGateway.provider_id._id
            : paymentGateway?.provider_id || "";
        setFormData({
          provider_id: providerId,
          api_key: paymentGateway?.api_key || "",
          api_password: paymentGateway?.api_password || "",
          api_token: paymentGateway?.api_token || "",
          max_amount: paymentGateway?.max_amount?.toString() || "",
          priority: paymentGateway?.priority?.toString() || "",
          environment: paymentGateway?.environment || "",
          gateway_type: paymentGateway?.gateway_type || "",
          has_auth_feature: paymentGateway?.has_auth_feature || false,
        });
        setModalType("edit");
        setErrors({});
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load payment gateway data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching payment gateway data:", error);
      toast.error("An error occurred while fetching payment gateway data.");
    }
    setLoading(false);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const openDeleteModal = (paymentGateway) => {
    if (showNewPaymentGatewayModal) closeNewPaymentGatewayModal();
    if (showUpdateModal) closeUpdateModal();

    setSelectedPaymentGateway(paymentGateway);
    setDeleteError(null); // Clear any previous errors when opening modal
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteError(null); // Clear error when closing modal
  };

  const renderActions = (paymentGatewayId) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() =>
            openUpdateModal(paymentGatewayId?._id || paymentGatewayId?.id)
          }
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Payment Gateway"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(paymentGatewayId)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete Payment Gateway"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return renderActions(params.row.records);
      },
      minWidth: 100,
      filterable: false,
    },
    {
      headerName: "Provider",
      field: "provider_name",
      flex: 1,
      minWidth: 150,
    },
    {
      headerName: "Environment",
      field: "environment",
      flex: 1,
      minWidth: 120,
    },
    {
      headerName: "Gateway Type",
      field: "gateway_type",
      flex: 1,
      minWidth: 120,
    },
    {
      headerName: "Has Auth Feature",
      field: "has_auth_feature",
      flex: 1,
      minWidth: 120,
    },
    {
      headerName: "Priority",
      field: "priority",
      flex: 1,
      minWidth: 80,
    },
    {
      headerName: "Max Amount",
      field: "max_amount",
      flex: 1,
      minWidth: 120,
    },
    {
      headerName: "API Key",
      field: "api_key",
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        const apiKey = params?.row?.api_key;
        if (apiKey && apiKey.length > 0) {
          // Show first 4 characters and mask the rest
          if (apiKey.length > 8) {
            return `${apiKey.substring(0, 4)}${"*".repeat(
              Math.min(apiKey.length - 4, 12)
            )}`;
          }
          return apiKey;
        }
        return "-";
      },
    },
    {
      headerName: "API Token",
      field: "api_token",
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        const apiToken = params?.row?.api_token;
        if (apiToken && apiToken.length > 0) {
          // Show first 4 characters and mask the rest
          if (apiToken.length > 8) {
            return `${apiToken.substring(0, 4)}${"*".repeat(
              Math.min(apiToken.length - 4, 12)
            )}`;
          }
          return apiToken;
        }
        return "-";
      },
    },
    {
      headerName: "Created At",
      field: "createdAt",
      flex: 1,
      minWidth: 200,
      sortable: true,
      filterable: false,
      type: "date",
      valueGetter: (params) => new Date(params?.row?.createdAt),
      sortComparator: (v1, v2, row1, row2) => {
        const date1 = new Date(row1.value);
        const date2 = new Date(row2.value);
        return date1 - date2;
      },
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
      sortable: true,
      filterable: false,
      type: "date",
      valueGetter: (params) => new Date(params?.row?.updatedAt),
      sortComparator: (v1, v2, row1, row2) => {
        const date1 = new Date(row1.value);
        const date2 = new Date(row2.value);
        return date1 - date2;
      },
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

  // Safely extract the array and ensure it's always an array
  // Check both snake_case (payment_gateways) and camelCase (paymentGateways)
  const gatewaysArray = Array.isArray(paymentGateways?.payment_gateways)
    ? paymentGateways.payment_gateways
    : Array.isArray(paymentGateways?.paymentGateways)
    ? paymentGateways.paymentGateways
    : Array.isArray(paymentGateways?.data)
    ? paymentGateways.data
    : Array.isArray(paymentGateways)
    ? paymentGateways
    : [];

  const listings = gatewaysArray.filter((record) => {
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

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Provider",
      "Environment",
      "Gateway Type",
      "Has Auth Feature",
      "Priority",
      "Max Amount",
      "API Key",
      "API Token",
      "Active",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((rec, index) => {
      // Handle provider name - check both provider object and provider_id object
      const providerName =
        rec.provider?.name ||
        (rec.provider_id &&
          typeof rec.provider_id === "object" &&
          rec.provider_id?.name) ||
        "-";
      return {
        serial: index + 1,
        provider: providerName,
        environment: rec.environment || "-",
        gateway_type: rec.gateway_type || "-",
        has_auth_feature: rec.has_auth_feature ? "Yes" : "No",
        priority: rec.priority || "-",
        max_amount: rec.max_amount || "-",
        api_key: rec.api_key || "-",
        api_token: rec.api_token || "-",
        active: rec.active ? "Yes" : "No",
        createdAt: rec.createdAt
          ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
          : "-",
        updatedAt: rec.updatedAt
          ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
          : "-",
      };
    });

    const fileName = `PaymentGateway_Report_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Payment Gateway Report");
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewPaymentGatewayModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <CreditCard className="w-6 h-6" /> Payment Gateway Management
          </span>
        }
        handleRefresh={getPaymentGateways}
        exportButton={{ enabled: true, onClick: customExportData }}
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
              provider_id,
              provider,
              environment,
              gateway_type,
              has_auth_feature,
              priority,
              max_amount,
              api_key,
              api_token,
              active,
              createdAt,
              updatedAt,
              _id,
              id,
            } = record;
            // Handle provider name - check both provider object and provider_id object
            const providerName =
              provider?.name ||
              (typeof provider_id === "object" && provider_id?.name) ||
              "-";
            return {
              records: record,
              counter,
              provider_name: providerName,
              environment: environment || "-",
              gateway_type: gateway_type || "-",
              has_auth_feature: has_auth_feature ? "Yes" : "No",
              priority: priority || "-",
              max_amount: max_amount || "-",
              api_key: api_key || "-",
              api_token: api_token || "-",
              active: active,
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
          totalItems={listings?.length || 0}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>
      {/* <DataTable
        title={
          <span className="flex items-center gap-2">
            <CreditCard className="w-6 h-6" /> PaymentGateway Management
          </span>
        }
        searchBox
        searchPlaceholder="Search industries..."
        isLoading={loading}
        refreshData={getPaymentGateway}
        pagination={true}
        exportData={true}
        actionButtons={
          <div className="flex items-center gap-2">{addPaymentGatewayButton}</div>
        }
        heads={["Sr#", "Actions", "PaymentGateways Title", "Created At"]}
        items={prepareTableItems()}
      /> */}

      {/* Add/Update Payment Gateway Modal */}
      {(showNewPaymentGatewayModal || showUpdateModal) && (
        <Modal
          open={!(showNewPaymentGatewayModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={
            showUpdateModal ? closeUpdateModal : closeNewPaymentGatewayModal
          }
          handleModalSubmit={
            modalType === "edit"
              ? handleUpdatePaymentGateway
              : handleCreatePaymentGateway
          }
          isLoading={isSubmitting}
          modalType={modalType === "edit" ? "edit" : "create"}
          saveButtonText={
            modalType === "edit"
              ? "Update Payment Gateway"
              : "Create Payment Gateway"
          }
          className="max-w-4xl"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit Payment Gateway
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New Payment Gateway
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {modalType === "edit" && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing:{" "}
              {paymentGateway?.provider?.name ||
                (typeof paymentGateway?.provider_id === "object" &&
                  paymentGateway?.provider_id?.name) ||
                "Payment Gateway"}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FormSelectInput
                name="provider_id"
                label="Payment Provider"
                options={
                  Array.isArray(paymentProviders)
                    ? paymentProviders.map((p) => ({
                        ...p,
                        id: p._id || p.id,
                      }))
                    : []
                }
                valueProp="id"
                labelProp="name"
                errors={errors}
                value={formData.provider_id || ""}
                onChange={(value) =>
                  setFormData({ ...formData, provider_id: value })
                }
                defaultOption="select provider"
                required
                disabled={loadingProviders}
              />
            </div>
            <div>
              <FormSelectInput
                name="environment"
                label="Environment"
                options={[
                  { value: "Sandbox", label: "Sandbox" },
                  { value: "Production", label: "Production" },
                ]}
                valueProp="value"
                labelProp="label"
                errors={errors}
                value={formData.environment || ""}
                onChange={(value) =>
                  setFormData({ ...formData, environment: value })
                }
                defaultOption="select environment"
                required
              />
            </div>
            <div>
              <FormSelectInput
                name="gateway_type"
                label="Gateway Type"
                options={[
                  { value: "3D", label: "3D" },
                  { value: "Non-3D", label: "Non-3D" },
                ]}
                valueProp="value"
                labelProp="label"
                errors={errors}
                value={formData.gateway_type || ""}
                onChange={(value) =>
                  setFormData({ ...formData, gateway_type: value })
                }
                defaultOption="select gateway"
                required
              />
            </div>
            <div>
              <FormTextInput
                name="priority"
                label="Priority"
                type="number"
                required
                errors={errors}
                value={formData.priority || ""}
                onChange={(e) =>
                  setFormData({ ...formData, priority: e.target.value })
                }
                placeholder="Enter Priority (e.g., 1)"
                min="1"
              />
            </div>
            <div>
              <FormTextInput
                name="max_amount"
                label="Max Amount"
                type="text"
                required
                errors={errors}
                value={formData.max_amount || ""}
                onChange={(e) =>
                  setFormData({ ...formData, max_amount: e.target.value })
                }
                placeholder="Enter Max Amount (e.g., 10000)"
              />
            </div>
            <div>
              <FormTextInput
                name="api_key"
                label="API Key"
                required
                errors={errors}
                value={formData.api_key || ""}
                onChange={(e) =>
                  setFormData({ ...formData, api_key: e.target.value })
                }
                placeholder="Enter API Key"
                autoComplete="off"
              />
            </div>
            <div>
              <FormTextInput
                name="api_password"
                label="API Password"
                type="password"
                errors={errors}
                value={formData.api_password || ""}
                onChange={(e) =>
                  setFormData({ ...formData, api_password: e.target.value })
                }
                placeholder="Enter API Password"
                autoComplete="new-password"
              />
            </div>
            <div>
              <FormTextInput
                name="api_token"
                label="API Token"
                type="password"
                errors={errors}
                value={formData.api_token || ""}
                onChange={(e) =>
                  setFormData({ ...formData, api_token: e.target.value })
                }
                placeholder="Enter API Token"
                autoComplete="off"
              />
            </div>
            <div>
              <FormCheckbox
                name="has_auth_feature"
                labelText="Has Auth Feature"
                checked={formData.has_auth_feature}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    has_auth_feature: e.target.checked,
                  })
                }
                errors={errors}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Payment Gateway Modal */}
      {showDeleteModal && selectedPaymentGateway && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Payment Gateway"
          className="max-w-md"
          title="Confirm Delete"
        >
          {deleteError && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {deleteError}
            </div>
          )}
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the payment gateway{" "}
            <span className="font-semibold">
              "{selectedPaymentGateway?.provider?.name || "this gateway"}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
