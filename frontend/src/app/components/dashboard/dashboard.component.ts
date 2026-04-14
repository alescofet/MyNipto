import { CompletionService, UserPoints } from '../../services/completion.service';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, forkJoin } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { Household } from '../../services/household.service';
import { HouseholdService } from '../../services/household.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Reward } from '../../models/reward.model';
import { RewardService } from '../../services/reward.service';
import { Router } from '@angular/router';
import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task.service';
import { User } from '../../models/user.model';
import { takeUntil } from 'rxjs/operators';

interface DashboardStats {
  totalTasks: number;
  completedToday: number;
  weeklyPoints: number;
  pendingRewards: number;
}

interface WeekDaySummary {
  label: string;
  count: number;
  isToday: boolean;
}

@Component({
  selector: 'app-dashboard',
  standalone: false,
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
  weekOverview: WeekDaySummary[] = [];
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
    private router: Router,
    private snackBar: MatSnackBar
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
    const activeHousehold = this.householdService.getActiveHouseholdValue();

    if (!activeHousehold) {
      console.log('Dashboard - No household found for user');
      this.error = 'No se encontró hogar activo. Por favor únete o crea un hogar.';
      this.loading = false;
      return;
    }

    const householdId = activeHousehold._id;
    console.log('Dashboard - Household ID:', householdId);

    // Load all dashboard data in parallel
    const today = new Date();
    const startStr = this.formatLocalDate(today);
    const end = new Date(today);
    end.setDate(end.getDate() + 7);
    const endStr = this.formatLocalDate(end);

    forkJoin({
      household: this.householdService.getHousehold(householdId),
      calendar: this.taskService.getTasksForCalendar(householdId, startStr, endStr),
      completions: this.completionService.getCompletions(householdId, { startDate: startStr, endDate: endStr }),
      unclaimedRewards: this.rewardService.getUnclaimedRewards(householdId, this.user._id)
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (data) => {
        this.household = data.household.data || data.household;
        const tasks = (data.calendar?.data || []) as any[];
        const completions = ((data.completions as any)?.data || []) as any[];
        const todayStr = this.formatLocalDate(today);
        this.todayTasks = tasks
          .filter(t => this.formatLocalDate(new Date(t.scheduledDate)) === todayStr)
          .map(t => ({
            _id: t._id,
            title: t.title,
            name: t.title,
            description: '',
            emoji: t.emoji,
            category: t.category,
            room: undefined,
            points: t.points,
            household: typeof t.household === 'string' ? t.household : t.household._id,
            assignedTo: t.assignedTo ? { _id: t.assignedTo._id, username: t.assignedTo.username, name: t.assignedTo.username || '', email: '' } : undefined,
            createdBy: this.user?._id || '',
            automation: undefined,
            scheduledDate: new Date(t.scheduledDate).toISOString(),
            dueDate: undefined,
            intervalType: undefined,
            intervalValue: undefined,
            completed: completions.some((c: any) => (c._id || c.task?._id || c.task) === t._id && this.formatLocalDate(new Date(c.scheduledDate || t.scheduledDate)) === todayStr),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }));
        this.upcomingTasks = tasks
          .filter(t => new Date(t.scheduledDate) > today)
          .map(t => ({
            _id: t._id,
            title: t.title,
            name: t.title,
            description: '',
            emoji: t.emoji,
            category: t.category,
            room: undefined,
            points: t.points,
            household: typeof t.household === 'string' ? t.household : t.household._id,
            assignedTo: t.assignedTo ? { _id: t.assignedTo._id, username: t.assignedTo.username, name: t.assignedTo.username || '', email: '' } : undefined,
            createdBy: this.user?._id || '',
            automation: undefined,
            scheduledDate: new Date(t.scheduledDate).toISOString(),
            dueDate: undefined,
            intervalType: undefined,
            intervalValue: undefined,
            completed: completions.some((c: any) => (c._id || c.task?._id || c.task) === t._id && this.formatLocalDate(new Date(c.scheduledDate || t.scheduledDate)) === this.formatLocalDate(new Date(t.scheduledDate))),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }));
        // Mock data for userPoints to prevent errors
        this.userPoints = {
          userId: this.user?._id || '',
          username: this.user?.name || this.user?.email || 'Usuario',
          totalPoints: 150,
          weeklyPoints: 45,
          completions: 12
        };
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

  private formatLocalDate(d: Date): string {
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private calculateStats(): void {
    const completedToday = this.todayTasks.filter(task => (task as any).completed).length;

    this.stats = {
      totalTasks: this.todayTasks.length,
      completedToday,
      weeklyPoints: this.userPoints?.weeklyPoints || 0,
      pendingRewards: this.unclaimedRewards.length
    };
    this.weekOverview = this.buildWeekOverview();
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

  getDisplayName(): string {
    const source = this.user?.name || this.user?.username || this.user?.email || 'Usuario';
    return source.split(' ')[0];
  }

  getAvatarUrl(): string | null {
    if (this.user?.avatar && (this.user.avatar.startsWith('http') || this.user.avatar.startsWith('data:'))) {
      return this.user.avatar;
    }
    return null;
  }

  getInitial(): string {
    const source = this.user?.username || this.user?.name || this.user?.email || 'U';
    return source.slice(0, 1).toUpperCase();
  }

  getVisibleTasks(): Task[] {
    return [...this.todayTasks, ...this.upcomingTasks]
      .sort((a, b) => this.getTaskDate(a).getTime() - this.getTaskDate(b).getTime())
      .slice(0, 6);
  }

  isTaskToday(task: Task): boolean {
    return this.formatLocalDate(this.getTaskDate(task)) === this.formatLocalDate(new Date());
  }

  getTaskBadge(task: Task): string {
    if (this.isTaskToday(task)) {
      return 'Hoy';
    }
    return this.getWeekdayLabel(this.getTaskDate(task));
  }

  getTaskScheduleText(task: Task): string {
    if (task.intervalType === 'daily') return 'Cada día';
    if (task.intervalType === 'weekly') return 'Cada semana';
    if (task.intervalType === 'monthly') return 'Cada mes';
    if (task.intervalType === 'yearly') return 'Cada año';
    if (task.intervalType === 'days' && task.intervalValue) {
      return `Cada ${task.intervalValue} días`;
    }
    if (task.intervalType === 'hours' && task.intervalValue) {
      return `Cada ${task.intervalValue} horas`;
    }
    const date = this.getTaskDate(task);
    const label = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
    return `Programada ${label}`;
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
    this.router.navigate(['/app/tasks']);
  }

  navigateToTaskRegister(): void {
    this.router.navigate(['/app/tasks/register']);
  }

  navigateToCalendar(): void {
    this.router.navigate(['/app/calendar']);
  }

  navigateToHistory(): void {
    this.router.navigate(['/app/history']);
  }

  navigateToStats(): void {
    this.router.navigate(['/app/stats']);
  }

  navigateToSettings(): void {
    this.router.navigate(['/app/settings']);
  }

  completeTask(task: Task): void {
    if (!this.user || !this.user.households || !this.user.households.length || (task as any).completed) return;

    const household = this.user.households[0];
    const householdId = typeof household === 'string' ? household : (household as any)._id;

    if (!task._id) {
      console.error('Task ID is missing');
      return;
    }

    const prevCompleted = (task as any).completed as any;
    const prevCompletedAt = task.completedAt as any;
    task.ui = { ...(task.ui || {}), processing: true };
    (task as any).completed = true;

    this.completionService.completeTask(householdId, {
       taskId: task._id,
       notes: ''
     }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (resp) => {
        task.completedAt = new Date().toISOString() as any;
        task.ui = { ...(task.ui || {}), processing: false };
        const ref = this.snackBar.open('¡Tarea completada!', 'Deshacer', { duration: 5000 });
        ref.onAction().pipe(takeUntil(this.destroy$)).subscribe(() => {
          const cid = task._id;
          task.ui = { ...(task.ui || {}), processing: true };
          if (cid) {
            this.completionService.deleteCompletion(cid).subscribe({ next: () => { (task as any).completed = false; task.completedAt = undefined as any; task.ui = { ...(task.ui || {}), processing: false }; } });
          } else {
            (task as any).completed = false;
            task.completedAt = undefined as any;
            task.ui = { ...(task.ui || {}), processing: false };
          }
        });
        this.loadDashboardData();
      },
      error: (error) => {
        (task as any).completed = prevCompleted;
        task.completedAt = prevCompletedAt;
        task.ui = { ...(task.ui || {}), processing: false };
        this.snackBar.open('Error al completar la tarea', 'Cerrar', { duration: 3000 });
        console.error('Error completing task:', error);
      }
    });
  }

  onCompleteClick(task: Task): void {
    const important = (task as any).priority === 'high';
    if (important) {
      const confirmed = window.confirm('¿Confirmas marcar esta tarea importante como completada?');
      if (!confirmed) return;
    }
    this.completeTask(task);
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

  private buildWeekOverview(): WeekDaySummary[] {
    const now = new Date();
    const weekStart = new Date(now);
    const currentDay = weekStart.getDay();
    const offsetToMonday = (currentDay + 6) % 7;
    weekStart.setDate(weekStart.getDate() - offsetToMonday);
    weekStart.setHours(0, 0, 0, 0);

    const labels = ['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D'];
    const sourceTasks = [...this.todayTasks, ...this.upcomingTasks];

    return Array.from({ length: 7 }).map((_, index) => {
      const dayDate = new Date(weekStart);
      dayDate.setDate(weekStart.getDate() + index);
      const dayKey = this.formatLocalDate(dayDate);
      const count = sourceTasks.filter(task => this.formatLocalDate(this.getTaskDate(task)) === dayKey).length;
      return {
        label: labels[index],
        count,
        isToday: this.formatLocalDate(dayDate) === this.formatLocalDate(now)
      };
    });
  }

  private getWeekdayLabel(date: Date): string {
    const day = date.getDay();
    if (day === 0) return 'Dom';
    if (day === 1) return 'Lun';
    if (day === 2) return 'Mar';
    if (day === 3) return 'Mié';
    if (day === 4) return 'Jue';
    if (day === 5) return 'Vie';
    return 'Sáb';
  }

  private getTaskDate(task: Task): Date {
    if (task.scheduledDate) {
      return new Date(task.scheduledDate);
    }
    if (task.dueDate) {
      return new Date(task.dueDate);
    }
    return new Date();
  }
}
