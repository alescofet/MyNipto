import { CompletionService, UserPoints } from '../../services/completion.service';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Household, HouseholdService } from '../../services/household.service';

import { AuthService } from '../../services/auth.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-leaderboard',
  standalone: false,
  templateUrl: './leaderboard.component.html',
  styleUrls: ['./leaderboard.component.scss']
})
export class LeaderboardComponent implements OnInit, OnDestroy {
  leaderboard: UserPoints[] = [];
  household: Household | null = null;
  loading = false;
  currentWeek: number = 0;
  currentYear: number = 0;
  private householdSub: Subscription | undefined;

  constructor(
    private completionService: CompletionService,
    private authService: AuthService, // Kept if needed for current user check
    private householdService: HouseholdService
  ) {}

  ngOnInit(): void {
    // Calculate current week/year
    const now = new Date();
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    this.currentWeek = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    this.currentYear = d.getUTCFullYear();

    this.householdSub = this.householdService.activeHousehold$.subscribe(household => {
      this.household = household;
      if (household) {
        this.loadLeaderboard(household._id);
      } else {
        this.leaderboard = [];
      }
    });

    // Trigger load if no household is active (maybe refresh households)
    if (!this.householdService.getActiveHouseholdValue()) {
        this.householdService.getHouseholds().subscribe();
    }
  }

  ngOnDestroy(): void {
    if (this.householdSub) {
      this.householdSub.unsubscribe();
    }
  }

  loadLeaderboard(householdId: string): void {
    this.loading = true;
    this.completionService.getUserPoints(householdId, {
        week: this.currentWeek.toString(),
        year: this.currentYear.toString()
    })
      .subscribe({
        next: (response) => {
          this.leaderboard = response.data;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error cargando leaderboard:', error);
          this.loading = false;
        }
      });
  }

  getRankEmoji(index: number): string {
      switch(index) {
          case 0: return '🥇';
          case 1: return '🥈';
          case 2: return '🥉';
          default: return '';
      }
  }
}
