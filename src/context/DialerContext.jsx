// src/context/DialerContext.jsx
import React, { createContext, useReducer, useRef } from "react";

export const DialerContext = createContext();

const initialState = {
  isLoggingOut: false,
  isDialerOn: false,
  showFloatingDialer: false,
  callState: null,
  callingNumber: false,
  sipConnected: false,
  activeCallsRender: [],
  callTimer: null,
  callTimerConnected: null,
  minimizeOpen: null,
  callRing: null,
  incomingName: "",
  contactlistOpen: null,
  isKeypad: false,
  mute: null,
  outgoingVideo: false,
  addortransfer: "",
  show: false,
};

function dialerReducer(state, action) {
  console.log("Reducer called with:", action.type, action.payload);
  console.log("Current state:", state);

  switch (action.type) {
    case "TOGGLE_DIALER_STATUS":
      return {
        ...state,
        isDialerOn: action.payload,
        showFloatingDialer: action.payload,
        sipConnected: action.payload ? state.sipConnected : false,
      };

    case "TOGGLE_FLOATING_DIALER":
      return {
        ...state,
        showFloatingDialer: !state.showFloatingDialer,
      };

    case "SET_SIP_CONNECTED":
      return {
        ...state,
        sipConnected: action.payload,
      };

    case "SET_CALL_STATE":
      console.log("Setting call state to:", action.payload);
      return {
        ...state,
        callState: action.payload,
        callingNumber: action.payload != "Calling" ? false : true,
      };

    case "SET_CALL_TIMER":
      return {
        ...state,
        callTimer: action.payload,
      };

    case "SET_CALL_TIMER_CONNECTED":
      return {
        ...state,
        callTimerConnected: action.payload,
      };

    case "SET_MINIMIZE_OPEN":
      return {
        ...state,
        minimizeOpen: action.payload,
      };

    case "SET_CALL_RING":
      return {
        ...state,
        callRing: action.payload,
      };

    case "SET_INCOMING_NAME":
      return {
        ...state,
        incomingName: action.payload,
      };

    case "SET_CONTACT_LIST_OPEN":
      return {
        ...state,
        contactlistOpen: action.payload,
      };

    case "SET_KEYPAD":
      return {
        ...state,
        isKeypad: action.payload,
      };

    case "SET_MUTE":
      return {
        ...state,
        mute: action.payload,
      };

    case "SET_SHOW":
      console.log("Setting show to:", action.payload);
      return {
        ...state,
        show: action.payload,
      };

    case "SET_ADD_OR_TRANSFER":
      return {
        ...state,
        addortransfer: action.payload,
      };

    case "SET_OUTGOING_VIDEO":
      return {
        ...state,
        outgoingVideo: action.payload,
      };

    case "RESET_CALL_STATE":
      return {
        ...state,
        callState: null,
        callingNumber: false,
        show: null,
        minimizeOpen: null,
        callTimer: null,
        callTimerConnected: null,
        mute: false,
        callRing: false,
        outgoingVideo: false,
      };

    // ✅ New: Reset the entire dialer state
    case "SET_LOGGING_OUT":
      return {
        ...state,
        isLoggingOut: true,
      };

    // ✅ New: Reset the entire dialer state
    case "RESET_DIALER_STATE":
      return {
        ...initialState,
      };

    default:
      console.log("Unknown action type:", action.type);
      return state;
  }
}

// ✅ Updated hook to include resetDialerState
export const useDialer = () => {
  const context = React.useContext(DialerContext);
  if (context === undefined) {
    throw new Error("useDialer must be used within a DialerProvider");
  }

  const resetDialerState = () => {
    context.dispatch({ type: "RESET_DIALER_STATE" });
  };

  const prepareForLogout = () => {
    context.dispatch({ type: "SET_LOGGING_OUT" });
  };

  return {
    ...context,
    resetDialerState,
    prepareForLogout,
  };
};

export function DialerProvider({ children }) {
  const [state, dispatch] = useReducer(dialerReducer, initialState);
  const activeCallsRef = useRef([]);
  const callTimerConnectedRef = useRef(0);
  const ongoingName = useRef();
  const nodeRef = useRef(null);
  const uaRef = useRef(null);
  const sessionRef = useRef(null);

  const value = {
    state,
    dispatch,
    activeCallsRef,
    callTimerConnectedRef,
    ongoingName,
    nodeRef,
    uaRef,
    sessionRef,
  };

  return (
    <DialerContext.Provider value={value}>{children}</DialerContext.Provider>
  );
}
