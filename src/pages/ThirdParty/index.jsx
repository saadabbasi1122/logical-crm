import React, { useState, useEffect, useRef } from "react";
import { toast, Toaster } from "react-hot-toast";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import usePermissions from "../../lib/userPermission";
import exportReport from "../../components/exportReport";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import JsonFormatter from "../../components/ui/JsonFormatter";
import { Edit, Trash, Link2, Plus } from "lucide-react";
import * as Yup from "yup";
import {
  getThirdParties,
  deleteThirdParty,
  getThirdPartyById,
  createThirdParty,
  updateThirdParty,
} from "../../services/thirdPartyService";

export default function ThirdParty() {
  const [thirdParties, setThirdParties] = useState({
    records: [],
    totalItems: 0,
  });
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add" or "update"
  const [selectedThirdParty, setSelectedThirdParty] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    url: "",
    headers: JSON.stringify(
      {
        Authorization: "Bearer <API_TOKEN>",
        "Content-Type": "application/json",
      },
      null,
      2
    ),
    body: JSON.stringify(
      {
        message: "hello from logicalCRM",
      },
      null,
      2
    ),
  });
  const [errors, setErrors] = useState({});
  const [fetchingData, setFetchingData] = useState(false);

  const cancelButtonRef = useRef(null);

  const validationSchema = Yup.object({
    name: Yup.string().required("Name is required"),
    url: Yup.string().url("Invalid URL format").required("URL is required"),
    headers: Yup.string()
      .required("Headers are required")
      .test("is-valid-json", "Headers must be valid JSON", (value) => {
        if (!value) return false;
        try {
          const parsed = JSON.parse(value);
          return typeof parsed === "object" && parsed !== null;
        } catch {
          return false;
        }
      }),
    body: Yup.string()
      .required("Body is required")
      .test("is-valid-json", "Body must be valid JSON", (value) => {
        if (!value) return false;
        try {
          const parsed = JSON.parse(value);
          return typeof parsed === "object" && parsed !== null;
        } catch {
          return false;
        }
      }),
  });

  useEffect(() => {
    fetchThirdParties();
  }, [paginationModel]);

  const refreshThirdParties = () => {
    setTimeout(() => {
      fetchThirdParties();
    }, 300);
  };

  const fetchThirdParties = async () => {
    setLoading(true);
    try {
      const response = await getThirdParties({
        page: paginationModel.page,
        limit: paginationModel.pageSize,
      });

      if (response.status === 200 || response.status === 201) {
        // Handle response structure: { totalItems, records }
        const responseData = response?.data?.data || response?.data;
        setThirdParties({
          totalItems:
            responseData?.totalItems || responseData?.records?.length || 0,
          records: responseData?.records || [],
        });
      } else {
        setThirdParties({ records: [], totalItems: 0 });
        toast.error("Failed to fetch third parties");
      }
    } catch (error) {
      console.error("Error fetching third parties:", error);
      setThirdParties({ records: [], totalItems: 0 });
      toast.error(
        error?.response?.data?.message || "Failed to fetch third parties"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchThirdPartyById = async (thirdParty) => {
    if (!thirdParty?._id) {
      toast.error("Third party ID not found");
      return;
    }

    setFetchingData(true);
    try {
      const response = await getThirdPartyById(thirdParty._id);
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data;
        setFormData({
          name: data.name || "",
          url: data.url || "",
          headers: JSON.stringify(data.headers || {}, null, 2),
          body: JSON.stringify(data.body || {}, null, 2),
        });
      }
    } catch (error) {
      console.error("Error fetching third party by ID:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch third party details"
      );
      // Fallback to using the prop data if API call fails
      setFormData({
        name: thirdParty.name || "",
        url: thirdParty.url || "",
        headers: JSON.stringify(thirdParty.headers || {}, null, 2),
        body: JSON.stringify(thirdParty.body || {}, null, 2),
      });
    } finally {
      setFetchingData(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      url: "",
      headers: JSON.stringify(
        {
          Authorization: "Bearer <API_TOKEN>",
          "Content-Type": "application/json",
        },
        null,
        2
      ),
      body: JSON.stringify(
        {
          message: "hello from logicalCRM",
        },
        null,
        2
      ),
    });
    setErrors({});
  };

  const openAddModal = () => {
    setModalMode("add");
    setSelectedThirdParty(null);
    resetForm();
    setShowModal(true);
  };

  const openUpdateModal = async (thirdParty) => {
    setModalMode("update");
    setSelectedThirdParty(thirdParty);
    setShowModal(true);
    await fetchThirdPartyById(thirdParty);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedThirdParty(null);
    resetForm();
  };

  const openDeleteModal = (thirdParty) => {
    setSelectedThirdParty(thirdParty);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedThirdParty(null);
  };

  const handleChange = (field) => (e) => {
    const value = e.target ? e.target.value : e; // Handle both event and direct value
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await validationSchema.validate(formData, { abortEarly: false });
      setErrors({});

      // Parse JSON strings to objects
      let headers, body;
      try {
        headers = JSON.parse(formData.headers);
      } catch (error) {
        toast.error("Invalid JSON in headers field");
        setErrors((prev) => ({ ...prev, headers: "Invalid JSON format" }));
        setIsSubmitting(false);
        return;
      }

      try {
        body = JSON.parse(formData.body);
      } catch (error) {
        toast.error("Invalid JSON in body field");
        setErrors((prev) => ({ ...prev, body: "Invalid JSON format" }));
        setIsSubmitting(false);
        return;
      }

      // Prepare API payload
      const payload = {
        name: formData.name,
        url: formData.url,
        headers: headers,
        body: body,
      };

      // Call real API
      let response;
      if (modalMode === "add") {
        response = await createThirdParty(payload);
        toast.success(
          response?.data?.message ||
            "Third party integration created successfully"
        );
      } else {
        response = await updateThirdParty(selectedThirdParty._id, payload);
        toast.success(
          response?.data?.message ||
            "Third party integration updated successfully"
        );
      }

      closeModal();
      fetchThirdParties(); // Refresh the data
    } catch (error) {
      console.error("Error submitting form:", error);

      if (error.name === "ValidationError" || error.inner) {
        // Yup validation errors
        const newErrors = {};
        error.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });
        setErrors(newErrors);
        // Show first error as toast
        if (error.inner.length > 0) {
          toast.error(error.inner[0].message);
        }
      } else {
        // Handle API errors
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
          const errorMessage =
            apiErrors?.message ||
            apiErrors?.error ||
            (modalMode === "add"
              ? "Failed to add third party integration"
              : "Failed to update third party integration");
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
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedThirdParty) {
      toast.error("No third party selected");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await deleteThirdParty(
        selectedThirdParty._id || selectedThirdParty.id
      );

      if (
        response.status === 200 ||
        response.status === 201 ||
        response.status === 204
      ) {
        toast.success(
          response?.data?.message ||
            "Third party integration deleted successfully"
        );
        closeDeleteModal();
        fetchThirdParties(); // Refresh the data
      } else {
        toast.error("Failed to delete third party integration");
      }
    } catch (error) {
      console.error("Error deleting third party:", error);
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete third party integration"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date) => {
    return date ? dayjs(date).utc().format("ddd, MMM D, YYYY h:mm A") : "-";
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Name",
      "URL",
      "Authorization",
      "Content-Type",
      "Message",
      "Created At",
    ];
    const dataToExport = thirdParties?.records?.map((thirdParty, index) => ({
      serial: index + 1,
      name: thirdParty.name || "-",
      url: thirdParty.url || "-",
      authorization: thirdParty.headers?.Authorization || "-",
      contentType: thirdParty.headers?.["Content-Type"] || "-",
      message: thirdParty.body?.message || "-",
      createdAt: formatDate(thirdParty.createdAt || thirdParty.created_at),
    }));

    const fileName = `ThirdParty_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Third Party Report");
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        const thirdParty = params.row.records;
        return (
          <div className="flex items-center justify-center gap-1 mt-2">
            <button
              onClick={() => openUpdateModal(thirdParty)}
              className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
              title="Edit Third Party"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => openDeleteModal(thirdParty)}
              className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
              title="Delete Third Party"
            >
              <Trash className="w-4 h-4" />
            </button>
          </div>
        );
      },
      minWidth: 120,
      filterable: false,
    },
    {
      headerName: "Name",
      field: "name",
      flex: 1,
      pinnable: true,
      minWidth: 180,
    },
    {
      headerName: "URL",
      field: "url",
      flex: 1,
      minWidth: 250,
      renderCell: (params) => (
        <a
          href="#"
          onClick={(e) => handleUrlClick(e, params?.row?.records)}
          className="text-primary hover:underline cursor-pointer"
        >
          {params?.row?.records?.url}
        </a>
      ),
    },
    {
      headerName: "Is Deleted",
      field: "isDeleted",
      flex: 1,
      minWidth: 150,
      renderCell: (params) => (
        <span
          className={`px-2 py-1 rounded text-xs font-medium ${
            params?.row?.records?.isDeleted
              ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
              : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
          }`}
        >
          {params?.row?.records?.isDeleted ? "Yes" : "No"}
        </span>
      ),
    },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize, page: 1 });
  };

  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };

  const handleUrlClick = async (e, thirdParty) => {
    e.preventDefault();
    if (!thirdParty?._id) {
      toast.error("Third party ID not found");
      return;
    }

    try {
      const response = await getThirdPartyById(thirdParty._id);
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data;
        console.log("Third Party Details:", data);
        toast.success("Third party details fetched successfully");
        // You can open a modal here to show the details or do something else with the data
      }
    } catch (error) {
      console.error("Error fetching third party by ID:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch third party details"
      );
    }
  };

  const listings = thirdParties?.records?.filter((record) => {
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
        title={
          <span className="flex items-center gap-2">
            <Link2 className="w-6 h-6" /> Third Party Integrations
          </span>
        }
        onClick={openAddModal}
        buttonTitle="Add New"
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={refreshThirdParties}
      />
      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter =
              (paginationModel.page - 1) * paginationModel.pageSize + index + 1;
            const { name, url, isDeleted } = record;
            return {
              records: record,
              counter,
              name,
              url,
              isDeleted,
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={thirdParties?.totalItems}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="server"
          disableColumnMenu="No"
        />
      </div>

      {/* Add/Update Third Party Modal */}
      {showModal && (
        <Modal
          open={!showModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeModal}
          handleModalSubmit={handleCreateOrUpdate}
          isLoading={isSubmitting || fetchingData}
          modalType={modalMode === "add" ? "create" : "edit"}
          saveButtonText={
            modalMode === "add" ? "Add Third Party" : "Update Third Party"
          }
          className="max-w-2xl"
          title={
            modalMode === "add" ? (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Add Third Party Integration
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Update Third Party Integration
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <FormTextInput
                label="Name"
                name="name"
                value={formData.name}
                onChange={handleChange("name")}
                errors={errors}
                placeholder="Enter third party name (e.g., ReplySystemw)"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <FormTextInput
                label="URL"
                name="url"
                type="url"
                value={formData.url}
                onChange={handleChange("url")}
                errors={errors}
                placeholder="Enter URL (e.g., https://reply.example.com)"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <JsonFormatter
                label="Headers"
                name="headers"
                value={formData.headers}
                onChange={handleChange("headers")}
                errors={errors}
                placeholder='Enter JSON value, e.g., {"Authorization": "Bearer <API_TOKEN>", "Content-Type": "application/json"}'
                required
                rows={6}
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <JsonFormatter
                label="Body"
                name="body"
                value={formData.body}
                onChange={handleChange("body")}
                errors={errors}
                placeholder='Enter JSON value, e.g., {"message": "hello from logicalCRM"}'
                required
                rows={6}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Third Party Modal */}
      {showDeleteModal && selectedThirdParty && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Third Party"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the third party integration{" "}
            <span className="font-semibold">"{selectedThirdParty?.name}"</span>?
            This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
