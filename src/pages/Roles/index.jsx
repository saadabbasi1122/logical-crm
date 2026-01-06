import React, { useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import toast, { Toaster } from "react-hot-toast";
import MUIDataTable from "../../components/DataTable/muigrid";
import Modal from "../../components/ui/Modal";
import FormSelectInput from "../../components/ui/FormSelectInput";
import FormTextInput from "../../components/ui/FormTextInput";
import api from "../../lib/api";
import * as Yup from "yup";
import { Edit, Group, Plus, Trash, Shield, UserCog } from "lucide-react";
import RolePermissions from "./RolePermissions";
import PageHeader from "../../components/PageHeader";
import exportReport from "../../components/exportReport";

// Wrapper component for RolePermissions with Modal
const RolePermissionsModalWrapper = ({
  role,
  onClose,
  refreshRoles,
  cancelButtonRef,
}) => {
  const rolePermissionsRef = useRef(null);
  const [isSaving, setIsSaving] = useState(false);
  const handleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (rolePermissionsRef.current?.savePermissions) {
      setIsSaving(true);
      const success = await rolePermissionsRef.current.savePermissions();
      setIsSaving(false);
      if (success) {
        onClose();
      }
    }
  };
  const handleClose = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    onClose();
  };
  return (
    <Modal
      open={false}
      cancelButtonRef={cancelButtonRef}
      handleModal={handleClose}
      handleModalSubmit={handleSave}
      isLoading={isSaving}
      modalType="edit"
      saveButtonText="Save Changes"
      className="max-w-4xl"
      title={
        <span className="flex items-center gap-2">
          <UserCog className="w-5 h-5" /> Manage Permissions
        </span>
      }
    >
      <RolePermissions
        ref={rolePermissionsRef}
        role={role}
        refreshRoles={refreshRoles}
      />
    </Modal>
  );
};

