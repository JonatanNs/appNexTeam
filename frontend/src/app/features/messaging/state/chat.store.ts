import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, debounceTime, filter, of, Subject, Subscription, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationStore } from '../../../core/notifications/state/notification.store';
import { WebsocketService } from '../../../core/websocket/services/websocket.service';
import { IMessageSend } from '../../../shared/interfaces/message.interface';
import { ConversationService } from '../api/conversation.service';
import { MessageService } from '../api/message.service';
import { IConversation } from '../models/conversation.interface';
import { ConversationsStore } from './conversations.store';

const HISTORY_PAGE_SIZE = 20;
const TYPING_DEBOUNCE_MS = 500;
const TYPING_DISPLAY_MS = 1000;

/**
 * État de la conversation ouverte : infos, messages (historique + temps réel),
 * pagination de l'historique et indicateur « en train d'écrire ».
 *
 * Fourni par `ConversationPage` (`providers: [ChatStore]`) : une instance par page.
 */
@Injectable()
export class ChatStore {
  private messageApi = inject(MessageService);
  private conversationApi = inject(ConversationService);
  private ws = inject(WebsocketService);
  private auth = inject(AuthService);
  private notificationStore = inject(NotificationStore);
  private conversationsStore = inject(ConversationsStore);

  private readonly _conversationId = signal<string | null>(null);
  private readonly _conversation = signal<IConversation | null>(null);
  private readonly _messages = signal<IMessageSend[]>([]);
  private readonly _typingUser = signal<string | null>(null);
  private readonly _hasMoreHistory = signal(true);
  private readonly _loadingMore = signal(false);
  private readonly _unavailable = signal(false);

  readonly conversation = this._conversation.asReadonly();
  readonly messages = this._messages.asReadonly();
  /** Nom de la personne en train d'écrire, ou `null`. */
  readonly typingUser = this._typingUser.asReadonly();
  readonly loadingMore = this._loadingMore.asReadonly();
  /** `true` si la conversation est inaccessible (403/404) ou vient d'être quittée/supprimée. */
  readonly unavailable = this._unavailable.asReadonly();
  readonly isGroup = computed(() => (this._conversation()?.users?.length ?? 0) > 2);

  /** Abonnements liés à la conversation ouverte, fermés à chaque changement. */
  private session?: Subscription;
  private typingTimeout?: ReturnType<typeof setTimeout>;
  private readonly typing$ = new Subject<void>();

  constructor() {
    this.typing$
      .pipe(debounceTime(TYPING_DEBOUNCE_MS), takeUntilDestroyed())
      .subscribe(() => this.sendTyping());

    this.conversationsStore.onUpdated
      .pipe(
        filter((id) => id === this._conversationId()),
        takeUntilDestroyed(),
      )
      .subscribe((id) => this.loadConversation(id));

    this.conversationsStore.onRemoved
      .pipe(
        filter((id) => id === this._conversationId()),
        takeUntilDestroyed(),
      )
      .subscribe(() => this._unavailable.set(true));

    inject(DestroyRef).onDestroy(() => this.close());
  }

  /** Ouvre une conversation : ferme la précédente puis charge infos, historique et flux temps réel. */
  open(conversationId: string): void {
    this.close();

    this._conversationId.set(conversationId);
    this._conversation.set(null);
    this._messages.set([]);
    this._typingUser.set(null);
    this._hasMoreHistory.set(true);
    this._loadingMore.set(false);
    this._unavailable.set(false);

    this.session = new Subscription();
    this.conversationsStore.select(conversationId);
    this.notificationStore.markConversationAsRead(conversationId);

    this.ws.joinConversation(conversationId);
    this.session.add(() => this.ws.leaveConversation(conversationId));

    this.loadConversation(conversationId);
    this.session.add(this.listenToTyping(conversationId));
    this.session.add(this.loadHistoryThenListen(conversationId));
  }

  /** Charge les messages plus anciens que le premier affiché. */
  loadMore(): void {
    const id = this._conversationId();
    const current = this._messages();
    if (!id || this._loadingMore() || !this._hasMoreHistory() || current.length === 0) return;

    this._loadingMore.set(true);
    this.session?.add(
      this.messageApi.getMessageHistory(id, current[0].createdAt, HISTORY_PAGE_SIZE).subscribe({
        next: (older) => {
          if (older.length === 0) {
            this._hasMoreHistory.set(false);
          } else {
            this._messages.update((list) => [...older, ...list]);
          }
          this._loadingMore.set(false);
        },
        error: () => this._loadingMore.set(false),
      }),
    );
  }

  send(content: string): void {
    const id = this._conversationId();
    const text = content.trim();
    if (!id || !text) return;
    this.messageApi.sendMessage(id, text);
  }

  /** À appeler à chaque frappe : l'événement est envoyé après une pause (debounce). */
  notifyTyping(): void {
    this.typing$.next();
  }

  isMine(message: IMessageSend): boolean {
    return message.senderPublicId === this.auth.currentUser()?.publicId;
  }

  private close(): void {
    this.session?.unsubscribe();
    this.session = undefined;
    clearTimeout(this.typingTimeout);
    if (this._conversationId() && this.conversationsStore.selectedId() === this._conversationId()) {
      this.conversationsStore.select(null);
    }
  }

  private loadConversation(conversationId: string): void {
    this.session?.add(
      this.conversationApi.getConversation(conversationId).subscribe({
        next: (res) => this._conversation.set(res.data),
        error: (err: HttpErrorResponse) => {
          this._conversation.set(null);
          this.handleAccessError(err);
        },
      }),
    );
  }

  private loadHistoryThenListen(conversationId: string): Subscription {
    return this.messageApi
      .getMessageHistory(conversationId)
      .pipe(
        catchError((err: HttpErrorResponse) => {
          this.handleAccessError(err);
          return of([] as IMessageSend[]);
        }),
        switchMap((history) => {
          this._messages.set(history);
          return this.messageApi.subscribeToConversation(conversationId);
        }),
      )
      .subscribe((message) => this._messages.update((list) => [...list, message]));
  }

  private listenToTyping(conversationId: string): Subscription {
    return this.ws.subscribeToTyping(conversationId).subscribe((event) => {
      if (event.userId === this.auth.currentUser()?.publicId) return;

      this._typingUser.set(event.userName ?? "Quelqu'un");
      clearTimeout(this.typingTimeout);
      this.typingTimeout = setTimeout(() => this._typingUser.set(null), TYPING_DISPLAY_MS);
    });
  }

  private sendTyping(): void {
    const id = this._conversationId();
    const user = this.auth.currentUser();
    if (!id || !user) return;

    this.ws.sendTyping(id, {
      conversationId: id,
      userId: user.publicId,
      userName: user.firstname,
      isTyping: true,
    });
  }

  private handleAccessError(err: HttpErrorResponse): void {
    if (err.status === 403 || err.status === 404) {
      this._unavailable.set(true);
    }
  }
}
