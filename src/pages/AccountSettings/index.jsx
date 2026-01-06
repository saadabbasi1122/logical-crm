import React, { useState, useEffect } from "react";
import { useDarkMode } from "../../lib/useDarkMode";
import useAuth from "../../lib/useAuth";
import api from "../../lib/api";
import { toast } from "react-hot-toast";
import { User, Shield, Calendar, CheckCircle2, Mail, Key } from "lucide-react";
import FormTextInput from "../../components/ui/FormTextInput";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
 dayjs.extend(utc);
import * as Yup from "yup";
import { validateEmail } from "../../utils/emailValidation";

const AccountSettings = () => {
  const [isDarkMode] = useDarkMode();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    username: "",
  });
  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [userData, setUserData] = useState(null);

  // Get user info from different possible structures
  const getUserInfo = () => {
    const userInfo =
      user?.user?.personalInfo ||
      user?.personalInfo ||
      user?.user ||
      user ||
      {};
    const email = user?.user?.email || user?.email || userInfo.email || "";

    return {
      firstName: userInfo.firstName || "",
      lastName: userInfo.lastName || "",
      email: email,
      username:
        user?.user?.username || user?.username || userInfo.username || "",
      role: user?.user?.role || user?.role || userInfo.role || null,
      createdAt:
        user?.user?.createdAt || user?.createdAt || userInfo.createdAt || null,
      updatedAt:
        user?.user?.updatedAt || user?.updatedAt || userInfo.updatedAt || null,
      status: user?.user?.status || user?.status || userInfo.status || "active",
    };
  };

  useEffect(() => {
    const userInfo = getUserInfo();
    setUserData(userInfo);
    setFormData({
      firstName: userInfo.firstName || "",
      lastName: userInfo.lastName || "",
      email: userInfo.email || "",
      username: userInfo.username || "",
    });

    // Ensure menu_permissions are set in localStorage if missing
    const currentMenuPermissions = localStorage.getItem("menu_permissions");
    if (!currentMenuPermissions || currentMenuPermissions === "undefined") {
      // Try to extract permissions from user object (check multiple structures)
      let permissions = [];

      // Check user from hook
      const currentUser = user?.user || user;
      if (currentUser?.role?.permissions) {
        permissions = currentUser.role.permissions;
      } else if (currentUser?.roleId?.permissions) {
        permissions = currentUser.roleId.permissions;
      } else if (currentUser?.permissions) {
        permissions = currentUser.permissions;
      }

      // If still no permissions, check userInfo
      if (
        (!permissions || permissions.length === 0) &&
        userInfo.role?.permissions
      ) {
        permissions = userInfo.role.permissions;
      }

      // If still no permissions, check localStorage directly (handle nested structure)
      if (!permissions || permissions.length === 0) {
        try {
          const storedUserStr = localStorage.getItem("user");
          if (storedUserStr) {
            const storedUser = JSON.parse(storedUserStr);
            // Handle nested structure: {user: {role: {permissions: [...]}}}
            if (storedUser?.user?.role?.permissions) {
              permissions = storedUser.user.role.permissions;
            } else if (storedUser?.role?.permissions) {
              permissions = storedUser.role.permissions;
            } else if (storedUser?.permissions) {
              permissions = storedUser.permissions;
            }
          }
        } catch (e) {
          console.error("Error parsing stored user for permissions:", e);
        }
      }

      if (Array.isArray(permissions) && permissions.length > 0) {
        localStorage.setItem("menu_permissions", JSON.stringify(permissions));
      }
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // Password validation schema
  const passwordSchema = Yup.object().shape({
    newPassword: Yup.string()
      .min(6, "Password must be at least 6 characters")
      .required("New password is required"),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref("newPassword"), null], "Passwords must match")
      .required("Confirm password is required"),
  });

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error for this field
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setIsChangingPassword(true);
    setPasswordErrors({});

    try {
      await passwordSchema.validate(passwordData, { abortEarly: false });

      const userId = user?.user?._id || user?._id;
      if (!userId) {
        toast.error("User ID not found");
        setIsChangingPassword(false);
        return;
      }

      const response = await api.put(`user/change_password/${userId}`, {
        new_password: passwordData.newPassword,
      });

      console.log("Change password response:", response);
      console.log("Response data:", response?.data);

      // Handle successful response (200 or 201)
      if (response.status === 200 || response.status === 201) {
        const successMessage =
          response?.data?.message ||
          response?.data?.data?.message ||
          response?.data?.data ||
          "Password changed successfully";
        toast.success(successMessage);
        // Reset password form
        setPasswordData({
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        const errorMessage =
          response?.data?.message ||
          response?.data?.error ||
          "Failed to change password";
        toast.error(errorMessage);
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setPasswordErrors(yupErrors);
      } else {
        console.error("Error changing password:", error);
        console.error("Error response:", error?.response?.data);

        // Handle different error response formats
        const errorData = error?.response?.data;
        let errorMessage = "Failed to change password";

        if (errorData?.message) {
          errorMessage = errorData.message;
        } else if (errorData?.error) {
          // Handle error object or array
          if (typeof errorData.error === "string") {
            errorMessage = errorData.error;
          } else if (Array.isArray(errorData.error)) {
            errorMessage =
              errorData.error[0]?.message || errorData.error[0] || errorMessage;
          } else if (typeof errorData.error === "object") {
            errorMessage =
              errorData.error.message || JSON.stringify(errorData.error);
          }
        } else if (errorData?.errors) {
          // Handle errors array
          if (Array.isArray(errorData.errors)) {
            const apiErrors = {};
            errorData.errors.forEach((err) => {
              if (err.field) {
                apiErrors[err.field] = err.message;
              } else if (typeof err === "string") {
                errorMessage = err;
              }
            });
            if (Object.keys(apiErrors).length > 0) {
              setPasswordErrors(apiErrors);
            }
          }
        }

        toast.error(errorMessage);

        // Set field-specific errors if available
        if (errorData?.errors && Array.isArray(errorData.errors)) {
          const apiErrors = {};
          errorData.errors.forEach((err) => {
            if (err.field) {
              apiErrors[err.field] = err.message;
            }
          });
          if (Object.keys(apiErrors).length > 0) {
            setPasswordErrors(apiErrors);
          }
        }
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  const userInfo = getUserInfo();
  const displayName =
    `${userInfo.firstName} ${userInfo.lastName}`.trim() ||
    userInfo.username ||
    "User";
  const initials =
    userInfo.firstName && userInfo.lastName
      ? `${userInfo.firstName[0]}${userInfo.lastName[0]}`.toUpperCase()
      : userInfo.username?.[0]?.toUpperCase() || "U";

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return dayjs(dateString).utc().format("MMMM D, YYYY [at] h:mm A");
  };

  // Get permissions from role
  const permissions = userInfo.role?.permissions || [];
  const roleName = userInfo.role?.name || "N/A";
  const roleType = userInfo.role?.type || userInfo.role?.level || "N/A";

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 mx-auto bg-gray-100 dark:bg-gray-800 w-full">
      <div>
        {/* Header */}
        <div className="mb-6">
          <h1
            className={`text-3xl font-bold mb-2 ${
              isDarkMode ? "text-white" : "text-gray-800"
            }`}
          >
            Account Information
          </h1>
          <p
            className={`text-sm ${
              isDarkMode ? "text-gray-400" : "text-gray-600"
            }`}
          >
            Manage your account details and preferences
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Personal Information Card */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            } shadow-sm`}
          >
            <div className="flex items-center gap-2 mb-6">
              <User className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Personal Information
              </h2>
            </div>

            {/* Avatar */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white text-xl font-semibold">
                {initials}
              </div>
              <div>
                <p
                  className={`text-lg font-semibold ${
                    isDarkMode ? "text-white" : "text-gray-800"
                  }`}
                >
                  {displayName}
                </p>
                <p
                  className={`text-sm ${
                    isDarkMode ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  @{userInfo.username || "username"}
                </p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <FormTextInput
                label="First Name"
                name="firstName"
                placeholder="Enter First Name"
                value={formData.firstName}
                onChange={handleInputChange}
                errors={errors}
                required
              />

              <FormTextInput
                label="Last Name"
                name="lastName"
                placeholder="Enter Last Name"
                value={formData.lastName}
                onChange={handleInputChange}
                errors={errors}
                required
              />

              <div className="relative">
                <FormTextInput
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="example@gmail.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  errors={errors}
                  required
                />
                <Mail className="absolute right-3 top-9 w-5 h-5 text-gray-400" />
              </div>

              <div>
                <FormTextInput
                  label="Username"
                  name="username"
                  placeholder="Enter Username"
                  value={formData.username}
                  onChange={handleInputChange}
                  errors={errors}
                  disabled
                />
                <p
                  className={`mt-1 text-xs italic ${
                    isDarkMode ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Username cannot be changed
                </p>
              </div>
            </div>
          </div>

          {/* Role & Permissions Card */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            } shadow-sm`}
          >
            <div className="flex items-center gap-2 mb-6">
              <Shield className="w-5 h-5 text-green-600 dark:text-green-400" />
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Role & Permissions
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  className={`block text-sm font-medium mb-2 ${
                    isDarkMode ? "text-gray-300" : "text-gray-700"
                  }`}
                >
                  Role
                </label>
                <div className="inline-block px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm font-medium">
                  {roleName}
                </div>
              </div>

              <div>
                <label
                  className={`block text-sm font-medium mb-2 ${
                    isDarkMode ? "text-gray-300" : "text-gray-700"
                  }`}
                >
                  Role Type
                </label>
                <div
                  className={`px-3 py-2 rounded-md ${
                    isDarkMode
                      ? "bg-gray-700 text-gray-300"
                      : "bg-gray-100 text-gray-700"
                  } text-sm`}
                >
                  {roleType}
                </div>
              </div>

              <div>
                <label
                  className={`block text-sm font-medium mb-2 ${
                    isDarkMode ? "text-gray-300" : "text-gray-700"
                  }`}
                >
                  Permissions
                </label>
                <div
                  className={`max-h-64 overflow-y-auto p-3 rounded-md border ${
                    isDarkMode
                      ? "bg-gray-700 border-gray-600"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  {permissions.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {permissions.map((permission, index) => (
                        <span
                          key={index}
                          className="px-2.5 py-1 rounded-md bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-medium"
                        >
                          {permission}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p
                      className={`text-sm ${
                        isDarkMode ? "text-gray-400" : "text-gray-500"
                      }`}
                    >
                      No permissions assigned
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Change Password Card */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            } shadow-sm`}
          >
            <div className="flex items-center gap-2 mb-6">
              <Key className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Change Password
              </h2>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <FormTextInput
                label="New Password"
                name="newPassword"
                type="password"
                placeholder="Enter New Password"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                errors={passwordErrors}
                required
              />

              <FormTextInput
                label="Confirm New Password"
                name="confirmPassword"
                type="password"
                placeholder="Confirm New Password"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                errors={passwordErrors}
                required
              />

              <button
                type="submit"
                disabled={isChangingPassword}
                className="w-full bg-primary hover:bg-primary/80 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-md font-medium flex items-center justify-center gap-2 transition-colors"
              >
                {isChangingPassword ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Changing Password...
                  </>
                ) : (
                  <>
                    <Key className="w-4 h-4" />
                    Change Password
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Account Status Card */}
          <div
            className={`rounded-lg p-6 ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            } shadow-sm`}
          >
            <div className="flex items-center gap-2 mb-6">
              <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
              <h2
                className={`text-lg font-semibold ${
                  isDarkMode ? "text-white" : "text-gray-800"
                }`}
              >
                Account Status
              </h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span
                  className={`text-lg font-semibold ${
                    isDarkMode ? "text-white" : "text-gray-800"
                  }`}
                >
                  Active
                </span>
              </div>
              <p
                className={`text-sm ${
                  isDarkMode ? "text-gray-400" : "text-gray-600"
                }`}
              >
                Your account is active and in good standing.
              </p>

              {/* Account Activity Information */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
                <div>
                  <label
                    className={`block text-sm font-medium mb-1 ${
                      isDarkMode ? "text-gray-300" : "text-gray-700"
                    }`}
                  >
                    Account Created
                  </label>
                  <p
                    className={`text-sm ${
                      isDarkMode ? "text-gray-300" : "text-gray-700"
                    }`}
                  >
                    {formatDate(userInfo.createdAt)}
                  </p>
                </div>

                <div>
                  <label
                    className={`block text-sm font-medium mb-1 ${
                      isDarkMode ? "text-gray-300" : "text-gray-700"
                    }`}
                  >
                    Last Updated
                  </label>
                  <p
                    className={`text-sm ${
                      isDarkMode ? "text-gray-300" : "text-gray-700"
                    }`}
                  >
                    {formatDate(userInfo.updatedAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountSettings;
