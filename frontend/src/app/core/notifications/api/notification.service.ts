import { inject, Service } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ENVIRONMENT } from '../../../../environments/environment';
import { IApiResponse } from '../../../shared/interfaces/api-response.interface';
import { IPage } from '../../../shared/interfaces/pageable/page.interface';
import { IPageable } from '../../../shared/interfaces/pageable/pageable.interface';
import { INotification } from '../models/notification.interface';

/**
 * Appels HTTP des notifications. Aucun état : voir `NotificationStore`.
 */
@Service()
export class NotificationService {
  private http = inject(HttpClient);
  private baseUrl = `${ENVIRONMENT.apiUrl}/notifications`;

  getMyNotifications(pageable: IPageable): Observable<IApiResponse<IPage<INotification>>> {
    const params = new HttpParams().set('page', pageable.page).set('size', pageable.size);
    return this.http.get<IApiResponse<IPage<INotification>>>(this.baseUrl, { params });
  }

  getUnreadCount(): Observable<IApiResponse<number>> {
    return this.http.get<IApiResponse<number>>(`${this.baseUrl}/unread-count`);
  }

  markAsRead(publicId: string): Observable<IApiResponse<number>> {
    return this.http.patch<IApiResponse<number>>(`${this.baseUrl}/${publicId}/read`, null);
  }

  markAllAsRead(): Observable<IApiResponse<number>> {
    return this.http.patch<IApiResponse<number>>(`${this.baseUrl}/read-all`, null);
  }

  markConversationAsRead(conversationPublicId: string): Observable<IApiResponse<void>> {
    return this.http.patch<IApiResponse<void>>(
      `${this.baseUrl}/conversation/${conversationPublicId}/read`,
      null,
    );
  }
}
