import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Phone,
  PhoneOff,
  ChevronLeft,
  ChevronRight,
  Delete,
  GripVertical,
} from "lucide-react";
import { useDialer } from "../../hooks/useDialer";

const DialerToggle = () => {
  const { state, dispatch, uaRef, ongoingName } = useDialer();
  const [phoneNumber, setPhoneNumber] = useState("");
  const inputRef = useRef(null);
  const dialerRef = useRef(null);
  const toggleRef = useRef(null);
  
  // State for dialer position
  const [dialerPos, setDialerPos] = useState({ x: 0, y: 0 });
  const [isDraggingDialer, setIsDraggingDialer] = useState(false);
  const [dragStartDialer, setDragStartDialer] = useState({ x: 0, y: 0 });
  const [startPosDialer, setStartPosDialer] = useState({ x: 0, y: 0 });
  
  // State for toggle button position
  const [togglePos, setTogglePos] = useState({ x: 0, y: 0 });
  const [isDraggingToggle, setIsDraggingToggle] = useState(false);
  const [dragStartToggle, setDragStartToggle] = useState({ x: 0, y: 0 });
  const [startPosToggle, setStartPosToggle] = useState({ x: 0, y: 0 });

  const dtmfAudioRefs = useRef({});
  const settings = JSON.parse(localStorage.getItem("global_settings"));

  useEffect(() => {
    const dtmfFiles = {
      0: "/dtmfRing/dtmf_0.mp3",
      1: "/dtmfRing/dtmf_1.mp3",
      2: "/dtmfRing/dtmf_2.mp3",
      3: "/dtmfRing/dtmf_3.mp3",
      4: "/dtmfRing/dtmf_4.mp3",
      5: "/dtmfRing/dtmf_5.mp3",
      6: "/dtmfRing/dtmf_6.mp3",
      7: "/dtmfRing/dtmf_7.mp3",
      8: "/dtmfRing/dtmf_8.mp3",
      9: "/dtmfRing/dtmf_9.mp3",
      "#": "/dtmfRing/dtmf_star.mp3",
      "*": "/dtmfRing/dtmf_star.mp3",
    };
    Object.keys(dtmfFiles).forEach((key) => {
      const audio = new Audio(dtmfFiles[key]);
      audio.preload = "auto";
      dtmfAudioRefs.current[key] = audio;
    });
  }, []);

  const playDTMFSound = (key) => {
    const audio = dtmfAudioRefs.current[key];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch((e) => {
        if (e.name !== "NotAllowedError") {
          console.error(`Error playing DTMF for ${key}:`, e);
        }
      });
    }
  };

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

  const toggleDialerStatus = () => {
    const newState = !state.isDialerOn;
    dispatch({ type: "TOGGLE_DIALER_STATUS", payload: newState });
    if (!newState) {
      setPhoneNumber("");
    }
  };

  const toggleFloatingDialer = () => {
    dispatch({ type: "TOGGLE_FLOATING_DIALER" });
  };

  const makeCall = () => {
    if (phoneNumber) {
      const rawNumber = phoneNumber.replace(/[^\d+#]/g, "");
      if (uaRef && uaRef.current && state.sipConnected) {
        const options = {
          mediaConstraints: { audio: true, video: false },
          sessionTimersExpires: 60,
          pcConfig: {
            iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }],
            iceTransportPolicy: "all",
            rtcpMuxPolicy: "require",
            iceTimeout: 5000,
          },
          extraHeaders: [`X-Call-Type: "audio"`],
        };
        dispatch({ type: "SET_CALL_STATE", payload: "Calling" });
        dispatch({ type: "SET_SHOW", payload: true });
        if (ongoingName) {
          ongoingName.current = { number: rawNumber };
        }
        try {
          const domainName = settings?.value?.account_code;
          uaRef.current.call(`sip:${rawNumber}@${domainName}`, options);
          setPhoneNumber("");
        } catch (error) {
          console.error("Error making SIP call:", error);
          dispatch({ type: "SET_CALL_STATE", payload: null });
          dispatch({ type: "SET_SHOW", payload: false });
        }
      } else {
        alert("Phone not connected. Please wait for connection.");
      }
    }
  };

  const numberClick = (number) => {
    playDTMFSound(number);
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
    { number: "*", letters: "" },
    { number: "0", letters: "" },
    { number: "#", letters: "" },
  ];

  // Draggable toggle button handlers
  const handleToggleMouseDown = useCallback((e) => {
    // Only start drag if clicking on the drag handle or the toggle itself (but not buttons/inputs)
    if (e.target.closest('button:not(.drag-handle), input, a, .no-drag')) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    setIsDraggingToggle(true);
    setDragStartToggle({
      x: e.clientX,
      y: e.clientY
    });
    setStartPosToggle({
      x: togglePos.x,
      y: togglePos.y
    });
  }, [togglePos]);

  // Draggable dialer panel handlers
  const handleDialerMouseDown = useCallback((e) => {
    if (e.target.closest('button, input, a, .no-drag')) return;
    
    setIsDraggingDialer(true);
    setDragStartDialer({
      x: e.clientX,
      y: e.clientY
    });
    setStartPosDialer({
      x: dialerPos.x,
      y: dialerPos.y
    });
  }, [dialerPos]);

  const handleMouseMove = useCallback((e) => {
    if (isDraggingToggle) {
      const dx = e.clientX - dragStartToggle.x;
      const dy = e.clientY - dragStartToggle.y;
      
      setTogglePos({
        x: startPosToggle.x + dx,
        y: startPosToggle.y + dy
      });
    } else if (isDraggingDialer) {
      const dx = e.clientX - dragStartDialer.x;
      const dy = e.clientY - dragStartDialer.y;
      
      setDialerPos({
        x: startPosDialer.x + dx,
        y: startPosDialer.y + dy
      });
    }
  }, [isDraggingToggle, isDraggingDialer, dragStartToggle, dragStartDialer, startPosToggle, startPosDialer]);

  const handleMouseUp = useCallback(() => {
    setIsDraggingToggle(false);
    setIsDraggingDialer(false);
  }, []);

  useEffect(() => {
    if (isDraggingToggle || isDraggingDialer) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingToggle, isDraggingDialer, handleMouseMove, handleMouseUp]);

  const toggleStyle = {
    transform: `translate(${togglePos.x}px, ${togglePos.y}px)`,
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: 40,
    touchAction: 'none',
    userSelect: 'none',
    transition: isDraggingToggle ? 'none' : 'transform 0.2s ease, opacity 0.2s ease',
    opacity: 0.95,
    filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))',
  };

  const dialerStyle = {
    transform: `translate(${dialerPos.x}px, ${dialerPos.y}px)`,
    cursor: isDraggingDialer ? 'grabbing' : 'grab',
    position: 'fixed',
    bottom: '100px',
    right: '24px',
    zIndex: 50,
    touchAction: 'none',
    userSelect: 'none',
    transition: isDraggingDialer ? 'none' : 'transform 0.2s ease',
    opacity: state.showFloatingDialer ? 1 : 0,
    pointerEvents: state.showFloatingDialer ? 'auto' : 'none'
  };

  return (
    <>
      <div 
        ref={toggleRef}
        style={toggleStyle}
        className="transition-all duration-200 group flex items-center gap-0 !z-100"
      >
        <div 
          className="drag-handle  rounded-md cursor-grab active:cursor-grabbing opacity-60 hover:opacity-100 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
          onMouseDown={handleToggleMouseDown}
        >
          <GripVertical className="w-6 h-6 text-gray-500 dark:text-gray-400" />
        </div>
        
        <div
          onClick={(e) => {
            // Prevent click if we're dragging
            if (isDraggingToggle) {
              e.preventDefault();
              e.stopPropagation();
              return;
            }
            toggleDialerStatus();
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className={`
            relative cursor-pointer select-none transition-all duration-300 ease-in-out
            ${
              state.isDialerOn
                ? "bg-green-500 shadow-lg shadow-green-500/25"
                : "bg-gray-400 shadow-lg shadow-gray-400/25"
            }
            rounded-full hover:shadow-xl transform hover:scale-105
            flex items-center justify-between
            w-40 h-16 px-4
          `}
        >
          {state.isDialerOn ? (
            <>
              <span className="ml-2 text-white text-[11px] font-medium tracking-wider uppercase">
                Available
              </span>
              <div className="relative z-10 bg-white rounded-full shadow-md flex items-center justify-center w-10 h-10">
                <Phone className="w-4 h-4 text-green-500" />
              </div>
            </>
          ) : (
            <>
              <div className="relative z-10 bg-white rounded-full shadow-md flex items-center justify-center w-10 h-10">
                <PhoneOff className="w-4 h-4 text-red-500" />
              </div>
              <span className="mr-2 text-white text-[11px] font-medium tracking-wider uppercase">
                Unavailable
              </span>
            </>
          )}

          {state.isDialerOn && state.sipConnected && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white animate-pulse" />
          )}
        </div>
      </div>

      {state.isDialerOn && (
        <div
          ref={dialerRef}
          style={dialerStyle}
          onMouseDown={handleDialerMouseDown}
          className={`
            transition-all duration-300 ease-in-out
            ${isDraggingDialer ? 'shadow-2xl' : 'shadow-lg'}
          `}
        >
          <div className="w-72 bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    state.sipConnected ? "bg-green-500" : "bg-red-500"
                  }`}
                />
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {state.sipConnected ? "Registered" : "Registration failed"}
                </span>
              </div>
            </div>

            <div className="p-3">
              <div className="flex items-center gap-2 mb-3 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <input
                  ref={inputRef}
                  type="text"
                  value={phoneNumber}
                  onChange={handleChange}
                  placeholder="(555) 123-4567"
                  className="flex-1 text-sm text-center bg-transparent border-none outline-none text-gray-800 dark:text-white placeholder-gray-400"
                />
                {phoneNumber && (
                  <button
                    onClick={deleteNumber}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    <Delete className="w-3 h-3 text-gray-500" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                {dialPadNumbers.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => numberClick(item.number)}
                    className="flex flex-col items-center justify-center h-12 rounded bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-xs active:scale-95"
                  >
                    <span className="font-semibold text-gray-800 dark:text-white text-lg">
                      {item.number}
                    </span>
                    {item.letters && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {item.letters}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="flex justify-center">
                <button
                  onClick={makeCall}
                  disabled={!phoneNumber || !state.sipConnected}
                  className={`
                    w-12 h-12 rounded-full flex items-center justify-center transition-all
                    ${
                      phoneNumber && state.sipConnected
                        ? "bg-green-500 hover:bg-green-600 active:scale-95"
                        : "bg-gray-300 dark:bg-gray-700 cursor-not-allowed"
                    }
                  `}
                >
                  <Phone
                    className={`w-5 h-5 ${
                      phoneNumber && state.sipConnected
                        ? "text-white"
                        : "text-gray-500"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dialer Window Toggle Button */}
      {state.isDialerOn && (
        <div className="fixed bottom-40 right-0 z-50">
          <button
            onClick={toggleFloatingDialer}
            className={`
              bg-white dark:bg-gray-900 border-l border-t border-b border-gray-200 dark:border-gray-700
              rounded-l-lg p-3 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105
              ${
                state.showFloatingDialer
                  ? "hover:bg-gray-50 dark:hover:bg-gray-800"
                  : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700"
              }
            `}
          >
            {state.showFloatingDialer ? (
              <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            ) : (
              <ChevronLeft className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            )}
          </button>
        </div>
      )}

      {/* Status Indicator */}
      {state.isDialerOn && !state.showFloatingDialer && (
        <div className="fixed top-4 right-4 z-30">
          <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs font-medium text-green-700 dark:text-green-400">
              Available for calls
            </span>
          </div>
        </div>
      )}
    </>
  );
};

export default DialerToggle;
