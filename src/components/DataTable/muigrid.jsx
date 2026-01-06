import React from "react";
import {
  DataGridPro,
  useGridApiRef,
  GridFilterPanel,
} from "@mui/x-data-grid-pro";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { useDarkMode } from "../../lib/useDarkMode";
import Tooltip from "@mui/material/Tooltip";
import Badge from "@mui/material/Badge";
import FilterListIcon from "@mui/icons-material/FilterList";
import ViewColumnIcon from "@mui/icons-material/ViewColumn";
import { FaSearch } from "react-icons/fa";
import { Button as MUIButton } from "@mui/material";
import { CircularProgress, Box } from "@mui/material";
import FormSelectInput from "../ui/FormSelectInput";
import {
  ColumnsPanelTrigger,
  Toolbar,
  GridToolbarQuickFilter,
} from "@mui/x-data-grid";

// Create theme based on dark mode
const getTheme = (isDark) => {
  const textColor = isDark ? "#FFFFFF" : "#5b493f";
  const headerTextColor = isDark ? "white" : "#000000";
  const borderColor = isDark
    ? "rgba(255, 255, 255, 0.05)"
    : "rgba(0, 0, 0, 0.12)";

  return createTheme({
    palette: {
      mode: isDark ? "dark" : "light",
      background: {
        default: isDark ? "#101727" : "#ffffff",
        paper: isDark ? "#101727" : "#ffffff",
      },
      text: {
        primary: textColor,
        secondary: isDark ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 0, 0, 0.7)",
        disabled: isDark ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.5)",
      },
      divider: borderColor,
    },
    components: {
      MuiDataGrid: {
        styleOverrides: {
          root: {
            color: textColor,

            "& .MuiDataGrid-columnHeaders": {
              backgroundColor: isDark ? "#1E1E1E" : "#f5f5f5",
              color: textColor,
              borderBottom: `1px solid ${borderColor}`,
              "& .MuiDataGrid-columnHeaderTitle": {
                fontWeight: "normal",
                color: headerTextColor,
              },
            },
            "& .MuiDataGrid-row": {
              "&:hover": {
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.08)"
                  : "rgba(0, 0, 0, 0.04)",
              },
            },
            "& .MuiTablePagination-root": {
              color: textColor,
              "& .MuiTablePagination-select, & .MuiTablePagination-displayedRows":
                {
                  color: textColor,
                },
              "& .MuiSvgIcon-root": {
                color: textColor,
              },
            },
            "& .MuiIconButton-root": {
              color: textColor,
              "&:hover": {
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.1)"
                  : "rgba(0, 0, 0, 0.05)",
              },
            },
            "& .MuiCheckbox-root": {
              color: isDark ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 0, 0, 0.7)",
              "&.Mui-checked": {
                color: isDark ? "#90caf9" : "#1976d2",
              },
            },
            "& .MuiDataGrid-toolbarContainer": {
              borderBottom: `1px solid ${borderColor}`,
              "& button": {
                color: textColor,
                "&:hover": {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.1)"
                    : "rgba(0, 0, 0, 0.05)",
                },
              },
            },
            "& .MuiDataGrid-menuIcon, & .MuiDataGrid-sortIcon, & .MuiDataGrid-filterIcon":
              {
                color: textColor,
              },
            "& .MuiInputBase-input": {
              color: textColor,
              "&::placeholder": {
                color: isDark
                  ? "rgba(255, 255, 255, 0.5)"
                  : "rgba(0, 0, 0, 0.5)",
                opacity: 1,
              },
            },
          },
        },
      },
    },
  });
};

