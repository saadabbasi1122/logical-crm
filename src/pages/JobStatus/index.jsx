import React, { useEffect, useState, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { AlignJustify, Edit, Trash, MoreVertical } from "lucide-react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import { getSystemJobStatusDrd } from "../../services/systemJobStatus";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import AddUpdateJobStatusModal from "./AddUpdateJobStatusModal";
import AddUpdateEmailSMSModal from "./AddUpdateEmailSMSModal";
import exportReport from "../../components/exportReport";
import Popper from "@mui/material/Popper";
export default function JobCategory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAddUpdateModal, setShowAddUpdateModal] = useState(false);
  const [showEmailSMSModal, setShowEmailSMSModal] = useState(false);
  const [emailSMSType, setEmailSMSType] = useState("email"); // "email" or "sms"
  const [systemJobStaDrd, setSystemJobStaDrd] = useState([]);
  const [modalMode, setModalMode] = useState("add"); // "add" or "update"
  const [rateLimitError, setRateLimitError] = useState(null);
  const [smsTemplates, setSmsTemplates] = useState([]);
  const [emailTemplates, setEmailTemplates] = useState([]);
  const [deleteError, setDeleteError] = useState(null);
  const cancelButtonRef = useRef(null);
  const getListings = async () => {
    setLoading(true);
    try { 
      const response = await api.post("job_helpers/job_status/get_all");
      if (response.status === 200 || response.status === 201) {
        setRecords(response?.data?.data);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setRecords([]);
        toast.error("Failed to fetch job status");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching job status:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords([]);
        toast.error(errorMessage);
      } else {
        toast.error(
          err?.response?.data?.message || "Failed to fetch job status"
        );
        setRecords([]);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSystemJobStatusDrd = async () => {
    setLoading(true);
    try {
      const res = await getSystemJobStatusDrd();
      if (res.status === 200 || res.status === 201) {
        setSystemJobStaDrd(res?.data?.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch SMS templates once on component mount
  const fetchSmsTemplates = async () => {
    try {
      const response = await api.post("job_helpers/sms_template/getAll", {});
      if (response.status === 200 || response.status === 201) {
        const templateData = response?.data?.data ||
          response?.data || { records: [] };
        const templates = templateData.records || templateData || [];
        // Ensure templates is always an array
        setSmsTemplates(Array.isArray(templates) ? templates : []);
      } else {
        setSmsTemplates([]);
        toast.error("Failed to fetch SMS templates");
      }
    } catch (error) {
      console.error("Error fetching SMS templates:", error);
      // Always set to empty array on error
      setSmsTemplates([]);
      // Only show toast for non-403 errors (403 might be permission issue)
      if (error?.response?.status !== 403) {
        toast.error(
          error?.response?.data?.message || "Failed to fetch SMS templates"
        );
      }
    }
  };

  // Fetch Email templates once on component mount
  const fetchEmailTemplates = async () => {
    try {
      const response = await api.post("job_helpers/email_template/getAll", {});
      if (response.status === 200 || response.status === 201) {
        const templateData = response?.data?.data ||
          response?.data || { records: [] };
        const templates = templateData.records || templateData || [];
        // Ensure templates is always an array
        setEmailTemplates(Array.isArray(templates) ? templates : []);
      } else {
        setEmailTemplates([]);
        toast.error("Failed to fetch Email templates");
      }
    } catch (error) {
      console.error("Error fetching Email templates:", error);
      // Always set to empty array on error
      setEmailTemplates([]);
      // Only show toast for non-403 errors (403 might be permission issue)
      if (error?.response?.status !== 403) {
        toast.error(
          error?.response?.data?.message || "Failed to fetch Email templates"
        );
      }
    }
  };
  // Helper function to refresh data with a slight delay
  const refreshListing = () => {
    setTimeout(() => {
      getListings();
    }, 300);
  };

  // Refresh handler that calls all three APIs
  const handleRefresh = () => {
    getListings(); // Get all job status
    fetchSmsTemplates(); // Fetch SMS mapping list
    fetchEmailTemplates(); // Fetch Email mapping list
  };

  useEffect(() => {
    getListings();
    fetchSystemJobStatusDrd();
    fetchSmsTemplates(); // Fetch SMS templates once on mount
    fetchEmailTemplates(); // Fetch Email templates once on mount
  }, []);

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!editingRecord || !editingRecord._id) {
      toast.error("No job status is selected");
      return;
    }

    setIsSubmitting(true);
    setDeleteError(null); // Clear any previous errors
    try {
      const response = await api.delete(
        `job_helpers/job_status/delete/${editingRecord._id}`
      );

      if (response?.data?.message) {
        toast.success(
          response.data.message || "Job Status deleted successfully"
        );
      } else {
        toast.success("Job status deleted successfully");
      }

      closeDeleteModal();
      refreshListing();
    } catch (err) {
      console.error("Error deleting job status:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to delete job status";
      setDeleteError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalSuccess = () => {
    refreshListing();
  };

  // Modal handlers
  const openAddModal = () => {
    if (showDeleteModal) closeDeleteModal();
    if (showEmailSMSModal) closeEmailSMSModal();
    setModalMode("add");
    setEditingRecord(null);
    setShowAddUpdateModal(true);
  };

  const openUpdateModal = async (record) => {
    if (showDeleteModal) closeDeleteModal();
    if (showEmailSMSModal) closeEmailSMSModal();
    try {
      setLoading(true);
      const response = await api.get(
        `job_helpers/job_status/get/${record._id}`
      );
      if (response.status === 200 || response.status === 201) {
        const jobStatus = response?.data?.data;
        setEditingRecord(jobStatus);
        setModalMode("update");
        setShowAddUpdateModal(true);
      } else {
        toast.error("Failed to load data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("An error occurred while fetching data.");
    }
    setLoading(false);
  };

  const closeAddUpdateModal = () => {
    setShowAddUpdateModal(false);
    setEditingRecord(null);
  };

  const openDeleteModal = (data) => {
    if (showAddUpdateModal) closeAddUpdateModal();
    if (showEmailSMSModal) closeEmailSMSModal();

    setEditingRecord(data);
    setDeleteError(null); // Clear any previous errors when opening modal
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteError(null); // Clear error when closing modal
  };

  const openEmailSMSModal = (record, type) => {
    if (showAddUpdateModal) closeAddUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setEditingRecord(record);
    setEmailSMSType(type);
    setShowEmailSMSModal(true);
  };

  const closeEmailSMSModal = () => {
    setShowEmailSMSModal(false);
    setEditingRecord(null);
  };

  const renderActions = (record) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [anchorEl, setAnchorEl] = React.useState(null);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const buttonRef = React.useRef(null);

    const open = Boolean(anchorEl);

    // toggle dropdown
    const toggleDropdown = (e) => {
      e.stopPropagation();
      const newAnchor = open ? null : e.currentTarget;
      setAnchorEl(newAnchor);
    };

    // close on outside click
    // eslint-disable-next-line react-hooks/rules-of-hooks
    React.useEffect(() => {
      const handleClickOutside = (event) => {
        if (buttonRef.current && buttonRef.current.contains(event.target))
          return;
        if (anchorEl && !anchorEl.contains(event.target)) {
          setAnchorEl(null);
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }, [anchorEl]);

    const handleOptionClick = (option) => {
      setAnchorEl(null);
      if (option === "email assign") {
        openEmailSMSModal(record, "email");
      } else if (option === "sms assign") {
        openEmailSMSModal(record, "sms");
      }
    };

    return (
      <div
        className="flex items-center justify-start gap-2 mt-2 relative"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => openUpdateModal(record)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Job Status"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(record)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete Job Status"
        >
          <Trash className="w-4 h-4" />
        </button>
        <div className="relative">
          <button
            ref={buttonRef}
            type="button"
            onClick={toggleDropdown}
            className="p-1.5 text-gray-600 cursor-pointer hover:text-gray-900 hover:bg-gray-200 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-800 rounded-md transition-colors duration-200"
            title="More options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {/* Dropdown with Popper */}
          <Popper
            open={open}
            anchorEl={anchorEl}
            placement="bottom-end"
            modifiers={[
              {
                name: "offset",
                options: {
                  offset: [0, 5], // small vertical gap
                },
              },
            ]}
            style={{ zIndex: 9999 }}
          >
            <div
              className="w-48 rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-gray-200 dark:ring-gray-700"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="py-1">
                <button
                  onClick={() => handleOptionClick("email assign")}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Email Assign
                </button>
                <button
                  onClick={() => handleOptionClick("sms assign")}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  SMS Assign
                </button>
              </div>
            </div>
          </Popper>
        </div>
      </div>
    );
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Name",
      "Priority",
      "Profit Calculation Flag",
      "System Job Status",
      "Status",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((rec, index) => ({
      serial: index + 1,
      name: rec.name || "-",
      priority: rec.priority || "-",
      profitCalculationFlag: rec.profitCalculationFlag ? "Active" : "Inactive",
      systemJobStatus: rec.systemJobStatusId?.name || "N/A",
      active: rec?.active ? "Active" : "Inactive",
      createdAt: rec.createdAt
        ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: rec.updatedAt
        ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `JobStatus_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Job Status Report");
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return renderActions(params.row.records);
      },
      minWidth: 180,
      filterable: false,
      cellClassName: "overflow-visible",
      headerClassName: "overflow-visible",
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
    { headerName: "Priority", field: "priority", width: 80, pinnable: true },
    {
      headerName: "Profit Calculation Flag",
      field: "profitCalculationFlag",
      filterable: false,
      flex: 1,
      renderCell: (params) =>
        params?.row?.records?.profitCalculationFlag ? (
          <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
            Active
          </span>
        ) : (
          <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
            Inactive
          </span>
        ),
    },
    {
      headerName: "System Job Status",
      field: "systemJobStatusId",
      filterable: false,
      flex: 1,
      renderCell: (params) => (
        <div className="flex items-center">
          {params?.row?.records?.systemJobStatusId ? (
            <span className="px-2 py-1  rounded-full text-xs font-medium">
              {params?.row?.records?.systemJobStatusId?.name}
            </span>
          ) : (
            <span className="px-2 py-1 rounded-full text-xs font-medium">
              N/A
            </span>
          )}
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
  const listings = records?.jobStatuses?.filter((record) => {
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
        onClick={openAddModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <AlignJustify className="w-6 h-6" />
            Job Status
          </span>
        }
        handleRefresh={handleRefresh}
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
              priority,
              profitCalculationFlag,
              active,
              systemJobStatusId,
              createdAt,
              updatedAt,
            } = record;
            return {
              records: record,
              counter,
              name: name,
              priority: priority,
              profitCalculationFlag: profitCalculationFlag,
              active: active,
              systemJobStatusId: systemJobStatusId,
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
          totalItems={records?.totalCount}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>

      <AddUpdateJobStatusModal
        isOpen={showAddUpdateModal}
        onClose={closeAddUpdateModal}
        onSuccess={handleModalSuccess}
        jobStatus={editingRecord}
        mode={modalMode}
        systemJobStaDrd={systemJobStaDrd}
      />

      {/* Delete Job Category Modal */}
      {showDeleteModal && editingRecord && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Job Status"
          className="max-w-md"
          title="Confirm Delete"
        >
          {deleteError && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {deleteError}
            </div>
          )}
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the job status{" "}
            <span className="font-semibold">"{editingRecord?.name}"</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}

      {/* Email/SMS Assign Modal */}
      <AddUpdateEmailSMSModal
        isOpen={showEmailSMSModal}
        onClose={closeEmailSMSModal}
        onSuccess={handleModalSuccess}
        jobStatus={editingRecord}
        type={emailSMSType}
        smsTemplates={smsTemplates}
        emailTemplates={emailTemplates}
      />
    </div>
  );
}
