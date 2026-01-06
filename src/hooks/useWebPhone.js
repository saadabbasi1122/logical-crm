import { useEffect, useRef } from "react";
import JsSIP from "jssip";
import { getSipConfiguration, getCallOptions } from "../utils/sipConfig";
import { useDialer } from "./useDialer";

// ✅ CREATE GLOBAL AUDIO ELEMENT OUTSIDE THE COMPONENT
const globalAudio = new window.Audio();

export function useWebPhone() {
  const {
    state,
    dispatch,
    activeCallsRef,
    callTimerConnectedRef,
    ongoingName,
    uaRef,
    sessionRef,
  } = useDialer();

  const { user_extension, domainName, sip_password, callerId, websocketUrl } =
    getSipConfiguration();

  // Initialize SIP UA
  useEffect(() => {
    if (!state.isDialerOn) {
      if (uaRef.current) {
        console.log("Stopping SIP UA - dialer turned off");
        uaRef.current.stop();
        uaRef.current = null;
      }
      return;
    }

    if (uaRef.current) {
      console.log("SIP UA already exists");
      return;
    }

    console.log("Initializing SIP with config:", {
      user_extension,
      domainName,
      sip_password: sip_password ? sip_password : "missing",
      callerId,
    });

    if (!user_extension || !sip_password) {
      console.error("Missing SIP credentials");
      return;
    }

    try {
      const socket = new JsSIP.WebSocketInterface(websocketUrl);

      const configuration = {
        sockets: [socket],
        uri: `sip:${user_extension}@${domainName}`,
        password: sip_password,
        realm: "*",
        register: true,
        session_timers: true,
        session_expires: 120,
        register_expires: 60,
        transport: "wss",
        hackIpInContact: true,
        contactParams: {
          transport: "wss",
        },
        contact_uri: `sip:${user_extension}@${domainName};transport=wss`,
        connection_recovery_max_interval: 30,
        connection_recovery_min_interval: 2,
        display_name: callerId,
      };

      const ua = new JsSIP.UA(configuration);
      uaRef.current = ua;

      // Event handlers
      ua.on("connected", (e) => {
        console.log("SIP Connected:", e);
        dispatch({ type: "SET_SIP_CONNECTED", payload: true });
      });

      ua.on("disconnected", (e) => {
        console.log("SIP Disconnected:", e);
        dispatch({ type: "SET_SIP_CONNECTED", payload: false });
      });

      ua.on("registrationFailed", (e) => {
        console.error("SIP Registration Failed:", e);
        dispatch({ type: "SET_SIP_CONNECTED", payload: false });
      });

      ua.on("registered", (e) => {
        console.log("SIP Registered successfully:", e);
        dispatch({ type: "SET_SIP_CONNECTED", payload: true });
      });

      ua.on("unregistered", (e) => {
        console.log("SIP Unregistered:", e);
        dispatch({ type: "SET_SIP_CONNECTED", payload: false });
      });

      ua.on("newRTCSession", (data) => {
        console.log("New RTC Session:", data);
        const session = data.session;
        sessionRef.current = session;

        if (session._direction === "outgoing") {
          handleOutgoingCall(session);
        } else if (session._direction === "incoming") {
          handleIncomingCall(session);
        }

        // Common session handlers
        session.on("ended", handleCallEnded);
        session.on("failed", handleCallFailed);
        session.on("cancel", handleCallCancelled);
      });

      // Start the UA
      if (!ua.isRegistered()) ua.register();
      ua.start();
    } catch (error) {
      console.error("Error initializing SIP:", error);
    }

    return () => {
      if (uaRef.current) {
        console.log("Cleaning up SIP UA");
        uaRef.current.stop();
      }
    };
  }, [state.isDialerOn, user_extension, sip_password]);

  // ✅ HELPER FUNCTION TO ADD CALL TO ACTIVE CALLS (PREVENTS DUPLICATES)
  const addToActiveCalls = (session, isIncoming = false) => {
    console.log("🔄 Adding call to active calls");

    // Check if call already exists
    const existingCall = activeCallsRef.current.find(
      (call) => call?.call?._id === session._id
    );

    if (existingCall) {
      console.log("⚠️ Call already exists in active calls, skipping duplicate");
      return;
    }

    const callInfo = {
      call: session,
      hold: false,
      name: isIncoming
        ? session._remote_identity?._display_name || "Unknown"
        : ongoingName.current?.name || ongoingName.current?.number || "Unknown",
      number: isIncoming
        ? session._remote_identity?._uri?._user || "Unknown"
        : ongoingName.current?.number || "Unknown",
    };

    // Hold all existing calls and add the new one
    const updatedCalls = [
      callInfo,
      ...activeCallsRef.current.map((item) => {
        if (item.call && typeof item.call.hold === "function") {
          item.call.hold();
        }
        return { ...item, hold: true };
      }),
    ];

    activeCallsRef.current = updatedCalls;
    console.log(
      "✅ Active calls updated:",
      activeCallsRef.current.length,
      "total calls"
    );
  };

  // ✅ OPTIMIZED AUDIO SETUP - ONLY WORKING METHODS
  const setupAudio = (stream, direction = "unknown") => {
    console.log(`🔊 Setting up ${direction} audio for stream`, stream);

    try {
      // Method 1: Create a dedicated audio element for this stream
      const audioElement = document.createElement("audio");
      audioElement.srcObject = stream;
      audioElement.autoplay = true;
      audioElement.controls = false;
      audioElement.muted = false;

      // Add to DOM temporarily to ensure it plays
      audioElement.style.display = "none";
      document.body.appendChild(audioElement);

      audioElement
        .play()
        .then(() => {
          console.log(`✅ ${direction} audio playback started successfully`);
        })
        .catch((error) => {
          console.error(`❌ Error playing ${direction} audio:`, error);
        });

      // Method 2: Also use global audio as backup
      globalAudio.pause();
      globalAudio.srcObject = stream;
      globalAudio.autoplay = true;
      globalAudio.controls = false;
      globalAudio.muted = false;

      globalAudio
        .play()
        .then(() => {
          console.log(`✅ Global audio for ${direction} started successfully`);
        })
        .catch((error) => {
          console.error(`❌ Global audio for ${direction} failed:`, error);
        });

      // Cleanup function to remove the temporary audio element later
      setTimeout(() => {
        if (audioElement && audioElement.parentNode) {
          audioElement.parentNode.removeChild(audioElement);
        }
      }, 1000);
    } catch (error) {
      console.error(`❌ Error setting up ${direction} audio:`, error);
    }
  };

  const handleOutgoingCall = (session) => {
    console.log("🔊 Handling outgoing call");
    dispatch({ type: "SET_CALL_STATE", payload: "Calling" });

    // ✅ ADD TO ACTIVE CALLS ONLY ONCE
    addToActiveCalls(session, false);

    session.on("connected", () => {
      console.log("📞 Outgoing call connected");
    });

    session.on("accepted", () => {
      console.log("✅ Outgoing call accepted");
      dispatch({ type: "SET_CALL_STATE", payload: "Connected" });
      dispatch({ type: "SET_OUTGOING_VIDEO", payload: true });
      dispatch({ type: "SET_CALL_TIMER", payload: 1 });
      dispatch({ type: "SET_CALL_TIMER_CONNECTED", payload: 1 });
      callTimerConnectedRef.current = 1;
    });

    // ✅ ONLY THE WORKING AUDIO METHOD FOR OUTGOING CALLS
    session.connection.addEventListener("addstream", (e) => {
      console.log("🔊 OUTGOING: connection.addEventListener triggered");
      setupAudio(e.stream, "OUTGOING-connection");
    });
  };

  const handleIncomingCall = (session) => {
    console.log("🔊 Handling incoming call");

    // ✅ PRESERVE ALL ORIGINAL INCOMING CALL LOGIC
    const headers = session?._request?.headers;
    console.log(headers, "headers1212");

    dispatch({ type: "SET_SHOW", payload: false });
    dispatch({ type: "SET_CALL_STATE", payload: "incoming" });
    dispatch({ type: "SET_OUTGOING_VIDEO", payload: true });
    dispatch({ type: "SET_MINIMIZE_OPEN", payload: true });
    dispatch({ type: "SET_CALL_RING", payload: true });
    dispatch({
      type: "SET_INCOMING_NAME",
      payload: session._remote_identity?._display_name || "Unknown",
    });

    // ✅ ADD TO ACTIVE CALLS IMMEDIATELY (ONLY ONCE)
    addToActiveCalls(session, true);

    session.on("progress", () => {
      dispatch({ type: "SET_CALL_RING", payload: true });
    });

    session.on("confirmed", () => {
      console.log("📞 Incoming call confirmed");
    });

    session.on("accepted", () => {
      console.log("✅ Incoming call accepted");
      dispatch({ type: "SET_CALL_STATE", payload: "Connected" });
      dispatch({ type: "SET_CALL_RING", payload: false });
      dispatch({ type: "SET_CALL_TIMER", payload: 1 });
      dispatch({ type: "SET_CALL_TIMER_CONNECTED", payload: 1 });
      callTimerConnectedRef.current = 1;

      // ✅ UPDATE EXISTING CALL INFO WITHOUT ADDING DUPLICATE
      const existingCallIndex = activeCallsRef.current.findIndex(
        (call) => call?.call?._id === session._id
      );

      if (existingCallIndex !== -1) {
        // Update the existing call with more complete info
        activeCallsRef.current[existingCallIndex] = {
          ...activeCallsRef.current[existingCallIndex],
          name: session._remote_identity?._display_name || "Unknown",
          number: session._remote_identity?._uri?._user || "Unknown",
        };

        // Hold all other calls
        activeCallsRef.current = activeCallsRef.current.map((item, index) => {
          if (
            index !== existingCallIndex &&
            item.call &&
            typeof item.call.hold === "function"
          ) {
            item.call.hold();
            return { ...item, hold: true };
          }
          return item;
        });
      }
    });

    // ✅ AUDIO HANDLING FOR INCOMING CALLS - COMPREHENSIVE APPROACH
    session.on("peerconnection", (event) => {
      console.log("🔊 INCOMING: peerconnection event triggered");
      const peerConnection = event.peerconnection;

      peerConnection.ontrack = (trackEvent) => {
        console.log("🔊 INCOMING: peerconnection.ontrack triggered");
        if (trackEvent.streams && trackEvent.streams[0]) {
          setupAudio(trackEvent.streams[0], "INCOMING-peertrack");
        }
      };

      peerConnection.onaddstream = (streamEvent) => {
        console.log("🔊 INCOMING: peerconnection.onaddstream triggered");
        setupAudio(streamEvent.stream, "INCOMING-peerstream");
      };
    });

    // ✅ BACKUP METHODS FOR INCOMING CALLS (in case peerconnection doesn't work)
    session.on("addstream", function (e) {
      console.log("🔊 INCOMING: session.on addstream triggered");
      setupAudio(e.stream, "INCOMING-session");
    });

    if (session.connection) {
      session.connection.addEventListener("addstream", (e) => {
        console.log("🔊 INCOMING: connection.addEventListener triggered");
        setupAudio(e.stream, "INCOMING-connection");
      });
    }
  };

  const handleCallEnded = (e) => {
    console.log(
      "📞 Call ended:",
      e,
      activeCallsRef.current,
      "checkeventshwyss"
    );
    dispatch({ type: "SET_CALL_RING", payload: false });
    dispatch({ type: "SET_OUTGOING_VIDEO", payload: false });

    // ✅ Clean up global audio
    try {
      globalAudio.pause();
      if (globalAudio.src && globalAudio.src.startsWith("blob:")) {
        window.URL.revokeObjectURL(globalAudio.src);
      }
      globalAudio.src = "";
      globalAudio.srcObject = null;
    } catch (error) {
      console.log("Error cleaning up global audio:", error);
    }

    // ✅ PRESERVE ORIGINAL CALL FILTERING LOGIC
    if (e.originator === "remote") {
      const endedCallId = e.message?.call_id;
      activeCallsRef.current = activeCallsRef.current.filter((c) => {
        const sessionId = c?.call?._id;
        const sessionCallIdOnly = sessionId?.substring(0, endedCallId?.length);
        console.log(sessionCallIdOnly, endedCallId, "endedCallIdchcekadd");
        return sessionCallIdOnly !== endedCallId;
      });
      console.log(
        "Updated active calls after filtering:",
        activeCallsRef.current
      );
    } else {
      activeCallsRef.current = [];
    }

    // ✅ PRESERVE ORIGINAL RESET LOGIC
    if (activeCallsRef.current.length === 0) {
      dispatch({ type: "RESET_CALL_STATE" });
    }

    console.log("📞 Active calls after end:", activeCallsRef.current.length);
  };

  const handleCallFailed = (e) => {
    console.log("❌ Call failed:", e, "checkeventsfailed");
    dispatch({ type: "SET_CALL_RING", payload: false });
    dispatch({ type: "SET_OUTGOING_VIDEO", payload: false });

    // ✅ Clean up global audio
    try {
      globalAudio.pause();
      if (globalAudio.src && globalAudio.src.startsWith("blob:")) {
        window.URL.revokeObjectURL(globalAudio.src);
      }
      globalAudio.src = "";
      globalAudio.srcObject = null;
    } catch (error) {
      console.log("Error cleaning up global audio:", error);
    }

    // ✅ PRESERVE ORIGINAL CALL FILTERING LOGIC
    if (e.originator === "remote") {
      const endedCallId = e.message?.call_id;
      activeCallsRef.current = activeCallsRef.current.filter((c) => {
        const sessionId = c?.call?._id;
        const sessionCallIdOnly = sessionId?.substring(0, endedCallId?.length);
        console.log(sessionCallIdOnly, endedCallId, "endedCallIdchcekadd");
        return sessionCallIdOnly !== endedCallId;
      });
      console.log(
        "Updated active calls after filtering:",
        activeCallsRef.current
      );
    }

    if (activeCallsRef.current.length === 0) {
      dispatch({ type: "RESET_CALL_STATE" });
    }
  };

  const handleCallCancelled = () => {
    console.log("📞 Call cancelled");
    dispatch({ type: "SET_MINIMIZE_OPEN", payload: false });
    dispatch({ type: "SET_CALL_RING", payload: false });

    // ✅ Clean up global audio
    try {
      globalAudio.pause();
      if (globalAudio.src && globalAudio.src.startsWith("blob:")) {
        window.URL.revokeObjectURL(globalAudio.src);
      }
      globalAudio.src = "";
      globalAudio.srcObject = null;
    } catch (error) {
      console.log("Error cleaning up global audio:", error);
    }

    console.log("callingchecknull", state.callState);
    if (activeCallsRef.current.length === 0) {
      dispatch({ type: "SET_CALL_STATE", payload: null });
    }

    dispatch({ type: "SET_SHOW", payload: false });

    if (sessionRef.current) {
      sessionRef.current.terminate();
    }

    console.log("callstatenullwhy", activeCallsRef.current);
    if (activeCallsRef.current.length === 0) {
      activeCallsRef.current = [];
    }
  };

  const makeCall = (number) => {
    console.log("📞 makeCall called with:", number);
    console.log("UA exists:", !!uaRef.current);
    console.log("SIP Connected:", state.sipConnected);

    if (!uaRef.current) {
      console.error("SIP UA not initialized");
      alert("Phone not initialized. Please check your connection.");
      return;
    }

    if (!state.sipConnected) {
      console.error("SIP not connected");
      alert("Phone not connected. Please wait for connection.");
      return;
    }

    if (uaRef.current && number) {
      const options = getCallOptions();

      console.log("Making call with options:", options);

      dispatch({ type: "SET_CALL_STATE", payload: "Calling" });
      dispatch({ type: "SET_SHOW", payload: true });
      ongoingName.current = { number };

      try {
        uaRef.current.call(`sip:${number}@${domainName}`, options);
        console.log("✅ Call initiated successfully");
      } catch (error) {
        console.error("❌ Error making call:", error);
        dispatch({ type: "SET_CALL_STATE", payload: null });
        dispatch({ type: "SET_SHOW", payload: false });
        alert("Failed to make call. Please try again.");
      }
    }
  };

  const answerCall = () => {
    console.log("📞 Answering call");
    try {
      if (sessionRef.current) {
        sessionRef.current.answer({
          mediaConstraints: { audio: true, video: false },
          sessionTimersExpires: 60,
          pcConfig: {
            iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }],
            iceTransportPolicy: "all",
            rtcpMuxPolicy: "require",
          },
        });
      }
    } catch (error) {
      console.error("❌ Error answering call:", error);
      console.log("callingchecknull", state.callState);
      dispatch({ type: "SET_CALL_STATE", payload: null });
      dispatch({ type: "SET_MINIMIZE_OPEN", payload: false });
    }
  };

  const rejectCall = () => {
    console.log("📞 Rejecting call");
    try {
      if (sessionRef.current) {
        sessionRef.current.terminate();
        dispatch({ type: "SET_MINIMIZE_OPEN", payload: false });
        dispatch({ type: "SET_CALL_RING", payload: false });
        console.log("callstatenullwhy", activeCallsRef.current);
        activeCallsRef.current = [];
      }
    } catch (error) {
      console.error("❌ Error rejecting call:", error);
    }
  };

  const endCall = () => {
    console.log("📞 Ending call", "jssip end", sessionRef.current);
    try {
      if (activeCallsRef.current.length > 0 && sessionRef.current) {
        const isOnHold = activeCallsRef.current[0].call.isOnHold().local;
        console.log(isOnHold, "isOnHoldcheck");

        // ✅ PRESERVE ORIGINAL UNHOLD LOGIC
        if (isOnHold) {
          try {
            sessionRef.current.unhold();
            console.log("Call was on hold, unholding before termination");
          } catch (err) {
            console.warn("Error unholding call before termination", err);
          }
        }

        setTimeout(() => {
          if (sessionRef.current) {
            sessionRef.current.terminate();
          }
        }, 1000);

        dispatch({ type: "SET_SHOW", payload: false });
        dispatch({ type: "SET_MINIMIZE_OPEN", payload: false });
        activeCallsRef.current = [];
      }
    } catch (error) {
      console.error("❌ Error ending call:", error, "comingerror");
    }

    // ✅ PRESERVE ORIGINAL RESET LOGIC
    dispatch({ type: "SET_SHOW", payload: false });
    dispatch({ type: "SET_MINIMIZE_OPEN", payload: false });
    console.log("callingchecknull", state.callState);

    if (activeCallsRef.current.length === 0) {
      dispatch({ type: "SET_CALL_STATE", payload: null });
    }

    console.log("callstatenullwhy", activeCallsRef.current);

    dispatch({ type: "SET_CALL_TIMER", payload: null });
    dispatch({ type: "SET_CALL_TIMER_CONNECTED", payload: null });
  };

  const muteCall = () => {
    if (activeCallsRef.current.length === 0) return;

    if (state.mute) {
      const updatedSessions = activeCallsRef.current.map((item) => {
        if (item.call && typeof item.call.unmute === "function") {
          item.call.unmute();
        }
        return item;
      });
      console.log("callstatenullwhy", activeCallsRef.current);
      activeCallsRef.current = updatedSessions;
      dispatch({ type: "SET_MUTE", payload: false });
    } else {
      const updatedSessions = activeCallsRef.current.map((item) => {
        if (item.call && typeof item.call.mute === "function") {
          item.call.mute();
        }
        return item;
      });
      console.log("callstatenullwhy", activeCallsRef.current);
      activeCallsRef.current = updatedSessions;
      dispatch({ type: "SET_MUTE", payload: true });
    }
  };

  const callHold = () => {
    console.log(
      activeCallsRef.current.length === 0,
      state.callState !== "Connected",
      "calllhold"
    );
    if (activeCallsRef.current.length === 0) return;

    const manageCall = activeCallsRef.current.map((item) => {
      if (
        item.call &&
        typeof item.call.hold === "function" &&
        typeof item.call.unhold === "function"
      ) {
        if (item.hold) {
          item.call.unhold();
          return { ...item, hold: false };
        } else {
          item.call.hold();
          return { ...item, hold: true };
        }
      }
      return item;
    });

    console.log("callstatenullwhy", activeCallsRef.current);
    activeCallsRef.current = manageCall;
  };

  const transferCall = async (number) => {
    console.log(
      "📞 Transferring call to:",
      number,
      sessionRef.current,
      state.callState,
      number,
      "numbercheck"
    );
    try {
      if (state.callState === "incoming") {
        if (sessionRef.current) {
          const responseOptions = {
            status_code: 302,
            reason_phrase: "Call Redirected",
            extraHeaders: [`Contact: <sip:${number}@${domainName}>`],
          };
          sessionRef.current.terminate(responseOptions);
        }
      } else {
        if (
          activeCallsRef.current.length > 0 &&
          state.callState === "Connected"
        ) {
          const currentCall =
            activeCallsRef.current.length > 1
              ? activeCallsRef.current.find((c) => !c.hold) ||
                activeCallsRef.current[0]
              : activeCallsRef.current[0];

          console.log(currentCall, "currentCallcheck");
          const options = getCallOptions();

          const referRequest = await currentCall.call.refer(
            `sip:${number}@${domainName}`,
            options
          );
          console.log("✅ Transfer succeeded:", referRequest);

          if (referRequest && activeCallsRef.current.length === 1) {
            activeCallsRef.current = [];
            dispatch({ type: "SET_CALL_TIMER", payload: null });
            dispatch({ type: "SET_CALL_TIMER_CONNECTED", payload: null });
            console.log("callstatenullwhy", activeCallsRef.current);
            dispatch({ type: "SET_SHOW", payload: false });
            dispatch({ type: "SET_MINIMIZE_OPEN", payload: false });
          }
        }
      }
    } catch (error) {
      console.error("❌ Error during call transfer:", error);
      alert("Transfer failed. Please try again.");
    }
  };

  const attendedTransfer = () => {
    if (activeCallsRef.current.length < 2) {
      console.log("⚠️ Need at least 2 calls for attended transfer");
      return;
    }

    console.log(
      "📞 Performing attended transfer",
      activeCallsRef,
      "Checking active calls"
    );

    try {
      const replaces =
        activeCallsRef.current[1].call._dialog._id.call_id +
        ";" +
        "to-tag=" +
        activeCallsRef.current[1].call._dialog._id.remote_tag +
        ";" +
        "from-tag=" +
        activeCallsRef.current[1].call._dialog._id.local_tag;

      const encodedReplaces = encodeURIComponent(replaces);
      const referTarget = `sip:${activeCallsRef.current[1].call._remote_identity._uri._user}@${activeCallsRef.current[1].call._remote_identity._uri._host}?Replaces=${encodedReplaces}`;

      activeCallsRef.current[0].call.refer(referTarget, getCallOptions());
      console.log("✅ Attended transfer initiated");
    } catch (error) {
      console.error("❌ Attended transfer failed:", error);
      alert("Attended transfer failed. Please try again.");
    }
  };

  const currentCallEnd = (item, index) => {
    console.log("📞 Ending specific call:", item, index, "Avtive");
    try {
      if (item.call && !item.call.isEnded()) {
        item.call.terminate();
        console.log("callstatenullwhy", activeCallsRef.current);
        activeCallsRef.current = activeCallsRef.current.filter(
          (c) => c?.call?._id !== item?.call?._id
        );
      }
    } catch (error) {
      console.error(
        "❌ Error ending current call:",
        error,
        "checkerrowhatcoming"
      );
    }
  };

  const currentCallHold = (item) => {
    console.log("📞 Toggling hold for call:", item);
    const updatedState = activeCallsRef.current.map((callItem) => {
      console.log(callItem, item, "checkitem");
      if (item.call._id === callItem.call._id) {
        console.log(callItem, item, "checkitem");
        const isOnHold = item.call.isOnHold().local;
        if (!isOnHold) {
          callItem.call.hold();
        } else {
          callItem.call.unhold();
        }
        return { ...callItem, hold: !isOnHold };
      } else {
        console.log(callItem, item, "checkitem");
        const isOnHold = callItem.call.isOnHold().local;
        if (!isOnHold) {
          callItem.call.hold();
        }
        return { ...callItem, hold: true };
      }
    });
    console.log("callstatenullwhy", activeCallsRef.current);
    activeCallsRef.current = updatedState;
  };

  return {
    makeCall,
    answerCall,
    rejectCall,
    endCall,
    muteCall,
    callHold,
    transferCall,
    attendedTransfer,
    currentCallEnd,
    currentCallHold,
  };
}
