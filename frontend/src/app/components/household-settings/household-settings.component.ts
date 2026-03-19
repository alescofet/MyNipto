import { ActivatedRoute, Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { HouseholdService } from '../../services/household.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TaskService } from '../../services/task.service';
import { catchError } from 'rxjs/operators';

interface HouseholdMemberView {
  removeId: string;
  userId: string;
  name: string;
  email: string;
  role: 'owner' | 'admin' | 'member' | string;
}

@Component({
  selector: 'app-household-settings',
  templateUrl: './household-settings.component.html',
  styleUrls: ['./household-settings.component.scss']
})
export class HouseholdSettingsComponent implements OnInit {
  householdId = '';
  householdName = '';
  householdDescription = '';
  loading = true;
  error = '';
  members: HouseholdMemberView[] = [];
  currentUserId = '';
  canManageMembers = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private taskService: TaskService,
    private householdService: HouseholdService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.householdId = this.route.snapshot.paramMap.get('id') || '';
    this.currentUserId = this.authService.getCurrentUserValue()?._id || '';

    if (!this.householdId) {
      this.error = 'No se encontró el hogar solicitado';
      this.loading = false;
      return;
    }

    this.loadHouseholdSettings();
  }

  loadHouseholdSettings(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      settings: this.taskService.getHouseholdSettings(this.householdId).pipe(catchError(() => of(null))),
      household: this.householdService.getHousehold(this.householdId).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ settings, household }) => {
        const settingsData: any = (settings as any)?.data || settings || null;
        const householdData: any = (household as any)?.data || household || null;
        const merged = settingsData || householdData;

        if (!merged) {
          this.error = 'No se pudo cargar la configuración del hogar';
          this.loading = false;
          return;
        }

        this.householdName = merged.name || householdData?.name || 'Hogar';
        this.householdDescription = merged.description || householdData?.description || '';
        this.canManageMembers = this.householdService.isAdminOrOwner(merged as any, this.currentUserId);
        const membersRaw = Array.isArray(merged.members) ? merged.members : (Array.isArray(householdData?.members) ? householdData.members : []);
        this.members = membersRaw.map((member: any) => this.toMemberView(member));
        this.loading = false;
      },
      error: () => {
        this.error = 'Error al cargar la configuración del hogar';
        this.loading = false;
      }
    });
  }

  removeMember(member: HouseholdMemberView): void {
    if (!member.removeId || !confirm(`¿Eliminar a ${member.name} del hogar?`)) {
      return;
    }

    this.loading = true;
    this.taskService.removeMember(this.householdId, member.removeId).subscribe({
      next: () => {
        this.members = this.members.filter(m => m.removeId !== member.removeId);
        this.loading = false;
        this.snackBar.open('Usuario eliminado del hogar', 'Cerrar', { duration: 2500 });
      },
      error: (err) => {
        this.loading = false;
        this.snackBar.open(err?.message || 'No se pudo eliminar el usuario', 'Cerrar', { duration: 3000 });
      }
    });
  }

  canRemove(member: HouseholdMemberView): boolean {
    return this.canManageMembers && !!member.removeId && member.userId !== this.currentUserId;
  }

  goBack(): void {
    this.router.navigate(['/app/households']);
  }

  private toMemberView(member: any): HouseholdMemberView {
    const user = member?.user && typeof member.user === 'object' ? member.user : null;
    const userId = user?._id || user?.id || member?.userId || member?._id || '';
    const removeId = member?._id || member?.userId || user?._id || '';
    return {
      removeId,
      userId,
      name: member?.name || member?.username || user?.username || user?.name || 'Usuario',
      email: member?.email || user?.email || '',
      role: member?.role || (member?.isOwner ? 'owner' : 'member')
    };
  }
}
