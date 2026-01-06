import React, { useEffect, useState, useMemo, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { Settings as SettingsIcon, Edit, Trash, Info } from "lucide-react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import { Tooltip } from "../../components/ui/tooltip";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import exportReport from "../../components/exportReport";
import AddUpdateSettingModal from "./AddUpdateSettingModal";
export default function Settings() {
  const [settings, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add" or "update"

  const cancelButtonRef = useRef(null);

  // Get all industries
  const getListing = async () => {
    setLoading(true);
    try {
      const response = await api.get("administration/settings");
      if (response.status === 200 || response.status === 201) {
        setRecords(response?.data?.data);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setRecords([]);
        toast.error("Failed to fetch Settings");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching Settings:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords([]);
        toast.error(errorMessage);
      } else {
        toast.error(err?.response?.data?.message || "Failed to fetch Settings");
        setRecords([]);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getListing();
  }, []);

  const handleSubmit = async (formData) => {
    setIsSubmitting(true);
    try {
      const response = await api.post("administration/settings", formData);
      if (response.status === 200 || response.status === 201) {
        toast.success(
          modalMode === "add"
            ? "Setting created successfully"
            : "Setting updated successfully"
        );
        closeModal();
        getListing();
      } else {
        toast.error(
          modalMode === "add"
            ? "Failed to create setting"
            : "Failed to update setting"
        );
      }
    } catch (err) {
      console.error(
        `Error ${modalMode === "add" ? "creating" : "updating"} setting:`,
        err
      );
      const apiErrors = err.response?.data;
      const defaultMessage =
        modalMode === "add"
          ? "Failed to create setting"
          : "Failed to update setting";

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
          toast.error(`${apiErrors.message}: ${errorMessages}`);
        } else {
          toast.error(errorMessages);
        }
      }
      // Handle status error with errors array
      else if (apiErrors?.status === "error" && apiErrors.errors) {
        const errorMessages = Array.isArray(apiErrors.errors)
          ? apiErrors.errors.join(", ")
          : apiErrors.errors;

        if (apiErrors.message) {
          toast.error(`${apiErrors.message}: ${errorMessages}`);
        } else {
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
          toast.error(`${apiErrors.message}: ${errorMessages}`);
        } else {
          toast.error(errorMessages);
        }
      }
      // Handle simple message or error string
      else {
        const errorMessage =
          apiErrors?.message || apiErrors?.error || defaultMessage;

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

  // Modal handlers
  const openNewModal = () => {
    if (showModal && modalMode === "update") closeModal();
    if (showDeleteModal) closeDeleteModal();
    setEditingRecord(null);
    setModalMode("add");
    setShowModal(true);
  };

  const openUpdateModal = async (record) => {
    if (showModal && modalMode === "add") closeModal();
    if (showDeleteModal) closeDeleteModal();

    if (!record || !record._id) {
      toast.error("Invalid setting selected");
      return;
    }

    try {
      setLoading(true);
      // Fetch latest setting data by key
      const response = await api.get(`administration/settings/${record.key}`);

      let settingData = null;

      // Handle different response structures
      if (response?.data?.data) {
        // If data is an array, get the first element (single setting by key)
        if (Array.isArray(response.data.data)) {
          settingData = response.data.data[0] || response.data.data;
        } else {
          // If data is an object, use it directly
          settingData = response.data.data;
        }
      } else if (response?.data) {
        settingData = response.data;
      }

      if (!settingData) {
        toast.error("Failed to fetch setting details");
        setLoading(false);
        return;
      }

      // Map the API response data to the form structure
      setEditingRecord({
        _id: settingData._id || record._id,
        key: settingData.key || record.key,
        value: settingData.value || "",
        isJson: settingData.isJson || false,
        encrypted: settingData.encrypted || false,
      });
      setModalMode("update");
      setShowModal(true);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching setting details:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch setting details"
      );
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingRecord(null);
  };

  // DataTable helpers
  const SettingMap = useMemo(() => {
    const map = {};
    if (Array.isArray(settings)) {
      settings.forEach((settings) => {
        if (settings && settings._id) {
          map[settings._id] = settings;
        }
      });
    }
    return map;
  }, [settings]);

  const openDeleteModal = (data) => {
    if (showModal) closeModal();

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
          title="Edit Setting"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(record)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete Setting"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Key",
      "Json",
      "Encrypted",
      "Value",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((rec, index) => ({
      serial: index + 1,
      key: rec.key || "-",
      isJson: rec.isJson ? "Yes" : "No",
      encrypted: rec.encrypted ? "Yes" : "No",
      value: rec.isJson ? JSON.stringify(rec.value) : String(rec.value || "-"),
      createdAt: rec.createdAt
        ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: rec.updatedAt
        ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `GlobalSettings_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Global Settings Report");
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!editingRecord || !editingRecord._id) {
      toast.error("No Setting selected");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.delete(`administration/settings`, {
        data: { key: editingRecord?.key },
      });
      if (response?.data?.message) {
        toast.success(response.data.message || "Setting deleted successfully");
        getListing();
      } else {
        toast.success("Setting deleted successfully");
      }

      closeDeleteModal();
    } catch (err) {
      console.error("Error deleting Setting:", err);
      toast.error(err?.response?.data?.message || "Failed to delete Setting");
    } finally {
      setIsSubmitting(false);
    }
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
    { headerName: "Key", field: "key", width: 250, pinnable: true },
    {
      headerName: "Json",
      field: "isJson",
      flex: 1,
      pinnable: true,
      type: "singleSelect",
      getOptionValue: (value) => value?.value,
      getOptionLabel: (value) => value.label,
      valueOptions: [
        { value: true, label: "Yes" },
        { value: false, label: "No" },
      ],
      renderCell: (params) => (
        <span
          className={`px-2 py-1 ${
            params?.row?.records?.isJson
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          } rounded-full text-xs font-medium`}
        >
          {params?.row?.records?.isJson ? "Yes" : "No"}
        </span>
      ),
    },
    {
      headerName: "Encrypted",
      field: "encrypted",
      flex: 1,
      type: "singleSelect",
      getOptionValue: (value) => value?.value,
      getOptionLabel: (value) => value.label,
      valueOptions: [
        { value: true, label: "Yes" },
        { value: false, label: "No" },
      ],
      renderCell: (params) =>
        params?.row?.records?.encrypted ? (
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
      headerName: "Value",
      field: "value",
      flex: 1,
      minWidth: 100,
      renderCell: (params) => (
        <div className="flex items-center gap-2 mt-2">
          <Tooltip
            content={
              <div className="min-w-[200px] max-h-[200px] overflow-auto bg-white dark:bg-gray-800 rounded-lg p-4">
                <pre className="text-xs font-mono text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
                  {params?.row?.records?.isJson
                    ? JSON.stringify(params?.row?.records?.value, null, 2)
                    : String(params?.row?.records?.value || "-")}
                </pre>
              </div>
            }
            position="bottom"
          >
            <Info
              className="w-5 h-5 text-gray-500 hover:text-primary cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                const valueToCopy = params?.row?.records?.isJson
                  ? JSON.stringify(params?.row?.records?.value, null, 2)
                  : String(params?.row?.records?.value || "-");
                navigator.clipboard.writeText(valueToCopy);
                toast.success("Value copied to clipboard!");
              }}
            />
          </Tooltip>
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
  const listings = settings?.filter((record) => {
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
        onClick={openNewModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <SettingsIcon className="w-6 h-6" /> Settings
          </span>
        }
        handleRefresh={getListing}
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
            const { isJson, key, encrypted, value, createdAt, updatedAt } =
              record;
            return {
              records: record,
              counter,
              key: key,
              isJson: isJson,
              encrypted: encrypted,
              value: value,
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
          totalItems={settings?.totalCount}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>
      <AddUpdateSettingModal
        isOpen={showModal}
        onClose={closeModal}
        onSuccess={handleSubmit}
        settingRecord={editingRecord}
        mode={modalMode}
        isLoading={isSubmitting}
      />
      {showDeleteModal && editingRecord && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Setting"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the Setting
            <span className="font-semibold">"{editingRecord.key}"</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
