import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot } from '@angular/router';
import { Observable, combineLatest } from 'rxjs';
import { filter, map, take } from 'rxjs/operators';

import { AuthService } from '../services/auth.service';
import { HouseholdService } from '../services/household.service';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router,
    private householdService: HouseholdService
  ) {}

  canActivate(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean> {
    console.log('AuthGuard - *** canActivate() called ***');
    console.log('AuthGuard - Checking authentication status...');

    return combineLatest([
      this.authService.isLoading$,
      this.authService.isAuthenticated$
    ]).pipe(
      filter(([isLoading]) => !isLoading),
      take(1),
      map(([, isAuthenticated]) => {
        console.log('AuthGuard - isAuthenticated:', isAuthenticated);
        if (isAuthenticated) {
          const active = this.householdService.getActiveHouseholdValue();
          const user = this.authService.getCurrentUserValue();
          const hasHouseholds = Array.isArray(user?.households) && user!.households.length > 0;
          if (!active && !hasHouseholds && !state.url.startsWith('/app/households')) {
            console.log('AuthGuard - No household assigned, redirecting to households');
            this.router.navigate(['/app/households']);
            return false;
          }
          console.log('AuthGuard - User is authenticated, allowing access');
          return true;
        } else {
          console.log('AuthGuard - User is NOT authenticated, redirecting to login');
          this.router.navigate(['/login']);
          return false;
        }
      })
    );
  }
}
