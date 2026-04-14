import { ActivatedRoute, Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

import { AuthService } from '../../services/auth.service';
import { HouseholdService } from '../../services/household.service';
import { MatSnackBar } from '@angular/material/snack-bar';

interface SignupData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  householdName?: string;
  inviteCode?: string;
  joinExisting: boolean;
}

@Component({
  selector: 'app-signup',
  standalone: false,
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent implements OnInit {
  signupForm: FormGroup;
  loading = false;
  hidePassword = true;
  hideConfirmPassword = true;
  joinExisting = false;
  inviteCode: string | null = null;
  error: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private householdService: HouseholdService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar
  ) {
    this.signupForm = this.createForm();
  }

  ngOnInit(): void {
    // Check if user is already authenticated
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/app']);
      return;
    }

    // Check for invite code in URL
    this.route.paramMap.subscribe(params => {
      const inviteParam = params.get('inviteCode');
      if (inviteParam) {
        this.inviteCode = inviteParam;
        this.joinExisting = true;
        this.signupForm.patchValue({
          inviteCode: this.inviteCode,
          joinExisting: true
        });
        this.updateFormValidators();
      }
    });

    this.route.queryParams.subscribe(params => {
      if (params['invite']) {
        this.inviteCode = params['invite'];
        this.joinExisting = true;
        this.signupForm.patchValue({
          inviteCode: this.inviteCode,
          joinExisting: true
        });
        this.updateFormValidators();
      }
    });
  }

  private createForm(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      householdName: ['', [Validators.maxLength(100)]],
      inviteCode: ['', []],
      joinExisting: [false]
    }, { validators: this.passwordMatchValidator });
  }

  private passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');

    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    if (confirmPassword?.hasError('passwordMismatch')) {
      delete confirmPassword.errors!['passwordMismatch'];
      if (Object.keys(confirmPassword.errors!).length === 0) {
        confirmPassword.setErrors(null);
      }
    }

    return null;
  }

  onJoinExistingChange(): void {
    this.joinExisting = this.signupForm.get('joinExisting')?.value || false;
    this.updateFormValidators();
    this.error = null;
  }

  private updateFormValidators(): void {
    const householdNameControl = this.signupForm.get('householdName');
    const inviteCodeControl = this.signupForm.get('inviteCode');

    if (this.joinExisting) {
      // Joining existing household - require invite code
      householdNameControl?.clearValidators();
      inviteCodeControl?.setValidators([Validators.required, Validators.minLength(6)]);
    } else {
      // Creating new household - require household name
      householdNameControl?.setValidators([Validators.required, Validators.minLength(2), Validators.maxLength(100)]);
      inviteCodeControl?.clearValidators();
    }

    householdNameControl?.updateValueAndValidity();
    inviteCodeControl?.updateValueAndValidity();
  }

  async onSubmit(): Promise<void> {
    if (this.signupForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.loading = true;
    this.error = null;

    try {
      const formData = this.signupForm.value as SignupData;

      // Register user
      const authResponse = await this.authService.register({
        name: formData.name,
        username: formData.email, // Use email as username
        email: formData.email,
        password: formData.password,
        confirmPassword: formData.confirmPassword
      }).toPromise();

      if (!authResponse) {
        throw new Error('Registration failed');
      }

      // Handle household creation or joining
      if (this.joinExisting && formData.inviteCode) {
        // Join existing household (accept by inviteId/code with fallback to join by code)
        try {
          await this.householdService.acceptInvite(formData.inviteCode).toPromise();
        } catch {
          await this.householdService.joinHousehold(formData.inviteCode).toPromise();
        }
        this.snackBar.open('¡Te has unido al hogar exitosamente!', 'Cerrar', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      } else if (!this.joinExisting && formData.householdName) {
        // Create new household
        const householdResponse = await this.householdService.createHousehold({
          name: formData.householdName,
          description: `${formData.name}'s household`
        }).toPromise();

        // CRITICAL FIX: Update user state after household creation
        if (householdResponse && householdResponse.success) {
          // Refresh user data to include the new household
          await this.authService.refreshUser();
        }

        this.snackBar.open('¡Hogar creado exitosamente!', 'Cerrar', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      }

      // Navigate to dashboard root under /app
      this.router.navigate(['/app']);

    } catch (error: any) {
      console.error('Signup error:', error);
      this.error = this.getErrorMessage(error);
      this.snackBar.open(this.error, 'Cerrar', {
        duration: 5000,
        panelClass: ['error-snackbar']
      });
    } finally {
      this.loading = false;
    }
  }

  private getErrorMessage(error: any): string {
    if (error?.error?.message) {
      return error.error.message;
    }

    if (error?.message) {
      return error.message;
    }

    // Common error messages
    if (error?.status === 400) {
      return 'Datos de registro inválidos. Por favor verifica tu información.';
    }

    if (error?.status === 409) {
      return 'Ya existe una cuenta con este correo electrónico.';
    }

    if (error?.status === 404 && this.joinExisting) {
      return 'Código de invitación inválido. Por favor verifica e intenta de nuevo.';
    }

    return 'Error en el registro. Por favor intenta de nuevo.';
  }

  private markFormGroupTouched(): void {
    Object.keys(this.signupForm.controls).forEach(key => {
      const control = this.signupForm.get(key);
      control?.markAsTouched();
    });
  }

  // UI Helper Methods
  getFieldError(fieldName: string): string {
    const field = this.signupForm.get(fieldName);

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

    if (field?.hasError('maxlength')) {
      const maxLength = field.errors?.['maxlength']?.requiredLength;
      return `${this.getFieldDisplayName(fieldName)} no puede exceder ${maxLength} caracteres`;
    }

    if (field?.hasError('passwordMismatch')) {
      return 'Las contraseñas no coinciden';
    }

    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      name: 'Nombre',
      email: 'Correo electrónico',
      password: 'Contraseña',
      confirmPassword: 'Confirmar Contraseña',
      householdName: 'Nombre del Hogar',
      inviteCode: 'Código de Invitación'
    };

    return displayNames[fieldName] || fieldName;
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.signupForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  // Navigation Methods
  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  // Demo Methods
  fillDemoData(): void {
    const demoData = {
      name: 'Demo User',
      email: `demo${Date.now()}@example.com`,
      password: 'demo123',
      confirmPassword: 'demo123',
      householdName: 'Demo Household',
      joinExisting: false
    };

    this.signupForm.patchValue(demoData);
    this.joinExisting = false;
    this.updateFormValidators();
  }

  // Validation Methods
  get isFormValid(): boolean {
    return this.signupForm.valid;
  }

  get submitButtonText(): string {
    if (this.loading) {
      return this.joinExisting ? 'Uniéndose...' : 'Creando Cuenta...';
    }
    return this.joinExisting ? 'Unirse al Hogar' : 'Crear Cuenta';
  }

  get welcomeMessage(): string {
    if (this.inviteCode) {
      return 'Únete a tu Hogar';
    }
    return this.joinExisting ? 'Unirse a Hogar Existente' : 'Crea tu Cuenta';
  }

  get welcomeSubtext(): string {
    if (this.inviteCode) {
      return 'Completa tu registro para unirte al hogar';
    }
    return this.joinExisting
      ? 'Ingresa tus datos y código de invitación para unirte'
      : 'Comienza a organizar las tareas de tu hogar hoy';
  }

  // Social signup placeholders (for future implementation)
  signupWithGoogle(): void {
    // TODO: Implement Google OAuth signup
    this.snackBar.open('¡Registro con Google próximamente!', 'Cerrar', { duration: 3000 });
  }

  signupWithFacebook(): void {
    // TODO: Implement Facebook OAuth signup
    this.snackBar.open('¡Registro con Facebook próximamente!', 'Cerrar', { duration: 3000 });
  }
}
