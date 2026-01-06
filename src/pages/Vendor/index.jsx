import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { Users, Edit, Trash } from "lucide-react";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import exportReport from "../../components/exportReport";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
export default function Vendor() {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState({ records: [], totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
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
  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [rateLimitError, setRateLimitError] = useState(null);

  const cancelButtonRef = useRef(null);

  // Get all vendors for table
  const getVendor = async (payload = {}) => {
    setLoading(true);
    try {
      const base = {
        page: payload.page || paginationModel.page || 1,
        size: payload.size || paginationModel.pageSize || 50,
      };
      if (payload.sort_field && payload.sort_by) {
        base.sort_field = payload.sort_field;
        base.sort_by = payload.sort_by;
      } else if (Array.isArray(sortModel) && sortModel.length > 0) {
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
      const response = await api.post("vendor/list", base);
      if (response.status === 200 || response.status === 201) {
        const vendorData = response?.data?.data ||
          response?.data || { records: [], totalCount: 0 };
        setVendors(vendorData);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setVendors({ records: [], totalCount: 0 });
        toast.error("Failed to fetch vendors");
        setRateLimitError(null);
      }
    } catch (err) {
      console.error("Error fetching vendors:", err);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (err?.response?.status === 429) {
        const errorMessage =
          err?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setVendors({ records: [], totalCount: 0 });
        toast.error(errorMessage);
      } else {
        toast.error(err?.response?.data?.message || "Failed to fetch vendors");
        setVendors({ records: [], totalCount: 0 });
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getVendor();
  }, []);

  // Refresh vendors list when a vendor is created/updated/deleted
  const refreshVendors = () => {
    setTimeout(() => {
      getVendor();
    }, 300);
  };

  // Refresh handler that explicitly calls /api/vendor/list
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
    getVendor(base);
  };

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
      "company_name",
      "first_name",
      "last_name",
      "phone",
      "alternate_phone",
      "corporate_phone",
      "email",
      "tech_percentage",
      "address",
      "city",
      "state",
      "zip",
      "active",
      "zip_status",
      "parent_id",
      "vendor_type",
      "createdBy",
      "createdAt",
      "updatedAt",
    ]);

    // Map UI field names to backend field names (if needed)
    const normalizeField = (field) => {
      // Fields now match directly (first_name, last_name are separate)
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
          // If boolean, map to true/false ops explicitly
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
        // skip unknown/invalid fields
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
          getVendor({
            page: 1,
            size: paginationModel.pageSize,
            filters: { groupOp: "AND", rules: [] }, // Explicitly pass empty filters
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
    getVendor(next);
  };

  // Delete vendor
  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedVendor || !selectedVendor._id) {
      toast.error("No Vendor selected");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.delete(`vendor/delete/${selectedVendor._id}`);
      if (response?.data?.message) {
        toast.success(response.data.message || "Vendor deleted successfully");
      } else {
        toast.success("Vendor deleted successfully");
      }

      closeDeleteModal();
      refreshVendors();
    } catch (err) {
      console.error("Error deleting Vendor:", err);
      toast.error(err?.response?.data?.message || "Failed to delete Vendor");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openUpdateModal = (vendor) => {
    if (!vendor || !vendor._id) {
      toast.error("Invalid vendor selected");
      return;
    }
    // Navigate to Create page with vendor ID for editing
    navigate(`/settings/vendor/update/${vendor._id}`);
  };

  const openDeleteModal = (vendor) => {
    setSelectedVendor(vendor);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const renderActions = (vendors) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => openUpdateModal(vendors)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Vendor"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(vendors)}
          className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete Vendor"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Company Name",
      "First Name",
      "Last Name",
      "Email",
      "Phone",
      "Alternate Phone",
      "Corporate Phone",
      "Tech Percentage",
      "Address",
      "City",
      "State",
      "ZIP Code",
      "Zip Status",
      "Vendor Type",
      "Parent Vendor",
      "Status",
      "Created At",
      "Updated At",
    ];
    const dataToExport = filteredListings?.map((rec, index) => {
      // Find parent vendor name
      let parentVendorName = "-";
      if (rec.parent_id) {
        const parentVendorObj = vendors?.records?.find(
          (v) => v._id === rec.parent_id || v._id === rec.parent_id?._id
        );
        if (parentVendorObj) {
          parentVendorName =
            parentVendorObj.company_name ||
            `${parentVendorObj.first_name || ""} ${
              parentVendorObj.last_name || ""
            }`.trim() ||
            rec.parent_id;
        } else if (typeof rec.parent_id === "string") {
          parentVendorName = rec.parent_id;
        }
      }

      return {
        serial: index + 1,
        company_name: rec.company_name || "-",
        first_name: rec.first_name || "-",
        last_name: rec.last_name || "-",
        email: rec.email || "-",
        phone: rec.phone || "-",
        alternate_phone: rec.alternate_phone || "-",
        corporate_phone: rec.corporate_phone || "-",
        tech_percentage: rec.tech_percentage || "-",
        address: rec.address || "-",
        city: rec.city || "-",
        state: rec.state || "-",
        zip: rec.zip || "-",
        zip_status: rec.zip_status || "-",
        vendor_type: rec.vendor_type || "-",
        parent_vendor: parentVendorName,
        status: rec.active ? "Active" : "Inactive",
        createdAt: rec.createdAt
          ? dayjs(rec.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
          : "-",
        updatedAt: rec.updatedAt
          ? dayjs(rec.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
          : "-",
      };
    });

    const fileName = `Vendor_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Vendor Report");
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
    //   filterable: false,
    //   minWidth: 100,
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
      headerName: "Zip Status",
      field: "zip_status",
      flex: 1,
      pinnable: true,
    },
    { headerName: "Phone", field: "phone", flex: 1, pinnable: true },
    {
      headerName: "Company",
      field: "company_name",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Parent Vendor",
      field: "parent_id",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Vendor Type",
      field: "vendor_type",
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
    getVendor(next);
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
    getVendor(next);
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
    getVendor(next);
  };

  // Handle refresh button - updated to use new structure
  const handleRefreshVendor = () => {
    handleRefresh();
  };

  const handleNavigateToCreateVendor = () => {
    navigate("/settings/vendor/create");
  };

  const listings = vendors?.records || [];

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
        item.company_name,
        fullName,
        item.first_name,
        item.last_name,
        item.email,
        item.phone,
        item.zip_status,
        item.vendor_type,
        item.parent_id,
      ];

      return searchableFields.some((field) => {
        if (!field || field === "-") return false;
        return String(field).toLowerCase().includes(searchLower);
      });
    });
  };

  // Apply frontend search filter to items
  const filteredListings = filterItemsBySearch(listings, searchText);

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={handleNavigateToCreateVendor}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <Users className="w-6 h-6" /> Vendor Management
          </span>
        }
        handleRefresh={handleRefreshVendor}
        exportButton={{ enabled: true, onClick: customExportData }}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded relative">
        {rateLimitError &&
          (!filteredListings || filteredListings.length === 0) && (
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
          items={filteredListings?.map((record, index) => {
            // Calculate counter for frontend filtered results
            let counter = index + 1;
            const {
              company_name,
              first_name,
              last_name,
              email,
              phone,
              active,
              zip_status,
              parent_id,
              vendor_type,
              createdAt,
              updatedAt,
            } = record;
            // Find parent vendor name from vendors records
            let parentVendorName = "-";
            if (parent_id) {
              const parentVendorObj = vendors?.records?.find(
                (v) => v._id === parent_id || v._id === parent_id?._id
              );
              if (parentVendorObj) {
                parentVendorName =
                  parentVendorObj.company_name ||
                  `${parentVendorObj.first_name || ""} ${
                    parentVendorObj.last_name || ""
                  }`.trim() ||
                  parent_id;
              } else if (typeof parent_id === "string") {
                parentVendorName = parent_id;
              }
            }

            const fullName = `${first_name || ""} ${last_name || ""}`.trim();
            return {
              records: record,
              counter,
              company_name: company_name || "-",
              name: fullName || "-",
              first_name: first_name || "",
              last_name: last_name || "",
              email: email || "-",
              phone: phone || "-",
              status: active,
              zip_status: zip_status || "-",
              parent_id: parentVendorName,
              vendor_type: vendor_type || "-",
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
          totalItems={filteredListings?.length || 0}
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

      {/* Delete Vendor Modal */}
      {showDeleteModal && selectedVendor && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Vendor"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the vendor{" "}
            <span className="font-semibold">
              "{selectedVendor.company_name || selectedVendor.name}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
