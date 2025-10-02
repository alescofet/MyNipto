import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { HouseholdService } from '../../services/household.service';
import { TaskService } from '../../services/task.service';
import { User } from '../../models/user.model';
import { Task } from '../../models/task.model';
import { Household } from '../../services/household.service';
import { CompletionService, UserPoints } from '../../services/completion.service';
import { RewardService, Reward } from '../../services/reward.service';

interface DashboardStats {
  totalTasks: number;
  completedToday: number;
  weeklyPoints: number;
  pendingRewards: number;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  user: User | null = null;
  household: Household | null = null;
  todayTasks: Task[] = [];
  upcomingTasks: Task[] = [];
  userPoints: UserPoints | null = null;
  unclaimedRewards: Reward[] = [];
  stats: DashboardStats = {
    totalTasks: 0,
    completedToday: 0,
    weeklyPoints: 0,
    pendingRewards: 0
  };

  loading = true;
  error = '';

  constructor(
    private authService: AuthService,
    private householdService: HouseholdService,
    private taskService: TaskService,
    private completionService: CompletionService,
    private rewardService: RewardService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadDashboardData(): void {
    this.loading = true;
    this.error = '';

    // Get current user
    this.user = this.authService.getCurrentUserValue();
    if (!this.user) {
      this.router.navigate(['/login']);
      return;
    }

    console.log('Dashboard - User object:', this.user);
    console.log('Dashboard - User households:', this.user.households);
    
    // Fix: User has households array, not household property
    const households = this.user.households;
    const household = households && households.length > 0 ? households[0] : null;
    
    if (!household) {
      console.log('Dashboard - No household found for user');
      this.error = 'No se encontró hogar. Por favor únete o crea un hogar.';
      this.loading = false;
      return;
    }

    const householdId = typeof household === 'string' ? household : (household as any)._id;
    console.log('Dashboard - Household ID:', householdId);

    // Load all dashboard data in parallel
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    forkJoin({
      household: this.householdService.getHousehold(householdId),
      todayTasks: this.taskService.getTasks(householdId, { assignedTo: this.user._id }),
      upcomingTasks: this.taskService.getTasks(householdId, {
        assignedTo: this.user._id,
        status: 'pending'
      }),
      userPoints: this.completionService.getUserPoints(householdId, { userId: this.user._id }),
      unclaimedRewards: this.rewardService.getUnclaimedRewards(householdId, this.user._id)
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (data) => {
        console.log('Dashboard - API responses:', data);
        this.household = data.household.data || data.household;
        this.todayTasks = data.todayTasks.data || data.todayTasks;
        this.upcomingTasks = data.upcomingTasks.data || data.upcomingTasks;
        this.userPoints = (data.userPoints.data || data.userPoints)[0] || { userId: '', username: '', totalPoints: 0, weeklyPoints: 0, completions: 0 };
        this.unclaimedRewards = data.unclaimedRewards.data || data.unclaimedRewards;

        console.log('Dashboard - Processed data:', {
          todayTasks: this.todayTasks.length,
          upcomingTasks: this.upcomingTasks.length,
          userPoints: this.userPoints,
          unclaimedRewards: this.unclaimedRewards.length
        });

        this.calculateStats();
        this.loading = false;
      },
      error: (error) => {
        console.error('Dashboard - Error loading data:', error);
        this.error = 'Error al cargar datos del panel';
        this.loading = false;
      }
    });
  }

  private calculateStats(): void {
    const completedToday = this.todayTasks.filter(task => task.isCompleted).length;

    this.stats = {
      totalTasks: this.todayTasks.length,
      completedToday,
      weeklyPoints: this.userPoints?.weeklyPoints || 0,
      pendingRewards: this.unclaimedRewards.length
    };
  }

  getCompletionPercentage(): number {
    if (this.stats.totalTasks === 0) return 0;
    return Math.round((this.stats.completedToday / this.stats.totalTasks) * 100);
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    const name = this.user?.name?.split(' ')[0] || 'usuario';

    if (hour < 12) {
      return `¡Buenos días, ${name}!`;
    } else if (hour < 18) {
      return `¡Buenas tardes, ${name}!`;
    } else {
      return `¡Buenas noches, ${name}!`;
    }
  }

  getMotivationalMessage(): string {
    const percentage = this.getCompletionPercentage();

    if (percentage === 100) {
      return "🎉 ¡Increíble! ¡Has completado todas tus tareas de hoy!";
    } else if (percentage >= 75) {
      return "🔥 ¡Lo estás haciendo genial! ¡Solo unas pocas tareas más!";
    } else if (percentage >= 50) {
      return "💪 ¡Sigue así! ¡Vas por la mitad!";
    } else if (percentage > 0) {
      return "🌟 ¡Buen comienzo! ¡Mantengamos el impulso!";
    } else {
      return "☀️ ¿Listo para abordar las tareas de hoy? ¡Empecemos!";
    }
  }

  navigateToTasks(): void {
    this.router.navigate(['/tasks']);
  }

  navigateToCalendar(): void {
    this.router.navigate(['/calendar']);
  }

  navigateToHistory(): void {
    this.router.navigate(['/history']);
  }

  navigateToStats(): void {
    this.router.navigate(['/stats']);
  }

  navigateToSettings(): void {
    this.router.navigate(['/settings']);
  }

  completeTask(task: Task): void {
    if (!this.user || !this.user.households || !this.user.households.length || task.isCompleted) return;

    const household = this.user.households[0];
    const householdId = typeof household === 'string' ? household : (household as any)._id;

    if (!task._id) {
      console.error('Task ID is missing');
      return;
    }

    this.completionService.completeTask(householdId, {
       taskId: task._id,
       notes: ''
     }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => {
        // Refresh dashboard data
        this.loadDashboardData();
      },
      error: (error) => {
        console.error('Error completing task:', error);
      }
    });
  }

  claimReward(reward: Reward): void {
    if (!this.user || !this.user.households || !this.user.households.length) return;

    this.rewardService.claimReward(reward._id).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => {
        // Refresh dashboard data
        this.loadDashboardData();
      },
      error: (error) => {
        console.error('Error claiming reward:', error);
      }
    });
  }

  refresh(): void {
    this.loadDashboardData();
  }
}