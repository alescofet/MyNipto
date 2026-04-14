import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

import { AuthService } from '../../services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  loading = false;
  hidePassword = true;
  error: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rememberMe: [false]
    });
  }

  ngOnInit(): void {
    // Check if user is already logged in
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/app']);
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.loading = true;
    this.error = null;

    const { email, password } = this.loginForm.value;

    this.authService.login({ email, password }).subscribe({
      next: (response) => {
        this.snackBar.open('¡Bienvenido de vuelta!', 'Cerrar', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });

        // Navigate to dashboard
        this.router.navigate(['/app']);
      },
      error: (error) => {
        console.error('Login error:', error);
        // Supabase error structure usually has 'message' property
        this.error = error.message || error.error?.message || 'Correo electrónico o contraseña inválidos';
        this.loading = false;

        // Show error message
        this.snackBar.open(this.error || 'Error al iniciar sesión', 'Cerrar', {
          duration: 5000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  navigateToSignup(): void {
    this.router.navigate(['/signup']);
  }

  navigateToForgotPassword(): void {
    // TODO: Implement forgot password functionality with Supabase
    this.snackBar.open('¡Función de recuperar contraseña próximamente!', 'Cerrar', {
      duration: 3000
    });
  }

  // Social login methods
  async loginWithGoogle(): Promise<void> {
    try {
      await this.authService.loginWithOAuth('google');
      // Redirect handled by Supabase
    } catch (error: any) {
      this.snackBar.open(error.message || 'Error con Google login', 'Cerrar', { duration: 3000 });
    }
  }

  loginWithFacebook(): void {
    this.authService.loginWithOAuth('facebook').catch(error => {
      this.snackBar.open(error.message || 'Error con Facebook login', 'Cerrar', { duration: 3000 });
    });
  }

  // Additional UI helpers for template
  getWelcomeMessage(): string {
    const hour = new Date().getHours();
    if (hour < 12) return '¡Buenos días!';
    if (hour < 18) return '¡Buenas tardes!';
    return '¡Buenas noches!';
  }

  onEnterKey(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.onSubmit();
    }
  }

  getLoginButtonText(): string {
    return this.loading ? 'Iniciando sesión...' : 'Iniciar Sesión';
  }

  onInputChange(): void {
    this.error = null;
  }

  shouldShowError(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getErrorMessage(fieldName: string): string {
    const field = this.loginForm.get(fieldName);
    if (!field) return '';

    if (field.hasError('required')) return 'Campo requerido';
    if (field.hasError('email')) return 'Email inválido';
    if (field.hasError('minlength')) return `Mínimo ${field.errors?.['minlength'].requiredLength} caracteres`;

    return '';
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  isFormValid(): boolean {
    return this.loginForm.valid;
  }

  // Demo login for testing
  loginAsDemo(): void {
    this.loginForm.patchValue({
      email: 'demo@mynipto.com',
      password: 'password123'
    });
  }

  private markFormGroupTouched(): void {
    Object.values(this.loginForm.controls).forEach(control => {
      control.markAsTouched();
      if ((control as any).controls) {
        this.markFormGroupTouched();
      }
    });
  }
}
