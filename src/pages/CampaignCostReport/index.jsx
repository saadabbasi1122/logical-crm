import React, { useMemo, useState, useEffect } from "react";
import PageHeader from "../../components/PageHeader";
import MUIDataTable from "../../components/DataTable/muigrid";
import { ChartBarStacked } from "lucide-react";
import mockData from "./mockData.json";

export default function CampaignCostReport() {
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 50,
    page: 1,
  });
  const [records, setRecords] = useState([]);

  useEffect(() => {
    setLoading(true);
    try {
      setRecords(Array.isArray(mockData) ? mockData : []);
    } finally {
      setLoading(false);
    }
  }, []);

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

  const columnDefs = useMemo(
    () => [
      { headerName: "#", field: "counter", width: 10, filterable: false },
      { headerName: "Date", field: "date", minWidth: 160, flex: 1 },
      {
        headerName: "# Paid Calls\n(1 min and above)",
        field: "paid_calls",
        minWidth: 160,
        flex: 1,
      },
      {
        headerName: "No. of Converted Jobs",
        field: "converted_jobs",
        minWidth: 160,
        flex: 1,
      },
      { headerName: "Job Status", field: "job_status", minWidth: 120, flex: 1 },
      {
        headerName: "Number of Successful Jobs",
        field: "successful_jobs",
        minWidth: 200,
        flex: 1.2,
      },
      {
        headerName: "Gross Profit",
        field: "gross_profit",
        minWidth: 120,
        flex: 1,
        valueFormatter: ({ value }) =>
          `$${(Number.isFinite(Number(value)) ? Number(value) : 0).toFixed(2)}`,
      },
      {
        headerName: "Vendor Payment",
        field: "vendor_payment",
        minWidth: 140,
        flex: 1,
        valueFormatter: ({ value }) =>
          `$${(Number.isFinite(Number(value)) ? Number(value) : 0).toFixed(2)}`,
      },
      {
        headerName: "Queue Charges",
        field: "queue_charges",
        minWidth: 130,
        flex: 1,
        valueFormatter: ({ value }) =>
          `$${(Number.isFinite(Number(value)) ? Number(value) : 0).toFixed(2)}`,
      },
      {
        headerName: "Company Profit",
        field: "company_profit",
        minWidth: 140,
        flex: 1,
        valueFormatter: ({ value }) =>
          `$${(Number.isFinite(Number(value)) ? Number(value) : 0).toFixed(2)}`,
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
        date: r?.date || "-",
        paid_calls: r?.paid_calls ?? 0,
        converted_jobs: r?.converted_jobs ?? 0,
        job_status: r?.job_status ?? 0,
        successful_jobs: r?.successful_jobs ?? 0,
        gross_profit: r?.gross_profit ?? 0,
        vendor_payment: r?.vendor_payment ?? 0,
        queue_charges: r?.queue_charges ?? 0,
        company_profit: r?.company_profit ?? 0,
      })),
    [listings, paginationModel]
  );

  const totals = useMemo(() => {
    const sum = (key) =>
      items.reduce((acc, r) => acc + (Number(r[key]) || 0), 0);
    return {
      date: "Total",
      paid_calls: sum("paid_calls"),
      converted_jobs: sum("converted_jobs"),
      job_status: sum("job_status"),
      successful_jobs: sum("successful_jobs"),
      gross_profit: sum("gross_profit"),
      vendor_payment: sum("vendor_payment"),
      queue_charges: sum("queue_charges"),
      company_profit: sum("company_profit"),
    };
  }, [items]);

  // Append a visible totals row as the last row in the grid
  const itemsWithTotal = useMemo(() => {
    const totalRow = {
      id: "total-row",
      isTotal: true,
      records: null,
      counter: "",
      date: totals.date,
      paid_calls: totals.paid_calls,
      converted_jobs: totals.converted_jobs,
      job_status: totals.job_status,
      successful_jobs: totals.successful_jobs,
      gross_profit: totals.gross_profit,
      vendor_payment: totals.vendor_payment,
      queue_charges: totals.queue_charges,
      company_profit: totals.company_profit,
    };
    return [...items, totalRow];
  }, [items, totals]);

  const getRowClass = (params) =>
    params?.row?.isTotal ? "bg-gray-100 dark:bg-gray-800 font-semibold" : "";

  const handlePageSizeChange = (newPageSize) =>
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  const handlePageChange = (params) =>
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });

  return (
    <div>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <ChartBarStacked className="w-6 h-6" /> Campaign Cost Report
          </span>
        }
      />

      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={itemsWithTotal}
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
          getRowClass={getRowClass}
          CustomFooter={() => (
            <div className="w-full px-4 py-2 border-t text-sm flex gap-2">
              <div className="flex-1 font-semibold">{totals.date}</div>
              <div className="min-w-[160px] text-right">
                {totals.paid_calls}
              </div>
              <div className="min-w-[160px] text-right">
                {totals.converted_jobs}
              </div>
              <div className="min-w-[120px] text-right">
                {totals.job_status}
              </div>
              <div className="min-w-[200px] text-right">
                {totals.successful_jobs}
              </div>
              <div className="min-w-[120px] text-right">
                ${totals.gross_profit.toFixed(2)}
              </div>
              <div className="min-w-[140px] text-right">
                ${totals.vendor_payment.toFixed(2)}
              </div>
              <div className="min-w-[130px] text-right">
                ${totals.queue_charges.toFixed(2)}
              </div>
              <div className="min-w-[140px] text-right">
                ${totals.company_profit.toFixed(2)}
              </div>
            </div>
          )}
          foterProps={{}}
        />
      </div>
    </div>
  );
}
