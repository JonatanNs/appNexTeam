import { inject, Service } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ENVIRONMENT } from '../../../../environments/environment';
import { IApiResponse } from '../../../shared/interfaces/api-response.interface';
import { IPage } from '../../../shared/interfaces/pageable/page.interface';
import { IPageable } from '../../../shared/interfaces/pageable/pageable.interface';
import { IConversation } from '../models/conversation.interface';
import { ICreateConversation } from '../models/create-conversation.interface';

/**
 * Appels HTTP des conversations. Aucun état : voir `ConversationsStore`.
 */
@Service()
export class ConversationService {
  private http = inject(HttpClient);
  private baseUrl = `${ENVIRONMENT.apiUrl}/conversations`;

  createConversation(conversation: ICreateConversation): Observable<IApiResponse<IConversation>> {
    return this.http.post<IApiResponse<IConversation>>(this.baseUrl, conversation);
  }

  getConversation(publicId: string): Observable<IApiResponse<IConversation>> {
    return this.http.get<IApiResponse<IConversation>>(`${this.baseUrl}/${publicId}`);
  }

  getConversationByUserId(
    publicId: string,
    pageable: IPageable,
  ): Observable<IApiResponse<IPage<IConversation>>> {
    const params = new HttpParams().set('page', pageable.page).set('size', pageable.size);
    return this.http.get<IApiResponse<IPage<IConversation>>>(`${this.baseUrl}/users/${publicId}`, {
      params,
    });
  }

  searchConversation(
    word: string,
    pageable: IPageable,
  ): Observable<IApiResponse<IPage<IConversation>>> {
    const params = new HttpParams()
      .set('word', word)
      .set('page', pageable.page)
      .set('size', pageable.size);
    return this.http.get<IApiResponse<IPage<IConversation>>>(`${this.baseUrl}/search`, { params });
  }

  updateConversation(
    publicId: string,
    conversation: ICreateConversation,
  ): Observable<IApiResponse<ICreateConversation>> {
    return this.http.put<IApiResponse<ICreateConversation>>(
      `${this.baseUrl}/${publicId}`,
      conversation,
    );
  }

  deleteConversation(publicId: string): Observable<IApiResponse<IConversation>> {
    return this.http.delete<IApiResponse<IConversation>>(`${this.baseUrl}/${publicId}`);
  }

  leaveConversation(conversationId: string): Observable<IApiResponse<void>> {
    return this.http.delete<IApiResponse<void>>(`${this.baseUrl}/${conversationId}/leave`);
  }
}
