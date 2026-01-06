import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { FileText, Trash, Eye } from "lucide-react";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import exportReport from "../../components/exportReport";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);

export default function SystemLog() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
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
  const [appliedFilterModel, setAppliedFilterModel] = React.useState({
    items: [],
  });
  const [columnVisibilityModel, setColumnVisibilityModel] = React.useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const cancelButtonRef = useRef(null);
  const [systemlogapifilter, setSystemlogapifilter] = useState([
    "open",
    "archived",
    "resolved",
  ]);
  const [statusCounts, setStatusCounts] = useState({
    open: 0,
    resolved: 0,
  });
  const [rateLimitError, setRateLimitError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Function to count statuses from lines in a single file
  const countStatusesForFile = (file) => {
    let openCount = 0;
    let resolvedCount = 0;

    if (file.lines && Array.isArray(file.lines)) {
      file.lines.forEach((line) => {
        try {
          // Skip empty lines
          if (!line || !line.trim()) {
            return;
          }
          // Parse the JSON string line
          const parsedLine = JSON.parse(line);
          const status = parsedLine?.status?.toLowerCase();

          if (status === "open") {
            openCount++;
          } else if (status === "resolved") {
            resolvedCount++;
          }
        } catch (parseError) {
          // Silently skip lines that can't be parsed
          // Only log in development mode
          if (process.env.NODE_ENV === "development") {
            console.warn(
              "Failed to parse line for status counting:",
              parseError.message
            );
          }
        }
      });
    }

    return {
      open: openCount,
      resolved: resolvedCount,
    };
  };

  // Function to count statuses from all lines in all files
  const countStatusesFromLines = (files) => {
    let openCount = 0;
    let resolvedCount = 0;

    files.forEach((file) => {
      const counts = countStatusesForFile(file);
      openCount += counts.open;
      resolvedCount += counts.resolved;
    });

    return {
      open: openCount,
      resolved: resolvedCount,
    };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get("/logs");

      if (response.status === 200 || response.status === 201) {
        // Check if response contains rate limit error
        if (
          response?.data?.error === true &&
          response?.data?.code === "AUTO_GLOBAL_RATE_BLOCK"
        ) {
          const errorMessage =
            response?.data?.message ||
            "Too many requests from this IP. Access has been temporarily blocked.";
          setRateLimitError(errorMessage);
          setData([]);
          setStatusCounts({ open: 0, resolved: 0 });
        } else {
          // API returns data.files, not data.records
          const files = response?.data?.data?.files || [];
          setData(files);

          // Count statuses from all lines in all files
          const counts = countStatusesFromLines(files);
          setStatusCounts(counts);
          // Clear rate limit error on successful response
          setRateLimitError(null);
        }
      } else {
        setData([]);
        setStatusCounts({ open: 0, resolved: 0 });
        toast.error("Failed to fetch data");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching data:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (
        err?.response?.status === 429 ||
        err?.response?.data?.code === "AUTO_GLOBAL_RATE_BLOCK"
      ) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests from this IP. Access has been temporarily blocked.";
        setRateLimitError(errorMessage);
        setData([]);
        setStatusCounts({ open: 0, resolved: 0 });
        toast.error(errorMessage);
      } else {
        toast.error(err?.response?.data?.message || "Failed to fetch data");
        setData([]);
        setStatusCounts({ open: 0, resolved: 0 });
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshData = () => {
    setTimeout(() => {
      fetchData();
    }, 300);
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.delete(`/logs/${selectedItem.name}`);

      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message || "Log file deleted successfully"
        );
        closeDeleteModal();
        refreshData();
      } else {
        toast.error(response?.data?.message || "Failed to delete log file");
      }
    } catch (err) {
      console.error("Error deleting log file:", err);
      toast.error(err?.response?.data?.message || "Failed to delete log file");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDeleteModal = (item) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const openViewModal = async (item) => {
    // Navigate to the new page instead of opening modal
    navigate(`/system-log/${encodeURIComponent(item.name)}`);
  };

  // Check if all log entries in the file are resolved
  const areAllEntriesResolved = (file) => {
    const fileCounts = countStatusesForFile(file);
    return fileCounts.open === 0;
  };

  const renderActions = (item) => {
    // Count statuses for this specific file
    const fileCounts = countStatusesForFile(item);

    // Delete button should be enabled only when status is resolved (open === 0)
    const isResolved = fileCounts.open === 0;

    // View button should be disabled when file size is 0 bytes
    const fileSize = item.size || 0;
    const isViewDisabled = fileSize === 0;

    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => openViewModal(item)}
          disabled={isViewDisabled}
          className={`p-1.5 rounded-md transition-colors duration-200 ${
            isViewDisabled
              ? "text-blue-300 cursor-not-allowed opacity-50 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-500"
              : "text-blue-600 cursor-pointer hover:text-white hover:bg-blue-600 dark:text-blue-400 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-900/30"
          }`}
          title={isViewDisabled ? "View (file is empty)" : "View"}
        >
          <Eye className="w-4 h-4" />
        </button>

        <button
          onClick={() => openDeleteModal(item)}
          disabled={!isResolved}
          className={`p-1.5 rounded-md transition-colors duration-200 ${
            isResolved
              ? "text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30"
              : "text-red-300 cursor-not-allowed opacity-50 bg-red-50 dark:bg-red-900/30 dark:text-red-500"
          }`}
          title={
            isResolved ? "Delete" : "Delete (only available for resolved logs)"
          }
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
      "Status",
      "Size",
      "Created At",
      "Modified At",
    ];
    const dataToExport = filteredListings?.map((item, index) => ({
      serial: index + 1,
      name: item.name || "-",
      status: item.status || "-",
      size: item.size ? `${item.size} bytes` : "0 bytes",
      createdAt: item.created
        ? dayjs.utc(item.created).format("ddd, MMM D, YYYY h:mm A")
        : "-",
      modifiedAt: item.modified
        ? dayjs.utc(item.modified).format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `SystemLog_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "System Log Report");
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
      headerName: "Status",
      field: "status",
      flex: 1,
      renderCell: (params) => {
        const file = params.row.records;

        // Count statuses for this specific file
        const fileCounts = countStatusesForFile(file);

        // Show only one button based on conditions:re
        // - If open > 0 → show open button
        // - If open === 0 → show resolved button
        const showOpen = fileCounts.open > 0;

        return (
          <div className="flex items-center gap-2 text-xs">
            {showOpen ? (
              <span className="text-blue-600 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-md px-2 py-1 text-xs font-medium dark:text-blue-400">
                open
                {/* :{fileCounts.open} */}
              </span>
            ) : (
              <span className="text-green-600 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-md px-2 py-1 text-xs font-medium dark:text-green-400">
                resolved
                {/* :{fileCounts.resolved} */}
              </span>
            )}
          </div>
        );
      },
    },
    { headerName: "Name", field: "name", flex: 1 },
    {
      headerName: "Size",
      field: "size",
      flex: 1,
      renderCell: (params) => {
        const size = params.row.records?.size;
        return size ? `${size} bytes` : "0 bytes";
      },
    },
    {
      headerName: "Created At",
      field: "createdAt",
      flex: 1,
      minWidth: 200,
      filterable: false,
      renderCell: (params) => {
        const rawDate = params?.row?.createdAt;
        if (rawDate) {
          return rawDate;
        }
        return "";
      },
    },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ pageSize: newPageSize, page: 1 });
    fetchData();
  };

  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
    fetchData();
  };

  const onSortModelChange = (model) => {
    setSortModel(model || []);
    fetchData();
  };

  const filterItemsBySearch = (items, searchTerm) => {
    if (!searchTerm || searchTerm.trim() === "") {
      return items;
    }

    const searchLower = searchTerm.toLowerCase().trim();
    return items.filter((item) => {
      const searchableFields = [item.name, item.status];
      return searchableFields.some((field) => {
        if (!field || field === "-") return false;
        return String(field).toLowerCase().includes(searchLower);
      });
    });
  };

  const listings = data || [];
  const filteredListings = filterItemsBySearch(listings, searchText);

  return (
    <div>
      <style>{`
        @keyframes progressBar {
          0% {
            left: -100%;
            width: 100%;
          }
          50% {
            left: 0%;
            width: 100%;
          }
          100% {
            left: 100%;
            width: 0%;
          }
        }
        .loading-progress-container {
          position: relative;
          overflow: hidden;
        }
        .loading-progress-bar {
          position: absolute;
          top: 0;
          left: -100%;
          height: 3px;
          background: linear-gradient(
            90deg,
            transparent,
            #3b82f6,
            #60a5fa,
            #3b82f6,
            transparent
          );
          animation: progressBar 1.5s ease-in-out infinite;
          z-index: 10;
        }
        .dark .loading-progress-bar {
          background: linear-gradient(
            90deg,
            transparent,
            #60a5fa,
            #93c5fd,
            #60a5fa,
            transparent
          );
        }
      `}</style>
      <Toaster />
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <FileText className="w-6 h-6" /> System Log
          </span>
        }
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={fetchData}
        isAllowed={false}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded relative">
        {rateLimitError &&
          (!filteredListings || filteredListings.length === 0) && (
            <div
              className="absolute inset-0 flex items-center justify-center z-10"
              style={{ minHeight: "400px" }}
            >
              <div className="text-center p-4">
                <div className="flex justify-center mb-2">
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
          systemlogapifilter={systemlogapifilter}
          columnDefs={columnDefs}
          items={filteredListings?.map((record, index) => {
            let counter = index + 1;
            return {
              records: record,
              counter,
              name: record.name || "-",
              status: record.status || "-",
              size: record.size || 0,
              createdAt: record.created
                ? dayjs.utc(record.created).format("ddd, MMM D, YYYY h:mm A")
                : record.modified
                ? dayjs.utc(record.modified).format("ddd, MMM D, YYYY h:mm A")
                : "-",
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          onSortModelChange={onSortModelChange}
          totalItems={filteredListings?.length || 0}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          pagination={filteredListings?.length > 0 ? undefined : "No"}
          filterMode="client"
          disableColumnMenu="No"
          appliedFilterModel={appliedFilterModel}
          columnVisibilityModel={columnVisibilityModel}
          onColumnVisibilityModelChange={setColumnVisibilityModel}
        />
      </div>

      {showDeleteModal && selectedItem && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete this item? This action cannot be
            undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
