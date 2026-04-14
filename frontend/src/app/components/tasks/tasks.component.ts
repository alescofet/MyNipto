import { Component, OnDestroy, OnInit } from '@angular/core';
import { CreateTaskData, TaskService, UpdateTaskData } from '../../services/task.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, Subscription, forkJoin } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { CompletionService } from '../../services/completion.service';
import { Household } from '../../models/household.model';
import { HouseholdService } from '../../services/household.service';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificationService } from '../../services/notification.service';
import { Task } from '../../models/task.model';
import { UserService } from '../../services/user.service';

interface TaskFilter {
  search: string;
}

interface TaskStats {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
  completionRate: number;
}

type BasicTaskCategory =
  | 'gatos'
  | 'cocina'
  | 'limpieza'
  | 'basura'
  | 'ropa'
  | 'compras'
  | 'bano'
  | 'dormitorio'
  | 'salon'
  | 'mantenimiento'
  | 'jardin'
  | 'coche'
  | 'suelos';

@Component({
  selector: 'app-tasks',
  standalone: false,
  templateUrl: './tasks.component.html',
  styleUrls: ['./tasks.component.scss']
})
export class TasksComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Data properties
  tasks: Task[] = [];
  filteredTasks: Task[] = [];
  categories: string[] = [
    'gatos',
    'cocina',
    'limpieza',
    'basura',
    'ropa',
    'compras',
    'bano',
    'dormitorio',
    'salon',
    'mantenimiento',
    'jardin',
    'coche',
    'suelos'
  ];
  rooms: string[] = []; // Keep for backward compatibility
  emojis: string[] = [];
  householdMembers: any[] = [];
  currentUser: any = null;
  activeHousehold: Household | null = null;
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
  requireManualApproval = false;
  pendingCompletionTaskIds = new Set<string>();
  creatingBasicTasks = false;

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
  basicTaskTemplates: Array<{ title: string; category: BasicTaskCategory; points: number; interval: 'daily' | 'weekly' | 'monthly' }> = [
    { title: 'Colocar la compra', category: 'compras', points: 11, interval: 'weekly' },
    { title: 'Comprar filtro de la Brita', category: 'compras', points: 6, interval: 'monthly' },
    { title: 'Hacer la compra online', category: 'compras', points: 11, interval: 'weekly' },
    { title: 'Ir a comprar', category: 'compras', points: 11, interval: 'weekly' },

    { title: 'Limpiar el baño grande', category: 'bano', points: 33, interval: 'weekly' },
    { title: 'Limpiar el baño pequeño', category: 'bano', points: 33, interval: 'weekly' },

    { title: 'Cambiar mantel', category: 'cocina', points: 6, interval: 'weekly' },
    { title: 'Guardar zapatos', category: 'dormitorio', points: 6, interval: 'weekly' },
    { title: 'Inflar el puf', category: 'salon', points: 6, interval: 'monthly' },
    { title: 'Limpiar enchufes y interruptores', category: 'mantenimiento', points: 33, interval: 'monthly' },
    { title: 'Limpiar mueble', category: 'salon', points: 22, interval: 'weekly' },
    { title: 'Limpiar sofá', category: 'salon', points: 11, interval: 'weekly' },
    { title: 'Limpiar zapatero', category: 'salon', points: 22, interval: 'monthly' },
    { title: 'Ordenar el salón', category: 'salon', points: 6, interval: 'weekly' },
    { title: 'Pasar el plumero', category: 'limpieza', points: 6, interval: 'weekly' },
    { title: 'Rellenar agua radiadores', category: 'mantenimiento', points: 11, interval: 'monthly' },

    { title: 'Limpiar cubo de basura', category: 'basura', points: 6, interval: 'weekly' },
    { title: 'Tirar la basura', category: 'basura', points: 6, interval: 'daily' },

    { title: 'Cambiar toallas y trapos cocina', category: 'cocina', points: 6, interval: 'weekly' },
    { title: 'Doblar la ropa', category: 'ropa', points: 17, interval: 'weekly' },
    { title: 'Lavar fundas exteriores', category: 'ropa', points: 33, interval: 'monthly' },
    { title: 'Lavar sábanas y toallas', category: 'ropa', points: 17, interval: 'weekly' },
    { title: 'Limpiar filtro de lavadora 6meses', category: 'mantenimiento', points: 11, interval: 'monthly' },
    { title: 'Limpiar lavadora', category: 'mantenimiento', points: 28, interval: 'monthly' },
    { title: 'Poner una lavadora', category: 'ropa', points: 17, interval: 'weekly' },
    { title: 'Vaciar la cesta de la ropa sucia', category: 'ropa', points: 6, interval: 'weekly' },

    { title: 'Aspirar Niro', category: 'coche', points: 11, interval: 'monthly' },
    { title: 'Aspirar Peugeot', category: 'coche', points: 11, interval: 'monthly' },
    { title: 'Hinchar ruedas Niro', category: 'coche', points: 6, interval: 'monthly' },
    { title: 'Hinchar ruedas Peugeot', category: 'coche', points: 6, interval: 'monthly' },
    { title: 'Lavar Niro', category: 'coche', points: 22, interval: 'monthly' },
    { title: 'Lavar Peugeot', category: 'coche', points: 22, interval: 'monthly' },
    { title: 'Llevar/Traer del taller Niro', category: 'coche', points: 11, interval: 'monthly' },
    { title: 'Llevar/Traer del taller Peugeot', category: 'coche', points: 11, interval: 'monthly' },

    { title: 'Reparar 15 min', category: 'mantenimiento', points: 6, interval: 'weekly' },
    { title: 'Reparar 30 min', category: 'mantenimiento', points: 17, interval: 'weekly' },
    { title: 'Reparar 60min', category: 'mantenimiento', points: 33, interval: 'monthly' },
    { title: 'Reponer/rellenar jabón, papel y botes', category: 'bano', points: 6, interval: 'weekly' },

    { title: 'Cambiar agua 🌻', category: 'jardin', points: 6, interval: 'weekly' },
    { title: 'Cambiar agua 🌿', category: 'jardin', points: 6, interval: 'weekly' },
    { title: 'Cortar el césped', category: 'jardin', points: 33, interval: 'monthly' },
    { title: 'Cuidar el jardín', category: 'jardin', points: 33, interval: 'weekly' },
    { title: 'Fertilizar cítricos con abono', category: 'jardin', points: 6, interval: 'monthly' },
    { title: 'Fertilizar plantas con abono', category: 'jardin', points: 28, interval: 'monthly' },
    { title: 'Regar el potus', category: 'jardin', points: 6, interval: 'weekly' },
    { title: 'Regar hierba gatera', category: 'jardin', points: 6, interval: 'weekly' },
    { title: 'Regar la lengua de suegra', category: 'jardin', points: 6, interval: 'weekly' },
    { title: 'Regar la planta del dinero', category: 'jardin', points: 6, interval: 'weekly' },
    { title: 'Regar las suculentas', category: 'jardin', points: 6, interval: 'weekly' },

    { title: 'Cortar las uñas', category: 'gatos', points: 11, interval: 'monthly' },
    { title: 'Dar lata a los michis', category: 'gatos', points: 11, interval: 'weekly' },
    { title: 'Desparasitación Kai', category: 'gatos', points: 11, interval: 'monthly' },
    { title: 'Desparasitación Oshi', category: 'gatos', points: 11, interval: 'monthly' },
    { title: 'Lavar areneros', category: 'gatos', points: 22, interval: 'weekly' },
    { title: 'Lavar camas', category: 'gatos', points: 33, interval: 'monthly' },
    { title: 'Limpiar areneros', category: 'gatos', points: 6, interval: 'daily' },
    { title: 'Limpiar comedero', category: 'gatos', points: 11, interval: 'weekly' },
    { title: 'Limpiar esterilla del agua', category: 'gatos', points: 6, interval: 'weekly' },
    { title: 'Limpiar rascadores', category: 'gatos', points: 22, interval: 'monthly' },
    { title: 'Limpiar sábanas y toallas de los michis', category: 'gatos', points: 22, interval: 'weekly' },

    { title: 'Cambiar las sábanas', category: 'dormitorio', points: 22, interval: 'weekly' },
    { title: 'Hacer la cama', category: 'dormitorio', points: 6, interval: 'daily' },
    { title: 'Limpiar colchón', category: 'dormitorio', points: 33, interval: 'monthly' },
    { title: 'Ordenar habitación', category: 'dormitorio', points: 11, interval: 'weekly' }
  ];
  basicCategoryFilters: Array<{ category: BasicTaskCategory; icon: string; label: string }> = [
    { category: 'gatos', icon: 'pets', label: 'Gatos' },
    { category: 'cocina', icon: 'restaurant', label: 'Cocina' },
    { category: 'limpieza', icon: 'cleaning_services', label: 'Limpieza' },
    { category: 'basura', icon: 'delete', label: 'Basura' },
    { category: 'ropa', icon: 'checkroom', label: 'Ropa' }
  ];
  selectedBasicCategories = new Set<BasicTaskCategory>(['gatos', 'cocina', 'limpieza', 'basura', 'ropa']);
  selectedFilterCategories = new Set<BasicTaskCategory>(['gatos', 'cocina', 'limpieza', 'basura', 'ropa']);

  constructor(
    private taskService: TaskService,
    private authService: AuthService,
    private userService: UserService,
    private completionService: CompletionService,
    private householdService: HouseholdService,
    private fb: FormBuilder,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private notificationService: NotificationService
  ) {
    this.initializeForms();
  }

  ngOnInit(): void {
    // Get current user for non-household specific logic if any
    this.authService.getCurrentUser().pipe(takeUntil(this.destroy$)).subscribe(user => {
      this.currentUser = user;
    });

    // Subscribe to active household
    this.householdService.activeHousehold$
      .pipe(takeUntil(this.destroy$))
      .pipe(distinctUntilChanged((prev, curr) => (prev?._id || '') === (curr?._id || '')))
      .subscribe(household => {
        this.activeHousehold = household;
        if (household) {
          this.loadData(household._id);
        } else {
          this.tasks = [];
          this.filteredTasks = [];
          this.householdMembers = [];
          this.error = 'No hay un hogar activo seleccionado';
        }
      });

    this.setupFilterSubscription();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForms(): void {
    this.filterForm = this.fb.group({
      search: ['']
    });

    this.taskForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      category: ['limpieza', Validators.required],
      emoji: [''],
      points: [10, [Validators.required, Validators.min(1), Validators.max(100)]],
      interval: ['weekly', Validators.required],
      assignedTo: [''],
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

  private loadData(householdId: string): void {
    this.loading = true;
    this.error = null;

    forkJoin({
      tasks: this.taskService.getTasks(householdId),
      rooms: this.taskService.getRooms(householdId),
      emojis: this.taskService.getEmojis(householdId),
      settings: this.taskService.getHouseholdSettings(householdId)
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (data) => {
        const rawTasks = data.tasks.success ? data.tasks.data : [];
        this.tasks = (rawTasks || []).map(task => this.normalizeTaskForUi(task as any));
        this.rooms = data.rooms;
        this.emojis = data.emojis;
        this.requireManualApproval = !!data.settings?.data?.settings?.requireApproval;

        // Load household members
        if (this.activeHousehold && this.activeHousehold.members && this.activeHousehold.members.length > 0) {
          this.householdMembers = this.normalizeMembers(this.activeHousehold.members as any[], this.currentUser);
        } else {
          this.userService.getHouseholdMembers(householdId).subscribe({
            next: (membersResponse: any) => {
              const data = membersResponse?.data;
              const raw = Array.isArray(data?.members)
                ? data.members
                : Array.isArray(data)
                  ? data
                  : [];
              this.householdMembers = this.normalizeMembers(raw, this.currentUser);
            },
            error: (error: any) => {
              console.error('❌ Tasks - Error loading household members:', error);
              this.householdMembers = [];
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
  }

  private normalizeTaskForUi(task: any): Task {
    const normalized: any = { ...(task || {}) };
    const assigned = normalized.assignedTo;
    if (assigned && typeof assigned === 'string') {
      normalized.assignedTo = { _id: assigned, username: '', name: '', email: '' };
    }

    const status = (normalized.status || '').toString().toLowerCase();
    if (status === 'completed') normalized.completed = true;
    if (status === 'pending') normalized.completed = false;

    if (!normalized.category && !normalized.room) {
      const inferred = this.inferCategoryFromTask(normalized);
      normalized.category = inferred;
      normalized.room = inferred;
    }

    if (!normalized.emoji) {
      normalized.emoji = this.getCategoryEmoji(normalized.category || normalized.room);
    }

    if (!normalized.intervalType) {
      normalized.intervalType = this.getIntervalTypeFromTask(normalized);
    }

    return normalized as Task;
  }

  private inferCategoryFromTask(task: any): BasicTaskCategory {
    const text = `${task?.title || task?.name || ''} ${task?.description || ''}`.toLowerCase();
    if (text.includes('gato') || text.includes('arenero') || text.includes('michi') || text.includes('kai') || text.includes('oshi')) return 'gatos';
    if (text.includes('lavadora') || text.includes('ropa') || text.includes('sában') || text.includes('toalla')) return 'ropa';
    if (text.includes('basura') || text.includes('reciclaje') || text.includes('cubo')) return 'basura';
    if (text.includes('cocina') || text.includes('desayuno') || text.includes('compra') || text.includes('nevera') || text.includes('despensa')) return 'cocina';
    return 'limpieza';
  }

  private getIntervalTypeFromTask(task: any): 'daily' | 'weekly' | 'monthly' {
    const recurrence = (task?.recurrenceRule || '').toString().toUpperCase();
    if (recurrence.includes('FREQ=DAILY')) return 'daily';
    if (recurrence.includes('FREQ=MONTHLY')) return 'monthly';
    return 'weekly';
  }

  private normalizeMembers(members: any[], currentUser: any): any[] {
    const result = (members || []).map(m => {
      if (m && m.user && m.user._id) return m.user;
      if (m && m._id && (m.username || m.name || m.email)) return m;
      const id = m?.userId || m?.user?._id || m?._id;
      const username = m?.username || m?.name || '';
      const email = m?.email || '';
      const avatar = m?.avatar || m?.picture || '';
      if (id && currentUser && id === currentUser._id) {
        const mergedUsername = username || currentUser.username || currentUser.name || '';
        const mergedEmail = email || currentUser.email || '';
        const mergedAvatar = avatar || currentUser.avatar || '';
        return { _id: id, username: mergedUsername, email: mergedEmail, avatar: mergedAvatar };
      }
      if (id) return { _id: id, username, email, avatar };
      return null;
    }).filter(Boolean);
    if ((!result || result.length === 0) && currentUser) return [currentUser];
    return result;
  }

  private applyFilters(): void {
    const filters = this.filterForm.value as TaskFilter;
    let filtered = [...this.tasks];

    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(task => {
        const displayName = (task.title || task.name || '').toLowerCase();
        const description = (task.description || '').toLowerCase();
        return displayName.includes(searchTerm) || description.includes(searchTerm);
      });
    }

    if (this.selectedFilterCategories.size > 0) {
      filtered = filtered.filter(task => {
        // Find tags matching our basic categories
        const matchingTags = task.tags?.filter(tag => 
          this.categories.some(c => c === tag)
        );
        
        // If it has matching tags, check if any is in selected filters
        if (matchingTags && matchingTags.length > 0) {
          return matchingTags.some(tag => this.selectedFilterCategories.has(tag as BasicTaskCategory));
        }
        
        // Fallback for legacy tasks
        const category = (task.category || task.room || this.inferCategoryFromTask(task)) as BasicTaskCategory;
        return this.selectedFilterCategories.has(category);
      });
    }

    // Apply sorting
    filtered = this.sortTasks(filtered);

    this.filteredTasks = filtered;
  }

  private isTaskMarkedCompleted(task: Task): boolean {
    const status = ((task as any)?.status || '').toString().toLowerCase();
    if (status === 'completed') return true;
    if (status === 'pending') return false;
    return !!task.completed;
  }

  toggleTaskCategoryFilter(category: BasicTaskCategory): void {
    if (this.selectedFilterCategories.has(category)) {
      this.selectedFilterCategories.delete(category);
    } else {
      this.selectedFilterCategories.add(category);
    }
    this.applyFilters();
  }

  isTaskCategoryFilterSelected(category: BasicTaskCategory): boolean {
    return this.selectedFilterCategories.has(category);
  }

  private sortTasks(tasks: Task[]): Task[] {
    return tasks.sort((a, b) => {
      let comparison = 0;

      switch (this.sortBy) {
        case 'name':
          comparison = (a.title || a.name || '').localeCompare(b.title || b.name || '');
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
    const completed = this.tasks.filter(task => this.isTaskMarkedCompleted(task)).length;
    const overdue = this.tasks.filter(task => !this.isTaskMarkedCompleted(task) && this.isTaskOverdue(task)).length;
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
  private inferPriority(points: number): 'low' | 'medium' | 'high' {
    if (points >= 20) return 'high';
    if (points >= 10) return 'medium';
    return 'low';
  }

  private intervalToRecurrenceRule(interval: 'daily' | 'weekly' | 'monthly' | 'one-time' | string): string | undefined {
    if (interval === 'daily') return 'FREQ=DAILY';
    if (interval === 'weekly') return 'FREQ=WEEKLY';
    if (interval === 'monthly') return 'FREQ=MONTHLY';
    return undefined;
  }

  private resolveTaskStatus(task: Task): 'pending' | 'completed' {
    const explicitStatus = ((task as any)?.status || '').toString().toLowerCase();
    if (explicitStatus === 'completed') return 'completed';
    if (explicitStatus === 'pending') return 'pending';
    return task.completed ? 'completed' : 'pending';
  }

  toggleBasicCategory(category: BasicTaskCategory): void {
    if (this.selectedBasicCategories.has(category)) {
      this.selectedBasicCategories.delete(category);
      return;
    }
    this.selectedBasicCategories.add(category);
  }

  isBasicCategorySelected(category: BasicTaskCategory): boolean {
    return this.selectedBasicCategories.has(category);
  }

  toggleAllBasicCategories(): void {
    const allCategories = this.basicCategoryFilters.map(item => item.category);
    if (this.selectedBasicCategories.size === allCategories.length) {
      this.selectedBasicCategories = new Set<BasicTaskCategory>();
      return;
    }
    this.selectedBasicCategories = new Set<BasicTaskCategory>(allCategories);
  }

  hasSelectedBasicCategories(): boolean {
    return this.selectedBasicCategories.size > 0;
  }

  createBasicTasks(): void {
    const householdId = this.activeHousehold?._id;
    if (!householdId) {
      this.snackBar.open('No se encontró hogar. Únete a un hogar primero.', 'Cerrar', { duration: 4000 });
      return;
    }

    const existingTitles = new Set(
      this.tasks.map(task => this.getTaskName(task).toLowerCase().trim()).filter(Boolean)
    );
    const selectedCategories = Array.from(this.selectedBasicCategories);
    if (selectedCategories.length === 0) {
      this.snackBar.open('Selecciona al menos una categoría', 'Cerrar', { duration: 3000 });
      return;
    }
    const templatesToCreate = this.basicTaskTemplates.filter(
      t => selectedCategories.includes(t.category) && !existingTitles.has(t.title.toLowerCase())
    );

    if (templatesToCreate.length === 0) {
      this.snackBar.open('Las tareas básicas ya están creadas', 'Cerrar', { duration: 3000 });
      return;
    }

    const nowIso = new Date().toISOString();
    this.creatingBasicTasks = true;

    const requests = templatesToCreate.map(template => {
      const taskData: CreateTaskData = {
        title: template.title,
        description: `Tarea básica: ${template.title}`,
        points: template.points,
        assignedTo: undefined,
        dueDate: nowIso,
        priority: this.inferPriority(template.points),
        tags: [template.category],
        recurrenceRule: this.intervalToRecurrenceRule(template.interval),
        emoji: this.getCategoryEmoji(template.category),
        category: template.category,
        room: template.category
      };
      return this.taskService.createTask(householdId, taskData);
    });

    forkJoin(requests).pipe(takeUntil(this.destroy$)).subscribe({
      next: (responses) => {
        const createdTasks = responses
          .filter(response => response?.success && response?.data)
          .map(response => response.data);
        this.tasks = [...this.tasks, ...createdTasks];
        this.applyFilters();
        this.calculateStats();
        this.creatingBasicTasks = false;
        this.snackBar.open(`Se crearon ${createdTasks.length} tareas básicas`, 'Cerrar', { duration: 3500 });
      },
      error: () => {
        this.creatingBasicTasks = false;
        this.snackBar.open('No se pudieron crear las tareas básicas', 'Cerrar', { duration: 3500 });
      }
    });
  }

  createTask(): void {
    const householdId = this.activeHousehold?._id;

    if (this.taskForm.valid && householdId) {
      const formValue = this.taskForm.value;
      const recurrenceRule = this.intervalToRecurrenceRule(formValue.interval);
      const taskData: CreateTaskData = {
        title: formValue.name, // Map 'name' to 'title'
        description: formValue.description || `Tarea de ${formValue.category}`,
        points: formValue.points,
        assignedTo: formValue.assignedTo || undefined,
        dueDate: formValue.startingDate ? new Date(formValue.startingDate).toISOString() : undefined,
        priority: this.inferPriority(formValue.points),
        tags: [formValue.category].filter(Boolean),
        recurrenceRule,
        emoji: this.getCategoryEmoji(formValue.category),
        category: formValue.category,
        room: formValue.category
      };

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
    } else if (!householdId) {
      this.snackBar.open('No se encontró hogar. Por favor, únete a un hogar primero.', 'Cerrar', { duration: 5000 });
    } else {
      this.markFormGroupTouched(this.taskForm);
    }
  }

  editTask(task: Task): void {
    this.editingTask = task;
    this.taskForm.patchValue({
      name: (task.title || task.name || ''), // Handle both 'title' and 'name' fields
      description: task.description || '',
      category: task.category || task.room || 'limpieza', // Use category or room as fallback
      points: task.points,
      interval: task.automation?.intervalType || task.intervalType || 'weekly',
      assignedTo: task.assignedTo?._id,
      startingDate: task.scheduledDate ? new Date(task.scheduledDate) : (task.dueDate ? new Date(task.dueDate) : new Date())
    });
    this.showCreateForm = true;
  }

  updateTask(): void {
    const householdId = this.activeHousehold?._id;

    if (this.taskForm.valid && this.editingTask && householdId) {
      const formValue = this.taskForm.value;
      const recurrenceRule = this.intervalToRecurrenceRule(formValue.interval);
      const updateData: UpdateTaskData = {
        title: formValue.name,
        description: formValue.description || `Tarea de ${formValue.category}`,
        points: formValue.points,
        assignedTo: formValue.assignedTo || undefined,
        dueDate: formValue.startingDate ? new Date(formValue.startingDate).toISOString() : undefined,
        priority: this.inferPriority(formValue.points),
        tags: [formValue.category].filter(Boolean),
        recurrenceRule,
        status: this.resolveTaskStatus(this.editingTask)
      };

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
    } else if (!householdId) {
      this.snackBar.open('No se encontró hogar. Por favor, únete a un hogar primero.', 'Cerrar', { duration: 5000 });
    } else {
      this.markFormGroupTouched(this.taskForm);
    }
  }

  deleteTask(task: Task): void {
    const householdId = this.activeHousehold?._id;

    if (confirm(`¿Estás seguro de que quieres eliminar "${(task.title || task.name || '')}"?`) && householdId) {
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
    if (!this.taskService.canCompleteTask(task)) {
      this.snackBar.open('Esta tarea no puede completarse esta semana', 'Cerrar', { duration: 3000 });
      return;
    }
    if (this.isTaskMarkedCompleted(task) || task.ui?.processing) {
      this.snackBar.open('Esta tarea ya está completada o en proceso', 'Cerrar', { duration: 3000 });
      return;
    }

    try {
      const store = JSON.parse(localStorage.getItem('recentCompletions') || '[]');
      const today = new Date();
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
      const hasToday = store.some((e: any) => e.taskId === task._id && new Date(e.at) >= start && new Date(e.at) <= end);
      if (hasToday) {
        this.snackBar.open('Tarea ya completada hoy', 'Cerrar', { duration: 3000 });
        return;
      }
    } catch {}

    const householdId = this.activeHousehold?._id;
    if (!householdId) {
      this.snackBar.open('No se encontró hogar. Únete a un hogar primero.', 'Cerrar', { duration: 3000 });
      return;
    }

    if (this.taskService.canCompleteTask(task) && householdId) {
      if (this.requireManualApproval) {
        if (task._id) {
          this.pendingCompletionTaskIds.add(task._id);
        }
        this.completionService.completeTask(householdId, {
          taskId: task._id!,
          notes: '',
          requiresApproval: true
        }).pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.snackBar.open('Tarea enviada para aprobación del hogar', 'Cerrar', { duration: 3000 });
              this.notificationService.addNotification(
                'task',
                'Tarea enviada a validación',
                `"${task.title}" está pendiente de aprobación`
              );
              this.refresh();
            },
            error: (error) => {
              if (task._id) {
                this.pendingCompletionTaskIds.delete(task._id);
              }
              const msg = (error && (error.message || '')) || '';
              if (msg.includes('ya completada') || msg.toLowerCase().includes('completada')) {
                this.snackBar.open('Tarea ya completada hoy', 'Cerrar', { duration: 3000 });
              } else {
                this.snackBar.open('No se pudo enviar la tarea para aprobación', 'Cerrar', { duration: 3000 });
              }
            }
          });
        return;
      }

      const prevCompleted = task.completed;
      const prevCompletedAt = task.completedAt;
      task.ui = { ...(task.ui || {}), processing: true };
      task.completed = true;
      this.applyFilters();

      this.completionService.completeTask(householdId, {
        taskId: task._id!,
        notes: ''
      }).pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (resp) => {
            task.completedAt = new Date().toISOString();
            try {
              const store = JSON.parse(localStorage.getItem('recentCompletions') || '[]');
              store.unshift({ taskId: task._id, completionId: resp?.data?._id, at: task.completedAt });
              localStorage.setItem('recentCompletions', JSON.stringify(store.slice(0, 20)));
            } catch {}
            task.ui = { ...(task.ui || {}), processing: false };
            this.applyFilters();
            this.calculateStats();
            const ref = this.snackBar.open(`¡Tarea "${(task.title || task.name || '')}" completada! +${task.points} puntos`, 'Deshacer', { duration: 5000 });
            this.notificationService.addNotification(
              'task',
              'Tarea completada',
              `Completaste "${task.title}" y sumaste ${task.points} puntos`
            );
            ref.onAction().pipe(takeUntil(this.destroy$)).subscribe(() => {
              const store = JSON.parse(localStorage.getItem('recentCompletions') || '[]');
              const entry = store.find((e: any) => e.taskId === task._id);
              task.ui = { ...(task.ui || {}), processing: true };
              if (entry?.completionId) {
                this.completionService.deleteCompletion(entry.completionId).subscribe({
                  next: () => {
                    task.completed = false;
                    task.completedAt = undefined as any;
                    task.ui = { ...(task.ui || {}), processing: false };
                    const updatedStore = store.filter((e: any) => e.completionId !== entry.completionId);
                    localStorage.setItem('recentCompletions', JSON.stringify(updatedStore));
                    this.applyFilters();
                    this.calculateStats();
                    this.snackBar.open('Completado deshecho', 'Cerrar', { duration: 3000 });
                  },
                  error: () => {
                    task.ui = { ...(task.ui || {}), processing: false };
                    this.snackBar.open('No se pudo deshacer', 'Cerrar', { duration: 3000 });
                  }
                });
              }
            });
          },
          error: (error) => {
            const msg = (error && (error.message || '')) || '';
            if (msg.includes('ya completada') || msg.toLowerCase().includes('completada')) {
              this.snackBar.open('Tarea ya completada hoy', 'Cerrar', { duration: 3000 });
            } else {
              this.snackBar.open('Error al completar la tarea', 'Cerrar', { duration: 3000 });
            }
            task.completed = prevCompleted;
            task.completedAt = prevCompletedAt;
            task.ui = { ...(task.ui || {}), processing: false };
            this.applyFilters();
          }
        });
    }
  }

  onCompleteClick(task: Task): void {
    const important = (task as any).priority === 'high';
    if (important) {
      const confirmed = window.confirm('¿Confirmas marcar esta tarea importante como completada?');
      if (!confirmed) return;
    }
    this.completeTask(task);
  }

  // UI helpers
  showCreateTaskForm(): void {
    this.showCreateForm = true;
    this.editingTask = null;
    this.taskForm.reset({
      category: 'limpieza',
      points: 10,
      interval: 'weekly',
      startingDate: new Date(),
      assignedTo: ''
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
      search: ''
    });
    this.selectedFilterCategories = new Set<BasicTaskCategory>(['gatos', 'cocina', 'limpieza', 'basura', 'ropa']);
    this.applyFilters();
  }

  refresh(): void {
    if (this.activeHousehold) {
      this.loadData(this.activeHousehold._id);
    }
  }

  // Utility methods
  isTaskOverdue(task: Task): boolean {
    if (!task.dueDate) return false;
    return new Date(task.dueDate) < new Date() && !this.isTaskMarkedCompleted(task);
  }

  getTaskStatusClass(task: Task): string {
    if (task._id && this.pendingCompletionTaskIds.has(task._id)) return 'pending';
    if (this.isTaskMarkedCompleted(task)) return 'completed';
    if (this.isTaskOverdue(task)) return 'overdue';
    return 'pending';
  }

  getTaskStatusText(task: Task): string {
    if (task._id && this.pendingCompletionTaskIds.has(task._id)) return 'Pendiente de aprobación';
    if (this.isTaskMarkedCompleted(task)) return 'Completado';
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

  getUserName(userId: string): string {
    if (!userId || !this.householdMembers) return 'Usuario Desconocido';

    const user = this.householdMembers.find(member => member._id === userId);
    if (!user) return 'Usuario Desconocido';

    return user.username || user.name || 'Usuario Desconocido';
  }

  // Helper to consistently get the display name of a task
  getTaskName(task: Task): string {
    return (task.title || task.name || '').toString();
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
