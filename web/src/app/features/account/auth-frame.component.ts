import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../../core/i18n';
import { IconComponent } from '../../shared/icon.component';
import { PageHeroComponent } from '../../shared/page-hero.component';

@Component({
  selector: 'app-auth-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TPipe, IconComponent, PageHeroComponent],
  host: { '[class.figma-auth]': "i18n.lang() === 'fa'" },
  template: `
    @if (i18n.lang() !== 'fa') {
      <app-page-hero [heading]="heading()" [eyebrow]="'eb.account' | t" [lead]="lead()" />
    }
    <section class="section section-tight">
      <div class="wrap auth-wrap">
        @if (i18n.lang() === 'fa') {
          <div class="auth-frame-head">
            <a routerLink="/" aria-label="صفحهٔ اصلی پایپکس" dir="ltr">PIPE<span>O</span>X</a>
          </div>
        }
        <ng-content />
        @if (i18n.lang() === 'fa') {
          <a class="auth-frame-back" routerLink="/"><app-icon name="home" />بازگشت به صفحهٔ اصلی</a>
        }
      </div>
    </section>
  `,
})
export class AuthFrameComponent {
  readonly heading = input.required<string>();
  readonly lead = input('');
  protected readonly i18n = inject(I18n);
}
