import { Component, OnDestroy, OnInit } from '@angular/core';

import { AuthService } from '../../services/auth.service';
import { Household } from '../../models/household.model';
import { HouseholdService } from '../../services/household.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificationService } from '../../services/notification.service';
import { Reward } from '../../models/reward.model';
import { RewardService } from '../../services/reward.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-rewards',
  standalone: false,
  templateUrl: './rewards.component.html',
  styleUrls: ['./rewards.component.scss']
})
export class RewardsComponent implements OnInit, OnDestroy {
  rewards: Reward[] = [];
  loading = false;
  error: string | null = null;
  currentUserId: string | null = null;
  activeHousehold: Household | null = null;
  private householdSub: Subscription | undefined;

  constructor(
    private rewardService: RewardService,
    private authService: AuthService,
    private householdService: HouseholdService,
    private notificationService: NotificationService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUserValue();
    this.currentUserId = user ? user._id : null;

    this.householdSub = this.householdService.activeHousehold$.subscribe(household => {
      this.activeHousehold = household;
      if (household) {
        this.loadRewards(household._id);
      } else {
        this.rewards = [];
        this.error = 'No hay un hogar activo seleccionado';
      }
    });
  }

  ngOnDestroy(): void {
    if (this.householdSub) {
      this.householdSub.unsubscribe();
    }
  }

  loadRewards(householdId: string): void {
    this.loading = true;
    this.error = null;

    this.rewardService.getRewards(householdId).subscribe({
      next: (resp: any) => {
        this.rewards = resp.data || [];
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message || 'Error al cargar recompensas';
        this.loading = false;
      }
    });
  }

  triggerWeeklyRewards(): void {
    if (!this.activeHousehold?._id) {
      return;
    }
    this.rewardService.checkWeeklyRewards(this.activeHousehold._id).subscribe({
      next: (response) => {
        const created = response?.data?.rewardsCreated?.length || 0;
        this.notificationService.addNotification('weekly', 'Cierre semanal ejecutado', `Se generaron ${created} recompensa(s) semanales`);
        this.snackBar.open(`Se generaron ${created} recompensas`, 'Cerrar', { duration: 3000 });
        this.loadRewards(this.activeHousehold!._id);
      },
      error: () => {
        this.snackBar.open('No se pudo ejecutar el cierre semanal', 'Cerrar', { duration: 3000 });
      }
    });
  }

  copyAgreementSuggestion(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.snackBar.open('Acuerdo copiado al portapapeles', 'Cerrar', { duration: 2500 });
    }).catch(() => {
      this.snackBar.open('No se pudo copiar el acuerdo', 'Cerrar', { duration: 2500 });
    });
  }

  accept(rewardId: string): void {
    if (this.activeHousehold) {
      this.rewardService
        .acceptReward(rewardId)
        .subscribe({
          next: () => {
            this.notificationService.addNotification('reward', 'Recompensa aceptada', 'Aceptaste una recompensa semanal');
            this.loadRewards(this.activeHousehold!._id);
          }
        });
    }
  }

  decline(rewardId: string): void {
    if (this.activeHousehold) {
      this.rewardService
        .declineReward(rewardId)
        .subscribe({
          next: () => {
            this.notificationService.addNotification('reward', 'Recompensa rechazada', 'Rechazaste una recompensa semanal');
            this.loadRewards(this.activeHousehold!._id);
          }
        });
    }
  }

  complete(rewardId: string): void {
    if (this.activeHousehold) {
      this.rewardService
        .updateReward(rewardId, { status: 'completed' })
        .subscribe({
          next: () => {
            this.notificationService.addNotification('reward', 'Recompensa completada', 'Se completó una recompensa del hogar');
            this.loadRewards(this.activeHousehold!._id);
          }
        });
    }
  }

  canAccept(r: Reward): boolean {
    return r.status === 'pending' && !!this.currentUserId && !!r.loser && (r.loser._id === this.currentUserId);
  }

  canDecline(r: Reward): boolean {
    return this.canAccept(r);
  }

  canComplete(r: Reward): boolean {
    if (r.status !== 'accepted') return false;
    const uid = this.currentUserId;
    if (!uid) return false;
    const winnerId = r.winner && r.winner._id;
    const loserId = r.loser && r.loser._id;
    return winnerId === uid || loserId === uid;
  }
}
