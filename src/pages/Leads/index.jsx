import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { Users, Edit, Trash, Plus } from "lucide-react";
import Popper from "@mui/material/Popper";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import exportReport from "../../components/exportReport";
import { Tag } from "lucide-react";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import AddUpdateLeadModal from "./AddUpdateLeadModal";
import FormSelectInput from "../../components/ui/FormSelectInput";
export default function Leads() {
  const navigate = useNavigate();
  const [leads, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [sortModel, setSortModel] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [queryOptions, setQueryOptions] = React.useState({
    groupOp: "AND",
    rules: [],
  });
  // Track applied filterModel - only updated when "Apply Filter" is clicked
  // This is used to show filter indicators in columns
  const [appliedFilterModel, setAppliedFilterModel] = React.useState({
    items: [],
  });
  // Hide firstName and lastName columns by default (they're only for filtering)
  const [columnVisibilityModel, setColumnVisibilityModel] = React.useState({
    first_name: false,
    last_name: false,
  });
  const [jobCreatedFilter, setJobCreatedFilter] = useState("all");
  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(null);

  const cancelButtonRef = useRef(null);

  // Get all industries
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
        base.filters = payload.filters;
      } else if (queryOptions?.rules?.length > 0) {
        // Use filters from state
        base.filters = {
          groupOp: queryOptions.groupOp || "AND",
          rules: queryOptions.rules,
        };
      }
      // If no filters, don't include filters key at all
      const response = await api.post("lead/report", { ...base, ...payload });
      if (response.status === 200 || response.status === 201) {
        setRecords(response?.data?.data);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setRecords([]);
        toast.error("Failed to fetch Lead Type");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching Lead Type:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords([]);
        toast.error(errorMessage);
      } else {
        toast.error(err?.response?.data?.message || "Failed to fetch Lead");
        setRecords([]);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Refresh handler that explicitly calls /api/lead/report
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

  // Delete Lead
  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedLead || !selectedLead._id) {
      toast.error("No Lead selected");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.delete(`lead/${selectedLead._id}`);
      if (response?.data?.message) {
        toast.success(response.data.message || "Lead deleted successfully");
      } else {
        toast.success("Lead deleted successfully");
      }

      closeDeleteModal();
      handleRefresh();
    } catch (err) {
      console.error("Error deleting Lead:", err);
      toast.error(err?.response?.data?.message || "Failed to delete Lead");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Modal handlers
  const openNewLeadModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();
    setSelectedLeadId(null);
    setShowNewLeadModal(true);
  };

  const closeNewLeadModal = () => {
    setShowNewLeadModal(false);
    setSelectedLeadId(null);
  };

  const openUpdateModal = (record) => {
    if (!record || !record._id) {
      toast.error("Invalid lead selected");
      return;
    }
    if (showNewLeadModal) closeNewLeadModal();
    if (showDeleteModal) closeDeleteModal();
    setSelectedLeadId(record._id);
    setShowUpdateModal(true);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    setSelectedLeadId(null);
  };

  const handleLeadSuccess = () => {
    handleRefresh();
  };

  const openDeleteModal = (data) => {
    setSelectedLead(data);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedLead(null);
  };

  // DataTable helpers
  const LeadMap = useMemo(() => {
    const map = {};
    if (Array.isArray(leads)) {
      leads.forEach((leads) => {
        if (leads && leads._id) {
          map[leads._id] = leads;
        }
      });
    }
    return map;
  }, [leads]);

  const handleEditClick = (record) => {
    if (!record || !record._id) {
      toast.error("Invalid lead selected");
      return;
    }
    // Navigate to the job detail page with the lead ID
    navigate(`/job/${record._id}`);
  };

  const renderActions = (record) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => handleEditClick(record)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Lead"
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

  const renderTags = (tags = [], leadId) => {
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

    return (
      <div className="relative inline-block mt-1">
        {/* Main Tag Badge */}
        <div
          ref={buttonRef}
          className={`flex items-center px-3 py-1 rounded-full border border-gray-200 bg-blue-50 text-blue-700 cursor-pointer transition-all hover:bg-blue-100 dark:bg-gray-900 dark:text-white ${
            tags.length > 1 ? "rounded-br-none" : ""
          }`}
          onClick={toggleDropdown}
          style={{ position: "relative", zIndex: 1000 }}
        >
          <Tag className="w-4 h-4 mr-2 text-gray-400" />
          <span className="text-sm text-blue-600 dark:text-white">
            {tags?.length} Tags
          </span>
          {tags.length > 0 && (
            <div className="ml-2">
              <svg
                className={`w-4 h-4 text-blue-600 transition-transform duration-200 dark:text-white ${
                  open ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Dropdown with Popper */}
        <Popper
          open={open}
          anchorEl={anchorEl}
          placement="bottom-start"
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
            className="w-56 rounded-sm shadow-lg bg-white ring-1 ring-gray-400 ring-opacity-5 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-100 dark:bg-gray-900 dark:text-white">
              {tags?.length} tags
            </div>
            <div className="max-h-48 overflow-y-auto dark:bg-gray-900 dark:text-white">
              {tags?.map((tag) => (
                <div
                  key={tag._id}
                  className="flex items-center px-4 py-1 hover:bg-gray-50 transition-colors cursor-pointer dark:hover:bg-gray-800"
                >
                  <Tag className="w-4 h-4 mr-2 text-gray-400 dark:text-white" />
                  <div
                    className="w-3 h-3 rounded-full mr-2 flex-shrink-0"
                    style={{ backgroundColor: tag.color || "#3b82f6" }}
                  />
                  <span className="text-gray-700 dark:text-white">
                    {tag.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Popper>
      </div>
    );
  };

  const customExportData = () => {
    // Get the filtered records based on current filters
    const recordsToExport = filteredLeads || [];
    if (!Array.isArray(recordsToExport) || recordsToExport.length === 0) {
      toast.error("No data to export");
      return;
    }
    const headers = [
      "Sr#",
      "Lead Number",
      "Name",
      "Email",
      "Phone",
      "Industry",
      "Tags",
      "Job Category",
      "Created At",
      "Updated At",
    ];
    const dataToExport = recordsToExport.map((lead, index) => ({
      serial: index + 1,
      lead_number: lead?.lead_number || "-",
      Name:
        lead?.first_name && lead?.last_name
          ? `${lead.first_name} ${lead.last_name}`
          : lead?.first_name || lead?.last_name || "-",
      email: lead?.email || "-",
      phone: lead?.phone || "-",
      industry_id: lead?.industry_id?.name || "-",
      tags: lead?.tags?.map((tag) => tag.name).join(", ") || "-",
      job_category_id: lead?.job_category_id?.name || "-",
      createdAt: lead.createdAt
        ? dayjs(lead.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: lead.updatedAt
        ? dayjs(lead.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `Leads_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Leads Report");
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
      headerName: "Lead Number",
      field: "lead_number",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Name",
      field: "name",
      flex: 1,
      pinnable: true,
      filterable: false, // Not filterable - use first_name/last_name instead
      renderCell: (params) => {
        const firstName = params.row.first_name || "";
        const lastName = params.row.last_name || "";
        const fullName = `${firstName} ${lastName}`.trim();
        return fullName || "-";
      },
    },
    {
      headerName: "First Name",
      field: "first_name",
      flex: 1,
      pinnable: true,
      // Hidden from display but available for filtering via columnVisibilityModel
    },
    {
      headerName: "Last Name",
      field: "last_name",
      flex: 1,
      pinnable: true,
      // Hidden from display but available for filtering via columnVisibilityModel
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
      headerName: "Tags",
      field: "tags",
      flex: 1,
      filterable: false,
      pinnable: true,
      minWidth: 150,
      renderCell: (params) => renderTags(params?.row?.tags, params?.row?._id),
    },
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

  // Track previous filter count to detect "REMOVE ALL" action
  const prevFilterCountRef = React.useRef(0);
  // Store current filterModel from filter panel (for UI only, not applied until "Apply Filter" clicked)
  const currentFilterModelRef = React.useRef({ items: [] });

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

    // Only allow filtering on valid backend field names
    const allowedFields = new Set([
      "_id",
      "lead_number",
      "first_name",
      "last_name",
      "phone",
      "alternate_phone",
      "email",
      "industry_id",
      "industry_id.name",
      "job_category_id",
      "job_category_id.name",
      "address.street",
      "address.city",
      "address.state",
      "address.zip",
      "address.country",
      "scheduled_on",
      "scheduled_end",
      "createdBy",
      "createdAt",
      "updatedAt",
    ]);

    // Map UI field names to backend field names (if needed)
    const normalizeField = (field) => {
      if (field === "industry_id") {
        return "industry_id.name";
      }
      if (field === "job_category_id") {
        return "job_category_id.name";
      }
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

    filterModel.items?.map((rule) => {
      const backendField = normalizeField(rule.field);
      if (!allowedFields.has(backendField)) {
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
        // Backend falls through to eq; treat empty as ""
        data = "";
      } else if (normalizedOp === "isNotEmpty") {
        // Backend falls through to ne; compare to empty string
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
          // Call API without filters in payload
          getListing({
            page: 1,
            size: paginationModel.pageSize,
            filters: { groupOp: "AND", rules: [] }, // Explicitly pass empty filters
          });
        }
        prevFilterCountRef.current = 0;
        return;
      }

      prevFilterCountRef.current = currentFilterCount;
    },
    [paginationModel.pageSize]
  );

  const handleNewFilter = () => {
    // Process the current filterModel and convert to backend format
    const processedFilters = processFilterModel(
      currentFilterModelRef.current || { items: [] }
    );

    // Update queryOptions state with processed filters
    setQueryOptions(processedFilters);

    const next = { page: 1, size: paginationModel.pageSize };
    if (processedFilters.rules.length > 0) {
      next.filters = {
        groupOp: processedFilters.groupOp || "AND",
        rules: processedFilters.rules,
      };
    }
    setPaginationModel({ pageSize: paginationModel.pageSize, page: 1 });
    getListing(next);
  };

  const handlePageSizeChange = (newPageSize) => {
    const next = { page: 1, size: newPageSize };
    if (queryOptions.rules.length > 0) {
      next.filters = {
        groupOp: queryOptions.groupOp || "AND",
        rules: queryOptions.rules,
      };
    }
    if (Array.isArray(sortModel) && sortModel[0]) {
      next.sort_field = sortModel[0].field;
      next.sort_by = sortModel[0].sort || "asc";
    }
    setPaginationModel({ pageSize: newPageSize, page: 1 });
    getListing(next);
  };
  const handlePageChange = (params) => {
    const next = {
      page: params.page + 1,
      size: params.pageSize,
    };
    if (queryOptions.rules.length > 0) {
      next.filters = {
        groupOp: queryOptions.groupOp || "AND",
        rules: queryOptions.rules,
      };
    }
    if (Array.isArray(sortModel) && sortModel[0]) {
      next.sort_field = sortModel[0].field;
      next.sort_by = sortModel[0].sort || "asc";
    }
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
    getListing(next);
  };

  const onSortModelChange = (model) => {
    setSortModel(model || []);
    const next = {
      page: 1,
      size: paginationModel.pageSize,
    };
    if (queryOptions.rules.length > 0) {
      next.filters = {
        groupOp: queryOptions.groupOp || "AND",
        rules: queryOptions.rules,
      };
    }
    if (Array.isArray(model) && model[0]) {
      next.sort_field = model[0].field;
      next.sort_by = model[0].sort || "asc";
    }
    setPaginationModel({ pageSize: paginationModel.pageSize, page: 1 });
    getListing(next);
  };
  // Frontend search filter function
  const filterItemsBySearch = (items, searchTerm) => {
    if (!searchTerm || searchTerm.trim() === "") {
      return items;
    }

    const searchLower = searchTerm.toLowerCase().trim();
    return items.filter((item) => {
      // Search across multiple fields
      const fullName = `${item.first_name || ""} ${
        item.last_name || ""
      }`.trim();
      const searchableFields = [
        item.lead_number,
        fullName,
        item.first_name,
        item.last_name,
        item.email,
        item.phone,
        item.industry_id,
        item.job_category_id,
      ];

      return searchableFields.some((field) => {
        if (!field || field === "-") return false;
        return String(field).toLowerCase().includes(searchLower);
      });
    });
  };

  // Apply job_created filter and then search filter to items
  const filteredLeads = useMemo(() => {
    const records = leads?.records || [];

    // First filter by job_created
    let filteredByJobCreated = records;
    if (jobCreatedFilter === "leads") {
      filteredByJobCreated = records.filter(
        (lead) => lead?.job_created === false
      );
    } else if (jobCreatedFilter === "jobs") {
      filteredByJobCreated = records.filter(
        (lead) => lead?.job_created === true
      );
    }

    // Then apply search filter
    return filterItemsBySearch(filteredByJobCreated, searchText);
  }, [leads, searchText, jobCreatedFilter]);

  // Custom filter component for job_created filter
  const JobCreatedFilterComponent = () => {
    return (
      <div className="flex items-center gap-2">
        <FormSelectInput
          name="job_created_filter"
          options={[
            { id: "all", name: "All" },
            { id: "leads", name: "Leads" },
            { id: "jobs", name: "Jobs" },
          ]}
          valueProp="id"
          labelProp="name"
          value={jobCreatedFilter}
          onChange={(value) => setJobCreatedFilter(value)}
          nullOption="No"
          className="h-[37px]"
        />
      </div>
    );
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewLeadModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <Users className="w-6 h-6" /> Lead Management
          </span>
        }
        handleRefresh={handleRefresh}
        exportButton={{ enabled: true, onClick: customExportData }}
      />
      <div className="bg-white my-3 border rounded relative">
        {rateLimitError && (!filteredLeads || filteredLeads.length === 0) && (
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
          CustomComponentFilter={JobCreatedFilterComponent}
          columnDefs={columnDefs}
          items={filteredLeads?.map((record, index) => {
            let counter = index + 1;
            const {
              lead_number,
              first_name,
              last_name,
              email,
              phone,
              industry_id,
              tags,
              job_category_id,
              createdAt,
              updatedAt,
            } = record;
            const fullName = `${first_name || ""} ${last_name || ""}`.trim();
            return {
              records: record,
              counter,
              lead_number: lead_number || "-",
              name: fullName || "-",
              first_name: first_name || "",
              last_name: last_name || "",
              email: email || "-",
              phone: phone || "-",
              industry_id: industry_id?.name || "-",
              tags: tags,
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
          totalItems={filteredLeads?.length || 0}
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

      {/* Add/Update Lead Modal */}
      {(showNewLeadModal || showUpdateModal) && (
        <AddUpdateLeadModal
          isOpen={showNewLeadModal || showUpdateModal}
          onClose={showUpdateModal ? closeUpdateModal : closeNewLeadModal}
          leadId={selectedLeadId}
          onSuccess={handleLeadSuccess}
          modalType={showUpdateModal ? "edit" : "create"}
          title={
            showUpdateModal ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Update Lead
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New Lead
              </span>
            )
          }
          saveButtonText={showUpdateModal ? "Update Lead" : "Create Lead"}
          cancelButtonRef={cancelButtonRef}
        />
      )}

      {/* Delete Lead Modal */}
      {showDeleteModal && selectedLead && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Lead"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the Lead
            <span className="font-semibold">
              {" "}
              "{selectedLead.first_name} {selectedLead.last_name}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
