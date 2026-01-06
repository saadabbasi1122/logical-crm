import React, { useEffect, useRef, useState } from "react";
import useAuth from "../../../lib/useAuth";
import { LogOut, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import DarkSwitch from "../../ui/DarkSwitch";
import { useDarkMode } from "../../../lib/useDarkMode";
import userProfile from "../../../assets/user_profile.png";

export default function UserDropdown({ user }) {
  const [dropdown, setDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const { logoutUser } = useAuth();
  const handleLogout = () => {
    logoutUser();
    setDropdown(false);
  };

  const [isDarkMode] = useDarkMode();

  // Get user info from different possible structures
  const getUserInfo = () => {
    const userInfo = user?.user?.personalInfo || user?.personalInfo || user?.user || user || {};
    const email = user?.user?.email || user?.email || userInfo.email || "";
    
    return {
      firstName: userInfo.firstName || "",
      lastName: userInfo.lastName || "",
      email: email,
      username: user?.user?.username || user?.username || userInfo.username || ""
    };
  };

  const userInfo = getUserInfo();
  const displayName = `${userInfo.firstName} ${userInfo.lastName}`.trim() || userInfo.username || "User";
  const displayEmail = userInfo.email || "user@email.com";
  return (
    <div className="relative text-black dark:text-white/80 z-50">
      {dropdown && (
        <div
          ref={dropdownRef}
          className="flex flex-col w-[280px] z-50 absolute top-0 right-0 mt-12 p-0 bg-white dark:bg-gray-800 rounded-xl shadow-xl shadow-black/25 border border-gray-200 dark:border-gray-700"
        >
          {/* User info */}
          <div className="px-5 pt-5 pb-4 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center space-x-3 mb-3">
              <div className="flex-shrink-0">
                <img
                  src={userProfile}
                  alt="User Avatar"
                  className="h-12 w-12 rounded-full border-2 border-gray-200 dark:border-gray-600 object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-base text-black dark:text-white truncate">
                  {displayName}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                  {displayEmail}
                </p>
                {user?.user?.dialer_user_info?.extension ? (
                  <p className="text-sm font-semibold text-gray-800 dark:text-white mt-0.5">
                    Dialer Ext. {user.user.dialer_user_info.extension}
                  </p>
                ):null}
              </div>
            </div>
          </div>

          {/* Mode Switch */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
            <span className="text-gray-700 dark:text-gray-200 font-medium">
              {isDarkMode ? "Dark" : "Light"} Mode
            </span>
            <DarkSwitch bgSun="bg-gray-200" />
          </div>

          {/* Account Settings */}
          <Link
            to="/account-settings"
            className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition text-gray-700 dark:text-gray-200 border-b border-gray-100 dark:border-gray-700"
            onClick={() => setDropdown(false)}
          >
            <div className="w-5 h-5 rounded bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
              <span className="text-xs">⚙️</span>
            </div>
            Account Settings
          </Link>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-5 py-3 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition cursor-pointer rounded-b-xl"
          >
            <LogOut className="w-5 h-5" />
            Sign out
          </button>
        </div>
      )}

      {/* Avatar and username */}
      <div
        onClick={() => setDropdown(!dropdown)}
        className={`flex items-center font-medium gap-2 text-black dark:text-white rounded-lg py-2 pl-3 pr-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all cursor-pointer ${
          dropdown ? "bg-gray-100 dark:bg-gray-700" : ""
        }`}
      >
        <img
          src={userProfile}
          alt="User Avatar"
          className="h-8 w-8 rounded-full border-2 border-gray-200 dark:border-gray-600 object-cover"
        />
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-sm font-medium truncate max-w-[120px]">
            {displayName}
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 flex-shrink-0 ${
              dropdown ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>
    </div>
  );
}
