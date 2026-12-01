import { Component, computed, debounced, ElementRef, inject, resource, signal, viewChild } from '@angular/core';
import {FaIconComponent} from '@fortawesome/angular-fontawesome';
import {faTimes} from '@fortawesome/free-solid-svg-icons';
import {UserService} from '../../../../../core/services/user/user.service';
import {firstValueFrom} from 'rxjs';
import {FormsModule} from '@angular/forms';
import {IUser} from '../../../../../shared/interfaces/user.interface';
import { ConversationsStore } from '../../../state/conversations.store';
import {AuthService} from '../../../../../core/auth/auth.service';

@Component({
  selector: 'app-form-create-conversation',
  imports: [FaIconComponent, FormsModule],
  templateUrl: './form-create-conversation.html',
  styleUrl: './form-create-conversation.css',
})
export class FormCreateConversation {
  protected readonly faTimes = faTimes;
  private userService = inject(UserService);
  private conversationsStore = inject(ConversationsStore);
  private authService = inject(AuthService);

  private modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');

  show(): void {
    this.modal().nativeElement.showModal();
  }

  selectedUsers = signal<IUser[]>([]);
  removeUser(user: IUser): void {
    this.selectedUsers.update((users) => users.filter((u) => u.publicId !== user.publicId));
  }

  selectUser(user: IUser): void {
    this.selectedUsers.update((users) => [...users, user]);
    this.query.set('');
  }

  query = signal('');
  debouncedQuery = debounced(this.query, 300);

  searchResource = resource({
    params: () => {
      return this.debouncedQuery.value();
    },
    loader: async ({ params: q }) => {
      if (!q || !q.trim()) return [];
      const res = await firstValueFrom(this.userService.searchUser(q, { page: 0, size: 20 }));
      return res.data.content;
    },
  });

  searchResults = computed(() => {
    const results = this.searchResource.value() ?? [];
    const currentUserId = this.authService.currentUser()?.publicId;
    const selectedIds = new Set(this.selectedUsers().map((u) => u.publicId));
    return results.filter((u) => !selectedIds.has(u.publicId) && u.publicId !== currentUserId);
  });

  conversationName = signal('');
  onCreateConversation(): void {
    const usersIds = this.selectedUsers().map((u) => u.publicId);

    this.conversationsStore
      .create({
        name: this.selectedUsers().length >= 2 ? this.conversationName() : '',
        usersIds,
      })
      .subscribe({
        next: () => {
          this.conversationName.set('');
          this.selectedUsers.set([]);
          this.modal().nativeElement.close();
        },
        error: () => {}, // message d'erreur affiché par l'intercepteur
      });
  }

  resetForm(): void {
    this.selectedUsers.set([]);
    this.query.set('');
    this.conversationName.set('');
  }
}
