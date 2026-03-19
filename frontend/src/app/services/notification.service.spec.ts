import { TestBed } from '@angular/core/testing';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    localStorage.removeItem('mynipto_notifications');
    localStorage.removeItem('mynipto_notification_preferences');
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  it('should add notification and increase unread count', (done) => {
    service.unreadCount$.subscribe(count => {
      if (count === 1) {
        done();
      }
    });
    service.addNotification('task', 'Titulo', 'Mensaje');
  });

  it('should mark all notifications as read', (done) => {
    service.addNotification('task', 'A', 'B');
    service.addNotification('task', 'C', 'D');

    service.markAllAsRead();
    service.unreadCount$.subscribe(count => {
      if (count === 0) {
        done();
      }
    });
  });

  it('should persist notification preferences', () => {
    service.setPreferences({ taskCompletions: false, rewards: true, weeklySummary: false });
    const prefs = service.getPreferences();
    expect(prefs.taskCompletions).toBeFalse();
    expect(prefs.rewards).toBeTrue();
    expect(prefs.weeklySummary).toBeFalse();
  });
});
