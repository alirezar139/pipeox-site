import { ChangeDetectionStrategy, Component, Directive, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth.store';
import { ApiService } from '../../core/http/api.service';
import { I18n, LinkPipe, TPipe } from '../../core/i18n';
import type { Account, ApiError } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { CaptchaComponent } from '../../shared/captcha.component';
import { IconComponent } from '../../shared/icon.component';
import { PasswordToggleComponent } from '../../shared/password-toggle.component';
import { AuthFrameComponent } from './auth-frame.component';

/** Only same-site paths after login (no open redirects); default: the account page in the current language. */
const safeNext = (next: string | undefined, i18n: I18n) => (next && /^\/(?![/\\])/.test(next) ? i18n.switchUrl(next, i18n.lang()) : i18n.link('/account'));

@Directive()
abstract class FormPage {
  protected readonly api = inject(ApiService);
  protected readonly auth = inject(AuthStore);
  protected readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly busy = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly captcha = viewChild(CaptchaComponent);

  /** The captcha fields to send with the request (empty when the form has no captcha). */
  protected cap = () => this.captcha()?.fields() ?? {};

  protected async run(fn: () => Promise<void>) {
    this.busy.set(true);
    this.error.set(null);
    try {
      await fn();
    } catch (e) {
      this.error.set(e as ApiError);
      void this.captcha()?.reload(); // each captcha is single-use
    } finally {
      this.busy.set(false);
    }
  }
  protected bad = (field: string) => this.error()?.field === field || null;
}

const SHARED = [FormsModule, RouterLink, IconComponent, AuthFrameComponent, CaptchaComponent, PasswordToggleComponent, TPipe, LinkPipe];

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: SHARED,
  template: `
    <app-auth-frame>
        <form class="auth-card glass" (ngSubmit)="submit()" novalidate>
          @if (challenge) {
            <h1>{{ 'acc.changePassword' | t }}</h1>
            <p>{{ 'acc.firstPassword' | t }}</p>
            @if (error(); as e) { <p class="notice notice-error" role="alert">{{ e.message }}</p> }
            <label class="field"><app-icon name="lock" />
              <input #newPw type="password" name="newPassword" [(ngModel)]="newPassword" dir="ltr"
                [placeholder]="'acc.newSecret' | t" [attr.aria-label]="'acc.newSecret' | t" autocomplete="new-password" minlength="10" maxlength="200" required>
              <app-pw-toggle [for]="newPw" />
            </label>
            <label class="field"><app-icon name="lock" />
              <input #repeatPw type="password" name="confirmPassword" [(ngModel)]="confirmation" dir="ltr"
                [placeholder]="'acc.repeatSecret' | t" [attr.aria-label]="'acc.repeatSecret' | t" autocomplete="new-password" maxlength="200" required>
              <app-pw-toggle [for]="repeatPw" />
            </label>
            @if (confirmation && newPassword !== confirmation) {
              <p class="notice notice-error" role="alert">{{ 'acc.differentSecrets' | t }}</p>
            }
            <button type="submit" class="btn btn-block" [disabled]="busy() || !canSave()">{{ 'acc.saveAndEnter' | t }}</button>
            <a class="auth-link" [href]="'/account/login' | link">{{ 'acc.backToLogin' | t }}</a>
          } @else {
          <h1>{{ 'acc.login' | t }}</h1>
          @if (reason() === 'idle' && !error()) { <p class="notice notice-ok" role="status">{{ 'acc.idle' | t }}</p> }
          @if (error(); as e) { <p class="notice notice-error" role="alert">{{ e.message }}</p> }
          <label class="field"><app-icon name="user" /><input name="login" [(ngModel)]="login" dir="ltr" [placeholder]="'acc.emailOrUser' | t" [attr.aria-label]="'acc.emailOrUser' | t" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="190" required></label>
          <label class="field"><app-icon name="lock" /><input #pw type="password" name="password" [(ngModel)]="password" [placeholder]="'acc.password' | t" [attr.aria-label]="'acc.password' | t" autocomplete="current-password" required><app-pw-toggle [for]="pw" /></label>
          <app-captcha [invalid]="!!bad('captcha')" />
          <button class="btn btn-block" type="submit" [disabled]="busy()"><span>{{ (busy() ? 'acc.loggingIn' : 'acc.login') | t }}</span></button>
          <div class="auth-links">
            <a [routerLink]="'/account/forgot' | link">{{ 'acc.forgotLink' | t }}</a>
            <span>{{ 'acc.noAccount' | t }} <a [routerLink]="'/account/register' | link" [queryParams]="{ next: next() }">{{ 'acc.registerLink' | t }}</a></span>
          </div>
          }
        </form>
    </app-auth-frame>
  `,
})
export class LoginPage extends FormPage {
  readonly next = input<string>();
  readonly reason = input<string>();
  /** Email (customers) or username (panel staff: admin, support, developer). */
  protected login = '';
  protected password = '';
  protected challenge = '';
  protected newPassword = '';
  protected confirmation = '';
  protected canSave = () => this.newPassword.length >= 10 && this.newPassword === this.confirmation;

