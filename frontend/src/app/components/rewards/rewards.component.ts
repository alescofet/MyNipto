import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { RewardService } from '../../services/reward.service';
import { Reward } from '../../models/reward.model';
import { AuthService } from '../../services/auth.service';
import { HouseholdService } from '../../services/household.service';
import { Household } from '../../models/household.model';

@Component({
  selector: 'app-rewards',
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
    private householdService: HouseholdService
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

  accept(rewardId: string): void {
    if (this.activeHousehold) {
      this.rewardService
        .acceptReward(rewardId)
        .subscribe({ next: () => this.loadRewards(this.activeHousehold!._id) });
    }
  }

  decline(rewardId: string): void {
    if (this.activeHousehold) {
      this.rewardService
        .declineReward(rewardId)
        .subscribe({ next: () => this.loadRewards(this.activeHousehold!._id) });
    }
  }

  complete(rewardId: string): void {
    if (this.activeHousehold) {
      this.rewardService
        .updateReward(rewardId, { status: 'completed' })
        .subscribe({ next: () => this.loadRewards(this.activeHousehold!._id) });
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
