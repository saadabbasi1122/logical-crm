import React, { useState, useEffect } from "react";

export default function ConversationList({
  onSelectConversation,
  selectedConversationId,
}) {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilterOptions, setShowFilterOptions] = useState(false);
  const [showEditOptions, setShowEditOptions] = useState(false);
  const [filterOptions, setFilterOptions] = useState({
    status: "all",
    dateRange: "all",
    sortBy: "recent",
  });

  const items = new Array(10).fill(0).map((_, i) => ({
    id: i,
    name: ["Towing wiz", "Logical CRM", "High Level"][i % 3],
    preview: "Lorem ipsum dolor sit amet, consectetur adipiscing elit,",
    unread: i % 3 === 0 ? 2 : i % 4 === 0 ? 6 : 0,
    time: "10 min",
    initials: ["TW", "LC", "HL"][i % 3],
    type: ["vendor", "client", "vendor"][i % 3],
    phone: ["+120 2213 2131", "+91 66646823333", "+1 555 123 4567"][i % 3],
    email: ["Towingwiz@gmail.com", "logical@crm.com", "highlevel@company.com"][
      i % 3
    ],
    status: ["online", "offline", "busy"][i % 3],
  }));

  const filteredItems = items.filter((item) => {
    let matchesTab = true;
    switch (activeTab) {
      case "unread":
        matchesTab = item.unread > 0;
        break;
      case "vendor":
        matchesTab = item.type === "vendor";
        break;
      case "client":
        matchesTab = item.type === "client";
        break;
      default:
        matchesTab = true;
    }

    const matchesSearch =
      searchQuery === "" ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.preview.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const unreadCount = items.filter((item) => item.unread > 0).length;

  const highlightText = (text, query) => {
    if (!query.trim()) return text;

    const regex = new RegExp(
      `(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi"
    );
    const parts = text.split(regex);

    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-primary dark:bg-primary px-1 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const handleFilterChange = (filterType, value) => {
    setFilterOptions((prev) => ({
      ...prev,
      [filterType]: value,
    }));
  };

  const handleApplyFilters = () => {
    setShowFilterOptions(false);
    console.log("Applied filters:", filterOptions);
  };

  const handleClearFilters = () => {
    setFilterOptions({
      status: "all",
      dateRange: "all",
      sortBy: "recent",
    });
  };

  const handleEditConversation = (conversationId) => {
    console.log("Edit conversation:", conversationId);
    setShowEditOptions(false);
  };

  const handleDeleteConversation = (conversationId) => {
    console.log("Delete conversation:", conversationId);
    setShowEditOptions(false);
  };

  const handleMarkAsRead = (conversationId) => {
    console.log("Mark as read:", conversationId);
    setShowEditOptions(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".relative")) {
        setShowFilterOptions(false);
        setShowEditOptions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg h-full flex flex-col">
      <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-2 py-1 rounded-tl-lg py-2 px-6 border-t border-l transition-colors cursor-pointer ${
            activeTab === "all"
              ? "bg-primary text-white border-primary"
              : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
          }`}
        >
          All
        </button>
        <button
          onClick={() => setActiveTab("unread")}
          className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
            activeTab === "unread"
              ? "bg-primary text-white"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Unread {unreadCount}
        </button>
        <button
          onClick={() => setActiveTab("vendor")}
          className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
            activeTab === "vendor"
              ? "bg-primary text-white"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Vendor
        </button>
        <button
          onClick={() => setActiveTab("client")}
          className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
            activeTab === "client"
              ? "bg-primary text-white"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Client
        </button>
      </div>

      <div className="p-4 border-b bg-gray-100 border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
              <svg
                className="h-5 w-5 text-gray-700"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-1 border border-gray-300 dark:border-gray-600  bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>
          <div className="flex items-center space-x-2 relative">
            <div className="relative">
              <button
                className="p-2 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Filter conversations"
                onClick={() => {
                  setShowFilterOptions(!showFilterOptions);
                  setShowEditOptions(false);
                }}
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
              </button>

              {showFilterOptions && (
                <div className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4 z-50">
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3">
                    Filter Options
                  </h3>

                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Status
                    </label>
                    <select
                      value={filterOptions.status}
                      onChange={(e) =>
                        handleFilterChange("status", e.target.value)
                      }
                      className="w-full px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    >
                      <option value="all">All Status</option>
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                      <option value="busy">Busy</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Date Range
                    </label>
                    <select
                      value={filterOptions.dateRange}
                      onChange={(e) =>
                        handleFilterChange("dateRange", e.target.value)
                      }
                      className="w-full px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    >
                      <option value="all">All Time</option>
                      <option value="today">Today</option>
                      <option value="week">This Week</option>
                      <option value="month">This Month</option>
                    </select>
                  </div>

                  {/* Sort By Filtr */}
                  <div className="mb-4">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Sort By
                    </label>
                    <select
                      value={filterOptions.sortBy}
                      onChange={(e) =>
                        handleFilterChange("sortBy", e.target.value)
                      }
                      className="w-full px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    >
                      <option value="recent">Most Recent</option>
                      <option value="oldest">Oldest First</option>
                      <option value="name">Name A-Z</option>
                      <option value="unread">Unread First</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleApplyFilters}
                      className="flex-1 px-3 py-1 bg-primary text-white text-xs rounded hover:bg-primary/90 transition-colors"
                    >
                      Apply
                    </button>
                    <button
                      onClick={handleClearFilters}
                      className="flex-1 px-3 py-1 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-xs rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                className="p-2 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Edit options"
                onClick={() => {
                  setShowEditOptions(!showEditOptions);
                  setShowFilterOptions(false);
                }}
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </button>

              {showEditOptions && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50">
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-2 px-2">
                    Quick Actions
                  </h3>

                  <button
                    onClick={() => handleMarkAsRead(selectedConversationId)}
                    className="w-full text-left px-2 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                  >
                    Mark All as Read
                  </button>

                  <button
                    onClick={() =>
                      handleEditConversation(selectedConversationId)
                    }
                    className="w-full text-left px-2 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                  >
                    Edit Conversation
                  </button>

                  <button
                    onClick={() =>
                      handleDeleteConversation(selectedConversationId)
                    }
                    className="w-full text-left px-2 py-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                  >
                    Delete Conversation
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700">
        {filteredItems.length > 0 ? (
          filteredItems.map((it) => (
            <div
              key={it.id}
              onClick={() => onSelectConversation(it)}
              className={`p-3 flex gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/40 cursor-pointer transition-colors ${
                selectedConversationId === it.id
                  ? "bg-primary/10 border-l-4 border-primary"
                  : ""
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center text-sm font-semibold">
                {it.initials}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">
                    {highlightText(it.name, searchQuery)}
                  </div>
                  <div className="text-xs text-gray-500">{it.time}</div>
                </div>
                <div className="text-xs text-gray-500 line-clamp-2">
                  {highlightText(it.preview, searchQuery)}
                </div>
              </div>
              {it.unread > 0 && (
                <div className="ml-auto text-xs bg-gray-100 text-gray-700 rounded px-2 py-0.5">
                  {it.unread}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <svg
              className="w-12 h-12 mx-auto mb-4 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <p className="text-sm">
              {searchQuery
                ? `No conversations found for "${searchQuery}"`
                : "No conversations found"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
