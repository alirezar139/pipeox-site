import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LinkPipe, TPipe } from '../../core/i18n';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-auth-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TPipe, IconComponent, LinkPipe],
  host: { class: 'figma-auth' },
  template: `
    <section class="section section-tight">
      <div class="wrap auth-wrap">
        <div class="auth-frame-head">
          <a [routerLink]="'/' | link" [attr.aria-label]="'nav.home' | t" dir="ltr">PIPE<span>O</span>X</a>
        </div>
        <ng-content />
        <a class="auth-frame-back" [routerLink]="'/' | link"><app-icon name="home" />{{ 'nav.home' | t }}</a>
      </div>
    </section>
  `,
})
export class AuthFrameComponent {}
