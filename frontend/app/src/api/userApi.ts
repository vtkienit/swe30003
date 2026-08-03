import { apiRequest } from "./apiClient";

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  branchId: number | null;
  branchName: string | null;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type LoginResponse = {
  token: string;
  user: User;
};

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

export type RegisterResponse = {
  id: number;
  name: string;
  email: string;
  role: string;
  branchId: number | null;
  branchName: string | null;
};

// Authenticate one user account
export function loginUser(input: LoginInput) {
  return apiRequest<LoginResponse>("/api/users/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// Register one new customer account
export function registerUser(input: RegisterInput) {
  return apiRequest<RegisterResponse>("/api/users/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
