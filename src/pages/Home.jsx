import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  Users,
  Store,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  Calendar,
  Bell,
  Plus,
  ChevronRight,
} from "lucide-react";
export default function Home() {
  const [selectedChart, setSelectedChart] = useState("weekly");
  // Dummy data for charts
  const revenueData = [
    { month: "Jan", value: 12000 },
    { month: "Feb", value: 15000 },
    { month: "Mar", value: 18000 },
    { month: "Apr", value: 14000 },
    { month: "May", value: 21000 },
    { month: "Jun", value: 25000 },
    { month: "Jul", value: 30000 },
  ];

  const leadsData = [
    { month: "Jan", value: 120 },
    { month: "Feb", value: 150 },
    { month: "Mar", value: 180 },
    { month: "Apr", value: 140 },
    { month: "May", value: 210 },
    { month: "Jun", value: 250 },
    { month: "Jul", value: 300 },
  ];

  // Dummy activity data
  const recentActivity = [
    {
      id: 1,
      type: "lead",
      title: "New Lead: Acme Corporation",
      description: "John Doe from Acme Corp showed interest in Premium plan",
      time: "10 mins ago",
      status: "new",
    },
    {
      id: 2,
      type: "deal",
      title: "Deal Closed: TechStart Inc",
      description: "Sarah closed a $5,600 deal with TechStart Inc",
      time: "2 hours ago",
      status: "success",
    },
    {
      id: 3,
      type: "task",
      title: "Follow-up Call",
      description: "Scheduled call with Michael from Globex",
      time: "1 day ago",
      status: "pending",
    },
    {
      id: 4,
      type: "meeting",
      title: "Client Meeting",
      description: "Team meeting with Initech representatives",
      time: "2 days ago",
      status: "completed",
    },
    {
      id: 5,
      type: "issue",
      title: "Support Ticket #4532",
      description: "Technical issue reported by Umbrella Corp",
      time: "3 days ago",
      status: "failed",
    },
  ];

  // Dummy tasks data
  const upcomingTasks = [
    {
      id: 1,
      title: "Follow up with Cyberdyne Systems",
      priority: "high",
      due: "Today, 3:00 PM",
      assigned: "You",
    },
    {
      id: 2,
      title: "Prepare proposal for Wayne Enterprises",
      priority: "medium",
      due: "Tomorrow, 12:00 PM",
      assigned: "Jane Smith",
    },
    {
      id: 3,
      title: "Update client database",
      priority: "low",
      due: "Aug 15, 2023",
      assigned: "John Doe",
    },
    {
      id: 4,
      title: "Quarterly review with Stark Industries",
      priority: "high",
      due: "Aug 18, 2023",
      assigned: "Team",
    },
  ];

  // Function to render status icon
  const renderStatusIcon = (status) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case "new":
        return <ArrowUpRight className="w-4 h-4 text-blue-500" />;
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  // Function to render priority badge
  const renderPriorityBadge = (priority) => {
    switch (priority) {
      case "high":
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
            High
          </span>
        );
      case "medium":
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">
            Medium
          </span>
        );
      case "low":
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
            Low
          </span>
        );
      default:
        return null;
    }
  };

  // Simple bar chart component
  const SimpleBarChart = ({ data, color }) => {
    const maxValue = Math.max(...data.map((item) => item.value));

    return (
      <div className="flex items-end h-[100px] gap-1 mt-4">
        {data.map((item, index) => (
          <div key={index} className="flex flex-col items-center flex-1">
            <div
              className={`w-full rounded-t-sm ${color}`}
              style={{
                height: `${(item.value / maxValue) * 100}%`,
                minHeight: "4px",
                transition: "height 0.3s ease-in-out",
              }}
            ></div>
            <span className="text-xs text-gray-600 dark:text-gray-400 mt-2">
              {item.month}
            </span>
          </div>
        ))}
      </div>
    );
  };
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 mx-auto bg-gray-100 dark:bg-gray-800 w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          {/* <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white">
            Good afternoon, {user?.personalInfo?.firstName}!
          </h1> */}
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Here's what's happening with your business today.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4 md:mt-0 w-full sm:w-auto">
          <button className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex-1 sm:flex-none">
            <Calendar className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">Calendar</span>
          </button>
          <button className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex-1 sm:flex-none">
            <Bell className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">Notifications</span>
          </button>
          <button className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors flex-1 sm:flex-none">
            <Plus className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">New Task</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Revenue Card */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Total Revenue
              </span>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mt-1">
                $48,258
              </h3>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs font-medium text-green-600 dark:text-green-500 flex items-center">
                  <ArrowUpRight className="w-3 h-3 mr-1" />
                  +12.5%
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  vs last month
                </span>
              </div>
            </div>
            <div className="p-3 bg-primary/10 rounded-lg">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
          </div>
        </div>

        {/* New Customers Card */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                New Customers
              </span>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mt-1">
                645
              </h3>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs font-medium text-green-600 dark:text-green-500 flex items-center">
                  <ArrowUpRight className="w-3 h-3 mr-1" />
                  +4.2%
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  vs last month
                </span>
              </div>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <Users className="w-5 h-5 text-blue-500" />
            </div>
          </div>
        </div>

        {/* Active Deals Card */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Active Deals
              </span>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mt-1">
                39
              </h3>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs font-medium text-red-600 dark:text-red-500 flex items-center">
                  <ArrowDownRight className="w-3 h-3 mr-1" />
                  -2.4%
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  vs last month
                </span>
              </div>
            </div>
            <div className="p-3 bg-purple-500/10 rounded-lg">
              <BarChart3 className="w-5 h-5 text-purple-500" />
            </div>
          </div>
        </div>

        {/* Merchants Card */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Active Merchants
              </span>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mt-1">
                24
              </h3>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs font-medium text-green-600 dark:text-green-500 flex items-center">
                  <ArrowUpRight className="w-3 h-3 mr-1" />
                  +5.0%
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  vs last month
                </span>
              </div>
            </div>
            <div className="p-3 bg-amber-500/10 rounded-lg">
              <Store className="w-5 h-5 text-amber-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 mb-8">
        {/* Revenue Chart */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-4 sm:p-6 shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
            <h3 className="text-base sm:text-lg font-bold text-gray-800 dark:text-white">
              Revenue Overview
            </h3>
            <div className="flex items-center gap-1 sm:gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-full sm:w-auto">
              <button
                className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded-md transition-colors flex-1 sm:flex-none ${
                  selectedChart === "weekly"
                    ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 shadow-sm"
                    : "text-gray-600 dark:text-gray-400"
                }`}
                onClick={() => setSelectedChart("weekly")}
              >
                Weekly
              </button>
              <button
                className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded-md transition-colors flex-1 sm:flex-none ${
                  selectedChart === "monthly"
                    ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 shadow-sm"
                    : "text-gray-600 dark:text-gray-400"
                }`}
                onClick={() => setSelectedChart("monthly")}
              >
                Monthly
              </button>
              <button
                className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded-md transition-colors flex-1 sm:flex-none ${
                  selectedChart === "yearly"
                    ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 shadow-sm"
                    : "text-gray-600 dark:text-gray-400"
                }`}
                onClick={() => setSelectedChart("yearly")}
              >
                Yearly
              </button>
            </div>
          </div>

          <div className="mt-3">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-2">
              <h4 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                $135,248
              </h4>
              <span className="text-sm font-medium text-green-600 dark:text-green-500 flex items-center">
                <ArrowUpRight className="w-4 h-4 mr-1 flex-shrink-0" />
                +8.2%
              </span>
            </div>
            <div className="mt-4">
              <SimpleBarChart data={revenueData} color="bg-primary" />
            </div>
          </div>
        </div>

        {/* Leads Chart */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-4 sm:p-6 shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
            <h3 className="text-base sm:text-lg font-bold text-gray-800 dark:text-white">
              New Leads
            </h3>
            <div className="flex items-center gap-1 sm:gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-full sm:w-auto">
              <button
                className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded-md transition-colors flex-1 sm:flex-none ${
                  selectedChart === "weekly"
                    ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 shadow-sm"
                    : "text-gray-600 dark:text-gray-400"
                }`}
                onClick={() => setSelectedChart("weekly")}
              >
                Weekly
              </button>
              <button
                className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded-md transition-colors flex-1 sm:flex-none ${
                  selectedChart === "monthly"
                    ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 shadow-sm"
                    : "text-gray-600 dark:text-gray-400"
                }`}
                onClick={() => setSelectedChart("monthly")}
              >
                Monthly
              </button>
              <button
                className={`px-2 sm:px-3 py-1 text-xs sm:text-sm rounded-md transition-colors flex-1 sm:flex-none ${
                  selectedChart === "yearly"
                    ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 shadow-sm"
                    : "text-gray-600 dark:text-gray-400"
                }`}
                onClick={() => setSelectedChart("yearly")}
              >
                Yearly
              </button>
            </div>
          </div>

          <div className="mt-3">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-2">
              <h4 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                1,350
              </h4>
              <span className="text-sm font-medium text-green-600 dark:text-green-500 flex items-center">
                <ArrowUpRight className="w-4 h-4 mr-1 flex-shrink-0" />
                +12.5%
              </span>
            </div>
            <div className="mt-4">
              <SimpleBarChart data={leadsData} color="bg-blue-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Tasks and Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks */}
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="p-6 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">
                Upcoming Tasks
              </h3>
              <Link
                to="/tasks"
                className="flex items-center gap-1 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {upcomingTasks.map((task) => (
              <div
                key={task.id}
                className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-800"
                      />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-800 dark:text-white">
                        {task.title}
                      </h4>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {task.due}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Assigned to: {task.assigned}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="ml-4">
                    {renderPriorityBadge(task.priority)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 text-center">
            <button className="text-sm font-medium text-primary hover:text-primary/80 flex items-center justify-center gap-1 mx-auto">
              <Plus className="w-4 h-4" />
              <span>Add New Task</span>
            </button>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="p-6 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">
                Recent Activity
              </h3>
              <Link
                to="/activity"
                className="flex items-center gap-1 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex gap-3">
                  <div className="mt-0.5">
                    {renderStatusIcon(activity.status)}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-800 dark:text-white">
                      {activity.title}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                      {activity.description}
                    </p>
                    <span className="text-xs text-gray-500 dark:text-gray-500 mt-1 block">
                      {activity.time}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="p-4">
            <button className="w-full py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex items-center justify-center gap-1">
              <span>Load More</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
