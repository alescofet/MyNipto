import { Component, OnDestroy, OnInit } from '@angular/core';

import { Household } from '../../models/household.model';
import { HouseholdService } from '../../services/household.service';
import { Reward } from '../../models/reward.model';
import { RewardService } from '../../services/reward.service';
import { Subscription } from 'rxjs';

interface WeeklyWinnerView {
  key: string;
  year: number;
  week: number;
  winnerName: string;
  loserName: string;
  pointDifference: number;
  status: string;
  createdAt: string;
}

@Component({
  selector: 'app-weekly-winners',
  standalone: false,
  templateUrl: './weekly-winners.component.html',
  styleUrls: ['./weekly-winners.component.scss']
})
export class WeeklyWinnersComponent implements OnInit, OnDestroy {
  loading = false;
  error: string | null = null;
  activeHousehold: Household | null = null;
  weeklyWinners: WeeklyWinnerView[] = [];
  currentWeekLabel = '';
  daysUntilReset = 0;
  private householdSub: Subscription | undefined;

  constructor(
    private rewardService: RewardService,
    private householdService: HouseholdService
  ) {}

  ngOnInit(): void {
    this.computeWeekInfo();
    this.householdSub = this.householdService.activeHousehold$.subscribe(household => {
      this.activeHousehold = household;
      if (!household?._id) {
        this.weeklyWinners = [];
        this.error = 'Selecciona un hogar para ver ganadores semanales';
        return;
      }
      this.loadHistory(household._id);
    });
  }

  ngOnDestroy(): void {
    this.householdSub?.unsubscribe();
  }

  private loadHistory(householdId: string): void {
    this.loading = true;
    this.error = null;
    this.rewardService.getRewards(householdId, { limit: 200 }).subscribe({
      next: (response) => {
        const rewards = Array.isArray(response?.data) ? response.data : [];
        this.weeklyWinners = this.toWeeklyWinners(rewards);
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudo cargar el historial de ganadores';
        this.loading = false;
      }
    });
  }

  private computeWeekInfo(): void {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const days = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    this.currentWeekLabel = `${now.getFullYear()}-W${weekNumber}`;

    const day = now.getDay();
    const remaining = (7 - day) % 7;
    this.daysUntilReset = remaining === 0 ? 7 : remaining;
  }

  private toWeeklyWinners(rewards: Reward[]): WeeklyWinnerView[] {
    const map = new Map<string, WeeklyWinnerView>();
    rewards.forEach(reward => {
      const year = reward?.period?.year;
      const week = reward?.period?.week;
      if (!year || !week) {
        return;
      }
      const key = `${year}-${week}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          year,
          week,
          winnerName: reward.winner?.username || '—',
          loserName: reward.loser?.username || '—',
          pointDifference: reward.pointDifference || 0,
          status: reward.status,
          createdAt: reward.createdAt
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.week - a.week;
    });
  }
}
