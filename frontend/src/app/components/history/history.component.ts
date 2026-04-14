import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

import { AuthService } from '../../services/auth.service';
import { CompletionService } from '../../services/completion.service';
import { HouseholdService } from '../../services/household.service';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { UserService } from '../../services/user.service';
import { forkJoin } from 'rxjs';

interface HistoryFilter {
  dateFrom?: Date;
  dateTo?: Date;
  status?: string;
  assignedTo?: string;
  emoji?: string;
  search?: string;
}

interface HistoryStats {
  totalCompleted: number;
  totalPoints: number;
  averagePoints: number;
  completionsByUser: { [key: string]: number };
  pointsByUser: { [key: string]: number };
  completionsByEmoji: { [key: string]: number };
}

@Component({
  selector: 'app-history',
  standalone: false,
  templateUrl: './history.component.html',
  styleUrls: ['./history.component.scss']
})
export class HistoryComponent implements OnInit {
  completedTasks: any[] = [];
  filteredTasks: any[] = [];
  householdMembers: any[] = [];
  availableEmojis: string[] = [];

  filterForm: FormGroup;
  stats: HistoryStats = {
    totalCompleted: 0,
    totalPoints: 0,
    averagePoints: 0,
    completionsByUser: {},
    pointsByUser: {},
    completionsByEmoji: {}
  };

  loading = false;
  error: string | null = null;

  // Make Object available in template
  Object = Object;

  // View options
  viewMode: 'list' | 'timeline' = 'list';
  sortBy: 'date' | 'points' | 'user' = 'date';
  sortDirection: 'asc' | 'desc' = 'desc';

  // Pagination
  pageSize = 20;
  currentPage = 0;
  totalPages = 0;

  constructor(
    private taskService: TaskService,
    private completionService: CompletionService,
    private authService: AuthService,
    private userService: UserService,
    private router: Router,
    private fb: FormBuilder,
    private householdService: HouseholdService
  ) {
    this.filterForm = this.fb.group({
      dateFrom: [''],
      dateTo: [''],
      status: ['completed'],
      assignedTo: [''],
      emoji: [''],
      search: ['']
    });
  }

  ngOnInit(): void {
    this.loadHistoryData();
    this.setupFilterSubscription();
  }

  private loadHistoryData(): void {
    this.loading = true;
    this.error = null;

    const user = this.authService.getCurrentUserValue();
    const activeHousehold = this.householdService.getActiveHouseholdValue();

    if (!user || !activeHousehold) {
      this.error = 'Usuario no encontrado o no es parte de un hogar activo';
      this.loading = false;
      return;
    }

    const householdId = activeHousehold._id;

    forkJoin({
      completions: this.completionService.getCompletions(householdId, { limit: 200 }),
      householdMembers: this.userService.getHouseholdMembers(householdId)
    }).subscribe({
      next: (data) => {
        const rawCompletions = (data.completions as any)?.data?.completions
          || (data.completions as any)?.data
          || (data.completions as any)
          || [];

        this.completedTasks = rawCompletions.map((c: any) => ({
          name: c.task?.title || '',
          emoji: c.task?.emoji || '',
          assignedTo: c.completedBy || c.user || null,
          points: c.pointsEarned || c.task?.points || 0,
          completedAt: c.completedAt,
          status: 'completed',
          description: ''
        }));

        this.householdMembers = (data.householdMembers as any)?.data || [];
        this.extractAvailableEmojis();
        this.applyFilters();
        this.calculateStats();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading history data:', error);
        this.error = 'Error al cargar los datos del historial';
        this.loading = false;
      }
    });
  }

  private setupFilterSubscription(): void {
    this.filterForm.valueChanges.subscribe(() => {
      this.applyFilters();
      this.calculateStats();
    });
  }

  private extractAvailableEmojis(): void {
    const emojis = new Set<string>();
    this.completedTasks.forEach(task => {
      if (task.emoji) {
        emojis.add(task.emoji);
      }
    });
    this.availableEmojis = Array.from(emojis).sort();
  }

