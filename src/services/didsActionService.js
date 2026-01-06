import  api  from '../lib/api';
export const getDidsActions = async () => {
  return await api.get("/call_center/did/all_actions");
};


