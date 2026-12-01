import {
  afterNextRender,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';

/**
 * Scroll « façon messagerie » sur un conteneur scrollable :
 * - descend en bas au premier affichage de la liste ;
 * - suit les nouveaux éléments ajoutés en bas si l'utilisateur est déjà en bas,
 *   sinon les compte dans `unseenCount` ;
 * - émet `reachedTop` quand l'utilisateur remonte en haut (pour charger l'historique).
 *
 * @example
 * <div #scroller="autoScroll" [appAutoScroll]="messages()" (reachedTop)="loadMore()">…</div>
 * <button (click)="scroller.scrollToBottom()">{{ scroller.unseenCount() }} nouveaux</button>
 */
@Directive({
  selector: '[appAutoScroll]',
  exportAs: 'autoScroll',
  host: { '(scroll)': 'onScroll()' },
})
export class AutoScroll {
  /** Éléments affichés dans le conteneur : sert à détecter les ajouts en bas. */
  readonly items = input.required<readonly unknown[]>({ alias: 'appAutoScroll' });
  /** Distance en pixels sous laquelle on considère être en haut ou en bas. */
  readonly threshold = input(100);

  readonly reachedTop = output<void>();

  private readonly _unseenCount = signal(0);
  /** Nombre d'éléments ajoutés en bas pendant que l'utilisateur lisait plus haut. */
  readonly unseenCount = this._unseenCount.asReadonly();

  private readonly el: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private nearBottom = true;
  private previous: readonly unknown[] = [];

  constructor() {
    effect(() => {
      const items = this.items();
      untracked(() => this.onItemsChange(items));
    });
  }

  onScroll(): void {
    if (this.el.scrollTop < this.threshold()) {
      this.reachedTop.emit();
    }
    this.nearBottom = this.el.scrollHeight - this.el.scrollTop - this.el.clientHeight < this.threshold();
    if (this.nearBottom) {
      this._unseenCount.set(0);
    }
  }

  scrollToBottom(): void {
    this.el.scrollTop = this.el.scrollHeight;
    this.nearBottom = true;
    this._unseenCount.set(0);
  }

  private onItemsChange(items: readonly unknown[]): void {
    const previous = this.previous;
    this.previous = items;

    if (items.length === 0) {
      this._unseenCount.set(0);
      return;
    }

    const previousLast = previous.at(-1);
    if (previousLast === items.at(-1)) {
      return; // rien d'ajouté en bas (ex. historique chargé en haut)
    }

    const previousLastIndex = previous.length ? items.lastIndexOf(previousLast) : -1;
    if (previousLastIndex === -1) {
      // nouvelle liste (premier chargement ou autre conversation)
      this.scrollToBottomAfterRender();
      return;
    }

    if (this.nearBottom) {
      this.scrollToBottomAfterRender();
    } else {
      this._unseenCount.update((n) => n + items.length - 1 - previousLastIndex);
    }
  }

  private scrollToBottomAfterRender(): void {
    afterNextRender(() => this.scrollToBottom(), { injector: this.injector });
  }
}
