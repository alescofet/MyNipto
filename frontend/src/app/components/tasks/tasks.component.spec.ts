import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TasksComponent } from './tasks.component';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { of, throwError } from 'rxjs';
import { CompletionService } from '../../services/completion.service';
import { MatDialog } from '@angular/material/dialog';
import { TaskService } from '../../services/task.service';

describe('TasksComponent', () => {
  let component: TasksComponent;
  let fixture: ComponentFixture<TasksComponent>;
  let completionServiceSpy: any;
  let taskServiceSpy: any;

  beforeEach(async () => {
    completionServiceSpy = jasmine.createSpyObj('CompletionService', ['completeTask', 'deleteCompletion']);
    taskServiceSpy = jasmine.createSpyObj('TaskService', ['canCompleteTask']);

    await TestBed.configureTestingModule({
      imports: [MatSnackBarModule, ReactiveFormsModule],
      declarations: [TasksComponent],
      providers: [
        { provide: CompletionService, useValue: completionServiceSpy },
        { provide: TaskService, useValue: taskServiceSpy },
        { provide: AuthService, useValue: { getCurrentUser: () => of({ data: { user: { households: ['house1'] } } }), getCurrentUserValue: () => ({ households: ['house1'] }) } },
        { provide: UserService, useValue: { getHouseholdMembers: () => of({ success: true, data: { members: [] } }) } },
        { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(true) }) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TasksComponent);
    component = fixture.componentInstance;
    component.currentUser = { households: ['house1'] } as any;
  });

  function makeTask(id = 't1') {
    return {
      _id: id,
      title: 'Test',
      name: 'Test',
      emoji: '🧹',
      points: 10,
      household: 'house1',
      isCompleted: false,
      createdBy: 'u1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any;
  }

  it('marks task as completed on success', () => {
    const task = makeTask();
    taskServiceSpy.canCompleteTask.and.returnValue(true);
    completionServiceSpy.completeTask.and.returnValue(of({ success: true, data: { _id: 'c1' } }));
    component.onCompleteClick(task);
    expect(task.isCompleted).toBeTrue();
  });

  it('prevents marking already completed task', () => {
    const task = makeTask();
    task.isCompleted = true;
    taskServiceSpy.canCompleteTask.and.returnValue(true);
    component.onCompleteClick(task);
    expect(completionServiceSpy.completeTask).not.toHaveBeenCalled();
  });

  it('reverts state on API duplicate error', () => {
    const task = makeTask();
    taskServiceSpy.canCompleteTask.and.returnValue(true);
    completionServiceSpy.completeTask.and.returnValue(throwError(() => new Error('Tarea ya completada para esta fecha')));
    component.onCompleteClick(task);
    expect(task.isCompleted).toBeFalse();
  });
});
