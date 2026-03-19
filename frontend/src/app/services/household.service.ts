import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { CreateHouseholdData, Household, HouseholdMember, UpdateHouseholdData, UpdateMemberRoleData } from '../models/household.model';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, map, tap } from 'rxjs/operators';

import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

// Export interfaces from model file for convenience
export { Household, HouseholdMember, CreateHouseholdData, UpdateHouseholdData, UpdateMemberRoleData };

@Injectable({
  providedIn: 'root'
})
export class HouseholdService {
  private readonly API_URL = environment.apiUrl;

  private activeHouseholdSubject = new BehaviorSubject<Household | null>(null);
  public activeHousehold$ = this.activeHouseholdSubject.asObservable();

  constructor(private http: HttpClient) {
    // Try to restore from localStorage if available
    const stored = localStorage.getItem('activeHousehold');
    if (stored) {
      try {
        this.activeHouseholdSubject.next(JSON.parse(stored));
      } catch (e) {
        localStorage.removeItem('activeHousehold');
      }
    }
  }

  /**
   * Set the active household
   */
  setActiveHousehold(household: Household | null): void {
    this.activeHouseholdSubject.next(household);
    if (household) {
      localStorage.setItem('activeHousehold', JSON.stringify(household));
    } else {
      localStorage.removeItem('activeHousehold');
    }
  }

  /**
   * Get current active household value
   */
  getActiveHouseholdValue(): Household | null {
    return this.activeHouseholdSubject.value;
  }

  /**
   * Get all households for current user
   */
  getHouseholds(): Observable<{ success: boolean; data: Household[] }> {
    return this.http.get<any>(`${this.API_URL}/households`).pipe(
      map((resp: any): { success: boolean; data: Household[] } =>
        Array.isArray(resp)
          ? ({ success: true, data: resp as Household[] })
          : ({ success: !!resp?.success, data: (resp?.data ?? []) as Household[] })
      ),
      tap((response: { success: boolean; data: Household[] }) => {
        if (response.success && response.data && response.data.length > 0) {
          const current = this.getActiveHouseholdValue();
          if (!current || !response.data.find((h: Household) => h._id === current._id)) {
            this.setActiveHousehold(response.data[0]);
          } else {
            const fresh = response.data.find((h: Household) => h._id === current._id);
            if (fresh) this.setActiveHousehold(fresh);
          }
        } else if (response.success && response.data && response.data.length === 0) {
          this.setActiveHousehold(null);
        }
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Get specific household by ID
   */
  getHousehold(householdId: string): Observable<{ success: boolean; data: Household }> {
    return this.http.get<{ success: boolean; data: Household }>(`${this.API_URL}/households/${householdId}`)
      .pipe(
        tap(response => {
            if (response.success && response.data) {
                // If this is the active household, update it
                const current = this.getActiveHouseholdValue();
                if (current && current._id === response.data._id) {
                    this.setActiveHousehold(response.data);
                }
            }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Create new household
   */
  createHousehold(householdData: CreateHouseholdData): Observable<{ success: boolean; data: Household }> {
    return this.http.post<{ success: boolean; data: Household }>(`${this.API_URL}/households`, householdData)
      .pipe(
        tap(response => {
            if (response.success && response.data) {
                this.setActiveHousehold(response.data);
            }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Update household
   */
  updateHousehold(householdId: string, householdData: UpdateHouseholdData): Observable<{ success: boolean; data: Household }> {
    return this.http.put<{ success: boolean; data: Household }>(`${this.API_URL}/households/${householdId}`, householdData)
      .pipe(
        tap(response => {
            if (response.success && response.data) {
                // Update active if matches
                const current = this.getActiveHouseholdValue();
                if (current && current._id === householdId) {
                    this.setActiveHousehold(response.data);
                }
            }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Delete household
   */
  deleteHousehold(householdId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.API_URL}/households/${householdId}`)
      .pipe(
        tap(response => {
            if (response.success) {
                const current = this.getActiveHouseholdValue();
                if (current && current._id === householdId) {
                    this.setActiveHousehold(null);
                    // Refresh list to pick a new one
                    this.getHouseholds().subscribe();
                }
            }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Get household members
   */
  getHouseholdMembers(householdId: string): Observable<{ success: boolean; data: HouseholdMember[] }> {
    return this.http.get<{ success: boolean; data: HouseholdMember[] }>(`${this.API_URL}/households/${householdId}/members`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Update member role
   */
  updateMemberRole(householdId: string, userId: string, roleData: UpdateMemberRoleData): Observable<{ success: boolean; data: Household }> {
    return this.http.put<{ success: boolean; data: Household }>(`${this.API_URL}/households/${householdId}/members/${userId}/role`, roleData)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Remove member from household
   */
  removeMember(householdId: string, userId: string): Observable<{ success: boolean; data: Household }> {
    return this.http.delete<{ success: boolean; data: Household }>(`${this.API_URL}/households/${householdId}/members/${userId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Generate new invite code
   */
  generateInviteCode(householdId: string): Observable<{ success: boolean; data: { inviteCode: string } }> {
    return this.http.post<{ success: boolean; data: { inviteCode: string } }>(`${this.API_URL}/households/${householdId}/invite`, {})
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Join a household via invite code
   */
  joinHousehold(code: string): Observable<{ success: boolean; householdId?: string; message?: string }> {
    return this.http.post<{ success: boolean; householdId?: string; message?: string }>(`${this.API_URL}/households/join`, { code })
      .pipe(
        tap(response => {
            if (response.success) {
                // Refresh list and it will set active
                this.getHouseholds().subscribe();
            }
        }),
        catchError(this.handleError)
      );
  }

  acceptInvite(inviteIdOrCode: string): Observable<{ success: boolean; householdId?: string; message?: string }> {
    return this.http.post<{ success: boolean; householdId?: string; message?: string }>(`${this.API_URL}/invites/${inviteIdOrCode}/accept`, {})
      .pipe(
        tap(response => {
          if (response.success) {
            this.getHouseholds().subscribe();
          }
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Check if current user is owner of household
   */
  isOwner(household: Household, userId: string): boolean {
    const owner: any = (household as any)?.owner;
    if (!owner || !userId) return false;
    if (typeof owner === 'string') return owner === userId;
    if (typeof owner === 'object') {
      return owner._id === userId || owner.id === userId || owner.userId === userId;
    }
    return false;
  }

  /**
   * Check if current user is admin or owner of household
   */
  isAdminOrOwner(household: Household, userId: string): boolean {
    if (this.isOwner(household, userId)) {
      return true;
    }
    const members: any[] = Array.isArray((household as any)?.members) ? (household as any).members : [];
    const member = members.find((m: any) => {
      const memberUserId = m?.user?._id || m?.userId || m?._id;
      return memberUserId === userId;
    });
    return member ? (member.role === 'admin' || member.role === 'owner') : false;
  }

  /**
   * Get user's role in household
   */
  getUserRole(household: Household, userId: string): 'owner' | 'admin' | 'member' | null {
    if (this.isOwner(household, userId)) {
      return 'owner';
    }
    const members: any[] = Array.isArray((household as any)?.members) ? (household as any).members : [];
    const member = members.find((m: any) => {
      const memberUserId = m?.user?._id || m?.userId || m?._id;
      return memberUserId === userId;
    });
    return member ? member.role : null;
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

    console.error('Household Service Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
