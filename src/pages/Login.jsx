// src/pages/Login.jsx
import React, { useState, useEffect } from "react";
import useAuth from "../lib/useAuth";
import api from "../lib/api";
import axios from "axios";
import { useSpring, animated } from "react-spring";
import { toast, Toaster } from "react-hot-toast";
import {
  User,
  Lock,
  Loader2,
  Mail,
  ChevronLeft,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { Input } from "../components/ui/input";
import { cn } from "../lib/utils";
import { validateEmail } from "../utils/emailValidation";

const CustomInput = React.forwardRef(
  ({ className, leftIcon, rightIcon, ...props }, ref) => {
    return (
      <div className="relative">
        {leftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
            {leftIcon}
          </div>
        )}
        <Input
          ref={ref}
          className={cn(
            "h-12 px-4 rounded-lg shadow-sm bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500",
            leftIcon && "pl-10",
            rightIcon && "pr-10",
            className
          )}
          {...props}
        />
        {rightIcon && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center z-10">
            {rightIcon}
          </div>
        )}
      </div>
    );
  }
);

CustomInput.displayName = "CustomInput";

const Login = () => {
  const { loginUser } = useAuth();
  const [view, setView] = useState("login");
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    email: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({
    username: "",
    password: "",
    email: "",
    confirmPassword: "",
    general: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const slideUp = useSpring({
    from: { transform: "translateY(30px)", opacity: 0 },
    to: { transform: "translateY(0)", opacity: 1 },
    delay: 200,
  });

  // Validation function for ref only (targetDomain comes from base URL)
  const validateRef = React.useCallback(
    async (ref) => {
      try {
        if (!loginUser) {
          console.error("loginUser function is not available");
          return false;
        }

        // Get targetDomain from current window location (base URL)
        const targetDomain = window.location.origin;
        const originHeader = targetDomain.startsWith("http")
          ? targetDomain
          : `https://${targetDomain}`;

        const baseApiUrl = import.meta.env.VITE_PUBLIC_API;
        if (!baseApiUrl) {
          throw new Error("API URL is not configured");
        }
        const apiBaseURL = baseApiUrl.endsWith("/api")
          ? baseApiUrl
          : `${baseApiUrl}/api`;

        // Validate API only needs ref parameter (GET request with ref as query param)
        const response = await api.get(`switch_merchants/validate`, {
          params: {
            ref: ref,
          },
          headers: {
            "Custom-Origin": originHeader || "",
          },
        });

        if (response.data?.success || response.data?.data) {
          const validateData = response.data?.data || response.data;
          const user = validateData.user || validateData;
          const merchant = validateData.merchant;
          const role = validateData.role || validateData.roleId;
          let accessToken = validateData.accessToken || validateData.token;
          const refreshToken = validateData.refreshToken;

          // Extract menu_permissions from multiple possible locations
          // Handle nested structure: user.user.role.permissions or user.role.permissions
          const menu_permissions =
            validateData.role?.permissions ||
            validateData.roleId?.permissions ||
            validateData.user?.role?.permissions ||
            validateData.user?.roleId?.permissions ||
            user?.role?.permissions ||
            user?.roleId?.permissions ||
            user?.user?.role?.permissions ||
            user?.user?.roleId?.permissions ||
            user?.permissions ||
            [];

          // Prepare user object with role included (for userPermission.js to read)
          let userToStore = user;
          if (user && role) {
            // Merge role into user object so userPermission.js can read user.role.permissions
            userToStore = {
              ...user,
              role: role,
              roleId: role, // Also set roleId for compatibility
            };
          }

          // Store all necessary data in localStorage for API calls
          localStorage.setItem("user", JSON.stringify(userToStore));
          localStorage.setItem("accessToken", accessToken);

          if (refreshToken) {
            localStorage.setItem("refreshToken", refreshToken);
          }

          // Store merchant if available (needed for some API calls)
          if (merchant) {
            localStorage.setItem("merchant", JSON.stringify(merchant));
          }

          // Store menu_permissions (required for permission checks)
          localStorage.setItem(
            "menu_permissions",
            JSON.stringify(menu_permissions)
          );

          // Call refreshToken API immediately to get a new accessToken
          if (refreshToken) {
            try {
              const baseApiUrl = import.meta.env.VITE_PUBLIC_API;
              const refreshBase = baseApiUrl.endsWith("/api")
                ? baseApiUrl.slice(0, -4)
                : baseApiUrl;

              const refreshResponse = await axios.post(
                `${refreshBase}/api/auth/refreshToken`,
                { refreshToken },
                {
                  headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "Custom-Origin": originHeader || "",
                  },
                  withCredentials: true,
                }
              );

              // Update accessToken with the new one from refreshToken API
              const newAccessToken =
                refreshResponse.data?.data?.accessToken ||
                refreshResponse.data?.accessToken;
              if (newAccessToken) {
                localStorage.setItem("accessToken", newAccessToken);
                // Update the accessToken for loginUser
                accessToken = newAccessToken;
              }
            } catch (refreshError) {
              console.warn(
                "⚠️ Failed to refresh token, using original accessToken:",
                refreshError
              );
              // Continue with original accessToken if refresh fails
            }
          }

          // Login user (this also updates the useAuth state)
          if (loginUser) {
            loginUser(
              userToStore,
              { accessToken, refreshToken },
              menu_permissions
            );
          }

          // Redirect to root and reload (same as app-support)
          window.location.href = window.location.origin;
          window.location.reload();
          return true;
        }

        console.error("❌ Validation failed:", response.data?.message);
        setErrors((prev) => ({
          ...prev,
          general:
            response.data?.message ||
            "Validation failed. Please try logging in again.",
        }));
        return false;
      } catch (error) {
        console.error(
          "⚠️ Error while validating ref:",
          error.response?.data || error.message || error
        );
        setErrors((prev) => ({
          ...prev,
          general:
            error.response?.data?.message ||
            "Error validating request. Please try logging in again.",
        }));
        return false;
      }
    },
    [loginUser]
  );

  // Check for ref in URL params on component mount
  // This runs automatically when page loads with ref param (after redirect from MerchantDropdown)
  useEffect(() => {
    try {
      // Don't validate if user is already logged in
      const existingUser = localStorage.getItem("user");
      if (existingUser) {
        return;
      }

      const urlParams = new URLSearchParams(window.location.search);
      const ref = urlParams.get("ref");

      // If ref is present, automatically run validation API (targetDomain comes from base URL)
      if (ref) {
        console.log("🔍 Detected ref in URL, running validation...", {
          ref,
          targetDomain: window.location.origin,
        });
        setLoading(true);
        validateRef(ref)
          .catch((error) => {
            console.error("Validation error:", error);
            setErrors((prev) => ({
              ...prev,
              general:
                "Error validating request. Please try logging in manually.",
            }));
          })
          .finally(() => {
            setLoading(false);
          });
      }
    } catch (error) {
      console.error("Error in validation useEffect:", error);
      setLoading(false);
    }
  }, [validateRef]);

  const resetErrors = () => {
    setErrors({
      username: "",
      password: "",
      email: "",
      confirmPassword: "",
      general: "",
    });
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  // Helper function to detect if error might be related to unverified user
  const isLikelyUnverifiedUserError = (error, formData) => {
    const errorMessage =
      error.response?.data?.message || error.response?.data?.error || "";
    const errorMessageLower = errorMessage.toLowerCase();

    // Check for explicit verification-related keywords
    const hasVerificationKeywords =
      errorMessageLower.includes("verify") ||
      errorMessageLower.includes("verification") ||
      errorMessageLower.includes("pending") ||
      errorMessageLower.includes("approved") ||
      errorMessageLower.includes("not approved") ||
      errorMessageLower.includes("account not verified") ||
      errorMessageLower.includes("user not verified") ||
      errorMessageLower.includes("waiting for approval") ||
      errorMessageLower.includes("admin approval") ||
      errorMessageLower.includes("not activated") ||
      errorMessageLower.includes("account pending") ||
      errorMessageLower.includes("not active") ||
      errorMessageLower.includes("disabled") ||
      errorMessageLower.includes("suspended");

    if (hasVerificationKeywords) {
      return true;
    }

    // Check for 401/403 with filled credentials (might be unverified user)
    if (
      (error.response?.status === 401 || error.response?.status === 403) &&
      formData.username &&
      formData.password &&
      formData.username.trim().length > 0 &&
      formData.password.length > 0
    ) {
      // Additional checks for generic error messages that might indicate unverified users
      if (
        errorMessageLower.includes("invalid credentials") ||
        errorMessageLower.includes("invalid username or password") ||
        errorMessageLower.includes("incorrect credentials") ||
        errorMessageLower.includes("unauthorized") ||
        errorMessageLower.includes("access denied") ||
        errorMessageLower.includes("login failed") ||
        errorMessageLower.includes("authentication failed") ||
        errorMessageLower === "" ||
        errorMessageLower === "unauthorized"
      ) {
        // Additional heuristic: if username looks like email format or is reasonable length
        // and password is reasonable length, likely an unverified user scenario
        const usernameIsEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          formData.username
        );
        const usernameReasonableLength = formData.username.trim().length >= 3;
        const passwordReasonableLength = formData.password.length >= 6;

        if (
          (usernameIsEmail || usernameReasonableLength) &&
          passwordReasonableLength
        ) {
          return true;
        }
      }
    }

    return false;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await api.post(`auth/login`, {
        username: formData.username,
        password: formData.password,
      });

      const user = response.data.data;
      const { accessToken, refreshToken } = response.data.data || {};

      // Extract menu_permissions from multiple possible locations
      // Handle nested structure: user.user.role.permissions or user.role.permissions
      let menu_permissions =
        response.data.data?.role?.permissions ||
        response.data.data?.roleId?.permissions ||
        response.data.data?.user?.role?.permissions ||
        response.data.data?.user?.roleId?.permissions ||
        user?.role?.permissions ||
        user?.roleId?.permissions ||
        user?.user?.role?.permissions ||
        user?.user?.roleId?.permissions ||
        user?.permissions ||
        [];

      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem(
        "menu_permissions",
        JSON.stringify(menu_permissions)
      );
      loginUser(user, { accessToken, refreshToken }, menu_permissions);

      window.location.href = "/";
    } catch (err) {
      if (isLikelyUnverifiedUserError(err, formData)) {
        const verificationMessage =
          "Your account is pending verification by an administrator. You will receive a notification once your account is approved.";
        setErrors((prev) => ({
          ...prev,
          general: verificationMessage,
        }));
        toast.error(verificationMessage);
      } else {
        // Handle genuine credential errors or other issues
        const errorMessage =
          err.response?.data?.message ||
          err.response?.data?.error ||
          "Username or password incorrect.";
        setErrors((prev) => ({
          ...prev,
          general: errorMessage,
        }));
        toast.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    // Validate email
    const emailError = validateEmail(formData.email, true);
    if (emailError) {
      setErrors((prev) => ({
        ...prev,
        email: emailError,
      }));
      setIsLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: "Passwords do not match",
      }));
      setIsLoading(false);
      return;
    }
    try {
      const response = await api.post(`auth/signup`, {
        username: formData.username,
        email: formData.email,
        password: formData.password,
      });

      const { user, accessToken, refreshToken } = response.data.data || {};

      // Extract menu_permissions from multiple possible locations
      // Handle nested structure: user.user.role.permissions or user.role.permissions
      const menu_permissions =
        response.data.data?.role?.permissions ||
        response.data.data?.roleId?.permissions ||
        response.data.data?.user?.role?.permissions ||
        response.data.data?.user?.roleId?.permissions ||
        user?.role?.permissions ||
        user?.roleId?.permissions ||
        user?.user?.role?.permissions ||
        user?.user?.roleId?.permissions ||
        user?.permissions ||
        response.data.data?.permissions ||
        [];

      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem(
        "menu_permissions",
        JSON.stringify(menu_permissions)
      );

      loginUser(user, { accessToken, refreshToken }, menu_permissions);

      window.location.href = "/";
    } catch (err) {
      console.error("Signup error:", err);
      setErrors((prev) => ({
        ...prev,
        general:
          err.response?.data?.message ||
          "Error creating account. Please try again.",
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    // Validate email
    const emailError = validateEmail(formData.email, true);
    if (emailError) {
      setErrors((prev) => ({
        ...prev,
        email: emailError,
      }));
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.post(`auth/forgot-password`, {
        email: formData.email,
      });

      setErrors((prev) => ({
        ...prev,
        general: "Password reset instructions sent to your email.",
      }));
    } catch (err) {
      console.error("Forgot password error:", err);
      setErrors((prev) => ({
        ...prev,
        general:
          err.response?.data?.message ||
          "Error sending reset instructions. Please try again.",
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const switchView = (newView) => {
    resetErrors();
    setView(newView);
  };

  const renderView = () => {
    switch (view) {
      case "login":
        return (
          <animated.form
            style={slideUp}
            onSubmit={handleLogin}
            className="space-y-6"
          >
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Username
              </label>
              <CustomInput
                id="username"
                type="text"
                name="username"
                placeholder="Enter your username"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                leftIcon={<User size={20} className="text-gray-400" />}
                required
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Password
              </label>
              <CustomInput
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                leftIcon={<Lock size={20} className="text-gray-400" />}
                rightIcon={
                  <div
                    className="cursor-pointer"
                    onClick={togglePasswordVisibility}
                  >
                    {showPassword ? (
                      <EyeOff
                        size={20}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      />
                    ) : (
                      <Eye
                        size={20}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      />
                    )}
                  </div>
                }
                required
              />
              <div className="flex justify-end mt-2">
                <button
                  type="button"
                  onClick={() => switchView("forgot")}
                  className="text-[#1C1C1C] hover:text-[#1C1C1C] text-sm font-medium"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 bg-primary hover:bg-primary/90 text-white font-medium rounded-lg shadow-md transition duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 disabled:opacity-70"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Logging in...
                  </span>
                ) : (
                  "Sign In"
                )}
              </button>
            </div>
          </animated.form>
        );

      case "signup":
        return (
          <animated.form
            style={slideUp}
            onSubmit={handleSignup}
            className="space-y-6"
          >
            <div>
              <label
                htmlFor="signup-username"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Username
              </label>
              <CustomInput
                id="signup-username"
                type="text"
                name="username"
                placeholder="Choose a username"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                leftIcon={<User size={20} className="text-gray-400" />}
                required
              />
              {errors.username && (
                <p className="mt-1 text-sm text-red-600">{errors.username}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Email
              </label>
              <CustomInput
                id="signup-email"
                type="email"
                name="email"
                placeholder="example@gmail.com"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                leftIcon={<Mail size={20} className="text-gray-400" />}
                required
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Password
              </label>
              <CustomInput
                id="signup-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                leftIcon={<Lock size={20} className="text-gray-400" />}
                rightIcon={
                  <div
                    className="cursor-pointer"
                    onClick={togglePasswordVisibility}
                  >
                    {showPassword ? (
                      <EyeOff
                        size={20}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      />
                    ) : (
                      <Eye
                        size={20}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      />
                    )}
                  </div>
                }
                required
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Confirm Password
              </label>
              <CustomInput
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    confirmPassword: e.target.value,
                  })
                }
                leftIcon={<Lock size={20} className="text-gray-400" />}
                rightIcon={
                  <div
                    className="cursor-pointer"
                    onClick={toggleConfirmPasswordVisibility}
                  >
                    {showConfirmPassword ? (
                      <EyeOff
                        size={20}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      />
                    ) : (
                      <Eye
                        size={20}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      />
                    )}
                  </div>
                }
                required
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 bg-[#1C1C1C] hover:bg-[#1C1C1C] text-white font-medium rounded-lg shadow-md transition duration-200 focus:outline-none focus:ring-2 focus:ring-[#1C1C1C] focus:ring-opacity-50 disabled:opacity-70"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Creating account...
                  </span>
                ) : (
                  "Sign Up"
                )}
              </button>
            </div>
          </animated.form>
        );

      case "forgot":
        return (
          <animated.form
            style={slideUp}
            onSubmit={handleForgotPassword}
            className="space-y-6"
          >
            <div>
              <h3 className="text-lg font-medium text-gray-800 mb-3">
                Reset Password
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Enter your email address and we'll send you a link to reset your
                password.
              </p>
            </div>

            <div>
              <label
                htmlFor="forgot-email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Email
              </label>
              <CustomInput
                id="forgot-email"
                type="email"
                name="email"
                placeholder="example@gmail.com"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                leftIcon={<Mail size={20} className="text-gray-400" />}
                required
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 bg-[#1C1C1C] hover:bg-[#1C1C1C] text-white font-medium rounded-lg shadow-md transition duration-200 focus:outline-none focus:ring-2 focus:ring-[#1C1C1C] focus:ring-opacity-50 disabled:opacity-70"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Sending...
                  </span>
                ) : (
                  <span className="flex items-center justify-center">
                    Send Reset Link
                    <ArrowRight size={16} className="ml-2" />
                  </span>
                )}
              </button>
            </div>
          </animated.form>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {loading && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-50">
          <div className="bg-white text-gray-800 px-6 py-4 rounded-2xl shadow-lg text-center">
            <p className="text-lg font-medium">Processing...</p>
          </div>
        </div>
      )}

      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50 relative">
        {/* Background image with overlay */}
        <div
          className="absolute inset-0 z-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1556740772-1a741367b93e?q=80&w=3270&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')",
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
        >
          <div className="absolute inset-0 bg-[#1C1C1C]/40 backdrop-blur-sm"></div>
        </div>

        {!loading && (
          <>
            <div className="relative z-10 mb-10 text-center">
              <h1 className="text-4xl font-bold text-white drop-shadow-md">
                Logical CRM
              </h1>
              <p className="text-gray-100 mt-2">
                {view === "login"
                  ? "Log in to access support tools"
                  : view === "signup"
                  ? "Create your account"
                  : "Password reset"}
              </p>
            </div>

            <div className="relative z-10 w-full max-w-md">
              <div className="rounded-xl shadow-xl overflow-hidden backdrop-blur-md bg-white/95">
                <div className="p-8">
                  <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                    {view === "login"
                      ? "Welcome Back"
                      : view === "signup"
                      ? "Create Account"
                      : "Reset Password"}
                  </h2>

                  {errors.general && (
                    <div
                      className={`mb-4 ${
                        errors.general.includes("sent")
                          ? "bg-green-50 border-l-4 border-green-500"
                          : "bg-red-50 border-l-4 border-red-500"
                      } p-4 rounded`}
                    >
                      <p
                        className={`${
                          errors.general.includes("sent")
                            ? "text-green-700"
                            : "text-red-700"
                        } text-sm`}
                      >
                        {errors.general}
                      </p>
                    </div>
                  )}

                  {renderView()}
                </div>

                <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 flex justify-center">
                  <p className="text-sm text-gray-600">
                    Need help? Contact{" "}
                    <span className="text-primary font-medium">
                      support@company.com
                    </span>
                  </p>
                </div>
              </div>

              <div className="text-center mt-6">
                <p className="text-sm text-white drop-shadow">
                  {view === "login" ? (
                    <button
                      type="button"
                      onClick={() => switchView("signup")}
                      className="text-white hover:text-primary font-medium transition-colors flex items-center justify-center mx-auto"
                    >
                      Don't have an account?{" "}
                      <span className="underline ml-1">Sign up</span>
                    </button>
                  ) : view === "signup" ? (
                    <button
                      type="button"
                      onClick={() => switchView("login")}
                      className="text-white hover:text-primary font-medium transition-colors flex items-center justify-center mx-auto"
                    >
                      <ChevronLeft size={16} className="mr-1" />
                      Already have an account?{" "}
                      <span className="underline ml-1">Log in</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchView("login")}
                      className="text-white hover:text-primary font-medium transition-colors flex items-center justify-center mx-auto"
                    >
                      <ChevronLeft size={16} className="mr-1" />
                      Back to login
                    </button>
                  )}
                </p>
              </div>
            </div>
          </>
        )}

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#363636",
              color: "#fff",
            },
            success: {
              duration: 5000,
              iconTheme: {
                primary: "#10B981",
                secondary: "#fff",
              },
            },
            error: {
              duration: 6000,
              iconTheme: {
                primary: "#EF4444",
                secondary: "#fff",
              },
            },
          }}
        />
      </div>
    </>
  );
};

export default Login;
