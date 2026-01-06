import api from "../lib/api";

export const getMerchants = async (data = {}) => {
  return await api.get("/switch_merchants/list/switchMerchants", data);
};
