import React, { useEffect, useState } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import { BadgeCheck } from "lucide-react";
import dayjs from "dayjs";
import DateRangeComp from "../../components/ui/DateRangePicker";
import { usersAdvSearchDrd } from "../../services/usersServices";
import FormSelectInput from "../../components/ui/FormSelectInput";
import exportReport from "../../components/exportReport";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
const CallLogs = () => {
  const user = JSON.parse(localStorage.getItem("user"));

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalRows, setTotalRows] = useState(null);
  const [usersDrd, setUsersDrd] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [dateRange, setDateRange] = useState({
    startDate: dayjs().subtract(7, "day").startOf("day").toDate(),
    endDate: new Date().toISOString().slice(0, 23) + "Z",
  });

  const [apiPayload, setApiPayload] = useState({
    startDate: dayjs().subtract(7, "day").startOf("day").toDate(),
    endDate: new Date().toISOString().slice(0, 23) + "Z",
    user_id: user?.user?._id,
    limit: 20,
    page: 1,
  });

  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState(null);
  const handlePlay = async (audio_filename) => {
    const audioElement = document.getElementById(audio_filename);
    if (audioElement) {
      if (currentlyPlayingAudio && currentlyPlayingAudio !== audioElement) {
        currentlyPlayingAudio.pause();
      }
      audioElement.play();
      setCurrentlyPlayingAudio(audioElement);
    }
  };

  const fetchData = async (apiPayload) => {
    setLoading(true);
    try {
      const response = await api.get("call_center/reports/call_log", {
        params: {
          limit: apiPayload?.perPage || apiPayload.limit,
          page: apiPayload?.page || apiPayload.page,
          user_id: apiPayload.user_id,
          ...(apiPayload.startDate != "" && {
            start_date: apiPayload.startDate,
          }),
          ...(apiPayload.endDate != "" && { end_date: apiPayload.endDate }),
        },
      });

      if (response.status === 200 || response.status === 201) {
        setTotalRows(response?.data?.data?.data?.pagination || 0);
        setRecords(response?.data?.data?.data?.data || []);
      } else {
        setRecords([]);
        toast.error("Failed to fetch call logs");
      }
    } catch (error) {
      console.error("Error fetching call logs:", error);
      setRecords([]);
      toast.error(
        error?.response?.data?.message || "Failed to fetch call logs"
      );
    } finally {
      setLoading(false);
    }
  };

  // Remove the useEffect that watches apiPayload to prevent duplicate calls
  // Initial data fetch is handled by the handlers

  const handleSearchClick = () => {
    const startDate = new Date(dateRange.startDate);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(dateRange.endDate);
    endDate.setHours(23, 59, 59, 999);

    const updatedPayload = {
      ...apiPayload,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      page: 1,
      refreshKey: Date.now(),
      user_id: apiPayload.user_id || user?.user?._id, // Ensure user ID is included
    };

    setApiPayload(updatedPayload);
    // We'll let the useEffect handle the API call
    fetchData(updatedPayload);
  };

  const handleSearchReset = () => {
    const defaultStartDate = dayjs().subtract(7, "day").startOf("day").toDate();
    const defaultEndDate = new Date();
    defaultEndDate.setHours(23, 59, 59, 999);

    setDateRange({
      startDate: defaultStartDate,
      endDate: defaultEndDate,
    });

    const resetPayload = {
      startDate: defaultStartDate.toISOString(),
      endDate: defaultEndDate.toISOString(),
      page: 1,
      perPage: 50,
      user_id: user?.user?._id,
      refreshKey: Date.now(),
    };

    setApiPayload(resetPayload);
    // We'll let the useEffect handle the API call
    fetchData(resetPayload);
  };

  const formatDuration = (input) => {
    let totalSeconds = 0;

    if (typeof input === "number") {
      totalSeconds = Math.floor(input * 3600);
    } else if (typeof input === "string") {
      const parts = input.split(":").map(Number);
      if (parts.length === 3)
        totalSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2) totalSeconds = parts[0] * 60 + parts[1];
      else totalSeconds = parseFloat(parts[0]);
    }

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);

    const parts = [];
    if (hours) parts.push(`${hours} hr${hours !== 1 ? "s" : ""}`);
    if (minutes) parts.push(`${minutes} min${minutes !== 1 ? "s" : ""}`);
    if (seconds || parts.length === 0)
      parts.push(`${seconds} sec${seconds !== 1 ? "s" : ""}`);

    return parts.join(" ");
  };

  const renderFilters = () => (
    <div className="flex justify-end w-full mt-2">
      <div className="flex flex-col md:flex-row items-end gap-3 w-full md:w-auto">
        <div className="flex flex-col md:flex-row items-end gap-3 w-full">
          <div className="w-full md:w-auto">
            <FormSelectInput
              name="user_id"
              options={usersDrd}
              valueProp="_id"
              labelProp="name"
              value={apiPayload.user_id}
              onChange={(val) => setApiPayload({ ...apiPayload, user_id: val })}
              defaultOption="Select User"
            />
          </div>
          <div className="w-full md:w-auto">
            <DateRangeComp
              inputClassName="!font-medium w-full bg-white dark:bg-gray-700 text-sm !py-2 !px-3 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary h-[38px] min-w-[250px]"
              pickerClassName="!right-0 !left-auto !top-12 z-10"
              dateRange
              onChange={(e) => {
                setDateRange({
                  startDate: e.selection.startDate,
                  endDate: e.selection.endDate,
                });
              }}
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
            />
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto justify-end">
          <button
            type="button"
            onClick={handleSearchClick}
            className="px-4 py-2 h-10 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary whitespace-nowrap"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleSearchReset}
            className="px-4 py-2 h-10 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary whitespace-nowrap"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );

  const customExportData = () => {
    if (!Array.isArray(records)) return [];

    const headers = [
      "Sr#",
      "CallerID Name",
      "Destination No",
      "Duration",
      "Caller Phone No.",
      "Call Date",
      "Hangup Cause",
      "Recording URL",
      "Status",
    ];

    const dataToExport = records.map((record, index) => ({
      serial: index + 1,
      caller_id_name: record?.caller_id_name || "N/A",
      destination_number: record?.destination_number || "N/A",
      duration:
        record?.duration != null && record.duration !== "0"
          ? formatDuration(record.duration)
          : "-",
      caller_id_number: record?.caller_id_number || "N/A",
      call_date: record?.start_stamp
        ? dayjs(record?.start_stamp).format("ddd, MMM D, YYYY")
        : "-",
      hangup_cause: record?.hangup_cause || "N/A",
      recording_url: record?.recording_url
        ? record?.recording_url
        : "No recording",
      status: record?.status
        ? record.status.charAt(0).toUpperCase() + record.status.slice(1)
        : "N/A",
    }));

    const fileName = `CallLogs_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Call Logs Report");
  };
  const getUsersAdvSearchDrd = async () => {
    try {
      const payload = {
        filters: {
          groupOp: "AND",
          rules: [
            {
              field: "dialer_user_info.extension_uuid",
              op: "isNotEmpty",
              data: null,
            },
          ],
        },
      };
      const response = await usersAdvSearchDrd(payload);
      if (response.status === 200 || response.status === 201) {
        const userOptions = response?.data?.data?.users?.map((user) => ({
          name: `${user?.personalInfo?.firstName} ${user?.personalInfo?.lastName}`,
          _id: user?._id,
        }));
        setUsersDrd(userOptions);
      } else {
        setUsersDrd([]);
        toast.error("Failed to fetch users");
      }
    } catch (err) {
      console.error("Error fetching countries:", err);
      toast.error(
        err?.response?.data?.message ||
          "An error occurred while fetching countries"
      );
    }
  };
  useEffect(() => {
    getUsersAdvSearchDrd();
  }, []);

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Caller ID Name",
      field: "caller_id_name",
      minWidth: 200,
      pinnable: true,
    },
    {
      headerName: "Destination No",
      field: "destination_number",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Duration",
      field: "duration",
      flex: 1,
      pinnable: true,
      filterable: true,
    },
    {
      headerName: "Caller Phone No.",
      field: "caller_id_number",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Call Date",
      field: "call_date",
      flex: 1,
      pinnable: true,
      minWidth: 180,
      filterable: true,
    },
    {
      headerName: "Hangup Cause",
      field: "hangup_cause",
      flex: 1,
      pinnable: true,
      minWidth: 100,
    },
    {
      headerName: "Recording URL",
      field: "recording_url",
      flex: 1,
      filterable: true,
      minWidth: 260,
      renderCell: (params) =>
        params?.row?.records?.recording_url ? (
          <audio
            id={params?.row?.records?.record_name}
            controls
            className="h-10 w-[250px] relative mt-1"
            onPlay={() => handlePlay(params?.row?.records?.record_name)}
          >
            {params?.row?.records?.recording_url && (
              <source
                src={params?.row?.records?.recording_url}
                type="audio/wav"
              />
            )}
          </audio>
        ) : (
          "No recording"
        ),
    },
    {
      headerName: "Status",
      field: "status",
      flex: 1,
      pinnable: true,
      minWidth: 100,
      renderCell: (params) =>
        params?.row?.records?.status ? (
          <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium capitalize">
            {params?.row?.records?.status}
          </span>
        ) : (
          <span className="px-2 py-1 rounded-full text-xs font-medium">
            N/A
          </span>
        ),
    },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
    fetchData({
      page: +params.page + 1,
      perPage: params.pageSize,
      startDate: apiPayload.startDate,
      endDate: apiPayload.endDate,
      user_id: apiPayload.user_id,
    });
  };
  const listings = records?.filter((record) => {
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
  });

  const getRowHeight = (params) => {
    const baseHeight = 40;
    const data = params?.model;
    if (data?.recording_url) {
      return baseHeight + 8;
    }
    return baseHeight;
  };

  // Initial data load
  useEffect(() => {
    fetchData(apiPayload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="p-4 md:p-6 w-full">
      <Toaster />
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <BadgeCheck className="w-6 h-6" /> Call Logs
          </span>
        }
        handleRefresh={handleSearchReset}
        isAllowed={false}
        exportButton={{ enabled: true, onClick: customExportData }}
        showFilters={showFilters}
        onFilterToggle={() => setShowFilters(!showFilters)}
      />

      {showFilters && (
        <div className="transition-all duration-200">{renderFilters()}</div>
      )}

      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter = index + 1;
            const {
              caller_id_name,
              destination_number,
              caller_id_number,
              start_stamp,
              hangup_cause,
              recording_url,
              status,
            } = record;
            return {
              records: record,
              counter,
              caller_id_name,
              destination_number,
              duration:
                record?.duration != null && record.duration !== "0"
                  ? formatDuration(record.duration)
                  : "-",
              caller_id_number,
              call_date: start_stamp
                ? dayjs(start_stamp).format("ddd, MMM D, YYYY h:mm A")
                : "-",
              hangup_cause,
              recording_url,
              status,
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={totalRows?.totalPages}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
          gridOptions={getRowHeight}
          maxRowsPerPage={100}
        />
      </div>
    </div>
  );
};

export default CallLogs;
