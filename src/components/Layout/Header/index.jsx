import React, { useEffect } from "react";
import { menu } from "../Sidebar/Menu";
import Dropdown from "./Dropdown";
import { Menu, PlusCircle } from "lucide-react";
import UserDropdown from "./UserDropdown";
import { Link, useLocation } from "react-router-dom";
import usePermissions from "../../../lib/userPermission";
import MerchantDropdown from "./MerchantDropdown";
import { fetchSettings } from "../../../features/settingSlice";
import { useDispatch, useSelector } from "react-redux";
export default function Header({ toggleSidebar }) {
  const location = useLocation();
  const dispatch = useDispatch();
  const currentPath = location.pathname;
  const { settings } = useSelector((state) => state.settings);
  const user = JSON.parse(localStorage.getItem("user"));
  const { hasPermission } = usePermissions();
  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  useEffect(() => {
    if (settings && Object.keys(settings).length > 0) {
      localStorage.setItem("global_settings", JSON.stringify(settings));
    }
  }, [settings]);

  return (
    <div className="sticky top-0 z-30 bg-white dark:bg-gray-900 border-b border-gray-200/50 dark:border-gray-800">
      <div className="flex w-full items-center justify-between h-16 px-6">
        {/* Left section with toggle and welcome */}
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={toggleSidebar}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
          >
            <Menu className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>

          <div className="hidden sm:block">
            <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-white">
              Welcome,{" "}
              {user?.user?.personalInfo?.firstName ||
                user?.personalInfo?.firstName}
              !
            </h1>
          </div>

          {/* Mobile welcome text */}
          <div className="block sm:hidden">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
              Welcome!
            </h1>
          </div>
        </div>

        {/* Right section with actions */}
        <div className="flex items-center space-x-3">
          <MerchantDropdown />
          <UserDropdown user={user} />
        </div>
      </div>
    </div>
  );
}
