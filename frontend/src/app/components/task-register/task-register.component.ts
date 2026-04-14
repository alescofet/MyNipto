import { CompletionBatchResult, CompletionService } from '../../services/completion.service';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Observable, Subject, forkJoin, of } from 'rxjs';
import { RegisterableTask, TaskService } from '../../services/task.service';
import { catchError, finalize, map, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { HouseholdService } from '../../services/household.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { UserService } from '../../services/user.service';

interface MemberOption {
  id: string;
  name: string;
  avatar?: string;
}

interface RegisterTaskItem {
  id: string;
  name: string;
  emoji: string;
  points: number;
  category: string;
  completed: boolean;
  selected: boolean;
}

interface CategoryOption {
  key: string;
  emoji: string;
  label: string;
}

interface TaskCategoryGroup {
  key: string;
  emoji: string;
  label: string;
  tasks: RegisterTaskItem[];
}

@Component({
  selector: 'app-task-register',
  standalone: false,
  templateUrl: './task-register.component.html',
  styleUrls: ['./task-register.component.scss']
})
export class TaskRegisterComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  loading = true;
  saving = false;
  error = '';

  householdId = '';
  members: MemberOption[] = [];
  selectedMemberId = '';
  selectedDateMode: 'now' | 'before' = 'now';
  selectedDate = this.formatDateInput(new Date());
  categories: CategoryOption[] = [];
  selectedCategory = 'todos';
  taskItems: RegisterTaskItem[] = [];
  private categoryCatalog: Record<string, { emoji: string; label: string }> = {
    todos: { emoji: '✨', label: 'Todas' },
    ropa: { emoji: '👕', label: 'Ropa' },
    basura: { emoji: '🗑️', label: 'Basura' },
    salon: { emoji: '🛋️', label: 'Salón' },
    bano: { emoji: '🚽', label: 'Baño' },
    dormitorio: { emoji: '🛏️', label: 'Dormitorio' },
    compras: { emoji: '🛒', label: 'Compras' },
    mantenimiento: { emoji: '🔧', label: 'Mantenimiento' },
    jardin: { emoji: '🍀', label: 'Jardín' },
    gatos: { emoji: '🐱', label: 'Gatos' },
    coche: { emoji: '🚗', label: 'Coche' },
    limpieza: { emoji: '🧼', label: 'Limpieza' },
    suelos: { emoji: '🧹', label: 'Suelos' },
    cocina: { emoji: '🍳', label: 'Cocina' }
  };

  constructor(
    private authService: AuthService,
    private householdService: HouseholdService,
    private userService: UserService,
    private taskService: TaskService,
    private completionService: CompletionService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUserValue();
    const activeHousehold = this.householdService.getActiveHouseholdValue();
    if (!user || !activeHousehold?._id) {
      this.error = 'No se encontró un hogar activo';
      this.loading = false;
      return;
    }

    this.householdId = activeHousehold._id;

    this.userService.getHouseholdMembers(this.householdId).pipe(
      map((response: any) => {
        const data = response?.data;
        if (Array.isArray(data?.members)) return data.members;
        if (Array.isArray(data)) return data;
        return [];
      }),
      catchError(() => of([])),
      takeUntil(this.destroy$),
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (members) => {
        this.members = this.normalizeMembers(members, user);
        if (!this.members.length) {
          this.members = [{
            id: user._id,
            name: user.username || user.name || 'Usuario',
            avatar: user.avatar
          }];
        }
        this.selectedMemberId = this.members[0]?.id || '';
        this.refreshRegisterableTasks();
      },
      error: () => {
        this.error = 'No se pudo cargar el formulario de registro';
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  goBack(): void {
    this.router.navigate(['/app']);
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  onMemberSelect(memberId: string): void {
    this.selectedMemberId = memberId;
    this.refreshRegisterableTasks();
  }

  setDateMode(mode: 'now' | 'before'): void {
    this.selectedDateMode = mode;
    if (mode === 'now') {
      this.selectedDate = this.formatDateInput(new Date());
    }
    this.refreshRegisterableTasks();
  }

  onDateInputChange(): void {
    if (this.selectedDateMode === 'before') {
      this.refreshRegisterableTasks();
    }
  }

  toggleTaskSelection(task: RegisterTaskItem): void {
    if (this.saving) {
      return;
    }
    task.selected = !task.selected;
  }

  isSubmitDisabled(): boolean {
    return this.saving || !this.selectedMemberId || this.selectedTasks().length === 0;
  }

  selectedTasks(): RegisterTaskItem[] {
    return this.taskItems.filter(item => item.selected);
  }

  visibleTasks(): RegisterTaskItem[] {
    if (this.selectedCategory === 'todos') {
      return this.taskItems;
    }
    return this.taskItems.filter(item => item.category === this.selectedCategory);
  }

  groupedVisibleTasks(): TaskCategoryGroup[] {
    if (this.selectedCategory !== 'todos') {
      return [];
    }

    const grouped = this.taskItems.reduce<Record<string, RegisterTaskItem[]>>((acc, task) => {
      const key = task.category || 'otros';
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(task);
      return acc;
    }, {});

    const orderedKeys = this.categories.filter(category => category.key !== 'todos').map(category => category.key);
    const allKeys = Array.from(new Set([...orderedKeys, ...Object.keys(grouped)]));

    return allKeys
      .filter(key => grouped[key]?.length)
      .map(key => {
        const meta = this.getCategoryMeta(key);
        return {
          key,
          emoji: meta.emoji,
          label: meta.label,
          tasks: grouped[key]
        };
      });
  }

  submit(): void {
    if (this.isSubmitDisabled()) {
      return;
    }

    const selectedMember = this.members.find(member => member.id === this.selectedMemberId);
    const occurredAt = this.getOccurredAtIso();
    const selected = this.selectedTasks();

    this.saving = true;
    this.completionService.completeTasksBatch(this.householdId, {
      performedByUserId: this.selectedMemberId,
      occurredAt,
      requiresApproval: false,
      source: 'manual_register',
      idempotencyKey: this.generateIdempotencyKey(),
      items: selected.map(task => ({
        taskId: task.id,
        notes: `Registro manual de ${selectedMember?.name || 'miembro'}`
      }))
    }).pipe(
      catchError(() => this.fallbackToSingleRequests(selected, occurredAt, selectedMember?.name || '')),
      takeUntil(this.destroy$),
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (response: any) => {
        const results = this.extractBatchResults(response);
        const accepted = results.filter(item => item.status === 'accepted').length;
        const rejected = results.filter(item => item.status === 'rejected');
        if (!accepted) {
          const firstReason = rejected[0]?.reason ? this.translateReason(rejected[0].reason) : 'No se pudo registrar ninguna tarea';
          this.snackBar.open(firstReason, 'Cerrar', { duration: 3500 });
          return;
        }
        if (rejected.length > 0) {
          this.snackBar.open(`Registradas ${accepted}. Rechazadas ${rejected.length}.`, 'Cerrar', { duration: 3500 });
        } else {
          this.snackBar.open(`Se registraron ${accepted} tarea(s)`, 'Cerrar', { duration: 3000 });
        }
        this.router.navigate(['/app']);
      },
      error: (error) => {
        this.snackBar.open(error?.message || 'Error al registrar tareas', 'Cerrar', { duration: 3000 });
      }
    });
  }

  memberInitials(name: string): string {
    const source = name.trim();
    if (!source) return 'U';
    const parts = source.split(' ').filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
  }

  private normalizeMembers(rawMembers: any[], currentUser: any): MemberOption[] {
    const normalized: MemberOption[] = (rawMembers || [])
      .map(member => {
        const user = member?.user?._id ? member.user : member;
        if (!user?._id) return null;
        return {
          id: user._id,
          name: user.username || user.name || user.email || 'Miembro',
          avatar: user.avatar
        };
      })
      .filter(Boolean) as MemberOption[];

    if (!normalized.some(member => member.id === currentUser?._id) && currentUser?._id) {
      normalized.unshift({
        id: currentUser._id,
        name: currentUser.username || currentUser.name || currentUser.email || 'Usuario',
        avatar: currentUser.avatar
      });
    }

    return normalized;
  }

  private normalizeTasks(rawTasks: RegisterableTask[]): RegisterTaskItem[] {
    return (rawTasks || []).map(task => {
      // Find matching tag or fallback to other properties
      const matchingTag = task.tags?.find((tag: string) => this.getCategoryMeta(tag));
      const rawCategory = matchingTag || task.category || task.room || this.inferCategoryFromTask(task) || 'otros';
      const category = this.normalizeCategoryKey(rawCategory.toString());
      return {
        id: task._id || task.id || '',
        name: task.title || task.name || 'Tarea',
        emoji: task.emoji || this.getCategoryEmoji(category),
        points: task.points || 0,
        category,
        completed: !!task.completed || ((task as any)?.status || '').toLowerCase() === 'completed',
        selected: false
      };
    }).filter(task => !!task.id);
  }

  private inferCategoryFromTask(task: any): string {
    const text = `${task?.title || task?.name || ''} ${task?.description || ''}`.toLowerCase();
    if (text.includes('gato') || text.includes('arenero') || text.includes('michi') || text.includes('kai') || text.includes('oshi')) return 'gatos';
    if (text.includes('lavadora') || text.includes('ropa') || text.includes('sában') || text.includes('toalla')) return 'ropa';
    if (text.includes('basura') || text.includes('reciclaje') || text.includes('cubo')) return 'basura';
    if (text.includes('cocina') || text.includes('desayuno') || text.includes('compra') || text.includes('nevera') || text.includes('despensa')) return 'cocina';
    if (text.includes('baño') || text.includes('ducha') || text.includes('wc')) return 'bano';
    if (text.includes('cama') || text.includes('habitación') || text.includes('dormitorio')) return 'dormitorio';
    if (text.includes('salón') || text.includes('sofa') || text.includes('sofá') || text.includes('mueble')) return 'salon';
    if (text.includes('jardín') || text.includes('plantas') || text.includes('regar') || text.includes('césped')) return 'jardin';
    if (text.includes('coche') || text.includes('taller') || text.includes('ruedas')) return 'coche';
    return 'limpieza';
  }

  private getCategoryEmoji(category: string): string {
    return this.getCategoryMeta(category).emoji;
  }

  private formatDateInput(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private refreshRegisterableTasks(): void {
    if (!this.householdId || !this.selectedMemberId) {
      this.taskItems = [];
      return;
    }

    const date = this.selectedDateMode === 'now' ? this.formatDateInput(new Date()) : this.selectedDate;
    this.taskService.getRegisterableTasks(this.householdId, this.selectedMemberId, date).pipe(
      takeUntil(this.destroy$),
      catchError(() => this.taskService.getTasks(this.householdId).pipe(map(response => ({ success: true, data: response?.data || [] }))))
    ).subscribe({
      next: (response) => {
        const normalized = this.normalizeTasks((response?.data || []) as RegisterableTask[]);
        if (normalized.length === 0) {
          this.taskService.getTasks(this.householdId).pipe(
            takeUntil(this.destroy$),
            map(fallback => this.normalizeTasks((fallback?.data || []) as RegisterableTask[])),
            catchError(() => of([] as RegisterTaskItem[]))
          ).subscribe((fallbackTasks) => {
            this.taskItems = fallbackTasks;
            this.refreshCategoryOptions();
          });
          return;
        }
        this.taskItems = normalized;
        this.refreshCategoryOptions();
      },
      error: () => {
        this.taskItems = [];
        this.refreshCategoryOptions();
      }
    });
  }

  private getOccurredAtIso(): string {
    if (this.selectedDateMode === 'now') {
      return new Date().toISOString();
    }
    const date = new Date(`${this.selectedDate}T12:00:00`);
    return date.toISOString();
  }

  private generateIdempotencyKey(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `reg-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  }

  private extractBatchResults(response: any): CompletionBatchResult[] {
    const candidates = response?.data?.results || response?.results || response?.data || [];
    if (!Array.isArray(candidates)) {
      return [];
    }
    return candidates.map((item: any) => ({
      taskId: item?.taskId || item?.task?._id || '',
      status: item?.status === 'accepted' ? 'accepted' : 'rejected',
      reason: item?.reason || item?.code,
      completionId: item?.completionId || item?.id
    }));
  }

  private fallbackToSingleRequests(selected: RegisterTaskItem[], occurredAt: string, memberName: string): Observable<{ success: boolean; results: CompletionBatchResult[] }> {
    const requests = selected.map(task =>
      this.completionService.completeTask(this.householdId, {
        taskId: task.id,
        performedByUserId: this.selectedMemberId,
        occurredAt,
        source: 'manual_register',
        notes: `Registro manual de ${memberName}`
      }).pipe(
        map((resp: any) => ({
          taskId: task.id,
          status: 'accepted' as const,
          completionId: resp?.data?._id || resp?._id
        })),
        catchError((err: any) => of({
          taskId: task.id,
          status: 'rejected' as const,
          reason: err?.error?.code || err?.error?.message || err?.message || 'unknown'
        }))
      )
    );

    return forkJoin(requests).pipe(
      map((results: CompletionBatchResult[]) => ({ success: true, results }))
    );
  }

  private translateReason(reason: string): string {
    if (reason === 'already_completed') return 'La tarea ya fue registrada';
    if (reason === 'out_of_allowed_week') return 'La fecha está fuera de la semana permitida';
    if (reason === 'forbidden_performer') return 'No tienes permisos para registrar por ese miembro';
    if (reason === 'task_not_in_household') return 'La tarea no pertenece al hogar activo';
    return 'No se pudo registrar la tarea';
  }

  private normalizeCategoryKey(value: string): string {
    const source = (value || 'otros').toString().trim().toLowerCase();
    if (!source) return 'otros';
    const withoutAccents = source.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const compact = withoutAccents.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!compact) return 'otros';
    const aliases: Record<string, string> = {
      habitacion: 'dormitorio',
      habitaciones: 'dormitorio',
      dormitorio_principal: 'dormitorio',
      bricolaje: 'mantenimiento',
      reparaciones: 'mantenimiento',
      bano_principal: 'bano',
      bano_secundario: 'bano',
      jardinera: 'jardin',
      jardineria: 'jardin',
      mascota: 'gatos',
      mascotas: 'gatos'
    };
    return aliases[compact] || compact;
  }

  private getCategoryMeta(category: string): { emoji: string; label: string } {
    const key = this.normalizeCategoryKey(category || 'otros');
    return this.categoryCatalog[key] || { emoji: '📌', label: this.toCategoryLabel(key) };
  }

  private toCategoryLabel(key: string): string {
    return key
      .split('_')
      .map(part => part ? part[0].toUpperCase() + part.slice(1) : '')
      .join(' ');
  }

  private refreshCategoryOptions(): void {
    const discovered = Array.from(new Set(this.taskItems.map(task => this.normalizeCategoryKey(task.category))));
    const preferredOrder = ['todos', 'gatos', 'cocina', 'limpieza', 'suelos', 'basura', 'ropa', 'bano', 'salon', 'dormitorio', 'compras', 'mantenimiento', 'jardin', 'coche'];
    const keys = Array.from(new Set([...preferredOrder, ...discovered]));

    this.categories = keys.map(key => {
      const meta = this.getCategoryMeta(key);
      return { key, emoji: meta.emoji, label: meta.label };
    });

    if (!this.categories.some(category => category.key === this.selectedCategory)) {
      this.selectedCategory = 'todos';
    }
  }
}
