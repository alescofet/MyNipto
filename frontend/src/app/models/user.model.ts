export interface Household {
  _id: string;
  name: string;
  members?: User[];
}

export interface User {
  _id: string;
  name: string;
  email: string;
  households: string[];
  household?: string | Household;
  currentHousehold?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  data: {
    user: User;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
}