const MUIDataTable = (props) => {
  const [isDarkMode] = useDarkMode();

  const apiRef = useGridApiRef();
  const defaultRowHeight = () => 40;
  const {
    totalItems,
    onPageSizeChange,
    onPaginationModelChange,
    paginationModel,
    items,
    columnDefs,
    getRowId,
    paginationMode,
    gridOptions = defaultRowHeight,
    checkboxSelection,
    onRowSelectionModelChange,
    additionalMsg,
    customSize,
    pagination,
    searchable,
    height,
    exportButton,
    handleExport,
    searchCounter,
    onFilterModelChange,
    processRowUpdate,
    onCellEditStart,
    onProcessRowUpdateError,
    onCellEditStop,
    cellModesModel,
    displayCount = "No",
    rowModesModel,
    onRowModesModelChange,
    onRowEditStart,
    onRowEditStop,
    onRowEditCommit,
    pinnedColumns,
    CustomComponent,
    showCount,
    LineOne,
    rowReordering,
    handleRowOrderChange,
    getRowClass,
    columnGroupingModel,
    columnGrouping,
    filterModel,
    columnVisibilityModel,
    editMode,
    toolbarProps,
    density,
    rowHeight,
    toolbar,
    hideFooter,
    LineOne2,
    filterMode,
    CustomComponent2,
    hidePageSelector,
    hideTopPageSelector,
    onSortModelChange,
    sortingMode,
    disableColumnMenu,
    AfterSearch,
    treeData,
    getTreeDataPath,
    groupingColDef,
    initialState,
    columnHeaderHeight,
    CustomFooter,
    foterProps,
    displayClass,
    onColumnVisibilityModelChange,
    onColumnOrderChange,
    getCellClassName,
    slotProps,
    handleNewFilter,
    CustomComponentFilter,
    maxRowsPerPage,
    defaultSearch = false,
    appliedFilterModel,
  } = props;
  const options = [
    {
      value: 25,
      label: "25 Records",
    },
    {
      value: 50,
      label: "50 Records",
    },
    {
      value: 75,
      label: "75 Records",
    },
    {
      value: 100,
      label: "100 Records",
    },
    {
      value: 250,
      label: "250 Records",
    },
    {
      value: 500,
      label: "500 Records",
    },
    {
      value: customSize ? customSize : totalItems,
      label: customSize ? `${customSize} Records` : "All Records",
    },
  ];
  const isMaxRowsSet = !!maxRowsPerPage;

  const filteredOptions = isMaxRowsSet
    ? options.filter(
        (option) =>
          option.value <= maxRowsPerPage && option.label !== "All Records"
      )
    : options;

  function CustomToolbar({
    apiRef,
    paginationMode,
    isDarkMode,
    paginationModel,
    pagination,
    hidePageSelector,
    hideTopPageSelector,
    filteredOptions,
    onPaginationModelChange,
    searchable,
    AfterSearch,
    searchText,
    setSearchText,
    CustomComponentFilter,
  }) {
    const [filterCount, setFilterCount] = React.useState(
      apiRef.current?.state?.filter?.filterModel?.items?.length || 0
    );
    const [localSearch, setLocalSearch] = React.useState(searchText || "");
    const debounceRef = React.useRef();

    React.useEffect(() => {
      // listen to filter changes
      const unsubscribe = apiRef.current.subscribeEvent(
        "filterModelChange",
        (model) => {
          setFilterCount(model.items?.length || 0);
        }
      );
      return () => unsubscribe();
    }, [apiRef]);

    // debounce syncing search to parent to avoid focus loss on every keystroke
    React.useEffect(() => {
      if (!setSearchText) return;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setSearchText(localSearch);
      }, 250);
      return () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
      };
    }, [localSearch]);

    // keep local value in sync if parent changes externally
    React.useEffect(() => {
      if (searchText !== localSearch) {
        setLocalSearch(searchText || "");
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchText]);

    const toggleFilterPanel = () => {
      const panel = apiRef.current.state.preferencePanel;
      const isOpen = panel?.open && panel?.openedPanelValue === "filters";
      if (isOpen) {
        apiRef.current.hideFilterPanel();
      } else {
        apiRef.current.showFilterPanel();
      }
    };

    return (
      <Toolbar
        sx={{
          display: "flex",
          justifyContent: "space-between",
          gap: 2,
          minHeight: "56px",
          bgcolor: "background.paper",
          borderColor: "divider",
        }}
      >
        {/* LEFT: custom filters + search input (moved here to the toolbar) */}
        <div className="flex items-center space-x-2 flex-1">
          {CustomComponentFilter && (
            <div className="px-2">
              <CustomComponentFilter />
            </div>
          )}

          {searchable !== "No" ? (
            <div className="relative max-w-[320px] w-full mx-2">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <svg
                  className="w-5 h-5 text-gray-500 dark:text-gray-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                    clipRule="evenodd"
                  ></path>
                </svg>
              </div>
              <input
                type="text"
                className={`h-[31px] border text-sm dark:bg-gray-900 w-full pl-12 py-[18px] px-3 border-gray-300 dark:border-gray-700 focus:ring-primary/20 hover:border-gray-400 dark:hover:border-gray-600 rounded-lg focus:ring-2 focus:border-primary  focus:outline-none dark:text-white transition-all duration-200`}
                placeholder="Search"
                autoComplete="off"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
          ) : null}
          {AfterSearch ? <AfterSearch /> : null}
        </div>

        {/* RIGHT: page-size selector + columns / filters */}
        <div className="flex items-center gap-1">
          {pagination !== "No" &&
          hidePageSelector !== "Yes" &&
          hideTopPageSelector !== "Yes" ? (
            <div className="mr-2">
              <FormSelectInput
                name="recordsPerPageTop"
                nullOption="No"
                className=" bg-white border-gray-300 dark:border-gray-700 dark:bg-gray-900 cursor-pointer float-right rounded-lg focus:ring-2 focus:border-primary focus:outline-none dark:text-white py-1 border px-2"
                onChange={(selectedValue) =>
                  onPaginationModelChange({
                    pageSize: Number(selectedValue),
                    page: 0,
                  })
                }
                options={filteredOptions}
                value={paginationModel.pageSize}
                valueProp="value"
                labelProp="label"
              />
            </div>
          ) : null}
          <Tooltip title="Columns">
            <ColumnsPanelTrigger
              render={({ onClick }) => (
                <MUIButton
                  variant="text"
                  onClick={onClick}
                  startIcon={<ViewColumnIcon fontSize="small" />}
                  sx={{
                    textTransform: "none",
                    color: "text.primary",
                    "&:hover": {
                      bgcolor: "action.hover",
                    },
                  }}
                >
                  Columns
                </MUIButton>
              )}
            />
          </Tooltip>

          <Tooltip title="Filters">
            <MUIButton
              variant="text"
              onClick={toggleFilterPanel}
              startIcon={
                <Badge
                  badgeContent={filterCount > 0 ? filterCount : null}
                  color="primary"
                  sx={{ "& .MuiBadge-badge": { top: -4, right: -4 } }}
                >
                  <FilterListIcon fontSize="small" />
                </Badge>
              }
              sx={{
                textTransform: "none",
                color: "text.primary",
                "&:hover": {
                  bgcolor: "action.hover",
                },
              }}
            >
              Filters
            </MUIButton>
          </Tooltip>
        </div>
      </Toolbar>
    );
  }
  const MemoizedToolbar = React.useMemo(() => React.memo(CustomToolbar), []);

  const [showExportOptions, setShowExportOptions] = React.useState(false);
  const optionsRef = React.useRef();
  const handleHideDropdown = (event) => {
    if (event.key === "Escape") {
      setShowExportOptions(false);
    }
  };
  const handleClickOutside = (event) => {
    if (optionsRef.current && !optionsRef.current.contains(event.target)) {
      setShowExportOptions(false);
    }
  };
  document.addEventListener("keydown", handleHideDropdown, true);
  document.addEventListener("click", handleClickOutside, true);

  // Custom Filter Panel with Apply button (for server-side filtering)
  function CustomFilterPanelWithApply(props) {
    const showApply =
      paginationMode === "server" ||
      props?.isbackend === "true" ||
      props?.isbackend === true ||
      (typeof toolbarProps?.isbackend !== "undefined" &&
        (toolbarProps?.isbackend === "true" ||
          toolbarProps?.isbackend === true)) ||
      (typeof (
        /**@type any*/ (props).ownerState?.slotProps?.toolbar?.isbackend
      ) !== "undefined" &&
        /**@type any*/ (
          props.ownerState?.slotProps?.toolbar?.isbackend === "true" ||
            /**@type any*/ (props).ownerState?.slotProps?.toolbar?.isbackend ===
              true
        ));

    return (
      <div style={{ position: "relative" }}>
        <GridFilterPanel {...props} />
        {showApply ? (
          <Box
            sx={{
              position: "absolute",
              right: 160,
              bottom: 14,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <div
              style={{
                fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
              }}
              className=" rounded-md cursor-pointer text-[#1976d2] flex items-center gap-2  text-[14.5px]"
              onClick={() => {
                if (typeof handleNewFilter === "function") {
                  // Get the current filter model from DataGrid API
                  try {
                    const currentFilterModel =
                      apiRef.current?.getFilterModel?.() ||
                        apiRef.current?.state?.filter?.filterModel || {
                          items: [],
                        };
                    handleNewFilter(currentFilterModel);
                  } catch (error) {
                    // Fallback to calling without parameter if API method fails
                    console.warn("Failed to get filter model from API:", error);
                    handleNewFilter();
                  }
                }
                try {
                  apiRef.current?.hideFilterPanel();
                } catch {}
              }}
            >
              <FaSearch size={16} />
              <span>APPLY FILTER</span>
            </div>
          </Box>
        ) : null}
      </div>
    );
  }

  function CustomLoadingOverlay() {
    return (
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          zIndex: 1,
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(255, 255, 255, 0.7)",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  function CustomNoRowsOverlay() {
    const message = "No data found";
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "rgba(0,0,0,0.6)",
          paddingTop: 8,
        }}
      >
        {message}
      </div>
    );
  }

  const content = (
    <div
      className="px-4 py-2"
      style={{ backgroundColor: isDarkMode ? "#101727" : "#ffffff" }}
    >
      <div className="ml-auto mr-auto" style={{ overflowX: "hidden" }}>
        {displayCount !== "No" ? (
          <>
            <div className="  ">
              <div className={["col-span-12"].join(" ")}>
                {showCount !== "No" ? (
                  <div
                    className={`w-full py-[5px] text-base font-normal font-mont text-heading my-2 flex flex-wrap justify-between ${displayClass}`}
                  >
                    <div className="flex items-center space-x-2">
                      {items?.length > 0
                        ? searchCounter === "Yes"
                          ? `Displaying 1-${items?.length} of ${
                              totalItems ? totalItems : items?.length
                            } result ${additionalMsg ? additionalMsg : ""}`
                          : pagination === "No"
                          ? `Displaying 1-${
                              totalItems ? totalItems : items?.length
                            } of ${
                              totalItems ? totalItems : items?.length
                            } result ${additionalMsg ? additionalMsg : ""}`
                          : `Displaying ${
                              (paginationModel?.page - 1) *
                                paginationModel?.pageSize +
                              1
                            }-${Math.min(
                              paginationModel?.page * paginationModel?.pageSize,
                              totalItems ? totalItems : items?.length
                            )} of ${
                              totalItems ? totalItems : items?.length
                            } result ${additionalMsg ? additionalMsg : ""}`
                        : `Displaying 0-0 of ${
                            totalItems
                              ? totalItems
                              : items?.length
                              ? items?.length
                              : 0
                          } result ${additionalMsg ? additionalMsg : ""}`}
                      {LineOne2 ? <LineOne2 /> : null}
                    </div>
                    {searchable === "No" ? (
                      props?.exportOption?.length > 0 ? (
                        <div className="relative">
                          <button
                            onClick={() =>
                              setShowExportOptions(!showExportOptions)
                            }
                            text="Export"
                            className="relative float-right border ml-1 min-w-[119px] w-full h-[31px] text-sm"
                          >
                            Export
                            {showExportOptions && (
                              <div className="absolute w-[101.5%] !mt-1.25 bg-white z-10 border-x border-b border-[#ddd] -ml-px overflow-hidden transition ease-in-out delay-150">
                                <ul ref={optionsRef} className="!pl-0 !mb-0">
                                  {props.exportOption?.map((option, index) => {
                                    return (
                                      <li
                                        key={index}
                                        className="cursor-pointer px-2.5 !py-1.25 border-t border-[#ddd] hover:bg-[#e1e1e1]"
                                        onClick={
                                          option?.action
                                            ? option?.action
                                            : () => handleExport(option.value)
                                        }
                                      >
                                        {option.label}
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            )}
                          </button>
                        </div>
                      ) : exportButton ? (
                        <div>
                          <button
                            onClick={exportButton}
                            text="Export"
                            className="relative float-right border ml-1 w-[119px] h-[31px] text-sm"
                          >
                            Export
                          </button>
                        </div>
                      ) : null
                    ) : null}
                    {LineOne ? <LineOne /> : null}
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : null}
        {false ? <div /> : null}

        <div
          style={{
            height: height ? height : "72vh",
            width: "100%",
          }}
          className=""
        >
          <DataGridPro
            apiRef={apiRef}
            density={density ? density : "compact"}
            rows={items ? items : []}
            columns={columnDefs}
            autoHeight={height === "auto"}
            pagination={pagination === "No" ? false : true}
            paginationModel={
              pagination === "No"
                ? { page: 1, pageSize: items?.length }
                : {
                    page: +paginationModel?.page - 1,
                    pageSize: +paginationModel?.pageSize,
                  }
            }
            page={pagination === "No" ? 1 : paginationModel?.page}
            pageSize={
              pagination === "No" ? items?.length : paginationModel?.pageSize
            }
            {...(paginationMode === "server" && { rowCount: totalItems ?? 0 })}
            onPaginationModelChange={onPaginationModelChange}
            onPageSizeChange={onPageSizeChange}
            paginationMode={paginationMode ? paginationMode : "client"}
            components={{
              Footer: CustomFooter,
              //LoadingOverlay: CustomLoadingOverlay,
              className: "custom-toolbar-height",
            }}
            loading={props.isLoading}
            componentsProps={{
              style: {
                backgroundColor: "gray",
                color: "#000",
              },
              footer: { ...foterProps },
              pagination: {
                showFirstButton: true,
                showLastButton: true,
              },
            }}
            localeText={{
              paginationRowsPerPage: "Records per page:",
              paginationDisplayedRows: ({ from, to, count }) =>
                `${from}-${to} of ${count !== -1 ? count : `more than ${to}`}`,
              footerRowSelected: (count) =>
                count !== 1
                  ? `${count} records selected`
                  : `${count} record selected`,
            }}
            {...(props?.isbackend === "true" || props?.isbackend === true
              ? {} // Don't pass filterModel for backend - let filter panel be uncontrolled so it can work
              : filterModel !== undefined
              ? { filterModel: filterModel }
              : {})}
            filterMode={
              filterMode
                ? filterMode
                : onFilterModelChange
                ? "server"
                : "client"
            }
            checkboxSelection={checkboxSelection}
            getRowId={(row) =>
              getRowId
                ? getRowId
                : row?.counter
                ? row?.counter
                : row?.records?._id
                ? row?.records?._id
                : row?.id
                ? row?.id
                : row?._id
                ? row?._id
                : row?.records?.id
                ? row?.records?.id
                : row?.status
            }
            headerHeight={40}
            columnHeaderHeight={columnHeaderHeight ? columnHeaderHeight : 60}
            classes={{
              columnHeader: isDarkMode ? "shadow-sm" : "!bg-gray-100",
              columnHeaderTitle: "tableHead font-bold text-md capitalize px-0",
              row: "text-md",
            }}
            onFilterModelChange={onFilterModelChange}
            pageSizeOptions={
              hidePageSelector !== "Yes"
                ? (() => {
                    const options = [25, 50, 75, 100, 250, 500];

                    // If maxRowsPerPage is provided, filter options
                    if (typeof props.maxRowsPerPage === "number") {
                      const filteredOptions = options.filter(
                        (option) => option <= props.maxRowsPerPage
                      );

                      // Add custom size if provided and it's within the max limit
                      if (customSize && customSize <= props.maxRowsPerPage) {
                        filteredOptions.push(customSize);
                      } else if (
                        totalItems &&
                        totalItems <= props.maxRowsPerPage
                      ) {
                        filteredOptions.push(totalItems);
                      }

                      return [...new Set(filteredOptions)];
                    }

                    const allOptions = [...options];
                    if (customSize) {
                      allOptions.push(customSize);
                    } else if (totalItems) {
                      allOptions.push(totalItems);
                    }

                    return [...new Set(allOptions)];
                  })()
                : []
            }
            getRowHeight={gridOptions}
            sx={{
              "& .centered-header": {
                display: "flex",
                justifyContent: "center",
              },
              "& .MuiDataGrid-cell": {
                display: "flex",
                alignItems: "center",
              },
              "& .MuiDataGrid-columnHeader": {
                justifyContent: "flex-start",
              },
              "& .MuiDataGrid-columnHeaderTitleContainer": {
                justifyContent: "flex-start",
              },
              // Stabilize scrollbars to avoid flicker when row heights change
              "& .MuiDataGrid-virtualScroller": {
                scrollbarGutter: "stable both-edges",
                overflowY: "scroll",
                overflowX: "auto",
              },
              "& .MuiDataGrid-virtualScrollerContent": {
                minHeight: "100%",
              },
            }}
            onRowSelectionModelChange={onRowSelectionModelChange}
            processRowUpdate={processRowUpdate}
            onProcessRowUpdateError={onProcessRowUpdateError}
            onCellEditStart={onCellEditStart}
            onCellEditStop={onCellEditStop}
            cellModesModel={cellModesModel}
            editMode={editMode ? editMode : "row"}
            rowModesModel={rowModesModel}
            onRowModesModelChange={onRowModesModelChange}
            onRowEditStart={onRowEditStart}
            onRowEditStop={onRowEditStop}
            onRowEditCommit={onRowEditCommit}
            pinnedColumns={pinnedColumns}
            rowReordering={rowReordering}
            onRowOrderChange={handleRowOrderChange}
            getRowClassName={getRowClass}
            getCellClassName={getCellClassName}
            columnGroupingModel={columnGroupingModel}
            experimentalFeatures={{ columnGrouping: columnGrouping }}
            columnVisibilityModel={columnVisibilityModel}
            rowHeight={rowHeight ? rowHeight : null}
            hideFooter={hideFooter}
            onSortModelChange={onSortModelChange}
            columnPinning={true}
            sortingMode={
              sortingMode
                ? sortingMode
                : onSortModelChange
                ? "server"
                : "client"
            }
            disableColumnMenu={disableColumnMenu === "No" ? false : true}
            treeData={treeData}
            getTreeDataPath={getTreeDataPath}
            groupingColDef={groupingColDef}
            initialState={initialState}
            onColumnVisibilityModelChange={onColumnVisibilityModelChange}
            onColumnOrderChange={onColumnOrderChange}
            showToolbar={toolbar !== "No"}
            showCellRightBorder={true}
            slots={{
              //loadingOverlay: CustomLoadingOverlay,
              toolbar: MemoizedToolbar,
              noRowsOverlay: CustomNoRowsOverlay,
              noResultsOverlay: CustomNoRowsOverlay,
              filterPanel: CustomFilterPanelWithApply,
            }}
            slotProps={{
              ...slotProps,
              toolbar: {
                apiRef: apiRef,
                paginationMode: paginationMode,
                isDarkMode: isDarkMode,
                paginationModel: paginationModel,
                pagination: pagination,
                hidePageSelector: hidePageSelector,
                hideTopPageSelector: hideTopPageSelector,
                filteredOptions: filteredOptions,
                onPaginationModelChange: onPaginationModelChange,
                searchable: searchable,
                AfterSearch: AfterSearch,
                searchText: props.searchText,
                setSearchText: props.setSearchText,
                CustomComponentFilter: CustomComponentFilter,
                isbackend: props.isbackend,
              },
            }}
          />
        </div>
      </div>
    </div>
  );

  const theme = getTheme(isDarkMode);

  return <ThemeProvider theme={theme}>{content}</ThemeProvider>;
};

// Reusable top controls (Search + Page-size selector) for use outside the grid (e.g., inside PageHeader)
export const MUIGridTopControls = ({
  isDarkMode = false,
  searchText = "",
  setSearchText = () => {},
  AfterSearch,
  onPaginationModelChange = () => {},
  paginationModel = { pageSize: 50, page: 1 },
  hidePageSelector,
  hideTopPageSelector,
  pagination = "client",
  customSize,
  totalItems,
  maxRowsPerPage,
}) => {
  const options = [25, 50, 75, 100, 250, 500];

  const computeOptions = () => {
    if (typeof maxRowsPerPage === "number") {
      const filtered = options.filter((opt) => opt <= maxRowsPerPage);
      if (customSize && customSize <= maxRowsPerPage)
        return [...new Set([...filtered, customSize])];
      if (totalItems && totalItems <= maxRowsPerPage)
        return [...new Set([...filtered, totalItems])];
      return [...new Set(filtered)];
    }
    const all = [...options];
    if (customSize) all.push(customSize);
    else if (totalItems) all.push(totalItems);
    return [...new Set(all)];
  };

  return (
    <div className="flex flex-wrap w-full justify-between mb-3 mt-2 mt-md-0">
      <div className="relative col-span-6 md:col-span-6 !w-1/3 flex items-center">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
          <svg
            className="w-5 h-5 text-gray-500 dark:text-gray-400"
            fill="currentColor"
            viewBox="0 0 20 20"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clipRule="evenodd"
            ></path>
          </svg>
        </div>
        <input
          type="text"
          className={`h-[31px] border text-sm rounded-[0.2rem] w-full pl-12 p-2.5 ${
            isDarkMode
              ? "bg-gray-900 text-white border-gray-600 placeholder-gray-400"
              : "bg-white text-gray-900 border-gray-300"
          }`}
          placeholder="Search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />

        {AfterSearch ? <AfterSearch /> : null}
      </div>

      {pagination !== "No" &&
      hidePageSelector !== "Yes" &&
      hideTopPageSelector !== "Yes" ? (
        <div className="w-[20%] justify-center md:justify-end gap-2 flex md:!mt-0 md:col-span-2 pr-1">
          <FormSelectInput
            name="recordsPerPageTopControls"
            nullOption="No"
            className="h-[31px] bg-white border-gray-300 float-right rounded-[0.2rem] text-[#5b493f] dark:bg-gray-800 dark:text-white py-1 border-2"
            onChange={(selectedValue) =>
              onPaginationModelChange({
                pageSize: Number(selectedValue),
                page: 0,
              })
            }
            options={computeOptions().map((value) => ({
              value,
              label: `${value} Records`,
            }))}
            value={paginationModel.pageSize}
            valueProp="value"
            labelProp="label"
          />
        </div>
      ) : null}
    </div>
  );
};

export default MUIDataTable;
