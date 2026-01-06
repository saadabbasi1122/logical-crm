import React, { useEffect } from "react";
import { useWebPhone } from "../../../hooks/useWebPhone";
import { useDialer } from "../../../hooks/useDialer";
import ContactModal from "./ContactModal";
import Draggable from "react-draggable";
import RefWrapper from "./RefWrapper";
import { X } from "lucide-react";
import Ringing from "./CallRing/Ringing.mp3";
import cellphoneRing from "./CallRing/cellphone.mp3";
import AudioPlayer from "react-audio-player";
import MinimizeIncomingCall from "./MinimizeIncomingCall";
import MinimizeCallScreen from "./MinimizeCallScreen";

function WebPhone() {
  const { state, dispatch, nodeRef, activeCallsRef, sessionRef } = useDialer();
  const {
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
  } = useWebPhone();

  // Timer effects
  useEffect(() => {
    if (!state.callTimer) return;
    const time = setTimeout(() => {
      dispatch({ type: "SET_CALL_TIMER", payload: state.callTimer + 1 });
    }, 1000);
    return () => clearTimeout(time);
  }, [state.callTimer, dispatch]);

  useEffect(() => {
    if (!state.callTimerConnected) return;
    const time = setTimeout(() => {
      dispatch({
        type: "SET_CALL_TIMER_CONNECTED",
        payload: state.callTimerConnected + 1,
      });
    }, 1000);
    return () => clearTimeout(time);
  }, [state.callTimerConnected, dispatch]);

  // Auto-cleanup when no active calls
  useEffect(() => {
    if (activeCallsRef.current.length === 0) {
      console.log("No active calls - cleaning up state");
      dispatch({ type: "RESET_CALL_STATE" });
    }
  }, [activeCallsRef.current.length, dispatch]);

  // ✅ PREVENT BIG MODAL FROM EVER SHOWING
  useEffect(() => {
    if (state.show) {
      console.log("🚫 Preventing big modal - redirecting to minimize");
      dispatch({ type: "SET_SHOW", payload: false }); // Never show big modal
      if (state.callState && state.callState !== "incoming") {
        dispatch({ type: "SET_MINIMIZE_OPEN", payload: true }); // Always use minimize
      }
    }
  }, [state.show, state.callState, dispatch]);

  // ✅ AUTO-MINIMIZE CALLS (NO BIG MODAL EVER)
  useEffect(() => {
    if (state.callState && state.callState !== null) {
      console.log("📱 Auto-minimizing call state:", state.callState);
      dispatch({ type: "SET_MINIMIZE_OPEN", payload: true });
      dispatch({ type: "SET_SHOW", payload: false }); // Ensure no big modal
    }
  }, [state.callState, dispatch]);

  const transferCallNavigate = () => {
    console.log("Transfer call navigate");
    dispatch({ type: "SET_CONTACT_LIST_OPEN", payload: true });
    dispatch({ type: "SET_ADD_OR_TRANSFER", payload: "transfer" });
  };

  const fullScreen = () => {
    console.log("ℹ️ Full screen requested but staying minimized");
    // Do nothing - keep it minimized
    // You could expand the minimize widget here if needed
  };

  return (
    <div style={{ position: "relative" }}>
      {/* Audio for incoming call ring */}
      {state.callRing && <AudioPlayer src={Ringing} autoPlay loop />}
      {state.callingNumber && <AudioPlayer src={cellphoneRing} autoPlay loop />}

      {/* Contact Modal */}
      {state.contactlistOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <ContactModal
            setContactlistOpen={(open) =>
              dispatch({ type: "SET_CONTACT_LIST_OPEN", payload: open })
            }
            makeCall1={makeCall}
            addortransfer={state.addortransfer}
            TransferCall={transferCall}
          />
        </div>
      )}

      {/* 🚫 BIG MODAL COMPLETELY REMOVED - NO MORE state.show MODAL */}

      {/* ✅ INCOMING CALL WIDGET - BOTTOM RIGHT */}
      {state.minimizeOpen && state.callState === "incoming" && (
        <Draggable nodeRef={nodeRef} bounds="body">
          <div
            ref={nodeRef}
            style={{
              position: "fixed",
              bottom: "20px",
              right: "20px",
              zIndex: 9999,
              background: "white",
              borderRadius: "12px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
              border: "1px solid #e5e7eb",
            }}
          >
            <MinimizeIncomingCall
              answerCall={answerCall}
              rejectCall={rejectCall}
              activeCalls={activeCallsRef.current}
              incomingName={state.incomingName}
              setAddortransfer={(value) =>
                dispatch({ type: "SET_ADD_OR_TRANSFER", payload: value })
              }
              setContactlistOpen={(open) =>
                dispatch({ type: "SET_CONTACT_LIST_OPEN", payload: open })
              }
            />
          </div>
        </Draggable>
      )}

      {/* ✅ ACTIVE CALL WIDGET - BOTTOM RIGHT */}
      {state.minimizeOpen &&
        state.callState &&
        state.callState !== "incoming" &&
        state.callState !== null && (
          <Draggable bounds="body">
            <div
              style={{
                position: "fixed",
                bottom: "20px",
                right: "20px",
                zIndex: 9999,
                background: "white",
                borderRadius: "12px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
                border: "1px solid #e5e7eb",
                cursor: "move",
              }}
            >
              <MinimizeCallScreen
                callState={state.callState}
                endCall={endCall}
                callHold={callHold}
                activeCalls={activeCallsRef.current}
                fullScreen={fullScreen} // Does nothing now
                callTimer={state.callTimer}
                muteCall={muteCall}
                mute={state.mute}
                transferCallNavigate={transferCallNavigate}
              />
            </div>
          </Draggable>
        )}
    </div>
  );
}

export default WebPhone;
