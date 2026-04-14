import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { HouseholdService } from '../../services/household.service';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificationService } from '../../services/notification.service';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';

interface UserProfile {
  _id: string;
  name: string;
  email: string;
  householdId: string;
  role: 'owner' | 'admin' | 'member';
  preferences: {
    notifications: boolean;
    emailReminders: boolean;
    theme: 'light' | 'dark' | 'auto';
    language: string;
    timezone: string;
  };
  createdAt: Date;
}

interface HouseholdSettings {
  _id: string;
  name: string;
  description: string;
  inviteCode: string;
  settings: {
    allowGuestInvites: boolean;
    requireApproval: boolean;
    autoAssignTasks: boolean;
    pointsEnabled: boolean;
    rewardsEnabled: boolean;
    weekStartsOn: number; // 0 = Sunday, 1 = Monday
    defaultTaskPoints: number;
    maxPointDifference: number;
  };
  members: any[];
  createdAt: Date;
}

@Component({
  selector: 'app-settings',
  standalone: false,
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent implements OnInit {
  userProfile: UserProfile | null = null;
  householdSettings: HouseholdSettings | null = null;

  profileForm: FormGroup;
  householdForm: FormGroup;
  passwordForm: FormGroup;

  exportLoading = false;

  loading = false;
  error: string | null = null;

  // Settings sections
  selectedSection: 'profile' | 'household' | 'notifications' | 'security' | 'members' = 'profile';

  // Available options
  themes = [
    { value: 'light', label: 'Tema Claro' },
    { value: 'dark', label: 'Tema Oscuro' },
    { value: 'auto', label: 'Automático (Sistema)' }
  ];

  avatarOptions = [
    { label: 'Avatar Azul', value: 'https://api.dicebear.com/9.x/thumbs/svg?seed=blue' },
    { label: 'Avatar Verde', value: 'https://api.dicebear.com/9.x/thumbs/svg?seed=green' },
    { label: 'Avatar Morado', value: 'https://api.dicebear.com/9.x/thumbs/svg?seed=purple' },
    { label: 'Avatar Naranja', value: 'https://api.dicebear.com/9.x/thumbs/svg?seed=orange' },
    { label: 'Avatar Rosa', value: 'https://api.dicebear.com/9.x/thumbs/svg?seed=pink' }
  ];

  selectTheme(themeValue: string): void {
    this.profileForm.get('theme')?.setValue(themeValue);
    // Apply theme immediately for preview
    this.applyTheme(themeValue);
  }

  applyTheme(theme: string): void {
    const body = document.body;
    body.classList.remove('light-theme', 'dark-theme');

    if (theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      body.classList.add(prefersDark ? 'dark-theme' : 'light-theme');
    } else {
      body.classList.add(`${theme}-theme`);
    }
  }

  languages = [
    { value: 'en', label: 'Inglés' },
    { value: 'es', label: 'Español' },
    { value: 'fr', label: 'Français' },
    { value: 'de', label: 'Deutsch' }
  ];

  timezones = [
    { value: 'UTC', label: 'UTC' },
    { value: 'America/New_York', label: 'Hora del Este' },
    { value: 'America/Chicago', label: 'Hora Central' },
    { value: 'America/Denver', label: 'Hora de Montaña' },
    { value: 'America/Los_Angeles', label: 'Hora del Pacífico' },
    { value: 'Europe/London', label: 'Londres' },
    { value: 'Europe/Paris', label: 'París' },
    { value: 'Europe/Berlin', label: 'Berlín' },
    { value: 'Asia/Tokyo', label: 'Tokio' },
    { value: 'Australia/Sydney', label: 'Sídney' }
  ];

  weekDays = [
    { value: 0, label: 'Domingo' },
    { value: 1, label: 'Lunes' },
    { value: 2, label: 'Martes' },
    { value: 3, label: 'Miércoles' },
    { value: 4, label: 'Jueves' },
    { value: 5, label: 'Viernes' },
    { value: 6, label: 'Sábado' }
  ];

  // Member management
  pendingInvites: any[] = [];
  inviteExpiresAt: string | null = null;
  inviteStatus: string | null = null;

  constructor(
    private authService: AuthService,
    private taskService: TaskService,
    private router: Router,
    private fb: FormBuilder,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private householdService: HouseholdService,
    private notificationService: NotificationService
  ) {
    this.profileForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      avatar: [''],
      notifications: [true],
      emailReminders: [true],
      theme: ['auto'],
      language: ['en'],
      timezone: ['UTC']
    });

    this.householdForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      allowGuestInvites: [true],
      requireApproval: [false],
      autoAssignTasks: [false],
      pointsEnabled: [true],
      rewardsEnabled: [true],
      weekStartsOn: [1], // Monday
      defaultTaskPoints: [10, [Validators.min(1), Validators.max(100)]],
      maxPointDifference: [30, [Validators.min(10), Validators.max(200)]]
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.loadSettingsData();

    // Apply current theme on initialization
    const currentTheme = this.userProfile?.preferences?.theme || 'light';
    this.applyTheme(currentTheme);
  }

  private loadSettingsData(): void {
    this.loading = true;
    this.error = null;

    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        if (!user) {
          this.error = 'Usuario no encontrado';
          this.loading = false;
          return;
        }

        const activeHousehold = this.householdService.getActiveHouseholdValue();
        const householdId = activeHousehold?._id;

        if (!householdId) {
             // Just load profile if no household
             this.userProfile = user as any;
             this.populateForms();
             this.loading = false;
             return;
        }

        forkJoin({
          profile: of(user),
          household: this.taskService.getHouseholdSettings(householdId),
          pendingInvites: this.taskService.getPendingInvites(householdId)
        }).subscribe({
          next: (data) => {
             this.userProfile = data.profile as any;
             this.householdSettings = (data.household as any)?.data || data.household;
             this.pendingInvites = (data.pendingInvites as any)?.data || data.pendingInvites || [];
             this.populateForms();
             this.loading = false;
           },
          error: (error) => {
            console.error('Error loading settings data:', error);
            this.error = 'Error al cargar los datos de configuración';
            this.loading = false;
          }
        });
      },
      error: (error) => {
        console.error('Error getting current user:', error);
        this.error = 'Error al obtener la información del usuario';
        this.loading = false;
      }
    });
  }

  private populateForms(): void {
    if (this.userProfile) {
      this.notificationService.setPreferences({
        taskCompletions: this.userProfile.preferences?.notifications ?? true,
        rewards: this.userProfile.preferences?.notifications ?? true,
        weeklySummary: this.userProfile.preferences?.emailReminders ?? true
      });
      this.profileForm.patchValue({
        name: this.userProfile.name,
        email: this.userProfile.email,
        avatar: (this.userProfile as any).avatar || '',
        notifications: this.userProfile.preferences?.notifications ?? true,
        emailReminders: this.userProfile.preferences?.emailReminders ?? true,
        theme: this.userProfile.preferences?.theme ?? 'auto',
        language: this.userProfile.preferences?.language ?? 'en',
        timezone: this.userProfile.preferences?.timezone ?? 'UTC'
      });
    }

    if (this.householdSettings) {
      this.householdForm.patchValue({
        name: this.householdSettings.name,
        description: this.householdSettings.description,
        allowGuestInvites: this.householdSettings.settings?.allowGuestInvites ?? true,
        requireApproval: this.householdSettings.settings?.requireApproval ?? false,
        autoAssignTasks: this.householdSettings.settings?.autoAssignTasks ?? false,
        pointsEnabled: this.householdSettings.settings?.pointsEnabled ?? true,
        rewardsEnabled: this.householdSettings.settings?.rewardsEnabled ?? true,
        weekStartsOn: this.householdSettings.settings?.weekStartsOn ?? 1,
        defaultTaskPoints: this.householdSettings.settings?.defaultTaskPoints ?? 10,
        maxPointDifference: this.householdSettings.settings?.maxPointDifference ?? 30
      });
    }
  }

  private passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');

    if (newPassword && confirmPassword && newPassword.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    return null;
  }

  // Section Navigation
  onSectionChange(section: 'profile' | 'household' | 'notifications' | 'security' | 'members'): void {
    this.selectedSection = section;
  }

  // Profile Management
  updateProfile(): void {
    if (this.profileForm.invalid) {
      this.markFormGroupTouched(this.profileForm);
      return;
    }

    this.loading = true;
    const formData = this.profileForm.value;

    const updateData = {
      name: formData.name,
      email: formData.email,
      avatar: formData.avatar || '',
      preferences: {
        notifications: formData.notifications,
        emailReminders: formData.emailReminders,
        theme: formData.theme,
        language: formData.language,
        timezone: formData.timezone
      }
    };

    this.authService.updateProfile(updateData).subscribe({
      next: (response: any) => {
        this.userProfile = response.user;
        this.notificationService.setPreferences({
          taskCompletions: formData.notifications,
          rewards: formData.notifications,
          weeklySummary: formData.emailReminders
        });
        if (formData.notifications) {
          this.notificationService.requestBrowserPermission();
        }
        this.snackBar.open('Perfil actualizado exitosamente', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error updating profile:', error);
        this.snackBar.open('Error al actualizar el perfil', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  // Household Management
  updateHouseholdSettings(): void {
    if (this.householdForm.invalid || !this.householdSettings) {
      this.markFormGroupTouched(this.householdForm);
      return;
    }

    this.loading = true;
    const formData = this.householdForm.value;

    const updateData = {
      name: formData.name,
      description: formData.description,
      settings: {
        allowGuestInvites: formData.allowGuestInvites,
        requireApproval: formData.requireApproval,
        autoAssignTasks: formData.autoAssignTasks,
        pointsEnabled: formData.pointsEnabled,
        rewardsEnabled: formData.rewardsEnabled,
        weekStartsOn: formData.weekStartsOn,
        defaultTaskPoints: formData.defaultTaskPoints,
        maxPointDifference: formData.maxPointDifference
      }
    };

    this.taskService.updateHouseholdSettings(this.householdSettings._id, updateData).subscribe({
      next: (response: any) => {
        this.householdSettings = response.household;
        this.snackBar.open('Configuración del hogar actualizada exitosamente', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error updating household settings:', error);
        this.snackBar.open('Error al actualizar la configuración del hogar', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  // Password Management
  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.markFormGroupTouched(this.passwordForm);
      return;
    }

    this.loading = true;
    const formData = this.passwordForm.value;

    this.authService.changePassword(formData.currentPassword, formData.newPassword).subscribe({
      next: () => {
        this.passwordForm.reset();
        this.snackBar.open('Contraseña cambiada exitosamente', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error) => {
        console.error('Error changing password:', error);
        const message = error.error?.message || 'Error al cambiar la contraseña';
        this.snackBar.open(message, 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  // Member Management
  generateInviteCode(): void {
    if (!this.householdSettings) return;

    this.loading = true;
    this.taskService.generateInviteCode(this.householdSettings._id).subscribe({
      next: (response) => {
        const inviteCode = response?.data?.inviteCode || response?.data?.code || '';
        this.householdSettings!.inviteCode = inviteCode;
        this.inviteExpiresAt = response?.data?.expiresAt || null;
        this.inviteStatus = response?.data?.status || null;
        this.snackBar.open('Nuevo código de invitación generado', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error) => {
        console.error('Error generating invite code:', error);
        this.snackBar.open('Error al generar el código de invitación', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  copyInviteCode(): void {
    if (this.householdSettings?.inviteCode) {
      navigator.clipboard.writeText(this.householdSettings.inviteCode).then(() => {
        this.snackBar.open('Código de invitación copiado al portapapeles', 'Cerrar', { duration: 2000 });
      }).catch(() => {
        this.snackBar.open('Error al copiar el código de invitación', 'Cerrar', { duration: 2000 });
      });
    }
  }

  copyInviteLink(): void {
    if (!this.householdSettings?.inviteCode) {
      this.snackBar.open('No hay código de invitación disponible', 'Cerrar', { duration: 2000 });
      return;
    }
    const inviteLink = `${window.location.origin}/signup?invite=${encodeURIComponent(this.householdSettings.inviteCode)}`;
    navigator.clipboard.writeText(inviteLink).then(() => {
      this.snackBar.open('Enlace de invitación copiado al portapapeles', 'Cerrar', { duration: 2000 });
    }).catch(() => {
      this.snackBar.open('Error al copiar el enlace de invitación', 'Cerrar', { duration: 2000 });
    });
  }

  removeMember(memberId: string): void {
    if (!this.householdSettings || !confirm('¿Estás seguro de que quieres eliminar este miembro?')) {
      return;
    }

    this.loading = true;
    this.taskService.removeMember(this.householdSettings._id, memberId).subscribe({
      next: () => {
        this.householdSettings!.members = this.householdSettings!.members.filter(m => m._id !== memberId);
        this.snackBar.open('Miembro eliminado exitosamente', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error removing member:', error);
        this.snackBar.open('Error al eliminar el miembro', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  approveInvite(inviteId: string): void {
    this.loading = true;
    this.taskService.approveInvite(inviteId).subscribe({
      next: () => {
        this.pendingInvites = this.pendingInvites.filter(invite => invite._id !== inviteId);
        this.loadSettingsData(); // Refresh to get updated member list
        this.snackBar.open('Invitación aprobada exitosamente', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error approving invite:', error);
        this.snackBar.open('Error al aprobar la invitación', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  rejectInvite(inviteId: string): void {
    this.loading = true;
    this.taskService.rejectInvite(inviteId).subscribe({
      next: () => {
        this.pendingInvites = this.pendingInvites.filter(invite => invite._id !== inviteId);
        this.snackBar.open('Invitación rechazada', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error) => {
        console.error('Error rejecting invite:', error);
        this.snackBar.open('Error al rechazar la invitación', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  // Account Management
  leaveHousehold(): void {
    const confirmMessage = '¿Estás seguro de que quieres abandonar este hogar? Esta acción no se puede deshacer.';
    if (!confirm(confirmMessage)) {
      return;
    }

    this.loading = true;
    this.authService.leaveHousehold().subscribe({
      next: () => {
        this.snackBar.open('Hogar abandonado exitosamente', 'Cerrar', { duration: 3000 });
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('Error leaving household:', error);
        this.snackBar.open('Error al abandonar el hogar', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  deleteAccount(): void {
    const confirmMessage = '¿Estás seguro de que quieres eliminar tu cuenta? Esta acción no se puede deshacer y todos tus datos serán eliminados permanentemente.';
    if (!confirm(confirmMessage)) {
      return;
    }

    const secondConfirm = 'Esto eliminará permanentemente tu cuenta y todos los datos asociados. Escribe "ELIMINAR" para confirmar:';
    const userInput = prompt(secondConfirm);
    if (userInput !== 'ELIMINAR') {
      return;
    }

    this.loading = true;
    this.authService.deleteAccount().subscribe({
      next: () => {
        this.snackBar.open('Cuenta eliminada exitosamente', 'Cerrar', { duration: 3000 });
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('Error deleting account:', error);
        this.snackBar.open('Error al eliminar la cuenta', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  // Utility Methods
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  getErrorMessage(formGroup: FormGroup, fieldName: string): string {
    const field = formGroup.get(fieldName);
    if (field?.hasError('required')) {
      return `${fieldName} es requerido`;
    }
    if (field?.hasError('email')) {
      return 'Por favor ingresa un email válido';
    }
    if (field?.hasError('minlength')) {
      const minLength = field.errors?.['minlength']?.requiredLength;
      return `${fieldName} debe tener al menos ${minLength} caracteres`;
    }
    if (field?.hasError('min')) {
      const min = field.errors?.['min']?.min;
      return `${fieldName} debe ser al menos ${min}`;
    }
    if (field?.hasError('max')) {
      const max = field.errors?.['max']?.max;
      return `${fieldName} debe ser como máximo ${max}`;
    }
    if (field?.hasError('passwordMismatch')) {
      return 'Las contraseñas no coinciden';
    }
    return '';
  }

  isAdmin(): boolean {
    const userId = this.userProfile?._id || this.authService.getCurrentUserValue()?._id || '';
    if (!userId) return false;

    const activeHousehold = this.householdService.getActiveHouseholdValue();
    if (activeHousehold && this.householdService.isAdminOrOwner(activeHousehold as any, userId)) {
      return true;
    }

    if (this.userProfile?.role === 'admin' || this.userProfile?.role === 'owner') {
      return true;
    }

    const members: any[] = Array.isArray(this.householdSettings?.members) ? this.householdSettings!.members : [];
    const match = members.find((m: any) => (m?.user?._id || m?.userId || m?._id) === userId);
    return !!match && (match.role === 'admin' || match.role === 'owner');
  }

  exportUserData(): void {
    this.exportLoading = true;

    // Combine user data and tasks
    const currentUser = this.authService.getCurrentUserValue();
    const activeHousehold = this.householdService.getActiveHouseholdValue();
    const householdId = this.householdSettings?._id
      || this.userProfile?.householdId
      || activeHousehold?._id
      || currentUser?.currentHousehold
      || null;

    if (!householdId) {
      this.exportLoading = false;
      this.snackBar.open('No se encontró hogar para el usuario', 'Cerrar', { duration: 3000 });
      return;
    }

    forkJoin({
      profile: this.authService.getUserProfile(),
      tasks: this.taskService.getTasks(householdId)
    }).subscribe({
      next: (data) => {
        // Create a JSON blob and trigger download
        const exportData = {
          profile: data.profile,
          tasks: data.tasks,
          exportDate: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);

        // Create a link and trigger download
        const a = document.createElement('a');
        a.href = url;
        a.download = `mynipto-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();

        // Cleanup
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        this.exportLoading = false;
        this.snackBar.open('Datos exportados exitosamente', 'Cerrar', { duration: 3000 });
      },
      error: (err) => {
        this.exportLoading = false;
        const errorMessage = err.message || 'Error al exportar los datos';
        this.snackBar.open(errorMessage, 'Cerrar', { duration: 3000 });
      }
    });
  }

  getMemberRoleName(role: string): string {
    return role === 'admin' ? 'Administrador' : 'Miembro';
  }

  formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString();
  }

  refresh(): void {
    this.loadSettingsData();
  }

  navigateToDashboard(): void {
    this.router.navigate(['/app']);
  }

  getSelectedTabIndex(): number {
    switch (this.selectedSection) {
      case 'profile': return 0;
      case 'household': return 1;
      case 'notifications': return 2;
      case 'security': return 3;
      case 'members': return 4;
      default: return 0;
    }
  }

  getTabSection(index: number): void {
    let section: 'profile' | 'household' | 'notifications' | 'security' | 'members';
    switch (index) {
      case 0: section = 'profile'; break;
      case 1: section = 'household'; break;
      case 2: section = 'notifications'; break;
      case 3: section = 'security'; break;
      case 4: section = 'members'; break;
      default: section = 'profile'; break;
    }
    this.onSectionChange(section);
  }

  getInviteCodeValue(): string {
    return this.householdSettings?.inviteCode || '';
  }

  getMembersCount(): number {
    return this.householdSettings?.members?.length || 0;
  }

  getMembers(): any[] {
    return this.householdSettings?.members || [];
  }

  getUserId(): string {
    return this.userProfile?._id || '';
  }

  canRemoveMember(memberId: string): boolean {
    return memberId !== this.getUserId();
  }

  getRoleLabel(role: string): string {
    return role === 'admin' ? 'Administrador' : 'Miembro';
  }

  confirmGenerateNewCode(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '350px',
      data: {
        title: 'Generar Nuevo Código de Invitación',
        message: 'Esto invalidará el código de invitación actual. ¿Estás seguro de que quieres continuar?',
        confirmText: 'Generar Nuevo Código',
        cancelText: 'Cancelar'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.generateNewInviteCode();
      }
    });
  }

  generateNewInviteCode(): void {
    if (!this.householdSettings) {
      return;
    }

    this.loading = true;
    this.taskService.generateInviteCode(this.householdSettings._id).subscribe({
      next: (response) => {
        if (this.householdSettings) {
          this.householdSettings.inviteCode = response?.data?.inviteCode || response?.data?.code || '';
        }
        this.inviteExpiresAt = response?.data?.expiresAt || null;
        this.inviteStatus = response?.data?.status || null;
        this.snackBar.open('Nuevo código de invitación generado', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error generating invite code:', error);
        this.snackBar.open('Error al generar nuevo código de invitación', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  resendInvite(inviteId: string): void {
    this.loading = true;
    this.taskService.resendInvite(inviteId).subscribe({
      next: () => {
        this.snackBar.open('Invitación reenviada exitosamente', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error resending invite:', error);
        this.snackBar.open('Error al reenviar la invitación', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  cancelInvite(inviteId: string): void {
    const confirmMessage = '¿Estás seguro de que quieres cancelar esta invitación?';
    if (!confirm(confirmMessage)) {
      return;
    }

    this.loading = true;
    this.taskService.cancelInvite(inviteId).subscribe({
      next: () => {
        this.pendingInvites = this.pendingInvites.filter(invite => invite._id !== inviteId);
        this.snackBar.open('Invitación cancelada exitosamente', 'Cerrar', { duration: 3000 });
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error cancelling invite:', error);
        this.snackBar.open('Error al cancelar la invitación', 'Cerrar', { duration: 3000 });
        this.loading = false;
      }
    });
  }
}
