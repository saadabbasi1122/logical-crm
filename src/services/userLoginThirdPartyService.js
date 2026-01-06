import api from "../lib/api";

// Create user login third party integration
export const createUserLoginThirdParty = async (data) => {
  return await api.post("/user_third_party_login_session", data);
};

// Get all user login third party login sessions
export const getUserLoginThirdParties = async (params = {}) => {
  return await api.get("/user_third_party_login_session", {
    params: {
      page: params.page || 1,
      limit: params.limit || 25,
      search: params.search || "",
      ...params,
    },
  });
};

// Get single user login third party integration
export const getUserLoginThirdPartyById = async (id) => {
  return await api.get(`/user_third_party_login_session/${id}`);
};

// Update user login third party integration
export const updateUserLoginThirdParty = async (id, data) => {
  return await api.put(`/user_third_party_login_session/${id}`, data);
};

// Delete user login third party integration
export const deleteUserLoginThirdParty = async (id) => {
  return await api.delete(`/user_third_party_login_session/${id}`);
};
