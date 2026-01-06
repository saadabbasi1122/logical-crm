import api from "../lib/api";

export const usersAdvSearchDrd = async (data) => {
  return await api.post("/administration/user/drd_advanced_search", data);
};
