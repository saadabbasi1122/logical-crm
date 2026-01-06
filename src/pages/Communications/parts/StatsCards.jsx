import {
  MessageSquareMore,
  PhoneCall,
  PhoneIncoming,
  TrendingUp,
} from "lucide-react";
import React from "react";

const Stat = ({ icon, title, value, delta, details }) => (
  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 relative group cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-105">
    <div className="text-xs font-medium text-gray-500 flex items-center gap-2">
      {icon}
      {title}
    </div>
    <div className="text-3xl font-bold mt-2">{value}</div>
    <div className="text-xs text-emerald-500 mt-1">{delta}</div>

    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 whitespace-nowrap">
      {details}
      <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
    </div>
  </div>
);

export default function StatsCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Stat
        icon={
          <span className=" bg-primary text-white p-1  ">
            <MessageSquareMore className="w-4 h-4" />
          </span>
        }
        title="TOTAL MESSAGE"
        value={2500}
        delta={"+12% from last month"}
        details="SMS: 1,800 | WhatsApp: 500 | Email: 200"
      />
      <Stat
        icon={
          <span className="bg-gray-600 text-white p-1">
            <PhoneCall className="w-4 h-4" />
          </span>
        }
        title="CALLS MADE"
        value={520}
        delta={"+5.1% from last month"}
        details="Outbound calls: 520 | Avg duration: 3.2 min"
      />
      <Stat
        icon={
          <span className="bg-primary text-white p-1">
            <PhoneIncoming className="w-4 h-4" />
          </span>
        }
        title="CALL RECEIVED"
        value={200}
        delta={"+5.1% from last month"}
        details="Inbound calls: 200 | Answer rate: 85%"
      />
      <Stat
        icon={
          <span className="bg-gray-600 text-white p-1">
            <TrendingUp className="w-4 h-4" />
          </span>
        }
        title="RESPONSE RATE"
        value={"94.2%"}
        delta={"+5.1% from last month"}
        details="Customer satisfaction: 4.8/5 | Avg response: 2.1 min"
      />
    </div>
  );
}
