import { computed, inject, Service, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map, Observable, Subject, tap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationStore } from '../../../core/notifications/state/notification.store';
import { ConversationService } from '../api/conversation.service';
import { IConversation } from '../models/conversation.interface';
import { ICreateConversation } from '../models/create-conversation.interface';

/**
 * État global de la messagerie : liste des conversations de l'utilisateur,
 * conversation sélectionnée, conversations non lues, et actions CRUD.
 */
@Service()
export class ConversationsStore {
  private api = inject(ConversationService);
  private auth = inject(AuthService);
  private notificationStore = inject(NotificationStore);

  private readonly conversationsResource = rxResource({
    params: () => this.auth.currentUser()?.publicId,
    stream: ({ params: userId }) =>
      this.api
        .getConversationByUserId(userId, { page: 0, size: 20 })
        .pipe(map((res) => res.data.content)),
  });

  /** Conversations de l'utilisateur connecté (les 20 plus récentes). */
  readonly conversations = computed<IConversation[]>(() =>
    this.conversationsResource.hasValue() ? this.conversationsResource.value() : [],
  );

  private readonly _selectedId = signal<string | null>(null);
  readonly selectedId = this._selectedId.asReadonly();

  private readonly _unreadIds = signal<ReadonlySet<string>>(new Set());

  private readonly updated$ = new Subject<string>();
  /** Émet l'id d'une conversation modifiée (nom, participants). */
  readonly onUpdated = this.updated$.asObservable();

  private readonly removed$ = new Subject<string>();
  /** Émet l'id d'une conversation supprimée ou quittée par l'utilisateur. */
  readonly onRemoved = this.removed$.asObservable();

  constructor() {
    this.notificationStore.onNewNotification.subscribe((notification) => {
      const conversationId = notification.conversationPublicId;
      if (conversationId && conversationId !== this._selectedId()) {
        this._unreadIds.update((ids) => new Set(ids).add(conversationId));
      }
      this.refresh();
    });
  }

  refresh(): void {
    this.conversationsResource.reload();
  }

  /** Marque la conversation comme ouverte (et donc lue). `null` quand aucune n'est ouverte. */
  select(conversationId: string | null): void {
    this._selectedId.set(conversationId);
    if (conversationId) {
      this._unreadIds.update((ids) => {
        const updated = new Set(ids);
        updated.delete(conversationId);
        return updated;
      });
    }
  }

  hasUnread(conversationId: string): boolean {
    return conversationId !== this._selectedId() && this._unreadIds().has(conversationId);
  }

  create(conversation: ICreateConversation): Observable<IConversation> {
    return this.api.createConversation(conversation).pipe(
      map((res) => res.data),
      tap(() => this.refresh()),
    );
  }

  update(conversationId: string, changes: ICreateConversation): Observable<void> {
    return this.api.updateConversation(conversationId, changes).pipe(
      tap(() => {
        this.refresh();
        this.updated$.next(conversationId);
      }),
      map(() => undefined),
    );
  }

  delete(conversationId: string): void {
    this.api.deleteConversation(conversationId).subscribe({
      next: () => this.afterRemoval(conversationId),
      error: () => {}, // message d'erreur affiché par l'intercepteur
    });
  }

  leave(conversationId: string): void {
    this.api.leaveConversation(conversationId).subscribe({
      next: () => this.afterRemoval(conversationId),
      error: () => {}, // message d'erreur affiché par l'intercepteur
    });
  }

  private afterRemoval(conversationId: string): void {
    this.refresh();
    this.removed$.next(conversationId);
  }
}
