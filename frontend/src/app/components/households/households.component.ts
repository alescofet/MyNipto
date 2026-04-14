import { Component, OnInit } from '@angular/core';
import { Household, HouseholdService } from '../../services/household.service';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

@Component({
  selector: 'app-households',
  standalone: false,
  templateUrl: './households.component.html',
  styleUrls: ['./households.component.scss']
})
export class HouseholdsComponent implements OnInit {
  households: Household[] = [];
  loading = true;
  error = '';
  inviteCode = '';

  constructor(
    private householdService: HouseholdService,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.loadHouseholds();
  }

  loadHouseholds(): void {
    this.loading = true;
    this.householdService.getHouseholds().subscribe({
      next: (response) => {
        if (response.success) {
          this.households = response.data;
          this.refreshInviteCodesForHouseholds();
        } else {
          this.error = 'No se pudieron cargar los hogares.';
        }
        this.loading = false;
      },
      error: (err) => {
        const safeError = err ?? new Error('Error desconocido');
        console.error('Error al cargar los hogares:', safeError);
        this.error = 'Error al cargar los hogares.';
        this.loading = false;
      }
    });
  }

  private refreshInviteCodesForHouseholds(): void {
    if (!this.households.length) {
      return;
    }

    const requests = this.households.map(household =>
      this.householdService.generateInviteCode(household._id).pipe(
        map(response => ({
          householdId: household._id,
          inviteCode: this.extractInviteCode(response) || household.inviteCode || ''
        })),
        catchError(() => of({
          householdId: household._id,
          inviteCode: household.inviteCode || ''
        }))
      )
    );

    forkJoin(requests).subscribe(results => {
      const inviteCodeMap = new Map(results.map(item => [item.householdId, item.inviteCode]));
      this.households = this.households.map(household => ({
        ...household,
        inviteCode: inviteCodeMap.get(household._id) || household.inviteCode
      }));
    });
  }

  private extractInviteCode(response: any): string {
    return (
      response?.data?.inviteCode ||
      response?.data?.code ||
      response?.inviteCode ||
      response?.code ||
      ''
    ).toString().trim();
  }

  selectHousehold(householdId: string): void {
    // Navigate to household-specific settings/configuration
    this.router.navigate(['/app/households', householdId]);
  }

  openHouseholdSettings(householdId: string, event: Event): void {
    event.stopPropagation();
    this.router.navigate(['/app/households', householdId]);
  }

  copyHouseholdInviteCode(inviteCode: string, event: Event): void {
    event.stopPropagation();
    const code = (inviteCode || '').trim();
    if (!code) {
      this.snackBar.open('Este hogar aún no tiene código de invitación', 'Cerrar', { duration: 2500 });
      return;
    }
    navigator.clipboard.writeText(code).then(() => {
      this.snackBar.open('Código de invitación copiado', 'Cerrar', { duration: 2000 });
    }).catch(() => {
      this.snackBar.open('No se pudo copiar el código', 'Cerrar', { duration: 2500 });
    });
  }

  createHousehold(): void {
    const name = prompt('Nombre del nuevo hogar:');
    if (name) {
      this.householdService.createHousehold({ name }).subscribe(res => {
        if (res.success) {
          this.loadHouseholds();
          this.authService.refreshUser(); // Update user state
        }
      });
    }
  }

  joinWithCode(): void {
    const code = (this.inviteCode || '').trim();
    if (!code) return;
    this.loading = true;
    this.householdService.joinHousehold(code).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.loadHouseholds();
          this.authService.refreshUser();
          this.inviteCode = '';
        } else {
          this.error = res.message || 'Código de invitación inválido';
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Error al unirse al hogar';
      }
    });
  }
}
