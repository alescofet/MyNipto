import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

import { AuthService } from '../../services/auth.service';
import { HouseholdService } from '../../services/household.service';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { UserService } from '../../services/user.service';
import { forkJoin } from 'rxjs';

interface StatsFilter {
  period: 'week' | 'month' | 'quarter' | 'year';
  dateFrom?: Date;
  dateTo?: Date;
}

interface UserStats {
  userId: string;
  name: string;
  totalTasks: number;
  completedTasks: number;
  totalPoints: number;
  averagePoints: number;
  completionRate: number;
  streak: number;
  favoriteEmoji: string;
  tasksByEmoji: { [key: string]: number };
  pointsByEmoji: { [key: string]: number };
  weeklyProgress: number[];
  monthlyProgress: number[];
}

interface HouseholdStats {
  totalTasks: number;
  completedTasks: number;
  totalPoints: number;
  averageCompletionRate: number;
  mostActiveUser: string;
  mostProductiveDay: string;
  mostPopularEmoji: string;
  taskDistribution: { [key: string]: number };
  pointDistribution: { [key: string]: number };
  completionTrends: { date: string; completed: number; total: number }[];
  emojiStats: { emoji: string; count: number; points: number }[];
}

@Component({
  selector: 'app-stats',
  standalone: false,
  templateUrl: './stats.component.html',
  styleUrls: ['./stats.component.scss']
})
export class StatsComponent implements OnInit {
  userStats: UserStats[] = [];
  householdStats: HouseholdStats = {
    totalTasks: 0,
    completedTasks: 0,
    totalPoints: 0,
    averageCompletionRate: 0,
    mostActiveUser: '',
    mostProductiveDay: '',
    mostPopularEmoji: '',
    taskDistribution: {},
    pointDistribution: {},
    completionTrends: [],
    emojiStats: []
  };

  householdMembers: any[] = [];
  tasks: any[] = [];
  completedTasks: any[] = [];

  filterForm: FormGroup;
  loading = false;
  error: string | null = null;

  // Chart data
  userComparisonData: any[] = [];
  completionTrendData: any[] = [];
  emojiDistributionData: any[] = [];
  weeklyProgressData: any[] = [];
  effortBalanceScore = 100;
  effortBalanceLabel = 'Excelente';

  // View options
  selectedView: number = 0; // 0: overview, 1: users, 2: trends, 3: emojis
  selectedUser: string | null = null;

  // Make Math available in template
  Math = Math;

  constructor(
    private taskService: TaskService,
    private authService: AuthService,
    private userService: UserService,
    private router: Router,
    private fb: FormBuilder,
    private householdService: HouseholdService
  ) {
    this.filterForm = this.fb.group({
      period: ['month'],
      dateFrom: [''],
      dateTo: ['']
    });
  }

  ngOnInit(): void {
    this.loadStatsData();
    this.setupFilterSubscription();
  }

  private loadStatsData(): void {
    this.loading = true;
    this.error = null;

    const user = this.authService.getCurrentUserValue();
    const activeHousehold = this.householdService.getActiveHouseholdValue();

    if (!user || !activeHousehold) {
      this.error = 'Usuario no encontrado o no pertenece a un hogar activo';
      this.loading = false;
      return;
    }

    const householdId = activeHousehold._id;
    forkJoin({
      tasks: this.taskService.getTasks(householdId),
      completedTasks: this.taskService.getTasks(householdId, { status: 'completed' }),
      householdMembers: this.userService.getHouseholdMembers(householdId)
    }).subscribe({
      next: (data) => {
        this.tasks = data.tasks?.data || [];
        this.completedTasks = data.completedTasks?.data || [];
        this.householdMembers = data.householdMembers?.data || [];
        this.calculateStats();
        this.prepareChartData();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading stats data:', error);
        this.error = 'Error al cargar los datos de estadísticas';
        this.loading = false;
      }
    });
  }

