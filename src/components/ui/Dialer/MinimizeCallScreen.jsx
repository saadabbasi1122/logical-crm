// src/components/dialer/MinimizeCallScreen.jsx
import React from "react";
import {
  Phone,
  Mic,
  MicOff,
  Pause,
  Play,
  ArrowLeftRight,
  Maximize2,
} from "lucide-react";
import { useDialer } from "../../../hooks/useDialer";

export default function MinimizeCallScreen({
  callState,
  endCall,
  callHold,
  activeCalls,
  fullScreen,
  callTimer,
  muteCall,
  mute,
  transferCallNavigate,
}) {
  const { dispatch } = useDialer();

  const timeSet = (time) => {
    if (!time) return "00:00";
    let minutes = Math.floor(time / 60);
    let seconds = time % 60;
    if (seconds < 10) seconds = "0" + seconds;
    if (minutes < 10) minutes = "0" + minutes;
    return minutes + ":" + seconds;
  };

  const handleAddCall = () => {
    dispatch({ type: "SET_CONTACT_LIST_OPEN", payload: true });
    dispatch({ type: "SET_ADD_OR_TRANSFER", payload: "add" });
  };

  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 w-80 z-50">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
            {activeCalls[0]?.name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="ml-3">
            <h6 className="text-sm font-medium text-gray-800 dark:text-white">
              {activeCalls[0]?.name || "Unknown"}
            </h6>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {callState === "Connected"
                ? `Connected - ${timeSet(callTimer)}`
                : callState}
            </p>
          </div>
        </div>

        {/* Maximize Button */}
        {/* <button
          onClick={fullScreen}
          className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
          title="Expand Call Screen"
        >
          <Maximize2 className="w-4 h-4" />
        </button> */}
      </div>

      {/* Quick Controls */}
      <div className="grid grid-cols-5 gap-2 mb-3">
        {/* Mute Button */}
        <button
          onClick={muteCall}
          className={`p-2 rounded-lg transition-all ${
            mute
              ? "bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400"
          }`}
          title={mute ? "Unmute" : "Mute"}
        >
          {mute ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        {/* Hold Button */}
        <button
          onClick={callHold}
          className={`p-2 rounded-lg transition-all ${
            activeCalls[0]?.hold
              ? "bg-yellow-100 text-yellow-600 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400"
          }`}
          title={activeCalls[0]?.hold ? "Unhold" : "Hold"}
        >
          {activeCalls[0]?.hold ? (
            <Play className="w-4 h-4" />
          ) : (
            <Pause className="w-4 h-4" />
          )}
        </button>

        {/* Transfer Button */}
        <button
          onClick={transferCallNavigate}
          className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 transition-all"
          title="Transfer Call"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        {/* Add Call Button */}
        <button
          onClick={handleAddCall}
          className="p-2 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400 transition-all"
          title="Add Call"
        >
          <span className="text-lg font-bold">+</span>
        </button>

        {/* End Call Button */}
        <button
          onClick={endCall}
          className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 transition-all"
          title="End Call"
        >
          <Phone className="w-4 h-4 rotate-[135deg]" />
        </button>
      </div>

      {/* Call Status Indicator */}
      <div className="flex items-center justify-center">
        <div
          className={`w-2 h-2 rounded-full ${
            callState === "Connected"
              ? "bg-green-500 animate-pulse"
              : "bg-yellow-500"
          } mr-2`}
        ></div>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {callState === "Connected" ? "Active Call" : callState}
        </span>
      </div>
    </div>
  );
}
