import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import {
  Eye,
  XCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import PageHeader from "../../components/PageHeader";
import MUIDataTable from "../../components/DataTable/muigrid";
import exportReport from "../../components/exportReport";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);

export default function ViewLogDetails() {
  const { filename } = useParams();
  const navigate = useNavigate();
  const [logContent, setLogContent] = useState(null);
  const [logLines, setLogLines] = useState([]);
  const [selectedLineIndex, setSelectedLineIndex] = useState(null);
  const [loadingLogContent, setLoadingLogContent] = useState(false);
  const [logPagination, setLogPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalLines: 0,
    limit: 100,
  });
  const [updatingLineId, setUpdatingLineId] = useState(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalRateLimitError, setModalRateLimitError] = useState(null);
  const [data, setData] = useState(null);
  const cancelButtonRef = useRef(null);
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 100,
    page: 1,
  });
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    if (filename) {
      fetchLogContent(filename, 1, 100);
      fetchFileData();
      setPaginationModel({ pageSize: 100, page: 1 });
    }
  }, [filename]);

  useEffect(() => {
    // Sync pagination model with logPagination
    setPaginationModel({
      pageSize: logPagination.limit,
      page: logPagination.currentPage,
    });
  }, [logPagination.currentPage, logPagination.limit]);

  const fetchFileData = async () => {
    try {
      const response = await api.get("/logs");
      if (response.status === 200 || response.status === 201) {
        const files = response?.data?.data?.files || [];
        const file = files.find((f) => f.name === filename);
        if (file) {
          setData(file);
        }
      }
    } catch (err) {
      console.error("Error fetching file data:", err);
    }
  };

  const countStatusesForFile = (file) => {
    let openCount = 0;
    let resolvedCount = 0;

    if (file?.lines && Array.isArray(file.lines)) {
      file.lines.forEach((line) => {
        try {
          if (!line || !line.trim()) {
            return;
          }
          const parsedLine = JSON.parse(line);
          const status = parsedLine?.status?.toLowerCase();

          if (status === "open") {
            openCount++;
          } else if (status === "resolved") {
            resolvedCount++;
          }
        } catch (parseError) {
          // Silently skip lines that can't be parsed
        }
      });
    }

    return {
      open: openCount,
      resolved: resolvedCount,
    };
  };

  const areAllEntriesResolved = (file) => {
    if (!file) return false;
    const fileCounts = countStatusesForFile(file);
    return fileCounts.open === 0;
  };

  const fetchLogContent = async (
    filename,
    page = 1,
    limit = 100,
    showLoading = true
  ) => {
    if (showLoading) {
      setLoadingLogContent(true);
    }
    setModalRateLimitError(null);
    try {
      const response = await api.get(`/logs/${filename}`, {
        params: {
          page,
          limit,
        },
      });

      if (response.status === 200 || response.status === 201) {
        if (
          response?.data?.error === true &&
          response?.data?.code === "AUTO_GLOBAL_RATE_BLOCK"
        ) {
          const errorMessage =
            response?.data?.message ||
            "Too many requests from this IP. Access has been temporarily blocked.";
          setModalRateLimitError(errorMessage);
          setLogLines([]);
          setLogContent(null);
          setSelectedLineIndex(null);
          setLogPagination({
            currentPage: 1,
            totalPages: 1,
            totalLines: 0,
            limit: limit,
          });
        } else {
          const responseData = response?.data?.data || {};
          const lines = responseData.lines || [];

          setLogPagination({
            currentPage: responseData.currentPage || page,
            totalPages: responseData.totalPages || 1,
            totalLines: responseData.totalLines || 0,
            limit: limit,
          });

          if (lines.length > 0) {
            try {
              const parsedLines = lines.map((line, index) => {
                try {
                  if (!line || !line.trim()) {
                    return {
                      index: index + 1,
                      data: null,
                      raw: line,
                      error: "Empty line",
                    };
                  }
                  return {
                    index: index + 1,
                    data: JSON.parse(line),
                    raw: line,
                  };
                } catch (parseError) {
                  return {
                    index: index + 1,
                    data: null,
                    raw: line,
                    error: "Failed to parse",
                  };
                }
              });
              setLogLines(parsedLines);
              setLogContent(null);
              setSelectedLineIndex(null);
              setModalRateLimitError(null);
            } catch (parseError) {
              console.error("Error parsing log lines:", parseError);
              toast.error("Failed to parse log content");
              setLogLines([]);
            }
          } else {
            setLogContent(null);
            setLogLines([]);
            setSelectedLineIndex(null);
            setModalRateLimitError(null);
          }
        }
      } else {
        setModalRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching log content:", err);

      if (
        err?.response?.status === 429 ||
        err?.response?.data?.code === "AUTO_GLOBAL_RATE_BLOCK"
      ) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests from this IP. Access has been temporarily blocked.";
        setModalRateLimitError(errorMessage);
        setLogLines([]);
        setLogContent(null);
        setSelectedLineIndex(null);
        setLogPagination({
          currentPage: 1,
          totalPages: 1,
          totalLines: 0,
          limit: limit,
        });
        if (showLoading) {
          toast.error(errorMessage);
        }
      } else {
        if (showLoading) {
          toast.error(
            err?.response?.data?.message || "Failed to fetch log content"
          );
        }
        setModalRateLimitError(null);
      }
    } finally {
      if (showLoading) {
        setLoadingLogContent(false);
      }
    }
  };

  const viewLineDetail = (lineIndex) => {
    const line = logLines[lineIndex];
    if (line && line.data) {
      setLogContent(line.data);
      setSelectedLineIndex(lineIndex);
    }
  };

  const backToCardsView = () => {
    setLogContent(null);
    setSelectedLineIndex(null);
  };

  const handleLogPageChange = (newPage) => {
    if (filename && newPage >= 1 && newPage <= logPagination.totalPages) {
      setSelectedLineIndex(null);
      setLogContent(null);
      setUpdatingLineId(null);
      fetchLogContent(filename, newPage, logPagination.limit);
    }
  };

  const handleLogLimitChange = (newLimit) => {
    if (filename) {
      setSelectedLineIndex(null);
      setLogContent(null);
      setUpdatingLineId(null);
      setPaginationModel({ pageSize: newLimit, page: 1 });
      fetchLogContent(filename, 1, newLimit);
    }
  };

  const handlePageChange = (params) => {
    if (filename) {
      const newPage = params.page + 1;
      setSelectedLineIndex(null);
      setLogContent(null);
      setUpdatingLineId(null);
      setPaginationModel({ pageSize: params.pageSize, page: newPage });
      fetchLogContent(filename, newPage, params.pageSize);
    }
  };

  const handlePageSizeChange = (newPageSize) => {
    if (filename) {
      setSelectedLineIndex(null);
      setLogContent(null);
      setUpdatingLineId(null);
      setPaginationModel({ pageSize: newPageSize, page: 1 });
      fetchLogContent(filename, 1, newPageSize);
    }
  };

  const handleStatusChange = async (
    logId,
    newStatus,
    currentStatus,
    lineIndex
  ) => {
    if (!logId) {
      toast.error("Status ID not found");
      return;
    }
    setUpdatingLineId(logId);
    try {
      const response = await api.patch(`/logs/status/${logId}`, {
        status: newStatus,
      });
      if (response.status === 200 || response.status === 201) {
        setLogLines((prevLines) =>
          prevLines.map((prevLine) =>
            prevLine.data?.statusId === logId
              ? {
                  ...prevLine,
                  data: {
                    ...prevLine.data,
                    status: newStatus,
                  },
                }
              : prevLine
          )
        );

        setUpdatingLineId(null);

        toast.success(
          response?.data?.message || "Log status updated successfully"
        );

        if (filename) {
          fetchLogContent(
            filename,
            logPagination.currentPage,
            logPagination.limit,
            false
          ).catch((err) => {
            console.error("Error refreshing log content:", err);
            setLogLines((prevLines) =>
              prevLines.map((prevLine) =>
                prevLine.data?.statusId === logId
                  ? {
                      ...prevLine,
                      data: {
                        ...prevLine.data,
                        status: currentStatus,
                      },
                    }
                  : prevLine
              )
            );
          });
        }
        fetchFileData();
      } else {
        toast.error(response?.data?.message || "Failed to update log status");
        setUpdatingLineId(null);
      }
    } catch (err) {
      console.error("Error updating log status:", err);
      toast.error(
        err?.response?.data?.message || "Failed to update log status"
      );
      setUpdatingLineId(null);
    }
  };

  const openClearModal = () => {
    setShowClearModal(true);
  };

  const closeClearModal = () => {
    setShowClearModal(false);
  };

  const handleClear = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.post(`/logs/${filename}/clear`);

      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message || "Log file cleared successfully"
        );
        closeClearModal();
        navigate("/system-log");
      } else {
        toast.error(response?.data?.message || "Failed to clear log file");
      }
    } catch (err) {
      console.error("Error clearing log file:", err);
      toast.error(err?.response?.data?.message || "Failed to clear log file");
    } finally {
      setIsSubmitting(false);
    }
  };

  const allEntriesResolved = data ? areAllEntriesResolved(data) : false;

  const handleBack = () => navigate("/system-log");

  const ClearLogFileButton = () => {
    if (selectedLineIndex !== null) return null;

    return (
      <button
        onClick={openClearModal}
        disabled={!allEntriesResolved || loadingLogContent}
        className="py-2 px-3 sm:py-1.5 sm:px-4 lg:py-2 lg:px-4 cursor-pointer text-xs sm:text-sm lg:text-base rounded-md bg-red-600 hover:bg-red-700 text-white font-medium shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2 h-[36px] sm:h-[32px] lg:h-[36px] disabled:opacity-50 disabled:cursor-not-allowed"
        title={
          !allEntriesResolved
            ? "Clear Log File (only available when all entries are resolved)"
            : undefined
        }
      >
        <XCircle className="w-4 h-4" />
        <span className="truncate">Clear Log File</span>
      </button>
    );
  };

  const columnDefs = [
    {
      headerName: "#",
      field: "counter",
      width: 50,
      filterable: false,
    },
    {
      headerName: "Actions",
      field: "actions",
      width: 120,
      filterable: false,
      sortable: false,
      renderCell: (params) => {
        const line = params.row.records;
        if (!line?.data) return null;

        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => viewLineDetail(params.row.counter - 1)}
              className="p-1.5 rounded-md transition-colors duration-200 text-blue-600 cursor-pointer hover:text-white hover:bg-blue-600 dark:text-blue-400 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-900/30"
              title="View"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        );
      },
    },
    {
      headerName: "Level",
      field: "level",
      flex: 1,
      minWidth: 100,
      renderCell: (params) => {
        const level = params.row.records?.data?.level;
        if (!level) return null;
        return (
          <span
            className={`text-xs font-medium px-2 py-1 rounded ${
              level === "error"
                ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                : level === "warning" || level === "warn"
                ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
            }`}
          >
            {level}
          </span>
        );
      },
    },
    {
      headerName: "Status",
      field: "status",
      flex: 1,
      minWidth: 120,
      renderCell: (params) => {
        const line = params.row.records;
        const isUpdating = line?.data?.statusId === updatingLineId;
        if (!line?.data) return null;

        return (
          <select
            value={line.data?.status || "open"}
            disabled={isUpdating}
            onChange={(e) => {
              const newStatus = e.target.value;
              const currentStatus = line.data?.status || "open";
              if (newStatus !== currentStatus) {
                handleStatusChange(
                  line.data?.statusId,
                  newStatus,
                  currentStatus,
                  params.row.counter - 1
                );
              }
            }}
            className={`text-xs font-medium px-2 py-1 rounded border focus:outline-none focus:ring-2 ${
              isUpdating ? "opacity-60 cursor-wait" : "cursor-pointer"
            } ${
              (line.data?.status || "open")?.toLowerCase() === "resolved"
                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800 focus:ring-green-500"
                : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800 focus:ring-blue-500"
            }`}
          >
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>
        );
      },
    },
    {
      headerName: "Service",
      field: "service",
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        return params.row.records?.data?.service || "-";
      },
    },
    {
      headerName: "Message",
      field: "message",
      flex: 2,
      minWidth: 200,
      renderCell: (params) => {
        const message =
          params.row.records?.data?.message || params.row.records?.error || "";
        return (
          <div className="truncate" title={message}>
            {message.substring(0, 80)}
            {message.length > 80 ? "..." : ""}
          </div>
        );
      },
    },
    {
      headerName: "Timestamp",
      field: "timestamp",
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        return params.row.records?.data?.timestamp || "-";
      },
    },
  ];

  const tableData = logLines.map((line, index) => ({
    counter: index + 1,
    records: line,
    lineNumber: line.index,
    level: line.data?.level || "-",
    status: line.data?.status || "open",
    service: line.data?.service || "-",
    message: line.data?.message || line.error || "-",
    timestamp: line.data?.timestamp || "-",
  }));

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Line",
      "Level",
      "Status",
      "Service",
      "Message",
      "Timestamp",
    ];
    const dataToExport = tableData?.map((item, index) => ({
      serial: index + 1,
      line: item.lineNumber || "-",
      level: item.records?.data?.level || "-",
      status: item.records?.data?.status || "open",
      service: item.records?.data?.service || "-",
      message: item.records?.data?.message || item.records?.error || "-",
      timestamp: item.records?.data?.timestamp || "-",
    }));

    const fileName = `LogDetails_${filename}_${dayjs()
      .utc()
      .format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Log Details Report");
  };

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
        .row-loading-progress-container {
          position: relative;
          overflow: hidden;
        }
        .row-loading-progress-container::before {
          content: "";
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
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
          pointer-events: none;
        }
        .dark .row-loading-progress-container::before {
          background: linear-gradient(
            90deg,
            transparent,
            #60a5fa,
            #93c5fd,
            #60a5fa,
            transparent
          );
        }
        /* Target MUI DataGrid rows specifically - only show progress bar on rows that are updating status */
        .MuiDataGrid-row.row-loading-progress-container {
          position: relative;
          overflow: visible;
        }
        .MuiDataGrid-row.row-loading-progress-container::before {
          content: "";
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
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
          pointer-events: none;
        }
        .dark .MuiDataGrid-row.row-loading-progress-container::before {
          background: linear-gradient(
            90deg,
            transparent,
            #60a5fa,
            #93c5fd,
            #60a5fa,
            transparent
          );
        }
        .row-loading-progress-bar {
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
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
        .dark .row-loading-progress-bar {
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
        onClick={selectedLineIndex !== null ? backToCardsView : handleBack}
        buttonTitle={selectedLineIndex !== null ? "Back" : "Back"}
        addIcon="back"
        title={
          <span className="flex items-center gap-2">
            <Eye className="w-6 h-6" /> View Log Details - {filename}
          </span>
        }
        handleRefresh={() =>
          fetchLogContent(
            filename,
            logPagination.currentPage,
            logPagination.limit
          )
        }
        isAllowed={true}
        exportButton={{ enabled: true, onClick: customExportData }}
        showRefresh={true}
      />

      <div className="">
        <div className="space-y-3 my-3">
          {/* Content */}
          {selectedLineIndex !== null && logContent && !loadingLogContent ? (
            /* Detail View */
            <div className=" min-h-[400px]">
              <div className="bg-white my-3 p-4 border space-y-3 border-gray-200 dark:border-gray-700 rounded relative">
                {/* Basic Information Card */}
                <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
                  <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                    Basic Information
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {logContent?.dbName != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Database Name
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.dbName || "N/A"}
                        </div>
                      </div>
                    )}

                    {logContent?.level != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Level
                        </label>
                        <div
                          className={`px-3 py-2 border rounded-lg text-sm ${
                            logContent.level === "error"
                              ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
                              : logContent.level === "warning" ||
                                logContent.level === "warn"
                              ? "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200"
                              : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {logContent.level}
                        </div>
                      </div>
                    )}

                    {logContent?.status != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Status
                        </label>
                        <div>
                          {(() => {
                            const status =
                              logContent?.status?.toLowerCase() || "";
                            const getStatusColor = (status) => {
                              switch (status) {
                                case "open":
                                  return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800";
                                case "resolved":
                                  return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800";
                                case "archived":
                                  return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600";
                                default:
                                  return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600";
                              }
                            };
                            return (
                              <span
                                className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium border ${getStatusColor(
                                  status
                                )}`}
                              >
                                {logContent?.status
                                  ? logContent.status.charAt(0).toUpperCase() +
                                    logContent.status.slice(1)
                                  : "N/A"}
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {logContent?.service != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Service
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.service}
                        </div>
                      </div>
                    )}

                    {logContent?.method != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Method
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.method}
                        </div>
                      </div>
                    )}

                    {logContent?.statusCode != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Status Code
                        </label>
                        <div
                          className={`px-3 py-2 border rounded-lg text-sm ${
                            logContent.statusCode >= 200 &&
                            logContent.statusCode < 300
                              ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200"
                              : logContent.statusCode >= 300 &&
                                logContent.statusCode < 400
                              ? "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200"
                              : logContent.statusCode >= 400
                              ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
                              : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {logContent.statusCode}
                        </div>
                      </div>
                    )}

                    {logContent?.responseTime != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Response Time (ms)
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.responseTime}
                        </div>
                      </div>
                    )}

                    {logContent?.responseTimeSeconds != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Response Time (s)
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.responseTimeSeconds}
                        </div>
                      </div>
                    )}

                    {logContent?.statusId != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Status ID
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.statusId}
                        </div>
                      </div>
                    )}

                    {logContent?.url != null && (
                      <div className="md:col-span-3">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          URL
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200 break-all">
                          {logContent.url}
                        </div>
                      </div>
                    )}

                    {logContent?.ip != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          IP Address
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.ip}
                        </div>
                      </div>
                    )}

                    {logContent?.timestamp != null && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Timestamp
                        </label>
                        <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                          {logContent.timestamp}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Request Details Card */}
                {(logContent?.body ||
                  (logContent?.params &&
                    logContent.params != null &&
                    typeof logContent.params === "object" &&
                    Object.keys(logContent.params).length > 0) ||
                  (logContent?.query &&
                    logContent.query != null &&
                    typeof logContent.query === "object" &&
                    Object.keys(logContent.query).length > 0)) && (
                  <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
                    <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                      Request Details
                    </h4>
                    <div className="space-y-4">
                      {logContent?.body != null && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Body
                          </label>
                          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                            {logContent?.body?.filters != null && (
                              <div className="mb-3">
                                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                                  Filters:
                                </span>
                                <pre className="text-xs mt-1 text-gray-800 dark:text-gray-200 overflow-x-auto">
                                  {JSON.stringify(
                                    logContent.body.filters,
                                    null,
                                    2
                                  )}
                                </pre>
                              </div>
                            )}
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              {logContent?.body?.page != null && (
                                <div>
                                  <span className="font-medium text-gray-600 dark:text-gray-400">
                                    Page:
                                  </span>{" "}
                                  <span className="text-gray-800 dark:text-gray-200">
                                    {logContent.body.page}
                                  </span>
                                </div>
                              )}
                              {logContent?.body?.size != null && (
                                <div>
                                  <span className="font-medium text-gray-600 dark:text-gray-400">
                                    Size:
                                  </span>{" "}
                                  <span className="text-gray-800 dark:text-gray-200">
                                    {logContent.body.size}
                                  </span>
                                </div>
                              )}
                              {logContent?.body?.sort_by != null && (
                                <div>
                                  <span className="font-medium text-gray-600 dark:text-gray-400">
                                    Sort By:
                                  </span>{" "}
                                  <span className="text-gray-800 dark:text-gray-200">
                                    {logContent.body.sort_by}
                                  </span>
                                </div>
                              )}
                              {logContent?.body?.sort_field != null && (
                                <div>
                                  <span className="font-medium text-gray-600 dark:text-gray-400">
                                    Sort Field:
                                  </span>{" "}
                                  <span className="text-gray-800 dark:text-gray-200">
                                    {logContent.body.sort_field}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {logContent?.params != null &&
                        typeof logContent.params === "object" &&
                        Object.keys(logContent.params).length > 0 && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Params
                            </label>
                            <pre className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-800 dark:text-gray-200 overflow-x-auto">
                              {JSON.stringify(logContent.params, null, 2)}
                            </pre>
                          </div>
                        )}

                      {logContent?.query != null &&
                        typeof logContent.query === "object" &&
                        Object.keys(logContent.query).length > 0 && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Query
                            </label>
                            <pre className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-800 dark:text-gray-200 overflow-x-auto">
                              {JSON.stringify(logContent.query, null, 2)}
                            </pre>
                          </div>
                        )}
                    </div>
                  </div>
                )}

                {/* User Information Card */}
                {(logContent?.userId != null ||
                  logContent?.merchantId != null ||
                  logContent?.userAgent != null) && (
                  <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
                    <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                      User Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {logContent?.userId != null && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            User ID
                          </label>
                          <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200 break-all">
                            {logContent.userId || "N/A"}
                          </div>
                        </div>
                      )}

                      {logContent?.merchantId != null && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Merchant ID
                          </label>
                          <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200 break-all">
                            {logContent.merchantId || "N/A"}
                          </div>
                        </div>
                      )}

                      {logContent?.userAgent != null && (
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            User Agent
                          </label>
                          <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200 break-all">
                            {logContent.userAgent}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Error Details Card */}
                {(logContent?.message != null ||
                  logContent?.error != null ||
                  logContent?.stack != null) && (
                  <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-sm bg-white dark:bg-gray-800">
                    <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                      Error Details
                    </h4>
                    <div className="space-y-3">
                      {logContent?.message != null && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Message
                          </label>
                          <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200">
                            {logContent.message}
                          </div>
                        </div>
                      )}

                      {logContent?.error != null && (
                        <div>
                          <label className="block text-sm font-medium text-red-700 dark:text-red-300 mb-1">
                            Error
                          </label>
                          <div className="px-3 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
                            {logContent.error}
                          </div>
                        </div>
                      )}

                      {logContent?.stack != null && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Stack Trace
                          </label>
                          <div className="px-3 py-2 bg-gray-900 dark:bg-gray-950 border border-gray-700 dark:border-gray-600 rounded-lg text-xs text-gray-100 dark:text-gray-300 font-mono whitespace-pre-wrap break-words max-h-70 overflow-y-auto">
                            {logContent.stack}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : !modalRateLimitError ? (
            /* Table View */
            <div className="border border-gray-200 dark:border-gray-700 rounded-sm bg-white dark:bg-gray-800">
              <MUIDataTable
                columnDefs={columnDefs}
                items={tableData}
                onPaginationModelChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                totalItems={logPagination.totalLines}
                paginationModel={paginationModel}
                isLoading={loadingLogContent}
                searchable="Yes"
                searchText={searchText}
                setSearchText={setSearchText}
                paginationMode="server"
                filterMode="client"
                disableColumnMenu="No"
                AfterSearch={ClearLogFileButton}
                getRowClass={(params) => {
                  // Only apply loading class if row has data and is being updated
                  if (!params.row.records?.data?.statusId) return "";
                  const line = params.row.records;
                  const isUpdating =
                    line?.data?.statusId === updatingLineId &&
                    updatingLineId !== null;
                  return isUpdating ? "row-loading-progress-container" : "";
                }}
              />
            </div>
          ) : modalRateLimitError ? (
            /* Rate Limit Error Display */
            <div className="border border-gray-200 dark:border-gray-700 rounded-sm bg-white dark:bg-gray-800">
              <div className="flex flex-col items-center justify-center py-8 h-[calc(100vh-200px)]">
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
                  <p className="text-base font-medium text-yellow-700 dark:text-yellow-300">
                    {modalRateLimitError}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-gray-200 dark:border-gray-700 rounded-sm bg-white dark:bg-gray-800">
              <div className="flex flex-col items-center justify-center py-8 h-[calc(100vh-200px)]">
                <div className="text-gray-500 dark:text-gray-400 mb-4">
                  No log content available for this page
                </div>
                {logPagination.totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        handleLogPageChange(logPagination.currentPage - 1)
                      }
                      disabled={
                        loadingLogContent || logPagination.currentPage === 1
                      }
                      className="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Page {logPagination.currentPage} of{" "}
                      {logPagination.totalPages}
                    </span>
                    <button
                      onClick={() =>
                        handleLogPageChange(logPagination.currentPage + 1)
                      }
                      disabled={
                        loadingLogContent ||
                        logPagination.currentPage >= logPagination.totalPages
                      }
                      className="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Clear Modal */}
      {showClearModal && (
        <Modal
          open={!showClearModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeClearModal}
          handleModalSubmit={handleClear}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Clear Log File"
          className="max-w-md"
          title={
            <span className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" /> Clear Log File
            </span>
          }
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to clear the log file{" "}
            <span className="font-semibold">"{filename}"</span>? This action
            will remove all log entries from this file and cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
