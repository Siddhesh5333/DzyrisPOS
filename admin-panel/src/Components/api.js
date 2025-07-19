import axios from 'axios';
// export const  baseURL = 'http://localhost:4100/api'
export const  baseURL = 'https://dev.digitalexamregistration.com/api'

const api = axios.create({
  baseURL // Base URL for the backend
});

// Export for use in components
export default api;
