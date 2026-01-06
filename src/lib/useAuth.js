import { useState, useEffect } from "react";

const useAuth = () => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [accessToken, setAccessToken] = useState(() => {
    return localStorage.getItem("accessToken") || null;
  });

  const [refreshToken, setRefreshToken] = useState(() => {
    return localStorage.getItem("refreshToken") || null;
  });

  const [menu_permissions, setMenuPermissions] = useState(() => {
    const savedPermissions = localStorage.getItem("menu_permissions");
    if (savedPermissions && savedPermissions !== "undefined") {
      return JSON.parse(savedPermissions);
    }
    
    // Fallback: Extract permissions from user object if menu_permissions is missing
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        // Handle nested structure: user.user.role.permissions or user.role.permissions
        const permissions =
          user?.user?.role?.permissions ||
          user?.role?.permissions ||
          user?.user?.roleId?.permissions ||
          user?.roleId?.permissions ||
          user?.permissions ||
          [];
        
        if (Array.isArray(permissions) && permissions.length > 0) {
          localStorage.setItem("menu_permissions", JSON.stringify(permissions));
          return permissions;
        }
      } catch (e) {
        console.error("Error parsing user for permissions:", e);
      }
    }
    
    return null;
  });

  const [merchant, setMerchant] = useState(() => {
    const savedMerchant = localStorage.getItem("merchant");
    return savedMerchant || null;
  });

  useEffect(() => {
    if (user) localStorage.setItem("user", JSON.stringify(user));
    if (accessToken) localStorage.setItem("accessToken", accessToken);
    if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
    if (menu_permissions) localStorage.setItem("menu_permissions", JSON.stringify(menu_permissions));
  }, [user, accessToken, refreshToken, menu_permissions]);

  const loginUser = (userInfo, tokens, menu_permissions) => {
    setUser(userInfo);
    if (tokens) {
      const { accessToken, refreshToken } = tokens;
      setAccessToken(accessToken);
      setRefreshToken(refreshToken);
    }
    setMenuPermissions(menu_permissions);
  };

  const logoutUser = () => {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
    setMenuPermissions(null);
    setMerchant(null);
    localStorage.clear()
    window.location.reload();
  };

  return {
    user,
    accessToken,
    refreshToken,
    loginUser,
    logoutUser,
    menu_permissions,
    merchant,
  };
};

export default useAuth;
