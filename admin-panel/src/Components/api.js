import axios from 'axios';
export const  baseURL = 'https://frozen-admin.digitalexamregistration.com/api'

const api = axios.create({
  baseURL // Base URL for the backend
});

// Export for use in components
export default api;
