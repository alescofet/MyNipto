export interface Household {
  _id: string;
  name: string;
  description?: string;
  members: string[]; // Array of user IDs
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateHouseholdData {
  name: string;
  description?: string;
}

export interface UpdateHouseholdData {
  name?: string;
  description?: string;
}

export interface JoinHouseholdData {
  inviteCode: string;
}