  private setupFilterSubscription(): void {
    this.filterForm.valueChanges.subscribe(() => {
      this.calculateStats();
      this.prepareChartData();
    });
  }

  private calculateStats(): void {
    const filters = this.filterForm.value as StatsFilter;
    const filteredTasks = this.filterTasksByPeriod(this.tasks, filters);
    const filteredCompletedTasks = this.filterTasksByPeriod(this.completedTasks, filters);

    // Calculate user stats
    this.userStats = this.householdMembers.map(member => {
      const userTasks = filteredTasks.filter(task => task.assignedTo?._id === member._id);
      const userCompletedTasks = filteredCompletedTasks.filter(task => task.assignedTo?._id === member._id);

      const totalPoints = userCompletedTasks.reduce((sum, task) => sum + (task.points || 0), 0);
      const completionRate = userTasks.length > 0 ?
        (userCompletedTasks.length / userTasks.length) * 100 : 0;

      const tasksByEmoji = this.groupByEmoji(userCompletedTasks, 'count');
      const pointsByEmoji = this.groupByEmoji(userCompletedTasks, 'points');
      const favoriteEmoji = this.getMostFrequentEmoji(tasksByEmoji);

      return {
        userId: member._id,
        name: member.name,
        totalTasks: userTasks.length,
        completedTasks: userCompletedTasks.length,
        totalPoints,
        averagePoints: userCompletedTasks.length > 0 ?
          Math.round(totalPoints / userCompletedTasks.length * 100) / 100 : 0,
        completionRate: Math.round(completionRate * 100) / 100,
        streak: this.calculateStreak(member._id, filteredCompletedTasks),
        favoriteEmoji,
        tasksByEmoji,
        pointsByEmoji,
        weeklyProgress: this.calculateWeeklyProgress(member._id, filteredCompletedTasks),
        monthlyProgress: this.calculateMonthlyProgress(member._id, filteredCompletedTasks)
      };
    });

    // Calculate household stats
    this.householdStats = {
      totalTasks: filteredTasks.length,
      completedTasks: filteredCompletedTasks.length,
      totalPoints: filteredCompletedTasks.reduce((sum, task) => sum + (task.points || 0), 0),
      averageCompletionRate: this.userStats.length > 0 ?
        this.userStats.reduce((sum, user) => sum + user.completionRate, 0) / this.userStats.length : 0,
      mostActiveUser: this.getMostActiveUser(),
      mostProductiveDay: this.getMostProductiveDay(filteredCompletedTasks),
      mostPopularEmoji: this.getMostPopularEmoji(filteredCompletedTasks),
      taskDistribution: this.calculateTaskDistribution(),
      pointDistribution: this.calculatePointDistribution(),
      completionTrends: this.calculateCompletionTrends(filteredTasks, filteredCompletedTasks),
      emojiStats: this.calculateEmojiStats(filteredCompletedTasks)
    };
    this.updateEffortBalance();
  }

