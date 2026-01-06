import React, { useState, useEffect, useMemo } from "react";
import PageHeader from "../../components/PageHeader";
import MUIDataTable from "../../components/DataTable/muigrid";
import CustomSelect from "../../components/ui/CustomSelect";
import { DollarSign, Edit3, Edit, Trash } from "lucide-react";
import mockData from "./mockData.json";

export default function QuotePricing() {
  const [loading, setLoading] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState("Towing");
  const [selectedService, setSelectedService] = useState("Towing");
  const [selectedCOD, setSelectedCOD] = useState("cod12to8"); // Track selected COD timeframe
  const [pricingData, setPricingData] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 25,
    page: 1,
  });

  // Industry options
  const industryOptions = [
    { id: 1, name: "Towing" },
    { id: 2, name: "Roadside Assistance" },
    { id: 3, name: "Auto Repair" },
    { id: 4, name: "Emergency Services" },
  ];

  // Service options
  const serviceOptions = [
    { id: 1, name: "Towing" },
    { id: 2, name: "Jump Start" },
    { id: 3, name: "Tire Change" },
    { id: 4, name: "Lockout Service" },
    { id: 5, name: "Fuel Delivery" },
  ];

  useEffect(() => {
    setLoading(true);
    try {
      const data = Array.isArray(mockData) ? mockData : [];
      setPricingData(data);
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePriceChange = (rowId, region, value) => {
    setPricingData((prevData) =>
      prevData.map((item) => {
        if (item.id === rowId) {
          return {
            ...item,
            [selectedCOD]: {
              ...item[selectedCOD],
              [region]: parseInt(value) || 0,
            },
          };
        }
        return item;
      })
    );
  };

  // Column definitions for MUI DataTable - Dynamic based on selected COD
  const columnDefs = useMemo(
    () => [
      { headerName: "#", field: "counter", width: 60, filterable: false },
      {
        headerName: "ACTIONS",
        field: "actions",
        width: 120,
        filterable: false,
        sortable: false,
        renderCell: (params) => {
          const record = params.row.records;
          return (
            <div className="flex items-center justify-start gap-2 mt-1">
              <button
                onClick={() => handleEdit(record)}
                className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
                title="Edit"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(record)}
                className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
                title="Delete"
              >
                <Trash className="w-4 h-4" />
              </button>
            </div>
          );
        },
      },
      { headerName: "DISTANCE", field: "distance", minWidth: 120, flex: 1 },
      {
        headerName: "ALL STATES ($)",
        field: "allStates",
        minWidth: 180,
        flex: 1,
      },
      {
        headerName: "NEW YORK/NEW JERSEY ($)",
        field: "newYorkNewJersey",
        minWidth: 220,
        flex: 1,
      },
      {
        headerName: "LOS ANGELES COUNTY ($)",
        field: "losAngelesCounty",
        minWidth: 220,
        flex: 1,
      },
    ],
    [selectedCOD]
  );

  const handleAddNew = () => {
    console.log("Add New pricing clicked");
    // Implement add new functionality
  };

  const handleEdit = (row) => {
    console.log("Edit pricing:", row);
    // Implement edit functionality
    // You can open a modal here with the row data
  };

  const handleDelete = (row) => {
    if (
      window.confirm(
        `Are you sure you want to delete pricing for ${row.distance}?`
      )
    ) {
      setPricingData((prevData) =>
        prevData.filter((item) => item.id !== row.id)
      );
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    // Simulate refresh
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  };

  // Transform pricing data for MUI table - Dynamic based on selected COD
  const items = useMemo(
    () =>
      (pricingData || []).map((row, idx) => ({
        records: row,
        counter:
          (paginationModel.page - 1) * paginationModel.pageSize + idx + 1,
        id: row.id,
        distance: row.distance,
        allStates: row[selectedCOD]?.allStates || 0,
        newYorkNewJersey: row[selectedCOD]?.newYorkNewJersey || 0,
        losAngelesCounty: row[selectedCOD]?.losAngelesCounty || 0,
      })),
    [pricingData, paginationModel, selectedCOD]
  );

  const handlePageSizeChange = (newPageSize) =>
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  const handlePageChange = (params) =>
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });

  return (
    <div>
      <PageHeader
        title={
          <span className="flex items-center gap-2 text-sm lg:text-xl ">
            <DollarSign className="w-6 h-6" /> Quote Pricing Listing
          </span>
        }
        onClick={handleAddNew}
        buttonTitle="Add New"
        handleRefresh={handleRefresh}
      />

      {/* Filters Section */}
      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded-lg p-5 shadow-sm">
        <div className="flex  sm:flex-row gap-4 items-start sm:items-end">
          <div className="flex-1">
            <CustomSelect
              name="industry"
              label="Select Industry"
              options={industryOptions}
              valueProp="id"
              labelProp="name"
              value={
                industryOptions.find((opt) => opt.name === selectedIndustry)
                  ?.id || ""
              }
              onChange={(value) => {
                const industry = industryOptions.find(
                  (opt) => opt.id === parseInt(value)
                );
                setSelectedIndustry(industry?.name || "");
              }}
              className="w-full"
            />
          </div>
          <div className="flex-1">
            <CustomSelect
              name="service"
              label="Select Services"
              options={serviceOptions}
              valueProp="id"
              labelProp="name"
              value={
                serviceOptions.find((opt) => opt.name === selectedService)
                  ?.id || ""
              }
              onChange={(value) => {
                const service = serviceOptions.find(
                  (opt) => opt.id === parseInt(value)
                );
                setSelectedService(service?.name || "");
              }}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* COD Timeframe Tabs */}
      <div className="bg-white dark:bg-gray-900 border rounded-t-lg flex justify-between lg:justify-start  gap-2 lg:gap-3 p-3 shadow-sm">
        <button
          onClick={() => setSelectedCOD("cod12to8")}
          className={`flex items-center gap-2 px-3 lg:px-5 py-2.5 rounded-lg font-medium transition-all duration-200 text-xs lg:text-normal ${
            selectedCOD === "cod12to8"
              ? "bg-primary text-white shadow-md transform scale-105"
              : "bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200"
          }`}
        >
          <span>COD (12 AM to 8 PM)</span>
          <Edit3 size={16} />
        </button>
        <button
          onClick={() => setSelectedCOD("cod8to12")}
          className={`flex items-center gap-2 px-3 lg:px-5 py-2.5 rounded-lg font-medium transition-all duration-200 text-xs lg:text-normal ${
            selectedCOD === "cod8to12"
              ? "bg-primary text-white shadow-md transform scale-105"
              : "bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200"
          }`}
        >
          <span>COD (8 PM to 12 AM)</span>
          <Edit3 size={16} />
        </button>
      </div>

      {/* Pricing Table */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-b">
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
