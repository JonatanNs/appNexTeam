import { computed, inject, Service, signal } from '@angular/core';
import { catchError, map, of, Subject } from 'rxjs';
import { WebsocketService } from '../../websocket/services/websocket.service';
import { NotificationService } from '../api/notification.service';
import { INotification } from '../models/notification.interface';

/** Le message d'erreur est déjà affiché par `errorInterceptor`. */
const IGNORE_HANDLED_ERROR = () => {};

/**
 * État global des notifications de l'utilisateur connecté (badge de la navbar,
 * page « Mes notifications », pastilles de la messagerie).
 *
 * Charge l'historique au premier usage puis reste à jour via le WebSocket.
 */
@Service()
export class NotificationStore {
  private api = inject(NotificationService);
  private ws = inject(WebsocketService);

  private readonly _notifications = signal<INotification[]>([]);
  readonly notifications = this._notifications.asReadonly();
  readonly unreadCount = computed(() => this._notifications().filter((n) => !n.read).length);

  private readonly newNotification$ = new Subject<INotification>();
  /** Émet chaque notification reçue en temps réel. */
  readonly onNewNotification = this.newNotification$.asObservable();

  constructor() {
    this.api
      .getMyNotifications({ page: 0, size: 20 })
      .pipe(
        map((res) => res.data.content),
        catchError(() => of([] as INotification[])), // message d'erreur affiché par l'intercepteur
      )
      .subscribe((history) =>
        // les notifications reçues pendant le chargement restent en tête de liste
        this._notifications.update((received) => [
          ...received,
          ...history.filter((h) => !received.some((r) => r.publicId === h.publicId)),
        ]),
      );

    this.ws.subscribeToNotifications().subscribe((notification) => {
      this._notifications.update((list) => [notification, ...list]);
      this.newNotification$.next(notification);
    });
  }

  markAsRead(publicId: string): void {
    this.api.markAsRead(publicId).subscribe({
      next: () => this.setRead((n) => n.publicId === publicId),
      error: IGNORE_HANDLED_ERROR,
    });
  }

  markAllAsRead(): void {
    this.api.markAllAsRead().subscribe({
      next: () => this.setRead(() => true),
      error: IGNORE_HANDLED_ERROR,
    });
  }

  markConversationAsRead(conversationPublicId: string): void {
    this.api.markConversationAsRead(conversationPublicId).subscribe({
      next: () => this.setRead((n) => n.conversationPublicId === conversationPublicId),
      error: IGNORE_HANDLED_ERROR,
    });
  }

  private setRead(match: (n: INotification) => boolean): void {
    this._notifications.update((list) =>
      list.map((n) => (!n.read && match(n) ? { ...n, read: true } : n)),
    );
  }
}
