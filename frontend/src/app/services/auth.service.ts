import { ApiResponse, AuthResponse, User } from '../models/user.model';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, tap } from 'rxjs/operators';

import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface JoinHouseholdData {
  inviteCode: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly API_URL = 'http://localhost:3000/api';
  private readonly TOKEN_KEY = 'mynipto_token';
  private readonly USER_KEY = 'mynipto_user';

  private currentUserSubject!: BehaviorSubject<User | null>;
  public currentUser$!: Observable<User | null>;

  private isAuthenticatedSubject!: BehaviorSubject<boolean>;
  public isAuthenticated$!: Observable<boolean>;

  private isLoadingSubject = new BehaviorSubject<boolean>(false);
  public isLoading$ = this.isLoadingSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    // Initialize authentication state properly
    this.initializeAuthState();
  }

  /**
   * Initialize authentication state with proper token validation
   */
  private initializeAuthState(): void {
    const hasValidToken = this.hasValidToken();
    const user = hasValidToken ? this.getUserFromStorage() : null;

    this.currentUserSubject = new BehaviorSubject<User | null>(user);
    this.currentUser$ = this.currentUserSubject.asObservable();

    this.isAuthenticatedSubject = new BehaviorSubject<boolean>(hasValidToken);
    this.isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

    // If token is invalid, clear any stored data
    if (!hasValidToken) {
      this.clearStorageOnly();
    }
  }

  /**
   * Login user with email and password
   */
  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/auth/login`, credentials)
      .pipe(
        tap(response => {
          if (response.success) {
            if (response.token) {
              this.setSession(response.token, response.data.user);
            }
          }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Register new user
   */
  register(credentials: RegisterCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/auth/register`, credentials)
      .pipe(
        tap(response => {
          if (response.success && response.token) {
            this.setSession(response.token, response.data.user);
          }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Join household with invite code
   */
  joinHousehold(data: JoinHouseholdData): Observable<any> {
    return this.http.post(`${this.API_URL}/auth/join-household`, data)
      .pipe(
        tap(response => {
          // Update current user data after joining household
          this.getCurrentUser().subscribe();
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Get current user data from server
   */
  getCurrentUser(): Observable<ApiResponse<{ user: User }>> {
    return this.http.get<ApiResponse<{ user: User }>>(`${this.API_URL}/auth/me`)
      .pipe(
        tap(response => {
          if (response.success) {
            this.updateUser(response.data.user);
          }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Update user details
   */
  updateUserDetails(userData: Partial<User>): Observable<ApiResponse<{ user: User }>> {
    return this.http.put<ApiResponse<{ user: User }>>(`${this.API_URL}/auth/updatedetails`, userData)
      .pipe(
        tap(response => {
          if (response.success) {
            this.updateUser(response.data.user);
          }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Get user profile
   */
  getUserProfile(): Observable<any> {
    return this.http.get<any>(`${this.API_URL}/auth/profile`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Update user profile
   */
  updateProfile(profileData: any): Observable<any> {
    return this.http.put<any>(`${this.API_URL}/auth/profile`, profileData)
      .pipe(
        tap((response: any) => {
          if (response.success && response.data.user) {
            this.updateUser(response.data.user);
          }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Change user password
   */
  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.http.put(`${this.API_URL}/auth/updatepassword`, {
      currentPassword,
      newPassword
    })
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Leave household
   */
  leaveHousehold(): Observable<any> {
    return this.http.post(`${this.API_URL}/auth/leave-household`, {})
      .pipe(
        tap(() => {
          // Update current user data after leaving household
          this.getCurrentUser().subscribe();
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Delete user account
   */
  deleteAccount(): Observable<any> {
    return this.http.delete(`${this.API_URL}/auth/account`)
      .pipe(
        tap(() => {
          this.clearSession();
          this.router.navigate(['/login']);
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Logout user
   */
  logout(): Observable<any> {
    return this.http.post(`${this.API_URL}/auth/logout`, {})
      .pipe(
        tap(() => {
          this.clearSession();
          this.router.navigate(['/login']);
        }),
        catchError((error) => {
          // Even if logout fails on server, clear local session
          this.clearSession();
          this.router.navigate(['/login']);
          return throwError(error);
        })
      );
  }

  /**
   * Get stored JWT token
   */
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  /**
   * Get current user value
   */
  getCurrentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  /**
   * Initialize authentication state
   */
  initializeAuth(): void {
    const token = this.getToken();
    if (token && this.hasValidToken()) {
      this.getCurrentUser().subscribe({
        next: () => {
          // User data updated successfully
        },
        error: () => {
          // If getting user fails, clear session
          this.clearSession();
        }
      });
    }
  }

  /**
   * Check if user is member of specific household
   */
  isMemberOfHousehold(householdId: string): boolean {
    const user = this.getCurrentUserValue();
    return user ? user.households.includes(householdId) : false;
  }

  /**
   * Set authentication session
   */
  private setSession(token: string, user: User): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.isAuthenticatedSubject.next(true);
  }

  /**
   * Clear authentication session
   */
  private clearSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
  }

  /**
   * Clear only localStorage without updating subjects (used during initialization)
   */
  private clearStorageOnly(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  /**
   * Update user data in storage and subject
   */
  private updateUser(user: User): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  /**
   * Get user from local storage
   */
  private getUserFromStorage(): User | null {
    const userStr = localStorage.getItem(this.USER_KEY);
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (error) {
        console.error('Error parsing user from storage:', error);
        localStorage.removeItem(this.USER_KEY);
      }
    }
    return null;
  }

  /**
   * Check if there's a valid token in storage
   */
  private hasValidToken(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    try {
      // Basic JWT token validation (check if it's not expired)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Math.floor(Date.now() / 1000);
      return payload.exp > currentTime;
    } catch (error) {
      console.error('Error validating token:', error);
      return false;
    }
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
      if (error.status === 401) {
        // Unauthorized - clear session and redirect to login
        this.clearSession();
        this.router.navigate(['/login']);
        errorMessage = 'Sesión expirada. Por favor inicia sesión nuevamente.';
      } else if (error.error && error.error.error && error.error.error.message) {
        errorMessage = error.error.error.message;
      } else if (error.error && error.error.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Error del servidor: ${error.status} ${error.statusText}`;
      }
    }

    console.error('Auth Service Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
