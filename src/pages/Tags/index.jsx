import React, { useEffect, useState, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { Tag, Edit, Trash, Plus } from "lucide-react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import * as Yup from "yup";
import FormTextInput from "../../components/ui/FormTextInput";
import ColorSelect from "../../components/ui/ColorSelect";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import exportReport from "../../components/exportReport";
export default function JobCategory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewModal, setshowNewModal] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    color: "",
  });

  const cancelButtonRef = useRef(null);

  const getListings = async () => {
    setLoading(true);
    try {
      const response = await api.post("job_helpers/tag/report");
      if (response.status === 200 || response.status === 201) {
        setRecords(response?.data?.data);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setRecords([]);
        toast.error("Failed to fetch tag");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching tag:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords([]);
        toast.error(errorMessage);
      } else {
        toast.error(err?.response?.data?.message || "Failed to fetch tag");
        setRecords([]);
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
    getListings();
  }, []);

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!editingRecord || !editingRecord._id) {
      toast.error("No tag is selected");
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await api.delete(`job_helpers/tag/${editingRecord._id}`);
      if (response?.data?.message) {
        toast.success(response.data.message || "Tag deleted successfully");
      } else {
        toast.success("Tag deleted successfully");
      }

      closeDeleteModal();
      refreshListing();
    } catch (err) {
      console.error("Error deleting tag:", err);
      toast.error(err?.response?.data?.message || "Failed to delete tag");
    } finally {
      setIsSubmitting(false);
    }
  };

  const userSchema = (record) =>
    Yup.object().shape({
      name: Yup.string().required("Name is required"),
      color: Yup.string().required("Color is required"),
    });

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await userSchema(editingRecord).validate(formData, { abortEarly: false });
      const response = await api.post("job_helpers/tag", formData);
      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message || "Tag created successfully");
        closeNewJobModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to create Tag");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        // Handle Yup validation errors
        const yupErrors = {};
        err.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        // Handle API or other errors
        console.error("Error creating Tag:", err);

        const apiErrors = err.response?.data;
        const fieldErrors = {};

        // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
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
          const errorMessage =
            apiErrors?.message || apiErrors?.error || "Failed to create Tag";
          setErrors({ general: errorMessage });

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
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setErrors({});
    await userSchema(editingRecord).validate(formData, { abortEarly: false });
    try {
      const response = await api.put(
        `/job_helpers/tag/${editingRecord?._id}`,
        formData
      );
      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message || "Tag updated successfully");
        closeUpdateModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to update tag");
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else if (
        error.response?.data?.status === "error" &&
        error.response?.data?.errors
      ) {
        const validationErrors = error.response.data.errors;
        validationErrors.forEach((err) => toast.error(err));
        setErrors({ general: error.response.data.message });
      } else {
        toast.error(error.response?.data?.message || "Failed to update tag");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      color: "#3b82f6", // Set default color
    });
    setErrors({});
  };

  // Modal handlers
  const openNewJobModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setEditingRecord(null);
    resetForm();
    setshowNewModal(true);
  };

  const closeNewJobModal = () => {
    setshowNewModal(false);
    resetForm();
  };

  const openUpdateModal = async (record) => {
    if (showNewModal) closeNewJobModal();
    if (showDeleteModal) closeDeleteModal();
    try {
      setLoading(true);
      const response = await api.get(`job_helpers/tag/${record._id}`);
      if (response.status === 200 || response.status === 201) {
        const tagData = response?.data?.data;
        setEditingRecord(tagData);
        setFormData({
          name: tagData?.name || "",
          color: tagData?.color || "",
        });
        setErrors({});
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("An error occurred while fetching data.");
    }
    setLoading(false);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const openDeleteModal = (data) => {
    if (showNewModal) closeNewJobModal();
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
          title="Edit Job Category"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(record)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete Job Category"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Name",
      "Color",
      "Status",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((rec, index) => ({
      serial: index + 1,
      name: rec.name,
      color: rec.color,
      active: rec?.active ? "Active" : "Inactive",
      createdAt: rec.createdAt
        ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: rec.updatedAt
        ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `Tags_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Tags Report");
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
    // {
    //   headerName: "Status",
    //   field: "active",
    //   flex: 1,
    //   minWidth: 100,
    //   type: "singleSelect",
    //   getOptionValue: (value) => value?.value,
    //   getOptionLabel: (value) => value.label,
    //   valueOptions: [
    //     { value: true, label: "Active" },
    //     { value: false, label: "Inactive" },
    //   ],
    //   renderCell: (params) =>
    //     params?.row?.records?.active ? (
    //       <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
    //         Active
    //       </span>
    //     ) : (
    //       <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
    //         Inactive
    //       </span>
    //     ),
    // },
    { headerName: "Name", field: "name", flex: 1, pinnable: true },
    {
      headerName: "Color",
      field: "color",
      flex: 1,
      renderCell: (params) => (
        <div className="flex items-center">
          <div
            className="w-4 h-4 rounded-full mr-2"
            style={{ backgroundColor: params.row.color || "#3b82f6" }}
            title={params.row.color || "#3b82f6"}
          />
          <span>{params.row.color || "#3b82f6"}</span>
        </div>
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
  const listings = records?.records?.filter((record) => {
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
        onClick={openNewJobModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <Tag className="w-6 h-6" />
            Tag
          </span>
        }
        handleRefresh={getListings}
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
            const { name, color, active, createdAt, updatedAt } = record;
            return {
              records: record,
              counter,
              name: name,
              color: color,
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
          totalItems={records?.totalItems}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>
      {(showNewModal || showUpdateModal) && (
        <Modal
          open={!(showNewModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={showUpdateModal ? closeUpdateModal : closeNewJobModal}
          handleModalSubmit={editingRecord?._id ? handleUpdate : handleCreate}
          isLoading={isSubmitting}
          modalType={editingRecord?._id ? "edit" : "create"}
          saveButtonText={editingRecord?._id ? "Update Tag" : "Create Tag"}
          className="max-w-lg"
          title={
            editingRecord?._id ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit Tag
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create Tag
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {editingRecord?._id && editingRecord?.name && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {editingRecord.name}
            </p>
          )}

          <div className="space-y-4">
            <div>
              <FormTextInput
                name="name"
                label="Name"
                errors={errors}
                required={true}
                value={formData.name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter name"
              />
            </div>
            <div>
              <ColorSelect
                name="color"
                label="Color"
                value={formData.color || "#3b82f6"}
                onChange={(value) => setFormData({ ...formData, color: value })}
                options={[]}
                errors={errors}
                required={true}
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
          deleteButtonText="Delete Tag"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the Tag
            <span className="font-semibold">"{editingRecord?.name}"</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
