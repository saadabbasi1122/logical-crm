import React, { useState } from "react";

export default function ContactInfo({ selectedConversation }) {
  const [expandedSections, setExpandedSections] = useState({
    email: false,
    phone: false,
    owner: false,
    followers: false,
    tag: false,
    automations: false,
  });

  const [dndStatus, setDndStatus] = useState(false);

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const toggleDnd = () => {
    setDndStatus(!dndStatus);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "online":
        return "bg-green-500";
      case "busy":
        return "bg-yellow-500";
      case "offline":
        return "bg-gray-500";
      default:
        return "bg-gray-500";
    }
  };
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg  space-y-4 h-full flex flex-col">
      {/* Header Section */}
      <div className="text-center bg-gray-50 dark:bg-gray-800 ">
        <div className=" p-4 ">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-yellow-400 text-white font-bold flex items-center justify-center mx-auto mb-3 text-lg">
              {selectedConversation?.initials || "?"}
            </div>
            {selectedConversation?.status && (
              <div
                className={`absolute bottom-2 right-1/2 transform translate-x-6 w-4 h-4 rounded-full border-2 border-white ${getStatusColor(
                  selectedConversation.status
                )}`}
              ></div>
            )}
          </div>
          <div className="font-bold text-lg text-gray-800 dark:text-white mb-1">
            {selectedConversation?.name || "Select a conversation"}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            {selectedConversation?.phone || "No phone number"}
          </div>
          {selectedConversation?.status && (
            <div className="text-xs text-gray-500 mb-4 capitalize">
              {selectedConversation.status}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-2 pb-6">
          <div className="relative group">
            <button
              className="w-8 h-8 bg-white hover:bg-gray-50 rounded-lg flex items-center justify-center shadow-sm transition-colors"
              disabled={!selectedConversation}
            >
              <svg
                className="w-4 h-4 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
            </button>
            {/* Call Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 whitespace-nowrap">
              Call {selectedConversation?.name || "contact"}?
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>

          <div className="relative group">
            <button
              className="w-8 h-8 bg-white hover:bg-gray-50 rounded-lg flex items-center justify-center shadow-sm transition-colors"
              disabled={!selectedConversation}
            >
              <svg
                className="w-4 h-4 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </button>
            {/* Email Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 whitespace-nowrap">
              Send email to {selectedConversation?.name || "contact"}?
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>

          <div className="relative group">
            <button
              className="w-8 h-8 bg-white hover:bg-gray-50 rounded-lg flex items-center justify-center shadow-sm transition-colors"
              disabled={!selectedConversation}
            >
              <svg
                className="w-4 h-4 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>
            {/* Info Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 whitespace-nowrap">
              View {selectedConversation?.name || "contact"} info?
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Contact Information Section */}
      <div className="  pt-4 p-4 flex-1 overflow-y-auto">
        <div className="font-bold text-gray-800 dark:text-white mb-4">
          Contact Information
        </div>

        {/* Email */}
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-1">
            <svg
              className="w-4 h-4 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Email
            </span>
          </div>

          <button
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            onClick={() => toggleSection("email")}
          >
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                expandedSections.email ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {expandedSections.email && (
          <div className="flex justify-between gap-1 border-b pb-4">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {selectedConversation?.email || "No email available"}
              </span>
            </div>

            <button className="p-1 hover:bg-gray-100 rounded transition-colors">
              <svg
                className="w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Phone */}
        <div className="flex items-center justify-between py-2 mt-2">
          <div className="flex items-center gap-3">
            <svg
              className="w-4 h-4 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Phone
            </span>
          </div>
          <button
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            onClick={() => toggleSection("phone")}
          >
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                expandedSections.phone ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {expandedSections.phone && (
          <div className="flex items-center gap-1 border-b pb-4">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {selectedConversation?.phone || "No phone number"}
            </span>
          </div>
        )}

        {/* Owner */}
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-3">
            <svg
              className="w-4 h-4 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Owner (Assigned to)
            </span>
          </div>

          <button
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            onClick={() => toggleSection("owner")}
          >
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                expandedSections.owner ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {expandedSections.owner && (
          <div className="flex items-center justify-between gap-1  pb-4">
            <span className="text-sm text-gray-400">Unassigned</span>

            <button className="p-1 hover:bg-gray-100 rounded transition-colors">
              <svg
                className="w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Followers */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-3 mt-3">
          <div className="font-bold text-gray-800 dark:text-white mb-3">
            Followers
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
              <svg
                className="w-4 h-4 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Followers
              </span>
            </div>

            <button
              className="p-1 hover:bg-gray-100 rounded transition-colors"
              onClick={() => toggleSection("followers")}
            >
              <svg
                className={`w-4 h-4 text-gray-400 transition-transform ${
                  expandedSections.followers ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
          </div>
        </div>

        {expandedSections.followers && (
          <div className="flex items-center justify-between gap-1 border-b pb-4">
            <span className="text-sm text-gray-400">Search Followers</span>

            <button className="p-1 hover:bg-gray-100 rounded transition-colors">
              <svg
                className="w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Tag */}
        <div className="flex items-center justify-between py-2">
          <span className="text-sm text-gray-700 dark:text-gray-300">Tag</span>
          <button
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            onClick={() => toggleSection("tag")}
          >
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                expandedSections.tag ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {expandedSections.tag && (
          <div className="border-b pb-4">
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                VIP
              </span>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                Active
              </span>
            </div>
          </div>
        )}

        {/* Active Automations */}
        <div className="flex items-center justify-between py-2">
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Active Automations
          </span>
          <button
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            onClick={() => toggleSection("automations")}
          >
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                expandedSections.automations ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {expandedSections.automations && (
          <div className="border-b pb-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400">
                  Welcome Message
                </span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full">
                  Active
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400">
                  Follow-up Reminder
                </span>
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full">
                  Pending
                </span>
              </div>
            </div>
          </div>
        )}

        {/* DND */}
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-700 dark:text-gray-300">
              DND (Do Not Disturb)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-sm ${
                dndStatus ? "text-red-600" : "text-gray-600 dark:text-gray-400"
              }`}
            >
              {dndStatus ? "ON" : "OFF"}
            </span>
            <button
              className="p-1 hover:bg-gray-100 rounded transition-colors"
              onClick={toggleDnd}
            >
              <svg
                className="w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
