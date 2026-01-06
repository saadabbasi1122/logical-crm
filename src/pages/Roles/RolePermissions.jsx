import React, {
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
} from "react";
import { Search, ChevronDown, ChevronUp, AlertCircle } from "lucide-react";
import api from "../../lib/api";
import toast from "react-hot-toast";

const RolePermissions = forwardRef(({ role, refreshRoles }, ref) => {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [expandedCategories, setExpandedCategories] = useState({});
  const [showOnlySelected, setShowOnlySelected] = useState(false);

  // Expose save function to parent
  useImperativeHandle(ref, () => ({
    savePermissions: async () => {
      if (!role || !role._id) {
        toast.error("Invalid role selected");
        return false;
      }

      setSaving(true);
      try {
        const response = await api.patch(
          `administration/role/permissions/${role._id}/add`,
          {
            permissions: selectedPermissions,
          }
        );

        if (response?.data?.message) {
          toast.success(
            response.data.message || "Permissions updated successfully"
          );
        } else {
          toast.success("Permissions updated successfully");
        }

        if (refreshRoles) refreshRoles();
        return true;
      } catch (err) {
        console.error("Error updating permissions:", err);
        toast.error(
          err?.response?.data?.message || "Failed to update permissions"
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    isSaving: saving,
  }));

  // Fetch all permissions
  useEffect(() => {
    const fetchPermissions = async () => {
      setLoading(true);
      try {
        const response = await api.post("administration/permission/getAll");

        let permissionsData = [];
        if (response.status === 200 || response.status === 201) {
          permissionsData = response.data.data;
        } else {
          permissionsData = response.data.data;
          toast.error("Failed to fetch permissions");
        }
        setPermissions(permissionsData);

        // Initialize selected permissions from role
        if (role && Array.isArray(role.permissions)) {
          setSelectedPermissions(role.permissions);
        }

        // Expand all categories initially
        const initialExpandState = {};
        permissionsData.forEach((permission, index) => {
          initialExpandState[index] = true;
        });
        setExpandedCategories(initialExpandState);
      } catch (err) {
        console.error("Error fetching permissions:", err);
        toast.error(
          err?.response?.data?.message || "Failed to fetch permissions"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, [role]);

  // Toggle selection of a permission and its sub-permissions
  const togglePermission = (permissionKey, permission = null) => {
    setSelectedPermissions((prev) => {
      let newSelected = [...prev];
      const isSelected = prev.includes(permissionKey);

      // Toggle the clicked permission
      if (isSelected) {
        // Remove this permission
        newSelected = newSelected.filter((p) => p !== permissionKey);

        // If this is a main permission, also remove all its sub-permissions
        if (permission && Array.isArray(permission.subPermissions)) {
          permission.subPermissions.forEach((subPerm) => {
            const subPermKey =
              subPerm.permissionKey ||
              generatePermissionKey(subPerm.permissionName || subPerm.name);
            newSelected = newSelected.filter((p) => p !== subPermKey);
          });
        }
      } else {
        // Add this permission
        newSelected.push(permissionKey);

        // If this is a main permission, also add all its sub-permissions
        if (permission && Array.isArray(permission.subPermissions)) {
          permission.subPermissions.forEach((subPerm) => {
            const subPermKey =
              subPerm.permissionKey ||
              generatePermissionKey(subPerm.permissionName || subPerm.name);
            if (!newSelected.includes(subPermKey)) {
              newSelected.push(subPermKey);
            }
          });
        }
      }

      return newSelected;
    });
  };

  // Select all permissions
  const selectAll = () => {
    const allKeys = getAllPermissionKeys(permissions);
    setSelectedPermissions(allKeys);
  };

  // Deselect all permissions
  const deselectAll = () => {
    setSelectedPermissions([]);
  };

  // Expand all categories
  const expandAll = () => {
    const expandState = {};
    permissions.forEach((_, index) => {
      expandState[index] = true;
    });
    setExpandedCategories(expandState);
  };

  // Collapse all categories
  const collapseAll = () => {
    const expandState = {};
    permissions.forEach((_, index) => {
      expandState[index] = false;
    });
    setExpandedCategories(expandState);
  };

  // Get all permission keys (flattened)
  const getAllPermissionKeys = (permissions) => {
    const keys = [];

    permissions.forEach((permission) => {
      // Add main permission key
      const permKey =
        permission.permissionKey ||
        generatePermissionKey(permission.permissionName || permission.name);
      keys.push(permKey);

      // Add sub-permissions keys
      if (
        permission.subPermissions &&
        Array.isArray(permission.subPermissions)
      ) {
        permission.subPermissions.forEach((subPerm) => {
          const subPermKey =
            subPerm.permissionKey ||
            generatePermissionKey(subPerm.permissionName || subPerm.name);
          keys.push(subPermKey);
        });
      }
    });

    return keys;
  };

  // Helper to generate permission key from name
  const generatePermissionKey = (name) => {
    return name ? name.toLowerCase().replace(/\s+/g, "_") : "";
  };

  // Toggle expansion of a category
  const toggleCategory = (index) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // Filter permissions based on search query and selected filter
  const filteredPermissions = permissions.filter((permission) => {
    // Filter by search query
    const mainNameMatch = (permission.permissionName || permission.name || "")
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    // Check if any subpermissions match the search
    const subPermissionsMatch =
      Array.isArray(permission.subPermissions) &&
      permission.subPermissions.some((subPerm) =>
        (subPerm.permissionName || subPerm.name || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      );

    const searchMatch = mainNameMatch || subPermissionsMatch;

    // Filter by selection status if "Show only selected" is on
    if (showOnlySelected) {
      const permKey =
        permission.permissionKey ||
        generatePermissionKey(permission.permissionName || permission.name);
      const isMainSelected = selectedPermissions.includes(permKey);

      // Check if any sub-permissions are selected
      const areSubsSelected =
        Array.isArray(permission.subPermissions) &&
        permission.subPermissions.some((subPerm) => {
          const subPermKey =
            subPerm.permissionKey ||
            generatePermissionKey(subPerm.permissionName || subPerm.name);
          return selectedPermissions.includes(subPermKey);
        });

      return searchMatch && (isMainSelected || areSubsSelected);
    }

    return searchMatch;
  });

  // Check if all permissions are selected
  const areAllSelected =
    selectedPermissions.length === getAllPermissionKeys(permissions).length;

  return (
    <div className="flex flex-col max-h-[70vh]">
      {/* Role Info */}
      <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
        Role: <span className="">{role?.name || "Unknown Role"}</span>
      </p>

      {/* Enhanced Search and Filter Controls */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 mb-4">
        <div className="relative mb-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search permissions..."
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-primary focus:border-primary text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter and Selection Controls */}
        <div className="flex flex-col space-y-3 sm:flex-row sm:space-y-0 sm:justify-between sm:items-center">
          <div className="flex items-center space-x-3">
            <label className="flex items-center">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                checked={areAllSelected}
                onChange={() => (areAllSelected ? deselectAll() : selectAll())}
              />
              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                Select All
              </span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                checked={showOnlySelected}
                onChange={() => setShowOnlySelected(!showOnlySelected)}
              />
              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                Show Selected
              </span>
            </label>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                expandAll();
              }}
              className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                collapseAll();
              }}
              className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* Enhanced Permissions List */}
      <div className="flex-1 overflow-y-auto max-h-[50vh]">
        {loading ? (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {[...Array(6)].map((_, index) => (
              <div
                key={index}
                className="bg-white dark:bg-gray-900 animate-pulse"
              >
                {/* Main permission skeleton */}
                <div className="flex items-center px-4 py-3">
                  <div className="flex items-center flex-1">
                    <div className="h-5 w-5 rounded border border-gray-300 dark:border-gray-600 bg-gray-200 dark:bg-gray-700 mr-2"></div>
                    <div className="h-5 w-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  </div>
                  <div className="h-5 w-5 rounded bg-gray-200 dark:bg-gray-700"></div>
                </div>
                {/* Sub-permissions skeleton */}
                {index % 2 === 0 && (
                  <div className="pl-12 pr-4 pb-3 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
                    {[...Array(2)].map((_, subIndex) => (
                      <div
                        key={subIndex}
                        className={`py-2.5 ${
                          subIndex !== 1
                            ? "border-b border-gray-100 dark:border-gray-700"
                            : ""
                        }`}
                      >
                        <div className="flex items-center">
                          <div className="h-4 w-4 rounded border border-gray-300 dark:border-gray-600 bg-gray-200 dark:bg-gray-700 mr-2"></div>
                          <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : filteredPermissions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <AlertCircle className="h-10 w-10 text-gray-400 mb-3" />
            <p className="text-center text-gray-500 dark:text-gray-400 font-medium">
              No permissions found
            </p>
            <p className="text-center text-gray-400 dark:text-gray-500 text-sm mt-1">
              {searchQuery
                ? `No results for "${searchQuery}"`
                : showOnlySelected
                ? "No permissions are selected yet"
                : "No permissions are available"}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredPermissions.map((permission, index) => {
              const permKey =
                permission.permissionKey ||
                generatePermissionKey(
                  permission.permissionName || permission.name
                );
              const isMainSelected = selectedPermissions.includes(permKey);
              const hasSubPermissions =
                Array.isArray(permission.subPermissions) &&
                permission.subPermissions.length > 0;

              // Count selected sub-permissions
              const selectedSubPermissionsCount = hasSubPermissions
                ? permission.subPermissions.filter((subPerm) => {
                    const subPermKey =
                      subPerm.permissionKey ||
                      generatePermissionKey(
                        subPerm.permissionName || subPerm.name
                      );
                    return selectedPermissions.includes(subPermKey);
                  }).length
                : 0;

              // Check if all sub-permissions are selected
              const allSubsSelected =
                hasSubPermissions &&
                selectedSubPermissionsCount ===
                  permission.subPermissions.length;

              // Check if some (but not all) sub-permissions are selected
              const someSubsSelected =
                hasSubPermissions &&
                selectedSubPermissionsCount > 0 &&
                !allSubsSelected;

              return (
                <div
                  key={index}
                  className={`bg-white dark:bg-gray-900 ${
                    isMainSelected ? "bg-primary/5 dark:bg-primary/10" : ""
                  }`}
                >
                  {/* Main permission */}
                  <div className="flex items-center px-4 py-3">
                    <div className="flex items-center flex-1">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-primary focus:ring-primary h-5 w-5"
                          checked={isMainSelected}
                          onChange={() => togglePermission(permKey, permission)}
                        />
                        <span
                          className={`ml-2 font-medium ${
                            isMainSelected
                              ? "text-primary dark:text-primary-300"
                              : "text-gray-800 dark:text-white"
                          }`}
                        >
                          {permission.permissionName || permission.name}
                        </span>
                      </label>
                    </div>

                    {hasSubPermissions && (
                      <div className="flex items-center">
                        {someSubsSelected && (
                          <span className="mr-3 text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                            {selectedSubPermissionsCount}/
                            {permission.subPermissions.length}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleCategory(index);
                          }}
                          className={`p-1.5 rounded text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-800 transition-colors ${
                            expandedCategories[index]
                              ? "bg-gray-100 dark:bg-gray-800"
                              : ""
                          }`}
                          aria-label={
                            expandedCategories[index] ? "Collapse" : "Expand"
                          }
                        >
                          {expandedCategories[index] ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Sub-permissions */}
                  {expandedCategories[index] && hasSubPermissions && (
                    <div className="pl-12 pr-4 pb-3 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
                      {permission.subPermissions.map(
                        (subPermission, subIndex) => {
                          const subPermKey =
                            subPermission.permissionKey ||
                            generatePermissionKey(
                              subPermission.permissionName || subPermission.name
                            );
                          const isSubSelected =
                            selectedPermissions.includes(subPermKey);

                          return (
                            <div
                              key={subIndex}
                              className={`py-2.5 ${
                                subIndex !==
                                permission.subPermissions.length - 1
                                  ? "border-b border-gray-100 dark:border-gray-700"
                                  : ""
                              }`}
                            >
                              <label className="flex items-center">
                                <input
                                  type="checkbox"
                                  className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                                  checked={isSubSelected}
                                  onChange={() => togglePermission(subPermKey)}
                                />
                                <span
                                  className={`ml-2 text-sm ${
                                    isSubSelected
                                      ? "text-primary-700 dark:text-primary-300 font-medium"
                                      : "text-gray-700 dark:text-gray-300"
                                  }`}
                                >
                                  {subPermission.permissionName ||
                                    subPermission.name}
                                </span>
                              </label>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Permissions count */}
      <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
        {selectedPermissions.length} permissions selected
      </div>
    </div>
  );
});

RolePermissions.displayName = "RolePermissions";

export default RolePermissions;
