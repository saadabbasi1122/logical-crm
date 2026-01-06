import api from "../lib/api";

export const getSystemJobStatusDrd = async () => {
  return await api.get("/job_helpers/system_job_status/drd");
};
