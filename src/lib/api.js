import axios from "axios";

// Helper to get the custom origin header value
// Only use env variable or baseURL, not from localStorage
const getCustomOrigin = () => {
  try {
    // Use env variable if available
    if (import.meta.env.VITE_ORIGIN) {
      return import.meta.env.VITE_ORIGIN;
    }

    // Fall back to baseURL origin
    const baseApiUrl = import.meta.env.VITE_PUBLIC_API;
    if (baseApiUrl) {
      try {
        const url = new URL(baseApiUrl);
        return url.origin;
      } catch {
        // If baseApiUrl is not a valid URL, return empty string
        return "";
      }
    }

    return "";
  } catch {
    return "";
  }
};

// Base API URL
const baseApiUrl = import.meta.env.VITE_PUBLIC_API;
const apiBaseURL = baseApiUrl.endsWith("/api")
  ? baseApiUrl
  : `${baseApiUrl}/api`;

// Create axios instance
const api = axios.create({
  baseURL: apiBaseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "Cache-Control": "no-cache",
  },
});

// Request interceptor to attach tokens and custom headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    config.headers["Custom-Origin"] = getCustomOrigin();
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to refresh token on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const refreshToken = localStorage.getItem("refreshToken");

    // If 401 and not retried yet
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      refreshToken
    ) {
      originalRequest._retry = true;

      try {
        // Use base URL without `/api` for token refresh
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
              "Custom-Origin": getCustomOrigin(),
            },
            withCredentials: true,
          }
        );

        const newAccessToken = refreshResponse.data.data.accessToken;
        localStorage.setItem("accessToken", newAccessToken);

        // Update the header and retry original request
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        if ([401, 404].includes(refreshError?.response?.status)) {
          logout(); // Clear storage and reload
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Logout function to clear session
function logout() {
  localStorage.clear();
  window.location.reload();
}

export default api;
