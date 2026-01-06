// src/components/dialer/CallScreen.jsx
import React from "react";
import {
  Mic,
  MicOff,
  ArrowLeftRight,
  Pause,
  Play,
  Plus,
  Phone,
} from "lucide-react";
import { useDialer } from "../../../hooks/useDialer";

export default function CallScreen({
  callState,
  endCall,
  callHold,
  activeCalls,
  callTimer,
  muteCall,
  mute,
  isMultipleCall,
  currentCallEnd,
  isKeypad,
  currentCallHold,
  callerName,
  attendedTransfer,
}) {
  const { state, dispatch } = useDialer();

  const timeSet = (time) => {
    let minutes = Math.floor(time / 60);
    let seconds = time % 60;
    if (seconds < 10) {
      seconds = "0" + seconds;
    }
    if (minutes < 10) {
      minutes = "0" + minutes;
    }
    return minutes + ":" + seconds;
  };

  const handleTransferClick = () => {
    dispatch({ type: "SET_CONTACT_LIST_OPEN", payload: true });
    dispatch({ type: "SET_ADD_OR_TRANSFER", payload: "transfer" });
  };

  const handleAddClick = () => {
    dispatch({ type: "SET_CONTACT_LIST_OPEN", payload: true });
    dispatch({ type: "SET_ADD_OR_TRANSFER", payload: "add" });
  };

  return (
    <>
      {(callState === "Connected" || callState === "Calling") && (
        <div className="w-full">
          {!isKeypad && (
            <div className="grid grid-cols-1 gap-6">
              <div
                className={`${isMultipleCall ? "lg:col-span-1" : "col-span-1"}`}
              >
                <div className="text-center">
                  <div>
                    {callerName && (
                      <p className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                        {callerName}
                      </p>
                    )}

                    <p className="text-lg text-gray-600 dark:text-gray-300 mb-1">
                      {activeCalls[0]?.call._remote_identity?._uri?._user}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                      {callState === "Connected"
                        ? `Connected - ${timeSet(callTimer)}`
                        : "Calling ..."}
                    </p>
                  </div>

                  {/* Control Buttons */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    {/* Mute Button */}
                    <div className="flex flex-col items-center">
                      <button
                        onClick={muteCall}
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                          mute
                            ? "bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50"
                            : "bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700"
                        }`}
                      >
                        {mute ? (
                          <MicOff className="w-5 h-5 text-red-600 dark:text-red-400" />
                        ) : (
                          <Mic className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                        )}
                      </button>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {mute ? "Unmute" : "Mute"}
                      </p>
                    </div>

                    {/* Transfer Button */}
                    <div className="flex flex-col items-center">
                      <button
                        onClick={handleTransferClick}
                        className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 flex items-center justify-center transition-all"
                      >
                        <ArrowLeftRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      </button>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Transfer
                      </p>
                    </div>

                    {/* Hold Button (only for single calls) */}
                    {!isMultipleCall && (
                      <div className="flex flex-col items-center">
                        <button
                          onClick={callHold}
                          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                            activeCalls[0]?.hold
                              ? "bg-yellow-100 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:hover:bg-yellow-900/50"
                              : "bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700"
                          }`}
                        >
                          {activeCalls[0]?.hold ? (
                            <Play className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                          ) : (
                            <Pause className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                          )}
                        </button>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {activeCalls[0]?.hold ? "Unhold" : "Hold"}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Add Call Button */}
                  <div className="flex justify-center mb-6">
                    <div className="flex flex-col items-center">
                      <button
                        onClick={handleAddClick}
                        className="w-12 h-12 rounded-full bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 flex items-center justify-center transition-all"
                      >
                        <Plus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </button>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Add
                      </p>
                    </div>
                  </div>

                  {/* End Call Button */}
                  <div className="flex justify-center">
                    <div className="flex flex-col items-center">
                      <button
                        onClick={endCall}
                        className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all transform hover:scale-105"
                      >
                        <Phone className="w-6 h-6 text-white rotate-[135deg]" />
                      </button>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        End
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Multiple Calls Panel */}
              {isMultipleCall && (
                <div className="lg:col-span-1">
                  <div className="space-y-3">
                    {activeCalls?.map((item, index) => (
                      <div
                        key={item.call._id}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-gray-800 dark:text-white">
                            {item.name}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {item.number}
                          </p>
                        </div>

                        <div className="flex gap-2">
                          {/* Hold/Unhold Button */}
                          <button
                            onClick={() => currentCallHold(item)}
                            className={`p-2 rounded-lg transition-all ${
                              item?.hold
                                ? "bg-yellow-100 text-yellow-600 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400"
                            }`}
                          >
                            {item?.hold ? (
                              <Play className="w-4 h-4" />
                            ) : (
                              <Pause className="w-4 h-4" />
                            )}
                          </button>

                          {/* End Call Button */}
                          <button
                            onClick={() => currentCallEnd(item, index)}
                            className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 transition-all"
                          >
                            <Phone className="w-4 h-4 rotate-[135deg]" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attended Transfer Button */}
              {isMultipleCall &&
                activeCalls.length === 2 &&
                activeCalls.every((call) => call.call.isEstablished()) && (
                  <div className="flex justify-center mt-4">
                    <button
                      onClick={attendedTransfer}
                      className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all transform hover:scale-105 animate-pulse"
                    >
                      Attended Transfer
                    </button>
                  </div>
                )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
