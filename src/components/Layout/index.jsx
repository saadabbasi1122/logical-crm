import React, { useState, useEffect, useCallback } from "react";
import Sidebar from "./Sidebar";
import { useDarkMode } from "../../lib/useDarkMode";
import Header from "./Header";
import { useDialer } from "../../context/DialerContext";
import DialerToggle from "../../components/ui/DialerToggleButton";
import WebPhone from "../../components/ui/Dialer/WebPhone";
import ConfirmRefreshModal from "../../components/ui/ConfirmRefreshModal";

function useRefreshConfirmation(when) {
  const { state: dialerState } = useDialer();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const handleConfirm = useCallback(() => {
    setIsNavigating(true);
    setShowConfirm(false);
    // Remove all our handlers to allow the refresh/navigation to proceed
    const preventUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.removeEventListener("beforeunload", preventUnload, {
      capture: true,
    });
    window.removeEventListener("unload", preventUnload, { capture: true });
    // Small delay to allow state to update before refreshing
    setTimeout(() => {
      window.location.reload();
    }, 100);
  }, []);

  const handleCancel = useCallback(() => {
    setShowConfirm(false);
  }, []);

  // Handle refresh attempts only (F5, Ctrl+F5, browser refresh button)
  useEffect(() => {
    if (!when || dialerState.isLoggingOut) return;

    const handleKeyDown = (e) => {
      const isInputField =
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.isContentEditable;

      const isRefreshKey =
        !isInputField && (e.key === "F5" || (e.ctrlKey && e.key === "F5"));

      if (isRefreshKey) {
        // Prevent default browser refresh
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        // Show our custom modal
        setShowConfirm(true);
      }
    };

    // Handle right-click refresh on browser's refresh button only
    const handleContextMenu = (e) => {
      const isRefreshButton =
        e.target.closest('button[aria-label*="reload"]') ||
        e.target.closest('button[title*="Reload"]') ||
        e.target.closest('button[title*="Refresh"]') ||
        e.target.closest('[role="button"][title*="Reload"]') ||
        e.target.closest('[role="button"][title*="Refresh"]');

      if (isRefreshButton) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setShowConfirm(true);
      }
    };

    // Handle beforeunload to show confirmation
    const handleBeforeUnload = (e) => {
      if (isNavigating) return;
      // or navigate away from the page
      e.preventDefault();
      e.returnValue = "";
      return "";
    };

    // Add event listeners
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("keydown", handleKeyDown, { capture: true });
    document.addEventListener("contextmenu", handleContextMenu, {
      capture: true,
    });

    // Cleanup
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.removeEventListener("contextmenu", handleContextMenu, {
        capture: true,
      });
    };
  }, [when, isNavigating, dialerState.isLoggingOut]);

  return { showConfirm, handleConfirm, handleCancel };
}

export default function Layout({ children }) {
  const { state: DIALER_STATE } = useDialer();
  const [isDarkMode] = useDarkMode();
  const [sidebar, setSidebar] = useState(true);
  const { showConfirm, handleConfirm, handleCancel } = useRefreshConfirmation(
    DIALER_STATE.isDialerOn
  );
  const user = JSON.parse(localStorage.getItem("user"));
  const toggleSidebar = () => {
    setSidebar((prevState) => !prevState);
    // Force a redraw to ensure the UI updates
    setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 100);
  };

  // Add event listener for keyboard shortcut to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey && e.key === "s") {
        toggleSidebar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div
      className={`min-h-screen flex w-full ${
        isDarkMode ? "dark bg-gray-950" : "bg-gray-50"
      }`}
    >
      <Sidebar sidebar={sidebar} toggleSidebar={toggleSidebar} />
      <div className="flex-1 flex flex-col max-h-screen overflow-hidden bg-white dark:bg-gray-950">
        <Header toggleSidebar={toggleSidebar} />
        <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
          {children}
        </main>
      </div>
      {user && user?.user?.dialer_user_info?.extension && (
        <>
          <DialerToggle />
          <WebPhone />
          <ConfirmRefreshModal
            isOpen={showConfirm}
            onConfirm={handleConfirm}
            onCancel={handleCancel}
          />
        </>
      )}
    </div>
  );
}
