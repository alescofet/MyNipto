import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { TaskService } from '../../services/task.service';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/user.model';
import { Task } from '../../models/task.model';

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
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss']
})
export class CalendarComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  currentDate = new Date();
  selectedDate: Date | null = null;
  weeks: CalendarWeek[] = [];
  tasks: Task[] = [];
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
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.user = this.authService.getCurrentUserValue();
    if (!this.user || !this.user.household) {
      this.error = 'Usuario no autenticado o no se encontró el hogar';
      return;
    }
    this.selectedDate = new Date();
    this.loadCalendarData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCalendarData(): void {
    this.loading = true;
    this.error = '';

    // Get start and end dates for the current month view
    const startDate = this.getMonthStartDate();
    const endDate = this.getMonthEndDate();

    const householdId = typeof this.user!.household === 'string' ? this.user!.household : this.user!.household?._id;
    if (!householdId) {
      this.error = 'No se encontró el hogar';
      this.loading = false;
      return;
    }

    this.taskService.getTasks(householdId, {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response) => {
        this.tasks = response.data || [];
        this.generateCalendar();
        this.updateSelectedDateTasks();
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Error al cargar los datos del calendario';
        this.loading = false;
        console.error('Calendar error:', error);
      }
    });
  }

  private generateCalendar(): void {
    const startDate = this.getMonthStartDate();
    const endDate = this.getMonthEndDate();
    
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
    const dateStr = date.toISOString().split('T')[0];
    return this.tasks.filter(task => {
      if (!task.scheduledDate) return false;
      const taskDate = new Date(task.scheduledDate).toISOString().split('T')[0];
      return taskDate === dateStr;
    });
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
    this.currentDate = new Date();
    this.selectedDate = new Date();
    this.loadCalendarData();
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
    const completed = tasks.filter(task => task.isCompleted).length;
    return { completed, total: tasks.length };
  }

  getTaskCompletionPercentage(tasks: Task[]): number {
    if (tasks.length === 0) return 0;
    const { completed, total } = this.getTaskCompletionCount(tasks);
    return Math.round((completed / total) * 100);
  }

  completeTask(task: Task): void {
    if (!this.user || !this.user.household || task.isCompleted) return;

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
    if (!this.user || !this.user.household || !task._id) return;

    const householdId = typeof this.user.household === 'string' ? this.user.household : this.user.household._id;

    this.taskService.updateTask(householdId, task._id, {
      scheduledDate: newDate.toISOString().split('T')[0]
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
    return task.assignedTo?._id === this.user._id && !task.isCompleted;
  }

  getTaskStatusClass(task: Task): string {
    if (task.isCompleted) return 'completed';
    if (task.assignedTo?._id === this.user?._id) return 'assigned-to-me';
    return 'assigned-to-other';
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
}