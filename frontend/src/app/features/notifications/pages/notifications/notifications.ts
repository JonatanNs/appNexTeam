import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, NgClass } from '@angular/common';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faBellSlash,
  faBriefcase,
  faCheckDouble,
  faComment,
  faUserPlus,
} from '@fortawesome/free-solid-svg-icons';
import { NotificationStore } from '../../../../core/notifications/state/notification.store';
import { INotification } from '../../../../core/notifications/models/notification.interface';

type NotificationFilter = 'all' | 'unread';

@Component({
  selector: 'app-notification',
  imports: [DatePipe, FaIconComponent, NgClass],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications {
  protected readonly faBellSlash = faBellSlash;
  protected readonly faCheckDouble = faCheckDouble;

  private notificationStore = inject(NotificationStore);

  filter = signal<NotificationFilter>('all');

  notifications = this.notificationStore.notifications;
  unreadCount = this.notificationStore.unreadCount;

  displayedNotifications = computed(() => {
    const list = this.notifications();
    return this.filter() === 'unread' ? list.filter((n) => !n.read) : list;
  });

  setFilter(filter: NotificationFilter): void {
    this.filter.set(filter);
  }

  iconFor(type: INotification['type']) {
    switch (type) {
      case 'NEW_MESSAGE':
        return faComment;
      case 'ADDED_TO_CONVERSATION':
      case 'REMOVED_FROM_CONVERSATION':
        return faUserPlus;
      default:
        return faBriefcase;
    }
  }

  markAsRead(notif: INotification): void {
    if (notif.read) return;
    this.notificationStore.markAsRead(notif.publicId);
  }

  markAllAsRead(): void {
    this.notificationStore.markAllAsRead();
  }
}
