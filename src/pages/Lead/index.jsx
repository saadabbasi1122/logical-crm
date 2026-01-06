import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import MUIDataTable from "../../components/DataTable/muigrid";
import { Toaster } from "react-hot-toast";
import { LucideAudioWaveform, Edit, Trash } from "lucide-react";
import jsonLeads from "./mockData.json";

export default function Lead() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 50,
    page: 1,
  });

  const refreshData = () => {};
  const handleExport = () => {};
  const openCreateModal = () => navigate("/lead/create");
  const openUpdateModal = (record) => {};
  const openDeleteModal = (record) => {};

  // Mock data from JSON file
  const mockLeads = useMemo(() => jsonLeads, []);

  const listings = useMemo(() => {
    const q = (searchText || "").toLowerCase();
    if (!q) return mockLeads;
    const match = (val) => {
      if (val == null) return false;
      if (typeof val === "string" || typeof val === "number")
        return String(val).toLowerCase().includes(q);
      if (Array.isArray(val)) return val.some(match);
      if (typeof val === "object") return Object.values(val).some(match);
      return false;
    };
    return mockLeads.filter((row) => match(row));
  }, [mockLeads, searchText]);

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      minWidth: 110,
      filterable: false,
      renderCell: (params) => (
        <div className="flex items-center justify-start gap-2 mt-1">
          <button
            onClick={() => openUpdateModal(params.row)}
            className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
            title="Edit Lead"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => openDeleteModal(params.row)}
            className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
            title="Delete"
          >
            <Trash className="w-4 h-4" />
          </button>
        </div>
      ),
    },
    { headerName: "Lead", field: "id", minWidth: 110, filterable: false },

    { headerName: "Created By", field: "created_by", flex: 1, pinnable: true },
    { headerName: "Name", field: "name", flex: 1, pinnable: true },
    { headerName: "Phone", field: "phone", flex: 1, pinnable: true },
    {
      headerName: "Action Info",
      field: "action_info",
      flex: 1.2,
      minWidth: 220,
    },
    { headerName: "Converted At", field: "converted_at", minWidth: 120 },
    { headerName: "Status", field: "status", flex: 1 },
    { headerName: "Recording", field: "recording", flex: 1 },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openCreateModal}
        buttonTitle="Create Lead"
        title={
          <span className="flex items-center gap-2">
            <LucideAudioWaveform className="w-6 h-6" /> Lead
          </span>
        }
        handleRefresh={refreshData}
        exportButton={{ enabled: true, onClick: handleExport }}
      />
      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings.map((record, index) => ({
            ...record,
            records: record,
            counter: index + 1,
          }))}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={listings.length}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>
    </div>
  );
}
