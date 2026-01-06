import { useState, useEffect } from "react";

const usePermissions = () => {
  const [permissions, setPermissions] = useState([]);

  useEffect(() => {
    const storedData = localStorage.getItem("user");
    let storedPermissions = [];

    if (storedData) {
      const parsedData = JSON.parse(storedData);
      // First try to get permissions from user.role.permissions
      storedPermissions = parsedData.role?.permissions || [];
    }

    // If no permissions from user object, try menu_permissions from localStorage
    if (!storedPermissions || storedPermissions.length === 0) {
      const menuPermissions = localStorage.getItem("menu_permissions");
      if (menuPermissions) {
        try {
          const parsed = JSON.parse(menuPermissions);
          if (Array.isArray(parsed)) {
            storedPermissions = parsed;
          }
        } catch (e) {
          console.error("Error parsing menu_permissions:", e);
        }
      }
    }

    if (Array.isArray(storedPermissions) && storedPermissions.length > 0) {
      setPermissions(
        storedPermissions.map((permission) => permission?.toLowerCase())
      );
    }
  }, []);

  const hasPermission = (item) => {
    if (typeof item === "string") {
      return permissions?.includes(item?.toLowerCase());
    }
    return false;
  };

  return { hasPermission };
};

export default usePermissions;
