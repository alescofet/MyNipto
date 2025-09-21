import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

import { Injectable } from '@angular/core';
import { catchError } from 'rxjs/operators';

export interface Reward {
  _id: string;
  title: string;
  description?: string;
  emoji: string;
  household: string;
  triggeredBy: {
    _id: string;
    username: string;
    email: string;
  };
  awardedTo: {
    _id: string;
    username: string;
    email: string;
  };
  week: string;
  pointDifference: number;
  isAutomatic: boolean;
  isClaimed: boolean;
  claimedAt?: string;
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

@Injectable({
  providedIn: 'root'
})
export class RewardService {
  private readonly API_URL = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  /**
   * Get rewards for a household with optional filters
   */
  getRewards(
    householdId: string,
    filters?: {
      awardedTo?: string;
      week?: string;
      isClaimed?: boolean;
      isAutomatic?: boolean;
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    }
  ): Observable<{ success: boolean; data: Reward[]; pagination?: any }> {
    let params = new HttpParams();

    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof typeof filters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<{ success: boolean; data: Reward[]; pagination?: any }>(
      `${this.API_URL}/households/${householdId}/rewards`,
      { params }
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get specific reward by ID
   */
  getReward(rewardId: string): Observable<{ success: boolean; data: Reward }> {
    return this.http.get<{ success: boolean; data: Reward }>(`${this.API_URL}/rewards/${rewardId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Create new manual reward
   */
  createReward(householdId: string, rewardData: CreateRewardData): Observable<{ success: boolean; data: Reward }> {
    return this.http.post<{ success: boolean; data: Reward }>(
      `${this.API_URL}/households/${householdId}/rewards`,
      rewardData
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Claim a reward
   */
  claimReward(rewardId: string): Observable<{ success: boolean; data: Reward }> {
    return this.http.put<{ success: boolean; data: Reward }>(`${this.API_URL}/rewards/${rewardId}/claim`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Update reward (only manual rewards can be updated)
   */
  updateReward(rewardId: string, rewardData: UpdateRewardData): Observable<{ success: boolean; data: Reward }> {
    return this.http.put<{ success: boolean; data: Reward }>(`${this.API_URL}/rewards/${rewardId}`, rewardData)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Delete reward (only manual rewards can be deleted)
   */
  deleteReward(rewardId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.API_URL}/rewards/${rewardId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get reward statistics for household
   */
  getRewardStats(
    householdId: string,
    filters?: {
      startDate?: string;
      endDate?: string;
      userId?: string;
    }
  ): Observable<{ success: boolean; data: RewardStats }> {
    let params = new HttpParams();

    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof typeof filters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<{ success: boolean; data: RewardStats }>(
      `${this.API_URL}/households/${householdId}/rewards/stats`,
      { params }
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Check for weekly rewards (triggers automatic reward creation)
   */
  checkWeeklyRewards(householdId: string, week?: string): Observable<{ success: boolean; data: { rewardsCreated: Reward[] } }> {
    let params = new HttpParams();

    if (week) {
      params = params.set('week', week);
    }

    return this.http.post<{ success: boolean; data: { rewardsCreated: Reward[] } }>(
      `${this.API_URL}/households/${householdId}/rewards/check-weekly`,
      {},
      { params }
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get unclaimed rewards for current user
   */
  getUnclaimedRewards(householdId: string, userId: string): Observable<{ success: boolean; data: Reward[] }> {
    const params = new HttpParams()
      .set('awardedTo', userId)
      .set('isClaimed', 'false');

    return this.getRewards(householdId, {
      awardedTo: userId,
      isClaimed: false
    });
  }

  /**
   * Get current week string in YYYY-WW format
   */
  getCurrentWeek(): string {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const days = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    return `${now.getFullYear()}-${weekNumber.toString().padStart(2, '0')}`;
  }

  /**
   * Get week string for a specific date
   */
  getWeekString(date: Date): string {
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    return `${date.getFullYear()}-${weekNumber.toString().padStart(2, '0')}`;
  }

  /**
   * Format week string for display
   */
  formatWeekForDisplay(weekString: string): string {
    const [year, week] = weekString.split('-').map(Number);

    // Get first day of year
    const firstDayOfYear = new Date(year, 0, 1);

    // Calculate the start of the specified week (Monday)
    const daysToAdd = (week - 1) * 7 - firstDayOfYear.getDay() + 1;
    const startDate = new Date(firstDayOfYear);
    startDate.setDate(firstDayOfYear.getDate() + daysToAdd);

    // Calculate end of week (Sunday)
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);

    const options: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric'
    };

    const startFormatted = startDate.toLocaleDateString('en-US', options);
    const endFormatted = endDate.toLocaleDateString('en-US', options);

    return `${startFormatted} - ${endFormatted}`;
  }

  /**
   * Check if reward can be modified (only manual rewards)
   */
  canModifyReward(reward: Reward): boolean {
    return !reward.isAutomatic;
  }

  /**
   * Get reward type display text
   */
  getRewardTypeText(reward: Reward): string {
    return reward.isAutomatic ? 'Automática' : 'Manual';
  }

  /**
   * Get reward status display text
   */
  getRewardStatusText(reward: Reward): string {
    return reward.isClaimed ? 'Reclamada' : 'Sin reclamar';
  }

  /**
   * Manejar errores HTTP
   */
  private handleError = (error: HttpErrorResponse): Observable<never> => {
    let errorMessage = 'Ocurrió un error desconocido';

    if (error.error instanceof ErrorEvent) {
      // Error del lado del cliente
      errorMessage = error.error.message;
    } else {
      // Error del lado del servidor
      if (error.error && error.error.error && error.error.error.message) {
        errorMessage = error.error.error.message;
      } else if (error.error && error.error.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Error del servidor: ${error.status} ${error.statusText}`;
      }
    }

    console.error('Reward Service Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
