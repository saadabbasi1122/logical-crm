// src/components/dialer/MinimizeIncomingCall.jsx
import React from "react";
import { Phone, PhoneOff, ArrowLeftRight } from "lucide-react";
import { useDialer } from "../../../hooks/useDialer";

export default function MinimizeIncomingCall({
  answerCall,
  rejectCall,
  incomingName,
  isVideoCall,
  callTypecheck,
}) {
  const { dispatch } = useDialer();

  const handleTransferClick = () => {
    dispatch({ type: "SET_CONTACT_LIST_OPEN", payload: true });
    dispatch({ type: "SET_ADD_OR_TRANSFER", payload: "transfer" });
  };

  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 w-80 z-50">
      {/* Header */}
      <div className="flex items-center mb-4">
        <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold text-lg">
          {incomingName?.[0]?.toUpperCase() || "U"}
        </div>
        <div className="ml-3 flex-1">
          <h6 className="text-sm font-medium text-gray-800 dark:text-white mb-1">
            Incoming{" "}
            {isVideoCall === 1 && callTypecheck === "video" ? "Video" : "Audio"}{" "}
            Call
          </h6>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            from {incomingName || "Unknown"}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-3 gap-3">
        {/* Transfer Button */}
        <button
          onClick={handleTransferClick}
          className="flex flex-col items-center justify-center p-3 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg transition-all"
          title="Transfer Call"
        >
          <ArrowLeftRight className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-1" />
          <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Transfer
          </span>
        </button>

        {/* Reject Button */}
        <button
          onClick={rejectCall}
          onTouchStart={rejectCall}
          className="flex flex-col items-center justify-center p-3 bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 rounded-lg transition-all"
          title="Reject Call"
        >
          <PhoneOff className="w-5 h-5 text-red-600 dark:text-red-400 mb-1" />
          <span className="text-xs font-medium text-red-600 dark:text-red-400">
            Reject
          </span>
        </button>

        {/* Answer Button */}
        <button
          onClick={answerCall}
          onTouchStart={answerCall}
          className="flex flex-col items-center justify-center p-3 bg-green-100 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-900/50 rounded-lg transition-all transform hover:scale-105"
          title="Answer Call"
        >
          <Phone className="w-5 h-5 text-green-600 dark:text-green-400 mb-1" />
          <span className="text-xs font-medium text-green-600 dark:text-green-400">
            Answer
          </span>
        </button>
      </div>

      {/* Incoming call animation */}
      <div className="absolute -top-2 -right-2 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
      <div className="absolute -top-2 -right-2 w-4 h-4 bg-green-500 rounded-full"></div>
    </div>
  );
}
