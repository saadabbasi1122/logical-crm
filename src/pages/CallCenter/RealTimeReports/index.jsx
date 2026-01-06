import React, { useEffect, useState, useRef, useCallback } from "react";
import api from "../../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import { BadgeCheck, RefreshCw } from "lucide-react";
import FormSelectInput from "../../../components/ui/FormSelectInput";
import MUIDataTable from "../../../components/DataTable/muigrid";
import PageHeader from "../../../components/PageHeader";
import { useSearchParams } from "react-router-dom";
export default function RealTimeReports() {
  const [searchParams] = useSearchParams();
  const [searchText, setSearchText] = useState("");
  const [ccQueueRecords, setCCQueueRecords] = useState([]);
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [queryOptions, setQueryOptions] = React.useState({
    groupOp: "",
    rules: [],
  });
  const [realTimeReports, setRealTimeReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [refreshInterval, setRefreshInterval] = useState(0); // 0 means no auto-refresh
  const refreshTimer = useRef(null);
  const handleQueueChange = (selected) => {
    setSelectedQueueId(selected);
    if (selected) {
      const selectedQueueObj = ccQueueRecords?.find(
        (queue) => queue.call_center_queue_uuid === selected
      );
      getListings(selectedQueueObj);
    } else {
      setSelectedQueueId(null);
      setRealTimeReports([]);
    }
  };

  const getListings = useCallback(async (selectedQueueObj) => {
    if (!selectedQueueObj) return;

    setLoading(true);
    try {
      const payload = {
        queue_uuid: selectedQueueObj?.call_center_queue_uuid,
        queue_extension: selectedQueueObj?.queue_extension,
        domain_name: selectedQueueObj?.queue_context,
      };
      const response = await api.post(
        "call_center/reports/realtime-report",
        payload
      );

      if (response.status === 200 || response.status === 201) {
        setRealTimeReports(response?.data?.data?.data?.data);
      } else {
        toast.error("Failed to fetch real time reports");
        setRealTimeReports([]);
      }
    } catch (error) {
      setRealTimeReports([]);
      console.error("Error fetching real time reports:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch real time reports"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCCQueueData = async () => {
    try {
      const response = await api.get("call_center/cc_queue", {
        params: {
          per_page: 100,
          page: 1,
        },
      });
      if (response.status === 200 || response.status === 201) {
        setCCQueueRecords(response?.data?.data?.data?.data || []);
      } else {
        setCCQueueRecords([]);
        toast.error("Failed to fetch call queue");
      }
    } catch (error) {
      console.error("Error fetching call queue:", error);
      setCCQueueRecords([]);
      toast.error(
        error?.response?.data?.error?.error || "Failed to fetch call queue"
      );
    }
  };

  // Setup auto-refresh effect
  useEffect(() => {
    // Clear any existing interval
    if (refreshTimer.current) {
      clearInterval(refreshTimer.current);
      refreshTimer.current = null;
    }

    // Set up new interval if refreshInterval is greater than 0
    if (refreshInterval > 0 && selectedQueueId) {
      const selectedQueueObj = ccQueueRecords?.find(
        (queue) => queue.call_center_queue_uuid === selectedQueueId
      );

      if (selectedQueueObj) {
        refreshTimer.current = setInterval(() => {
          getListings(selectedQueueObj);
        }, refreshInterval * 1000);
      }
    }

    // Clear interval on component unmount or when dependencies change
    return () => {
      if (refreshTimer.current) {
        clearInterval(refreshTimer.current);
      }
    };
  }, [refreshInterval, selectedQueueId, ccQueueRecords, getListings]);

  useEffect(() => {
    fetchCCQueueData();
  }, []);

  useEffect(() => {
    if (ccQueueRecords.length > 0) {
      // Check if ccQueueId is available in URL parameters
      const urlQueueId = searchParams.get("cc_queue_id");

      if (urlQueueId) {
        // If ccQueueId is in URL, use that
        const selectedQueueObj = ccQueueRecords?.find(
          (queue) => queue.call_center_queue_uuid === urlQueueId
        );
        if (selectedQueueObj) {
          setSelectedQueueId(urlQueueId);
          getListings(selectedQueueObj);
        }
      } else if (!selectedQueueId) {
        // If no ccQueueId in URL and no selectedQueueId, use first queue
        const firstQueue = ccQueueRecords[0];
        setSelectedQueueId(firstQueue.call_center_queue_uuid);
        getListings(firstQueue);
      }
    }
    //eslint-disable-next-line
  }, [ccQueueRecords, searchParams]);

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    { headerName: "Agent", field: "agent_name", flex: 1 },
    { headerName: "Extension", field: "agent_id", flex: 1 },
    { headerName: "Status", field: "agent_status", flex: 1 },
    { headerName: "Call Status", field: "agent_state", flex: 1 },
    { headerName: "Missed Calls", field: "no_answer_count", flex: 1 },
    { headerName: "Answered Calls", field: "calls_answered", flex: 1 },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };

  const handleNewFilter = () => {
    setPaginationModel({ pageSize: paginationModel.pageSize, page: 1 });
    let payload = {
      page: 1,
      size: paginationModel.pageSize,
    };
    if (queryOptions.groupOp && queryOptions.rules.length > 0) {
      payload.filters = queryOptions;
    }
  };

  const refreshOptions = [
    { value: 0, label: "No auto-refresh" },
    { value: 2, label: "Refresh every 2 seconds" },
    { value: 5, label: "Refresh every 5 seconds" },
    { value: 10, label: "Refresh every 10 seconds" },
    { value: 15, label: "Refresh every 15 seconds" },
    { value: 20, label: "Refresh every 20 seconds" },
  ];

  const CustomComponent = () => {
    return (
      <div className="flex items-center gap-2">
        {refreshInterval > 0 && (
          <span className="ml-2 text-md text-black flex items-center">
            <span className="animate-spin mr-1">
              <RefreshCw className="w-4 h-4" />
            </span>
            Auto-refreshing every {refreshInterval}s
          </span>
        )}
        <div>
          <FormSelectInput
            name="queue"
            options={ccQueueRecords}
            valueProp="call_center_queue_uuid"
            labelProp="queue_name"
            value={selectedQueueId}
            onChange={handleQueueChange}
            defaultOption="Select CC Queue"
            className="!rounded-sm"
            disabled={ccQueueRecords.length === 0}
          />
        </div>
        <div>
          <FormSelectInput
            name="refreshInterval"
            options={refreshOptions}
            valueProp="value"
            labelProp="label"
            value={refreshInterval}
            onChange={(value) => setRefreshInterval(parseInt(value))}
            className="!rounded-sm text-sm"
            disabled={!selectedQueueId}
            defaultOption="Select Refresh Interval"
          />
        </div>
      </div>
    );
  };
  const customExportData = () => {};

  const refreshListing = () => {
    if (ccQueueRecords.length > 0 && !selectedQueueId) {
      const firstQueue = ccQueueRecords[0];
      setSelectedQueueId(firstQueue.call_center_queue_uuid);
      getListings(firstQueue);
    }
  };
  return (
    <div>
      <Toaster />
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <BadgeCheck className="w-6 h-6" /> Real Time Reports
          </span>
        }
        exportButton={{ enabled: false, onClick: customExportData }}
        handleRefresh={() => {
          setRefreshInterval(0);
          if (selectedQueueId) {
            const selectedQueueObj = ccQueueRecords?.find(
              (queue) => queue.call_center_queue_uuid === selectedQueueId
            );
            if (selectedQueueObj) {
              getListings(selectedQueueObj);
            }
          } else {
            refreshListing();
          }
        }}
        isAllowed={false}
        CustomComponent={CustomComponent}
      />
      <div className="bg-white my-3 ">
        <h1 className="text-lg font-semibold ml-5">Agents</h1>
        <MUIDataTable
          columnDefs={columnDefs}
          items={realTimeReports?.agents?.map((record, index) => {
            let counter = index + 1;
            const {
              agent_name,
              agent_id,
              agent_status,
              agent_state,
              no_answer_count,
              calls_answered,
            } = record;
            return {
              records: record,
              counter,
              agent_name,
              agent_id,
              agent_status,
              agent_state,
              no_answer_count,
              calls_answered,
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={realTimeReports?.agents?.length}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
         //isLoading={loading}
          //onFilterModelChange={onFilterChange}
          searchable="No"
          pagination="No"
          paginationMode="client"
          disableColumnMenu="No"
          handleNewFilter={handleNewFilter}
          height="40vh"
        />
      </div>
      <div className="bg-white my-3 ">
        <h1 className="text-lg font-semibold ml-5">Calls in Queue</h1>
        <MUIDataTable
          columnDefs={[
            { headerName: "#", field: "counter", width: 10, filterable: false },
            { headerName: "Customer Phone", field: "cid_number", flex: 1 },
            { headerName: "Customer Name", field: "cid_name", flex: 1 },
            { headerName: "Call Status", field: "state", flex: 1 },
          ]}
          items={realTimeReports?.queueMembers?.map((record, index) => {
            let counter = index + 1;
            const { cid_number, cid_name, state } = record;
            return {
              records: record,
              counter,
              cid_number,
              cid_name,
              state,
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={realTimeReports?.queueMembers?.length}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          //isLoading={loading}
          searchable="No"
          pagination="No"
          paginationMode="client"
          disableColumnMenu="No"
          handleNewFilter={handleNewFilter}
          height="50vh"
        />
      </div>
    </div>
  );
}
