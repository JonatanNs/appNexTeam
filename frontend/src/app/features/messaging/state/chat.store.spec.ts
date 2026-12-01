import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationStore } from '../../../core/notifications/state/notification.store';
import { WebsocketService } from '../../../core/websocket/services/websocket.service';
import { IMessageSend } from '../../../shared/interfaces/message.interface';
import { ITyping } from '../../../shared/interfaces/typing.interface';
import { ConversationService } from '../api/conversation.service';
import { MessageService } from '../api/message.service';
import { ChatStore } from './chat.store';
import { ConversationsStore } from './conversations.store';

const message = (id: string, senderPublicId = 'other'): IMessageSend => ({
  publicId: id,
  senderPublicId,
  senderName: 'Jean',
  content: `message ${id}`,
  createdAt: `2026-12-01T10:00:${id.padStart(2, '0')}`,
  type: 'CHAT',
});

describe('ChatStore', () => {
  let store: ChatStore;
  let live$: Subject<IMessageSend>;
  let typing$: Subject<ITyping>;
  let removed$: Subject<string>;
  let messageApi: {
    getMessageHistory: ReturnType<typeof vi.fn>;
    subscribeToConversation: ReturnType<typeof vi.fn>;
    sendMessage: ReturnType<typeof vi.fn>;
  };
  let ws: {
    joinConversation: ReturnType<typeof vi.fn>;
    leaveConversation: ReturnType<typeof vi.fn>;
    subscribeToTyping: ReturnType<typeof vi.fn>;
    sendTyping: ReturnType<typeof vi.fn>;
  };
  let conversationsStore: { select: ReturnType<typeof vi.fn> };
  let notificationStore: { markConversationAsRead: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    live$ = new Subject();
    typing$ = new Subject();
    removed$ = new Subject();

    messageApi = {
      getMessageHistory: vi.fn().mockReturnValue(of([message('1'), message('2')])),
      subscribeToConversation: vi.fn().mockReturnValue(live$),
      sendMessage: vi.fn(),
    };
    ws = {
      joinConversation: vi.fn(),
      leaveConversation: vi.fn(),
      subscribeToTyping: vi.fn().mockReturnValue(typing$),
      sendTyping: vi.fn(),
    };
    conversationsStore = { select: vi.fn() };
    notificationStore = { markConversationAsRead: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        ChatStore,
        { provide: MessageService, useValue: messageApi },
        { provide: WebsocketService, useValue: ws },
        {
          provide: ConversationService,
          useValue: { getConversation: () => of({ data: { publicId: 'conv-1', users: [] } }) },
        },
        {
          provide: AuthService,
          useValue: { currentUser: signal({ publicId: 'me', firstname: 'Moi' }) },
        },
        { provide: NotificationStore, useValue: notificationStore },
        {
          provide: ConversationsStore,
          useValue: {
            ...conversationsStore,
            selectedId: signal(null),
            onUpdated: new Subject<string>(),
            onRemoved: removed$,
          },
        },
      ],
    });
    store = TestBed.inject(ChatStore);
  });

  it("charge l'historique à l'ouverture puis ajoute les messages temps réel", () => {
    store.open('conv-1');

    expect(store.messages().map((m) => m.publicId)).toEqual(['1', '2']);
    expect(ws.joinConversation).toHaveBeenCalledWith('conv-1');
    expect(notificationStore.markConversationAsRead).toHaveBeenCalledWith('conv-1');
    expect(conversationsStore.select).toHaveBeenCalledWith('conv-1');

    live$.next(message('3'));
    expect(store.messages().map((m) => m.publicId)).toEqual(['1', '2', '3']);
  });

  it("charge les messages plus anciens en tête, puis s'arrête quand il n'y en a plus", () => {
    store.open('conv-1');

    messageApi.getMessageHistory.mockReturnValueOnce(of([message('0')]));
    store.loadMore();
    expect(messageApi.getMessageHistory).toHaveBeenLastCalledWith('conv-1', message('1').createdAt, 20);
    expect(store.messages().map((m) => m.publicId)).toEqual(['0', '1', '2']);

    messageApi.getMessageHistory.mockReturnValueOnce(of([]));
    store.loadMore();
    store.loadMore();
    expect(messageApi.getMessageHistory).toHaveBeenCalledTimes(3); // ouverture + 2 chargements
  });

  it('marque la conversation indisponible sur une 404', () => {
    messageApi.getMessageHistory.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    store.open('conv-1');

    expect(store.unavailable()).toBe(true);
  });

  it('marque la conversation indisponible quand elle est quittée ou supprimée', () => {
    store.open('conv-1');

    removed$.next('autre-conv');
    expect(store.unavailable()).toBe(false);

    removed$.next('conv-1');
    expect(store.unavailable()).toBe(true);
  });

  it('affiche qui écrit, ignore ses propres événements, puis efface après 1 s', () => {
    vi.useFakeTimers();
    store.open('conv-1');

    typing$.next({ conversationId: 'conv-1', userId: 'me', userName: 'Moi', isTyping: true });
    expect(store.typingUser()).toBeNull();

    typing$.next({ conversationId: 'conv-1', userId: 'other', userName: 'Jean', isTyping: true });
    expect(store.typingUser()).toBe('Jean');

    vi.advanceTimersByTime(1000);
    expect(store.typingUser()).toBeNull();
    vi.useRealTimers();
  });

  it("n'envoie pas de message vide et retire les espaces", () => {
    store.open('conv-1');

    store.send('   ');
    expect(messageApi.sendMessage).not.toHaveBeenCalled();

    store.send('  Bonjour  ');
    expect(messageApi.sendMessage).toHaveBeenCalledWith('conv-1', 'Bonjour');
  });

  it("quitte la conversation précédente à l'ouverture d'une autre", () => {
    store.open('conv-1');
    store.open('conv-2');

    expect(ws.leaveConversation).toHaveBeenCalledWith('conv-1');
    expect(ws.joinConversation).toHaveBeenLastCalledWith('conv-2');
  });

  it('identifie ses propres messages', () => {
    expect(store.isMine(message('1', 'me'))).toBe(true);
    expect(store.isMine(message('2', 'other'))).toBe(false);
  });
});
