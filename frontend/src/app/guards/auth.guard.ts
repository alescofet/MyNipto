import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot } from '@angular/router';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, filter, map, switchMap, take } from 'rxjs/operators';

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
      switchMap(([, isAuthenticated]) => {
        console.log('AuthGuard - isAuthenticated:', isAuthenticated);
        if (!isAuthenticated) {
          console.log('AuthGuard - User is NOT authenticated, redirecting to login');
          this.router.navigate(['/login']);
          return of(false);
        }

        if (state.url.startsWith('/app/households')) {
          console.log('AuthGuard - User is authenticated, allowing households route');
          return of(true);
        }

        return this.householdService.getHouseholds().pipe(
          map((response) => {
            const hasHouseholds = !!response?.success && Array.isArray(response.data) && response.data.length > 0;
            if (!hasHouseholds) {
              console.log('AuthGuard - No household assigned, redirecting to households');
              this.router.navigate(['/app/households']);
              return false;
            }
            console.log('AuthGuard - User is authenticated, allowing access');
            return true;
          }),
          catchError(() => {
            this.router.navigate(['/app/households']);
            return of(false);
          })
        );
      })
    );
  }
}
