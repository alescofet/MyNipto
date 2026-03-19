import { CanActivate, Router } from '@angular/router';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, filter, map, switchMap, take } from 'rxjs/operators';

import { AuthService } from '../services/auth.service';
import { HouseholdService } from '../services/household.service';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class GuestGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router,
    private householdService: HouseholdService
  ) {}

  canActivate(): Observable<boolean> {
    return combineLatest([
      this.authService.isLoading$,
      this.authService.isAuthenticated$
    ]).pipe(
      filter(([isLoading]) => !isLoading),
      take(1),
      switchMap(([, isAuthenticated]) => {
        if (!isAuthenticated) {
          return of(true);
        }

        return this.householdService.getHouseholds().pipe(
          map((response) => {
            const hasHouseholds = !!response?.success && Array.isArray(response.data) && response.data.length > 0;
            if (!hasHouseholds) {
              this.router.navigate(['/app/households']);
            } else {
              this.router.navigate(['/app']);
            }
            return false;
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
