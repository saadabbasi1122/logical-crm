import React, { useEffect, useMemo, useState } from "react";
import PageHeader from "../../components/PageHeader";
import Modal from "../../components/ui/Modal";
import MUIDataTable from "../../components/DataTable/muigrid";
import toast, { Toaster } from "react-hot-toast";
import api from "../../lib/api";
import AddUpdateWebFormModal from "./AddUpdateWebFormModal";
import exportReport from "../../components/exportReport";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import {
  FileCode,
  BriefcaseBusiness,
  UserPlus,
  ListChecks,
  Edit,
  Trash,
} from "lucide-react";

export default function WebForm() {
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 50,
    page: 1,
  });
  const [records, setRecords] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [metrics, setMetrics] = useState({
    total: 0,
    leads: 0,
    jobs: 0,
  });
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sortModel, setSortModel] = useState([]);
  const [queryOptions, setQueryOptions] = React.useState({
    groupOp: "AND",
    rules: [],
  });
  // Track applied filterModel - only updated when "Apply Filter" is clicked
  const [appliedFilterModel, setAppliedFilterModel] = React.useState({
    items: [],
  });

  const cancelButtonRef = React.useRef(null);
  // Track previous filter count to detect "REMOVE ALL" action
  const prevFilterCountRef = React.useRef(0);
  // Store current filterModel from filter panel (for UI only, not applied until "Apply Filter" clicked)
  const currentFilterModelRef = React.useRef({ items: [] });

  const getListing = async (payload = {}) => {
    setLoading(true);
    try {
      const base = {
        page: payload.page || paginationModel.page || 1,
        size: payload.size || paginationModel.pageSize || 50,
      };

      // Add sorting if available
      if (payload.sort_field && payload.sort_by) {
        base.sort_field = payload.sort_field;
        base.sort_by = payload.sort_by;
      } else if (Array.isArray(sortModel) && sortModel.length > 0) {
        base.sort_field = sortModel[0]?.field;
        base.sort_by = sortModel[0]?.sort || "asc";
      }

      // Determine which API to use based on filters
      const hasFilters =
        (payload.filters &&
          payload.filters.rules &&
          payload.filters.rules.length > 0) ||
        (queryOptions?.rules && queryOptions.rules.length > 0);

      let response;
      if (hasFilters) {
        // Use filter API when filters are present
        if (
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
        response = await api.post("webform/filter", base);
      } else {
        // Use getAll API when no filters
        response = await api.post("webform/getAll", base);
      }

      if (response.status === 200 || response.status === 201) {
        const responseData = response?.data?.data || response?.data || {};
        const recordsData = responseData.records || responseData.data || [];
        const totals = responseData.totals || responseData.metrics || {};

        setRecords(Array.isArray(recordsData) ? recordsData : []);

        // Only update totalCount when using getAll API (no filters)
        // Keep totalCount unchanged when using filter API
        if (!hasFilters) {
          setTotalCount(
            responseData.totalCount || responseData.total || recordsData.length
          );
        }

        // Only update metrics when using getAll API (no filters)
        if (!hasFilters) {
          setMetrics((prev) => ({
            ...prev,
            total:
              totals.total ||
              responseData.totalCount ||
              recordsData.length ||
              0,
          }));
        }
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setRecords([]);
        // Only reset totalCount if using getAll API
        if (!hasFilters) {
          setTotalCount(0);
        }
        toast.error("Failed to fetch web forms");
        setRateLimitError(null);
      }
    } catch (error) {
      console.error("Error fetching web forms:", error);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (error?.response?.status === 429) {
        const errorMessage =
          error?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords([]);
        setTotalCount(0);
        toast.error(errorMessage);
      } else {
        toast.error(
          error?.response?.data?.message || "Failed to fetch web forms"
        );
        setRecords([]);
        setTotalCount(0);
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleleads = async () => {
    try {
      const response = await api.post("lead/report");

      if (response.status === 200 || response.status === 201) {
        setMetrics((prev) => ({
          ...prev,
          leads: response.data.data.totalItems || 0,
        }));
      }
    } catch (error) {
      console.error("Error fetching leads:", error);
      toast.error(error?.response?.data?.message || "Failed to fetch leads");
    }
  };

  const handlejobs = async () => {
    try {
      const response = await api.post("job_helpers/job_category/getAll");

      if (response.status === 200 || response.status === 201) {
        setMetrics((prev) => ({
          ...prev,
          jobs: response.data.data.totalCount || 0,
        }));
      }
    } catch (error) {
      console.error("Error fetching jobs:", error);
      toast.error(error?.response?.data?.message || "Failed to fetch jobs");
    }
  };

  useEffect(() => {
    handleleads();
    handlejobs();
  }, []);

  useEffect(() => {
    getListing({
      page: paginationModel.page,
      size: paginationModel.pageSize,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginationModel.page, paginationModel.pageSize]);

  const openAddModal = () => {
    setModalMode("add");
    setSelectedRecord(null);
    setShowModal(true);
  };

  const openUpdateModal = async (record) => {
    if (!record || !record._id) {
      toast.error("Invalid record selected");
      return;
    }

    try {
      setLoading(true);
      // Fetch latest web form data
      const response = await api.get(`webform/get/${record._id}`);

      let webFormData = null;

      // Handle different response structures
      if (response?.data?.data) {
        webFormData = response.data.data;
      } else if (response?.data) {
        webFormData = response.data;
      }

      if (!webFormData) {
        toast.error("Failed to fetch web form details");
        setLoading(false);
        return;
      }

      setModalMode("update");
      setSelectedRecord(webFormData);
      setShowModal(true);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching web form details:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch web form details"
      );
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedRecord(null);
  };

  const openDeleteModal = (record) => {
    setSelectedRecord(record);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedRecord(null);
  };

  const handleModalSuccess = () => {
    // Refresh with current filters if any, otherwise use getAll
    const next = {
      page: paginationModel.page || 1,
      size: paginationModel.pageSize || 50,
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
    getListing(next);
  };

  const handleRefresh = () => {
    // Refresh with current filters if any, otherwise use getAll
    const next = {
      page: paginationModel.page || 1,
      size: paginationModel.pageSize || 50,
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
    getListing(next);
    // Refresh leads count
    handleleads();
    handlejobs();
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedRecord) {
      toast.error("No record selected");
      return;
    }

    setIsSubmitting(true);
    try {
      // Simulate API call - replace with actual delete API
      const response = await api.delete(`webform/delete/${selectedRecord._id}`);

      if (response.status === 200 || response.status === 201) {
        toast.success(
          response?.data?.message || "Webform deleted successfully"
        );
      } else {
        toast.error("Failed to delete webform");
      }

      closeDeleteModal();
      // Refresh with current filters if any, otherwise use getAll
      const next = {
        page: paginationModel.page || 1,
        size: paginationModel.pageSize || 50,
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
      getListing(next);
    } catch (err) {
      console.error("Error deleting record:", err);
      toast.error(err?.response?.data?.message || "Failed to delete record");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderActions = (record) => (
    <div className="flex items-center justify-center gap-1 mt-2">
      <button
        onClick={() => openUpdateModal(record)}
        className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
        title="Edit Record"
      >
        <Edit className="w-4 h-4" />
      </button>
      <button
        onClick={() => openDeleteModal(record)}
        className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
        title="Delete Record"
      >
        <Trash className="w-4 h-4" />
      </button>
    </div>
  );

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Contact Name",
      "Email",
      "Phone",
      "Location",
      "Industry",
      "Message",
      "Created By",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((rec, index) => ({
      serial: index + 1,
      contact_name: rec?.contact_name || rec?.name || "-",
      email: rec?.email || "-",
      phone: rec?.phone || "-",
      location: rec?.location || rec?.city || "-",
      industry: rec?.industry?.name || rec?.industry_name || "-",
      message: rec?.message || rec?.notes || "-",
      created_by: rec?.created_by || rec?.createdBy || "-",
      createdAt: rec?.createdAt
        ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: rec?.updatedAt
        ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `WebForm_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Web Form Report");
  };

  const columnDefs = useMemo(
    () => [
      { headerName: "#", field: "counter", width: 10, filterable: false },
      {
        headerName: "Actions",
        field: "actions",
        renderCell: (params) => renderActions(params.row.records),
        minWidth: 100,
        filterable: false,
      },
      {
        headerName: "Contact Name",
        field: "contact_name",
        flex: 1,
        pinnable: true,
        minWidth: 150,
      },
      {
        headerName: "Email",
        field: "email",
        flex: 1,
        pinnable: true,
        minWidth: 200,
      },
      {
        headerName: "Phone",
        field: "phone",
        flex: 1,
        pinnable: true,
        minWidth: 150,
      },
      {
        headerName: "Location",
        field: "location",
        flex: 1,
        pinnable: true,
        minWidth: 100,
      },
      {
        headerName: "Industry",
        field: "industry",
        flex: 1,
        pinnable: true,
        minWidth: 100,
      },
      {
        headerName: "Message",
        field: "message",
        flex: 1.5,
        pinnable: true,
        minWidth: 100,
      },
      {
        headerName: "Create By",
        field: "created_by",
        flex: 1,
        pinnable: true,
        minWidth: 100,
      },
      {
        headerName: "Created At",
        field: "createdAt",
        flex: 1,
        minWidth: 200,
        filterable: false,
        sortable: true,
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
        filterable: false,
        sortable: true,
        renderCell: (params) => {
          const rawDate = params?.row?.updatedAt;
          if (rawDate) {
            return rawDate;
          }
          return "";
        },
      },
    ],
    []
  );

  const listings = useMemo(() => {
    const text = searchText.trim().toLowerCase();
    if (!text) return records;
    const matches = (val) => {
      if (val == null) return false;
      if (typeof val === "string" || typeof val === "number")
        return String(val).toLowerCase().includes(text);
      if (Array.isArray(val)) return val.some(matches);
      if (typeof val === "object") return Object.values(val).some(matches);
      return false;
    };
    return records.filter((r) => matches(r));
  }, [records, searchText]);

  const items = useMemo(
    () =>
      (listings || []).map((r, idx) => ({
        records: r,
        counter:
          (paginationModel.page - 1) * paginationModel.pageSize + idx + 1,
        contact_name: r?.contact_name || r?.name || "-",
        email: r?.email || "-",
        phone: r?.phone || "-",
        location: r?.location || r?.city || "-",
        industry: r?.industry?.name || r?.industry_name || "-",
        message: r?.message || r?.notes || "-",
        created_by: r?.created_by || r?.createdBy || "-",
        createdAt: r?.createdAt
          ? dayjs(r.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
          : "-",
        updatedAt: r?.updatedAt
          ? dayjs(r.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
          : "-",
      })),
    [listings, paginationModel]
  );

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
      "contact_name",
      "email",
      "phone",
      "location",
      "industry",
      "industry.name",
      "message",
      "created_by",
      "createdAt",
      "updatedAt",
    ]);

    // Map UI field names to backend field names (if needed)
    const normalizeField = (field) => {
      // Map industry field to industry.name since industry is an object
      if (field === "industry") {
        return "industry.name";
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

    // eslint-disable-next-line array-callback-return
    filterModel.items?.map((rule) => {
      // Normalize and validate field name
      const backendField = normalizeField(rule.field);
      if (!allowedFields.has(backendField)) {
        return;
      }

      const normalizedOp = normalizeOperator(rule.operator, rule.value);
      if (!normalizedOp || !allowedOps.has(normalizedOp)) {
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
        data = "";
      } else if (normalizedOp === "isNotEmpty") {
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
  const onFilterChange = React.useCallback(
    (filterModel) => {
      // Store current filterModel for use in handleNewFilter
      currentFilterModelRef.current = filterModel || { items: [] };

      const currentFilterCount = filterModel?.items?.length || 0;
      const hadFiltersBefore = prevFilterCountRef.current > 0;

      // Only handle "REMOVE ALL" case - when filters become empty after having filters
      if (!filterModel?.items || filterModel.items.length === 0) {
        if (hadFiltersBefore) {
          // "REMOVE ALL" was clicked - use getAll API
          setQueryOptions({ groupOp: "AND", rules: [] });
          setAppliedFilterModel({ items: [] });
          setPaginationModel((prev) => ({ pageSize: prev.pageSize, page: 1 }));
          // Call getAll API without filters
          getListing({
            page: 1,
            size: paginationModel.pageSize,
          });
        }
        prevFilterCountRef.current = 0;
        return;
      }

      // Update the ref with current filter count
      prevFilterCountRef.current = currentFilterCount;
      // Don't update state here - that causes re-renders and focus loss
      // Processing will happen in handleNewFilter when "Apply Filter" is clicked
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

    // Update appliedFilterModel for UI indicators
    setAppliedFilterModel(currentFilterModelRef.current || { items: [] });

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

  return (
    <div>
      <Toaster />
      <PageHeader
        isAllowed={true}
        showRefresh={true}
        handleRefresh={handleRefresh}
        onClick={openAddModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <FileCode className="w-6 h-6" /> Web Form Report
          </span>
        }
        exportButton={{ enabled: true, onClick: customExportData }}
      />

      {/* Metric cards styled like Communications/StatsCards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4 p-4 ">
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 relative group cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-103">
          <div className="text-xs font-medium text-gray-500 flex items-center gap-2">
            <span className="bg-primary text-white p-1">
              <ListChecks className="w-4 h-4" />
            </span>
            TOTAL COUNT
          </div>
          <div className="text-3xl font-bold mt-2">{metrics.total}</div>
          <div className="text-xs text-emerald-500 mt-1">
            Current total submissions
          </div>
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 whitespace-nowrap">
            Total submissions: {metrics.total}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 relative group cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-103">
          <div className="text-xs font-medium text-gray-500 flex items-center gap-2">
            <span className="bg-gray-600 text-white p-1">
              <UserPlus className="w-4 h-4" />
            </span>
            LEAD COUNT
          </div>
          <div className="text-3xl font-bold mt-2">{metrics.leads}</div>
          <div className="text-xs text-emerald-500 mt-1">
            Leads created from forms
          </div>
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 whitespace-nowrap">
            Leads: {metrics.leads}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 relative group cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-103">
          <div className="text-xs font-medium text-gray-500 flex items-center gap-2">
            <span className="bg-primary text-white p-1">
              <BriefcaseBusiness className="w-4 h-4" />
            </span>
            JOB COUNT
          </div>
          <div className="text-3xl font-bold mt-2">{metrics.jobs}</div>
          <div className="text-xs text-emerald-500 mt-1">
            Jobs created from forms
          </div>
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 whitespace-nowrap">
            Jobs: {metrics.jobs}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded relative">
        {rateLimitError && (!items || items.length === 0) && (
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
          items={items}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          onSortModelChange={onSortModelChange}
          onFilterModelChange={onFilterChange}
          handleNewFilter={handleNewFilter}
          totalItems={totalCount || items?.length}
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
        />
      </div>

      {/* Add/Update Modal */}
      <AddUpdateWebFormModal
        isOpen={showModal}
        onClose={closeModal}
        onSuccess={handleModalSuccess}
        webFormRecord={selectedRecord}
        mode={modalMode}
      />

      {/* Delete Modal */}
      {showDeleteModal && selectedRecord && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Record"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the record{" "}
            <span className="font-semibold">
              "{selectedRecord?.contact_name}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
