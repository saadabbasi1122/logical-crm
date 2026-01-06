import api from "../lib/api";

export const getJobStatusDrd = async () => {
  return await api.get("/job_helpers/job_status/drd");
};
