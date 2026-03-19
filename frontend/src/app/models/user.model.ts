import { Household } from './household.model';

export interface User {
  _id: string;
  name: string;
  email: string;
  username?: string;
  avatar?: string;
  households: Household[] | string[]; // Can be populated or just IDs
  currentHousehold?: string;
  totalPoints?: number;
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
