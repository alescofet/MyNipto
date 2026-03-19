import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { HouseholdService } from '../services/household.service';

@Injectable({
  providedIn: 'root'
})
export class HouseholdGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private householdService: HouseholdService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    const householdId = route.params['householdId'] || route.queryParams['householdId'];
    
    if (!householdId) {
      // If no household ID is required, allow access
      return true;
    }

    // Check if user is authenticated first
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return false;
    }

    const currentUser = this.authService.getCurrentUserValue();
    if (!currentUser) {
      this.router.navigate(['/login']);
      return false;
    }

    // Check if user is member of the household
    const householdIds = Array.isArray(currentUser.households)
      ? currentUser.households.map((h: any) => typeof h === 'string' ? h : (h && h._id ? h._id : h))
      : [];

    if (householdIds.includes(householdId)) {
      return true;
    }

    // If not in user's household list, verify with server
    return this.householdService.getHousehold(householdId).pipe(
      map(response => {
        if (response.success) {
          // User has access to this household
          return true;
        } else {
          this.router.navigate(['/app']);
          return false;
        }
      }),
      catchError(error => {
        console.error('Household access check failed:', error);
        this.router.navigate(['/app']);
        return of(false);
      })
    );
  }
}
