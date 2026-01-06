import React, { useState, useRef, useEffect } from "react";
import {
  LoaderCircle,
  Plus,
  Save,
  X,
  BadgeCheck,
  ArrowLeft,
} from "lucide-react";
import api from "../../lib/api";
import usePermissions from "../../lib/userPermission";
import { InputField } from "../../components";
import { Button } from "../../components/ui/button";

export default function AddUpdatePermission({
  permission,
  setPermission,
  sub_permissions,
  setSubPermissions,
  getPermissions,
  permission_id,
  onClose,
  toast,
  showAddUpdatePermission,
  modalType,
}) {
  const [subPermission, setSubPermission] = useState("");
  const [subPermissionSequence, setSubPermissionSequence] = useState(1);
  const [isSubPermission, setIsSubPermission] = useState("");
  const [subPermissionValue, setSubPermissionValue] = useState("");
  const [updating, setUpdating] = useState(false);
  const [permissionSequence, setPermissionSequence] = useState(1);
  const [errors, setErrors] = useState({});

  const { hasPermission } = usePermissions();

  // Ref for auto-scrolling sub-permissions container
  const subPermissionsRef = useRef(null);

  // Auto-scroll to bottom when sub_permissions changes
  useEffect(() => {
    if (subPermissionsRef.current) {
      subPermissionsRef.current.scrollTop =
        subPermissionsRef.current.scrollHeight;
    }
  }, [sub_permissions]);

  // Helper function to generate permissionKey from name
  const generatePermissionKey = (name) => {
    return name.toLowerCase().replace(/\s+/g, "_");
  };

  const validateForm = () => {
    let valid = true;
    const newErrors = {};

    if (!permission.trim()) {
      newErrors.permission = "Permission name is required";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const addNewPermission = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setUpdating(true);
    setErrors({});

    try {
      // Format the data to match the API requirements
      const formattedSubPermissions = sub_permissions.map((item) => {
        if (item.sub_permissions) {
          return {
            permissionName:
              item.permissionName || item.name || item.permission_name,
            permissionKey:
              item.permissionKey ||
              generatePermissionKey(
                item.permissionName || item.name || item.permission_name
              ),
            permissionSequence:
              item.permissionSequence || item.permission_sequence || 1,
            subPermissions: item.sub_permissions.map((subItem) => ({
              permissionName:
                subItem.permissionName ||
                subItem.name ||
                subItem.permission_name,
              permissionKey:
                subItem.permissionKey ||
                generatePermissionKey(
                  subItem.permissionName ||
                    subItem.name ||
                    subItem.permission_name
                ),
              permissionSequence:
                subItem.permissionSequence || subItem.permission_sequence || 1,
            })),
          };
        } else {
          return {
            permissionName:
              item.permissionName || item.name || item.permission_name,
            permissionKey:
              item.permissionKey ||
              generatePermissionKey(
                item.permissionName || item.name || item.permission_name
              ),
            permissionSequence:
              item.permissionSequence || item.permission_sequence || 1,
          };
        }
      });

      const payload = {
        permissionName: permission,
        permissionKey: generatePermissionKey(permission),
        permissionSequence: permissionSequence,
        subPermissions: formattedSubPermissions,
      };

      try {
        const isEdit = modalType === "edit";
        const url = isEdit
          ? `administration/permission/update/${permission_id}`
          : "administration/permission/create";
        const method = isEdit ? api.put : api.post;

        const response = await method(url, payload);

        if (response.status === 200 || response.status === 201) {
          toast.success(
            `Permission ${isEdit ? "updated" : "added"} successfully`
          );
        } else {
          toast.error(`Failed to ${isEdit ? "update" : "add"} permission`);
        }
      } catch (error) {
        console.error("Permission submission error:", error);
        toast.error(
          error?.response?.data?.message ||
            "An error occurred while processing the request"
        );
      }

      // Reset form and close modal
      showAddUpdatePermission(false);
      setSubPermission("");
      setSubPermissionValue("");
      setPermission("");
      setPermissionSequence(1);
      setSubPermissionSequence(1);
      setErrors({});
      getPermissions();
    } catch (err) {
      console.error("Error saving permission:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to save permission";

      toast.error(errorMessage);

      // Handle validation errors if they exist
      if (err?.response?.data?.errors) {
        const apiErrors = {};
        err.response.data.errors.forEach((error) => {
          if (error.includes("Permission name")) {
            apiErrors.permission = error;
          } else if (
            error.includes("subPermissions") ||
            error.includes("sub_permissions")
          ) {
            apiErrors.subPermissions = error;
          } else {
            apiErrors.general = error;
          }
        });
        setErrors(apiErrors);
      } else {
        setErrors({ general: errorMessage });
      }
    } finally {
      setUpdating(false);
    }
  };

  const addSubPermission = (e) => {
    e.preventDefault();
    if (!subPermission.trim()) return;

    setSubPermissions((prevState) => [
      ...prevState,
      {
        name: subPermission,
        permission_name: subPermission,
        permissionName: subPermission,
        permissionKey: generatePermissionKey(subPermission),
        permission_sequence: subPermissionSequence,
        permissionSequence: subPermissionSequence,
        sub_permissions: null,
      },
    ]);
    setSubPermission("");
    setSubPermissionSequence((prev) => prev + 1);
  };

  const addSubPermissions = (e) => {
    e.preventDefault();
    if (!subPermissionValue.trim()) return;

    setSubPermissions((prevState) => {
      const updatedState = prevState.map((permission) => {
        if (
          permission?.name === isSubPermission ||
          permission?.permission_name === isSubPermission ||
          permission?.permissionName === isSubPermission
        ) {
          // If the name matches, add another object in sub_permissions
          const newSubPermission = {
            name: subPermissionValue,
            permission_name: subPermissionValue,
            permissionName: subPermissionValue,
            permissionKey: generatePermissionKey(subPermissionValue),
            permission_sequence: subPermissionSequence,
            permissionSequence: subPermissionSequence,
            sub_permissions: null,
          };

          return {
            ...permission,
            sub_permissions: [
              ...(permission.sub_permissions || []), // Ensure sub_permissions is an array
              newSubPermission,
            ],
          };
        }
        return permission;
      });
      return updatedState;
    });
    setIsSubPermission(null);
    setSubPermissionValue("");
    setSubPermissionSequence((prev) => prev + 1);
  };

  const removeSubPermission = (index) => {
    setSubPermissions((prevState) => [
      ...prevState.slice(0, index),
      ...prevState.slice(index + 1),
    ]);
  };

  const handleRemoveSubPermission = (permissionName, subPermissionToRemove) => {
    setSubPermissions((prevState) => {
      return prevState.map((permission) => {
        if (
          permission.name === permissionName ||
          permission.permission_name === permissionName ||
          permission.permissionName === permissionName
        ) {
          // If the permission name matches, filter out the sub-permission to remove
          const updatedSubPermissions = (
            permission.sub_permissions || []
          ).filter(
            (subPermission) =>
              subPermission.name !== subPermissionToRemove &&
              subPermission.permission_name !== subPermissionToRemove &&
              subPermission.permissionName !== subPermissionToRemove
          );
          return {
            ...permission,
            sub_permissions: updatedSubPermissions,
          };
        }
        return permission;
      });
    });
  };

  const handleKeyDown = (e, callback) => {
    if (e.key === "Enter") {
      e.preventDefault();
      callback(e);
    }
  };

  return hasPermission("add_permission") ? (
    <div className="h-full w-full max-w-4xl  bg-white dark:bg-gray-800 shadow-xl border-l border-gray-200 dark:border-gray-700 flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <BadgeCheck className="w-5 h-5" />
            {modalType === "edit" ? "Edit Permission" : "Create New Permission"}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-700"
          >
            ✕
          </button>
        </div>
        {modalType === "edit" && permission && (
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 italic">
            Editing: {permission}
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <form onSubmit={addNewPermission}>
          {errors.general && (
            <div className="px-6 pt-6">
              <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4 text-red-700">
                <p>{errors.general}</p>
              </div>
            </div>
          )}

          <div className="p-6">
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="col-span-2">
                <InputField
                  name="permissionName"
                  label="Permission Name"
                  placeholder="Enter Permission Name"
                  value={permission}
                  onChange={(e) => setPermission(e.target.value)}
                  error={errors.permission}
                  required={true}
                />
              </div>
              <div>
                <InputField
                  name="permissionSequence"
                  label="Sequence"
                  type="number"
                  placeholder="Sequence Number"
                  min={1}
                  value={permissionSequence}
                  onChange={(e) =>
                    setPermissionSequence(parseInt(e.target.value) || 1)
                  }
                />
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mb-6">
              <h4 className="text-sm font-semibold mb-4 text-gray-700 dark:text-gray-300">
                Add Sub Permissions
              </h4>

              <div className="grid grid-cols-3 gap-4 items-end">
                <div className="col-span-2">
                  <InputField
                    disabled={!permission}
                    name="subPermission"
                    label="Sub Permission Name"
                    placeholder="Sub permission name"
                    value={subPermission}
                    onChange={(e) => setSubPermission(e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, addSubPermission)}
                  />
                </div>
                <div className="col-span-1">
                  <InputField
                    disabled={!permission}
                    name="subPermissionSequence"
                    label="Sequence"
                    type="number"
                    placeholder="#"
                    min={1}
                    value={subPermissionSequence}
                    onChange={(e) =>
                      setSubPermissionSequence(parseInt(e.target.value) || 1)
                    }
                  />
                </div>
                <Button
                  disabled={!subPermission || !permission}
                  className="h-10 flex items-center gap-1 whitespace-nowrap mb-2"
                  onClick={(e) => addSubPermission(e)}
                >
                  <Plus className="w-4 h-4" /> Add
                </Button>
              </div>

              {errors.subPermissions && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.subPermissions}
                </p>
              )}
            </div>

            {/* Sub Permissions List */}
            {sub_permissions && sub_permissions.length > 0 && (
              <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="bg-gray-50 dark:bg-gray-800 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                  <h4 className="font-medium text-gray-700 dark:text-gray-300">
                    Sub Permissions
                  </h4>
                </div>

                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 max-h-[300px] overflow-y-auto"
                  ref={subPermissionsRef}
                >
                  {sub_permissions.map((item, index) => (
                    <div
                      className="flex flex-col bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
                      key={index}
                    >
                      <div className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800 dark:text-white">
                            {item.permissionName ||
                              item.name ||
                              item.permission_name}
                          </span>
                          <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                            Seq:{" "}
                            {item.permissionSequence ||
                              item.permission_sequence ||
                              1}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2 flex items-center gap-1 bg-gray-50 dark:bg-gray-800"
                            onClick={() =>
                              setIsSubPermission(
                                item.permissionName ||
                                  item.name ||
                                  item.permission_name
                              )
                            }
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Nested
                          </Button>
                          <button
                            className="p-1 text-red-500 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                            onClick={() => removeSubPermission(index)}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Nested sub-permissions */}
                      {(item?.sub_permissions || []).length > 0 && (
                        <div className="bg-gray-100 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
                          {(item?.sub_permissions || []).map(
                            (subItem, subIndex) => (
                              <div
                                key={subIndex}
                                className="flex items-center justify-between px-4 py-2 ml-6 border-b border-gray-200 dark:border-gray-600 last:border-b-0"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-800 dark:text-gray-200">
                                    {subItem.permissionName ||
                                      subItem.name ||
                                      subItem.permission_name}
                                  </span>
                                  <span className="text-xs px-2 py-0.5 bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-400 rounded-full">
                                    Seq:{" "}
                                    {subItem.permissionSequence ||
                                      subItem.permission_sequence ||
                                      1}
                                  </span>
                                </div>
                                <button
                                  className="p-1 text-red-500 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                  onClick={() =>
                                    handleRemoveSubPermission(
                                      item.permissionName ||
                                        item.name ||
                                        item.permission_name,
                                      subItem.permissionName ||
                                        subItem.name ||
                                        subItem.permission_name
                                    )
                                  }
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )
                          )}
                        </div>
                      )}

                      {/* Add nested permission form */}
                      {isSubPermission ===
                        (item.permissionName ||
                          item.name ||
                          item.permission_name) && (
                        <div className="bg-gray-100 dark:bg-gray-700 px-4 py-3 ml-6 border-t border-gray-200 dark:border-gray-600">
                          <div className="flex items-end gap-2">
                            <div className="flex-1">
                              <InputField
                                name="subPermissionValue"
                                label="Nested Sub Permission"
                                placeholder="Sub permission name"
                                value={subPermissionValue}
                                onChange={(e) =>
                                  setSubPermissionValue(e.target.value)
                                }
                                onKeyDown={(e) =>
                                  handleKeyDown(e, addSubPermissions)
                                }
                              />
                            </div>
                            <div className="w-24">
                              <InputField
                                name="nestedSequence"
                                label="Sequence"
                                type="number"
                                placeholder="#"
                                min={1}
                                value={subPermissionSequence}
                                onChange={(e) =>
                                  setSubPermissionSequence(
                                    parseInt(e.target.value) || 1
                                  )
                                }
                              />
                            </div>
                            <Button
                              disabled={!subPermissionValue}
                              className="h-10 whitespace-nowrap"
                              onClick={addSubPermissions}
                            >
                              Add
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Footer with action buttons */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800 mt-auto">
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            type="button"
            onClick={onClose}
            className="bg-white dark:bg-gray-700"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={addNewPermission}
            disabled={updating}
            className="bg-primary hover:bg-primary/90 text-white flex items-center gap-2"
          >
            {updating ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {updating
              ? "Saving..."
              : modalType === "edit"
              ? "Update"
              : "Create"}
          </Button>
        </div>
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center h-full">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
        Access Denied
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        You don't have permission to manage permissions.
      </p>
    </div>
  );
}
