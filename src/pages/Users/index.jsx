import React, { useState, useEffect, useMemo, useRef } from "react";
import { toast, Toaster } from "react-hot-toast";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import api from "../../lib/api";
import { handleApiError } from "../../utils/errorFormatter";
import Modal from "../../components/ui/Modal";
import exportReport from "../../components/exportReport";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import * as Yup from "yup";
import { validateEmail } from "../../utils/emailValidation";
import {
  Edit,
  Trash,
  Key,
  UserCog,
  Plus,
  User,
  Info,
  UserPlus,
  X,
} from "lucide-react";
import { Tooltip } from "../../components/ui/tooltip";
import MerchantRoleSelector from "../../components/ui/MerchantRoleSelector";
import { useSelector } from "react-redux";
import FormTextInput from "../../components/ui/FormTextInput";
export default function Users() {
  const [users, setUsers] = useState([]);
  const { merchants_list } = useSelector((state) => state.merchants_list);
  const [loading, setLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [showDialerUserModal, setShowDialerUserModal] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [sortModel, setSortModel] = React.useState([]);
  const [queryOptions, setQueryOptions] = React.useState({
    groupOp: "AND",
    rules: [],
  });
  // Track applied filterModel - only updated when "Apply Filter" is clicked
  // This is used to show filter indicators in columns
  const [appliedFilterModel, setAppliedFilterModel] = React.useState({
    items: [],
  });
  // Hide firstName and lastName columns by default (they're only for filtering)
  const [columnVisibilityModel, setColumnVisibilityModel] = React.useState({
    firstName: false,
    lastName: false,
  });
  const [dialerUserData, setDialerUserData] = useState({
    max_registrations: 5,
    limit_max: 5,
  });
  const [dialerUserErrors, setDialerUserErrors] = useState({});
  const [merchants, setMerchants] = useState([]);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showAssignRoleModal, setShowAssignRoleModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showNewUserModal, setShowNewUserModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeleteDialerUserModal, setShowDeleteDialerUserModal] =
    useState(false);
  const [merchantRoles, setMerchantRoles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitError, setRateLimitError] = useState(null);
  const storedUser = JSON.parse(localStorage.getItem("user"));

  const initialPrimaryMerchantId = storedUser?.merchant?._id || "";
  const cancelButtonRef = useRef(null);
  // Track previous filter count to detect "REMOVE ALL" action
  const prevFilterCountRef = React.useRef(0);
  // Store current filterModel from filter panel (for UI only, not applied until "Apply Filter" clicked)
  const currentFilterModelRef = React.useRef({ items: [] });

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    username: "",
    password: "",
    roleId: "",
    new_password: "",
    confirmPassword: "",
    primaryMerchantId: initialPrimaryMerchantId,
    merchants: [],
    merchantRoles: [],
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    // Initial fetch with default sort
    fetchUsers({
      page: 1,
      limit: paginationModel.pageSize || 10,
      sort: { createdAt: -1 },
      filters: {},
    });
  }, []);

  const fetchUsers = async (payload = {}) => {
    try {
      setLoading(true);

      // Build payload with sort, page, limit, and filters
      const requestPayload = {
        page: payload.page || paginationModel.page || 1,
        limit: payload.limit || paginationModel.pageSize || 10,
        // Default sort by createdAt descending
        sort:
          payload.sort ||
          (sortModel.length > 0
            ? {
                [sortModel[0]?.field || "createdAt"]:
                  sortModel[0]?.sort === "asc" ? 1 : -1,
              }
            : { createdAt: -1 }),
      };

      // Only include filters if there are rules and not explicitly excluded
      if (
        payload.filters !== undefined &&
        payload.filters !== null &&
        (!payload.filters.rules || payload.filters.rules.length === 0)
      ) {
        // Explicitly no filters - don't include filters in payload
      } else if (
        payload.filters &&
        payload.filters.rules &&
        payload.filters.rules.length > 0
      ) {
        // Use filters from payload
        requestPayload.filters = payload.filters;
      } else if (queryOptions?.rules?.length > 0) {
        // Use filters from state
        requestPayload.filters = {
          groupOp: queryOptions.groupOp || "AND",
          rules: queryOptions.rules,
        };
      }
      // If no filters, don't include filters key at all

      console.log("Fetching users with payload:", requestPayload);
      console.log(
        "Filters being sent:",
        requestPayload.filters
          ? JSON.stringify(requestPayload.filters, null, 2)
          : "No filters"
      );

      const response = await api.post(
        "administration/user/report",
        requestPayload
      );
      if (response.status === 200 || response.status === 201) {
        setUsers(response?.data?.data?.users || []);
        setTotalCount(response?.data?.data?.totalCount || 0);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setUsers([]);
        setTotalCount(0);
        toast.error("Failed to fetch users");
        setRateLimitError(null);
      }
      //toast.success("Users fetched successfully");
    } catch (error) {
      console.error("Error fetching users:", error);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (error?.response?.status === 429) {
        const errorMessage =
          error?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setUsers([]);
        setTotalCount(0);
        toast.error(errorMessage);
      } else {
        toast.error(error?.response?.data?.message || "Failed to fetch users");
        setUsers([]);
        setTotalCount(0);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh users with a slight delay
  const refreshUsers = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      const sort =
        sortModel.length > 0
          ? {
              [sortModel[0]?.field || "createdAt"]:
                sortModel[0]?.sort === "asc" ? 1 : -1,
            }
          : { createdAt: -1 };
      fetchUsers({
        page: paginationModel.page || 1,
        limit: paginationModel.pageSize || 10,
        sort,
        filters: {},
      });
    }, 300);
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
      "arraySize",
      "arraySizeNotZero",
      "between",
    ]);

    // Only allow filtering on valid backend field names for Users
    // Note: firstName and lastName are nested under personalInfo in the data structure
    const allowedFields = new Set([
      "_id",
      "email",
      "username",
      "personalInfo.firstName",
      "personalInfo.lastName",
      "firstName",
      "lastName",
      "merchants.roleId.name",
      "merchants[0].roleId.name", // First merchant's role (alternative format)
      "merchants.0.roleId.name", // First merchant's role (MongoDB dot notation)
      "primaryMerchant.roleId", // Primary merchant's role ID
      "merchants.roleId", // Role ID object
      "role", // Also allow direct role field if backend supports it
      "roleName", // Alternative role field name
      "dialer_user_info.extension_uuid", // Dialer user extension UUID
      "dialer_user_info", // Dialer user info object
      "createdAt",
      "updatedAt",
      "createdBy",
    ]);

    // Map UI field names to backend field names (if needed)
    const normalizeField = (field) => {
      if (field === "firstName" || field === "first_name") {
        return "personalInfo.firstName";
      }
      if (field === "lastName" || field === "last_name") {
        return "personalInfo.lastName";
      }

      if (field === "role") {
        return "merchants.roleId.name";
      }
      if (field === "dialer_user_info") {
        return "dialer_user_info.extension_uuid";
      }
      if (field === "name") {
        return null; // Skip name field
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
          // If boolean, map to true/false ops explicitly
          if (typeof value === "boolean") {
            return value ? "true" : "false";
          }
          return "eq";
        case "!=":
        case "not":
        case "notEquals":
        case "isNot":
        case "doesNotEqual":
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
        case "arraySize":
        case "arraySizeNotZero":
        case "between":
          return op;
        default:
          return undefined;
      }
    };

    if (!filterModel?.items || filterModel.items.length === 0) {
      return { groupOp: "AND", rules: [] };
    }

    let rules = [];

    // eslint-disable-next-line array-callback-return
    filterModel.items?.map((rule) => {
      // Normalize and validate field name
      const backendField = normalizeField(rule.field);
      // Skip if field is null (e.g., name field was filtered out)
      if (!backendField || !allowedFields.has(backendField)) {
        // skip unknown/invalid fields
        return;
      }

      const normalizedOp = normalizeOperator(rule.operator, rule.value);
      if (!normalizedOp || !allowedOps.has(normalizedOp)) {
        // skip unsupported ops
        return;
      }

      // Prepare data for special ops
      let data =
        rule.value || rule.value === 0 || rule.value === false
          ? rule.value
          : null;
      let finalOp = normalizedOp;
      let finalField = backendField;

      // Special handling for dialer_user_info field (Yes/No filtering)
      // Users can search for:
      // - "Yes", "yes", "true", "1" - to find users with dialer user (extension_uuid exists)
      // - "No", "no", "false", "0" - to find users without dialer user (extension_uuid is null)
      // - Specific UUID values - to find users with that exact extension_uuid
      if (backendField === "dialer_user_info.extension_uuid") {
        const valueStr = String(rule.value || "")
          .toLowerCase()
          .trim();
        if (valueStr === "yes" || valueStr === "true" || valueStr === "1") {
          // Has dialer user - extension_uuid exists (isNotEmpty)
          finalOp = "isNotEmpty";
          data = "";
        } else if (
          valueStr === "no" ||
          valueStr === "false" ||
          valueStr === "0"
        ) {
          // No dialer user - extension_uuid doesn't exist (isEmpty)
          finalOp = "isEmpty";
          data = "";
        }
        // Otherwise use the operator as-is (for contains, equals, etc. with specific UUIDs)
      }

      if (normalizedOp === "true" || normalizedOp === "yes") {
        data = true;
      } else if (normalizedOp === "false" || normalizedOp === "no") {
        data = false;
      } else if (normalizedOp === "isEmpty") {
        // Backend falls through to eq; treat empty as ""
        data = "";
      } else if (normalizedOp === "isNotEmpty") {
        // Backend falls through to ne; compare to empty string
        data = "";
      }

      rules = [
        ...rules,
        {
          field: finalField,
          op: finalOp,
          data: data,
        },
      ];
    });

    return {
      groupOp: (filterModel.logicOperator || "AND").toUpperCase(),
      rules: rules,
    };
  }, []);

  // Server-side filters - lightweight callback that only stores filterModel in ref
  // No state updates to prevent re-renders that cause focus loss
  const onFilterChange = React.useCallback(
    (filterModel) => {
      // Store current filterModel for use in handleNewFilter
      currentFilterModelRef.current = filterModel || { items: [] };

      const currentFilterCount = filterModel?.items?.length || 0;
      const hadFiltersBefore = prevFilterCountRef.current > 0;

      // Only handle "REMOVE ALL" case - when filters become empty after having filters
      if (!filterModel?.items || filterModel.items.length === 0) {
        if (hadFiltersBefore) {
          // "REMOVE ALL" was clicked - refresh list without filters
          setQueryOptions({ groupOp: "AND", rules: [] });
          setAppliedFilterModel({ items: [] });
          setPaginationModel((prev) => ({ pageSize: prev.pageSize, page: 1 }));
          const sort =
            sortModel.length > 0
              ? {
                  [sortModel[0]?.field || "createdAt"]:
                    sortModel[0]?.sort === "asc" ? 1 : -1,
                }
              : { createdAt: -1 };
          // Call API without filters in payload
          fetchUsers({
            page: 1,
            limit: paginationModel.pageSize,
            sort,
            filters: { groupOp: "AND", rules: [] }, // Explicitly pass empty filters
          });
        }
        prevFilterCountRef.current = 0;
        return;
      }

      // Update the ref with current filter count
      prevFilterCountRef.current = currentFilterCount;
      // Don't update state here - that causes re-renders and focus loss
      // Processing will happen in handleNewFilter when "Apply Filter" is clicked
    },
    [paginationModel.pageSize, sortModel]
  );

  const handleNewFilter = () => {
    // Process the current filterModel and convert to backend format
    const processedFilters = processFilterModel(
      currentFilterModelRef.current || { items: [] }
    );

    // Update queryOptions state with processed filters
    setQueryOptions(processedFilters);

    // Update appliedFilterModel for UI indicators
    setAppliedFilterModel(currentFilterModelRef.current || { items: [] });

    const sort =
      sortModel.length > 0
        ? {
            [sortModel[0]?.field || "createdAt"]:
              sortModel[0]?.sort === "asc" ? 1 : -1,
          }
        : { createdAt: -1 };

    const next = { page: 1, limit: paginationModel.pageSize, sort };
    if (processedFilters.rules.length > 0) {
      // Convert to backend filter format
      next.filters = {
        groupOp: processedFilters.groupOp || "AND",
        rules: processedFilters.rules,
      };
    } else {
      next.filters = {};
    }
    setPaginationModel({ pageSize: paginationModel.pageSize, page: 1 });
    fetchUsers(next);
  };

  const userSchema = (selectedUser) =>
    Yup.object().shape({
      firstName: Yup.string().required("First name is required"),
      lastName: Yup.string().required("Last name is required"),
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
      username: Yup.string().required("Username is required"),
      password: Yup.string().test(
        "password-required-on-create",
        "Password is required and must be at least 8 characters",
        function (value) {
          const isEditing = !!selectedUser?._id;
          if (isEditing) return true; // skip on update
          return !!value && value.length >= 8;
        }
      ),
      primaryMerchantId: Yup.string().required("Primary Merchant is required"),
      merchants: Yup.array().min(1, "Please select a merchant"),
      merchantRoles: Yup.array()
        .of(
          Yup.object().shape({
            merchantId: Yup.string().required(),
            roleId: Yup.string().required(
              "Please select a role for this merchant"
            ),
          })
        )
        .test(
          "all-merchants-have-role",
          "Please select a role for each merchant.",
          function (merchantRoles) {
            const { merchants } = this.parent;
            if (!merchants || !Array.isArray(merchants)) return true;
            // Check every merchant has a role assigned
            return merchants.every((merchantId) =>
              merchantRoles?.some(
                (mr) => mr.merchantId === merchantId && mr.roleId
              )
            );
          }
        ),
    });

  // User operations
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Clear previous errors
    setErrors({});
    try {
      await userSchema(selectedUser).validate(formData, { abortEarly: false });
      const response = await api.post("administration/user", {
        personalInfo: {
          firstName: formData.firstName,
          lastName: formData.lastName,
        },
        email: formData.email,
        username: formData.username,
        password: formData.password,
        primaryMerchantId: formData.primaryMerchantId,
        merchants: merchantRoles,
      });

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message || "User created successfully");
        closeNewUserModal();
        resetForm();
        refreshUsers();
      } else {
        toast.error(response?.data?.message || "Failed to create user");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;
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

          // Only proceed if we have actual errors
          if (errorMessages || Object.keys(apiErrorObj).length > 0) {
            // Show both message and error if both exist
            if (apiErrors.message) {
              const combinedMessage = `${apiErrors.message}: ${
                errorMessages || "Validation failed"
              }`;
              if (!apiErrorObj.general) {
                apiErrorObj.general = combinedMessage;
              }
              setErrors(apiErrorObj);
              toast.error(combinedMessage);
            } else {
              // Only set general error if we have errorMessages or field errors
              if (errorMessages) {
                if (!apiErrorObj.general) {
                  apiErrorObj.general = errorMessages;
                }
                setErrors(apiErrorObj);
                toast.error(errorMessages);
              } else if (Object.keys(apiErrorObj).length > 0) {
                // We have field errors but no combined message
                setErrors(apiErrorObj);
                toast.error("Validation failed. Please check the form fields.");
              }
            }
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = Array.isArray(apiErrors.errors)
            ? apiErrors.errors.join(", ")
            : apiErrors.errors;

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            apiErrorObj.general = combinedMessage;
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            apiErrorObj.general = errorMessages;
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
            apiErrors?.message || apiErrors?.error || "Failed to create user";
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

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Clear previous errors
    setErrors({});

    try {
      // Validate input
      await userSchema(selectedUser).validate(formData, { abortEarly: false });

      // Make API call
      const response = await api.put(
        `administration/user/${selectedUser._id}`,
        {
          personalInfo: {
            firstName: formData.firstName,
            lastName: formData.lastName,
          },
          email: formData.email,
          username: formData.username,
          primaryMerchantId: formData.primaryMerchantId,
          merchants: merchantRoles,
        }
      );

      // Handle success
      if (response.status === 200 || response.status === 201) {
        // Check if response indicates failure despite 200 status
        if (response?.data?.success === false) {
          const errorMessage =
            response?.data?.message || "Failed to update user";
          setErrors({ general: errorMessage });
          toast.error(errorMessage);
        } else {
          toast.success(response?.data?.message || "User updated successfully");
          closeUpdateModal();
          refreshUsers();
        }
      } else {
        const errorMessage = response?.data?.message || "Failed to update user";
        setErrors({ general: errorMessage });
        toast.error(errorMessage);
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;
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

          // Only proceed if we have actual errors
          if (errorMessages || Object.keys(apiErrorObj).length > 0) {
            // Show both message and error if both exist
            if (apiErrors.message) {
              const combinedMessage = `${apiErrors.message}: ${
                errorMessages || "Validation failed"
              }`;
              if (!apiErrorObj.general) {
                apiErrorObj.general = combinedMessage;
              }
              setErrors(apiErrorObj);
              toast.error(combinedMessage);
            } else {
              // Only set general error if we have errorMessages or field errors
              if (errorMessages) {
                if (!apiErrorObj.general) {
                  apiErrorObj.general = errorMessages;
                }
                setErrors(apiErrorObj);
                toast.error(errorMessages);
              } else if (Object.keys(apiErrorObj).length > 0) {
                // We have field errors but no combined message
                setErrors(apiErrorObj);
                toast.error("Validation failed. Please check the form fields.");
              }
            }
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = Array.isArray(apiErrors.errors)
            ? apiErrors.errors.join(", ")
            : apiErrors.errors;

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            apiErrorObj.general = combinedMessage;
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            apiErrorObj.general = errorMessages;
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
            // If error object is empty, just use the message directly
            if (Object.keys(apiErrors.error).length === 0) {
              apiErrorObj.general = apiErrors.message;
            } else {
              const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
              if (!apiErrorObj.general) {
                apiErrorObj.general = combinedMessage;
              }
            }
            setErrors(apiErrorObj);
            toast.error(apiErrorObj.general || apiErrors.message);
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
            apiErrors?.message || apiErrors?.error || "Failed to update user";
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

  const handleAssignRole = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.put(
        `administration/user/assign_role/${selectedUser._id}`,
        {
          role_id: formData.roleId,
        }
      );

      // API likely returns { message: "Role assigned successfully", data: {...} }
      if (
        response?.data?.message?.includes("successfully") ||
        response?.data?.data
      ) {
        toast.success(response?.data?.message || "Role assigned successfully");
        closeAssignRoleModal();
        refreshUsers();
      } else {
        toast.error(response?.data?.message || "Failed to assign role");
      }
    } catch (error) {
      console.error("Error assigning role:", error);
      toast.error(error?.response?.data?.message || "Failed to assign role");
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordSchema = Yup.object().shape({
    new_password: Yup.string().required("New password is required"),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref("new_password"), null], "Passwords must match")
      .required("Confirm Password is required"),
  });

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await passwordSchema.validate(formData, { abortEarly: false });

      const response = await api.put(
        `administration/user/change_password/${selectedUser._id}`,
        { new_password: formData.new_password }
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.data || "Password changed successfully");
        closeChangePasswordModal();
        setFormData({
          ...formData,
          new_password: "",
          confirmPassword: "",
        });
      } else {
        toast.error(response?.data?.message || "Failed to change password");
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        handleApiError(error, setErrors, "Failed to change password");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!selectedUser || !selectedUser._id) {
        toast.error("Invalid user selected for deletion");
        setIsSubmitting(false);
        return;
      }
      const response = await api.delete(
        `administration/user/${selectedUser._id}`
      );

      // Check for successful deletion
      if (
        (response.data &&
          response.data.message &&
          response.data.message.includes("successfully")) ||
        (response.data && response.data._id) ||
        (response.status >= 200 &&
          response.status < 300 &&
          Object.keys(response.data).length === 0)
      ) {
        toast.success(response.data.message || "User deleted successfully");
        refreshUsers();
        closeDeleteModal();
      } else {
        toast.error(
          response.data.error ||
            response.data.message ||
            "Failed to delete user"
        );
      }
    } catch (error) {
      console.error("Error deleting user:", error);

      if (
        error.response?.data?.errors &&
        error.response.data.errors.length > 0
      ) {
        toast.error(error.response.data.errors[0]);
      } else {
        toast.error(
          error.response?.data?.message ||
            error.response?.data?.error ||
            "An error occurred while deleting the user"
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Modal handlers
  const openNewUserModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showAssignRoleModal) closeAssignRoleModal();
    if (showChangePasswordModal) closeChangePasswordModal();
    if (showDeleteModal) closeDeleteModal();
    if (showDeleteDialerUserModal) closeDeleteDialerUserModal();
    if (showDialerUserModal) closeDialerUserModal();
    resetForm();
    setFormData((prevFormData) => ({
      ...prevFormData,
      merchants: [initialPrimaryMerchantId],
    }));
    setErrors({});
    setShowNewUserModal(true);
  };

  const closeNewUserModal = () => {
    setShowNewUserModal(false);
    setErrors({});
  };

  const openUpdateModal = async (selectedUser) => {
    try {
      if (showNewUserModal) closeNewUserModal();
      if (showAssignRoleModal) closeAssignRoleModal();
      if (showChangePasswordModal) closeChangePasswordModal();
      if (showDeleteModal) closeDeleteModal();
      if (showDeleteDialerUserModal) closeDeleteDialerUserModal();
      if (showDialerUserModal) closeDialerUserModal();

      setLoading(true);

      const response = await api.get(`administration/user/${selectedUser._id}`);

      if (response.status === 200 || response.status === 201) {
        const user = response?.data?.data;

        setSelectedUser(user);
        setErrors({});
        setMerchantRoles(user?.merchants?.map(({ _id, ...rest }) => rest));
        setFormData({
          ...formData,
          firstName: user.personalInfo?.firstName || "",
          lastName: user.personalInfo?.lastName || "",
          email: user.email || "",
          username: user.username || "",
          merchants: user?.merchants?.map((item) => item.merchantId) || [],
          primaryMerchantId: user?.primaryMerchant?.merchantId || "",
          merchantRoles: user?.merchants?.map(({ _id, ...rest }) => rest),
        });
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load user data. Please try again.");
      }
    } catch (error) {
      console.error("API Error:", error);
      toast.error(
        error?.response?.data?.message ||
          "An error occurred while fetching user data."
      );
    } finally {
      setLoading(false);
    }
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    setErrors({});
    setMerchantRoles([]);
  };

  const closeAssignRoleModal = () => {
    setShowAssignRoleModal(false);
    setErrors({});
  };

  const openChangePasswordModal = (user) => {
    if (showNewUserModal) closeNewUserModal();
    if (showUpdateModal) closeUpdateModal();
    if (showAssignRoleModal) closeAssignRoleModal();
    if (showDeleteModal) closeDeleteModal();
    if (showDeleteDialerUserModal) closeDeleteDialerUserModal();
    if (showDialerUserModal) closeDialerUserModal();
    setSelectedUser(user);
    setErrors({});
    setFormData({
      ...formData,
      new_password: "",
      confirmPassword: "",
      merchants: [],
      merchantRoles: [],
    });
    setShowChangePasswordModal(true);
  };

  const closeChangePasswordModal = () => {
    setShowChangePasswordModal(false);
    setErrors({});
  };

  const openDeleteModal = (user) => {
    if (showNewUserModal) closeNewUserModal();
    if (showUpdateModal) closeUpdateModal();
    if (showAssignRoleModal) closeAssignRoleModal();
    if (showChangePasswordModal) closeChangePasswordModal();
    if (showDeleteDialerUserModal) closeDeleteDialerUserModal();
    if (showDialerUserModal) closeDialerUserModal();

    setSelectedUser(user);
    setErrors({});
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setErrors({});
  };

  const resetForm = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      username: "",
      password: "",
      roleId: "",
      new_password: "",
      confirmPassword: "",
      primaryMerchantId: initialPrimaryMerchantId || "", // blank when reset
      merchants: [],
      merchantRoles: [],
    });
  };

  // DataTable helpers
  const userMap = useMemo(() => {
    const map = {};
    if (Array.isArray(users)) {
      users.forEach((user) => {
        if (user && user._id) {
          map[user._id] = user;
        }
      });
    }
    return map;
  }, [users]);

  const renderActions = (userId) => {
    const user = userMap[userId];

    if (!user)
      return <div className="flex items-center justify-center gap-2">-</div>;

    const handleActionClick = (e, action) => {
      e.stopPropagation();
      e.preventDefault();
      switch (action) {
        case "edit":
          openUpdateModal(user);
          break;
        case "password":
          openChangePasswordModal(user);
          break;
        case "delete":
          openDeleteModal(user);
          break;
      }
    };

    return (
      <div
        className="flex justify-start space-x-2 mt-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={(e) => handleActionClick(e, "edit")}
          className="p-1.5 cursor-pointer text-primary hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit User"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => handleActionClick(e, "password")}
          className="p-1.5 cursor-pointer text-green-600 hover:text-white hover:bg-green-600 dark:text-green-400 dark:hover:text-green-300 bg-green-50 dark:bg-green-900/30 rounded-md transition-colors duration-200"
          title="Change Password"
        >
          <Key className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => handleActionClick(e, "delete")}
          className="p-1.5 cursor-pointer text-red-600 hover:text-white hover:bg-red-600 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete User"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const formatName = (personalInfo) => {
    if (!personalInfo) return "-";
    const firstName = personalInfo.firstName || "";
    const lastName = personalInfo.lastName || "";
    return `${firstName} ${lastName}`.trim() || "-";
  };

  const formatDate = (date) => {
    return date ? dayjs(date).utc().format("ddd, MMM D, YYYY h:mm A") : "-";
  };

  const handleDeleteDialerUser = (user, e) => {
    e.stopPropagation();
    // Close other modals if open
    if (showNewUserModal) closeNewUserModal();
    if (showUpdateModal) closeUpdateModal();
    if (showAssignRoleModal) closeAssignRoleModal();
    if (showChangePasswordModal) closeChangePasswordModal();
    if (showDeleteModal) closeDeleteModal();
    if (showDialerUserModal) closeDialerUserModal();

    setSelectedUser(user);
    setShowDeleteDialerUserModal(true);
  };

  const closeDeleteDialerUserModal = () => {
    setShowDeleteDialerUserModal(false);
    setSelectedUser(null);
  };

  const handleDeleteDialerUserConfirm = async (e) => {
    e.preventDefault();
    if (!selectedUser || !selectedUser._id) {
      toast.error("Invalid user selected for deletion");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.patch(
        `administration/user/remove_dialer_user/${selectedUser._id}`
      );
      if (response.data.success) {
        toast.success("Dialer user deleted successfully");
        closeDeleteDialerUserModal();
        refreshUsers();
      } else {
        throw new Error(
          response.data.message || "Failed to delete dialer user"
        );
      }
    } catch (error) {
      console.error("Error deleting dialer user:", error);
      toast.error(
        error.response?.data?.message || "Failed to delete dialer user"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const DialerUserCell = ({ user }) => {
    if (user?.dialer_user_info?.extension_uuid) {
      return (
        <div className="flex justify-start space-x-2 mt-2">
          <div className="inline-flex items-center gap-2 bg-green-50 dark:bg-green-900/20 rounded-sm px-3 py-1.5 border border-green-100 dark:border-green-800/50">
            <Tooltip
              content={
                <div className="min-w-[200px] max-h-[200px] overflow-auto bg-white dark:bg-gray-800 rounded-lg p-4">
                  <pre className="text-xs font-mono text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
                    {JSON.stringify(user.dialer_user_info, null, 2)}
                  </pre>
                </div>
              }
              position="bottom"
            >
              <span
                className="text-green-700 dark:text-green-400 text-sm font-medium cursor-help"
                onClick={(e) => {
                  e.stopPropagation();

                  const valueToCopy = user.dialer_user_info
                    ? JSON.stringify(user.dialer_user_info, null, 2)
                    : null;

                  if (valueToCopy) {
                    navigator.clipboard
                      .writeText(valueToCopy)
                      .then(() => {
                        toast.success("Dialer user info copied to clipboard!");
                      })
                      .catch(() => {
                        toast.error("Failed to copy value.");
                      });
                  } else {
                    toast.info("Nothing to copy.");
                  }
                }}
              >
                Yes
              </span>
            </Tooltip>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteDialerUser(user, e);
              }}
              className="text-red-400 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition-colors p-0.5 -mr-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full cursor-pointer"
              title="Remove Dialer User"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex justify-start space-x-2 mt-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            openDialerUserModal(user);
          }}
          className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors px-3 py-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-dashed border-blue-200 dark:border-blue-800/50 text-sm font-medium cursor-pointer"
          title="Add Dialer User"
        >
          <UserPlus className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const openDialerUserModal = (user) => {
    if (showNewUserModal) closeNewUserModal();
    if (showUpdateModal) closeUpdateModal();
    if (showAssignRoleModal) closeAssignRoleModal();
    if (showChangePasswordModal) closeChangePasswordModal();
    if (showDeleteModal) closeDeleteModal();
    if (showDeleteDialerUserModal) closeDeleteDialerUserModal();

    setSelectedUser(user);
    setDialerUserData({
      max_registrations: 5,
      limit_max: 5,
    });
    setShowDialerUserModal(true);
  };

  const closeDialerUserModal = () => {
    setShowDialerUserModal(false);
    setSelectedUser(null);
    setDialerUserData({ max_registrations: 5, limit_max: 5 });
    setDialerUserErrors({});
  };

  const validateDialerUserForm = () => {
    const errors = {};

    if (
      !dialerUserData.max_registrations ||
      dialerUserData.max_registrations <= 0
    ) {
      errors.max_registrations =
        "Max registrations is required and must be greater than 0";
    }

    if (!dialerUserData.limit_max || dialerUserData.limit_max <= 0) {
      errors.limit_max = "Max limit is required and must be greater than 0";
    }

    setDialerUserErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleDialerUserSubmit = async (e) => {
    e?.preventDefault(); // Prevent form submission if called from a form
    if (!selectedUser) return;

    // Validate form
    if (!validateDialerUserForm()) {
      return false; // Return false to prevent modal from closing
    }

    try {
      const response = await api.patch(
        `administration/user/create_dialer_user/${selectedUser._id}`,
        {
          max_registrations: parseInt(dialerUserData.max_registrations),
          limit_max: parseInt(dialerUserData.limit_max),
        }
      );

      if (response.data.success) {
        toast.success("Dialer user created successfully");
        fetchUsers();
        closeDialerUserModal();
        return true; // Return true to allow modal to close
      } else {
        throw new Error(
          response.data.message || "Failed to create dialer user"
        );
      }
    } catch (error) {
      console.error("Error creating dialer user:", error);
      toast.error(
        error.response?.data?.message || "Failed to create dialer user"
      );
      return false; // Return false to keep modal open on error
    }
  };

  const formatRole = (merchants) => {
    if (!Array.isArray(merchants) || merchants.length === 0) return "-";

    const withRole = merchants.find((m) => m.roleId && m.roleId.name);

    return withRole?.roleId?.name || "-";
  };

  const customExportData = () => {
    if (!Array.isArray(users)) return [];

    const headers = [
      "Sr#",
      "Name",
      "Email",
      "Username",
      "Dialer User",
      "Role",
      "Created At",
      "Updated At",
    ];

    const dataToExport = users?.map((user, index) => ({
      serial: index + 1,
      name: formatName(user.personalInfo),
      email: user.email || "-",
      username: user.username || "-",
      dialer_user_info: user?.dialer_user_info?.extension_uuid ? "Yes" : "No",
      role: formatRole(user?.merchants),
      createdAt: formatDate(user.createdAt),
      updatedAt: formatDate(user.updatedAt),
    }));

    const fileName = `Users_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Users Report");
  };

  useEffect(() => {
    if (merchants_list && merchants_list.length > 0) {
      setMerchants(merchants_list || []);
    }
  }, [merchants_list]);

  useEffect(() => {
    if (merchantRoles) {
      setFormData((prevFormData) => ({
        ...prevFormData,
        merchantRoles: merchantRoles,
      }));
    }
  }, [merchantRoles]);
  // Render

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return renderActions(params.row.records._id);
      },
      minWidth: 140,
      filterable: false,
    },
    {
      headerName: "Name",
      field: "name",
      flex: 1,
      pinnable: true,
      minWidth: 150,
      filterable: false, // Not filterable - use firstName/lastName instead
      renderCell: (params) => formatName(params.row.records.personalInfo),
    },
    {
      headerName: "First Name",
      field: "firstName",
      flex: 1,
      pinnable: true,
      // Hidden from display but available for filtering via columnVisibilityModel
      minWidth: 150,
    },
    {
      headerName: "Last Name",
      field: "lastName",
      flex: 1,
      pinnable: true,
      // Hidden from display but available for filtering via columnVisibilityModel
      minWidth: 150,
    },
    { headerName: "Email", field: "email", flex: 1, minWidth: 200 },
    { headerName: "Username", field: "username", flex: 1, minWidth: 150 },
    {
      headerName: "Dialer User",
      field: "dialer_user_info",
      minWidth: 100,
      flex: 1,
      renderCell: (params) => <DialerUserCell user={params.row.records} />,
    },
    { headerName: "Role", field: "role", flex: 1, minWidth: 150 },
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
      filterable: false,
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
    const newPagination = {
      ...paginationModel,
      pageSize: newPageSize,
      page: 1,
    };
    setPaginationModel(newPagination);
    // Fetch with new page size and current sort
    const sort =
      sortModel.length > 0
        ? {
            [sortModel[0]?.field || "createdAt"]:
              sortModel[0]?.sort === "asc" ? 1 : -1,
          }
        : { createdAt: -1 };
    const filters =
      queryOptions?.rules?.length > 0
        ? {
            groupOp: queryOptions.groupOp || "AND",
            rules: queryOptions.rules,
          }
        : {};
    fetchUsers({
      page: 1,
      limit: newPageSize,
      sort,
      filters,
    });
  };

  const handlePageChange = (params) => {
    const newPagination = { pageSize: params.pageSize, page: params.page + 1 };
    setPaginationModel(newPagination);
    // Fetch with new page and current sort
    const sort =
      sortModel.length > 0
        ? {
            [sortModel[0]?.field || "createdAt"]:
              sortModel[0]?.sort === "asc" ? 1 : -1,
          }
        : { createdAt: -1 };
    const filters =
      queryOptions?.rules?.length > 0
        ? {
            groupOp: queryOptions.groupOp || "AND",
            rules: queryOptions.rules,
          }
        : {};
    fetchUsers({
      page: params.page + 1,
      limit: params.pageSize,
      sort,
      filters,
    });
  };

  const onSortModelChange = (model) => {
    setSortModel(model || []);
    // Fetch with new sort and current pagination
    const sort =
      model && model.length > 0
        ? {
            [model[0]?.field || "createdAt"]: model[0]?.sort === "asc" ? 1 : -1,
          }
        : { createdAt: -1 };
    const filters =
      queryOptions?.rules?.length > 0
        ? {
            groupOp: queryOptions.groupOp || "AND",
            rules: queryOptions.rules,
          }
        : {};
    fetchUsers({
      page: paginationModel.page || 1,
      limit: paginationModel.pageSize || 10,
      sort,
      filters,
    });
  };

  // Frontend search filter function
  const filterItemsBySearch = (items, searchTerm) => {
    if (!searchTerm || searchTerm.trim() === "") {
      return items;
    }

    const searchLower = searchTerm.toLowerCase().trim();
    return items.filter((item) => {
      // Search across multiple fields
      const name = formatName(item.personalInfo || {});
      const searchableFields = [
        name,
        item.email,
        item.username,
        formatRole(item.merchants),
      ];

      return searchableFields.some((field) => {
        if (!field || field === "-") return false;
        return String(field).toLowerCase().includes(searchLower);
      });
    });
  };

  // For server-side pagination, use users directly (filtering is done on server)
  const listings = users || [];
  // Apply frontend search filter to items
  const filteredListings = filterItemsBySearch(listings, searchText);

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewUserModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <User className="w-6 h-6" /> User Management
          </span>
        }
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={fetchUsers}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded relative">
        {rateLimitError &&
          (!filteredListings || filteredListings.length === 0) && (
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
          items={filteredListings?.map((record, index) => {
            // Calculate counter for frontend filtered results
            let counter = index + 1;
            const {
              personalInfo,
              email,
              username,
              dialer_user_info,
              merchants,
              createdAt,
              updatedAt,
            } = record;
            return {
              records: record,
              counter,
              name: formatName(personalInfo),
              firstName: personalInfo?.firstName || "",
              lastName: personalInfo?.lastName || "",
              email: email || "-",
              username: username || "-",
              dialer_user_info: dialer_user_info?.extension_uuid ? "Yes" : "No",
              role: formatRole(merchants),
              createdAt: dayjs(createdAt)
                .utc()
                .format("ddd, MMM D, YYYY h:mm A"),
              updatedAt: formatDate(updatedAt),
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          onSortModelChange={onSortModelChange}
          onFilterModelChange={onFilterChange}
          handleNewFilter={handleNewFilter}
          totalItems={filteredListings?.length || 0}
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
          columnVisibilityModel={columnVisibilityModel}
          onColumnVisibilityModelChange={setColumnVisibilityModel}
        />
      </div>
      {/* New User Modal */}
      {showNewUserModal && (
        <Modal
          open={!showNewUserModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeNewUserModal}
          handleModalSubmit={handleCreateUser}
          isLoading={isSubmitting}
          modalType="create"
          saveButtonText="Create User"
          className="max-w-4xl"
          title={
            <span className="flex items-center gap-2">
              <Plus className="w-5 h-5" /> Create New User
            </span>
          }
        >
          {errors.general && (
            <div className=" mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <FormTextInput
                  name="firstName"
                  label="First Name"
                  required
                  errors={errors}
                  value={formData.firstName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, firstName: e.target.value })
                  }
                  placeholder="Enter First Name"
                />
              </div>

              <div>
                <FormTextInput
                  name="lastName"
                  label="Last Name"
                  required
                  errors={errors}
                  value={formData.lastName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, lastName: e.target.value })
                  }
                  placeholder="Enter Last Name"
                />
              </div>

              <div>
                <FormTextInput
                  name="email"
                  label="Email Address"
                  required
                  errors={errors}
                  value={formData.email || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="example@gmail.com"
                />
              </div>

              <div>
                <FormTextInput
                  name="username"
                  label="Username"
                  required
                  errors={errors}
                  value={formData.username || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  placeholder="Enter Username"
                />
              </div>

              <div>
                <FormTextInput
                  name="password"
                  label="Password"
                  required
                  type="password"
                  errors={errors}
                  value={formData.password || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder="Enter Password"
                />
              </div>
            </div>

            <div>
              <MerchantRoleSelector
                merchants={merchants || []}
                primaryMerchant={formData.primaryMerchantId}
                selectedMerchants={formData.merchants}
                merchantRoles={merchantRoles}
                onChange={(selectedMerchants) =>
                  setFormData({
                    ...formData,
                    merchants: selectedMerchants,
                  })
                }
                onPrimaryMerchantChange={(primaryMerchantId) =>
                  setFormData({ ...formData, primaryMerchantId })
                }
                onMerchantRoleChange={setMerchantRoles}
                errors={errors}
                label="Merchants & Roles"
                required={true}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Update User Modal */}
      {showUpdateModal && (
        <Modal
          open={!showUpdateModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeUpdateModal}
          handleModalSubmit={handleUpdate}
          isLoading={isSubmitting}
          modalType="edit"
          saveButtonText="Update User"
          className="max-w-4xl"
          title={
            <span className="flex items-center gap-2">
              <Edit className="w-5 h-5" /> Update User
            </span>
          }
        >
          <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
            Editing: {formatName(selectedUser.personalInfo)}
          </p>

          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <FormTextInput
                  name="firstName"
                  label="First Name"
                  required
                  errors={errors}
                  value={formData.firstName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, firstName: e.target.value })
                  }
                  placeholder="Enter First Name"
                />
              </div>

              <div>
                <FormTextInput
                  name="lastName"
                  label="Last Name"
                  required
                  errors={errors}
                  value={formData.lastName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, lastName: e.target.value })
                  }
                  placeholder="Enter Last Name"
                />
              </div>

              <div>
                <FormTextInput
                  name="email"
                  label="Email Address"
                  required
                  errors={errors}
                  value={formData.email || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="example@gmail.com"
                />
              </div>

              <div>
                <FormTextInput
                  name="username"
                  label="Username"
                  required
                  errors={errors}
                  value={formData.username || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  placeholder="Enter Username"
                  disabled={selectedUser._id}
                />
              </div>

              {!selectedUser._id ? (
                <div>
                  <FormTextInput
                    name="password"
                    label="Password"
                    required
                    type="password"
                    errors={errors}
                    value={formData.password || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder="Enter Password"
                  />
                </div>
              ) : null}
            </div>

            <div>
              <MerchantRoleSelector
                merchants={merchants || []}
                primaryMerchant={formData.primaryMerchantId}
                selectedMerchants={formData.merchants}
                merchantRoles={merchantRoles}
                onChange={(selectedMerchants) =>
                  setFormData({
                    ...formData,
                    merchants: selectedMerchants,
                  })
                }
                onPrimaryMerchantChange={(primaryMerchantId) =>
                  setFormData({ ...formData, primaryMerchantId })
                }
                onMerchantRoleChange={setMerchantRoles}
                errors={errors}
                label="Merchants & Roles"
                required={true}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Assign Role Modal */}
      {showAssignRoleModal && (
        <Modal
          open={!showAssignRoleModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeAssignRoleModal}
          handleModalSubmit={handleAssignRole}
          isLoading={isSubmitting}
          modalType="edit"
          saveButtonText="Assign Role"
          className="max-w-md"
          title={
            <span className="flex items-center gap-2">
              <UserCog className="w-5 h-5" /> Assign Role
            </span>
          }
        >
          <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
            User: {formatName(selectedUser.personalInfo)}jjjjj
          </p>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Role <span className="text-red-500">*</span>
              </label>
              {/* <select
                  value={formData.roleId}
                  onChange={(e) =>
                    setFormData({ ...formData, roleId: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  required
                >
                  <option value="">Select a role</option>
                  {roles.map((role) => (
                    <option key={role._id} value={role._id}>
                      {role.name}
                    </option>
                  ))}
                </select> */}
            </div>
          </div>
        </Modal>
      )}

      {/* Change Password Modal */}
      {showChangePasswordModal && (
        <Modal
          open={!showChangePasswordModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeChangePasswordModal}
          handleModalSubmit={handleChangePassword}
          isLoading={isSubmitting}
          modalType="edit"
          saveButtonText="Change Password"
          className="max-w-md"
          title={
            <span className="flex items-center gap-2">
              <Key className="w-5 h-5" /> Change Password
            </span>
          }
        >
          <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
            User: {formatName(selectedUser.personalInfo)}
          </p>

          {errors.general && (
            <div className="mt-3 mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <div className="space-y-6">
            <div>
              <FormTextInput
                name="new_password"
                label="New Password"
                required
                type="password"
                errors={errors}
                value={formData.new_password || ""}
                onChange={(e) =>
                  setFormData({ ...formData, new_password: e.target.value })
                }
                placeholder="Enter New Password"
              />
            </div>

            <div>
              <FormTextInput
                name="confirmPassword"
                label="Confirm Password"
                required
                type="password"
                errors={errors}
                value={formData.confirmPassword || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    confirmPassword: e.target.value,
                  })
                }
                placeholder="Enter Confirm Password"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Delete User Modal */}
      {showDeleteModal && selectedUser && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete User"
          className="max-w-md"
          title="Delete User"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the user{" "}
            <span className="font-semibold">
              "{formatName(selectedUser.personalInfo)}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}

      {/* Dialer User Modal */}
      {showDialerUserModal && selectedUser && (
        <Modal
          open={!showDialerUserModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDialerUserModal}
          handleModalSubmit={handleDialerUserSubmit}
          isLoading={isSubmitting}
          modalType="save"
          saveButtonText="Add Dialer User"
          className="max-w-xl"
          title="Add Dialer User"
        >
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Max Registrations
                </label>
                <Tooltip content="Maximum concurrent registrations allowed.">
                  <Info className="w-4 h-4 text-gray-600 hover:text-gray-600 dark:hover:text-gray-300 cursor-help flex-shrink-0" />
                </Tooltip>
              </div>
              <input
                type="number"
                min="1"
                value={dialerUserData.max_registrations}
                onChange={(e) => {
                  setDialerUserData((prev) => ({
                    ...prev,
                    max_registrations: e.target.value,
                  }));
                  // Clear error when user types
                  if (dialerUserErrors.max_registrations) {
                    setDialerUserErrors((prev) => ({
                      ...prev,
                      max_registrations: undefined,
                    }));
                  }
                }}
                className={`w-full px-3 py-2 border ${
                  dialerUserErrors.max_registrations
                    ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                    : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                } rounded-md focus:outline-none focus:ring-2`}
              />
              {dialerUserErrors.max_registrations && (
                <p className="mt-1 text-sm text-red-600">
                  {dialerUserErrors.max_registrations}
                </p>
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Max Limit
                </label>
                <Tooltip content="Maximum number of concurrent outbound calls allowed.">
                  <Info className="w-4 h-4 text-gray-600 hover:text-gray-600 dark:hover:text-gray-300 cursor-help flex-shrink-0" />
                </Tooltip>
              </div>
              <input
                type="number"
                min="1"
                value={dialerUserData.limit_max}
                onChange={(e) => {
                  setDialerUserData((prev) => ({
                    ...prev,
                    limit_max: e.target.value,
                  }));
                  // Clear error when user types
                  if (dialerUserErrors.limit_max) {
                    setDialerUserErrors((prev) => ({
                      ...prev,
                      limit_max: undefined,
                    }));
                  }
                }}
                className={`w-full px-3 py-2 border ${
                  dialerUserErrors.limit_max
                    ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                    : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                } rounded-md focus:outline-none focus:ring-2`}
              />
              {dialerUserErrors.limit_max && (
                <p className="mt-1 text-sm text-red-600">
                  {dialerUserErrors.limit_max}
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Dialer User Modal */}
      {showDeleteDialerUserModal && selectedUser && (
        <Modal
          open={!showDeleteDialerUserModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteDialerUserModal}
          handleModalSubmit={handleDeleteDialerUserConfirm}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Dialer User"
          className="max-w-md"
          title="Delete Dialer User"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the dialer user for{" "}
            <span className="font-semibold">
              "{formatName(selectedUser.personalInfo)}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
