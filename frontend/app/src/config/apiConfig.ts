// Use the deployed URL when provided, otherwise use local backend
const configuredApiUrl = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const API_BASE_URL = configuredApiUrl.replace(/\/$/, "");
