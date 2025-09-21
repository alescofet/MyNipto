import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

import { AuthService } from '../../services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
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
      this.router.navigate(['/dashboard']);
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
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        console.error('Login error:', error);
        this.error = error.error?.message || 'Correo electrónico o contraseña inválidos';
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
    // TODO: Implement forgot password functionality
    this.snackBar.open('¡Función de recuperar contraseña próximamente!', 'Cerrar', {
      duration: 3000
    });
  }

  // Social login methods (for future implementation)
  loginWithGoogle(): void {
    this.snackBar.open('¡Inicio de sesión con Google próximamente!', 'Cerrar', {
      duration: 3000
    });
  }

  loginWithFacebook(): void {
    this.snackBar.open('¡Inicio de sesión con Facebook próximamente!', 'Cerrar', {
      duration: 3000
    });
  }

  // Demo login for testing
  loginAsDemo(): void {
    this.loginForm.patchValue({
      email: 'test@example.com',
      password: 'password123'
    });

    this.snackBar.open('Credenciales de prueba cargadas', 'Cerrar', {
      duration: 2000
    });
  }

  // Utility methods
  private markFormGroupTouched(): void {
    Object.keys(this.loginForm.controls).forEach(key => {
      const control = this.loginForm.get(key);
      control?.markAsTouched();
    });
  }

  getErrorMessage(fieldName: string): string {
    const field = this.loginForm.get(fieldName);

    if (field?.hasError('required')) {
      return `${this.getFieldDisplayName(fieldName)} es requerido`;
    }

    if (field?.hasError('email')) {
      return 'Por favor ingresa una dirección de correo válida';
    }

    if (field?.hasError('minlength')) {
      const minLength = field.errors?.['minlength']?.requiredLength;
      return `${this.getFieldDisplayName(fieldName)} debe tener al menos ${minLength} caracteres`;
    }

    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      email: 'Correo electrónico',
      password: 'Contraseña'
    };
    return displayNames[fieldName] || fieldName;
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  // Keyboard navigation
  onEnterKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' && this.loginForm.valid) {
      this.onSubmit();
    }
  }

  // Clear error when user starts typing
  onInputChange(): void {
    if (this.error) {
      this.error = null;
    }
  }

  // Check if form has any errors
  hasFormErrors(): boolean {
    return Object.keys(this.loginForm.controls).some(key => {
      const control = this.loginForm.get(key);
      return control?.invalid && control?.touched;
    });
  }

  // Get welcome message based on time of day
  getWelcomeMessage(): string {
    const hour = new Date().getHours();

    if (hour < 12) {
      return '¡Buenos días!';
    } else if (hour < 17) {
      return '¡Buenas tardes!';
    } else {
      return '¡Buenas noches!';
    }
  }

  // Animation and UI helpers
  getLoginButtonText(): string {
    return this.loading ? 'Iniciando sesión...' : 'Iniciar Sesión';
  }

  isFormValid(): boolean {
    return this.loginForm.valid;
  }

  shouldShowError(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field?.invalid && field?.touched);
  }
}
