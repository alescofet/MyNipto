import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface TaskCompletion {
  _id: string;
  task: {
    _id: string;
    title: string;
    emoji: string;
    room?: string;
    points: number;
  };
  user: {
    _id: string;
    username: string;
    email: string;
  };
  household: string;
  completedAt: string;
  pointsEarned: number;
  week: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompleteTaskData {
  taskId: string;
  notes?: string;
}

export interface UpdateCompletionData {
  notes?: string;
}

export interface UserPoints {
  userId: string;
  username: string;
  totalPoints: number;
  weeklyPoints: number;
  completions: number;
}

export interface WeeklyCompletions {
  week: string;
  completions: TaskCompletion[];
  totalPoints: number;
  userStats: {
    [userId: string]: {
      username: string;
      points: number;
      completions: number;
    };
  };
}

@Injectable({
  providedIn: 'root'
})
export class CompletionService {
  private readonly API_URL = environment.apiUrl + '/api';

  constructor(private http: HttpClient) {}

  /**
   * Get completions for a household with optional filters
   */
  getCompletions(
    householdId: string,
    filters?: {
      userId?: string;
      week?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    }
  ): Observable<{ success: boolean; data: TaskCompletion[]; pagination?: any }> {
    let params = new HttpParams();
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof typeof filters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<{ success: boolean; data: TaskCompletion[]; pagination?: any }>(
      `${this.API_URL}/households/${householdId}/completions`,
      { params }
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get specific completion by ID
   */
  getCompletion(completionId: string): Observable<{ success: boolean; data: TaskCompletion }> {
    return this.http.get<{ success: boolean; data: TaskCompletion }>(`${this.API_URL}/completions/${completionId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Complete a task
   */
  completeTask(householdId: string, completionData: CompleteTaskData): Observable<{ success: boolean; data: TaskCompletion }> {
    return this.http.post<{ success: boolean; data: TaskCompletion }>(
      `${this.API_URL}/households/${householdId}/completions`,
      completionData
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Update completion
   */
  updateCompletion(completionId: string, completionData: UpdateCompletionData): Observable<{ success: boolean; data: TaskCompletion }> {
    return this.http.put<{ success: boolean; data: TaskCompletion }>(`${this.API_URL}/completions/${completionId}`, completionData)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Delete completion
   */
  deleteCompletion(completionId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.API_URL}/completions/${completionId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get completions by week
   */
  getCompletionsByWeek(householdId: string, week: string): Observable<{ success: boolean; data: WeeklyCompletions }> {
    const params = new HttpParams().set('week', week);

    return this.http.get<{ success: boolean; data: WeeklyCompletions }>(
      `${this.API_URL}/households/${householdId}/completions/week`,
      { params }
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get user points for household
   */
  getUserPoints(
    householdId: string,
    filters?: {
      userId?: string;
      week?: string;
      startDate?: string;
      endDate?: string;
    }
  ): Observable<{ success: boolean; data: UserPoints[] }> {
    let params = new HttpParams();
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof typeof filters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<{ success: boolean; data: UserPoints[] }>(
      `${this.API_URL}/households/${householdId}/completions/points`,
      { params }
    ).pipe(
      catchError(this.handleError)
    );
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
   * Check if completion can be modified (not in previous weeks)
   */
  canModifyCompletion(completion: TaskCompletion): boolean {
    const currentWeek = this.getCurrentWeek();
    return completion.week >= currentWeek;
  }

  /**
   * Get start and end dates for a week string
   */
  getWeekDates(weekString: string): { startDate: Date; endDate: Date } {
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
    endDate.setHours(23, 59, 59, 999);
    
    return { startDate, endDate };
  }

  /**
   * Format week string for display
   */
  formatWeekForDisplay(weekString: string): string {
    const { startDate, endDate } = this.getWeekDates(weekString);
    const options: Intl.DateTimeFormatOptions = { 
      month: 'short', 
      day: 'numeric' 
    };
    
    const startFormatted = startDate.toLocaleDateString('en-US', options);
    const endFormatted = endDate.toLocaleDateString('en-US', options);
    
    return `${startFormatted} - ${endFormatted}`;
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

    console.error('Completion Service Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}