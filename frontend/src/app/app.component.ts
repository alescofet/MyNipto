import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './services/auth.service';
import { HouseholdService, Household } from './services/household.service';
import { NotificationService } from './services/notification.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'MyNipto';
  isAuthenticated$: Observable<boolean>;
  currentUser$: Observable<any>;
  isLoading$: Observable<boolean>;
  activeHousehold$: Observable<Household | null>;
  unreadNotifications$: Observable<number>;

  constructor(
    private authService: AuthService,
    private householdService: HouseholdService,
    private notificationService: NotificationService,
    private router: Router
  ) {
    console.log('App - *** APP COMPONENT CONSTRUCTOR CALLED ***');
    this.isAuthenticated$ = this.authService.isAuthenticated$;
    this.currentUser$ = this.authService.currentUser$;
    this.isLoading$ = this.authService.isLoading$;
    this.activeHousehold$ = this.householdService.activeHousehold$;
    this.unreadNotifications$ = this.notificationService.unreadCount$;
  }

  ngOnInit(): void {
    console.log('App - *** APP COMPONENT ngOnInit CALLED ***');
    // Initialize authentication state
    this.authService.initializeAuth();
    this.notificationService.requestBrowserPermission();
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('Logout error:', error);
        // Force navigation even if logout fails
        this.router.navigate(['/login']);
      }
    });
  }
}
