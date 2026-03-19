import { BehaviorSubject, Observable, from, of } from 'rxjs';
import { Session, SupabaseClient, User as SupabaseUser, createClient } from '@supabase/supabase-js';
import { catchError, map, switchMap, tap } from 'rxjs/operators';

import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '../models/user.model';
import { environment } from '../../environments/environment';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string; // Used as metadata
  username: string; // Used as metadata
  email: string;
  password: string;
  confirmPassword?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private supabase: SupabaseClient;

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private isLoadingSubject = new BehaviorSubject<boolean>(true);
  public isLoading$ = this.isLoadingSubject.asObservable();

  constructor(
    private router: Router,
    private http: HttpClient
  ) {
    this.supabase = createClient(environment.supabase.url, environment.supabase.key, {
      global: {
        headers: {
          'X-Supabase-Project': 'mynipto'
        }
      }
    });
    this.initializeAuthState();
  }

  // Public alias for initialization
  initializeAuth(): void {
    this.initializeAuthState();
  }

  private initializeAuthState(): void {
    // Check initial session
    this.supabase.auth.getSession().then(({ data: { session } }) => {
      this.handleSession(session);
      this.isLoadingSubject.next(false);
    });

    // Listen for changes
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.handleSession(session);
    });
  }

  private handleSession(session: Session | null): void {
    if (session?.user) {
      // Map Supabase user to our App User model
      const user: User = {
        _id: session.user.id,
        email: session.user.email || '',
        username: session.user.user_metadata['username'] || session.user.email?.split('@')[0],
        name: session.user.user_metadata['name'] || '',
        avatar: session.user.user_metadata['avatar_url'],
        totalPoints: 0,
        households: []
      };

      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);
    } else {
      this.currentUserSubject.next(null);
      this.isAuthenticatedSubject.next(false);
    }
  }

  getToken(): string | null {
    // Return null here as we prefer async getSessionToken
    return null;
  }

  async getSessionToken(): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    return data.session?.access_token || null;
  }

  login(credentials: LoginCredentials): Observable<any> {
    return from(this.supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password
    })).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return { success: true, data };
      })
    );
  }

  register(credentials: RegisterCredentials): Observable<any> {
    return from(this.supabase.auth.signUp({
      email: credentials.email,
      password: credentials.password,
      options: {
        data: {
          username: credentials.username,
          name: credentials.name
        }
      }
    })).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return { success: true, data };
      })
    );
  }

  loginWithOAuth(provider: 'google' | 'github' | 'facebook'): Promise<any> {
    const redirectTo = `${window.location.origin}`;

    return this.supabase.auth.signInWithOAuth({
      provider: provider,
      options: {
        redirectTo
      }
    });
  }

  logout(): Observable<any> {
    return from(this.supabase.auth.signOut()).pipe(
      tap(() => {
        this.router.navigate(['/login']);
      })
    );
  }

  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  async refreshUser(): Promise<void> {
    const { data: { session } } = await this.supabase.auth.getSession();
    this.handleSession(session);
  }

  refreshToken(): Observable<any> {
    return of({ success: true });
  }

  // Compatibility methods
  getCurrentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  getCurrentUser(): Observable<User | null> {
    return this.currentUser$;
  }

  getUserProfile(): Observable<User | null> {
    return this.currentUser$;
  }

  updateProfile(data: any): Observable<any> {
    return from(this.supabase.auth.updateUser({
      data: data
    })).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return { success: true, data };
      })
    );
  }

  changePassword(oldPassword: string, newPassword: string): Observable<any> {
    return from(this.supabase.auth.updateUser({
      password: newPassword
    })).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return { success: true, data };
      })
    );
  }

  leaveHousehold(): Observable<any> {
    // Placeholder - should be handled by HouseholdService
    // Assuming external API endpoint exists or we should fail gracefully
    console.warn('leaveHousehold called in AuthService - this should be moved to HouseholdService');
    return of({ success: false, message: 'Please use Household Settings to leave household' });
  }

  deleteAccount(): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/users/me`).pipe(
      tap(() => {
        this.logout();
      })
    );
  }
}
