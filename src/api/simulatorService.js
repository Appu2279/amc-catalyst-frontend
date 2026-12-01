import axiosInstance from '../lib/axiosInstance';

// The whole simulator page (about 4 MB, gzipped in transit). Served only to
// plans with the clinical_simulator section; the browser revalidates it by ETag.
export const getSimulatorPage = () =>
  axiosInstance.get('/simulator/page', { responseType: 'text', timeout: 120000 });

export const simulatorApiBase = () => String(axiosInstance.defaults.baseURL).replace(/\/+$/, '');
