import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { TaskService, CreateTaskData, UpdateTaskData } from '../../services/task.service';
import { Task } from '../../models/task.model';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { CompletionService } from '../../services/completion.service';

interface TaskFilter {
  search: string;
  category: string;
  room: string; // Keep for backward compatibility
  emoji: string;
  assignedTo: string;
  status: 'all' | 'pending' | 'completed' | 'overdue';
  intervalType: string;
}

interface TaskStats {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
  completionRate: number;
}

@Component({
  selector: 'app-tasks',
  templateUrl: './tasks.component.html',
  styleUrls: ['./tasks.component.scss']
})
export class TasksComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Data properties
  tasks: Task[] = [];
  filteredTasks: Task[] = [];
  categories: string[] = ['gatos', 'cocina', 'limpieza', 'basura', 'ropa'];
  rooms: string[] = []; // Keep for backward compatibility
  emojis: string[] = [];
  householdMembers: any[] = [];
  currentUser: any = null;
  taskStats: TaskStats = {
    total: 0,
    pending: 0,
    completed: 0,
    overdue: 0,
    completionRate: 0
  }

  // Helper method to get emoji based on category
  getCategoryEmoji(category: string | undefined): string {
    if (!category) return '📝';
    const categoryEmojis: { [key: string]: string } = {
      'gatos': '🐱',
      'cocina': '🍳',
      'limpieza': '🧹',
      'basura': '🗑️',
      'ropa': '👕'
    };
    return categoryEmojis[category.toLowerCase()] || '📝';
  };

  // UI state
  loading = false;
  error: string | null = null;
  showCreateForm = false;
  editingTask: Task | null = null;
  selectedTasks: Task[] = [];

  // Forms
  filterForm!: FormGroup;
  taskForm!: FormGroup;

  // Filter options
  statusOptions = [
    { value: 'all', label: 'Todas las Tareas' },
    { value: 'pending', label: 'Pendientes' },
    { value: 'completed', label: 'Completadas' },
    { value: 'overdue', label: 'Vencidas' }
  ];

  intervalOptions = [
    { value: '', label: 'Todos los Intervalos' },
    { value: 'daily', label: 'Diario' },
    { value: 'weekly', label: 'Semanal' },
    { value: 'monthly', label: 'Mensual' }
  ];

  // View options
  viewMode: 'list' | 'grid' = 'list';
  sortBy: 'name' | 'dueDate' | 'points' | 'assignedTo' = 'dueDate';
  sortDirection: 'asc' | 'desc' = 'asc';

  constructor(
    private taskService: TaskService,
    private authService: AuthService,
    private userService: UserService,
    private completionService: CompletionService,
    private fb: FormBuilder,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {
    this.initializeForms();
  }

  ngOnInit(): void {
    this.loadData();
    this.setupFilterSubscription();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForms(): void {
    this.filterForm = this.fb.group({
      search: [''],
      category: [''],
      room: [''], // Keep for backward compatibility
      emoji: [''],
      assignedTo: [''],
      status: ['all'],
      intervalType: ['']
    });

    this.taskForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      category: ['limpieza', Validators.required],
      points: [10, [Validators.required, Validators.min(1), Validators.max(100)]],
      interval: ['weekly', Validators.required],
      assignedTo: ['', Validators.required],
      startingDate: [new Date(), Validators.required]
    });
  }

  private setupFilterSubscription(): void {
    this.filterForm.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.applyFilters();
      });
  }

  private loadData(): void {
    this.loading = true;
    this.error = null;

    // First get current user to get household ID
    this.authService.getCurrentUser().pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response) => {
        this.currentUser = response.data.user;
        // Fix: User has households array, not household property
        const households = response?.data?.user?.households;
        const household = households && households.length > 0 ? households[0] : null;
        if (household) {
          const householdId = typeof household === 'string' ? household : (household as any)._id;
          
          forkJoin({
            tasks: this.taskService.getTasks(householdId),
            rooms: this.taskService.getRooms(householdId),
            emojis: this.taskService.getEmojis(householdId)
          }).pipe(
            takeUntil(this.destroy$)
          ).subscribe({
            next: (data) => {
              this.tasks = data.tasks.success ? data.tasks.data : [];
              this.rooms = data.rooms;
              this.emojis = data.emojis;
              
              // Load household members
              if (typeof household === 'object' && (household as any).members) {
                this.householdMembers = (household as any).members || [];
              } else {
                // Load members separately if household is just an ID
                this.userService.getHouseholdMembers(householdId).subscribe({
                  next: (membersResponse: any) => {
                    // Fix: Backend returns { data: { members: [...] } }
                    this.householdMembers = membersResponse.data.members || [];
                  },
                  error: (error: any) => {
                    console.error('Error loading household members:', error);
                  }
                });
              }
              
              this.applyFilters();
              this.calculateStats();
              this.loading = false;
            },
            error: (error) => {
              this.error = 'Error al cargar las tareas. Por favor, inténtalo de nuevo.';
              this.loading = false;
              console.error('Error loading tasks:', error);
            }
          });
        } else {
          this.error = 'No se encontró hogar. Por favor, únete a un hogar primero.';
          this.loading = false;
        }
      },
      error: (error) => {
        this.error = 'Error al cargar los datos del usuario. Por favor, inténtalo de nuevo.';
        this.loading = false;
        console.error('Error loading user:', error);
      }
    });
  }

  private applyFilters(): void {
    const filters = this.filterForm.value as TaskFilter;
    let filtered = [...this.tasks];

    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(task => 
        task.name.toLowerCase().includes(searchTerm) ||
        task.description?.toLowerCase().includes(searchTerm)
      );
    }

    // Category filter
    if (filters.category) {
      filtered = filtered.filter(task => task.category === filters.category || task.room === filters.category);
    }

    // Room filter (backward compatibility)
    if (filters.room) {
      filtered = filtered.filter(task => task.room === filters.room || task.category === filters.room);
    }

    // Emoji filter
    if (filters.emoji) {
      filtered = filtered.filter(task => task.emoji === filters.emoji);
    }

    // Assigned to filter
    if (filters.assignedTo) {
      filtered = filtered.filter(task => task.assignedTo?._id === filters.assignedTo);
    }

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(task => {
        switch (filters.status) {
          case 'pending':
            return !task.isCompleted && !this.isTaskOverdue(task);
          case 'completed':
            return task.isCompleted;
          case 'overdue':
            return !task.isCompleted && this.isTaskOverdue(task);
          default:
            return true;
        }
      });
    }

    // Interval type filter
    if (filters.intervalType) {
      filtered = filtered.filter(task => task.intervalType === filters.intervalType);
    }

    // Apply sorting
    filtered = this.sortTasks(filtered);

    this.filteredTasks = filtered;
  }

  private sortTasks(tasks: Task[]): Task[] {
    return tasks.sort((a, b) => {
      let comparison = 0;

      switch (this.sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'dueDate':
          const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
          const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
          comparison = dateA - dateB;
          break;
        case 'points':
          comparison = a.points - b.points;
          break;
        case 'assignedTo':
          const nameA = a.assignedTo?.username || a.assignedTo?.name || '';
          const nameB = b.assignedTo?.username || b.assignedTo?.name || '';
          comparison = nameA.localeCompare(nameB);
          break;
      }

      return this.sortDirection === 'desc' ? -comparison : comparison;
    });
  }

  private calculateStats(): void {
    const total = this.tasks.length;
    const completed = this.tasks.filter(task => task.isCompleted).length;
    const overdue = this.tasks.filter(task => !task.isCompleted && this.isTaskOverdue(task)).length;
    const pending = total - completed - overdue;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    this.taskStats = {
      total,
      pending,
      completed,
      overdue,
      completionRate
    };
  }

  // Task operations
  createTask(): void {
    if (this.taskForm.valid && this.currentUser?.household?._id) {
      const formValue = this.taskForm.value;
      const taskData: CreateTaskData = {
        title: formValue.name, // Map 'name' to 'title'
        description: `Category: ${formValue.category}`, // Use category as description
        emoji: this.getCategoryEmoji(formValue.category),
        category: formValue.category, // Use new category field
        room: formValue.category, // Keep for backward compatibility
        points: formValue.points,
        assignedTo: formValue.assignedTo,
        automation: {
          enabled: true,
          interval: formValue.interval,
          intervalValue: 1 // Default to 1 for simplified interval
        },
        scheduledDate: formValue.startingDate ? new Date(formValue.startingDate).toISOString() : undefined
      };
      const householdId = this.currentUser.household._id;
      
      this.taskService.createTask(householdId, taskData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => {
            if (response.success) {
              this.tasks.push(response.data);
              this.applyFilters();
              this.calculateStats();
              this.cancelCreate();
              this.snackBar.open('¡Tarea creada exitosamente!', 'Cerrar', { duration: 3000 });
            } else {
              this.snackBar.open('Error al crear la tarea. Por favor, inténtalo de nuevo.', 'Cerrar', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open('Error al crear la tarea. Por favor, inténtalo de nuevo.', 'Cerrar', { duration: 3000 });
            console.error('Error creating task:', error);
          }
        });
    } else {
      this.markFormGroupTouched(this.taskForm);
    }
  }

  editTask(task: Task): void {
    this.editingTask = task;
    this.taskForm.patchValue({
      name: task.title || task.name, // Handle both 'title' and 'name' fields
      category: task.category || task.room || 'limpieza', // Use category or room as fallback
      points: task.points,
      interval: task.automation?.intervalType || task.intervalType || 'weekly',
      assignedTo: task.assignedTo?._id,
      startingDate: task.scheduledDate ? new Date(task.scheduledDate) : (task.dueDate ? new Date(task.dueDate) : new Date())
    });
    this.showCreateForm = true;
  }

  updateTask(): void {
    if (this.taskForm.valid && this.editingTask && this.currentUser?.household?._id) {
      const formValue = this.taskForm.value;
      const updateData: UpdateTaskData = {
        title: formValue.name, // Map 'name' to 'title'
        description: `Category: ${formValue.category}`, // Use category as description
        emoji: this.getCategoryEmoji(formValue.category),
        category: formValue.category, // Use new category field
        room: formValue.category, // Keep for backward compatibility
        points: formValue.points,
        assignedTo: formValue.assignedTo,
        automation: {
          enabled: true,
          interval: formValue.interval,
          intervalValue: 1 // Default to 1 for simplified interval
        },
        scheduledDate: formValue.startingDate ? new Date(formValue.startingDate).toISOString() : undefined
      };
      const householdId = this.currentUser.household._id;
      
      this.taskService.updateTask(householdId, this.editingTask._id!, updateData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedTask) => {
            const index = this.tasks.findIndex(t => t._id === updatedTask.data._id);
            if (index !== -1) {
              this.tasks[index] = updatedTask.data;
              this.applyFilters();
              this.calculateStats();
            }
            this.cancelEdit();
            this.snackBar.open('¡Tarea actualizada exitosamente!', 'Cerrar', { duration: 3000 });
          },
          error: (error) => {
            this.snackBar.open('Error al actualizar la tarea. Por favor, inténtalo de nuevo.', 'Cerrar', { duration: 3000 });
            console.error('Error updating task:', error);
          }
        });
    } else {
      this.markFormGroupTouched(this.taskForm);
    }
  }

  deleteTask(task: Task): void {
    if (confirm(`¿Estás seguro de que quieres eliminar "${task.name}"?`) && this.currentUser?.household?._id) {
      const householdId = this.currentUser.household._id;
      
      this.taskService.deleteTask(householdId, task._id!)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.tasks = this.tasks.filter(t => t._id !== task._id);
            this.applyFilters();
            this.calculateStats();
            this.snackBar.open('¡Tarea eliminada exitosamente!', 'Cerrar', { duration: 3000 });
          },
          error: (error) => {
            this.snackBar.open('Error al eliminar la tarea. Por favor, inténtalo de nuevo.', 'Cerrar', { duration: 3000 });
            console.error('Error deleting task:', error);
          }
        });
    }
  }

  completeTask(task: Task): void {
    if (this.taskService.canCompleteTask(task) && this.currentUser?.household) {
      this.completionService.completeTask(this.currentUser.household, {
        taskId: task._id!,
        notes: ''
      }).pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            task.isCompleted = true;
            this.applyFilters();
            this.calculateStats();
            this.snackBar.open(`¡Tarea "${task.name}" completada! +${task.points} puntos`, 'Cerrar', { duration: 3000 });
          },
          error: (error) => {
            this.snackBar.open('Error al completar la tarea. Por favor, inténtalo de nuevo.', 'Cerrar', { duration: 3000 });
            console.error('Error completing task:', error);
          }
        });
    }
  }

  // UI helpers
  showCreateTaskForm(): void {
    this.showCreateForm = true;
    this.editingTask = null;
    this.taskForm.reset({
      category: 'limpieza',
      points: 10,
      interval: 'weekly',
      startingDate: new Date()
    });
  }

  cancelCreate(): void {
    this.showCreateForm = false;
    this.taskForm.reset();
  }

  cancelEdit(): void {
    this.showCreateForm = false;
    this.editingTask = null;
    this.taskForm.reset();
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === 'list' ? 'grid' : 'list';
  }

  changeSorting(field: string): void {
    if (this.sortBy === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = field as any;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  clearFilters(): void {
    this.filterForm.reset({
      search: '',
      category: '',
      room: '',
      emoji: '',
      assignedTo: '',
      status: 'all',
      intervalType: ''
    });
  }

  refresh(): void {
    this.loadData();
  }

  // Utility methods
  isTaskOverdue(task: Task): boolean {
    if (!task.dueDate) return false;
    return new Date(task.dueDate) < new Date() && !task.isCompleted;
  }

  getTaskStatusClass(task: Task): string {
    if (task.isCompleted) return 'completed';
    if (this.isTaskOverdue(task)) return 'overdue';
    return 'pending';
  }

  getTaskStatusText(task: Task): string {
    if (task.isCompleted) return 'Completado';
    if (this.isTaskOverdue(task)) return 'Vencido';
    return 'Pendiente';
  }

  formatDate(date: Date | string | undefined): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('es-ES', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  getIntervalText(task: Task): string {
    if (!task.intervalType) return 'Una vez';
    const value = (task.intervalValue && task.intervalValue > 1) ? task.intervalValue : '';
    const intervalMap: { [key: string]: string } = {
      'daily': 'diario',
      'weekly': 'semanal',
      'monthly': 'mensual'
    };
    const intervalText = intervalMap[task.intervalType] || task.intervalType;
    return value ? `Cada ${value} ${intervalText}${(task.intervalValue && task.intervalValue > 1) ? 's' : ''}` : `${intervalText.charAt(0).toUpperCase() + intervalText.slice(1)}`;
  }

  trackByTaskId(index: number, task: Task): string {
    return task._id || '';
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  // Form validation helpers
  getFieldError(fieldName: string, form: FormGroup = this.taskForm): string {
    const field = form.get(fieldName);
    if (field?.errors && field.touched) {
      const fieldNames: { [key: string]: string } = {
        'name': 'Nombre',
        'category': 'Categoría',
        'points': 'Puntos',
        'interval': 'Intervalo',
        'assignedTo': 'Asignado a',
        'startingDate': 'Fecha de inicio'
      };
      const translatedFieldName = fieldNames[fieldName] || fieldName;
      if (field.errors['required']) return `${translatedFieldName} es requerido`;
      if (field.errors['minlength']) return `${translatedFieldName} es demasiado corto`;
      if (field.errors['min']) return `${translatedFieldName} debe ser al menos ${field.errors['min'].min}`;
      if (field.errors['max']) return `${translatedFieldName} debe ser como máximo ${field.errors['max'].max}`;
    }
    return '';
  }
}