import React, { useState, useEffect, useMemo } from "react";
import * as ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import SearchBox from "./SearchBox";
import {
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Filter,
  Download,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  ChevronFirst,
  ChevronLast,
} from "lucide-react";

const DataTable = ({
  heads,
  items,
  isLoading,
  totalRecords: propTotalRecords,
  tdClass,
  denseRow,
  title,
  searchBox,
  searchPlaceholder,
  handleSubmit,
  extras,
  emptyMessage,
  onRowClick,
  pagination = false,
  paginationType = 'client',
  itemsPerPage = 20,
  currentPage: propCurrentPage = 1,
  onPageChange,
  exportData = false,
  refreshData,
  actionButtons,
  onExport,
  enableFilters = false,
  filterComponent = null,
  defaultFilter=false,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [currentPage, setCurrentPage] = useState(propCurrentPage);
  const [showFilters, setShowFilters] = useState(defaultFilter);
  const [filters, setFilters] = useState({});
  const [error, setError] = useState(null);

  // Determine search placeholder text
  const getSearchPlaceholder = () => {
    if (searchPlaceholder) return searchPlaceholder;
    let tableName = "";
    if (typeof title === "string") {
      tableName = title;
    } else if (title && typeof title === "object") {
      const textContent = title.props?.children
        ?.filter?.((child) => typeof child === "string")
        ?.join(" ");
      if (textContent) tableName = textContent;
    }

    return tableName
      ? `Search ${tableName.toLowerCase()}...`
      : "Search anything...";
  };

  // Reset to first page when search query changes
  useEffect(() => {
    if (paginationType === 'client') {
      setCurrentPage(1);
    } else if (onPageChange) {
      onPageChange(1);
    }
    // We don't need to include onPageChange in deps since it's a stable function
    // from the parent component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, paginationType]);

  // Sync currentPage with prop when it changes from parent
  useEffect(() => {
    if (paginationType === 'server' && propCurrentPage !== currentPage) {
      setCurrentPage(propCurrentPage);
    }
  }, [propCurrentPage, paginationType]);

  // Validate items prop
  useEffect(() => {
    if (items !== null && items !== undefined && !Array.isArray(items)) {
      console.error("DataTable: 'items' prop must be an array", items);
      setError("Invalid data format received. Expected an array.");
    } else {
      setError(null);
    }
  }, [items]);

  const requestSort = (key) => {
    let direction = "ascending";
    if (sortConfig.key === key && sortConfig.direction === "ascending") {
      direction = "descending";
    } else if (
      sortConfig.key === key &&
      sortConfig.direction === "descending"
    ) {
      key = null;
      direction = null;
    }
    setSortConfig({ key, direction });
  };

  const sortedItems = useMemo(() => {
    if (!items || !Array.isArray(items)) return [];

    try {
      let sortableItems = [...items];
      if (sortConfig.key) {
        sortableItems.sort((a, b) => {
          const aValue = a[sortConfig.key];
          const bValue = b[sortConfig.key];

          if (aValue === undefined || aValue === null) return 1;
          if (bValue === undefined || bValue === null) return -1;

          if (aValue < bValue) {
            return sortConfig.direction === "ascending" ? -1 : 1;
          }
          if (aValue > bValue) {
            return sortConfig.direction === "ascending" ? 1 : -1;
          }
          return 0;
        });
      }
      return sortableItems;
    } catch (err) {
      console.error("Error sorting items:", err);
      return Array.isArray(items) ? items : [];
    }
  }, [items, sortConfig]);

  // Filter items
  const filteredItems = useMemo(() => {
    if (!sortedItems || !Array.isArray(sortedItems)) return [];

    try {
      let result = [...sortedItems];
      
      // Apply search query filter
      if (searchQuery) {
        result = result.filter((item) => {
          if (!item || typeof item !== "object") return false;
          
          return Object.values(item).some((value) => {
            if (value === null || value === undefined) return false;
            return value
              .toString()
              .toLowerCase()
              .includes(searchQuery.toLowerCase());
          });
        });
      }
      
      // Apply column filters
      if (showFilters && Object.keys(filters).length > 0) {
        result = result.filter((item) => {
          return Object.entries(filters).every(([column, filterValue]) => {
            if (!filterValue) return true; // Skip empty filters
            
            const columnIndex = heads.findIndex(h => h === column);
            if (columnIndex === -1) return true;
            
            const itemValue = item[Object.keys(item)[columnIndex]];
            if (itemValue === null || itemValue === undefined) return false;
            
            return itemValue
              .toString()
              .toLowerCase()
              .includes(filterValue.toLowerCase());
          });
        });
      }
      
      return result;
    } catch (err) {
      console.error("Error filtering items:", err);
      return [];
    }
  }, [sortedItems, searchQuery, showFilters, filters, heads]);

  // Handle page change
  const handlePageChange = (page) => {
    if (paginationType === 'server') {
      if (onPageChange) {
        onPageChange(page);
      }
    } else {
      setCurrentPage(page);
    }
  };

  // Paginate items
  const paginatedItems = useMemo(() => {
    if (!pagination || !filteredItems || !Array.isArray(filteredItems))
      return filteredItems;

    try {
      if (paginationType === 'server') {
        return filteredItems; // Server handles pagination
      }
      
      // Client-side pagination
      const startIndex = (currentPage - 1) * itemsPerPage;
      return filteredItems.slice(startIndex, startIndex + itemsPerPage);
    } catch (err) {
      console.error("Error paginating items:", err);
      return [];
    }
  }, [filteredItems, currentPage, itemsPerPage, pagination]);

  // Calculate total pages
  const totalPages = useMemo(() => {
    if (!pagination) return 0;
    if (paginationType === 'server' && propTotalRecords !== undefined) {
      return Math.ceil(propTotalRecords / itemsPerPage);
    }
    return Math.ceil((filteredItems?.length || 0) / itemsPerPage);
  }, [filteredItems, itemsPerPage, pagination, paginationType, propTotalRecords]);

  // Handle export as XLSX
  const handleExport = async () => {
    // If onExport is provided as a function, call it and let the parent handle the export
    if (typeof onExport === 'function') {
      onExport();
      return;
    }
    
    // Otherwise, handle the export locally with the items prop as XLSX
    const dataToExport = items;
    if (!dataToExport || !Array.isArray(dataToExport) || dataToExport.length === 0) {
      console.warn("No data to export");
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Sheet1');

      // Add headers
      const headers = heads.filter(header => header !== 'Actions');
      const headerRow = worksheet.addRow(headers);
      
      // Style headers
      headerRow.eachCell(cell => {
        cell.font = { bold: true };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });

      // Add data rows
      dataToExport.forEach(item => {
        if (!item || typeof item !== 'object') return;
        
        const rowData = [];
        Object.entries(item).forEach(([key]) => {
          if (key !== 'actions') {
            const value = item[key];
            let displayValue = '';
            
            // Handle different types of values
            if (value === null || value === undefined) {
              displayValue = '';
            } else if (React.isValidElement(value)) {
              // For React elements, get their text content or a placeholder
              displayValue = '';
            } else if (Array.isArray(value)) {
              // For arrays, join with comma if they're simple values
              displayValue = value.map(v => 
                (v && typeof v === 'object') ? '[Object]' : String(v)
              ).join(', ');
            } else if (value && typeof value === 'object') {
              // For plain objects, try to stringify, but handle circular references
              try {
                displayValue = JSON.stringify(value, (k, v) => {
                  if (v && typeof v === 'object' && !Array.isArray(v)) {
                    return '[Object]';
                  }
                  return v;
                });
              } catch (e) {
                displayValue = '[Complex Object]';
              }
            } else {
              // For primitive values
              displayValue = String(value);
            }
            
            rowData.push(displayValue);
          }
        });
        
        if (rowData.length > 0) {
          worksheet.addRow(rowData);
        }
      });

      // Generate file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      
      // Ensure filename is a string
      const fileName = typeof title === 'string' && title.trim() !== '' 
        ? `${title.trim()}.xlsx` 
        : 'export.xlsx';
      
      saveAs(blob, fileName);
    } catch (err) {
      console.error("Error exporting data:", err);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="bg-white dark:bg-gray-900 shadow-sm py-4 px-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Title and Search */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            {title && (
              <h4 className="font-bold text-xl text-gray-800 dark:text-white flex items-center gap-2 mb-2 sm:mb-0">
                {title}
              </h4>
            )}

            {/* Search Box */}
            {searchBox && (
              <div className="relative w-full sm:w-64">
                <SearchBox
                  type="text"
                  placeholder={getSearchPlaceholder()}
                  className="border border-gray-200 dark:border-gray-700 text-gray-800 rounded-lg bg-white dark:bg-gray-800 dark:text-white transition-all duration-200 focus-within:ring-2 focus-within:ring-primary focus-within:border-primary"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  inputPadding="py-2"
                />
                {searchQuery && (
                  <button
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-50 transition-colors"
                    onClick={() => setSearchQuery("")}
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 mt-3 sm:mt-0">
            {refreshData && (
              <button
                onClick={refreshData}
                className="p-2 text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-primary bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200"
                title="Refresh data"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            )}

            {enableFilters && (
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-primary bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 ${
                  showFilters ? "text-primary dark:text-primary" : ""
                }`}
                title="Toggle filters"
              >
                <Filter className="w-5 h-5" />
              </button>
            )}

            {exportData && (
              <button
                onClick={handleExport}
                className="p-2 text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-primary bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200"
                title="Export data"
              >
                <Download className="w-5 h-5" />
              </button>
            )}

            {extras}

            {handleSubmit && (
              <>
                {isLoading ? (
                  <div className="bg-primary/10 flex items-center justify-center rounded-lg py-2 px-4">
                    <LoaderCircle className="w-5 h-5 mr-2 animate-spin text-primary dark:text-primary" />
                    <span className="text-primary dark:text-primary">
                      Processing...
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="py-2 px-4 rounded-lg bg-primary hover:bg-primary/90 text-white font-medium shadow-sm hover:shadow-md transition-all duration-200 flex items-center gap-2"
                  >
                    Save and Update
                  </button>
                )}
              </>
            )}

            {actionButtons}
          </div>
        </div>
      </div>

      {/* Filter Section */}
      {enableFilters && showFilters && (
        <div className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-1 px-2 mb-2">
          {filterComponent ? (
            // Use custom filter component from parent
            <>{filterComponent}</>
          ) : (
            // Default filter UI
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {heads?.map((head, index) => {
                // Skip actions column
                if (head.toLowerCase() === 'actions' || head.toLowerCase() === 'sr#') return null;
                
                return (
                  <div key={index} className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Filter by {head}
                    </label>
                    <input
                      type="text"
                      placeholder={`Filter ${head}...`}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary dark:bg-gray-700 dark:text-white text-sm"
                      value={filters[head] || ''}
                      onChange={(e) => {
                        setFilters(prev => ({
                          ...prev,
                          [head]: e.target.value
                        }));
                      }}
                    />
                  </div>
                );
              })}
              <div className="flex items-end">
                <button
                  onClick={() => setFilters({})}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table container */}
      <div className="bg-white dark:bg-gray-900 overflow-hidden">
        {error && (
          <div className="flex items-center justify-center p-6 bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        <div
          className={`w-full overflow-auto h-[calc(100vh-194px)] scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent relative`}
        >
          <table className="min-w-full border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                {heads?.map((head, key) => {
                  const headKey =
                    Array.isArray(items) && items[0]
                      ? Object.keys(items[0])[key]
                      : null;
                  const isSortable =
                    headKey && headKey !== "actions" && headKey !== "serial";

                  return (
                    <th
                      key={key}
                      scope="col"
                      className={`py-3 pl-5 pr-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider ${
                        isSortable
                          ? "cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                          : ""
                      }`}
                      onClick={() => isSortable && requestSort(headKey)}
                    >
                      <div className="flex items-center gap-1">
                        {head}
                        {isSortable && (
                          <div className="flex flex-col">
                            <ChevronUp
                              className={`h-3 w-3 ${
                                sortConfig.key === headKey &&
                                sortConfig.direction === "ascending"
                                  ? "text-primary dark:text-primary"
                                  : "text-gray-400"
                              }`}
                            />
                            <ChevronDown
                              className={`h-3 w-3 ${
                                sortConfig.key === headKey &&
                                sortConfig.direction === "descending"
                                  ? "text-primary dark:text-primary"
                                  : "text-gray-400"
                              }`}
                            />
                          </div>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-900 relative">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={heads?.length || 1}
                    className="h-[calc(100vh-300px)]"
                  >
                    <div className="h-full w-full flex items-center justify-center bg-white dark:bg-gray-900">
                      <div className="bg-white dark:bg-gray-800 p-2 rounded-sm shadow-lg border border-gray-200 dark:border-gray-700">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <LoaderCircle className="h-12 w-12 animate-spin text-primary dark:text-primary" />
                          <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">
                            Loading...
                          </p>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : Array.isArray(paginatedItems) && paginatedItems.length > 0 ? (
                paginatedItems.map((item, index) => {
                  if (!item || typeof item !== "object") return null;

                  return (
                    <tr
                      key={index}
                      className={`
                        ${onRowClick ? "cursor-pointer" : ""}
                        hover:bg-primary/5 dark:hover:bg-primary/10
                        transition-colors duration-150
                      `}
                      onClick={() => onRowClick && onRowClick(item)}
                    >
                      {Object.values(item).map((value, key) => (
                        <td
                          key={key}
                          className={`pl-5 pr-3 ${
                            denseRow ? "py-2" : "py-3"
                          } ${tdClass}`}
                        >
                          <div
                            className={`text-sm text-gray-700 dark:text-gray-300 ${
                              key === 1 && value === ""
                                ? "flex justify-center"
                                : "whitespace-nowrap"
                            }`}
                          >
                            {value !== null && value !== undefined
                              ? value
                              : "-"}
                          </div>
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : null}
            </tbody>
          </table>

          {/* Empty states and loading */}
          {!items && !error && (
            <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
              <AlertCircle className="h-12 w-12 text-gray-400 dark:text-gray-600 mb-3" />
              <p className="text-gray-600 dark:text-gray-400 text-lg font-medium">
                {emptyMessage || "No Data Available"}
              </p>
            </div>
          )}

          {Array.isArray(items) &&
            items.length === 0 &&
            !isLoading &&
            !error && (
              <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
                <AlertCircle className="h-12 w-12 text-gray-400 dark:text-gray-600 mb-3" />
                <p className="text-gray-600 dark:text-gray-400 text-lg font-medium">
                  No Data Found
                </p>
                <p className="text-gray-500 dark:text-gray-500 mt-1">
                  Try changing your search or filters
                </p>
              </div>
            )}
        </div>

        {/* Pagination */}
        {pagination &&
          Array.isArray(filteredItems) &&
          filteredItems.length > 0 && (
            <div className="bg-white dark:bg-gray-900 px-4 py-2 flex items-center justify-between border-t border-gray-200/50 dark:border-gray-800">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-md bg-white dark:bg-dark-800 border border-gray-200 dark:border-dark-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-md bg-white dark:bg-dark-800 border border-gray-200 dark:border-dark-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    Showing{" "}
                    <span className="font-medium">
                      {paginationType === 'client' 
                        ? (currentPage - 1) * itemsPerPage + 1 
                        : Math.min((currentPage - 1) * itemsPerPage + 1, propTotalRecords || 0)}
                    </span>{" "}
                    to{" "}
                    <span className="font-medium">
                      {paginationType === 'client'
                        ? Math.min(currentPage * itemsPerPage, filteredItems.length)
                        : Math.min(currentPage * itemsPerPage, propTotalRecords || 0)}
                    </span>{" "}
                    of{" "}
                    <span className="font-medium">
                      {paginationType === 'client' ? filteredItems.length : (propTotalRecords || 0)}
                    </span>{" "}
                    results
                  </p>
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-md ${
                      currentPage === 1
                        ? "text-gray-400 dark:text-gray-600 cursor-not-allowed"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                    title="First page"
                  >
                   
                    <ChevronFirst  className="h-5 w-5 -ml-3" />
                  </button>
                  <button
                    onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-md ${
                      currentPage === 1
                        ? "text-gray-400 dark:text-gray-600 cursor-not-allowed"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                    title="Previous page"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-md ${
                      currentPage === totalPages
                        ? "text-gray-400 dark:text-gray-600 cursor-not-allowed"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                    title="Next page"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-md ${
                      currentPage === totalPages
                        ? "text-gray-400 dark:text-gray-600 cursor-not-allowed"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                    title="Last page"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          )}
      </div>
    </div>
  );
};

export default DataTable;
