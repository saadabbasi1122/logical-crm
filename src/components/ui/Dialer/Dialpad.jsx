// src/components/dialer/Dialpad.jsx
import React, { useState, useRef } from "react";
import { Phone, Delete, Backspace } from "lucide-react";
import { useDialer } from "../../../hooks/useDialer";

const Dialpad = ({ makeCall, sipconnect }) => {
  const { state } = useDialer();
  const [phoneNumber, setPhoneNumber] = useState("");
  const inputRef = useRef(null);

  // Format phone number to US format (xxx) xxx-xxxx
  const formatPhoneNumber = (value) => {
    const phoneNumber = value.replace(/[^\d+]/g, "");

    if (phoneNumber.startsWith("+")) {
      return phoneNumber;
    }

    const phoneNumberLength = phoneNumber.length;
    if (phoneNumberLength < 4) return phoneNumber;
    if (phoneNumberLength < 7) {
      return `(${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(3)}`;
    }
    return `(${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(
      3,
      6
    )}-${phoneNumber.slice(6, 10)}`;
  };

  const numberClick = (number) => {
    if (inputRef.current) {
      const { selectionStart, selectionEnd } = inputRef.current;
      const rawNumber = phoneNumber.replace(/[^\d+#]/g, "");

      if (rawNumber.length < 15) {
        const cursorPosition = getCursorPositionInRawNumber(
          phoneNumber,
          selectionStart
        );
        const newRawNumber =
          rawNumber.slice(0, cursorPosition) +
          number +
          rawNumber.slice(cursorPosition + (selectionEnd - selectionStart));

        const formatted = formatPhoneNumber(newRawNumber);
        setPhoneNumber(formatted);

        setTimeout(() => {
          const newCursorPos = getCursorPositionInFormatted(
            formatted,
            cursorPosition + 1
          );
          inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
      }
    }
  };

  const getCursorPositionInRawNumber = (formatted, cursorPos) => {
    let rawPos = 0;
    for (let i = 0; i < cursorPos && i < formatted.length; i++) {
      if (/[\d+]/.test(formatted[i])) {
        rawPos++;
      }
    }
    return rawPos;
  };

  const getCursorPositionInFormatted = (formatted, rawPos) => {
    let formattedPos = 0;
    let currentRawPos = 0;

    for (let i = 0; i < formatted.length; i++) {
      if (/[\d+]/.test(formatted[i])) {
        if (currentRawPos === rawPos) {
          return formattedPos;
        }
        currentRawPos++;
      }
      formattedPos++;
    }
    return formatted.length;
  };

  const handleChange = (e) => {
    const value = e.target.value;
    const cleanValue = value.replace(/[^0-9+#() -]/g, "");
    const rawNumber = cleanValue.replace(/[^\d+#]/g, "");

    if (rawNumber.length <= 15) {
      const formatted = formatPhoneNumber(cleanValue);
      setPhoneNumber(formatted);
    }
  };

  const deleteNumber = () => {
    if (inputRef.current) {
      const { selectionStart, selectionEnd } = inputRef.current;

      if (selectionStart === selectionEnd && selectionStart > 0) {
        const cursorPosition = getCursorPositionInRawNumber(
          phoneNumber,
          selectionStart
        );
        const rawNumber = phoneNumber.replace(/[^\d+#]/g, "");

        if (cursorPosition > 0) {
          const newRawNumber =
            rawNumber.slice(0, cursorPosition - 1) +
            rawNumber.slice(cursorPosition);
          const formatted = formatPhoneNumber(newRawNumber);
          setPhoneNumber(formatted);

          setTimeout(() => {
            const newCursorPos = getCursorPositionInFormatted(
              formatted,
              cursorPosition - 1
            );
            inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
          }, 0);
        }
      }
    }
  };

  const handleMakeCall = () => {
    if (phoneNumber && makeCall) {
      const rawNumber = phoneNumber.replace(/[^\d+#]/g, "");
      makeCall(rawNumber);
      setPhoneNumber("");
    }
  };

  const clearAll = () => {
    setPhoneNumber("");
  };

  const dialPadNumbers = [
    { number: "1", letters: "" },
    { number: "2", letters: "ABC" },
    { number: "3", letters: "DEF" },
    { number: "4", letters: "GHI" },
    { number: "5", letters: "JKL" },
    { number: "6", letters: "MNO" },
    { number: "7", letters: "PQRS" },
    { number: "8", letters: "TUV" },
    { number: "9", letters: "WXYZ" },
    { number: "+", letters: "" },
    { number: "0", letters: "" },
    { number: "#", letters: "" },
  ];

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl p-6 w-full max-w-sm mx-auto">
      {/* Connection Status */}
      <div className="flex items-center justify-center mb-4">
        <div
          className={`w-3 h-3 rounded-full ${
            sipconnect ? "bg-green-500" : "bg-red-500"
          } mr-2`}
        ></div>
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {sipconnect ? "Connected" : "Disconnected"}
        </span>
      </div>

      {/* Phone Number Input */}
      <div className="mb-6">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={phoneNumber}
            onChange={handleChange}
            placeholder="(555) 123-4567"
            className="w-full text-center text-xl font-mono bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg py-3 px-4 text-gray-800 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {phoneNumber && (
            <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
              <button
                onClick={deleteNumber}
                className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                title="Delete last character"
              >
                <Backspace className="w-4 h-4" />
              </button>
              <button
                onClick={clearAll}
                className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                title="Clear all"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dial Pad */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {dialPadNumbers.map((item, index) => (
          <button
            key={index}
            onClick={() => numberClick(item.number)}
            className="flex flex-col items-center justify-center h-16 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all transform active:scale-95 border border-gray-200 dark:border-gray-700"
          >
            <span className="text-xl font-semibold text-gray-800 dark:text-white">
              {item.number}
            </span>
            {item.letters && (
              <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {item.letters}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Call Button */}
      <div className="flex justify-center">
        <button
          onClick={handleMakeCall}
          disabled={!phoneNumber || !sipconnect}
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all transform ${
            phoneNumber && sipconnect
              ? "bg-green-500 hover:bg-green-600 text-white hover:scale-105 shadow-lg"
              : "bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
          }`}
          title={
            !sipconnect
              ? "Not connected"
              : !phoneNumber
              ? "Enter a number"
              : "Make call"
          }
        >
          <Phone className="w-6 h-6" />
        </button>
      </div>

      {/* Status Message */}
      {!sipconnect && (
        <div className="mt-4 text-center">
          <p className="text-sm text-red-600 dark:text-red-400">
            Please wait for connection...
          </p>
        </div>
      )}
    </div>
  );
};

export default Dialpad;