const Roles = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  // Form data state
  const [formData, setFormData] = useState({
    name: "",
    type: "",
    level: "",
  });

  // Modal visibility states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);

  const cancelButtonRef = useRef(null);

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const response = await api.get("administration/role/getAll");
      if (response.status === 200 || response.status === 201) {
        setRoles(response?.data?.data);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setRoles([]);
        toast.error("Failed to fetch roles");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching roles:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRoles([]);
        toast.error(errorMessage);
      } else {
        toast.error(err?.response?.data?.message || "Failed to fetch roles");
        setRoles([]);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh roles with a slight delay
  const refreshRoles = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      fetchRoles();
    }, 300);
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const validationSchema = () =>
    Yup.object().shape({
      name: Yup.string().required("Name is required"),
      type: Yup.string().required("Type is required"),
      level: Yup.string().required("Level is required"),
    });

  const handleCreateRole = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema(selectedRole).validate(formData, {
        abortEarly: false,
      });
      const response = await api.post("administration/role/create", {
        name: formData.name,
        type: formData.type,
        level: formData.level,
        permissions: [],
      });

      if (response.status === 200 || response.status === 201) {
        toast.success("Role created successfully");
        closeCreateModal();
        refreshRoles();
      } else {
        toast.error("Failed to create Role");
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
            apiErrors?.message || apiErrors?.error || "Failed to create Role";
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

  const handleUpdateRole = async (e) => {
    e.preventDefault();
    if (!selectedRole || !selectedRole._id) return;
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema(selectedRole).validate(formData, {
        abortEarly: false,
      });
      const response = await api.put(
        `administration/role/update/${selectedRole._id}`,
        {
          name: formData.name,
          type: formData.type,
          level: formData.level,
        }
      );
      if (response.status === 200 || response.status === 201) {
        toast.success("Role updated successfully");
        closeUpdateModal();
        refreshRoles();
      } else {
        toast.error(response?.data?.message || "Failed to update role");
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
            apiErrors?.message || apiErrors?.error || "Failed to create Role";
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

  const handleDeleteRole = async (e) => {
    e.preventDefault();
    if (!selectedRole || !selectedRole._id) return;

    setIsSubmitting(true);
    try {
      const response = await api.delete(
        `administration/role/delete/${selectedRole._id}`
      );

      // Handle direct object response with _id (success case)
      if (response?.data?._id) {
        toast.success("Role deleted successfully");
        closeDeleteModal();
        refreshRoles();
      }
      // Handle empty object or success message response
      else if (
        response?.data?.message?.includes("successfully") ||
        (typeof response?.data === "object" &&
          Object.keys(response?.data).length === 0)
      ) {
        toast.success(response?.data?.message || `Role deleted successfully`);
        closeDeleteModal();
        refreshRoles();
      } else {
        toast.error(response?.data?.message || "Failed to delete role");
      }
    } catch (err) {
      console.error("Error deleting role:", err);

      if (err.response?.data?.error) {
        toast.error(err.response.data.error);
      } else if (err.response?.data?.message) {
        toast.error(err.response.data.message || "Failed to delete role");
      } else {
        toast.error("Failed to delete role");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Modal handlers
  const openCreateModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();
    if (showPermissionsModal) closePermissionsModal();

    resetForm();
    setErrors({});
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    resetForm();
    setErrors({});
  };

  const openUpdateModal = async (selectedRole) => {
    try {
      setLoading(true);
      if (showCreateModal) closeCreateModal();
      if (showDeleteModal) closeDeleteModal();
      if (showPermissionsModal) closePermissionsModal();

      const response = await api.get(
        `administration/role/get/${selectedRole._id}`
      );

      if (response.status === 200 || response.status === 201) {
        const role = response?.data?.data;

        setSelectedRole(role);
        setErrors({});
        setFormData({
          name: role.name || "",
          type: role.type || "user",
          level: role.level || 30,
        });
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load role data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching role data:", error);
      toast.error("An error occurred while fetching role data.");
    }
    setLoading(false);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    setErrors({});
  };

  const openDeleteModal = (role) => {
    if (showCreateModal) closeCreateModal();
    if (showUpdateModal) closeUpdateModal();
    if (showPermissionsModal) closePermissionsModal();

    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const openPermissionsModal = (role) => {
    if (showCreateModal) closeCreateModal();
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setSelectedRole(role);
    setShowPermissionsModal(true);
  };

  const closePermissionsModal = () => {
    setShowPermissionsModal(false);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      type: "",
      level: "",
    });
  };

  // Format permissions array into a readable string
  const formatPermissions = (permissions) => {
    if (!Array.isArray(permissions) || permissions.length === 0) {
      return "-";
    }

    if (permissions.length <= 1) {
      return permissions.join(", ");
    }

    return (
      <div className="max-w-[250px] truncate" title={permissions.join(", ")}>
        {permissions.slice(0, 1).join(", ")} +{permissions.length - 1} more
      </div>
    );
  };

  // Format date consistently
  const formatDate = (date) => {
    return date ? dayjs(date).utc().format("ddd, MMM D, YYYY h:mm A") : "-";
  };

  const renderActions = (record) => {
    return (
      <div className="flex items-center gap-2 mt-2">
        {!record.isDeletable ? (
          <button
            disabled
            className="p-1.5 text-gray-400 bg-gray-100 dark:bg-gray-800 rounded-md cursor-not-allowed"
            title="System Role (Cannot Edit)"
          >
            <Edit className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => openUpdateModal(record)}
            className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
            title="Edit Role"
          >
            <Edit className="w-4 h-4" />
          </button>
        )}

        {!record.isDeletable ? (
          <button
            disabled
            className="p-1.5 text-gray-400 bg-gray-100 dark:bg-gray-800 rounded-md cursor-not-allowed"
            title="System Role (Cannot Delete)"
          >
            <Trash className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => openDeleteModal(record)}
            className="p-1.5 text-red-600 hover:text-white hover:bg-red-600 cursor-pointer dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
            title="Delete Role"
          >
            <Trash className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => openPermissionsModal(record)}
          className="flex items-center gap-1 ml-1 text-sm cursor-pointer text-primary hover:border-b border-primary"
          title="Manage Permissions"
        >
          <UserCog className="w-5 h-5" />
          Permissions
        </button>
      </div>
    );
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Role Name",
      "Type",
      "Level",
      "Permissions",
      "Deletable",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((role, index) => ({
      serial: index + 1,
      name: role.name || "Unnamed Role",
      type: role.type || "-",
      level: role.level || "-",
      permissions: role.permissions?.join(", ") || "-",
      isDeletable:
        typeof role.isDeletable === "boolean"
          ? role.isDeletable
            ? "Yes"
            : "No"
          : "-",
      createdAt: formatDate(role.createdAt),
      updatedAt: formatDate(role.updatedAt),
    }));

    const fileName = `Roles_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Roles Report");
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return renderActions(params.row.records);
      },
      minWidth: 230,
      filterable: false,
    },
    {
      headerName: "Role Name",
      field: "name",
      flex: 1,
      pinnable: true,
      minWidth: 150,
    },
    { headerName: "Type", field: "type", flex: 1, minWidth: 100 },
    { headerName: "Level", field: "level", width: 80, minWidth: 100 },
    {
      headerName: "Permissions",
      field: "permissions",
      minWidth: 180,
      filterable: false,
      renderCell: (params) =>
        formatPermissions(params?.row?.records?.permissions),
    },
    {
      headerName: "Deletable",
      field: "isDeletable",
      width: 100,
      filterable: false,
      renderCell: (params) =>
        params?.row?.records?.isDeletable ? (
          <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
            Yes
          </span>
        ) : (
          <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
            No
          </span>
        ),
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

  const listings = roles?.roles?.filter((record) => {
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
            <Group className="w-6 h-6" /> Roles
          </span>
        }
        handleRefresh={fetchRoles}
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
              type,
              level,
              permissions,
              isDeletable,
              createdAt,
              updatedAt,
            } = record;
            return {
              records: record,
              counter,
              name: name || "Unnamed Role",
              type: type || "-",
              level: level || "-",
              permissions: permissions,
              isDeletable: isDeletable,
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
          totalItems={roles?.roleCount}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>

      {/* Create Role Modal */}
      {showCreateModal && (
        <Modal
          open={!showCreateModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeCreateModal}
          handleModalSubmit={handleCreateRole}
          isLoading={isSubmitting}
          modalType="create"
          saveButtonText="Create Role"
          className="max-w-lg"
          title={
            <span className="flex items-center gap-2">
              <Plus className="w-5 h-5" /> Create New Role
            </span>
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <FormTextInput
                name="name"
                label="Role Name"
                required
                errors={errors}
                value={formData.name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter Role Name"
              />
            </div>

            <div>
              <FormSelectInput
                name="type"
                label="Type"
                options={[
                  { label: "Admin", _id: "admin" },
                  { label: "User", _id: "user" },
                ]}
                valueProp="_id"
                labelProp="label"
                value={formData.type}
                onChange={(val) => setFormData({ ...formData, type: val })}
                errors={errors}
                required
                defaultOption="Select Type"
              />
            </div>
            <div>
              <FormTextInput
                name="level"
                label="Level"
                required
                type="number"
                errors={errors}
                value={formData.level || ""}
                onChange={(e) =>
                  setFormData({ ...formData, level: e.target.value })
                }
                placeholder="Enter level (1-100)"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Update Role Modal */}
      {showUpdateModal && selectedRole && (
        <Modal
          open={!showUpdateModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeUpdateModal}
          handleModalSubmit={handleUpdateRole}
          isLoading={isSubmitting}
          modalType="edit"
          saveButtonText="Update Role"
          className="max-w-md"
          title={
            <span className="flex items-center gap-2">
              <Edit className="w-5 h-5" /> Update Role
            </span>
          }
        >
          <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
            Editing: {selectedRole.name}
          </p>

          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <FormTextInput
                name="name"
                label="Role Name"
                required
                errors={errors}
                value={formData.name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter Role Name"
              />
            </div>

            <div>
              <FormSelectInput
                name="type"
                label="Type"
                options={[
                  { label: "Admin", _id: "admin" },
                  { label: "User", _id: "user" },
                ]}
                valueProp="_id"
                labelProp="label"
                value={formData.type}
                onChange={(val) => setFormData({ ...formData, type: val })}
                errors={errors}
                required
                defaultOption="Select Type"
              />
            </div>
            <div>
              <FormTextInput
                name="level"
                label="Level"
                required
                type="number"
                errors={errors}
                value={formData.level || ""}
                onChange={(e) =>
                  setFormData({ ...formData, level: e.target.value })
                }
                placeholder="Enter level (1-100)"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Role Modal */}
      {showDeleteModal && selectedRole && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDeleteRole}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Role"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the role{" "}
            <span className="font-semibold">"{selectedRole.name}"</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}

      {/* Permissions Modal */}
      {showPermissionsModal && selectedRole && (
        <RolePermissionsModalWrapper
          role={selectedRole}
          onClose={closePermissionsModal}
          refreshRoles={refreshRoles}
          cancelButtonRef={cancelButtonRef}
        />
      )}
    </div>
  );
};

export default Roles;
