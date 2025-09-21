import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './services/auth.service';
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

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    this.isAuthenticated$ = this.authService.isAuthenticated$;
    this.currentUser$ = this.authService.currentUser$;
    this.isLoading$ = this.authService.isLoading$;
  }

  ngOnInit(): void {
    // Initialize authentication state
    this.authService.initializeAuth();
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
