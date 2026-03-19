import { CanActivate, Router } from '@angular/router';
import { Observable, combineLatest } from 'rxjs';
import { filter, map, take } from 'rxjs/operators';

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
      map(([, isAuthenticated]) => {
        if (!isAuthenticated) {
          return true;
        } else {
          const active = this.householdService.getActiveHouseholdValue();
          const user = this.authService.getCurrentUserValue();
          const hasHouseholds = Array.isArray(user?.households) && user!.households.length > 0;
          if (!active && !hasHouseholds) {
            this.router.navigate(['/app/households']);
          } else {
            this.router.navigate(['/app']);
          }
          return false;
        }
      })
    );
  }
}
