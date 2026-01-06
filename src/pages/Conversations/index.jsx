import React from "react";
import { Users, Edit, Trash } from "lucide-react";
import PageHeader from "../../components/PageHeader";
import MUIDataTable from "../../components/DataTable/muigrid";
import exportReport from "../../components/exportReport";
import conversationsData from "./mockData";

export default function Conversations() {
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [searchText, setSearchText] = React.useState("");

  const handleRefresh = () => {
    setPaginationModel((model) => ({ ...model }));
  };

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };

  const rows = conversationsData
    .filter((record) => {
      const q = searchText.toLowerCase();
      if (!q) return true;
      const values = [
        record.id,
        record.status,
        record.customer?.firstName,
        record.customer?.lastName,
        record.customer?.phone,
        record.customer?.email,
        record.actionInfo?.lastActionNote,
        record.assignment?.user,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return values.includes(q);
    })
    .map((r, index) => ({
      records: r,
      counter: index + 1,
      id: r.id,
      dateAdded: r.dateAdded,
      status: r.status,
      customer: r.customer,
      actionInfo: r.actionInfo,
      distribution: r.distribution,
      assignment: r.assignment,
    }));

  const labelValue = (label, value) => (
    <div className="text-sm leading-5">
      <span className="">{label} </span>
      <span className="">{value || "-"}</span>
    </div>
  );

  const columnDefs = [
    {
      headerName: "#",
      field: "counter",
      width: 70,
      filterable: false,
      headerAlign: "left",
      align: "left",
      renderCell: (params) => (
        <div className="h-full flex flex-col justify-center py-1">
          {params.row?.counter}
        </div>
      ),
      sortable: false,
      pinnable: false,
    },
    {
      headerName: "Action",
      field: "actions",
      minWidth: 100,
      renderCell: () => (
        <div className="flex items-center gap-2 h-full justify-center">
          <button
            className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
            title="Edit"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            className="  p-1.5 text-red-600 cursor-pointer hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
            title="Delete"
          >
            <Trash className="w-4 h-4" />
          </button>
        </div>
      ),
      // filterable: false,
      sortable: false,
      pinnable: false,
    },
    {
      headerName: "Date Added",
      field: "dateAdded",
      minWidth: 160,
      type: "string",
      filterable: true,
      headerAlign: "left",
      align: "left",
      valueGetter: (params) =>
        `${params.row?.dateAdded?.date || ""} ${
          params.row?.dateAdded?.time || ""
        }`.trim(),
      renderCell: (params) => (
        <div className="text-[12px] leading-5 whitespace-normal break-words h-full flex flex-col justify-center py-1">
          {labelValue("Date -", params.row?.dateAdded?.date)}
          {labelValue("Time -", params.row?.dateAdded?.time)}
        </div>
      ),
      sortable: false,
      // filterable: false,
    },
    {
      headerName: "ID",
      field: "id",
      minWidth: 90,
      filterable: false,
      headerAlign: "left",
      align: "left",
      renderCell: (params) => (
        <div className="h-full flex flex-col justify-center py-1">
          {params.value}
        </div>
      ),
    },
    {
      headerName: "Status",
      field: "status",
      minWidth: 100,
      headerAlign: "left",
      align: "left",
      renderCell: (params) => (
        <div className="h-full flex flex-col justify-center py-1">
          <span className="badge-flag text-[11px] font-semibold">
            <span className="badge-flag-text">{params.value}</span>
          </span>
        </div>
      ),
      // filterable: false,
      sortable: false,
    },
    {
      headerName: "Customer Info",
      field: "customer",
      flex: 1,
      minWidth: 260,
      type: "string",
      filterable: true,
      headerAlign: "left",
      align: "left",
      valueGetter: (params) => {
        const c = params.row?.customer || {};
        return [c.firstName, c.lastName, c.phone, c.email]
          .filter(Boolean)
          .join(" ");
      },
      renderCell: (params) => (
        <div className="whitespace-normal break-words h-full flex flex-col justify-center py-1">
          {labelValue(
            "First Name -",
            `${params.row?.customer?.firstName || "-"}`
          )}
          {labelValue("Last Name -", params.row?.customer?.lastName)}
          {labelValue("Phone No -", params.row?.customer?.phone)}
          {labelValue("Email ID -", params.row?.customer?.email)}
        </div>
      ),
      sortable: false,
    },
    {
      headerName: "Action Info",
      field: "actionInfo",
      flex: 1,
      minWidth: 300,
      type: "string",
      filterable: true,
      headerAlign: "left",
      align: "left",
      valueGetter: (params) => {
        const a = params.row?.actionInfo || {};
        return [a.actionCount, a.lastActionNote, a.lastActionDate, a.timeZone]
          .filter((v) => v !== undefined && v !== null && v !== "")
          .join(" ");
      },
      renderCell: (params) => (
        <div className="whitespace-normal break-words h-full flex flex-col justify-center py-1">
          {labelValue("Action Count -", params.row?.actionInfo?.actionCount)}
          {labelValue(
            "Last Action Note -",
            params.row?.actionInfo?.lastActionNote
          )}
          {labelValue(
            "Last Action Date -",
            params.row?.actionInfo?.lastActionDate
          )}
          {labelValue("Time Zone -", params.row?.actionInfo?.timeZone)}
        </div>
      ),
      sortable: false,
    },
    {
      headerName: "Distribution",
      field: "distribution",
      flex: 1,
      minWidth: 280,
      type: "string",
      filterable: true,
      headerAlign: "left",
      align: "left",
      valueGetter: (params) => {
        const d = params.row?.distribution || {};
        return [d.user, d.date, d.by].filter(Boolean).join(" ");
      },
      renderCell: (params) => (
        <div className="whitespace-normal break-words h-full flex flex-col justify-center py-1">
          {labelValue("Distribution User -", params.row?.distribution?.user)}
          {labelValue("Distribution Date -", params.row?.distribution?.date)}
          {labelValue(
            "Last Distribution Date -",
            params.row?.distribution?.date
          )}
          {labelValue("Last Distribution By -", params.row?.distribution?.by)}
        </div>
      ),
      sortable: false,
    },
    {
      headerName: "Assignment",
      field: "assignment",
      flex: 1,
      minWidth: 300,
      type: "string",
      filterable: true,
      headerAlign: "left",
      align: "left",
      valueGetter: (params) => {
        const a = params.row?.assignment || {};
        return [
          a.user,
          a.assignmentDate,
          a.lastAssignmentDate,
          a.lastAssignmentBy,
        ]
          .filter(Boolean)
          .join(" ");
      },
      renderCell: (params) => (
        <div className="whitespace-normal break-words h-full flex flex-col justify-center py-1">
          {labelValue("Assignment User -", params.row?.assignment?.user)}
          {labelValue(
            "Assignment Date -",
            params.row?.assignment?.assignmentDate
          )}
          {labelValue(
            "Last Assignment Date -",
            params.row?.assignment?.lastAssignmentDate
          )}
          {labelValue(
            "Last Assignment By -",
            params.row?.assignment?.lastAssignmentBy
          )}
        </div>
      ),
      sortable: false,
    },
  ];

  const customExportData = () => {
    const headers = [
      "Sr#",
      "ID",
      "Status",
      "Customer First Name",
      "Customer Last Name",
      "Customer Phone",
      "Customer Email",
      "Action Count",
      "Last Action Note",
      "Last Action Date",
      "Time Zone",
      "Distribution User",
      "Distribution Date",
      "Assignment User",
      "Assignment Date",
    ];

    const dataToExport = rows.map((r, index) => ({
      serial: index + 1,
      id: r.id,
      status: r.status,
      customerFirstName: r.customer?.firstName || "-",
      customerLastName: r.customer?.lastName || "-",
      customerPhone: r.customer?.phone || "-",
      customerEmail: r.customer?.email || "-",
      actionCount: r.actionInfo?.actionCount ?? "-",
      lastActionNote: r.actionInfo?.lastActionNote || "-",
      lastActionDate: r.actionInfo?.lastActionDate || "-",
      timeZone: r.actionInfo?.timeZone || "-",
      distributionUser: r.distribution?.user || "-",
      distributionDate: r.distribution?.date || "-",
      assignmentUser: r.assignment?.user || "-",
      assignmentDate: r.assignment?.assignmentDate || "-",
    }));

    exportReport(
      dataToExport,
      headers,
      `Conversations_${new Date().toISOString().slice(0, 10)}`,
      "Conversations Report"
    );
  };

  return (
    <div>
      <PageHeader
        onClick={() => {
          // placeholder for Add New action
          console.log("Add New conversation clicked");
        }}
        title={
          <span className="flex items-center gap-2">
            <Users className="w-4 lg:w-6 h-4 lg:h-6" /> Conversations
          </span>
        }
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={handleRefresh}
      />

      <div className="bg-white  dark:bg-gray-900  my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={rows}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={rows.length}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
          gridOptions={() => "auto"}
        />
      </div>
    </div>
  );
}
