import { Component, computed, debounced, inject, resource, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowRightFromBracket,
  faCommentSlash,
  faComments,
  faEllipsisVertical,
  faMagnifyingGlass,
  faPlus,
  faThumbtack,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../../../core/auth/auth.service';
import { IMessageSend } from '../../../../shared/interfaces/message.interface';
import { ConversationService } from '../../api/conversation.service';
import { IConversation } from '../../models/conversation.interface';
import { ConversationsStore } from '../../state/conversations.store';
import { FormCreateConversation } from './form-create-conversation/form-create-conversation';

/**
 * Liste des conversations (barre latérale du layout) avec recherche,
 * pastilles « non lu » et actions quitter/supprimer.
 */
@Component({
  selector: 'app-list-conversation',
  imports: [
    DatePipe,
    RouterLink,
    FaIconComponent,
    FormCreateConversation,
    ReactiveFormsModule,
    FormsModule,
  ],
  templateUrl: './list-conversation.html',
  styleUrl: './list-conversation.css',
})
export class ListConversation {
  protected readonly faTrash = faTrash;
  protected readonly faThumbtack = faThumbtack;
  protected readonly faEllipsisVertical = faEllipsisVertical;
  protected readonly faCommentSlash = faCommentSlash;
  protected readonly faMagnifyingGlass = faMagnifyingGlass;
  protected readonly faPlus = faPlus;
  protected readonly faComments = faComments;
  protected readonly faArrowRightFromBracket = faArrowRightFromBracket;

  private conversationsStore = inject(ConversationsStore);
  private conversationApi = inject(ConversationService);
  private authService = inject(AuthService);

  private createConversationForm = viewChild.required(FormCreateConversation);

  protected currentUserId = computed(() => this.authService.currentUser()?.publicId);
  protected selectedConversationId = this.conversationsStore.selectedId;

  query = signal('');
  private debouncedQuery = debounced(this.query, 300);

  private searchResource = resource({
    params: () => this.debouncedQuery.value()?.trim() || undefined, // undefined : pas de recherche
    loader: async ({ params: q }) => {
      const res = await firstValueFrom(
        this.conversationApi.searchConversation(q, { page: 0, size: 20 }),
      );
      return res.data.content;
    },
  });

  displayedConversations = computed<IConversation[]>(() => {
    if (!this.query().trim()) return this.conversationsStore.conversations();
    return this.searchResource.hasValue() ? this.searchResource.value() : [];
  });

  openNewConversationModal(): void {
    this.createConversationForm().show();
  }

  hasUnread(conv: IConversation): boolean {
    return this.conversationsStore.hasUnread(conv.publicId);
  }

  lastMessage(conv: IConversation): IMessageSend | null {
    return conv.messages?.at(-1) ?? null;
  }

  selectConversation(publicId: string): void {
    this.conversationsStore.select(publicId);
  }

  onLeave(conversationId: string, event: Event): void {
    event.stopPropagation();
    this.conversationsStore.leave(conversationId);
  }

  onDelete(conversationId: string, event: Event): void {
    event.stopPropagation();
    this.conversationsStore.delete(conversationId);
  }
}