  constructor() {
    super();
    inject(SeoService).set({ title: this.i18n.t('acc.hero'), path: '/account/login', noindex: true });
  }

  submit() {
    if (this.busy() || (this.challenge && !this.canSave())) return;
    return this.run(async () => {
      const id = this.login.trim();
      type LoginResult = { challenge: string } | { user: Account } | { admin: unknown };
      const customer = id.includes('@');
      const r = this.challenge
        ? await this.api.post<LoginResult>('/api/auth/first-password', { challenge: this.challenge, password: this.newPassword })
        : await this.api.post<LoginResult>(customer ? '/api/auth/login' : '/api/admin/login', {
            ...(customer ? { email: id } : { username: id }), password: this.password, ...this.cap(),
          });
      this.password = this.newPassword = this.confirmation = '';
      if ('challenge' in r) {
        this.challenge = r.challenge;
        return;
      }
      if ('user' in r) {
        this.auth.set(r.user);
        await this.openAfterLogin(safeNext(this.next(), this.i18n));
      } else {
        // Panel staff: their own session, then into the admin panel
        const next = this.next();
        await this.openAfterLogin(next?.startsWith('/admin') ? next : '/admin');
      }
    });
  }

  private async openAfterLogin(path: string) {
    try {
      await this.router.navigateByUrl(path);
    } catch (error) {
      // An open login tab can reference lazy chunks removed by a newer build.
      // The session cookie is already set. Fetch fresh HTML without repeating the POST.
      if (!(error instanceof Error) || !/failed to fetch dynamically imported module|loading module script failed|importing a module script failed|error loading dynamically imported module/i.test(error.message)) {
        throw error;
      }
      const target = new URL(path, window.location.origin);
      if (target.origin !== window.location.origin) throw error;
      window.location.replace(target.href);
    }
  }
}

@Component({
  selector: 'app-register-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: SHARED,
  template: `
    <app-auth-frame>
        <form class="auth-card glass" (ngSubmit)="submit()" novalidate>
          <h1>{{ 'acc.register' | t }}</h1>
          @if (error(); as e) { <p class="notice notice-error" role="alert">{{ e.message }}</p> }
          <label class="field"><app-icon name="user" /><input name="name" [(ngModel)]="f.name" [placeholder]="'quote.name' | t" [attr.aria-label]="'quote.name' | t" autocomplete="name" maxlength="100" required [attr.aria-invalid]="bad('name')"></label>
          <label class="field"><app-icon name="mail" /><input type="email" name="email" [(ngModel)]="f.email" dir="ltr" [placeholder]="'acc.email' | t" [attr.aria-label]="'acc.email' | t" autocomplete="email" maxlength="190" required [attr.aria-invalid]="bad('email')"></label>
          <label class="field"><app-icon name="phone" /><input type="tel" name="phone" [(ngModel)]="f.phone" inputmode="tel" [placeholder]="'quote.phone' | t" [attr.aria-label]="'quote.phone' | t" autocomplete="tel" maxlength="30" required [attr.aria-invalid]="bad('phone')"></label>
          <label class="field"><app-icon name="list" /><input name="company" [(ngModel)]="f.company" [placeholder]="'acc.company' | t" [attr.aria-label]="'acc.company' | t" autocomplete="organization" maxlength="150"></label>
          <label class="field"><app-icon name="lock" /><input #pw type="password" name="password" [(ngModel)]="f.password" [placeholder]="'acc.passwordNew8' | t" [attr.aria-label]="'acc.passwordNew8' | t" autocomplete="new-password" minlength="8" required [attr.aria-invalid]="bad('password')"><app-pw-toggle [for]="pw" /></label>
          <div class="hp" aria-hidden="true"><label>Website <input name="website" [(ngModel)]="f.website" tabindex="-1" autocomplete="off"></label></div>
          <app-captcha [invalid]="!!bad('captcha')" />
          <button class="btn btn-block" type="submit" [disabled]="busy()"><span>{{ (busy() ? 'acc.creating' : 'acc.create') | t }}</span></button>
          <div class="auth-links"><span>{{ 'acc.haveAccount' | t }} <a [routerLink]="'/account/login' | link" [queryParams]="{ next: next() }">{{ 'acc.loginLink' | t }}</a></span></div>
        </form>
    </app-auth-frame>
  `,
})
export class RegisterPage extends FormPage {
  readonly next = input<string>();
  protected f = { name: '', email: '', phone: '', company: '', password: '', website: '' };

