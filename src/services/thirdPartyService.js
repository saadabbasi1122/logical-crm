import api from "../lib/api";

// Create third party integration
export const createThirdParty = async (data) => {
  return await api.post("/third_party_system", data);
};

// Get all third party integrations
export const getThirdParties = async (params = {}) => {
  return await api.get("/third_party_system", {
    params: {
      page: params.page || 1,
      limit: params.limit || 25,
      ...params,
    },
  });
};

// Get single third party integration
export const getThirdPartyById = async (id) => {
  return await api.get(`/third_party_system/${id}`);
};

// Update third party integration
export const updateThirdParty = async (id, data) => {
  return await api.put(`/third_party_system/${id}`, data);
};

// Delete third party integration
export const deleteThirdParty = async (id) => {
  return await api.delete(`/third_party_system/${id}`);
};

