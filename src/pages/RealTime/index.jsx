import React, { useState, useEffect } from "react";
import { useDarkMode } from "../../lib/useDarkMode";
import MUIDataTable from "../../components/DataTable/muigrid";
import {
  CheckCircle,
  User,
  Pause,
  Clock,
  XCircle,
  RotateCcw,
  Phone,
  PhoneCall,
} from "lucide-react";

const RealTime = () => {
  const [isDarkMode] = useDarkMode();
  const [callsInQueue, setCallsInQueue] = useState([]);
  const [agents, setAgents] = useState([]);
  const [paginationModel, setPaginationModel] = useState({
    page: 1,
    pageSize: 25,
  });

  // Status cards data
  const statusCards = [
    {
      id: "available",
      label: "AVAILABLE",
      icon: CheckCircle,
      count: 0,
    },
    {
      id: "logged_in",
      label: "LOGGED IN",
      icon: User,
      count: 0,
    },
    {
      id: "pause",
      label: "PAUSE",
      icon: Pause,
      count: 0,
    },
    {
      id: "waiting",
      label: "WAITING",
      icon: Clock,
      count: 0,
    },
    {
      id: "dead",
      label: "DEAD",
      icon: XCircle,
      count: 0,
    },
    {
      id: "disposition",
      label: "DISPOSITION",
      icon: RotateCcw,
      count: 0,
    },
    {
      id: "ringing",
      label: "RINGING",
      icon: Phone,
      count: 0,
    },
    {
      id: "in_call",
      label: "IN CALL",
      icon: PhoneCall,
      count: 0,
    },
  ];

  // Calls in Queue columns
  const callsInQueueColumns = [
    {
      field: "status",
      headerName: "Status",
      width: 120,
      sortable: false,
    },
    {
      field: "customerPhone",
      headerName: "Customer Phone",
      width: 150,
      sortable: false,
    },
    {
      field: "queueTime",
      headerName: "Queue Time",
      width: 120,
      sortable: false,
    },
    {
      field: "queuePriority",
      headerName: "Queue Priority",
      width: 130,
      sortable: false,
    },
    {
      field: "callType",
      headerName: "Call Type",
      width: 120,
      sortable: false,
    },
  ];

  // Agent columns
  const agentColumns = [
    {
      field: "exten",
      headerName: "Exten",
      width: 80,
      sortable: false,
    },
    {
      field: "callType",
      headerName: "Call Type",
      width: 100,
      sortable: false,
    },
    {
      field: "agent",
      headerName: "Agent",
      width: 120,
      sortable: false,
    },
    {
      field: "status",
      headerName: "Status",
      width: 100,
      sortable: false,
    },
    {
      field: "pauseCode",
      headerName: "Pause Code",
      width: 120,
      sortable: false,
    },
    {
      field: "customerPhone",
      headerName: "Customer/Phone",
      width: 150,
      sortable: false,
    },
    {
      field: "inboundGroup",
      headerName: "Inbound Group",
      width: 130,
      sortable: false,
    },
    {
      field: "siteName",
      headerName: "Site Name",
      width: 120,
      sortable: false,
    },
    {
      field: "campaign",
      headerName: "Campaign",
      width: 120,
      sortable: false,
    },
    {
      field: "calls",
      headerName: "Calls",
      width: 80,
      sortable: false,
    },
    {
      field: "action",
      headerName: "Action",
      width: 100,
      sortable: false,
      renderCell: () => (
        <button className="text-blue-600 hover:underline text-sm">View</button>
      ),
    },
  ];

  // Mock data for demonstration
  useEffect(() => {
    // Simulate empty data as shown in the image
    setCallsInQueue([]);
    setAgents([]);
  }, []);

  return (
    <div
      className={`min-h-screen ${isDarkMode ? "bg-gray-900" : "bg-gray-100"}`}
    >
      <div className="p-6">
        {/* Page Header */}
        <h1
          className={`text-2xl font-bold mb-6 ${
            isDarkMode ? "text-white" : "text-gray-800"
          }`}
        >
          Real Time
        </h1>

        {/* Status Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-8">
          {statusCards.map((card) => {
            const IconComponent = card.icon;
            return (
              <div
                key={card.id}
                className={`p-4 rounded-lg shadow-sm border ${
                  isDarkMode
                    ? "bg-gray-800 border-gray-700"
                    : "bg-white border-gray-200"
                }`}
              >
                <div className="flex flex-col items-center">
                  <div className="mb-2">
                    <IconComponent size={32} className="text-orange-500" />
                  </div>
                  <span
                    className={`text-xs font-medium uppercase tracking-wide ${
                      isDarkMode ? "text-gray-300" : "text-gray-600"
                    }`}
                  >
                    {card.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Calls in Queue Section */}
        <div className="mb-8">
          <h2
            className={`text-lg font-semibold mb-4 ${
              isDarkMode ? "text-white" : "text-gray-800"
            }`}
          >
            Calls in Queue
          </h2>
          <div
            className={`rounded-lg overflow-hidden ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <MUIDataTable
              items={callsInQueue}
              columnDefs={callsInQueueColumns}
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
              pagination="No"
              searchable="No"
              toolbar="No"
              disableColumnMenu="No"
              height="200px"
              displayCount="No"
              showCount="No"
              hideFooter={true}
            />
          </div>
        </div>

        {/* Agent Section */}
        <div>
          <h2
            className={`text-lg font-semibold mb-4 ${
              isDarkMode ? "text-white" : "text-gray-800"
            }`}
          >
            Agent
          </h2>
          <div
            className={`rounded-lg overflow-hidden ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <MUIDataTable
              items={agents}
              columnDefs={agentColumns}
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
              pagination="No"
              searchable="No"
              toolbar="No"
              disableColumnMenu="No"
              height="300px"
              displayCount="No"
              showCount="No"
              hideFooter={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RealTime;
