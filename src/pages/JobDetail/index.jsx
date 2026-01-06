import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/api";
import toast from "react-hot-toast";
import { Edit, Trash } from "lucide-react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import { FileText } from "lucide-react";
import Modal from "../../components/ui/Modal";
import exportReport from "../../components/exportReport";

export default function JobDetail() {
  const navigate = useNavigate();
  const [jobs, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [sortModel, setSortModel] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [queryOptions, setQueryOptions] = React.useState({
    groupOp: "AND",
    rules: [],
  });
  const [appliedFilterModel, setAppliedFilterModel] = React.useState({
    items: [],
  });
  const [columnVisibilityModel, setColumnVisibilityModel] = React.useState({
    first_name: false,
    last_name: false,
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cancelButtonRef = useRef(null);

  // Get all job details
  const getListing = async (payload = {}) => {
    setLoading(true);
    try {
      const base = {
        page: paginationModel.page || 1,
        size: paginationModel.pageSize || 50,
      };
      if (Array.isArray(sortModel) && sortModel.length > 0) {
        base.sort_field = sortModel[0]?.field;
        base.sort_by = sortModel[0]?.sort || "asc";
      }
      if (
        payload.filters !== undefined &&
        payload.filters !== null &&
        (!payload.filters.rules || payload.filters.rules.length === 0)
      ) {
        // Explicitly no filters
      } else if (
        payload.filters &&
        payload.filters.rules &&
        payload.filters.rules.length > 0
      ) {
        base.filters = payload.filters;
      } else if (queryOptions?.rules?.length > 0) {
        base.filters = {
          groupOp: queryOptions.groupOp || "AND",
          rules: queryOptions.rules,
        };
      }
      // Call lead/report API to get all leads
      const response = await api.post("lead/report", { ...base, ...payload });
      if (response.status === 200 || response.status === 201) {
        setRecords(response?.data?.data);
        setRateLimitError(null);
      } else {
        setRecords([]);
        toast.error("Failed to fetch Job Details");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching Job Details:", err);
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords([]);
        toast.error(errorMessage);
      } else {
        toast.error(
          err?.response?.data?.message || "Failed to fetch Job Details"
        );
        setRecords([]);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };
  const handleRefresh = () => {
    const base = {
      page: paginationModel.page || 1,
      size: paginationModel.pageSize || 50,
    };
    if (Array.isArray(sortModel) && sortModel.length > 0) {
      base.sort_field = sortModel[0]?.field;
      base.sort_by = sortModel[0]?.sort || "asc";
    }
    if (queryOptions?.rules?.length > 0) {
      base.filters = {
        groupOp: queryOptions.groupOp || "AND",
        rules: queryOptions.rules,
      };
    }
    getListing(base);
  };
  useEffect(() => {
    getListing({
      page: paginationModel.page,
      size: paginationModel.pageSize,
    });
  }, []);

  const handleEditClick = (record) => {
    if (!record || !record._id) {
      toast.error("Invalid job selected");
      return;
    }
    // Navigate to the form page with the job ID
    navigate(`/job/${record._id}`);
  };

  const openDeleteModal = (data) => {
    setSelectedJob(data);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedJob(null);
  };
  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedJob || !selectedJob._id) {
      toast.error("No Job selected");
      return;
    }

    setIsSubmitting(true);
    try {
      // TODO: Replace with actual API endpoint when available
      // const response = await api.delete(`job/${selectedJob._id}`);
      // if (response?.data?.message) {
      //   toast.success(response.data.message || "Job deleted successfully");
      // } else {
      //   toast.success("Job deleted successfully");
      // }

      // Mock delete for now
      toast.success("Job deleted successfully");
      closeDeleteModal();
      handleRefresh();
    } catch (err) {
      console.error("Error deleting Job:", err);
      toast.error(err?.response?.data?.message || "Failed to delete Job");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderActions = (record) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => handleEditClick(record)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Job Detail"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(record)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete"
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
      minWidth: 100,
      filterable: false,
    },
    {
      headerName: "Job Number",
      field: "job_number",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "First Name",
      field: "first_name",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Last Name",
      field: "last_name",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Email",
      field: "email",
      flex: 1,
      pinnable: true,
      minWidth: 200,
    },
    { headerName: "Phone", field: "phone", flex: 1, pinnable: true },
    { headerName: "Industry", field: "industry_id", flex: 1, pinnable: true },
    {
      headerName: "Job Category",
      field: "job_category_id",
      flex: 1,
      pinnable: true,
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

  // Filter to show only jobs (job_created === true) and apply search text filter
  const filteredJobs = useMemo(() => {
    const records = jobs?.records || (Array.isArray(jobs) ? jobs : []);

    // Filter to show only jobs (job_created === true)
    const filteredByJobCreated = records.filter(
      (job) => job?.job_created === true
    );

    // Then filter by search text
    if (!searchText || searchText.trim() === "") {
      return filteredByJobCreated;
    }
    const searchLower = searchText.toLowerCase();
    return filteredByJobCreated.filter((job) => {
      const firstName = job?.first_name?.toLowerCase() || "";
      const lastName = job?.last_name?.toLowerCase() || "";
      const email = job?.email?.toLowerCase() || "";
      const phone = job?.phone?.toLowerCase() || "";
      const jobNumber =
        (job?.job_number || job?.lead_number)?.toLowerCase() || "";
      const industry = job?.industry_id?.name?.toLowerCase() || "";
      const jobCategory = job?.job_category_id?.name?.toLowerCase() || "";

      return (
        firstName.includes(searchLower) ||
        lastName.includes(searchLower) ||
        email.includes(searchLower) ||
        phone.includes(searchLower) ||
        jobNumber.includes(searchLower) ||
        industry.includes(searchLower) ||
        jobCategory.includes(searchLower)
      );
    });
  }, [jobs, searchText]);

  const handlePageChange = (newModel) => {
    setPaginationModel(newModel);
    getListing({
      page: newModel.page,
      size: newModel.pageSize,
    });
  };

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel((prev) => ({
      ...prev,
      pageSize: newPageSize,
      page: 1,
    }));
    getListing({
      page: 1,
      size: newPageSize,
    });
  };

  const onSortModelChange = (newSortModel) => {
    setSortModel(newSortModel);
    if (newSortModel.length > 0) {
      getListing({
        sort_field: newSortModel[0].field,
        sort_by: newSortModel[0].sort || "asc",
      });
    } else {
      getListing({});
    }
  };

  const onFilterChange = (newFilterModel) => {
    // Handle filter changes if needed
  };

  const handleNewFilter = (newFilterModel) => {
    setAppliedFilterModel(newFilterModel);
    // Process and apply filters
  };

  const customExportData = () => {
    // Get the filtered records based on current filters
    const recordsToExport = filteredJobs || [];
    if (!Array.isArray(recordsToExport) || recordsToExport.length === 0) {
      toast.error("No data to export");
      return;
    }
    const headers = [
      "Sr#",
      "Job Number",
      "First Name",
      "Last Name",
      "Email",
      "Phone",
      "Industry",
      "Job Category",
      "Created At",
      "Updated At",
    ];
    const dataToExport = recordsToExport.map((job, index) => ({
      serial: index + 1,
      job_number: job?.lead_number || job?.job_number || "-",
      first_name: job?.first_name || "-",
      last_name: job?.last_name || "-",
      email: job?.email || "-",
      phone: job?.phone || "-",
      industry_id: job?.industry_id?.name || "-",
      job_category_id: job?.job_category_id?.name || "-",
      createdAt: job.createdAt
        ? dayjs(job.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: job.updatedAt
        ? dayjs(job.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `Job_Detail_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Jobs management Report");
  };

  return (
    <div className="pb-6">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <FileText className="w-6 h-6" /> Job Management
          </span>
        }
        handleRefresh={handleRefresh}
        exportButton={{ enabled: true, onClick: customExportData }}
        showRefresh={true}
        isAllowed={false}
      />
      <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 my-4">
        {rateLimitError && (!filteredJobs || filteredJobs.length === 0) && (
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-yellow-400"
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
          items={filteredJobs?.map((record, index) => {
            let counter = index + 1;
            const {
              lead_number,
              first_name,
              last_name,
              email,
              phone,
              industry_id,
              job_category_id,
              createdAt,
              updatedAt,
            } = record;
            return {
              records: record,
              counter,
              job_number: lead_number || "-",
              first_name: first_name || "-",
              last_name: last_name || "-",
              email: email || "-",
              phone: phone || "-",
              industry_id: industry_id?.name || "-",
              job_category_id: job_category_id?.name || "-",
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
          onSortModelChange={onSortModelChange}
          onFilterModelChange={onFilterChange}
          handleNewFilter={handleNewFilter}
          totalItems={filteredJobs?.length || 0}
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

      {/* Delete Job Modal */}
      {showDeleteModal && selectedJob && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Job"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the Job
            <span className="font-semibold">
              {" "}
              "{selectedJob.first_name} {selectedJob.last_name}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
