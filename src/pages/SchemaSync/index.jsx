import React, { useState, useEffect, useRef } from "react";
import { toast, Toaster } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import api from "../../lib/api";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import { Store, RefreshCcwDot } from "lucide-react";
import { FaCopy } from "react-icons/fa";
import { MdCleaningServices } from "react-icons/md";
import OrphanedModal from "./OrphanedModal";
export default function SchemaSync() {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCollectionFields, setCollectionFields] = useState(null);
  const [selectedSchemaFields, setSchemaFields] = useState(null);
  const [orphanedFields, setOrphanedFields] = useState(null);
  const [missingFields, setMissingFields] = useState(null);
  const [selectedData, setSelectedData] = useState([]);
  const cancelButtonRef = useRef(null);
  const [comparisonData, setComparisonData] = useState(null);
  const [modalState, setModalState] = useState({
    showOrphaned: false,
    showCleanAllConfirm: false,
    showCleanSingleConfirm: false,
    showBulkConfirm: false,
  });
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });

  // Unified 10s error toaster
  const showErrorToast = (message) => toast.error(message, { duration: 10000 });
  useEffect(() => {
    fetchListings();
  }, []);

  // Helper function to refresh merchants with a slight delay
  const refreshMerchants = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      fetchListings();
    }, 300);
  };

  const fetchListings = async () => {
    setLoading(true);
    try {
      const response = await api.get("schema-sync/analyze");
      if (response.status === 200 || response.status === 201) {
        const responseData = response?.data?.data || response?.data;
        setRecords(responseData);
      } else {
        setRecords([]);
        showErrorToast("Failed to fetch records");
      }
    } catch (error) {
      console.error("Error fetching records:", error);
      if (error?.response?.status === 429) {
        const errorMessage =
          error?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setRecords([]);
        showErrorToast(errorMessage);
      } else {
        setRecords([]);
        showErrorToast(
          error?.response?.data?.message || "Failed to fetch records"
        );
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const onSelectAll = (checked) => {
    if (checked) {
      const updatedArray = listings?.map((item) => item);
      setSelectedData(updatedArray);
    } else {
      setSelectedData([]);
    }
  };

  const onSingleSelect = ({ checked, data }) => {
    if (loading) {
      return toast.error("Please wait until the previous process is complete.");
    }
    try {
      if (checked) {
        setSelectedData((prevSelectedData) => {
          if (
            !prevSelectedData.some(
              ({ modelName }) => modelName === data.modelName
            )
          ) {
            return [...prevSelectedData, data];
          }
          return prevSelectedData;
        });
      } else {
        setSelectedData((prevSelectedData) => {
          // Remove item from the selected list
          return prevSelectedData.filter(
            ({ modelName }) => modelName !== data.modelName
          );
        });
      }
    } catch (err) {
      console.error("Error in onSingleSelect:", err);
    }
  };

  const isSelected = (data) => {
    return selectedData.some(({ modelName }) => modelName === data.modelName);
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      field: "checkbox",
      renderHeader: () => (
        <input
          type="checkbox"
          onChange={(e) => onSelectAll(e.target.checked)}
          className={`form-checkbox h-5 w-5 text-primary-100 roundd focus:ring-0 cursor-pointer`}
          checked={
            listings?.length && selectedData?.length === listings?.length
          }
          disabled={!listings?.length}
        />
      ),
      filterable: false,
      sortable: false,
      width: 60,
      renderCell: (params) => (
        <input
          type="checkbox"
          checked={isSelected(params.row.records)}
          onChange={(e) =>
            onSingleSelect({
              checked: e.target.checked,
              data: params.row.records,
            })
          }
          className={`form-checkbox h-5 w-5 text-primary-100 roundd focus:ring-0 cursor-pointer mr-2`}
        />
      ),
      disableColumnMenu: true,
    },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return (
          <div className="flex items-center justify-start gap-2">
            <button
              onClick={() => syncOrphanedModel(params.row.records)}
              className={`p-1.5 cursor-pointer rounded-md transition-colors duration-200 ${
                params.row.records.hasOrphanedFields
                  ? "text-white bg-primary/50"
                  : "text-primary bg-primary/10 hover:bg-primary hover:text-white dark:text-primary dark:bg-primary/20 dark:hover:text-primary/80"
              }`}
              title={`Sync Orphaned Model`}
            >
              <RefreshCcwDot className="w-5 h-5" />
            </button>
            <button
              onClick={() => openCleanSingleConfirm(params.row.records)}
              className={`p-1.5 cursor-pointer rounded-md ${
                params.row.records.hasOrphanedFields
                  ? "text-white bg-primary/50"
                  : "text-primary bg-primary/10 hover:bg-primary hover:text-white dark:text-primary dark:bg-primary/20 dark:hover:text-primary/80"
              }`}
              title={`Clean ${params?.row?.records?.collectionName} Model`}
            >
              <MdCleaningServices className="w-5 h-5" />
            </button>
          </div>
        );
      },
      minWidth: 120,
      filterable: false,
    },
    {
      headerName: "Collection Name",
      field: "collectionName",
      flex: 1,
      pinnable: true,
      minWidth: 200,
    },
    {
      headerName: "Collection Fields",
      field: "totalCollectionFields",
      flex: 1,
      pinnable: true,
      minWidth: 130,
      renderCell: (params) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setCollectionFields(params.row.collectionFields);
            setSchemaFields(null);
            setIsModalOpen(true);
          }}
          title="View Collection Fields"
          className="text-blue-600 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-md px-2 py-1 text-xs font-medium dark:text-blue-400 cursor-pointer"
          disabled={params.row.collectionFields?.length === 0}
        >
          {params.row.totalCollectionFields}
        </button>
      ),
    },
    { headerName: "Model Name", field: "modelName", flex: 1, minWidth: 200 },
    {
      headerName: "Model Fields",
      field: "totalSchemaFields",
      flex: 1,
      pinnable: true,
      minWidth: 130,
      renderCell: (params) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSchemaFields(params.row.schemaFields);
            setCollectionFields(null);
            setIsModalOpen(true);
          }}
          disabled={params.row.schemaFields?.length === 0}
          title="View Schema Fields"
          className="text-blue-600 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-md px-2 py-1 text-xs font-medium dark:text-blue-400 cursor-pointer"
        >
          {params.row.totalSchemaFields}
        </button>
      ),
    },
    {
      headerName: "Orphaned Fields",
      field: "orphanedFields",
      flex: 1,
      pinnable: true,
      minWidth: 130,
      filterable: false,
      renderCell: (params) => (
        <button
          title="View Orphaned Fields"
          className="text-blue-600 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-md px-2 py-1 text-xs font-medium dark:text-blue-400 cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            setOrphanedFields(params.row.orphanedFields);
            setCollectionFields(null);
            setIsModalOpen(true);
          }}
          disabled={params.row.orphanedFields?.length === 0}
        >
          {params.row.orphanedFields?.length}
        </button>
      ),
    },
    {
      headerName: "Has Orphaned Fields",
      field: "hasOrphanedFields",
      flex: 1,
      minWidth: 150,
      type: "singleSelect",
      valueOptions: [
        { value: true, label: "Yes" },
        { value: false, label: "No" },
      ],
      getOptionValue: (option) => option.value,
      getOptionLabel: (option) => option.label,
      renderCell: (params) =>
        params.value ? (
          <span className="text-green-600 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-md px-2 py-1 text-xs font-medium dark:text-green-400 ">
            Yes
          </span>
        ) : (
          <span className=" text-red-800 bg-red-100  dark:bg-green-900/30 border border-red-200 dark:border-red-200 rounded-md px-2 py-1 text-xs font-medium dark:text-red-400 ">
            No
          </span>
        ),
    },
  ];
  const CollectionFieldsModal = ({ open, onClose, fieldData }) => {
    if (!open || !Array.isArray(fieldData)) return null;

    const formatKey = (key) => {
      return key
        .replace(/\./g, " → ") // show nesting clearly
        .replace(/_/g, " ")
        .replace(/\b\w/g, (l) => l.toUpperCase())
        .replace(/Id\b/g, "ID")
        .replace(/Uuid\b/g, "UUID");
    };

    const handleCopyJson = async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(fieldData, null, 2));
        toast.success("JSON copied to clipboard!");
      } catch (error) {
        console.error("Failed to copy JSON:", error);
        toast.error("Failed to copy JSON");
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="relative bg-white rounded-xl shadow-xl w-full max-w-3xl p-6">
          <div className="absolute top-3 right-3">
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="text-2xl">&times;</span>
            </button>
          </div>

          <h2 className="text-lg font-medium mb-4">
            {selectedSchemaFields
              ? "Model"
              : selectedCollectionFields
              ? "Collection"
              : orphanedFields
              ? "Orphaned"
              : "Missing"}{" "}
            Fields
            <button
              onClick={handleCopyJson}
              className="ml-2 text-primary hover:text-primary-500"
              title="Copy JSON"
            >
              <FaCopy className="w-5 h-5" />
            </button>
          </h2>

          <div className="max-h-[60vh] overflow-y-auto">
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full border-collapse">
                <thead className="sticky top-0 bg-gray-100">
                  <tr>
                    <th className="px-3 py-3 text-left text-sm font-medium">
                      S.No
                    </th>
                    <th className="px-3 py-3 text-left text-sm font-medium">
                      Values
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fieldData.map((field, index) => (
                    <tr key={field} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-3 text-sm text-gray-500">
                        {index + 1}
                      </td>
                      <td className="px-3 py-3 text-sm text-gray-800 break-all">
                        {formatKey(field)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCollectionFields(null);
    setSchemaFields(null);
    setOrphanedFields(null);
    setMissingFields(null);
  };
  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };
  const listings = records?.primaryConnection?.details
    ?.filter((record) => {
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
    })
    ?.sort((a, b) => {
      // Sort by hasOrphanedFields (true first), then by collectionName
      if (a.hasOrphanedFields === b.hasOrphanedFields) {
        return a.collectionName.localeCompare(b.collectionName);
      }
      return b.hasOrphanedFields ? 1 : -1;
    });

  const closeModal = () => {
    setModalState((prev) => ({
      ...prev,
      showOrphaned: false,
    }));
  };

  const customButtons = () => {
    return (
      <div className="px-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-1">
        <button
          type="button"
          onClick={openBulkConfirm}
          disabled={selectedData.length === 0 || isCleaningBulk}
          className="w-full sm:w-auto h-8 inline-flex items-center justify-center px-2 sm:px md:px-4 text-[10px] sm:text-xs md:text-sm lg:text-sm font-medium rounded-md shadow-sm text-white whitespace-nowrap transition-all duration-200 bg-red-500 hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:bg-red-300 disabled:cursor-not-allowed disabled:hover:bg-red-300"
        >
          {isCleaningBulk ? "Cleaning..." : "Clean Selected Models"}
        </button>

        <button
          type="button"
          onClick={openCleanAllConfirm}
          disabled={isCleaningAll}
          className={`w-full sm:w-auto h-8 inline-flex items-center justify-center px-2 sm:px-3 md:px-4 text-[10px] sm:text-xs md:text-sm lg:text-sm font-medium rounded-md shadow-sm text-white whitespace-nowrap cursor-pointer
      ${
        isCleaningAll
          ? "bg-red-400 cursor-not-allowed"
          : "bg-red-400 hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
      }`}
        >
          {isCleaningAll ? "Cleaning..." : "Clean All Models"}
        </button>
      </div>
    );
  };

  const [isCleaningAll, setIsCleaningAll] = useState(false);
  const [isCleaningBulk, setIsCleaningBulk] = useState(false);

  const openCleanSingleConfirm = (record) => {
    setSelectedRecord(record);
    setModalState((prev) => ({ ...prev, showCleanSingleConfirm: true }));
  };

  const closeCleanSingleConfirm = () => {
    setSelectedRecord(null);
    setModalState((prev) => ({ ...prev, showCleanSingleConfirm: false }));
  };

  const openCleanAllConfirm = () => {
    setModalState((prev) => ({ ...prev, showCleanAllConfirm: true }));
  };

  const closeCleanAllConfirm = () => {
    if (!isCleaningAll) {
      setModalState((prev) => ({ ...prev, showCleanAllConfirm: false }));
    }
  };

  const openBulkConfirm = () => {
    setModalState((prev) => ({ ...prev, showBulkConfirm: true }));
  };

  const closeBulkConfirm = () => {
    if (!isCleaningBulk) {
      setSelectedData([]);
      setModalState((prev) => ({ ...prev, showBulkConfirm: false }));
    }
  };
  const handleCleanSingle = async () => {
    if (!selectedRecord) return;

    setModalState((prev) => ({ ...prev, showCleanSingleConfirm: false }));

    try {
      const response = await api.post(
        `schema-sync/clean/${selectedRecord.modelName}?dryRun=false`
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message);
      } else {
        toast.error(response?.data?.message);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Something went wrong");
    } finally {
      setSelectedRecord(null);
      fetchListings();
    }
  };

  const handleCleanAll = async () => {
    setModalState((prev) => ({ ...prev, showCleanAllConfirm: false }));
    setIsCleaningAll(true);

    try {
      const response = await api.post(`schema-sync/clean-all?dryRun=false`);

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message);
      } else {
        toast.error(response?.data?.message);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Something went wrong");
    } finally {
      setIsCleaningAll(false);
      fetchListings();
    }
  };

  const handleBulkRecord = async () => {
    if (selectedData.length === 0) return;
    setIsCleaningBulk(true);
    setLoading(true);
    setModalState((prev) => ({
      ...prev,
      showBulkConfirm: false,
    }));

    const promises = selectedData.map(async (item) => {
      try {
        const res = await api.post(
          `schema-sync/clean/${item.modelName}?dryRun=false`
        );

        if (res.status === 200 || res.status === 201) {
          return { ok: true, modelName: item.modelName };
        }

        toast.error(
          `${item.modelName}: ${res?.data?.message || "Failed to clean"}`
        );
        return { ok: false, modelName: item.modelName };
      } catch (err) {
        toast.error(
          `${item.modelName}: ${
            err?.response?.data?.message || "Failed to clean"
          }`
        );
        return { ok: false, modelName: item.modelName };
      }
    });

    const results = await Promise.all(promises);
    const successModels = results.filter((r) => r.ok).map((r) => r.modelName);
    const successCount = successModels.length;
    const totalCount = selectedData.length;

    await fetchListings();
    setSelectedData([]);

    toast.success(
      `Cleaning completed: ${successCount} of ${totalCount} models cleaned successfully.`,
      { duration: 5000 }
    );
    setIsCleaningBulk(false);
    setLoading(false);
  };

  const syncOrphanedModel = async (records) => {
    setLoading(true);
    try {
      const response = await api.get(
        `schema-sync/orphaned/${records.modelName}`
      );

      if (response.status === 200 || response.status === 201) {
        toast.success(response?.data?.message);
        setComparisonData(response.data.data);
        setModalState((prev) => ({
          ...prev,
          showOrphaned: true,
        }));
      } else {
        toast.error(response?.data?.message);
        setComparisonData([]);
        setModalState((prev) => ({
          ...prev,
          showOrphaned: false,
        }));
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };
  const getRowClassName = (params) => {
    if (params && params.row.hasOrphanedFields) {
      return "bg-primary/20";
    }
  };
  return (
    <div>
      <Toaster />
      <PageHeader
        isAllowed={false}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <Store className="w-6 h-6" />
            Sync Schema
          </span>
        }
        handleRefresh={refreshMerchants}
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
        <CollectionFieldsModal
          open={isModalOpen}
          onClose={handleCloseModal}
          fieldData={
            selectedSchemaFields ||
            selectedCollectionFields ||
            orphanedFields ||
            missingFields ||
            []
          }
        />
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter = index + 1;
            const {
              collectionName,
              modelName,
              totalSchemaFields,
              totalCollectionFields,
              hasOrphanedFields,
              orphanedFields,
              missingFields,
              schemaFields,
              collectionFields,
            } = record;
            return {
              records: record,
              counter,
              collectionName,
              modelName,
              totalSchemaFields : totalSchemaFields || 0,
              totalCollectionFields: totalCollectionFields || 0,
              hasOrphanedFields,
              orphanedFields:orphanedFields || [],
              missingFields: missingFields || [],
              schemaFields,
              collectionFields,
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={records?.primaryConnection?.details?.totalModels}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
          pagination="No"
          AfterSearch={customButtons}
          getRowClass={getRowClassName}
        />
      </div>
      {modalState?.showOrphaned && (
        <OrphanedModal
          open={!modalState?.showOrphaned}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeModal}
          comparisonData={comparisonData}
        />
      )}

      {modalState.showCleanSingleConfirm && selectedRecord && (
        <Modal
          open={!modalState.showCleanSingleConfirm}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeCleanSingleConfirm}
          handleModalSubmit={handleCleanSingle}
          modalType="delete"
          deleteButtonText="Clean Record"
          className="max-w-md"
          title={`Clean ${selectedRecord.collectionName} Record`}
        >
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Are you sure you want to clean this {selectedRecord.modelName} ? This action cannot be undone.
          </p>
        </Modal>
      )}
      {modalState.showBulkConfirm && selectedData?.length > 0 && (
        <Modal
          open={!modalState.showBulkConfirm}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeBulkConfirm}
          handleModalSubmit={handleBulkRecord}
          modalType="delete"
          deleteButtonText="Clean Record"
          className="max-w-md"
          title={`Clean ${selectedData.length} Records`}
        >
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Are you sure you want to clean this record? This action cannot be
            undone.
          </p>
        </Modal>
      )}

      {modalState.showCleanAllConfirm && (
        <Modal
          open={!modalState.showCleanAllConfirm}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeCleanAllConfirm}
          handleModalSubmit={handleCleanAll}
          isLoading={isCleaningAll}
          modalType="delete"
          deleteButtonText="Clean All"
          className="max-w-md"
          title="Confirm Clean All"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to clean all records? This action cannot be
            undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
