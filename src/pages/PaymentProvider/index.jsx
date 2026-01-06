import React, { useEffect, useState, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import { CreditCard, Edit, Plus, Trash } from "lucide-react";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import * as Yup from "yup";
import exportReport from "../../components/exportReport";
export default function PaymentProvider() {
  const [paymentProviders, setPaymentProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPaymentProvider, setSelectedPaymentProvider] = useState(null);
  const [paymentProvider, setPaymentProvider] = useState({});
  const [paymentProvider_id, setPaymentProvider_id] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewPaymentProviderModal, setShowNewPaymentProviderModal] =
    useState(false);

  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    key_code: "",
    url: "",
    sandbox_url: "",
  });
  const [deleteError, setDeleteError] = useState(null);

  const cancelButtonRef = useRef(null);

  // Get all payment providers
  const getPaymentProvider = async () => {
    setLoading(true);
    try {
      const payload = {
        page: paginationModel.page || 1,
        size: paginationModel.pageSize || 50,
        sort_field: "createdAt",
        sort_by: "desc",
      };
      const response = await api.post(
        "administration/payment/payment_providers/list",
        payload
      );
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data || {};
        // Ensure we extract the array properly - check both snake_case and camelCase
        const providersArray = Array.isArray(data?.payment_providers)
          ? data.payment_providers
          : Array.isArray(data?.paymentProviders)
          ? data.paymentProviders
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
          ? data
          : [];
        setPaymentProviders({ paymentProviders: providersArray, ...data });
        setPaymentProvider({ paymentProviders: providersArray, ...data });
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setPaymentProviders({ paymentProviders: [] });
        setPaymentProvider({ paymentProviders: [] });
        toast.error("Failed to fetch payment providers");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching payment providers:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setPaymentProviders({ paymentProviders: [] });
        setPaymentProvider({ paymentProviders: [] });
        toast.error(errorMessage);
      } else {
        toast.error(
          err?.response?.data?.message || "Failed to fetch payment providers"
        );
        setPaymentProviders({ paymentProviders: [] });
        setPaymentProvider({ paymentProviders: [] });
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh payment providers with a slight delay
  const refreshPaymentProvider = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      getPaymentProvider();
    }, 300);
  };

  useEffect(() => {
    getPaymentProvider();
  }, [paginationModel.page, paginationModel.pageSize]);

  // Delete payment provider
  const handleDelete = async (e) => {
    e.preventDefault();
    const providerId =
      selectedPaymentProvider?._id || selectedPaymentProvider?.id;
    if (!selectedPaymentProvider || !providerId) {
      toast.error("No payment provider selected");
      return;
    }

    setIsSubmitting(true);
    setDeleteError(null); // Clear any previous errors
    try {
      const response = await api.delete(
        `administration/payment/payment_providers/${providerId}`
      );

      if (response?.data?.message) {
        toast.success(
          response.data.message || "Payment provider deleted successfully"
        );
      } else {
        toast.success("Payment provider deleted successfully");
      }

      closeDeleteModal();
      refreshPaymentProvider();
    } catch (err) {
      console.error("Error deleting payment provider:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to delete payment provider";
      setDeleteError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const validationSchema = () =>
    Yup.object().shape({
      name: Yup.string().required("Name is required"),
      key_code: Yup.string().required("Key code is required"),
      url: Yup.string().url("Invalid URL format").required("URL is required"),
      sandbox_url: Yup.string()
        .url("Invalid URL format")
        .required("Sandbox URL is required"),
    });

  // Create payment provider
  const handleCreatePaymentProvider = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      const response = await api.post(
        "administration/payment/payment_providers",
        formData
      );
      if (response.status === 200 || response.status === 201) {
        toast.success("Payment provider created successfully");
        closeNewPaymentProviderModal();
        resetForm();
        refreshPaymentProvider();
      } else {
        toast.error("Failed to add new payment provider");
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
            "Failed to create Payment Provider";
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

  // Update industry
  const handleUpdatePaymentProvider = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      const response = await api.put(
        `administration/payment/payment_providers/${paymentProvider_id}`,
        formData
      );

      if (response.status === 200 || response.status === 201) {
        toast.success("Payment provider updated successfully");
        closeUpdateModal();
        resetForm();
        refreshPaymentProvider();
      } else {
        toast.error("Failed to update payment provider");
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
            "Failed to create Payment Provider";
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
      name: "",
      key_code: "",
      url: "",
      sandbox_url: "",
    });
    setErrors({});
  };

  // Modal handlers
  const openNewPaymentProviderModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setModalType("Add");
    setPaymentProvider({});
    setPaymentProvider_id(null);
    resetForm();
    setShowNewPaymentProviderModal(true);
  };

  const closeNewPaymentProviderModal = () => {
    setShowNewPaymentProviderModal(false);
    resetForm();
  };

  const openUpdateModal = async (paymentProviderId) => {
    if (showNewPaymentProviderModal) closeNewPaymentProviderModal();
    if (showDeleteModal) closeDeleteModal();
    try {
      setLoading(true);
      const response = await api.get(
        `administration/payment/payment_providers/${paymentProviderId}`
      );
      if (response.status === 200 || response.status === 201) {
        const paymentProvider = response?.data?.data || response?.data;
        setSelectedPaymentProvider(paymentProvider);
        setPaymentProvider(paymentProvider);
        setPaymentProvider_id(paymentProvider?._id || paymentProvider?.id);
        setFormData({
          name: paymentProvider?.name || "",
          key_code: paymentProvider?.key_code || "",
          url: paymentProvider?.url || "",
          sandbox_url: paymentProvider?.sandbox_url || "",
        });
        setModalType("edit");
        setErrors({});
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load payment provider data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching payment provider data:", error);
      toast.error("An error occurred while fetching payment provider data.");
    }
    setLoading(false);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const openDeleteModal = (paymentProvider) => {
    if (showNewPaymentProviderModal) closeNewPaymentProviderModal();
    if (showUpdateModal) closeUpdateModal();

    setSelectedPaymentProvider(paymentProvider);
    setDeleteError(null); // Clear any previous errors when opening modal
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteError(null); // Clear error when closing modal
  };

  const renderActions = (paymentProviderId) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() =>
            openUpdateModal(paymentProviderId?._id || paymentProviderId?.id)
          }
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Payment Provider"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(paymentProviderId)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete Payment Provider"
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
      headerName: "Payment Provider Name",
      field: "name",
      flex: 1,
      minWidth: 150,
      pinnable: true,
    },
    {
      headerName: "Key Code",
      field: "key_code",
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        const keyCode = params?.row?.key_code;
        if (keyCode && keyCode.length > 20) {
          return `${keyCode.substring(0, 20)}...`;
        }
        return keyCode || "-";
      },
    },
    {
      headerName: "URL",
      field: "url",
      flex: 1,
      minWidth: 200,
      renderCell: (params) => {
        const url = params?.row?.url;
        if (url && url.length > 30) {
          return `${url.substring(0, 30)}...`;
        }
        return url || "-";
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
  // Check both snake_case (payment_providers) and camelCase (paymentProviders)
  const providersArray = Array.isArray(paymentProviders?.payment_providers)
    ? paymentProviders.payment_providers
    : Array.isArray(paymentProviders?.paymentProviders)
    ? paymentProviders.paymentProviders
    : Array.isArray(paymentProviders?.data)
    ? paymentProviders.data
    : Array.isArray(paymentProviders)
    ? paymentProviders
    : [];

  const listings = providersArray.filter((record) => {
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
      "Payment Provider Name",
      "Key Code",
      "URL",
      "Sandbox URL",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((rec, index) => ({
      serial: index + 1,
      name: rec.name || "-",
      key_code: rec.key_code || "-",
      url: rec.url || "-",
      sandbox_url: rec.sandbox_url || "-",
      createdAt: rec.createdAt
        ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: rec.updatedAt
        ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `PaymentProvider_Report_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "PaymentProvider Report");
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewPaymentProviderModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <CreditCard className="w-6 h-6" /> Payment Provider Management
          </span>
        }
        handleRefresh={getPaymentProvider}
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
              name,
              key_code,
              url,
              sandbox_url,
              createdAt,
              updatedAt,
              _id,
              id,
            } = record;
            return {
              records: record,
              counter,
              name: name || "-",
              key_code: key_code || "-",
              url: url || "-",
              sandbox_url: sandbox_url || "-",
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
            <BadgeCheck className="w-6 h-6" /> PaymentProvider Management
          </span>
        }
        searchBox
        searchPlaceholder="Search industries..."
        isLoading={loading}
        refreshData={getPaymentProvider}
        pagination={true}
        exportData={true}
        actionButtons={
          <div className="flex items-center gap-2">{addPaymentProviderButton}</div>
        }
        heads={["Sr#", "Actions", "Payment Provider Name", "Created At"]}
        items={listings}
      /> */}

      {/* Add/Update Payment Provider Modal */}
      {(showNewPaymentProviderModal || showUpdateModal) && (
        <Modal
          open={!(showNewPaymentProviderModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={
            showUpdateModal ? closeUpdateModal : closeNewPaymentProviderModal
          }
          handleModalSubmit={
            modalType === "edit"
              ? handleUpdatePaymentProvider
              : handleCreatePaymentProvider
          }
          isLoading={isSubmitting}
          modalType={modalType === "edit" ? "edit" : "create"}
          saveButtonText={
            modalType === "edit"
              ? "Update Payment Provider"
              : "Create Payment Provider"
          }
          className="max-w-lg"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit Payment Provider
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New Payment Provider
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {modalType === "edit" && paymentProvider?.name && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {paymentProvider.name}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4">
            <div>
              <FormTextInput
                name="name"
                label="Name"
                required
                errors={errors}
                value={formData.name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter Payment Provider Name"
              />
            </div>
            <div>
              <FormTextInput
                name="key_code"
                label="Key Code"
                required
                errors={errors}
                value={formData.key_code || ""}
                onChange={(e) =>
                  setFormData({ ...formData, key_code: e.target.value })
                }
                placeholder="Enter API Key Code (e.g., sk_test_123456789)"
              />
            </div>
            <div>
              <FormTextInput
                name="url"
                label="Production URL"
                type="url"
                required
                errors={errors}
                value={formData.url || ""}
                onChange={(e) =>
                  setFormData({ ...formData, url: e.target.value })
                }
                placeholder="Enter Production API URL (e.g., https://api.stripe.com/v1)"
              />
            </div>
            <div>
              <FormTextInput
                name="sandbox_url"
                label="Sandbox URL"
                type="url"
                required
                errors={errors}
                value={formData.sandbox_url || ""}
                onChange={(e) =>
                  setFormData({ ...formData, sandbox_url: e.target.value })
                }
                placeholder="Enter Sandbox API URL (e.g., https://api.stripe.com/v1)"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Payment Provider Modal */}
      {showDeleteModal && selectedPaymentProvider && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Payment Provider"
          className="max-w-md"
          title="Confirm Delete"
        >
          {deleteError && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {deleteError}
            </div>
          )}
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the payment provider{" "}
            <span className="font-semibold">
              "{selectedPaymentProvider.name}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
