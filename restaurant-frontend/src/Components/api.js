import axios from 'axios';
export const  baseURL = 'https://frozen.dzyris.in/api'

const api = axios.create({
  baseURL // Base URL for the backend
});

// Export for use in components
export default api;
