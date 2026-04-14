import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-callback',
  standalone: false,
  template: `
    <div style="display: flex; justify-content: center; align-items: center; height: 100vh;">
      <p>Autenticando...</p>
    </div>
  `,
  styles: []
})
export class CallbackComponent implements OnInit {

  constructor(private router: Router, private authService: AuthService) { }

  ngOnInit(): void {
    // Supabase client handles the session automatically from URL hash.
    // We just wait a bit or check status and redirect.
    // AuthService listener will pick it up.
    
    // Give it a moment to process
    setTimeout(() => {
      this.router.navigate(['/app']);
    }, 1000);
  }

}
