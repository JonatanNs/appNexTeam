import { Component, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserService } from '../../../../core/services/user/user.service';
import { WebsocketService } from '../../../../core/websocket/services/websocket.service';
import { Paginate } from '../../../../shared/components/paginate/paginate';
import { ListUser } from '../../../../shared/components/users/list-user/list-user';
import { IPageable } from '../../../../shared/interfaces/pageable/pageable.interface';

@Component({
  selector: 'app-directory',
  imports: [ListUser, Paginate],
  templateUrl: './directory.html',
  styleUrl: './directory.css',
})
export class Directory {
  private userService = inject(UserService);
  private wsService = inject(WebsocketService);

  readonly pageable = signal<IPageable>({ page: 0, size: 12 });

  private usersResource = rxResource({
    params: () => this.pageable(),
    stream: ({ params }) => this.userService.getAllUsers(params),
  });

  /** Page d'utilisateurs courante, avec le statut en ligne mis à jour en temps réel. */
  users = computed(() => (this.usersResource.hasValue() ? this.usersResource.value() : undefined));

  constructor() {
    this.wsService
      .subscribeToPresence()
      .pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (!this.usersResource.hasValue()) return;

        this.usersResource.value.update((current) => ({
          ...current,
          data: {
            ...current.data,
            content: current.data.content.map((u) =>
              u.publicId === event.userId ? { ...u, online: event.online } : u,
            ),
          },
        }));
      });
  }

  goToPage(page: number): void {
    this.pageable.update((p) => ({ ...p, page }));
  }

  changePageSize(size: number): void {
    this.pageable.set({ page: 0, size });
  }
}
