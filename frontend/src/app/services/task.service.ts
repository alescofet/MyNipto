import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { Injectable } from '@angular/core';
import { Task } from '../models/task.model';
import { environment } from '../../environments/environment';

export interface CreateTaskData {
  title: string;
  description?: string;
  points?: number;
  assignedTo?: string;
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high';
  tags?: string[];
  recurrenceRule?: string;
  emoji?: string;
  category?: 'gatos' | 'cocina' | 'limpieza' | 'basura' | 'ropa' | 'compras' | 'bano' | 'dormitorio' | 'salon' | 'mantenimiento' | 'jardin' | 'coche' | 'suelos';
  room?: string;
  automation?: {
    enabled: boolean;
    interval?: 'daily' | 'weekly' | 'monthly';
    intervalValue?: number;
  };
  scheduledDate?: string;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  points?: number;
  assignedTo?: string;
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high';
  tags?: string[];
  recurrenceRule?: string;
  status?: 'pending' | 'completed';
}

export interface RescheduleTaskData {
  newDate: string;
}

export interface TaskFilters {
  assignedTo?: string;
  room?: string;
  emoji?: string;
  isCompleted?: boolean;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  totalPoints: number;
  completedPoints: number;
  byRoom: { [room: string]: number };
  byEmoji: { [emoji: string]: number };
  byUser: { [userId: string]: { username: string; completed: number; points: number } };
}

export interface RegisterableTask {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  description?: string;
  emoji?: string;
  points?: number;
  category?: 'gatos' | 'cocina' | 'limpieza' | 'basura' | 'ropa' | string;
  tags?: string[];
  room?: string;
  completed?: boolean;
  status?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly API_URL = environment.apiUrl;

  constructor(private http: HttpClient) {}

