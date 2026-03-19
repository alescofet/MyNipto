export interface Reward {
  _id: string;
  title: string;
  description?: string;
  household: string | { _id: string; name?: string };
  winner: { _id: string; username?: string; avatar?: string };
  loser: { _id: string; username?: string; avatar?: string };
  pointDifference: number;
  period: { week: number; year: number };
  status: 'pending' | 'accepted' | 'completed' | 'declined';
  type?: 'automatic' | 'manual' | 'bonus';
  rewardDetails?: { category?: string; customReward?: string; dueDate?: string };
  createdAt: string;
  updatedAt: string;
}

export interface CreateRewardData {
  title: string;
  description?: string;
  emoji: string;
  awardedTo: string;
}

export interface UpdateRewardData {
  title?: string;
  description?: string;
  emoji?: string;
  status?: 'pending' | 'accepted' | 'completed' | 'declined';
  rewardDetails?: { category?: string; customReward?: string; dueDate?: string };
}

export interface RewardStats {
  total: number;
  claimed: number;
  unclaimed: number;
  automatic: number;
  manual: number;
  byUser: {
    [userId: string]: {
      username: string;
      total: number;
      claimed: number;
      unclaimed: number;
    };
  };
  byWeek: {
    [week: string]: {
      total: number;
      claimed: number;
      pointDifference: number;
    };
  };
}
