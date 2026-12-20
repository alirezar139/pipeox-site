import { DesignTextPipe } from '../../core/design-text';
import { ChangeDetectionStrategy, Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { IconComponent } from '../icon.component';
import { QuoteFormComponent } from './quote-form.component';

@Component({
  selector: 'app-quote-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, IconComponent, QuoteFormComponent],
  template: `
    <dialog #dialog [attr.aria-label]="'فرم درخواست پیش‌فاکتور' | designText" (close)="visible.set(false)">
      <div class="quote-dialog-panel">
        <header><app-icon name="clipboard" /><strong>{{ 'فرم درخواست پیش‌فاکتور' | designText }}</strong></header>
        @if (visible()) { <app-quote-form [figma]="true" [hero]="true" [selectedProduct]="selectedProduct()" /> }
      </div>
      <button class="close-quote" type="button" (click)="close()">{{ 'بستن' | designText }}</button>
    </dialog>
  `,
  styles: `
    dialog { width: min(390px, 100vw); max-width: 100%; min-height: min(815px, calc(100dvh - 16px)); max-height: calc(100dvh - 16px); padding: 24px 20px; border: 0; border-radius: 17px; background: #f9f3e7; color: #102d3e; }
    dialog::backdrop { background: #101c2580; }
    .quote-dialog-panel { overflow: hidden; border: 1px solid #e8dfd3; border-radius: 19px; background: #fbf7f1; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-height: 63px; padding: 12px; font-size: 19px; }
    header app-icon { color: #bd5600; font-size: 18px; }
    .close-quote { width: calc(100% - 24px); min-height: 46px; margin: 24px 12px 0; border: 1px solid #d5c9b9; border-radius: 10px; color: #102d3e; background: #e7e0d6; font-weight: 700; cursor: pointer; }
  `,
})
export class QuoteDialogComponent {
  readonly selectedProduct = input('');
  protected readonly visible = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open() {
    this.dialog().nativeElement.showModal();
    this.visible.set(true);
  }

  close() {
    if (this.visible()) this.dialog().nativeElement.close();
  }
}