  /**
   * Get tasks for a household with optional filters
   */
  getTasks(householdId: string, filters?: TaskFilters): Observable<{ success: boolean; data: Task[]; pagination?: any }> {
    let params = new HttpParams();

    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof TaskFilters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<any>(
      `${this.API_URL}/households/${householdId}/tasks`,
      { params }
    ).pipe(
      map((resp: any): { success: boolean; data: Task[]; pagination?: any } => {
        if (Array.isArray(resp)) {
          return { success: true, data: resp as Task[] };
        }
        if (resp?.data && Array.isArray(resp.data)) {
          return { success: !!resp.success || true, data: resp.data as Task[], pagination: resp.pagination };
        }
        if (resp?.data?.tasks && Array.isArray(resp.data.tasks)) {
          return { success: !!resp.success || true, data: resp.data.tasks as Task[], pagination: resp.pagination };
        }
        return { success: !!resp?.success, data: [] };
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Get specific task by ID
   */
  getTask(taskId: string): Observable<{ success: boolean; data: Task }> {
    return this.http.get<{ success: boolean; data: Task }>(`${this.API_URL}/tasks/${taskId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Create new task
   */
  createTask(householdId: string, taskData: CreateTaskData): Observable<{ success: boolean; data: Task }> {
    return this.http.post<{ success: boolean; data: Task }>(
      `${this.API_URL}/households/${householdId}/tasks`,
      taskData
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Update task
   */
  updateTask(householdId: string, taskId: string, taskData: UpdateTaskData): Observable<{ success: boolean; data: Task }> {
    return this.http.put<{ success: boolean; data: Task }>(`${this.API_URL}/households/${householdId}/tasks/${taskId}`, taskData)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Delete task
   */
  deleteTask(householdId: string, taskId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.API_URL}/households/${householdId}/tasks/${taskId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get tasks for calendar view
   */
  getTasksForCalendar(householdId: string, startDate: string, endDate: string): Observable<{ success: boolean; data: Task[] }> {
    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', endDate);

    return this.http.get<any>(
      `${this.API_URL}/households/${householdId}/tasks/calendar`,
      { params }
    ).pipe(
      map((resp: any) => ({ success: !!resp?.success, data: (resp?.data?.calendarTasks || []) as Task[] })),
      catchError(this.handleError)
    );
  }

  getRegisterableTasks(
    householdId: string,
    performedByUserId: string,
    date: string
  ): Observable<{ success: boolean; data: RegisterableTask[] }> {
    const params = new HttpParams()
      .set('performedByUserId', performedByUserId)
      .set('date', date);

    return this.http.get<any>(
      `${this.API_URL}/households/${householdId}/tasks/registerable`,
      { params }
    ).pipe(
      map((resp: any) => {
        const data = resp?.data;
        if (Array.isArray(data)) {
          return { success: !!resp?.success || true, data: data as RegisterableTask[] };
        }
        if (Array.isArray(data?.tasks)) {
          return { success: !!resp?.success || true, data: data.tasks as RegisterableTask[] };
        }
        if (Array.isArray(resp?.tasks)) {
          return { success: !!resp?.success || true, data: resp.tasks as RegisterableTask[] };
        }
        return { success: !!resp?.success, data: [] as RegisterableTask[] };
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Reschedule task to new date
   */
  rescheduleTask(taskId: string, rescheduleData: RescheduleTaskData): Observable<{ success: boolean; data: Task }> {
    return this.http.put<{ success: boolean; data: Task }>(
      `${this.API_URL}/tasks/${taskId}/reschedule`,
      rescheduleData
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get task statistics for household
   */
  getTaskStats(householdId: string, startDate?: string, endDate?: string): Observable<{ success: boolean; data: TaskStats }> {
    let params = new HttpParams();

    if (startDate) {
      params = params.set('startDate', startDate);
    }
    if (endDate) {
      params = params.set('endDate', endDate);
    }

    return this.http.get<{ success: boolean; data: TaskStats }>(
      `${this.API_URL}/households/${householdId}/tasks/stats`,
      { params }
    ).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get unique rooms from household tasks
   */
  getRooms(householdId: string): Observable<string[]> {
    return this.getTasks(householdId).pipe(
      catchError(this.handleError)
    ).pipe(
      catchError(() => []),
      // Extract unique rooms from tasks
      map((response: any) => {
        if (response.success && response.data) {
          const rooms = response.data
            .map((task: Task) => task.room)
            .filter((room: string) => room && room.trim() !== '')
            .filter((room: string, index: number, array: string[]) => array.indexOf(room) === index)
            .sort();
          return rooms;
        }
        return [];
      })
    );
  }

  /**
   * Get unique emojis from household tasks
   */
  getEmojis(householdId: string): Observable<string[]> {
    return this.getTasks(householdId).pipe(
      catchError(this.handleError)
    ).pipe(
      catchError(() => []),
      // Extract unique emojis from tasks
      map((response: any) => {
        if (response.success && response.data) {
          const emojis = response.data
            .map((task: Task) => task.emoji)
            .filter((emoji: string) => emoji && emoji.trim() !== '')
            .filter((emoji: string, index: number, array: string[]) => array.indexOf(emoji) === index)
            .sort();
          return emojis;
        }
        return [];
      })
    );
  }

  /**
   * Accept household invite
   */
  acceptInvite(inviteId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.API_URL}/invites/${inviteId}/accept`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Reject household invite
   */
  rejectInvite(inviteId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.API_URL}/invites/${inviteId}/reject`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Remove member from household
   */
  removeMember(householdId: string, memberId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.API_URL}/households/${householdId}/members/${memberId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Approve household invite
   */
  approveInvite(inviteId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.API_URL}/invites/${inviteId}/approve`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Generate new invite code for household
   */
  generateInviteCode(householdId: string): Observable<{ success: boolean; data: { inviteCode?: string; code?: string; inviteId?: string; status?: string; expiresAt?: string } }> {
    return this.http.post<{ success: boolean; data: { inviteCode?: string; code?: string; inviteId?: string; status?: string; expiresAt?: string } }>(`${this.API_URL}/households/${householdId}/invite`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get household settings
   */
  getHouseholdSettings(householdId: string): Observable<{ success: boolean; data: any }> {
    return this.http.get<{ success: boolean; data: any }>(`${this.API_URL}/households/${householdId}/settings`).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) {
          return this.http.get<{ success: boolean; data: any }>(`${this.API_URL}/households/${householdId}`);
        }
        return this.handleError(error);
      })
    );
  }

  /**
   * Update household settings
   */
  updateHouseholdSettings(householdId: string, settingsData: any): Observable<{ success: boolean; data: any }> {
    return this.http.put<{ success: boolean; data: any }>(`${this.API_URL}/households/${householdId}/settings`, settingsData).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) {
          return this.http.put<{ success: boolean; data: any }>(`${this.API_URL}/households/${householdId}`, settingsData);
        }
        return this.handleError(error);
      })
    );
  }

  /**
   * Get pending invites for household
   */
  getPendingInvites(householdId: string): Observable<{ success: boolean; data: any[] }> {
    return this.http.get<{ success: boolean; data: any[] }>(`${this.API_URL}/households/${householdId}/invites/pending`)
      .pipe(
        catchError(() => of({ success: true, data: [] }))
      );
  }

  /**
   * Resend household invite
   */
  resendInvite(inviteId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.API_URL}/invites/${inviteId}/resend`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Cancel household invite
   */
  cancelInvite(inviteId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.API_URL}/invites/${inviteId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Check if task can be completed (not in previous weeks)
   */
  canCompleteTask(task: Task): boolean {
    if (!task.scheduledDate) {
      return true; // Tasks without scheduled date can always be completed
    }

    const taskDate = new Date(task.scheduledDate);
    const currentDate = new Date();

    // Get start of current week (Monday)
    const currentWeekStart = new Date(currentDate);
    currentWeekStart.setDate(currentDate.getDate() - currentDate.getDay() + 1);
    currentWeekStart.setHours(0, 0, 0, 0);

    // Get start of task week (Monday)
    const taskWeekStart = new Date(taskDate);
    taskWeekStart.setDate(taskDate.getDate() - taskDate.getDay() + 1);
    taskWeekStart.setHours(0, 0, 0, 0);

    // Can complete if task is in current week or future weeks
    return taskWeekStart.getTime() >= currentWeekStart.getTime();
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

    console.error('Task Service Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
