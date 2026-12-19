import axios from 'axios';

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  withCredentials: true,
});

/**
 * Extract a user-friendly error message from an Axios error response.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response && error?.code === 'ERR_NETWORK') {
    return 'Cannot connect to server. Please ensure the backend is running on port 5000.';
  }
  return error?.response?.data?.message || error?.message || fallback;
}

/**
 * Build a full URL for an uploaded profile image stored on the backend.
 */
export function getImageUrl(filename) {
  if (!filename) return '';
  if (filename.startsWith('http://') || filename.startsWith('https://')) {
    return filename;
  }
  return `${API_ORIGIN}/uploads/${encodeURIComponent(filename)}`;
}

export default api;
