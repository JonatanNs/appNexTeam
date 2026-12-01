import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { WebsocketService } from '../../websocket/services/websocket.service';
import { NotificationService } from '../api/notification.service';
import { INotification } from '../models/notification.interface';
import { NotificationStore } from './notification.store';

const notification = (publicId: string, conversationPublicId?: string): INotification => ({
  publicId,
  content: `notif ${publicId}`,
  read: false,
  type: 'NEW_MESSAGE',
  conversationPublicId,
  senderName: 'Jean',
  createdAt: new Date('2026-12-01T10:00:00'),
});

describe('NotificationStore', () => {
  let store: NotificationStore;
  let live$: Subject<INotification>;
  let api: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    live$ = new Subject();
    api = {
      getMyNotifications: vi
        .fn()
        .mockReturnValue(
          of({ data: { content: [notification('a', 'conv-1'), notification('b', 'conv-2')] } }),
        ),
      markAsRead: vi.fn().mockReturnValue(of({})),
      markAllAsRead: vi.fn().mockReturnValue(of({})),
      markConversationAsRead: vi.fn().mockReturnValue(of({})),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: NotificationService, useValue: api },
        { provide: WebsocketService, useValue: { subscribeToNotifications: () => live$ } },
      ],
    });
    store = TestBed.inject(NotificationStore);
  });

  it("charge l'historique au démarrage", () => {
    expect(store.notifications().map((n) => n.publicId)).toEqual(['a', 'b']);
    expect(store.unreadCount()).toBe(2);
  });

  it('ajoute en tête les notifications temps réel et les émet', () => {
    const received: string[] = [];
    store.onNewNotification.subscribe((n) => received.push(n.publicId));

    live$.next(notification('c'));

    expect(store.notifications()[0].publicId).toBe('c');
    expect(received).toEqual(['c']);
  });

  it('marque une notification comme lue', () => {
    store.markAsRead('a');

    expect(api['markAsRead']).toHaveBeenCalledWith('a');
    expect(store.notifications().find((n) => n.publicId === 'a')?.read).toBe(true);
    expect(store.unreadCount()).toBe(1);
  });

  it("marque comme lues les notifications d'une conversation", () => {
    store.markConversationAsRead('conv-2');

    expect(store.notifications().find((n) => n.publicId === 'b')?.read).toBe(true);
    expect(store.notifications().find((n) => n.publicId === 'a')?.read).toBe(false);
  });

  it('marque tout comme lu', () => {
    store.markAllAsRead();

    expect(store.unreadCount()).toBe(0);
  });
});
