import React, { useState, useEffect, useMemo } from "react";
import PageHeader from "../../components/PageHeader";
import MUIDataTable from "../../components/DataTable/muigrid";
import { ClipboardList, Edit, Trash } from "lucide-react";
import mockData from "./mockData.json";

export default function JobProgressReport() {
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 50,
    page: 1,
  });

  useEffect(() => {
    fetchJobData();
  }, []);

  const fetchJobData = () => {
    setLoading(true);
    try {
      setRecords(Array.isArray(mockData) ? mockData : []);
    } finally {
      setLoading(false);
    }
  };

  const listings = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return records;
    const match = (val) => {
      if (val == null) return false;
      if (typeof val === "string" || typeof val === "number")
        return String(val).toLowerCase().includes(q);
      if (Array.isArray(val)) return val.some(match);
      if (typeof val === "object") return Object.values(val).some(match);
      return false;
    };
    return records.filter((r) => match(r));
  }, [records, searchText]);
  const handleView = (record) => {
    console.log("View record:", record);
    // Implement view functionality
  };
  const handleEdit = (record) => {
    console.log("Edit record:", record);
    // Implement edit functionality
  };

  const handleDelete = (record) => {
    console.log("Delete record:", record);
    // Implement delete functionality
  };

  const renderActions = (record) => (
    <div className="flex items-center justify-center gap-1 mt-2">
      <button
        onClick={() => handleEdit(record)}
        className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
        title="Edit Record"
      >
        <Edit className="w-4 h-4" />
      </button>
      <button
        onClick={() => handleDelete(record)}
        className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
        title="Delete Record"
      >
        <Trash className="w-4 h-4" />
      </button>
    </div>
  );

  const columnDefs = useMemo(
    () => [
      { headerName: "#", field: "counter", width: 70, filterable: false },
      {
        headerName: "Actions",
        field: "actions",
        renderCell: (params) => renderActions(params.row.records),
        minWidth: 130,
        filterable: false,
        sortable: false,
      },
      {
        headerName: "Vendor Name",
        field: "vendor_name",
        minWidth: 180,
        flex: 1,
        pinnable: true,
      },
      {
        headerName: "Total Jobs",
        field: "total_jobs",
        minWidth: 120,
        flex: 1,
      },
      {
        headerName: "Done verified",
        field: "done_verified",
        minWidth: 130,
        flex: 1,
      },
      {
        headerName: "vishnuTesting1",
        field: "vishnu_testing1",
        minWidth: 150,
        flex: 1,
      },
      {
        headerName: "Done Verified",
        field: "done_verified_2",
        minWidth: 140,
        flex: 1,
      },
      {
        headerName: "Submitted",
        field: "submitted",
        minWidth: 130,
        flex: 1,
      },
      {
        headerName: "Appointment",
        field: "appointment",
        minWidth: 140,
        flex: 1,
      },
      {
        headerName: "Estimates",
        field: "estimates",
        minWidth: 120,
        flex: 1,
      },
      {
        headerName: "Done",
        field: "done",
        minWidth: 100,
        flex: 1,
      },
    ],
    []
  );

  const items = useMemo(
    () =>
      (listings || []).map((r, idx) => ({
        records: r,
        counter:
          (paginationModel.page - 1) * paginationModel.pageSize + idx + 1,
        vendor_name: r?.vendor_name || "-",
        total_jobs: r?.total_jobs ?? 0,
        done_verified: r?.done_verified ?? 0,
        vishnu_testing1: r?.vishnu_testing1 ?? 0,
        done_verified_2: r?.done_verified_2 ?? 0,
        submitted: r?.submitted || "-",
        appointment: r?.appointment || "-",
        estimates: r?.estimates || "-",
        done: r?.done || "-",
      })),
    [listings, paginationModel]
  );

  const handlePageSizeChange = (newPageSize) =>
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  const handlePageChange = (params) =>
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });

  const handleRefresh = () => {
    fetchJobData();
  };

  return (
    <div>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <ClipboardList className="w-6 h-6" /> Job Progress Report
          </span>
        }
        handleRefresh={handleRefresh}
      />

      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={items}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={items?.length}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>
    </div>
  );
}
