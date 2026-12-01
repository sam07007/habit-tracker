import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://habit-tracker-backend-yvp3.onrender.com/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

export function getErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong';
}

export default api;
