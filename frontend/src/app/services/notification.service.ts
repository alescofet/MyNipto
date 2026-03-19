import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface AppNotification {
  id: string;
  type: 'task' | 'reward' | 'weekly' | 'system';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationPreferences {
  taskCompletions: boolean;
  rewards: boolean;
  weeklySummary: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly storageKey = 'mynipto_notifications';
  private readonly preferencesKey = 'mynipto_notification_preferences';

  private notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  private unreadCountSubject = new BehaviorSubject<number>(0);

  notifications$ = this.notificationsSubject.asObservable();
  unreadCount$ = this.unreadCountSubject.asObservable();

  constructor() {
    const saved = localStorage.getItem(this.storageKey);
    const parsed = saved ? JSON.parse(saved) : [];
    this.notificationsSubject.next(Array.isArray(parsed) ? parsed : []);
    this.recalculateUnreadCount();
  }

  addNotification(type: AppNotification['type'], title: string, message: string): void {
    if (!this.isTypeEnabled(type)) {
      return;
    }

    const notification: AppNotification = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type,
      title,
      message,
      createdAt: new Date().toISOString(),
      read: false
    };

    const next = [notification, ...this.notificationsSubject.value].slice(0, 100);
    this.notificationsSubject.next(next);
    this.persist(next);
    this.recalculateUnreadCount();
    this.notifyBrowser(notification);
  }

  markAsRead(notificationId: string): void {
    const next = this.notificationsSubject.value.map(n =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    this.notificationsSubject.next(next);
    this.persist(next);
    this.recalculateUnreadCount();
  }

  markAllAsRead(): void {
    const next = this.notificationsSubject.value.map(n => ({ ...n, read: true }));
    this.notificationsSubject.next(next);
    this.persist(next);
    this.recalculateUnreadCount();
  }

  clearAll(): void {
    this.notificationsSubject.next([]);
    this.persist([]);
    this.recalculateUnreadCount();
  }

  getPreferences(): NotificationPreferences {
    const saved = localStorage.getItem(this.preferencesKey);
    if (!saved) {
      return { taskCompletions: true, rewards: true, weeklySummary: true };
    }
    try {
      return { taskCompletions: true, rewards: true, weeklySummary: true, ...JSON.parse(saved) };
    } catch {
      return { taskCompletions: true, rewards: true, weeklySummary: true };
    }
  }

  setPreferences(prefs: Partial<NotificationPreferences>): void {
    const merged = { ...this.getPreferences(), ...prefs };
    localStorage.setItem(this.preferencesKey, JSON.stringify(merged));
  }

  requestBrowserPermission(): void {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  private persist(notifications: AppNotification[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(notifications));
  }

  private recalculateUnreadCount(): void {
    const unread = this.notificationsSubject.value.filter(n => !n.read).length;
    this.unreadCountSubject.next(unread);
  }

  private notifyBrowser(notification: AppNotification): void {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (Notification.permission === 'granted') {
      new Notification(notification.title, { body: notification.message });
    }
  }

  private isTypeEnabled(type: AppNotification['type']): boolean {
    const prefs = this.getPreferences();
    if (type === 'task') return prefs.taskCompletions;
    if (type === 'reward') return prefs.rewards;
    if (type === 'weekly') return prefs.weeklySummary;
    return true;
  }
}
