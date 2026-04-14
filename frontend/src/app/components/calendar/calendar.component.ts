import { Component, OnDestroy, OnInit } from '@angular/core';

import { AuthService } from '../../services/auth.service';
import { CompletionService } from '../../services/completion.service';
import { HouseholdService } from '../../services/household.service';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task.service';
import { User } from '../../models/user.model';
import { forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  tasks: Task[];
  dayNumber: number;
}

interface CalendarWeek {
  days: CalendarDay[];
}

@Component({
  selector: 'app-calendar',
  standalone: false,
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss']
})
export class CalendarComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  currentDate = new Date();
  selectedDate: Date | null = null;
  weeks: CalendarWeek[] = [];
  tasks: Task[] = [];
  completions: any[] = [];
  selectedDateTasks: Task[] = [];

  user: User | null = null;
  loading = false;
  error = '';

  weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  months = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  constructor(
    private taskService: TaskService,
    private authService: AuthService,
    private dialog: MatDialog,
    private completionService: CompletionService,
    private householdService: HouseholdService
  ) {
    console.log('Calendar - *** CONSTRUCTOR CALLED ***');
    console.log('Calendar - Constructor timestamp:', new Date().toISOString());
    console.log('Calendar - TaskService exists:', !!this.taskService);
    console.log('Calendar - AuthService exists:', !!this.authService);
    console.log('Calendar - Dialog exists:', !!this.dialog);
  }

  ngOnInit(): void {
    console.log('Calendar - *** ngOnInit STARTED ***');
    console.log('Calendar - Window location:', window.location.href);
    console.log('Calendar - Component instance:', this);

    this.currentDate = new Date();
    console.log('Calendar - Current date set to:', this.currentDate);

    // Check if authService exists
    console.log('Calendar - AuthService exists:', !!this.authService);
    console.log('Calendar - AuthService.currentUser$ exists:', !!this.authService?.currentUser$);

    // Check localStorage FIRST
    console.log('Calendar - *** CHECKING LOCALSTORAGE FIRST ***');
    const token = localStorage.getItem('mynipto_token');
    const userStr = localStorage.getItem('mynipto_user');
    console.log('Calendar - Token exists:', !!token);
    console.log('Calendar - Token value (first 20 chars):', token ? token.substring(0, 20) + '...' : 'null');
    console.log('Calendar - User string exists:', !!userStr);
    console.log('Calendar - User string value:', userStr);

    if (token && userStr) {
      try {
        const storedUser = JSON.parse(userStr);
        console.log('Calendar - *** PARSED STORED USER ***:', storedUser);
        console.log('Calendar - Stored user type:', typeof storedUser);
        console.log('Calendar - Stored user has _id:', !!storedUser._id);
        console.log('Calendar - Stored user has households:', !!storedUser.households);
        console.log('Calendar - Stored user households:', storedUser.households);

        if (storedUser && storedUser._id) {
          console.log('Calendar - *** SETTING USER FROM LOCALSTORAGE ***');
          this.user = storedUser;
          console.log('Calendar - User set to:', this.user);
          console.log('Calendar - *** CALLING loadCalendarData() FROM LOCALSTORAGE ***');
          this.loadCalendarData();
          return; // Exit early if we have user from localStorage
        }
      } catch (error) {
        console.error('Calendar - Error parsing stored user:', error);
      }
    } else {
      console.log('Calendar - No token or user in localStorage');
    }

    // Use observable pattern as fallback
    console.log('Calendar - *** TRYING OBSERVABLE PATTERN ***');
    this.authService.currentUser$.pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (user) => {
        console.log('Calendar - *** USER SUBSCRIPTION TRIGGERED ***');
        console.log('Calendar - User subscription value:', user);
        console.log('Calendar - User type:', typeof user);
        console.log('Calendar - User is null:', user === null);
        console.log('Calendar - User is undefined:', user === undefined);
        console.log('Calendar - User truthy:', !!user);

        if (user) {
          console.log('Calendar - *** USER FOUND IN SUBSCRIPTION ***');
          console.log('Calendar - User details:', user);
          this.user = user;
          console.log('Calendar - *** CALLING loadCalendarData() FROM SUBSCRIPTION ***');
          this.loadCalendarData();
        } else {
          console.log('Calendar - No user found in subscription');
        }
      },
      error: (error) => {
        console.error('Calendar - *** ERROR IN USER SUBSCRIPTION ***:', error);
      },
      complete: () => {
        console.log('Calendar - User subscription completed');
      }
    });

    // Also try to get current user directly as final fallback
    console.log('Calendar - *** TRYING DIRECT getCurrentUser() ***');
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        console.log('Calendar - *** DIRECT getCurrentUser() RESPONSE ***:', user);

        if (user) {
          console.log('Calendar - *** USER FOUND DIRECTLY ***:', user);
          if (!this.user) {
            console.log('Calendar - *** SETTING USER AND CALLING loadCalendarData() FROM DIRECT ***');
            this.user = user;
            this.loadCalendarData();
          } else {
            console.log('Calendar - User already set, skipping direct call');
          }
        } else {
          console.log('Calendar - No user found in direct call');
        }
      },
      error: (error) => {
        console.error('Calendar - *** ERROR IN DIRECT getCurrentUser() ***:', error);
      }
    });

    console.log('Calendar - *** ngOnInit COMPLETED ***');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCalendarData(): void {
    console.log('Calendar - loadCalendarData() called');

    if (!this.user) {
      console.log('Calendar - No user found, setting error');
      this.error = 'Usuario no autenticado';
      return;
    }

    const activeHousehold = this.householdService.getActiveHouseholdValue();
    if (!activeHousehold) {
      console.log('Calendar - No active household found, setting error');
      this.error = 'No se encontró hogar activo. Por favor únete o crea un hogar.';
      return;
    }

    const householdId = activeHousehold._id;
    console.log('Calendar - Household ID extracted:', householdId);

    this.loading = true;
    this.error = '';

    // Get start and end dates for the current month view
    const startDate = this.getMonthStartDate();
    const endDate = this.getMonthEndDate();

    console.log('Calendar - Date range calculated:', {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      currentDate: this.currentDate.toISOString()
    });

    const filters = {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    };
    console.log('Calendar - API call filters:', filters);
    console.log('Calendar - About to call taskService.getTasks()');

    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];
    forkJoin({
      calendar: this.taskService.getTasksForCalendar(householdId, startStr, endStr),
      completions: this.completionService.getCompletions(householdId, { startDate: startStr, endDate: endStr })
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (resp) => {
        this.tasks = resp.calendar.data || [];
        this.completions = (resp.completions as any)?.data || [];
        console.log('Calendar - tasks:', this.tasks.length, 'completions:', this.completions.length);
        this.generateCalendar();
        this.updateSelectedDateTasks();
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Error al cargar los datos del calendario';
        this.loading = false;
        console.error('Calendar - Error loading calendar/completions:', error);
      }
    });
  }

  private generateCalendar(): void {
    console.log('Calendar - generateCalendar() called');
    console.log('Calendar - Current date:', this.currentDate);
    console.log('Calendar - Current date ISO:', this.currentDate.toISOString());
    console.log('Calendar - Current month:', this.currentDate.getMonth());
    console.log('Calendar - Current year:', this.currentDate.getFullYear());

    const startDate = this.getMonthStartDate();
    const endDate = this.getMonthEndDate();

    console.log('Calendar - Month start date:', startDate.toISOString());
    console.log('Calendar - Month end date:', endDate.toISOString());

    this.weeks = [];
    let currentWeek: CalendarDay[] = [];

    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const dayTasks = this.getTasksForDate(new Date(date));

      const calendarDay: CalendarDay = {
        date: new Date(date),
        isCurrentMonth: date.getMonth() === this.currentDate.getMonth(),
        isToday: this.isToday(new Date(date)),
        isSelected: this.isSelectedDate(new Date(date)),
        tasks: dayTasks,
        dayNumber: date.getDate()
      };

      currentWeek.push(calendarDay);

      if (currentWeek.length === 7) {
        this.weeks.push({ days: currentWeek });
        currentWeek = [];
      }
    }

    if (currentWeek.length > 0) {
      this.weeks.push({ days: currentWeek });
    }
  }

  private getMonthStartDate(): Date {
    const start = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
    const dayOfWeek = start.getDay();
    start.setDate(start.getDate() - dayOfWeek);
    return start;
  }

  private getMonthEndDate(): Date {
    const end = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 0);
    const dayOfWeek = end.getDay();
    end.setDate(end.getDate() + (6 - dayOfWeek));
    return end;
  }

  private getTasksForDate(date: Date): Task[] {
    const dateStr = this.formatLocalDate(date);
    console.log('Calendar - Getting tasks for date:', dateStr);
    const filteredTasks = this.tasks.filter(task => {
      // Check both scheduledDate and automation.nextDueDate
      let taskDate = null;

      if (task.scheduledDate) {
        taskDate = this.formatLocalDate(new Date(task.scheduledDate));
        console.log(`Calendar - Task "${task.title}" has scheduledDate:`, task.scheduledDate, '-> formatted:', taskDate);
      } else if (task.automation?.nextDueDate) {
        taskDate = this.formatLocalDate(new Date(task.automation.nextDueDate));
        console.log(`Calendar - Task "${task.title}" has nextDueDate:`, task.automation.nextDueDate, '-> formatted:', taskDate);
      }

      if (!taskDate) {
        console.log('Calendar - Task has no date:', task.title || task.name);
        return false;
      }

      const matches = taskDate === dateStr;
      console.log(`Calendar - Comparing "${task.title}": taskDate="${taskDate}" vs dateStr="${dateStr}" -> matches=${matches}`);
      if (matches) {
        console.log('Calendar - ✅ Task matches date:', task.title || task.name, 'on', taskDate);
      }
      return matches;
    });
    console.log('Calendar - Found', filteredTasks.length, 'tasks for', dateStr);
    return filteredTasks;
  }

  private formatLocalDate(d: Date): string {
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  private isSelectedDate(date: Date): boolean {
    if (!this.selectedDate) return false;
    return date.toDateString() === this.selectedDate.toDateString();
  }

  private updateSelectedDateTasks(): void {
    if (this.selectedDate) {
      this.selectedDateTasks = this.getTasksForDate(this.selectedDate);
    }
  }

  selectDate(day: CalendarDay): void {
    this.selectedDate = new Date(day.date);
    this.updateSelectedDateTasks();
    this.generateCalendar(); // Regenerate to update selected state
  }

  previousMonth(): void {
    this.currentDate.setMonth(this.currentDate.getMonth() - 1);
    this.loadCalendarData();
  }

  nextMonth(): void {
    this.currentDate.setMonth(this.currentDate.getMonth() + 1);
    this.loadCalendarData();
  }

  goToToday(): void {
    const today = new Date();
    this.currentDate = today;
    this.selectedDate = null;
    this.generateCalendar();
    this.updateSelectedDateTasks();
  }

  getCurrentMonthYear(): string {
    return `${this.months[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;
  }

  getSelectedDateString(): string {
    if (!this.selectedDate) return '';
    return this.selectedDate.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  getTaskCompletionCount(tasks: Task[]): { completed: number; total: number } {
    const completed = tasks.filter(task => this.isTaskCompleted(task)).length;
    return { completed, total: tasks.length };
  }

  getTaskCompletionPercentage(tasks: Task[]): number {
    if (tasks.length === 0) return 0;
    const { completed, total } = this.getTaskCompletionCount(tasks);
    return Math.round((completed / total) * 100);
  }

  completeTask(task: Task): void {
    const activeHousehold = this.householdService.getActiveHouseholdValue();
    if (!this.user || !activeHousehold || task.completed) return;

    // Import CompletionService if not already imported
    // this.completionService.completeTask(this.user.household, {
    //   taskId: task._id,
    //   userId: this.user._id,
    //   completedAt: new Date(),
    //   notes: ''
    // }).pipe(
    //   takeUntil(this.destroy$)
    // ).subscribe({
    //   next: () => {
    //     this.loadCalendarData();
    //   },
    //   error: (error) => {
    //     console.error('Error completing task:', error);
    //   }
    // });

    // For now, just refresh the data
    this.loadCalendarData();
  }

  rescheduleTask(task: Task, newDate: Date): void {
    const activeHousehold = this.householdService.getActiveHouseholdValue();
    if (!this.user || !activeHousehold || !task._id) return;

    const householdId = activeHousehold._id;

    this.taskService.updateTask(householdId, task._id, {
      dueDate: newDate.toISOString()
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => {
        // Refresh calendar data
        this.loadCalendarData();
      },
      error: (error) => {
        console.error('Error rescheduling task:', error);
      }
    });
  }

  canCompleteTask(task: Task): boolean {
    if (!this.user) return false;
    return task.assignedTo?._id === this.user._id && !this.isTaskCompleted(task);
  }

  getTaskStatusClass(task: Task): string {
    if (this.isTaskCompleted(task)) return 'completed';
    if (task.assignedTo?._id === this.user?._id) return 'assigned-to-me';
    return 'assigned-to-other';
  }

  isTaskCompleted(task: Task): boolean {
    try {
      const ts = task.scheduledDate ? this.formatLocalDate(new Date(task.scheduledDate)) : null;
      return this.completions.some((c: any) => {
        const sameId = (c._id || (c.task?._id)) === task._id;
        const cs = c.scheduledDate ? this.formatLocalDate(new Date(c.scheduledDate)) : ts;
        return sameId && ts && cs && cs === ts;
      });
    } catch {
      return false;
    }
  }

  refresh(): void {
    this.loadCalendarData();
  }

  trackByTaskId(index: number, task: Task): string {
    return task._id || `task-${index}`;
  }

  getTomorrowDate(): Date {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }

  getNextWeekDate(): Date {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek;
  }

  // Helper to consistently get the display name of a task
  getTaskName(task: Task): string {
    return (task.title || task.name || '').toString();
  }
}
