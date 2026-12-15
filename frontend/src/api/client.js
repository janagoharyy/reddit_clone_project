import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

//attach the login token to every request (this is what makes requireAuth work)
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    //rate limit: show the server's message
    if (status === 429) alert(err.response.data?.message || 'Too many requests, slow down.');
    //expired / invalid token on a protected request: log out
    if (status === 401 && localStorage.getItem('token') && !err.config?.url?.includes('/auth')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

//turns an axios error into a readable message
export const errMsg = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong';

export default client;
