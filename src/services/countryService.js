import  api  from '../lib/api';

export const getCountryDrd = async () => {
  return await api.get('/location_db/countries');
};
