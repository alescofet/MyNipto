import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, forkJoin, of } from 'rxjs';
import { catchError, finalize, map, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { CompletionService } from '../../services/completion.service';
import { HouseholdService } from '../../services/household.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task.service';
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

@Component({
  selector: 'app-task-register',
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
  categories = [
    { key: 'todos', emoji: '✨' },
    { key: 'gatos', emoji: '🐱' },
    { key: 'cocina', emoji: '🍳' },
    { key: 'limpieza', emoji: '🧽' },
    { key: 'basura', emoji: '🗑️' },
    { key: 'ropa', emoji: '👕' }
  ];
  selectedCategory = 'todos';
  taskItems: RegisterTaskItem[] = [];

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

    forkJoin({
      members: this.userService.getHouseholdMembers(this.householdId).pipe(
        map((response: any) => {
          const data = response?.data;
          if (Array.isArray(data?.members)) return data.members;
          if (Array.isArray(data)) return data;
          return [];
        }),
        catchError(() => of([]))
      ),
      tasks: this.taskService.getTasks(this.householdId).pipe(
        map(response => response?.data || []),
        catchError(() => of([]))
      )
    }).pipe(
      takeUntil(this.destroy$),
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: ({ members, tasks }) => {
        this.members = this.normalizeMembers(members, user);
        if (!this.members.length) {
          this.members = [{
            id: user._id,
            name: user.username || user.name || 'Usuario',
            avatar: user.avatar
          }];
        }
        this.selectedMemberId = this.members[0]?.id || '';
        this.taskItems = this.normalizeTasks(tasks as Task[]);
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

  setDateMode(mode: 'now' | 'before'): void {
    this.selectedDateMode = mode;
  }

  toggleTaskSelection(task: RegisterTaskItem): void {
    if (task.completed || this.saving) {
      return;
    }
    task.selected = !task.selected;
  }

  isSubmitDisabled(): boolean {
    return this.saving || !this.selectedMemberId || this.selectedTasks().length === 0;
  }

  selectedTasks(): RegisterTaskItem[] {
    return this.taskItems.filter(item => item.selected && !item.completed);
  }

  visibleTasks(): RegisterTaskItem[] {
    if (this.selectedCategory === 'todos') {
      return this.taskItems;
    }
    return this.taskItems.filter(item => item.category === this.selectedCategory);
  }

  submit(): void {
    if (this.isSubmitDisabled()) {
      return;
    }

    const selectedMember = this.members.find(member => member.id === this.selectedMemberId);
    const completionDate = this.selectedDateMode === 'now' ? this.formatDateInput(new Date()) : this.selectedDate;
    const selected = this.selectedTasks();

    this.saving = true;
    const requests = selected.map(task =>
      this.completionService.completeTask(this.householdId, {
        taskId: task.id,
        notes: `member:${selectedMember?.name || ''};date:${completionDate}`
      }).pipe(catchError(() => of(null)))
    );

    forkJoin(requests).pipe(
      takeUntil(this.destroy$),
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (results) => {
        const successCount = results.filter(Boolean).length;
        if (!successCount) {
          this.snackBar.open('No se pudo registrar ninguna tarea', 'Cerrar', { duration: 3000 });
          return;
        }
        this.snackBar.open(`Se registraron ${successCount} tarea(s)`, 'Cerrar', { duration: 3000 });
        this.router.navigate(['/app']);
      },
      error: () => {
        this.snackBar.open('Error al registrar tareas', 'Cerrar', { duration: 3000 });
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

  private normalizeTasks(rawTasks: Task[]): RegisterTaskItem[] {
    return (rawTasks || []).map(task => {
      const category = task.category || this.inferCategory(task);
      return {
        id: task._id || '',
        name: task.title || task.name || 'Tarea',
        emoji: task.emoji || this.getCategoryEmoji(category),
        points: task.points || 0,
        category,
        completed: !!task.completed || ((task as any)?.status || '').toLowerCase() === 'completed',
        selected: false
      };
    }).filter(task => !!task.id);
  }

  private inferCategory(task: Task): string {
    const text = `${task.title || ''} ${task.description || ''}`.toLowerCase();
    if (text.includes('gato') || text.includes('arenero')) return 'gatos';
    if (text.includes('lavadora') || text.includes('ropa') || text.includes('sában')) return 'ropa';
    if (text.includes('basura') || text.includes('reciclaje')) return 'basura';
    if (text.includes('cocina') || text.includes('desayuno') || text.includes('compra') || text.includes('nevera')) return 'cocina';
    return 'limpieza';
  }

  private getCategoryEmoji(category: string): string {
    if (category === 'gatos') return '🐱';
    if (category === 'ropa') return '👕';
    if (category === 'basura') return '🗑️';
    if (category === 'cocina') return '🍳';
    return '🧽';
  }

  private formatDateInput(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