  constructor() {
    super();
    inject(SeoService).set({ title: this.i18n.t('acc.registerHero'), path: '/account/register', noindex: true });
  }

  submit() {
    return this.run(async () => {
      const r = await this.api.post<{ user: Account }>('/api/auth/register', { ...this.f, ...this.cap() });
      this.auth.set(r.user);
      await this.router.navigateByUrl(safeNext(this.next(), this.i18n), { state: { welcome: true } });
    });
  }
}

@Component({
  selector: 'app-forgot-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, IconComponent, AuthFrameComponent, CaptchaComponent, TPipe, LinkPipe],
  template: `
    <app-auth-frame>
        <form class="auth-card glass" (ngSubmit)="submit()" novalidate>
          <h1>{{ 'acc.forgotHero' | t }}</h1>
          @if (done(); as d) {
            @if (d.emailEnabled) {
              <p class="notice notice-ok">{{ 'acc.forgotSent' | t }}</p>
            } @else {
              <p class="notice notice-error">{{ 'acc.forgotNoEmail' | t }}</p>
            }
          } @else {
            @if (error(); as e) { <p class="notice notice-error" role="alert">{{ e.message }}</p> }
            <p class="auth-hint">{{ 'acc.forgotHint' | t }}</p>
            <label class="field"><app-icon name="mail" /><input type="email" name="email" [(ngModel)]="email" dir="ltr" [placeholder]="'acc.email' | t" [attr.aria-label]="'acc.email' | t" autocomplete="email" required></label>
            <app-captcha [invalid]="!!bad('captcha')" />
            <button class="btn btn-block" type="submit" [disabled]="busy()"><span>{{ 'acc.sendLink' | t }}</span></button>
          }
          <div class="auth-links"><a [routerLink]="'/account/login' | link">{{ 'acc.backToLogin' | t }}</a></div>
        </form>
    </app-auth-frame>
  `,
})
export class ForgotPage extends FormPage {
  protected email = '';
  protected readonly done = signal<{ emailEnabled: boolean } | null>(null);

  constructor() {
    super();
    inject(SeoService).set({ title: this.i18n.t('acc.forgotHero'), path: '/account/forgot', noindex: true });
  }

  submit() {
    return this.run(async () => {
      this.done.set(await this.api.post<{ emailEnabled: boolean }>('/api/auth/forgot', { email: this.email, ...this.cap() }));
    });
  }
}

@Component({
  selector: 'app-reset-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, IconComponent, AuthFrameComponent, PasswordToggleComponent, TPipe, LinkPipe],
  template: `
    <app-auth-frame>
        <form class="auth-card glass" (ngSubmit)="submit()" novalidate>
          <h1>{{ 'acc.resetTitle' | t }}</h1>
          @if (!token()) {
            <p class="notice notice-error">{{ 'acc.resetInvalid' | t }}</p>
            <div class="auth-links"><a [routerLink]="'/account/forgot' | link">{{ 'acc.newLink' | t }}</a></div>
          } @else {
            @if (error(); as e) { <p class="notice notice-error" role="alert">{{ e.message }}</p> }
            <label class="field"><app-icon name="lock" /><input #pw type="password" name="password" [(ngModel)]="password" [placeholder]="'acc.passwordNew' | t" [attr.aria-label]="'acc.passwordNew' | t" autocomplete="new-password" minlength="8" required><app-pw-toggle [for]="pw" /></label>
            <button class="btn btn-block" type="submit" [disabled]="busy()"><span>{{ 'acc.savePassword' | t }}</span></button>
          }
        </form>
    </app-auth-frame>
  `,
})
export class ResetPage extends FormPage {
  readonly token = input<string>();
  protected password = '';

  constructor() {
    super();
    inject(SeoService).set({ title: this.i18n.t('acc.resetHero'), path: '/account/reset', noindex: true });
  }

  submit() {
    return this.run(async () => {
      const r = await this.api.post<{ user: Account }>('/api/auth/reset', { token: this.token(), password: this.password });
      this.auth.set(r.user);
      await this.router.navigateByUrl(this.i18n.link('/account'));
    });
  }
}