  applyFilters(): void {
    const filters = this.filterForm.value as HistoryFilter;
    let filtered = [...this.completedTasks];

    // Date range filter
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filtered = filtered.filter(task =>
        new Date(task.completedAt) >= fromDate
      );
    }

    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999); // End of day
      filtered = filtered.filter(task =>
        new Date(task.completedAt) <= toDate
      );
    }

    // Status filter
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(task => task.status === filters.status);
    }

    // Assigned user filter
    if (filters.assignedTo) {
      filtered = filtered.filter(task => task.assignedTo?._id === filters.assignedTo);
    }

    // Emoji filter
    if (filters.emoji) {
      filtered = filtered.filter(task => task.emoji === filters.emoji);
    }

    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(task =>
        task.name.toLowerCase().includes(searchTerm) ||
        (task.description && task.description.toLowerCase().includes(searchTerm))
      );
    }

    // Apply sorting
    this.sortTasks(filtered);

    this.filteredTasks = filtered;
    this.updatePagination();
  }

  private sortTasks(tasks: any[]): void {
    tasks.sort((a, b) => {
      let comparison = 0;

      switch (this.sortBy) {
        case 'date':
          comparison = new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime();
          break;
        case 'points':
          comparison = a.points - b.points;
          break;
        case 'user':
          const userA = this.getUserName(a.assignedTo);
          const userB = this.getUserName(b.assignedTo);
          comparison = userA.localeCompare(userB);
          break;
      }

      return this.sortDirection === 'desc' ? -comparison : comparison;
    });
  }

  private calculateStats(): void {
    const stats: HistoryStats = {
      totalCompleted: this.filteredTasks.length,
      totalPoints: 0,
      averagePoints: 0,
      completionsByUser: {},
      pointsByUser: {},
      completionsByEmoji: {}
    };

    this.filteredTasks.forEach(task => {
      stats.totalPoints += task.points || 0;

      // Count by user
      const userId = task.assignedTo?._id;
      if (userId) {
        stats.completionsByUser[userId] = (stats.completionsByUser[userId] || 0) + 1;
        stats.pointsByUser[userId] = (stats.pointsByUser[userId] || 0) + (task.points || 0);
      }

      // Count by emoji
      if (task.emoji) {
        stats.completionsByEmoji[task.emoji] = (stats.completionsByEmoji[task.emoji] || 0) + 1;
      }
    });

    stats.averagePoints = stats.totalCompleted > 0 ?
      Math.round(stats.totalPoints / stats.totalCompleted * 100) / 100 : 0;

    this.stats = stats;
  }

  private updatePagination(): void {
    this.totalPages = Math.ceil(this.filteredTasks.length / this.pageSize);
    if (this.currentPage >= this.totalPages) {
      this.currentPage = Math.max(0, this.totalPages - 1);
    }
  }

  // UI Helper Methods
  getUserName(userId: string): string {
    const user = this.householdMembers.find(member => member._id === userId);
    return user ? user.name : 'Usuario Desconocido';
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getRelativeDate(date: string): string {
    const now = new Date();
    const taskDate = new Date(date);
    const diffTime = now.getTime() - taskDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7) return `hace ${diffDays} días`;
    if (diffDays < 30) return `hace ${Math.floor(diffDays / 7)} semanas`;
    if (diffDays < 365) return `hace ${Math.floor(diffDays / 30)} meses`;
    return `hace ${Math.floor(diffDays / 365)} años`;
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'completed': return '#4caf50';
      case 'partial': return '#ff9800';
      case 'missed': return '#f44336';
      default: return '#666';
    }
  }

  getPaginatedTasks(): any[] {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return this.filteredTasks.slice(startIndex, endIndex);
  }

  // Event Handlers
  onSortChange(sortBy: 'date' | 'points' | 'user'): void {
    if (this.sortBy === sortBy) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = sortBy;
      this.sortDirection = 'desc';
    }
    this.applyFilters();
  }

  onViewModeChange(mode: 'list' | 'timeline'): void {
    this.viewMode = mode;
  }

  onPageChange(page: number): void {
    this.currentPage = page;
  }

  clearFilters(): void {
    this.filterForm.reset({
      status: 'completed'
    });
    this.currentPage = 0;
  }

  exportHistory(): void {
    // Prepare data for export
    const exportData = this.filteredTasks.map(task => ({
      'Task Name': task.name,
      'Emoji': task.emoji || '',
      'Assigned To': this.getUserName(task.assignedTo),
      'Points': task.points,
      'Completed At': this.formatDate(task.completedAt),
      'Status': task.status,
      'Description': task.description || ''
    }));

    // Convert to CSV
    const headers = Object.keys(exportData[0] || {});
    const csvContent = [
      headers.join(','),
      ...exportData.map(row =>
        headers.map(header => `"${row[header as keyof typeof row] || ''}"`).join(',')
      )
    ].join('\n');

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `task-history-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  refresh(): void {
    this.loadHistoryData();
  }

  navigateToTasks(): void {
    this.router.navigate(['/app/tasks']);
  }

  navigateToDashboard(): void {
    this.router.navigate(['/app']);
  }
}
