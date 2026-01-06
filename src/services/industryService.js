import  api  from '../lib/api';

export const getIndustryDrd = async () => {
  return await api.post('/industry/getAll');
};
