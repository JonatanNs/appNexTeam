import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faArrowLeft, faPlus } from '@fortawesome/free-solid-svg-icons';
import { FlashMessageService } from '../../../../core/services/flash-message/flash-message.service';
import { UserService } from '../../../../core/services/user/user.service';
import { IApiResponse } from '../../../../shared/interfaces/api-response.interface';
import { IPageable } from '../../../../shared/interfaces/pageable/pageable.interface';
import { SearchFilter } from '../../../../shared/components/search-filter/search-filter';
import { Paginate } from '../../../../shared/components/paginate/paginate';
import { TableListUser } from './components/table-list-user/table-list-user';

@Component({
  selector: 'app-admin-user-management',
  imports: [FontAwesomeModule, RouterLink, FormsModule, SearchFilter, Paginate, TableListUser],
  templateUrl: './admin-user-management.html',
  styleUrl: './admin-user-management.css',
})
export class AdminUserManagement {
  protected readonly faPlus = faPlus;
  protected readonly faArrowLeft = faArrowLeft;

  private userService = inject(UserService);
  private flashMessage = inject(FlashMessageService);

  readonly pageable = signal<IPageable>({ page: 0, size: 12 });

  private usersResource = rxResource({
    params: () => this.pageable(),
    stream: ({ params }) => this.userService.getAllUsers(params),
  });

  /** Page d'utilisateurs courante (conservée pendant un rechargement). */
  users = computed(() => (this.usersResource.hasValue() ? this.usersResource.value() : undefined));

  goToPage(page: number): void {
    this.pageable.update((p) => ({ ...p, page }));
  }

  changePageSize(size: number): void {
    this.pageable.set({ page: 0, size });
  }

  onUserAction(event: { action: 'activate' | 'deactivate'; publicId: string }): void {
    const request =
      event.action === 'deactivate'
        ? this.userService.deactivateUser(event.publicId)
        : this.userService.activateUser(event.publicId);

    this.runAndReload(request);
  }

  /** Les erreurs sont affichées par `errorInterceptor`. */
  private runAndReload(request: Observable<IApiResponse<void>>): void {
    request.subscribe({
      next: (res) => {
        this.flashMessage.success(res.message);
        this.usersResource.reload();
      },
      error: () => {},
    });
  }
}
