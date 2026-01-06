import React, { useEffect, useState, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { ShieldCheck, Edit, Trash, Plus } from "lucide-react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import * as Yup from "yup";
import FormTextInput from "../../components/ui/FormTextInput";
import FormSelectInput from "../../components/ui/FormSelectInput";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import exportReport from "../../components/exportReport";
import MultiSelectBox from "../../components/ui/MultiSelectBox";

export default function UserWhiteList() {
  const [records, setRecords] = useState({ records: [], totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [usersId, setUsersId] = useState([]);
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [sortModel, setSortModel] = React.useState([]);
  const [queryOptions, setQueryOptions] = React.useState({
    groupOp: "AND",
    rules: [],
  });
  const [appliedFilterModel, setAppliedFilterModel] = React.useState({
    items: [],
  });
  const currentFilterModelRef = useRef({ items: [] });
  const prevFilterCountRef = useRef(0);
  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewModal, setshowNewModal] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    user_ids: [],
    ip_addresses: [""],
    description: "",
  });
  const [ipAddressList, setIpAddressList] = useState([""]);
  const [ipFieldErrors, setIpFieldErrors] = useState({});

  const cancelButtonRef = useRef(null);

  const getListings = async (payload = {}) => {
    setLoading(true);
    try {
      // Build payload with pagination, sorting, and filtering
      const requestPayload = {
        page: payload.page || paginationModel.page || 1,
        size: payload.size || paginationModel.pageSize || 50,
      };

      // Add sorting if provided
      if (payload.sort_field && payload.sort_by) {
        requestPayload.sort_field = payload.sort_field;
        requestPayload.sort_by = payload.sort_by;
      } else if (Array.isArray(sortModel) && sortModel.length > 0) {
        requestPayload.sort_field = sortModel[0]?.field || "createdAt";
        requestPayload.sort_by = sortModel[0]?.sort || "desc";
      } else {
        // Default sorting
        requestPayload.sort_field = "createdAt";
        requestPayload.sort_by = "desc";
      }

      // Add filters if provided
      // Priority: payload.filters > queryOptions (state)
      if (payload.filters !== undefined && payload.filters !== null) {
        // If filters are explicitly provided in payload
        if (payload.filters.rules && payload.filters.rules.length > 0) {
          // Use filters from payload - ensure proper structure
          requestPayload.filters = {
            groupOp: payload.filters.groupOp || "AND",
            rules: Array.isArray(payload.filters.rules)
              ? payload.filters.rules
              : [],
          };
        }
        // If filters.rules is empty array, don't include filters in payload
      } else if (queryOptions?.rules && queryOptions.rules.length > 0) {
        // Use filters from state
        requestPayload.filters = {
          groupOp: queryOptions.groupOp || "AND",
          rules: Array.isArray(queryOptions.rules) ? queryOptions.rules : [],
        };
      }

      console.log(
        "UserWhiteList API payload:",
        JSON.stringify(requestPayload, null, 2)
      );

      const response = await api.post(
        "administration/user_ip_whitelist/report",
        requestPayload
      );
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data;
        // Ensure records is properly structured
        setRecords({
          records: Array.isArray(data.records) ? data.records : [],
          totalItems: data.totalItems || data.totalCount || 0,
        });
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setRecords({ records: [], totalItems: 0 });
        toast.error("Failed to fetch user whitelist");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching user whitelist:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords({ records: [], totalItems: 0 });
        toast.error(errorMessage);
      } else {
        toast.error(
          err?.response?.data?.message || "Failed to fetch user whitelist"
        );
        setRecords({ records: [], totalItems: 0 });
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh data with a slight delay
  const refreshListing = () => {
    setTimeout(() => {
      getListings();
    }, 300);
  };

  useEffect(() => {
    getListings({
      page: 1,
      size: 50,
      sort_field: "createdAt",
      sort_by: "desc",
    });
    getUsersId();
  }, []);

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!editingRecord || !editingRecord._id) {
      toast.error("No user whitelist entry is selected");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        ids: [editingRecord._id],
      };

      const response = await api.delete(
        `administration/user_ip_whitelist/permanent`,
        {
          data: payload,
        }
      );

      if (response?.data?.message) {
        toast.success(
          response.data.message || "User whitelist entry deleted successfully"
        );
      } else {
        toast.success("User whitelist entry deleted successfully");
      }

      closeDeleteModal();
      refreshListing();
    } catch (err) {
      console.error("Error deleting user whitelist entry:", err);
      toast.error(
        err?.response?.data?.message || "Failed to delete user whitelist entry"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Validation schema for create mode (arrays)
  const createSchema = Yup.object().shape({
    user_ids: Yup.array()
      .of(Yup.string())
      .min(1, "At least one user is required")
      .required("User is required"),
    ip_addresses: Yup.array()
      .of(
        Yup.string().matches(
          /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
          "Please enter a valid IP address (e.g., 192.168.1.1)"
        )
      )
      .min(1, "At least one IP address is required")
      .required("IP address is required"),
    description: Yup.string(),
  });

  // Validation schema for update mode (single values)
  const updateSchema = Yup.object().shape({
    user_id: Yup.string().required("User is required"),
    ip_address: Yup.string()
      .matches(
        /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
        "Please enter a valid IP address (e.g., 192.168.1.1)"
      )
      .required("IP address is required"),
    description: Yup.string(),
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      // Filter out empty IP addresses
      const validIpAddresses = ipAddressList.filter((ip) => ip.trim() !== "");

      const payloadToValidate = {
        user_ids: formData.user_ids || [],
        ip_addresses: validIpAddresses,
        description: formData.description || "",
      };

      await createSchema.validate(payloadToValidate, {
        abortEarly: false,
      });

      // Prepare payload with arrays
      const payload = {
        user_ids: formData.user_ids || [],
        ip_addresses: validIpAddresses,
        description: formData.description || "",
      };

      console.log("Create payload:", payload);

      const response = await api.post(
        "administration/user_ip_whitelist",
        payload
      );
      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message || "User whitelist entry created successfully"
        );
        closeNewModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to create user whitelist entry");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        // Handle Yup validation errors
        const yupErrors = {};
        const ipFieldErrorsMap = {};

        err.inner.forEach((validationErr) => {
          const path = validationErr.path;
          const message = validationErr.message;

          // Check if this is an IP address array error
          // Yup can format array errors as: ip_addresses[0], ip_addresses.0, or ip_addresses
          if (path && path.startsWith("ip_addresses")) {
            const errorMessage =
              "Please enter a valid IP address (e.g., 192.168.1.1)";

            // Try to extract index from paths like ip_addresses[0] or ip_addresses.0
            const ipArrayMatch = path.match(/\[(\d+)\]|\.(\d+)$/);
            if (ipArrayMatch) {
              const index = parseInt(ipArrayMatch[1] || ipArrayMatch[2], 10);
              if (!isNaN(index) && index >= 0 && index < ipAddressList.length) {
                // Only set error if not already set for this index
                if (!ipFieldErrorsMap[index]) {
                  ipFieldErrorsMap[index] = errorMessage;
                }
              } else if (!ipFieldErrorsMap[0]) {
                // If we can't determine the index, show error on first IP field
                ipFieldErrorsMap[0] = errorMessage;
              }
            } else if (path === "ip_addresses") {
              // General ip_addresses error - check each IP and mark invalid ones
              ipAddressList.forEach((ip, index) => {
                if (ip.trim() !== "" && !ipFieldErrorsMap[index]) {
                  // Check if IP is invalid format
                  const ipRegex =
                    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
                  if (!ipRegex.test(ip.trim())) {
                    ipFieldErrorsMap[index] = errorMessage;
                  }
                }
              });
            }
            // Add to general errors only if not already set
            if (!yupErrors.ip_addresses) {
              yupErrors.ip_addresses =
                "Please enter valid IP addresses (e.g., 192.168.1.1)";
            }
          } else {
            // For other errors, add to yupErrors
            yupErrors[path] = message;
          }
        });

        // Set IP field errors
        if (Object.keys(ipFieldErrorsMap).length > 0) {
          setIpFieldErrors(ipFieldErrorsMap);
        }

        // Set general errors
        setErrors(yupErrors);
      } else {
        // Handle API or other errors
        console.error("Error creating user whitelist entry:", err);

        if (
          err.response?.data?.status === "error" &&
          err.response?.data?.errors
        ) {
          const validationErrors = err.response.data.errors;
          const apiErrors = {};

          // Handle different error formats
          if (
            typeof validationErrors === "object" &&
            !Array.isArray(validationErrors)
          ) {
            // If errors is an object with field names as keys
            Object.keys(validationErrors).forEach((key) => {
              const errorValue = validationErrors[key];
              if (Array.isArray(errorValue)) {
                apiErrors[key] = errorValue.join(", ");
              } else {
                apiErrors[key] = errorValue;
              }
            });
          } else if (Array.isArray(validationErrors)) {
            // Parse API errors and map them to form fields
            validationErrors.forEach((error) => {
              const errorStr =
                typeof error === "string" ? error : JSON.stringify(error);
              // Check if error is for user_ids
              if (
                errorStr.toLowerCase().includes("user") ||
                errorStr.toLowerCase().includes("user_id")
              ) {
                apiErrors.user_ids = apiErrors.user_ids
                  ? `${apiErrors.user_ids}, ${errorStr}`
                  : errorStr;
              }
              // Check if error is for ip_addresses
              else if (
                errorStr.toLowerCase().includes("ip") ||
                errorStr.toLowerCase().includes("address")
              ) {
                apiErrors.ip_addresses = apiErrors.ip_addresses
                  ? `${apiErrors.ip_addresses}, ${errorStr}`
                  : errorStr;
              }
              // Check if error is for description
              else if (errorStr.toLowerCase().includes("description")) {
                apiErrors.description = apiErrors.description
                  ? `${apiErrors.description}, ${errorStr}`
                  : errorStr;
              }
              // Otherwise, add to general errors
              else {
                apiErrors.general = apiErrors.general
                  ? `${apiErrors.general}, ${errorStr}`
                  : errorStr;
              }
            });
          } else {
            // Single error string
            const errorStr = String(validationErrors);
            apiErrors.general = errorStr;
          }

          // Set errors
          setErrors(apiErrors);

          // Build error text for toast
          let errorText = "";
          if (Array.isArray(validationErrors)) {
            errorText = validationErrors.map((e) => String(e)).join(", ");
          } else if (typeof validationErrors === "object") {
            errorText = Object.values(validationErrors)
              .flat()
              .map((e) => String(e))
              .join(", ");
          } else {
            errorText = String(validationErrors);
          }

          // Show both message and error if both exist
          const apiErrorsData = err.response?.data;
          if (apiErrorsData?.message && errorText) {
            toast.error(`${apiErrorsData.message}: ${errorText}`);
          } else if (errorText) {
            toast.error(errorText);
          } else if (apiErrorsData?.message) {
            toast.error(apiErrorsData.message);
          }
        } else {
          const apiErrorsData = err.response?.data;
          const errorMessage =
            apiErrorsData?.message || "Failed to create user whitelist entry";

          // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
          if (apiErrorsData?.error) {
            let errorText = "";
            if (Array.isArray(apiErrorsData.error)) {
              errorText = apiErrorsData.error
                .map((err) => {
                  if (typeof err === "object") {
                    return Object.values(err).join(", ");
                  }
                  return String(err);
                })
                .join(", ");
            } else if (typeof apiErrorsData.error === "object") {
              errorText = Object.entries(apiErrorsData.error)
                .map(([field, msg]) => `${field}: ${msg}`)
                .join(", ");
            } else {
              errorText = String(apiErrorsData.error);
            }

            // Show both message and error if both exist
            if (apiErrorsData.message) {
              const combinedMessage = `${apiErrorsData.message}: ${errorText}`;
              setErrors({ general: combinedMessage });
              toast.error(combinedMessage);
            } else {
              setErrors({ general: errorText });
              toast.error(errorText);
            }
          } else {
            setErrors({ general: errorMessage });
            toast.error(errorMessage);
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!editingRecord?._id) {
      toast.error("No record selected for update");
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Validate form data using update schema
      await updateSchema.validate(formData, { abortEarly: false });

      // Prepare payload matching API structure: id, ip_address, description
      const updatePayload = {
        id: editingRecord._id,
        ip_address: formData.ip_address,
        description: formData.description || "",
      };

      console.log("Update payload:", updatePayload);

      const response = await api.put(
        `administration/user_ip_whitelist`,
        updatePayload
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message || "User whitelist entry updated successfully"
        );
        closeUpdateModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to update user whitelist entry");
      }
    } catch (error) {
      console.error("Update error:", error);

      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
        // Only show errors below fields, no toast
      } else if (
        error.response?.data?.status === "error" &&
        error.response?.data?.errors
      ) {
        const validationErrors = error.response.data.errors;
        setErrors({ general: error.response.data.message });
      } else {
        setErrors({
          general:
            error.response?.data?.message ||
            "Failed to update user whitelist entry",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getUsersId = async () => {
    try {
      const response = await api.post("administration/user/report");
      if (response.status === 200 || response.status === 201) {
        const users = response?.data?.data?.users || response?.data?.data || [];
        setUsersId(
          users.map((user) => ({
            _id: user._id,
            name:
              `${user.personalInfo?.firstName || ""} ${
                user.personalInfo?.lastName || ""
              }`.trim() ||
              user.email ||
              user.username ||
              user._id,
          }))
        );
      } else {
        setUsersId([]);
        toast.error("Failed to fetch users");
      }
    } catch (err) {
      console.error("Error fetching users:", err);
      setUsersId([]);
      toast.error("Failed to fetch users");
    }
  };

  // Helper function to get user name by user_id
  const getUserName = (userId) => {
    if (!userId) return "-";

    // If user_id is an object (from API response), extract name directly
    if (typeof userId === "object" && userId !== null) {
      // Try to get name from the object itself
      if (userId.username) return userId.username;
      if (userId.email) return userId.email;
      if (userId.name) return userId.name;
      // If it has personalInfo, try to get name from there
      if (userId.personalInfo) {
        const fullName = `${userId.personalInfo?.firstName || ""} ${
          userId.personalInfo?.lastName || ""
        }`.trim();
        if (fullName) return fullName;
      }
      // Fallback to _id if nothing else is available
      return userId._id || "-";
    }

    // If user_id is a string, look it up in usersId array
    const user = usersId.find((u) => u._id === userId);
    return user?.name || userId || "-";
  };

  // Helper function to get user email by user_id
  const getUserEmail = (userId) => {
    if (!userId) return "-";

    // If user_id is an object (from API response), extract email directly
    if (typeof userId === "object" && userId !== null) {
      if (userId.email) return userId.email;
      // Fallback to "-" if no email
      return "-";
    }

    // If user_id is a string, look it up in usersId array
    const user = usersId.find((u) => u._id === userId);
    // Note: usersId array might not have email, so we return "-"
    return "-";
  };

  // Helper function to get user_id value (extract _id from object or return string)
  const getUserIdValue = (userId) => {
    if (!userId) return "";
    if (typeof userId === "object" && userId !== null) {
      return userId._id || "";
    }
    return userId;
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      user_ids: [],
      ip_addresses: [],
      description: "",
    });
    setIpAddressList([""]);
    setErrors({});
    setIpFieldErrors({});
  };

  // Add IP address field
  const addIpAddress = () => {
    setIpAddressList([...ipAddressList, ""]);
  };

  // Remove IP address field
  const removeIpAddress = (index) => {
    const newIpAddresses = ipAddressList.filter((_, i) => i !== index);
    if (newIpAddresses.length === 0) {
      setIpAddressList([""]);
    } else {
      setIpAddressList(newIpAddresses);
    }
  };

  // Update IP address - only allow digits and dots
  const updateIpAddress = (index, value) => {
    // Check if there are invalid characters
    const invalidChars = value.match(/[^0-9.]/g);

    if (invalidChars && invalidChars.length > 0) {
      // Show error for this field
      setIpFieldErrors({
        ...ipFieldErrors,
        [index]: "Only digits (0-9) and dots (.) are allowed in IP address",
      });
    } else {
      // Clear error for this field
      const newErrors = { ...ipFieldErrors };
      delete newErrors[index];
      setIpFieldErrors(newErrors);
    }

    // Filter out any characters that are not digits or dots
    const filteredValue = value.replace(/[^0-9.]/g, "");
    const newIpAddresses = [...ipAddressList];
    newIpAddresses[index] = filteredValue;
    setIpAddressList(newIpAddresses);
  };

  // Modal handlers
  const openNewModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setEditingRecord(null);
    resetForm();
    setIpAddressList([""]);
    setshowNewModal(true);
  };

  const closeNewModal = () => {
    setshowNewModal(false);
    resetForm();
    setIpAddressList([""]);
  };

  const openUpdateModal = async (record) => {
    if (showNewModal) closeNewModal();
    if (showDeleteModal) closeDeleteModal();
    try {
      setLoading(true);
      const response = await api.get(
        `administration/user_ip_whitelist/${record._id}`
      );
      if (response.status === 200 || response.status === 201) {
        // Handle different response structures
        const whitelistData = response?.data?.data || response?.data;
        setEditingRecord(whitelistData);

        // Handle user_id - could be string or object
        let userId = "";
        if (whitelistData?.user_id) {
          if (
            typeof whitelistData.user_id === "object" &&
            whitelistData.user_id !== null
          ) {
            userId = whitelistData.user_id._id || "";
          } else {
            userId = whitelistData.user_id;
          }
        }

        console.log("Fetched whitelist data:", whitelistData);
        console.log("Extracted user_id:", userId);

        setFormData({
          user_id: userId,
          ip_address: whitelistData?.ip_address || "",
          description: whitelistData?.description || "",
        });
        setErrors({});
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error(
        error?.response?.data?.message ||
          "An error occurred while fetching data."
      );
    } finally {
      setLoading(false);
    }
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const openDeleteModal = (data) => {
    if (showNewModal) closeNewModal();
    if (showUpdateModal) closeUpdateModal();

    setEditingRecord(data);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const renderActions = (record) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => openUpdateModal(record)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit User Whitelist"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(record)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete User Whitelist"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "User",
      "Email",
      "IP Address",
      "Description",
      "Created At",
      "Updated At",
    ];
    const dataToExport = records?.records?.map((rec, index) => ({
      serial: index + 1,
      user: getUserName(rec.user_id),
      email: getUserEmail(rec.user_id),
      ip_address: rec.ip_address || "-",
      description: rec.description || "-",
      createdAt: rec.createdAt
        ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: rec.updatedAt
        ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `UserWhiteList_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "User Whitelist Report");
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return renderActions(params.row.records);
      },
      minWidth: 120,
      filterable: false,
    },
    {
      headerName: "User",
      field: "user_name",
      flex: 1,
      pinnable: true,
      renderCell: (params) => {
        const user_id = params.row.records?.user_id;
        return getUserName(user_id);
      },
    },
    {
      headerName: "Email",
      field: "user_email",
      flex: 1,
      pinnable: true,
      renderCell: (params) => {
        const user_id = params.row.records?.user_id;
        return getUserEmail(user_id);
      },
    },
    { headerName: "IP Address", field: "ip_address", flex: 1, pinnable: true },
    {
      headerName: "Description",
      field: "description",
      flex: 1,
      renderCell: (params) => params.row.description || "-",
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
    const next = { page: 1, size: newPageSize };
    if (queryOptions.rules.length > 0) {
      next.filters = {
        groupOp: queryOptions.groupOp || "AND",
        rules: queryOptions.rules,
      };
    }
    if (Array.isArray(sortModel) && sortModel[0]) {
      next.sort_field = sortModel[0].field;
      next.sort_by = sortModel[0].sort || "asc";
    }
    setPaginationModel({ pageSize: newPageSize, page: 1 });
    getListings(next);
  };

  const handlePageChange = (params) => {
    const next = {
      page: params.page + 1,
      size: params.pageSize,
    };
    if (queryOptions.rules.length > 0) {
      next.filters = {
        groupOp: queryOptions.groupOp || "AND",
        rules: queryOptions.rules,
      };
    }
    if (Array.isArray(sortModel) && sortModel[0]) {
      next.sort_field = sortModel[0].field;
      next.sort_by = sortModel[0].sort || "asc";
    }
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
    getListings(next);
  };

  const onSortModelChange = (model) => {
    setSortModel(model || []);
    const next = {
      page: 1,
      size: paginationModel.pageSize,
    };
    if (queryOptions.rules.length > 0) {
      next.filters = {
        groupOp: queryOptions.groupOp || "AND",
        rules: queryOptions.rules,
      };
    }
    if (Array.isArray(model) && model[0]) {
      next.sort_field = model[0].field;
      next.sort_by = model[0].sort || "asc";
    }
    setPaginationModel({ pageSize: paginationModel.pageSize, page: 1 });
    getListings(next);
  };

  // Helper function to process filterModel and convert to backend format
  const processFilterModel = React.useCallback((filterModel) => {
    const allowedOps = new Set([
      "cn",
      "nc",
      "isEmpty",
      "eq",
      "not",
      "isNotEmpty",
      "ne",
      "isAnyOf",
      "in",
      "isNotAnyOf",
      "nin",
      "yes",
      "true",
      "no",
      "false",
      "gte",
      "gt",
      "lt",
      "lte",
      "startsWith",
      "endsWith",
    ]);

    // Only allow filtering on valid backend field names
    const allowedFields = new Set([
      "_id",
      "user_id",
      "user_id.username",
      "user_id.email",
      "ip_address",
      "description",
      "createdAt",
      "updatedAt",
    ]);

    // Map UI field names to backend field names
    const normalizeField = (field) => {
      // Map UI column field names to backend field names
      // Since user_id is an object with nested username and email fields,
      // we need to map to the nested paths
      if (field === "user_name") {
        return "user_id.username";
      }
      if (field === "user_email") {
        return "user_id.email";
      }
      return field;
    };

    const normalizeOperator = (op, value) => {
      switch (op) {
        case "contains":
          return "cn";
        case "notContains":
        case "doesNotContain":
          return "nc";
        case "equals":
        case "is":
        case "=":
          if (typeof value === "boolean") {
            return value ? "true" : "false";
          }
          return "eq";
        case "!=":
        case "not":
        case "notEquals":
          return "ne";
        case ">":
          return "gt";
        case ">=":
          return "gte";
        case "<":
          return "lt";
        case "<=":
          return "lte";
        case "isAnyOf":
        case "oneOf":
        case "isOneOf":
          return "in";
        case "isNotAnyOf":
        case "notAnyOf":
          return "nin";
        case "startsWith":
        case "endsWith":
        case "isEmpty":
        case "isNotEmpty":
          return op;
        default:
          return undefined;
      }
    };

    console.log(
      "processFilterModel - Input filterModel:",
      JSON.stringify(filterModel, null, 2)
    );

    if (!filterModel?.items || filterModel.items.length === 0) {
      console.log("processFilterModel - No items, returning empty rules");
      return { groupOp: "AND", rules: [] };
    }

    let rules = [];

    filterModel.items?.map((rule) => {
      console.log(
        "processFilterModel - Processing rule:",
        JSON.stringify(rule, null, 2)
      );

      const backendField = normalizeField(rule.field);
      console.log(
        "processFilterModel - Normalized field:",
        backendField,
        "from",
        rule.field
      );

      if (!allowedFields.has(backendField)) {
        console.log("processFilterModel - Field not allowed:", backendField);
        return;
      }

      const normalizedOp = normalizeOperator(rule.operator, rule.value);
      console.log(
        "processFilterModel - Normalized operator:",
        normalizedOp,
        "from",
        rule.operator
      );

      if (!normalizedOp || !allowedOps.has(normalizedOp)) {
        console.log("processFilterModel - Operator not allowed:", normalizedOp);
        return;
      }

      let data =
        rule.value || rule.value === 0 || rule.value === false
          ? rule.value
          : null;

      if (normalizedOp === "true" || normalizedOp === "yes") {
        data = true;
      } else if (normalizedOp === "false" || normalizedOp === "no") {
        data = false;
      } else if (normalizedOp === "isEmpty") {
        data = "";
      } else if (normalizedOp === "isNotEmpty") {
        data = "";
      }

      const ruleObj = {
        field: backendField,
        op: normalizedOp,
        data: data,
      };
      console.log(
        "processFilterModel - Adding rule:",
        JSON.stringify(ruleObj, null, 2)
      );

      rules = [...rules, ruleObj];
    });

    const result = {
      groupOp: (filterModel.logicOperator || "AND").toUpperCase(),
      rules: rules,
    };

    console.log(
      "processFilterModel - Final result:",
      JSON.stringify(result, null, 2)
    );
    return result;
  }, []);

  // Server-side filters - lightweight callback that only stores filterModel in ref
  const onFilterChange = React.useCallback(
    (filterModel) => {
      console.log(
        "onFilterChange - Received filterModel:",
        JSON.stringify(filterModel, null, 2)
      );
      currentFilterModelRef.current = filterModel || { items: [] };

      const currentFilterCount = filterModel?.items?.length || 0;
      const hadFiltersBefore = prevFilterCountRef.current > 0;

      if (!filterModel?.items || filterModel.items.length === 0) {
        console.log(
          "onFilterChange - No items in filterModel, clearing filters"
        );
        if (hadFiltersBefore) {
          setQueryOptions({ groupOp: "AND", rules: [] });
          setAppliedFilterModel({ items: [] });
          setPaginationModel((prev) => ({ pageSize: prev.pageSize, page: 1 }));
          getListings({
            page: 1,
            size: paginationModel.pageSize,
            filters: { groupOp: "AND", rules: [] },
          });
        }
        prevFilterCountRef.current = 0;
        return;
      }

      console.log(
        "onFilterChange - Storing filterModel in ref with",
        currentFilterCount,
        "items"
      );
      prevFilterCountRef.current = currentFilterCount;
    },
    [paginationModel.pageSize]
  );

  const handleNewFilter = (filterModelFromAPI = null) => {
    // Use filterModelFromAPI if provided, otherwise use the ref
    const currentFilterModel = filterModelFromAPI ||
      currentFilterModelRef.current || { items: [] };

    // Update the ref with the filter model from API if provided
    if (filterModelFromAPI) {
      currentFilterModelRef.current = filterModelFromAPI;
    }

    console.log(
      "handleNewFilter - currentFilterModel:",
      JSON.stringify(currentFilterModel, null, 2)
    );
    console.log(
      "handleNewFilter - filterModelFromAPI:",
      JSON.stringify(filterModelFromAPI, null, 2)
    );
    console.log(
      "handleNewFilter - currentFilterModelRef.current:",
      JSON.stringify(currentFilterModelRef.current, null, 2)
    );

    const processedFilters = processFilterModel(currentFilterModel);
    console.log(
      "handleNewFilter - processedFilters:",
      JSON.stringify(processedFilters, null, 2)
    );

    setQueryOptions(processedFilters);
    setAppliedFilterModel(currentFilterModel);
    setPaginationModel((prev) => ({ pageSize: prev.pageSize, page: 1 }));

    const next = {
      page: 1,
      size: paginationModel.pageSize,
    };

    // Add filters if they exist
    if (
      processedFilters &&
      processedFilters.rules &&
      Array.isArray(processedFilters.rules) &&
      processedFilters.rules.length > 0
    ) {
      next.filters = {
        groupOp: processedFilters.groupOp || "AND",
        rules: processedFilters.rules,
      };
      console.log("handleNewFilter - Adding filters to payload:", next.filters);
    } else {
      console.log(
        "handleNewFilter - No filters to add. processedFilters:",
        processedFilters
      );
    }

    // Add sorting - use sortModel if available, otherwise use default
    if (Array.isArray(sortModel) && sortModel[0]) {
      next.sort_field = sortModel[0].field;
      next.sort_by = sortModel[0].sort || "asc";
    } else {
      // Default sorting
      next.sort_field = "createdAt";
      next.sort_by = "desc";
    }

    console.log(
      "handleNewFilter - Final payload:",
      JSON.stringify(next, null, 2)
    );
    getListings(next);
  };

  // Frontend search filter function (similar to Settings page)
  const filterRecordsBySearch = (recordsToFilter) => {
    if (!searchText || searchText.trim() === "") {
      return recordsToFilter;
    }

    const searchTextLower = searchText.toLowerCase().trim();

    const matchesSearch = (value) => {
      if (value == null || value === undefined) return false;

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

    return recordsToFilter.filter((record) => {
      const userName = getUserName(record.user_id);
      const userEmail = getUserEmail(record.user_id);
      const ipAddress = record.ip_address || "";
      const description = record.description || "";
      const createdAt = record.createdAt
        ? dayjs(record.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "";
      const updatedAt = record.updatedAt
        ? dayjs(record.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "";

      // Search across all relevant fields
      return (
        matchesSearch(userName) ||
        matchesSearch(userEmail) ||
        matchesSearch(ipAddress) ||
        matchesSearch(description) ||
        matchesSearch(createdAt) ||
        matchesSearch(updatedAt) ||
        matchesSearch(record)
      );
    });
  };
  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6" /> User Whitelist
          </span>
        }
        handleRefresh={getListings}
        exportButton={{ enabled: true, onClick: customExportData }}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded relative">
        {rateLimitError &&
          (!records?.records || records.records.length === 0) && (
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
          items={filterRecordsBySearch(records?.records || []).map((record, index) => {
            let counter = index + 1;
            const { user_id, ip_address, description, createdAt, updatedAt } =
              record;
            return {
              records: record,
              counter,
              user_name: getUserName(user_id),
              user_email: getUserEmail(user_id),
              user_id: getUserIdValue(user_id), // Store the actual ID value
              ip_address: ip_address || "-",
              description: description || "-",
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
          onSortModelChange={onSortModelChange}
          onFilterModelChange={onFilterChange}
          handleNewFilter={handleNewFilter}
          totalItems={searchText && searchText.trim() !== "" 
            ? filterRecordsBySearch(records?.records || []).length 
            : records?.totalItems}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="server"
          filterMode="server"
          appliedFilterModel={appliedFilterModel}
          isbackend="true"
          disableColumnMenu="No"
        />
      </div>
      {(showNewModal || showUpdateModal) && (
        <Modal
          open={!(showNewModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={showUpdateModal ? closeUpdateModal : closeNewModal}
          handleModalSubmit={editingRecord?._id ? handleUpdate : handleCreate}
          isLoading={isSubmitting}
          modalType={editingRecord?._id ? "edit" : "create"}
          saveButtonText={editingRecord?._id ? "Update Entry" : "Create Entry"}
          className="max-w-lg"
          title={
            editingRecord?._id ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit User Whitelist
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create User Whitelist
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {editingRecord?._id && editingRecord?.user_id && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {getUserName(editingRecord.user_id)}
            </p>
          )}

          <div className="space-y-4">
            {!editingRecord?._id && (
              <div>
                <MultiSelectBox
                  options={usersId.map((user) => ({
                    label: user.name,
                    value: user._id,
                  }))}
                  optionLabel="label"
                  optionValue="value"
                  selectedData={formData.user_ids || []}
                  onChange={(selectedIds) =>
                    setFormData({ ...formData, user_ids: selectedIds })
                  }
                  label="User ID"
                  required={true}
                  selectLabel="Select User"
                  placeholder="Filter users..."
                  error={errors.user_ids}
                />
                {errors.user_ids && (
                  <p className="mt-1 text-sm text-red-600">{errors.user_ids}</p>
                )}
              </div>
            )}
            {editingRecord?._id && (
              <div>
                <FormSelectInput
                  name="user_id"
                  label="User ID"
                  options={usersId}
                  valueProp="_id"
                  labelProp="name"
                  value={formData.user_id}
                  onChange={(val) => setFormData({ ...formData, user_id: val })}
                  errors={errors}
                  required={true}
                  defaultOption="Select User"
                />
              </div>
            )}

            {!editingRecord?._id && (
              <div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-4 mb-3">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    IP Address <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={addIpAddress}
                    className="self-start sm:self-auto text-primary hover:text-primary/80 text-sm flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors duration-200 border border-primary/20"
                  >
                    <Plus className="w-4 h-4" /> Add IP Address
                  </button>
                </div>

                <div className="space-y-2">
                  {ipAddressList.map((ip, index) => (
                    <div key={index} className="flex gap-2 items-start">
                      <div className="flex-1">
                        <FormTextInput
                          name={`ip_address_${index}`}
                          label=""
                          errors={
                            ipFieldErrors[index]
                              ? {
                                  [`ip_address_${index}`]: ipFieldErrors[index],
                                }
                              : {}
                          }
                          value={ip}
                          onChange={(e) =>
                            updateIpAddress(index, e.target.value)
                          }
                          onKeyPress={(e) => {
                            // Only allow digits and dots
                            const char = String.fromCharCode(e.which);
                            if (!/[0-9.]/.test(char)) {
                              e.preventDefault();
                              // Show error immediately
                              setIpFieldErrors({
                                ...ipFieldErrors,
                                [index]:
                                  "Only digits (0-9) and dots (.) are allowed in IP address",
                              });
                            }
                          }}
                          onPaste={(e) => {
                            // Handle paste event to validate pasted content
                            e.preventDefault();
                            const pastedText = e.clipboardData.getData("text");
                            const invalidChars = pastedText.match(/[^0-9.]/g);

                            if (invalidChars && invalidChars.length > 0) {
                              setIpFieldErrors({
                                ...ipFieldErrors,
                                [index]:
                                  "Only digits (0-9) and dots (.) are allowed in IP address",
                              });
                            }

                            // Filter and update
                            const filteredValue = pastedText.replace(
                              /[^0-9.]/g,
                              ""
                            );
                            updateIpAddress(index, ip + filteredValue);
                          }}
                          placeholder="Enter IP address (e.g., 192.168.1.1)"
                        />
                      </div>
                      {ipAddressList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeIpAddress(index)}
                          className="mt-1 p-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors"
                          title="Remove IP address"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {errors.ip_addresses &&
                  Object.keys(ipFieldErrors).length === 0 && (
                    <p className="mt-1 text-sm text-red-600">
                      {errors.ip_addresses}
                    </p>
                  )}
              </div>
            )}
            {editingRecord?._id && (
              <div>
                <FormTextInput
                  name="ip_address"
                  label="IP Address"
                  errors={
                    ipFieldErrors.edit
                      ? { ip_address: ipFieldErrors.edit }
                      : errors
                  }
                  required={true}
                  value={formData.ip_address || ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Check if there are invalid characters
                    const invalidChars = value.match(/[^0-9.]/g);

                    if (invalidChars && invalidChars.length > 0) {
                      setIpFieldErrors({
                        ...ipFieldErrors,
                        edit: "Only digits (0-9) and dots (.) are allowed in IP address",
                      });
                    } else {
                      const newErrors = { ...ipFieldErrors };
                      delete newErrors.edit;
                      setIpFieldErrors(newErrors);
                    }

                    // Only allow digits and dots
                    const filteredValue = value.replace(/[^0-9.]/g, "");
                    setFormData({ ...formData, ip_address: filteredValue });
                  }}
                  onKeyPress={(e) => {
                    // Only allow digits and dots
                    const char = String.fromCharCode(e.which);
                    if (!/[0-9.]/.test(char)) {
                      e.preventDefault();
                      setIpFieldErrors({
                        ...ipFieldErrors,
                        edit: "Only digits (0-9) and dots (.) are allowed in IP address",
                      });
                    }
                  }}
                  onPaste={(e) => {
                    // Handle paste event to validate pasted content
                    e.preventDefault();
                    const pastedText = e.clipboardData.getData("text");
                    const invalidChars = pastedText.match(/[^0-9.]/g);

                    if (invalidChars && invalidChars.length > 0) {
                      setIpFieldErrors({
                        ...ipFieldErrors,
                        edit: "Only digits (0-9) and dots (.) are allowed in IP address",
                      });
                    }

                    // Filter and update
                    const filteredValue = pastedText.replace(/[^0-9.]/g, "");
                    setFormData({
                      ...formData,
                      ip_address: formData.ip_address + filteredValue,
                    });
                  }}
                  placeholder="Enter IP address (e.g., 192.168.1.1)"
                />
                {ipFieldErrors.edit && (
                  <p className="mt-1 text-sm text-red-600">
                    {ipFieldErrors.edit}
                  </p>
                )}
              </div>
            )}
            <div>
              <FormTextInput
                name="description"
                label="Description"
                errors={errors}
                required={false}
                value={formData.description || ""}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Enter description (optional)"
              />
            </div>
          </div>
        </Modal>
      )}

      {showDeleteModal && editingRecord && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Entry"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the user whitelist entry for
            <span className="font-semibold">
              "{getUserName(editingRecord?.user_id)}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
