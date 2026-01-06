import React, { useState, useEffect } from "react";
import PageSeo from "../components/Layout/PageSeo";
import usePermissions from "../lib/userPermission";
import Unauthorized from "./Unauthorized";

const ProtectedRoute = ({
  element: Element,
  permission,
  pageTitle,
  ...rest
}) => {
  const { hasPermission } = usePermissions();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Check if user data is loaded from localStorage
    const userData = localStorage.getItem("user");
    setIsInitialized(!!userData);
  }, []);

  const renderContent = () => {
    // If no permission is required or user has permission, render the element
    if (!permission || hasPermission(permission)) {
      return <Element {...rest} />;
    }
    
    // Only show unauthorized if we've finished checking permissions
    return isInitialized ? <Unauthorized /> : null;
  };

  return (
    <>
      <PageSeo title={`Logical CRM | ${pageTitle || "Unauthorized"}`} />
      {renderContent()}
    </>
  );
};

export default ProtectedRoute;
