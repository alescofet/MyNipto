import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { Injectable } from '@angular/core';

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

@Injectable({
  providedIn: 'root'
})
export class HouseholdService {
  private readonly API_URL = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  /**
   * Get all households for current user
   */
  getHouseholds(): Observable<{ success: boolean; data: Household[] }> {
    return this.http.get<{ success: boolean; data: Household[] }>(`${this.API_URL}/households`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Get specific household by ID
   */
  getHousehold(householdId: string): Observable<{ success: boolean; data: Household }> {
    return this.http.get<{ success: boolean; data: Household }>(`${this.API_URL}/households/${householdId}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Create new household
   */
  createHousehold(householdData: CreateHouseholdData): Observable<{ success: boolean; data: Household }> {
    return this.http.post<{ success: boolean; data: Household }>(`${this.API_URL}/households`, householdData)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Update household
   */
  updateHousehold(householdId: string, householdData: UpdateHouseholdData): Observable<{ success: boolean; data: Household }> {
    return this.http.put<{ success: boolean; data: Household }>(`${this.API_URL}/households/${householdId}`, householdData)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Delete household
   */
  deleteHousehold(householdId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.API_URL}/households/${householdId}`)
      .pipe(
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
   * Check if current user is owner of household
   */
  isOwner(household: Household, userId: string): boolean {
    return household.owner === userId;
  }

  /**
   * Check if current user is admin or owner of household
   */
  isAdminOrOwner(household: Household, userId: string): boolean {
    if (this.isOwner(household, userId)) {
      return true;
    }

    const member = household.members.find(m => m.user._id === userId);
    return member ? member.role === 'admin' : false;
  }

  /**
   * Get user's role in household
   */
  getUserRole(household: Household, userId: string): 'owner' | 'admin' | 'member' | null {
    if (this.isOwner(household, userId)) {
      return 'owner';
    }

    const member = household.members.find(m => m.user._id === userId);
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
