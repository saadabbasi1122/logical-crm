import React, { useEffect, useState, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { ChartBarStacked, Edit, Plus, Trash } from "lucide-react";
import FormSelectInput from "../../components/ui/FormSelectInput";
import FormTextInput from "../../components/ui/FormTextInput";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import * as Yup from "yup";
import exportReport from "../../components/exportReport";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
export default function JobCategory() {
  const [industries, setIndustries] = useState([]);
  const [jobCategory, setJobCategory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [job, setJob] = useState({});
  const [job_id, setJob_id] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });

  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewJobModal, setshowNewJobModal] = useState(false);

  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    industry_id: "",
    drop_location_required: false,
  });
  const [deleteError, setDeleteError] = useState(null);

  const cancelButtonRef = useRef(null);

  // Get all industries
  const getIndustries = async () => {
    setLoading(true);
    try {
      const response = await api.post("industry/getAll");
      if (response.status === 200 && response.data?.success) {
        const industriesList =
          response.data?.data?.industries || response.data?.data || [];
        setIndustries(industriesList);
      } else {
        setIndustries([]);
        toast.error("Failed to fetch industries");
      }
    } catch (err) {
      console.error("Error fetching industries:", err);
      toast.error(err?.response?.data?.message || "Failed to fetch industries");
    } finally {
      setLoading(false);
    }
  };

  // Get all industries
  const getJobCategory = async () => {
    setLoading(true);
    try {
      const response = await api.post("job_helpers/job_category/getAll");
      if (response.status === 200 || response.status === 201) {
        setJobCategory(response?.data?.data);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setJobCategory([]);
        toast.error("Failed to fetch job categories");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching job category:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setJobCategory([]);
        toast.error(errorMessage);
      } else {
        toast.error(
          err?.response?.data?.message || "Failed to fetch job category"
        );
        setJobCategory([]);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh industries with a slight delay
  const refreshIndustries = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      // getIndustries();
      getJobCategory();
    }, 300);
  };

  useEffect(() => {
    getIndustries();
    getJobCategory();
  }, []);

  // Delete job category
  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedJob || !selectedJob._id) {
      toast.error("No job category selected");
      return;
    }

    setIsSubmitting(true);
    setDeleteError(null); // Clear any previous errors
    try {
      const response = await api.delete(
        `job_helpers/job_category/delete/${selectedJob._id}`
      );

      if (response?.data?.message) {
        toast.success(
          response.data.message || "Job category deleted successfully"
        );
      } else {
        toast.success("Job category deleted successfully");
      }

      closeDeleteModal();
      refreshIndustries();
    } catch (err) {
      console.error("Error deleting job category:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to delete job category";
      setDeleteError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const validationSchema = () =>
    Yup.object().shape({
      name: Yup.string().required("Name is required"),
      industry_id: Yup.string().required("Industry is required"),
    });
  // Create job category
  const handleCreateJobCategory = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      const response = await api.post(
        "job_helpers/job_category/create",
        formData
      );
      if (response.status === 200 || response.status === 201) {
        toast.success("Job category created successfully");
        closeNewJobModal();
        resetForm();
        refreshIndustries();
      } else {
        toast.error("Failed to add job category");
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
            "Failed to create Job Category";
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

  // Update job category
  const handleUpdateJobCategory = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      const response = await api.put(
        `job_helpers/job_category/update/${job_id}`,
        formData
      );

      if (response.status === 200 || response.status === 201) {
        toast.success("Job category updated successfully");
        closeUpdateModal();
        resetForm();
        refreshIndustries();
      } else {
        toast.error("Failed to update job category");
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
            "Failed to create Job Category";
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
      industry_id: "",
      drop_location_required: false,
    });
    setErrors({});
  };

  // Modal handlers
  const openNewJobModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setModalType("Add");
    setJob({});
    setJob_id(null);
    resetForm();
    setshowNewJobModal(true);
  };

  const closeNewJobModal = () => {
    setshowNewJobModal(false);
    resetForm();
  };

  const openUpdateModal = async (record) => {
    if (showNewJobModal) closeNewJobModal();
    if (showDeleteModal) closeDeleteModal();
    try {
      setLoading(true);
      const response = await api.get(
        `job_helpers/job_category/get/${record._id}`
      );
      if (response.status === 200 || response.status === 201) {
        const job = response?.data?.data;
        setSelectedJob(job);
        setJob(job);
        setJob_id(job?._id);
        setFormData({
          name: job?.name || "",
          industry_id: job?.industry_id?._id || job?.industry_id || "",
          drop_location_required: job?.drop_location_required || false,
        });
        setModalType("edit");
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

  const openDeleteModal = (job) => {
    if (showNewJobModal) closeNewJobModal();
    if (showUpdateModal) closeUpdateModal();

    setSelectedJob(job);
    setDeleteError(null); // Clear any previous errors when opening modal
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteError(null); // Clear error when closing modal
  };

  const renderActions = (record) => {
    return (
      <div className="flex items-center justify-start gap-2">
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
    { headerName: "Job Category", field: "name", flex: 1, pinnable: true },
    { headerName: "Industry", field: "industry_id", flex: 1 },
    { headerName: "Drop Location", field: "drop_location_required", flex: 1 },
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

  const listings = jobCategory?.jobCategories?.filter((record) => {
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
      "Job Category",
      "Industry",
      "Drop Location",
      "Status",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((rec, index) => ({
      serial: index + 1,
      name: rec.name || "-",
      industry: rec.industry_id?.name || rec.industry_id || "-",
      dropLocation: rec.drop_location_required ? "Yes" : "No",
      status: rec.active ? "Active" : "Inactive",
      createdAt: rec.createdAt
        ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: rec.updatedAt
        ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `Job_Category_Report_${dayjs()
      .utc()
      .format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Job Category Report");
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewJobModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <ChartBarStacked className="w-6 h-6" /> Job Category Management
          </span>
        }
        handleRefresh={getJobCategory}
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
              industry_id,
              drop_location_required,
              active,
              createdAt,
              updatedAt,
            } = record;
            return {
              records: record,
              counter,
              name,
              industry_id: industry_id?.name || industry_id || "-",
              drop_location_required: drop_location_required ? "Yes" : "No",
              active,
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
          totalItems={jobCategory?.totalCount}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          //pagination="No"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>
      {/* Add/Update Job Category Modal */}
      {(showNewJobModal || showUpdateModal) && (
        <Modal
          open={!(showNewJobModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={showUpdateModal ? closeUpdateModal : closeNewJobModal}
          handleModalSubmit={
            modalType === "edit"
              ? handleUpdateJobCategory
              : handleCreateJobCategory
          }
          isLoading={isSubmitting}
          modalType={modalType === "edit" ? "edit" : "create"}
          saveButtonText={
            modalType === "edit" ? "Update Job Category" : "Create Job Category"
          }
          className="max-w-lg"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit Job Category
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New Job Category
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {modalType === "edit" && job?.name && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {job.name}
            </p>
          )}

          <div className="space-y-4">
            <div>
              <FormTextInput
                name="name"
                label="Job Category Name"
                required
                errors={errors}
                value={formData.name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter Job Category Name"
              />
            </div>

            <div>
              <FormSelectInput
                name="industry_id"
                label="Industry"
                options={industries}
                valueProp="_id"
                labelProp="name"
                value={formData.industry_id}
                onChange={(val) =>
                  setFormData({ ...formData, industry_id: val })
                }
                errors={errors}
                required
                defaultOption="Select Industry"
              />
            </div>

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="drop_location_required"
                  checked={formData.drop_location_required || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      drop_location_required: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary/20 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Drop Location Required
                </span>
              </label>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Job Category Modal */}
      {showDeleteModal && selectedJob && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Job Category"
          className="max-w-md"
          title="Confirm Delete"
        >
          {deleteError && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {deleteError}
            </div>
          )}
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the job category{" "}
            <span className="font-semibold">"{selectedJob.name}"</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
