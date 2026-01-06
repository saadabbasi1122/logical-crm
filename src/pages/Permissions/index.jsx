import React, { useEffect, useState, useMemo, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import exportReport from "../../components/exportReport";
import { Button } from "../../components/ui/button";
import Modal from "../../components/ui/Modal";
import MUIDataTable from "../../components/DataTable/muigrid";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import { BadgeCheck, Edit, Plus, RefreshCw, X, Trash, UserRoundCog } from "lucide-react";
import PageHeader from "../../components/PageHeader";
import FormTextInput from "../../components/ui/FormTextInput";
export default function Permissions() {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState(null);
  const [permission, setPermission] = useState("");
  const [permission_id, setPermission_id] = useState(null);
  const [sub_permissions, setSubPermissions] = useState([]);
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
  const [totalCount, setTotalCount] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [rateLimitError, setRateLimitError] = useState(null);
  // Track previous filter count to detect "REMOVE ALL" action
  const prevFilterCountRef = React.useRef(0);
  // Store current filterModel from filter panel (for UI only, not applied until "Apply Filter" clicked)
  const currentFilterModelRef = React.useRef({ items: [] });
  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewPermissionModal, setShowNewPermissionModal] = useState(false);

  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [subPermission, setSubPermission] = useState("");
  const [subPermissionSequence, setSubPermissionSequence] = useState(1);
  const [permissionSequence, setPermissionSequence] = useState(1);

  const cancelButtonRef = useRef(null);

  // Get all permissions with backend filtering (like Users page)
  const getPermissions = async (payload = {}) => {
    try {
      setLoading(true);

      // Build payload with sort, page, limit, and filters
      const requestPayload = {
        page: payload.page || paginationModel.page || 1,
        limit: payload.limit || paginationModel.pageSize || 50,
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

      // Fetch permissions with filters/sorting
      const response = await api.post(
        "administration/permission/getAll",
        requestPayload
      );

      if (response.status === 200 || response.status === 201) {
        const responseData = response?.data?.data || response?.data || {};
        const permissionsData =
          responseData.permissions ||
          responseData.records ||
          responseData ||
          [];
        setPermissions(Array.isArray(permissionsData) ? permissionsData : []);
        setTotalCount(
          responseData.totalCount ||
            responseData.total ||
            permissionsData.length ||
            0
        );
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setPermissions([]);
        setTotalCount(0);
        toast.error("Failed to fetch permissions");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching permissions:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setPermissions([]);
        setTotalCount(0);
        toast.error(errorMessage);
      } else {
        toast.error(
          err?.response?.data?.message || "Failed to fetch permissions"
        );
        setPermissions([]);
        setTotalCount(0);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Sync all permissions
  const syncPermissions = async () => {
    setIsSyncing(true);
    try {
      const res = await api.get("administration/permission/syncAll");

      if (res?.data?.message) {
        toast.success(res.data.message || "Permissions synced successfully");
      } else {
        toast.success("Permissions synced successfully");
      }

      // Refresh permissions list after sync
      getPermissions();
    } catch (err) {
      console.error("Error syncing permissions:", err);
      toast.error(err?.response?.data?.message || "Failed to sync permissions");
    } finally {
      setIsSyncing(false);
    }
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

    // Only allow filtering on valid backend field names for Permissions
    const allowedFields = new Set([
      "_id",
      "permissionName",
      "permissionKey",
      "permissionSequence",
      "createdAt",
      "updatedAt",
      "subPermissions.permissionKey",
      "subPermissionKey",
    ]);

    // Map UI field names to backend field names (if needed)
    const normalizeField = (field) => {
      // Map UI column field names to backend field names
      if (field === "name") {
        return "permissionName";
      }
      if (field === "key") {
        return "permissionKey";
      }
      if (field === "sequence") {
        return "permissionSequence";
      }
      if (field === "subPermissionKey" || field === "sub_permission_key") {
        return "subPermissions.permissionKey";
      }
      // Other fields match directly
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
      if (!allowedFields.has(backendField)) {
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

      if (normalizedOp === "true" || normalizedOp === "yes") {
        data = true;
      } else if (normalizedOp === "false" || normalizedOp === "no") {
        data = false;
      } else if (normalizedOp === "isEmpty") {
        data = "";
      } else if (normalizedOp === "isNotEmpty") {
        data = "";
      }

      rules = [
        ...rules,
        {
          field: backendField,
          op: normalizedOp,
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
          getPermissions({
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
      next.filters = {
        groupOp: processedFilters.groupOp || "AND",
        rules: processedFilters.rules,
      };
    } else {
      next.filters = {};
    }
    setPaginationModel({ pageSize: paginationModel.pageSize, page: 1 });
    getPermissions(next);
  };

  // Helper function to refresh permissions with a slight delay
  const refreshPermissions = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      const sort =
        sortModel.length > 0
          ? {
              [sortModel[0]?.field || "createdAt"]:
                sortModel[0]?.sort === "asc" ? 1 : -1,
            }
          : { createdAt: -1 };
      getPermissions({
        page: paginationModel.page || 1,
        limit: paginationModel.pageSize || 50,
        sort,
        filters: {},
      });
    }, 300);
  };

  useEffect(() => {
    // Initial fetch with default sort
    getPermissions({
      page: 1,
      limit: paginationModel.pageSize || 50,
      sort: { createdAt: -1 },
      filters: {},
    });
  }, []);

  // Delete permission
  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedPermission || !selectedPermission._id) {
      toast.error("No permission selected");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.delete(
        `administration/permission/delete/${selectedPermission._id}`
      );

      if (response?.data?.message) {
        toast.success(
          response.data.message || "Permission deleted successfully"
        );
      } else {
        toast.success("Permission deleted successfully");
      }

      closeDeleteModal();
      refreshPermissions();
    } catch (err) {
      console.error("Error deleting permission:", err);
      toast.error(
        err?.response?.data?.message || "Failed to delete permission"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Modal handlers
  const openNewPermissionModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setModalType("Add");
    resetForm();
    setShowNewPermissionModal(true);
  };

  const closeNewPermissionModal = () => {
    setShowNewPermissionModal(false);
    resetForm();
  };

  const openUpdateModal = async (selectedPermission) => {
    if (showNewPermissionModal) closeNewPermissionModal();
    if (showDeleteModal) closeDeleteModal();
    try {
      setLoading(true);
      const response = await api.get(
        `administration/permission/get/${selectedPermission._id}`
      );

      if (response.status === 200 || response.status === 201) {
        const permission = response?.data?.data;
        setSelectedPermission(permission);
        setPermission(
          permission?.permissionName ||
            permission?.name ||
            permission?.permission_name ||
            ""
        );
        setSubPermissions(
          permission?.subPermissions || permission?.sub_permissions || []
        );
        setPermission_id(permission?._id);
        setPermissionSequence(
          permission?.permissionSequence || permission?.permission_sequence || 1
        );
        setModalType("edit");
        setErrors({});
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load permission data. Please try again.");
      }
    } catch (error) {
      console.error(error);
      toast.error("An error occurred while fetching permisson data.");
    }
    setLoading(false);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const openDeleteModal = (permission) => {
    if (showNewPermissionModal) closeNewPermissionModal();
    if (showUpdateModal) closeUpdateModal();

    setSelectedPermission(permission);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  // Format date
  const formatDate = (date) => {
    return date ? dayjs(date).utc().format("ddd, MMM D, YYYY h:mm A") : "-";
  };

  // Helper to get the permission name from the item
  const getPermissionName = (item) => {
    return (
      item?.permissionName ||
      item?.name ||
      item?.permission_name ||
      "Unnamed Permission"
    );
  };

  // Format sub-permissions with keys info
  const formatSubPermissions = (subPermissions) => {
    const permissions = subPermissions || [];
    //if (permissions.length === 0) return "-";

    const firstPermissionName = permissions[0]?.permissionName || "";
    const remainingCount = permissions.length - 1;

    return (
      <span>
        {firstPermissionName}
        {remainingCount > 0 && (
          <span className="text-gray-600 ml-1 text-md">
            (+{remainingCount})
          </span>
        )}
      </span>
    );
    /*  if (!Array.isArray(subPermissions) || subPermissions.length === 0) {
      return "-";
    }

    if (subPermissions.length <= 2) {
      return subPermissions
        .map((p) => {
          const name = p.permissionName || p.name || p.permission_name;
          const key = p.permissionKey ? ` (${p.permissionKey})` : "";
          return `${name}${key}`;
        })
        .join(", ");
    }

    const displayItems = subPermissions
      .slice(0, 2)
      .map((p) => {
        const name = p.permissionName || p.name || p.permission_name;
        const key = p.permissionKey ? ` (${p.permissionKey})` : "";
        return `${name}${key}`;
      })
      .join(", ");

    return (
      <div
        className="max-w-[250px] truncate"
        title={subPermissions
          .map((p) => {
            const name = p.permissionName || p.name || p.permission_name;
            const key = p.permissionKey ? ` (${p.permissionKey})` : "";
            return `${name}${key}`;
          })
          .join(", ")}
      >
        {displayItems} +{subPermissions.length - 2} more
      </div>
    ); */
  };

  // DataTable helpers
  const permissionMap = useMemo(() => {
    const map = {};
    if (Array.isArray(permissions)) {
      permissions.forEach((permission) => {
        if (permission && permission._id) {
          map[permission._id] = permission;
        }
      });
    }
    return map;
  }, [permissions]);

  const renderActions = (permissionId) => {
    const permission = permissionMap[permissionId];

    if (!permission)
      return <div className="flex items-center justify-center gap-2">-</div>;

    return (
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => openUpdateModal(permission)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Permission"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(permission)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete Permission"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  // Helper function to generate permissionKey from name
  const generatePermissionKey = (name) => {
    return name.toLowerCase().replace(/\s+/g, "_");
  };

  const validateForm = () => {
    let valid = true;
    const newErrors = {};

    if (!permission.trim()) {
      //newErrors.permission = "Permission name is required";
      newErrors.permissionName = "Permission name is required";
      valid = false;
    }

    if (!permissionSequence) {
      newErrors.permissionSequence = "Permission Sequence is required";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  // Create permission
  const handleCreatePermission = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Format the data to match the API requirements
      const formattedSubPermissions = sub_permissions.map((item) => {
        if (item.sub_permissions) {
          return {
            permissionName:
              item.permissionName || item.name || item.permission_name,
            permissionKey:
              item.permissionKey ||
              generatePermissionKey(
                item.permissionName || item.name || item.permission_name
              ),
            permissionSequence:
              item.permissionSequence || item.permission_sequence || 1,
            subPermissions: item.sub_permissions.map((subItem) => ({
              permissionName:
                subItem.permissionName ||
                subItem.name ||
                subItem.permission_name,
              permissionKey:
                subItem.permissionKey ||
                generatePermissionKey(
                  subItem.permissionName ||
                    subItem.name ||
                    subItem.permission_name
                ),
              permissionSequence:
                subItem.permissionSequence || subItem.permission_sequence || 1,
            })),
          };
        } else {
          return {
            permissionName:
              item.permissionName || item.name || item.permission_name,
            permissionKey:
              item.permissionKey ||
              generatePermissionKey(
                item.permissionName || item.name || item.permission_name
              ),
            permissionSequence:
              item.permissionSequence || item.permission_sequence || 1,
          };
        }
      });

      try {
        const response = await api.post("administration/permission/create", {
          permissionName: permission,
          permissionKey: generatePermissionKey(permission),
          permissionSequence: permissionSequence,
          subPermissions: formattedSubPermissions,
        });

        if (response.status === 200 || response.status === 201) {
          toast.success("Permission created successfully");
          closeNewPermissionModal();
          resetForm();
          refreshPermissions();
        } else {
          toast.error("Failed to add new permission");
        }
      } catch (error) {
        console.error("Error creating permission:", error);
        // Handle API errors - similar to User form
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
            apiErrors?.message ||
            apiErrors?.error ||
            "Something went wrong while adding permission";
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
    } catch (err) {
      console.error("Error creating permission:", err);
      // Handle API errors - similar to User form
      const apiErrors = err.response?.data;
      const apiErrorObj = {};

      // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
      if (apiErrors?.error && Array.isArray(apiErrors.error)) {
        const errorMessages = apiErrors.error
          .map((err) => {
            if (typeof err === "object") {
              return Object.values(err).join(", ");
            }
            return err;
          })
          .join(", ");

        // Show both message and error if both exist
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
      // Handle error object format
      else if (
        apiErrors?.error &&
        typeof apiErrors.error === "object" &&
        !Array.isArray(apiErrors.error)
      ) {
        const errorMessages = Object.entries(apiErrors.error)
          .map(([field, msg]) => `${field}: ${msg}`)
          .join(", ");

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
      // Handle simple message or error string
      else {
        const errorMessage =
          apiErrors?.message ||
          apiErrors?.error ||
          "Failed to create permission";
        apiErrorObj.general = errorMessage;
        setErrors(apiErrorObj);

        // If both message and error exist, show both
        if (apiErrors?.message && apiErrors?.error) {
          const errorText =
            typeof apiErrors.error === "string"
              ? apiErrors.error
              : JSON.stringify(apiErrors.error);
          toast.error(`${apiErrors.message}: ${errorText}`);
        } else {
          toast.error(errorMessage);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update permission
  const handleUpdatePermission = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Format the data to match the API requirements
      const formattedSubPermissions = sub_permissions.map((item) => {
        if (item.sub_permissions) {
          return {
            permissionName:
              item.permissionName || item.name || item.permission_name,
            permissionKey:
              item.permissionKey ||
              generatePermissionKey(
                item.permissionName || item.name || item.permission_name
              ),
            permissionSequence:
              item.permissionSequence || item.permission_sequence || 1,
            subPermissions: item.sub_permissions.map((subItem) => ({
              permissionName:
                subItem.permissionName ||
                subItem.name ||
                subItem.permission_name,
              permissionKey:
                subItem.permissionKey ||
                generatePermissionKey(
                  subItem.permissionName ||
                    subItem.name ||
                    subItem.permission_name
                ),
              permissionSequence:
                subItem.permissionSequence || subItem.permission_sequence || 1,
            })),
          };
        } else {
          return {
            permissionName:
              item.permissionName || item.name || item.permission_name,
            permissionKey:
              item.permissionKey ||
              generatePermissionKey(
                item.permissionName || item.name || item.permission_name
              ),
            permissionSequence:
              item.permissionSequence || item.permission_sequence || 1,
          };
        }
      });

      try {
        const response = await api.put(
          `administration/permission/update/${permission_id}`,
          {
            permissionName: permission,
            permissionKey: generatePermissionKey(permission),
            permissionSequence: permissionSequence,
            subPermissions: formattedSubPermissions,
          }
        );

        if (response.status === 200 || response.status === 201) {
          toast.success("Permission updated successfully");
          closeUpdateModal();
          resetForm();
          refreshPermissions();
        } else {
          toast.error("Failed to update permission");
        }
      } catch (error) {
        console.error("Error updating permission:", error);
        // Handle API errors - similar to User form
        const apiErrors = error.response?.data;
        const apiErrorObj = {};

        if (apiErrors?.status === "error" && apiErrors.errors) {
          const message = Array.isArray(apiErrors.errors)
            ? apiErrors.errors.join(", ")
            : apiErrors.errors;
          apiErrorObj.general = message;
          setErrors(apiErrorObj);
          // Show toast for each error (like User form)
          if (Array.isArray(apiErrors.errors)) {
            apiErrors.errors.forEach(toast.error);
          } else {
            toast.error(apiErrors.errors);
          }
        } else {
          const message =
            apiErrors?.message ||
            "Something went wrong while updating permission";
          apiErrorObj.general = message;
          setErrors(apiErrorObj);
          toast.error(message);
        }
      }
    } catch (err) {
      console.error("Error updating permission:", err);
      // Handle API errors - similar to User form
      const apiErrors = err.response?.data;
      const apiErrorObj = {};

      // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
      if (apiErrors?.error && Array.isArray(apiErrors.error)) {
        const errorMessages = apiErrors.error
          .map((err) => {
            if (typeof err === "object") {
              return Object.values(err).join(", ");
            }
            return err;
          })
          .join(", ");

        // Show both message and error if both exist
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
      // Handle error object format
      else if (
        apiErrors?.error &&
        typeof apiErrors.error === "object" &&
        !Array.isArray(apiErrors.error)
      ) {
        const errorMessages = Object.entries(apiErrors.error)
          .map(([field, msg]) => `${field}: ${msg}`)
          .join(", ");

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
      // Handle simple message or error string
      else {
        const errorMessage =
          apiErrors?.message ||
          apiErrors?.error ||
          "Failed to update permission";
        apiErrorObj.general = errorMessage;
        setErrors(apiErrorObj);

        // If both message and error exist, show both
        if (apiErrors?.message && apiErrors?.error) {
          const errorText =
            typeof apiErrors.error === "string"
              ? apiErrors.error
              : JSON.stringify(apiErrors.error);
          toast.error(`${apiErrors.message}: ${errorText}`);
        } else {
          toast.error(errorMessage);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add sub permission
  const handleAddSubPermission = () => {
    if (!subPermission.trim()) return;

    setSubPermissions((prevState) => [
      ...prevState,
      {
        name: subPermission,
        permission_name: subPermission,
        permissionName: subPermission,
        permissionKey: generatePermissionKey(subPermission),
        permission_sequence: subPermissionSequence,
        permissionSequence: subPermissionSequence,
        sub_permissions: null,
      },
    ]);
    setSubPermission("");
    setSubPermissionSequence((prev) => prev + 1);
  };

  // Remove sub permission
  const handleRemoveSubPermission = (index) => {
    setSubPermissions((prevState) => [
      ...prevState.slice(0, index),
      ...prevState.slice(index + 1),
    ]);
  };

  // Remove nested sub permission
  const handleRemoveNestedSubPermission = (
    permissionName,
    subPermissionToRemove
  ) => {
    setSubPermissions((prevState) => {
      return prevState.map((permission) => {
        if (
          permission.name === permissionName ||
          permission.permission_name === permissionName ||
          permission.permissionName === permissionName
        ) {
          const updatedSubPermissions = (
            permission.sub_permissions || []
          ).filter(
            (subPermission) =>
              subPermission.name !== subPermissionToRemove &&
              subPermission.permission_name !== subPermissionToRemove &&
              subPermission.permissionName !== subPermissionToRemove
          );
          return {
            ...permission,
            sub_permissions: updatedSubPermissions,
          };
        }
        return permission;
      });
    });
  };

  // Reset form
  const resetForm = () => {
    setPermission("");
    setSubPermissions([]);
    setPermission_id(null);
    setSubPermission("");
    setSubPermissionSequence(1);
    setPermissionSequence(1);
    setErrors({});
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Permission Name",
      "Key",
      "Sequence",
      "Sub Permissions",
      "Created At",
    ];
    const dataToExport = filteredListings?.map((permission, index) => ({
      serial: index + 1,
      name: getPermissionName(permission),
      key: permission.permissionKey || "-",
      sequence: permission.permissionSequence || "-",
      sub_permissions: formatSubPermissions(permission.subPermissions),
      createdAt: formatDate(permission.createdAt),
    }));

    const fileName = `Permissions_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Permissions Report");
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        const permission = params.row.records;
        return (
          <div className="flex items-center justify-start gap-1 mt-2">
            <button
              onClick={() => openUpdateModal(permission)}
              className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
              title="Edit Permission"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => openDeleteModal(permission)}
              className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
              title="Delete Permission"
            >
              <Trash className="w-4 h-4" />
            </button>
          </div>
        );
      },
      minWidth: 100,
      filterable: false,
    },
    {
      headerName: "Permission Name",
      field: "name",
      flex: 1,
      pinnable: true,
      minWidth: 180,
    },
    { headerName: "Key", field: "key", flex: 1 },
    { headerName: "Sequence", field: "sequence", width: 80 },
    {
      headerName: "Sub Permission Key",
      field: "subPermissionKey",
      flex: 1,
      hide: true,
    },
    {
      headerName: "Created At",
      field: "createdAt",
      flex: 1,
      filterable: false,
      minWidth: 200,
    },
    {
      headerName: "Updated At",
      field: "updatedAt",
      flex: 1,
      filterable: false,
      minWidth: 200,
    },
  ];

  // Frontend search filter function
  const filterItemsBySearch = (items, searchTerm) => {
    if (!searchTerm || searchTerm.trim() === "") {
      return items;
    }

    const searchLower = searchTerm.toLowerCase().trim();
    return items.filter((item) => {
      const permissionName = getPermissionName(item);
      const searchableFields = [
        permissionName,
        item.permissionKey,
        item.permissionSequence,
      ];

      return searchableFields.some((field) => {
        if (!field || field === "-") return false;
        return String(field).toLowerCase().includes(searchLower);
      });
    });
  };

  const handlePageSizeChange = (newPageSize) => {
    const newPagination = {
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
    getPermissions({
      page: 1,
      limit: newPageSize,
      sort,
      filters,
    });
  };

  // For server-side pagination, use permissions directly (filtering is done on server)
  const listings = permissions || [];
  // Apply frontend search filter to items
  const filteredListings = filterItemsBySearch(listings, searchText);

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
    getPermissions({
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
    getPermissions({
      page: paginationModel.page || 1,
      limit: paginationModel.pageSize || 50,
      sort,
      filters,
    });
  };

  const CustomComponent = () => {
    return (
      <Button
        // onClick={syncPermissions}
        disabled={isSyncing}
        className="w-fit py-2 px-5 cursor-not-allowed rounded-lg bg-primary hover:bg-primary/90 text-white font-medium shadow-sm hover:shadow-md transition-all duration-200 flex items-center gap-2 mr-0"
      >
        <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
        <span>{isSyncing ? "Syncing..." : "Sync All"}</span>
      </Button>
    );
  };
  return (
    <div>
      <Toaster />

      <PageHeader
        onClick={openNewPermissionModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <UserRoundCog className="w-6 h-6" /> Permission Management
          </span>
        }
        handleRefresh={refreshPermissions}
        CustomComponent={CustomComponent}
        exportButton={{ enabled: true, onClick: customExportData }}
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
            // Calculate counter for server-side pagination
            let counter =
              (paginationModel.page - 1) * paginationModel.pageSize + index + 1;
            const {
              permissionKey,
              permissionSequence,
              subPermissions,
              createdAt,
              updatedAt,
            } = record;
            // Extract subpermission keys for filtering
            const subPermissionKeys = Array.isArray(subPermissions)
              ? subPermissions
                  .map((sp) => sp?.permissionKey || "")
                  .filter((key) => key)
                  .join(", ")
              : "-";
            return {
              records: record,
              counter,
              name: getPermissionName(record),
              key: permissionKey || "-",
              subPermissionKey: subPermissionKeys,
              sequence: permissionSequence || "-",
              sub_permissions: subPermissions || "-",
              createdAt: dayjs(createdAt)
                .utc()
                .format("ddd, MMM D, YYYY h:mm A"),
              updatedAt: dayjs(updatedAt)
                .utc()
                .format("ddd, MMM D, YYYY h:mm A"),
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          onSortModelChange={onSortModelChange}
          onFilterModelChange={onFilterChange}
          handleNewFilter={handleNewFilter}
          totalItems={totalCount || filteredListings?.length || 0}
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
      {/* Add/Update Permission Modal */}
      {(showNewPermissionModal || showUpdateModal) && (
        <Modal
          open={!(showNewPermissionModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={
            showUpdateModal ? closeUpdateModal : closeNewPermissionModal
          }
          handleModalSubmit={
            modalType === "edit"
              ? handleUpdatePermission
              : handleCreatePermission
          }
          isLoading={isSubmitting}
          modalType={modalType === "edit" ? "edit" : "create"}
          saveButtonText={
            modalType === "edit" ? "Update Permission" : "Create Permission"
          }
          className="max-w-4xl"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit Permission
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New Permission
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {modalType === "edit" && permission && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {permission}
            </p>
          )}

          <div className="space-y-6">
            {/* Basic Permission Info */}
            <div>
              <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                Permission Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <FormTextInput
                    name="permissionName"
                    label="Permission Name"
                    required
                    errors={errors}
                    value={permission || ""}
                    onChange={(e) => setPermission(e.target.value)}
                    placeholder="Enter Permission Name"
                  />
                </div>

                <div>
                  <FormTextInput
                    name="permissionSequence"
                    label="Sequence"
                    required
                    errors={errors}
                    value={permissionSequence || ""}
                    onChange={(e) =>
                      setPermissionSequence(parseInt(e.target.value))
                    }
                    type="number"
                    placeholder="Enter Sequence"
                  />
                </div>
              </div>
            </div>

            {/* Sub Permissions Section */}
            <div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-4">
                <h4 className="text-base font-semibold text-gray-800 dark:text-white">
                  Sub Permissions
                </h4>
              </div>

              {/* Add Sub Permission Form */}
              <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mb-4">
                <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Add Sub Permission
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={subPermission}
                      onChange={(e) => setSubPermission(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" &&
                        e.preventDefault() &&
                        handleAddSubPermission()
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white text-sm transition-all duration-200"
                      placeholder="Sub permission name"
                      disabled={!permission}
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      value={subPermissionSequence}
                      onChange={(e) =>
                        setSubPermissionSequence(parseInt(e.target.value) || 1)
                      }
                      min={1}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white text-sm transition-all duration-200"
                      placeholder="Sequence"
                      disabled={!permission}
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleAddSubPermission}
                    disabled={!subPermission || !permission}
                    className="text-primary hover:text-primary/80 text-sm flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors duration-200 border border-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" /> Add Sub Permission
                  </button>
                </div>
                {errors.subPermissions && (
                  <p className="mt-2 text-sm text-red-600">
                    {errors.subPermissions}
                  </p>
                )}
              </div>

              {/* Sub Permissions List */}
              {sub_permissions && sub_permissions.length > 0 ? (
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {sub_permissions.map((item, index) => (
                    <div
                      key={index}
                      className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800 dark:text-white text-sm">
                            {item.permissionName ||
                              item.name ||
                              item.permission_name}
                          </span>
                          <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                            Seq:{" "}
                            {item.permissionSequence ||
                              item.permission_sequence ||
                              1}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSubPermission(index)}
                          className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                          title="Remove sub permission"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Nested sub-permissions display */}
                      {(item?.sub_permissions || []).length > 0 && (
                        <div className="mt-2 ml-4 space-y-1">
                          {(item?.sub_permissions || []).map(
                            (subItem, subIndex) => (
                              <div
                                key={subIndex}
                                className="flex items-center justify-between text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-700 dark:text-gray-300">
                                    {subItem.permissionName ||
                                      subItem.name ||
                                      subItem.permission_name}
                                  </span>
                                  <span className="text-xs px-1.5 py-0.5 bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-400 rounded">
                                    Seq:{" "}
                                    {subItem.permissionSequence ||
                                      subItem.permission_sequence ||
                                      1}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveNestedSubPermission(
                                      item.permissionName ||
                                        item.name ||
                                        item.permission_name,
                                      subItem.permissionName ||
                                        subItem.name ||
                                        subItem.permission_name
                                    )
                                  }
                                  className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                                  title="Remove nested permission"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-center">
                  <p className="text-gray-500 dark:text-gray-400 text-sm">
                    No sub permissions added yet. Add sub permissions to
                    organize your permission structure.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Permission Modal */}
      {showDeleteModal && selectedPermission && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Permission"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the permission{" "}
            <span className="font-semibold">
              "{getPermissionName(selectedPermission)}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
