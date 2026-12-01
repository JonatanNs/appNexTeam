import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faArrowDown, faComments, faPaperPlane } from '@fortawesome/free-solid-svg-icons';
import { AutoScroll } from '../../../../shared/directives/auto-scroll';
import { ChatStore } from '../../state/chat.store';
import { HeaderConversation } from './components/header-conversation/header-conversation';
import { SidePanel } from './components/side-panel/side-panel';
import { UpdateConversation } from './components/update-conversation/update-conversation';

@Component({
  selector: 'app-conversation-page',
  imports: [
    FormsModule,
    DatePipe,
    FaIconComponent,
    AutoScroll,
    UpdateConversation,
    SidePanel,
    HeaderConversation,
  ],
  providers: [ChatStore],
  templateUrl: './conversation-page.html',
  styleUrl: './conversation-page.css',
})
export class ConversationPage {
  protected readonly faPaperPlane = faPaperPlane;
  protected readonly faArrowDown = faArrowDown;
  protected readonly faComments = faComments;

  protected readonly store = inject(ChatStore);
  private router = inject(Router);

  /** Paramètre de route `:conversationId`. */
  conversationId = input.required<string>();

  draft = signal('');

  constructor() {
    effect(() => {
      const id = this.conversationId();
      untracked(() => this.store.open(id));
    });

    effect(() => {
      if (this.store.unavailable()) {
        this.router.navigate(['/messageries']);
      }
    });
  }

  onSend(): void {
    this.store.send(this.draft());
    this.draft.set('');
  }

  onEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (!keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      this.onSend();
    }
  }
}
