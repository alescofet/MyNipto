export interface Household {
  _id: string;
  name: string;
  description?: string;
  owner: string;
  members: HouseholdMember[];
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdMember {
  user: {
    _id: string;
    username: string;
    email: string;
    avatar?: string;
  };
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
  points?: number; // Optional, sometimes returned
}

export interface CreateHouseholdData {
  name: string;
  description?: string;
}

export interface UpdateHouseholdData {
  name?: string;
  description?: string;
}

export interface UpdateMemberRoleData {
  role: 'admin' | 'member';
}
