import api from "../lib/api";

export const getSettingsById = async () => {
  return await api.get("administration/settings/CALL_CENTER_CONFIG");
};
