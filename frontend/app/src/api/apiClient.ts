// This file provides shared HTTP request helpers for every API module

import { API_BASE_URL } from "../config/apiConfig";

type ApiErrorResponse = {
  message?: string;
};

// Send a request to the configured backend
export async function apiRequest<T>(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  // Use an empty object when the backend returns no JSON body
  const data = (await response.json().catch(() => ({}))) as T &
    ApiErrorResponse;

  // Convert unsuccessful responses into errors for page handlers
  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

// Add the current JWT token to protected requests
export function authorizedRequest<T>(path: string, token: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);

  // Attach the JWT without replacing other request headers
  headers.set("Authorization", `Bearer ${token}`);

  return apiRequest<T>(path, {
    ...options,
    headers,
  });
}