  private updateEffortBalance(): void {
    if (this.userStats.length <= 1) {
      this.effortBalanceScore = 100;
      this.effortBalanceLabel = 'Excelente';
      return;
    }

    const values = this.userStats.map(user => user.completedTasks);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + Math.pow(value - avg, 2), 0) / values.length;
    const std = Math.sqrt(variance);
    const normalized = avg > 0 ? std / avg : 1;
    const score = Math.max(0, Math.min(100, Math.round(100 - normalized * 100)));
    this.effortBalanceScore = score;
    this.effortBalanceLabel = score >= 80 ? 'Excelente' : score >= 60 ? 'Bueno' : score >= 40 ? 'Mejorable' : 'Desbalanceado';
  }

  private filterTasksByPeriod(tasks: any[], filters: StatsFilter): any[] {
    let filtered = [...tasks];
    const now = new Date();
    let startDate: Date;

    // Apply period filter
    switch (filters.period) {
      case 'week':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        break;
      case 'quarter':
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        break;
      case 'year':
        startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        break;
      default:
        startDate = new Date(0);
    }

    // Apply custom date range if provided
    if (filters.dateFrom) {
      startDate = new Date(filters.dateFrom);
    }

    const endDate = filters.dateTo ? new Date(filters.dateTo) : now;

    return filtered.filter(task => {
      const taskDate = new Date(task.completedAt || task.createdAt || task.dueDate);
      return taskDate >= startDate && taskDate <= endDate;
    });
  }

  private groupByEmoji(tasks: any[], type: 'count' | 'points'): { [key: string]: number } {
    const grouped: { [key: string]: number } = {};

    tasks.forEach(task => {
      if (task.emoji) {
        if (!grouped[task.emoji]) {
          grouped[task.emoji] = 0;
        }
        grouped[task.emoji] += type === 'count' ? 1 : (task.points || 0);
      }
    });

    return grouped;
  }

  private getMostFrequentEmoji(emojiCounts: { [key: string]: number }): string {
    let maxCount = 0;
    let mostFrequent = '';

    Object.entries(emojiCounts).forEach(([emoji, count]) => {
      if (count > maxCount) {
        maxCount = count;
        mostFrequent = emoji;
      }
    });

    return mostFrequent;
  }

  private calculateStreak(userId: string, completedTasks: any[]): number {
    const userTasks = completedTasks
      .filter(task => task.assignedTo === userId)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    for (const task of userTasks) {
      const taskDate = new Date(task.completedAt);
      taskDate.setHours(0, 0, 0, 0);

      const daysDiff = Math.floor((currentDate.getTime() - taskDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysDiff === streak) {
        streak++;
      } else if (daysDiff > streak) {
        break;
      }
    }

    return streak;
  }

  private calculateWeeklyProgress(userId: string, completedTasks: any[]): number[] {
    const progress = new Array(7).fill(0);
    const now = new Date();

    completedTasks
      .filter(task => task.assignedTo === userId)
      .forEach(task => {
        const taskDate = new Date(task.completedAt);
        const daysDiff = Math.floor((now.getTime() - taskDate.getTime()) / (1000 * 60 * 60 * 24));

        if (daysDiff >= 0 && daysDiff < 7) {
          progress[6 - daysDiff]++;
        }
      });

    return progress;
  }

  private calculateMonthlyProgress(userId: string, completedTasks: any[]): number[] {
    const progress = new Array(30).fill(0);
    const now = new Date();

    completedTasks
      .filter(task => task.assignedTo === userId)
      .forEach(task => {
        const taskDate = new Date(task.completedAt);
        const daysDiff = Math.floor((now.getTime() - taskDate.getTime()) / (1000 * 60 * 60 * 24));

        if (daysDiff >= 0 && daysDiff < 30) {
          progress[29 - daysDiff]++;
        }
      });

    return progress;
  }

  private getMostActiveUser(): string {
    if (this.userStats.length === 0) return '';

    const mostActive = this.userStats.reduce((prev, current) =>
      current.completedTasks > prev.completedTasks ? current : prev
    );

    return mostActive.name;
  }

  private getMostProductiveDay(completedTasks: any[]): string {
    const dayCount: { [key: string]: number } = {};
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

    completedTasks.forEach(task => {
      const day = new Date(task.completedAt).getDay();
      const dayName = days[day];
      dayCount[dayName] = (dayCount[dayName] || 0) + 1;
    });

    let maxCount = 0;
    let mostProductive = '';

    Object.entries(dayCount).forEach(([day, count]) => {
      if (count > maxCount) {
        maxCount = count;
        mostProductive = day;
      }
    });

    return mostProductive;
  }

  private getMostPopularEmoji(completedTasks: any[]): string {
    const emojiCounts = this.groupByEmoji(completedTasks, 'count');
    return this.getMostFrequentEmoji(emojiCounts);
  }

  private calculateTaskDistribution(): { [key: string]: number } {
    const distribution: { [key: string]: number } = {};

    this.userStats.forEach(user => {
      distribution[user.name] = user.completedTasks;
    });

    return distribution;
  }

  private calculatePointDistribution(): { [key: string]: number } {
    const distribution: { [key: string]: number } = {};

    this.userStats.forEach(user => {
      distribution[user.name] = user.totalPoints;
    });

    return distribution;
  }

  private calculateCompletionTrends(allTasks: any[], completedTasks: any[]): { date: string; completed: number; total: number }[] {
    const trends: { [key: string]: { completed: number; total: number } } = {};

    // Group by date
    allTasks.forEach(task => {
      const date = new Date(task.createdAt || task.dueDate).toISOString().split('T')[0];
      if (!trends[date]) {
        trends[date] = { completed: 0, total: 0 };
      }
      trends[date].total++;
    });

    completedTasks.forEach(task => {
      const date = new Date(task.completedAt).toISOString().split('T')[0];
      if (trends[date]) {
        trends[date].completed++;
      }
    });

    return Object.entries(trends)
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private calculateEmojiStats(completedTasks: any[]): { emoji: string; count: number; points: number }[] {
    const emojiData: { [key: string]: { count: number; points: number } } = {};

    completedTasks.forEach(task => {
      if (task.emoji) {
        if (!emojiData[task.emoji]) {
          emojiData[task.emoji] = { count: 0, points: 0 };
        }
        emojiData[task.emoji].count++;
        emojiData[task.emoji].points += task.points || 0;
      }
    });

    return Object.entries(emojiData)
      .map(([emoji, data]) => ({ emoji, ...data }))
      .sort((a, b) => b.count - a.count);
  }

  private prepareChartData(): void {
    // User comparison data
    this.userComparisonData = this.userStats.map(user => ({
      name: user.name,
      completed: user.completedTasks,
      points: user.totalPoints,
      rate: user.completionRate
    }));

    // Completion trend data
    this.completionTrendData = this.householdStats.completionTrends.map(trend => ({
      date: new Date(trend.date).toLocaleDateString(),
      completed: trend.completed,
      total: trend.total,
      rate: trend.total > 0 ? (trend.completed / trend.total) * 100 : 0
    }));

    // Emoji distribution data
    this.emojiDistributionData = this.householdStats.emojiStats.map(stat => ({
      name: stat.emoji,
      value: stat.count,
      points: stat.points
    }));

    // Weekly progress data
    const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    this.weeklyProgressData = days.map((day, index) => {
      const dayData: any = { day };
      this.userStats.forEach(user => {
        dayData[user.name] = user.weeklyProgress[index] || 0;
      });
      return dayData;
    });
  }

  // UI Helper Methods
  getUserName(userId: string): string {
    const user = this.householdMembers.find(member => member._id === userId);
    return user ? user.name : 'Usuario Desconocido';
  }

  formatPercentage(value: number): string {
    return `${Math.round(value)}%`;
  }

  getSelectedUserStats(): UserStats | null {
    if (!this.selectedUser) return null;
    return this.userStats.find(user => user.userId === this.selectedUser) || null;
  }

  // Event Handlers
  onViewChange(view: number): void {
    this.selectedView = view;
  }

  onUserSelect(userId: string): void {
    this.selectedUser = this.selectedUser === userId ? null : userId;
  }

  onPeriodChange(): void {
    // Filter subscription will handle the recalculation
  }

  refresh(): void {
    this.loadStatsData();
  }

  exportStats(): void {
    const exportData = {
      householdStats: this.householdStats,
      userStats: this.userStats,
      generatedAt: new Date().toISOString(),
      period: this.filterForm.value.period
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `household-stats-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  navigateToDashboard(): void {
    this.router.navigate(['/app']);
  }

  navigateToTasks(): void {
    this.router.navigate(['/app/tasks']);
  }
}
