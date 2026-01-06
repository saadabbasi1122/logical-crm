import api from "../lib/api";

export const getTagsDrd = async () => {
  return await api.get("/job_helpers/tag/drd");
};
