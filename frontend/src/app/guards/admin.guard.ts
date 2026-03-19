import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, switchMap, catchError, take } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { HouseholdService } from '../services/household.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private householdService: HouseholdService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> {
    const householdId = route.params['id'] || route.parent?.params['id'];

    if (!householdId) {
      // If we can't determine the household, we can't check admin rights.
      // Redirect to dashboard or deny access.
      this.router.navigate(['/app']);
      return of(false);
    }

    return this.authService.currentUser$.pipe(
      take(1),
      switchMap(user => {
        if (!user) {
          this.router.navigate(['/login']);
          return of(false);
        }

        return this.householdService.getHousehold(householdId).pipe(
          map(response => {
            if (response.success && response.data) {
              const isAdmin = this.householdService.isAdminOrOwner(response.data, user._id);
              if (isAdmin) {
                return true;
              }
            }
            this.router.navigate(['/app/households', householdId]); // Redirect to household detail if not admin
            return false;
          }),
          catchError(error => {
            console.error('AdminGuard error:', error);
            this.router.navigate(['/app']);
            return of(false);
          })
        );
      })
    );
  }
}
