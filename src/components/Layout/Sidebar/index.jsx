import React, { useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { menu } from "../../../components/Layout/Sidebar/Menu";
import useAuth from "../../../lib/useAuth";
import usePermissions from "../../../lib/userPermission";
import { ChevronDown, LogOut, User, Menu as MenuIcon } from "lucide-react";
import DarkSwitch from "../../ui/DarkSwitch";
import { useDarkMode } from "../../../lib/useDarkMode";
import { useNavigate } from "react-router-dom";
import { useDialer } from "../../../context/DialerContext";
import LogOutModal from "../../ui/LogOutModal";
import {
  logo_towingwiz,
  logo_logical,
  logo_logical_dark,
} from "../../../assets/images";

export default function Sidebar({ sidebar, toggleSidebar }) {
  const {
    resetDialerState,
    prepareForLogout,
    state: DIALER_STATE,
  } = useDialer();
  const navigate = useNavigate();
  const hostname = window.location.hostname === "towingwiz.com";
  const sidebarRef = useRef();
  const { hasPermission } = usePermissions();
  const [isDarkMode] = useDarkMode();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const location = useLocation();
  const currentPath = location.pathname;

  const { logoutUser } = useAuth();
  const handleLogout = () => {
    resetDialerState();
    logoutUser();
    window.location.reload();
  };

  const handleConfirmLogout = () => {
    prepareForLogout();
    setTimeout(() => {
      handleLogout();
    }, 50);
  };

  const [expandedMenus, setExpandedMenus] = useState({});

  const toggleMenu = (menuPath) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [menuPath]: !prev[menuPath],
    }));
  };

  useEffect(() => {
    const paths = currentPath.split("/").filter(Boolean);
    const newExpandedMenus = {};

    let currentPathSegment = "";
    paths.forEach((segment) => {
      currentPathSegment = currentPathSegment
        ? `${currentPathSegment}/${segment}`
        : `/${segment}`;
      newExpandedMenus[currentPathSegment] = true;
    });

    setExpandedMenus((prev) => ({
      ...prev,
      ...newExpandedMenus,
    }));
  }, [currentPath]);

  const [isAnimationComplete, setIsAnimationComplete] = useState(true);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [collapsedSubmenu, setCollapsedSubmenu] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [tooltipContent, setTooltipContent] = useState("");
  const [submenuPosition, setSubmenuPosition] = useState({ x: 0, y: 0 });
  const [submenuContent, setSubmenuContent] = useState(null);
  const [submenuButtonRef, setSubmenuButtonRef] = useState(null);
  const [submenuOpensUpward, setSubmenuOpensUpward] = useState(false);
  const [isOpeningSubmenu, setIsOpeningSubmenu] = useState(false);
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [settingsMenuLocked, setSettingsMenuLocked] = useState(false);
  const [isClickingSubmenu, setIsClickingSubmenu] = useState(false);

  // Bulletproof Settings menu state management
  const setSubmenuOpensUpwardBulletproof = (value, isSettings = false) => {
    if (isSettings) {
      setSubmenuOpensUpward(true);
      setSettingsMenuLocked(true);
      setIsSettingsMenuOpen(true);
      return;
    }

    // Only allow state change if Settings menu is not locked
    if (!settingsMenuLocked) {
      setSubmenuOpensUpward(value);
    }
  };

  // Bulletproof effect: Ensure Settings menu stays locked when it should be
  useEffect(() => {
    if (settingsMenuLocked && !submenuOpensUpward) {
      setSubmenuOpensUpward(true);
    }
  }, [settingsMenuLocked, submenuOpensUpward]);

  const handleTooltipShow = (event, content) => {
    if (!sidebar) {
      const rect = event.currentTarget.getBoundingClientRect();
      setTooltipPosition({
        x: rect.right + 8,
        y: rect.top + rect.height / 2,
      });
      setTooltipContent(content);
    }
  };

  const handleSubmenuShow = (event, item) => {
    if (!sidebar) {
      setIsOpeningSubmenu(true);

      const rect = event.currentTarget.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const estimatedSubmenuHeight = Math.min(450, viewportHeight * 0.8);
      const estimatedSubmenuWidth = 200; // w-[200px]

      // Calculate optimal position
      let topPosition = rect.top;
      let leftPosition = rect.right + 8;

      // Check if submenu would go off the right side of viewport
      if (leftPosition + estimatedSubmenuWidth > viewportWidth) {
        leftPosition = rect.left - estimatedSubmenuWidth - 8;
      }

      // Force upward opening for bottom items - much more aggressive approach
      const isSettingsMenu = item.title === "Settings";
      const isInBottomHalf = rect.top > viewportHeight * 0.5; // Bottom half
      const wouldOverflowBottom =
        rect.bottom + estimatedSubmenuHeight > viewportHeight - 20;
      const isNearBottom = rect.bottom > viewportHeight * 0.6; // Near bottom

      // FORCE Settings to always open upward - no exceptions
      if (isSettingsMenu) {
        // Calculate optimal position to show all items
        // Position submenu so its bottom aligns with button's top (not bottom)
        topPosition = rect.top - estimatedSubmenuHeight;

        // Ensure the submenu is visible within viewport (minimum 8px from top)
        if (topPosition < 8) {
          topPosition = 8;
        }

        // If submenu would be too high, position it so bottom aligns with button bottom
        // This ensures the last items are visible
        const maxTopPosition = rect.bottom - estimatedSubmenuHeight;
        if (topPosition > maxTopPosition) {
          topPosition = maxTopPosition;
        }

        // Final check: ensure we don't go above viewport
        if (topPosition < 8) {
          topPosition = 8;
        }

        // BULLETPROOF: Lock the state to true and prevent any changes
        setSubmenuOpensUpwardBulletproof(true, true);
      }
      // For other menus, use the normal logic
      else if (isInBottomHalf || wouldOverflowBottom || isNearBottom) {
        // Position submenu above the button
        topPosition = rect.bottom - estimatedSubmenuHeight;

        // If it would go above viewport, position it at the top with some margin
        if (topPosition < 8) {
          topPosition = 8;
        }
        setSubmenuOpensUpward(true);
      } else {
        setSubmenuOpensUpward(false);
        setIsSettingsMenuOpen(false);
        setSettingsMenuLocked(false);
      }

      // Ensure the submenu is visible - add fallback positioning
      if (topPosition < 0 || topPosition > viewportHeight - 100) {
        topPosition = Math.max(
          8,
          Math.min(viewportHeight - 400, rect.top - 200)
        );
      }

      // Ensure we have valid positions
      const finalLeftPosition = Math.max(
        0,
        Math.min(leftPosition, viewportWidth - estimatedSubmenuWidth)
      );
      const finalTopPosition = Math.max(
        0,
        Math.min(topPosition, viewportHeight - 100)
      );

      setSubmenuPosition({
        x: finalLeftPosition,
        y: finalTopPosition,
      });
      setSubmenuContent(item);
      setSubmenuButtonRef(event.currentTarget);

      // Reset the opening flag after a short delay
      setTimeout(() => {
        setIsOpeningSubmenu(false);
      }, 100);
    }
  };

  useEffect(() => {
    if (sidebar !== undefined) {
      setIsAnimationComplete(false);
      const timer = setTimeout(() => {
        setIsAnimationComplete(true);
      }, 200);

      return () => clearTimeout(timer);
    }
  }, [sidebar]);

  useEffect(() => {
    if (!sidebar) {
      setExpandedMenus({});
      setCollapsedSubmenu(null);
      setSubmenuContent(null);
      setSubmenuButtonRef(null);
      setSubmenuOpensUpward(false);
      setIsOpeningSubmenu(false);
      setIsSettingsMenuOpen(false);
      setSettingsMenuLocked(false);
    }
  }, [sidebar]);

  // Close submenu when route changes
  useEffect(() => {
    if (submenuContent) {
      setCollapsedSubmenu(null);
      setSubmenuContent(null);
      setSubmenuButtonRef(null);
      setSubmenuOpensUpward(false);
      setIsSettingsMenuOpen(false);
      setSettingsMenuLocked(false);
    }
  }, [currentPath]);

  // Close collapsed submenu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Don't close if we're in the process of opening a submenu
      if (isOpeningSubmenu) {
        return;
      }

      // Don't close if clicking on the button that opened the submenu
      if (submenuButtonRef && submenuButtonRef.contains(event.target)) {
        return;
      }

      // Don't close if clicking on the submenu itself (portal element)
      const submenuElement = document.querySelector('[data-submenu="true"]');
      if (submenuElement && submenuElement.contains(event.target)) {
        return;
      }

      if (collapsedSubmenu && !sidebarRef.current?.contains(event.target)) {
        setCollapsedSubmenu(null);
        setSubmenuContent(null);
        setSubmenuButtonRef(null);
        setSubmenuOpensUpward(false);
        setIsSettingsMenuOpen(false);
        setSettingsMenuLocked(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [collapsedSubmenu, submenuButtonRef, isOpeningSubmenu]);

  // Update submenu position on scroll and resize
  useEffect(() => {
    if (!submenuButtonRef || !submenuContent) {
      return;
    }

    // Store last known position to detect changes
    let lastButtonPosition = null;

    const updateSubmenuPosition = () => {
      // Don't update position if we're in the process of opening or clicking
      if (isOpeningSubmenu || isClickingSubmenu) {
        return;
      }

      const rect = submenuButtonRef.getBoundingClientRect();

      // Check if button position has actually changed
      const currentPosition = { top: rect.top, left: rect.left };
      if (
        lastButtonPosition &&
        Math.abs(currentPosition.top - lastButtonPosition.top) < 5 &&
        Math.abs(currentPosition.left - lastButtonPosition.left) < 5
      ) {
        return;
      }

      lastButtonPosition = currentPosition;

      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const estimatedSubmenuHeight = Math.min(450, viewportHeight * 0.8);
      const estimatedSubmenuWidth = 200; // w-[200px]

      // Calculate optimal position
      let topPosition = rect.top;
      let leftPosition = rect.right + 8;

      // Check if submenu would go off the right side of viewport
      if (leftPosition + estimatedSubmenuWidth > viewportWidth) {
        leftPosition = rect.left - estimatedSubmenuWidth - 8;
      }

      // Force upward opening for bottom items - much more aggressive approach
      const isSettingsMenu = submenuContent?.title === "Settings";
      const isInBottomHalf = rect.top > viewportHeight * 0.5; // Bottom half
      const wouldOverflowBottom =
        rect.bottom + estimatedSubmenuHeight > viewportHeight - 20;
      const isNearBottom = rect.bottom > viewportHeight * 0.6; // Near bottom

      // FORCE Settings to always open upward - no exceptions
      if (isSettingsMenu) {
        // Calculate optimal position to show all items (same logic as initial positioning)
        topPosition = rect.top - estimatedSubmenuHeight;

        // Ensure the submenu is visible within viewport
        if (topPosition < 8) {
          topPosition = 8;
        }

        // If submenu would be too high, position it so bottom aligns with button bottom
        const maxTopPosition = rect.bottom - estimatedSubmenuHeight;
        if (topPosition > maxTopPosition) {
          topPosition = maxTopPosition;
        }

        // Final check: ensure we don't go above viewport
        if (topPosition < 8) {
          topPosition = 8;
        }

        // BULLETPROOF: Keep Settings menu locked to true
        setSubmenuOpensUpwardBulletproof(true, true);
      }
      // For other menus, use the normal logic
      else if (isInBottomHalf || wouldOverflowBottom || isNearBottom) {
        // Position submenu above the button
        topPosition = rect.bottom - estimatedSubmenuHeight;
        setSubmenuOpensUpward(true);

        // If it would go above viewport, position it at the top with some margin
        if (topPosition < 8) {
          topPosition = 8;
        }
      } else {
        setSubmenuOpensUpward(false);
        setIsSettingsMenuOpen(false);
        setSettingsMenuLocked(false);
      }

      setSubmenuPosition({
        x: leftPosition,
        y: topPosition,
      });
    };

    // Smooth update function with debouncing for better performance
    let animationFrameId;
    let lastUpdateTime = 0;
    const SMOOTH_UPDATE_INTERVAL = 300; // Increased to 300ms to reduce frequency

    const smoothUpdate = () => {
      const now = Date.now();
      if (now - lastUpdateTime < SMOOTH_UPDATE_INTERVAL) {
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
        }
        animationFrameId = requestAnimationFrame(() => {
          lastUpdateTime = Date.now();
          updateSubmenuPosition();
        });
      } else {
        lastUpdateTime = now;
        updateSubmenuPosition();
      }
    };

    // Immediate update for critical events
    const immediateUpdate = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      animationFrameId = requestAnimationFrame(updateSubmenuPosition);
    };

    // Add listeners to multiple elements to catch all movement
    window.addEventListener("scroll", smoothUpdate);
    window.addEventListener("resize", immediateUpdate); // Keep immediate for resize

    // Also listen to the sidebar container if it exists
    if (sidebarRef.current) {
      sidebarRef.current.addEventListener("scroll", smoothUpdate);
    }

    // Listen to document scroll as well
    document.addEventListener("scroll", smoothUpdate);

    // Add a mutation observer to catch any DOM changes that might affect positioning
    const observer = new MutationObserver(() => {
      immediateUpdate();
    });

    if (sidebarRef.current) {
      observer.observe(sidebarRef.current, {
        attributes: true,
        childList: true,
        subtree: true,
        attributeFilter: ["style", "class"],
      });
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }

      // Remove all event listeners
      window.removeEventListener("scroll", smoothUpdate);
      window.removeEventListener("resize", immediateUpdate);
      document.removeEventListener("scroll", smoothUpdate);

      if (sidebarRef.current) {
        sidebarRef.current.removeEventListener("scroll", smoothUpdate);
      }

      // Disconnect mutation observer
      observer.disconnect();

      // Clear position check interval
      // clearInterval(positionCheckInterval);

      // Remove manual update function
      delete window.manualSubmenuUpdate;
    };
  }, [submenuButtonRef, submenuContent, isOpeningSubmenu]);

  const filteredMenu = menu.filter((item) => {
    if (!item.permission) return true;
    if (item.children) {
      return item.children.some(
        (child) => !child.permission || hasPermission(child.permission)
      );
    }
    return hasPermission(item.permission);
  });

  return (
    <>
      <div
        ref={sidebarRef}
        className={`sidebar h-screen flex flex-col justify-between z-50 bg-[#F7F7F7] dark:bg-gray-900 backdrop-blur-sm transition-all duration-150 ease-out ${
          sidebar ? "w-[220px]" : "w-[70px] collapsed"
        } border-r border-gray-200/50 dark:border-gray-800 shadow-lg relative overflow-y-auto overflow-x-visible`}
      >
        {/* Header Section */}
        <div className="flex flex-col relative z-10">
          <div
            className={`${
              sidebar ? "px-4 py-3" : "px-2 py-3"
            } border-b border-gray-300/70 dark:border-gray-700/50`}
          >
            <div className="flex items-center justify-center w-full">
              <Link
                to="/"
                className={`block mx-auto ${
                  !sidebar ? "w-8 h-8 flex items-center justify-center" : ""
                }`}
              >
                {sidebar ? (
                  <img
                    src={
                      hostname
                        ? logo_towingwiz
                        : isDarkMode
                        ? logo_logical_dark
                        : logo_logical
                    }
                    alt="Callrings CRM"
                    className="h-10 w-auto transition-all duration-200 ease-out"
                  />
                ) : (
                  <img
                    src="/favicon1.png"
                    alt="Logo"
                    className="w-8 h-8 object-contain transition-all duration-200 ease-out transform hover:scale-105"
                  />
                )}
              </Link>
            </div>
          </div>

          {/* Main Navigation */}
          <div className={`${sidebar ? "p-4" : "p-2"} relative flex-1`}>
            {/* Menu Items */}
            <div className="space-y-1">
              {filteredMenu.map((item, index) =>
                item?.children ? (
                  <div key={index} className="relative">
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (sidebar) {
                            toggleMenu(item.to);
                          } else {
                            if (collapsedSubmenu === `menu-${index}`) {
                              setCollapsedSubmenu(null);
                              setSubmenuContent(null);
                              setSubmenuButtonRef(null);
                              setSubmenuOpensUpward(false);
                              setIsSettingsMenuOpen(false);
                              setSettingsMenuLocked(false);
                            } else {
                              setCollapsedSubmenu(`menu-${index}`);
                              handleSubmenuShow(e, item);
                            }
                          }
                        }}
                        onMouseEnter={(e) => {
                          if (!sidebar) {
                            setHoveredItem(`menu-${index}`);
                            handleTooltipShow(e, item.title);
                          }
                        }}
                        onMouseLeave={() => {
                          setHoveredItem(null);
                          setTooltipContent("");
                        }}
                        className={`relative w-full flex items-center ${
                          sidebar ? "justify-between" : "justify-center"
                        } ${
                          sidebar ? "p-2" : "p-3"
                        } rounded-lg transition-all duration-100 ease-out ${
                          currentPath.startsWith(item.to)
                            ? "bg-primary text-white"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                        }`}
                      >
                        <div
                          className={`flex items-center ${
                            sidebar ? "gap-3" : ""
                          }`}
                        >
                          {item.Icon && (
                            <div className="flex items-center justify-center">
                              <item.Icon
                                className={`${
                                  sidebar ? "w-5 h-5" : "w-6 h-6"
                                } ${
                                  currentPath.startsWith(item.to)
                                    ? "text-white"
                                    : "text-gray-600 dark:text-gray-400"
                                }`}
                                style={{
                                  width: sidebar ? "20px" : "24px",
                                  height: sidebar ? "20px" : "24px",
                                  strokeWidth: 1.5,
                                  flexShrink: 0,
                                  transition:
                                    "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                                }}
                              />
                            </div>
                          )}
                          {sidebar && (
                            <span className="text-sm font-medium">
                              {item.title}
                            </span>
                          )}
                        </div>
                        {sidebar && (
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-100 ease-out ${
                              expandedMenus[item.to] ? "rotate-180" : ""
                            } ${
                              currentPath.startsWith(item.to)
                                ? "text-white"
                                : "text-gray-600 dark:text-gray-400"
                            }`}
                          />
                        )}
                      </button>
                    </div>

                    {/* Expanded submenu for sidebar */}
                    {sidebar && expandedMenus[item.to] && (
                      <div className="ml-4 pl-3 mt-1 animate-in fade-in-50 slide-in-from-top-3 duration-100 ease-out space-y-1">
                        {item?.children
                          .filter(
                            (child) =>
                              !child.permission ||
                              hasPermission(child.permission)
                          )
                          .map((child, childIndex) => (
                            <div key={childIndex} className="relative">
                              {child.children ? (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      toggleMenu(child.to);
                                    }}
                                    className="w-full flex items-center justify-between p-2 rounded-lg text-sm transition-all text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                                  >
                                    <div className="flex items-center gap-3">
                                      {child.Icon && (
                                        <child.Icon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                                      )}
                                      <span className="font-medium">
                                        {child.title}
                                      </span>
                                    </div>
                                    <ChevronDown
                                      className={`w-4 h-4 transition-transform duration-300 ${
                                        expandedMenus[child.to]
                                          ? "rotate-180"
                                          : ""
                                      } text-gray-500`}
                                    />
                                  </button>
                                  {expandedMenus[child.to] && (
                                    <div className="ml-4 pl-3 mt-1 space-y-1">
                                      {child.children
                                        .filter(
                                          (grandChild) =>
                                            !grandChild.permission ||
                                            hasPermission(grandChild.permission)
                                        )
                                        .map((grandChild, grandChildIndex) => (
                                          <Link
                                            key={grandChildIndex}
                                            to={grandChild.to}
                                            className={`flex items-center gap-3 p-2 rounded-sm text-sm transition-all ${
                                              currentPath === grandChild.to
                                                ? "bg-primary/70 text-white"
                                                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
                                            }`}
                                          >
                                            {grandChild.Icon && (
                                              <grandChild.Icon
                                                className={`w-4 h-4 ${
                                                  currentPath === grandChild.to
                                                    ? "text-white"
                                                    : "text-gray-500 dark:text-gray-500"
                                                }`}
                                              />
                                            )}
                                            <span className="font-medium">
                                              {grandChild.title}
                                            </span>
                                          </Link>
                                        ))}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <Link
                                  to={child.to}
                                  className={`flex items-center gap-3 p-2 rounded-sm text-sm transition-all ${
                                    currentPath === child.to
                                      ? "bg-primary/70 text-white"
                                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
                                  }`}
                                >
                                  {child.Icon && (
                                    <child.Icon
                                      className={`w-4 h-4 ${
                                        currentPath === child.to
                                          ? "text-white"
                                          : "text-gray-500 dark:text-gray-500"
                                      }`}
                                    />
                                  )}
                                  <span className="font-medium">
                                    {child.title}
                                  </span>
                                </Link>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div key={index} className="relative">
                    <Link
                      to={item.to}
                      onClick={null}
                      onMouseEnter={(e) => {
                        if (!sidebar) {
                          setHoveredItem(`item-${index}`);
                          handleTooltipShow(e, item.title);
                        }
                      }}
                      onMouseLeave={() => {
                        setHoveredItem(null);
                        setTooltipContent("");
                      }}
                      className={`relative flex items-center ${
                        sidebar ? "gap-3" : "justify-center"
                      } ${
                        sidebar ? "p-2.5" : "p-3"
                      } rounded-lg transition-all duration-100 ease-out ${
                        currentPath === item.to
                          ? "bg-primary text-white"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                      }`}
                    >
                      {item.Icon && (
                        <div className="flex items-center justify-center">
                          <item.Icon
                            className={`${sidebar ? "w-5 h-5" : "w-6 h-6"} ${
                              currentPath === item.to
                                ? "text-white"
                                : "text-gray-600 dark:text-gray-400"
                            }`}
                            style={{
                              width: sidebar ? "20px" : "24px",
                              height: sidebar ? "20px" : "24px",
                              strokeWidth: 1.5,
                              flexShrink: 0,
                              transition: "all 0.2s ease-out",
                            }}
                          />
                        </div>
                      )}
                      {sidebar && (
                        <span className="text-sm font-medium">
                          {item.title}
                        </span>
                      )}
                    </Link>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Footer Section */}
        <div
          className={`${
            sidebar ? "p-4" : "p-2"
          } space-y-3 border-t border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/30 relative z-10`}
        >
          {sidebar && (
            <div className="px-4 py-3 bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-xl mb-3 border border-gray-200/50 dark:border-gray-700/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {isDarkMode ? "Dark" : "Light"} Mode
                </span>
                <DarkSwitch bgSun="bg-white/20" />
              </div>
              <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                <span className="hover:text-gray-900 dark:hover:text-gray-200 cursor-pointer transition-colors">
                  Privacy
                </span>
                <span className="hover:text-gray-900 dark:hover:text-gray-200 cursor-pointer transition-colors">
                  Terms
                </span>
              </div>
            </div>
          )}

          <Link
            to="/account-settings"
            onMouseEnter={(e) => {
              if (!sidebar) {
                setHoveredItem("account");
                handleTooltipShow(e, "Account Settings");
              }
            }}
            onMouseLeave={() => {
              setHoveredItem(null);
              setTooltipContent("");
            }}
            className={`relative flex items-center ${
              sidebar ? "gap-3" : "justify-center"
            } ${
              sidebar ? "p-3" : "p-4"
            } rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200 transition-all duration-100 ease-out text-gray-700 dark:text-gray-300`}
          >
            <div className="flex items-center justify-center">
              <User
                className={`${
                  sidebar ? "w-5 h-5" : "w-6 h-6"
                } text-gray-600 dark:text-gray-400`}
                style={{
                  width: sidebar ? "20px" : "24px",
                  height: sidebar ? "20px" : "24px",
                  strokeWidth: 1.5,
                  flexShrink: 0,
                  transition: "all 0.2s ease-out",
                }}
              />
            </div>
            {sidebar && (
              <span className="text-sm font-medium">Account Settings</span>
            )}
          </Link>

          <Link
            to="/login"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (DIALER_STATE.isDialerOn) {
                setShowLogoutConfirm(true);
              } else {
                handleLogout();
              }
            }}
            onMouseEnter={(e) => {
              if (!sidebar) {
                setHoveredItem("logout");
                handleTooltipShow(e, "Logout");
              }
            }}
            onMouseLeave={() => {
              setHoveredItem(null);
              setTooltipContent("");
            }}
            className={`relative w-full flex items-center ${
              sidebar ? "gap-3" : "justify-center"
            } ${
              sidebar ? "p-3" : "p-4"
            } rounded-xl text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:shadow-sm transition-all duration-100 ease-out`}
          >
            <div className="flex items-center justify-center">
              <LogOut
                className={`${sidebar ? "w-5 h-5" : "w-6 h-6"}`}
                style={{
                  width: sidebar ? "20px" : "24px",
                  height: sidebar ? "20px" : "24px",
                  strokeWidth: 1.5,
                  flexShrink: 0,
                  transition: "all 0.2s ease-out",
                }}
              />
            </div>
            {sidebar && <span className="text-sm font-medium">Logout</span>}
          </Link>
        </div>
        <LogOutModal
          isOpen={showLogoutConfirm}
          onConfirm={handleConfirmLogout}
          onCancel={() => setShowLogoutConfirm(false)}
          title="Confirm Logout"
          message="You have an active dialer session. Are you sure you want to log out?"
        />
      </div>

      {/* Portal-based tooltip */}
      {tooltipContent &&
        !sidebar &&
        createPortal(
          <div
            className="fixed z-[9999] px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-200 rounded-md shadow-lg whitespace-nowrap animate-in fade-in-50 slide-in-from-left-5 duration-100 ease-out border border-gray-200 dark:border-gray-700 pointer-events-none"
            style={{
              left: tooltipPosition.x,
              top: tooltipPosition.y - 16,
              transform: "translateY(-50%)",
            }}
          >
            <span className="text-sm font-medium">{tooltipContent}</span>
          </div>,
          document.body
        )}

      {/* Portal-based submenu */}
      {submenuContent &&
        !sidebar &&
        createPortal(
          <div
            className={`fixed z-[9999] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-2 w-[200px] max-h-[80vh] overflow-y-auto submenu-scroll submenu-container transition-all duration-300 ease-out ${
              submenuOpensUpward ? "opening-upward" : "opening-downward"
            }`}
            onClick={(e) => {
              e.stopPropagation();
            }}
            data-submenu="true"
            data-opens-upward={submenuOpensUpward}
            data-position-x={submenuPosition.x}
            data-position-y={submenuPosition.y}
            style={{
              left: `${submenuPosition.x || 100}px`,
              top: `${submenuPosition.y || 100}px`,
              position: "fixed",
              zIndex: 9999,
              display: "block",
              visibility: "visible",
              opacity: 1,
              pointerEvents: "auto",
              userSelect: "none",
              width: "200px",
              maxHeight: "80vh",
              overflowY: "auto",
              margin: 0,
              transform: "none",
              willChange: "auto",
            }}
          >
            {/* Submenu Title */}
            <div className="px-3 py-2 text-sm font-semibold text-gray-900 dark:text-gray-100 border-b border-gray-200 dark:border-gray-700 mb-2">
              {submenuContent.title}
            </div>

            {submenuContent?.children
              .filter(
                (child) => !child.permission || hasPermission(child.permission)
              )
              .reverse()
              .map((child, childIndex) => (
                <div key={childIndex} className="relative">
                  {child.children ? (
                    <>
                      <div className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-100 dark:border-gray-700 mb-1">
                        {child.title}
                      </div>
                      <div className="space-y-1">
                        {child.children
                          .filter(
                            (grandChild) =>
                              !grandChild.permission ||
                              hasPermission(grandChild.permission)
                          )
                          .reverse()
                          .map((grandChild, grandChildIndex) => (
                            <Link
                              key={grandChildIndex}
                              to={grandChild.to}
                              onClick={(e) => {
                                e.stopPropagation(); // Prevent event bubbling
                                setIsClickingSubmenu(true);
                                // Don't prevent default - let navigation happen
                                // Reset the flag after a short delay
                                setTimeout(() => {
                                  setIsClickingSubmenu(false);
                                }, 200);
                              }}
                              className={`flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-200 ease-out hover:bg-primary/10 dark:hover:bg-primary/20 rounded-lg ${
                                currentPath === grandChild.to
                                  ? "bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-300 shadow-sm"
                                  : "text-gray-700 dark:text-gray-300"
                              }`}
                            >
                              {grandChild.Icon && (
                                <grandChild.Icon
                                  className={`w-4 h-4 ${
                                    currentPath === grandChild.to
                                      ? "text-primary dark:text-primary-300"
                                      : "text-gray-500 dark:text-gray-400"
                                  }`}
                                />
                              )}
                              <span className="font-medium">
                                {grandChild.title}
                              </span>
                            </Link>
                          ))}
                      </div>
                    </>
                  ) : (
                    <Link
                      to={child.to}
                      onClick={(e) => {
                        e.stopPropagation(); // Prevent event bubbling
                        setIsClickingSubmenu(true);
                        // Don't prevent default - let navigation happen
                        // Reset the flag after a short delay
                        setTimeout(() => {
                          setIsClickingSubmenu(false);
                        }, 200);
                      }}
                      className={`flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-200 ease-out hover:bg-primary/10 dark:hover:bg-primary/20 rounded-lg ${
                        currentPath === child.to
                          ? "bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-300 shadow-sm"
                          : "text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {child.Icon && (
                        <child.Icon
                          className={`w-4 h-4 ${
                            currentPath === child.to
                              ? "text-primary dark:text-primary-300"
                              : "text-gray-500 dark:text-gray-400"
                          }`}
                        />
                      )}
                      <span className="font-medium">{child.title}</span>
                    </Link>
                  )}
                </div>
              ))}
          </div>,
          document.body
        )}
    </>
  );
}
