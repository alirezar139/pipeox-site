import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { watchIdle } from '../../core/idle-watch';
import { FaDatePipe } from '../../core/format';
import { SeoService } from '../../core/seo.service';
import { IconComponent, type IconName } from '../../shared/icon.component';
import { AdminApi, ROLE_LABELS } from './admin-api.service';
import { ToastService } from './ui/toast.service';

/** staff: also shown to support accounts (supportLabel replaces the label for them). */
const SECTIONS: { path: string; label: string; icon: IconName; exact?: boolean; developer?: boolean; staff?: boolean; supportLabel?: string }[] = [
  { path: '/admin', label: 'داشبورد', icon: 'home', exact: true },
  { path: '/admin/orders', label: 'سفارش‌ها', icon: 'cart', staff: true },
  { path: '/admin/inquiries', label: 'استعلام‌ها', icon: 'inbox', staff: true },
  { path: '/admin/chats', label: 'گفت‌وگوها', icon: 'headset', staff: true },
  { path: '/admin/products', label: 'محصولات', icon: 'box' },
  { path: '/admin/articles', label: 'مقالات و اخبار', icon: 'news' },
  { path: '/admin/projects', label: 'پروژه‌ها', icon: 'folder' },
  { path: '/admin/customers', label: 'مشتریان', icon: 'users' },
  { path: '/admin/subscribers', label: 'خبرنامه', icon: 'mail' },
  { path: '/admin/settings', label: 'تنظیمات سایت', icon: 'settings' },
  { path: '/admin/users', label: 'کاربران پنل', icon: 'lock', staff: true, supportLabel: 'تغییر رمز من' },
  { path: '/admin/system', label: 'سیستم', icon: 'code', developer: true },
];

const GROUPS = [
  { title: 'فروش و مشتریان', icon: 'users', paths: ['/admin/orders', '/admin/inquiries', '/admin/chats', '/admin/customers'] },
  { title: 'محصولات و برندها', icon: 'box', paths: ['/admin/products'] },
  { title: 'مدیریت محتوای سایت', icon: 'news', paths: ['/admin/articles', '/admin/projects', '/admin/subscribers'] },
  { title: 'تنظیمات و مدیریت سیستم', icon: 'settings', paths: ['/admin/settings', '/admin/users', '/admin/system'] },
] as const;

@Component({
  selector: 'app-admin-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, FaDatePipe],
  host: { class: 'admin-app' },
  template: `
    <aside class="adm-side" [class.open]="menu()">
      <a class="adm-brand" [routerLink]="api.isSupport() ? '/admin/chats' : '/admin'">
        <svg viewBox="0 0 46 39" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M6 1H33a12 12 0 0 1 0 24H18.4L14 36.4a3 3 0 0 1-2.8 2H3.4a2 2 0 0 1-1.9-2.7L4 3a2.6 2.6 0 0 1 2-2ZM3.42 10.6H31a2.2 2.2 0 0 1 0 4.4H3.08Z"/></svg>
        <span><b dir="ltr">PIPE<i>O</i>X</b><small>پنل مدیریت پایپکس</small></span>
      </a>
      <nav class="adm-nav">
        @if (!api.isSupport()) {
          <a routerLink="/admin" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="home" />داشبورد مدیریت</a>
        }
        @for (group of groups(); track group.title) {
          <details [open]="group.items.some(isCurrent)">
            <summary><app-icon [name]="group.icon" /><span>{{ group.title }}</span><app-icon name="chevron" /></summary>
            @for (s of group.items; track s.path) {
            <a [routerLink]="s.path" routerLinkActive="on">
            <app-icon [name]="s.icon" /><span>{{ (api.isSupport() && s.supportLabel) || s.label }}</span>
            @if (s.path === '/admin/inquiries' && api.newCount()) { <em>{{ api.newCount() }}</em> }
            @if (s.path === '/admin/chats' && api.chatUnread()) { <em>{{ api.chatUnread() }}</em> }
            @if (s.path === '/admin/orders' && api.orderTodo()) { <em>{{ api.orderTodo() }}</em> }
            </a>
            }
          </details>
        }
      </nav>
      <div class="adm-side-foot">
        <a href="/" target="_blank" rel="noopener"><app-icon name="eye" /><span>مشاهده سایت</span></a>
        <button type="button" (click)="logout()"><app-icon name="logout" /><span>خروج</span></button>
      </div>
    </aside>
    <div class="adm-main">
      <header class="adm-topbar">
        <button type="button" class="adm-menu-btn" aria-label="منو" (click)="menu.update((v) => !v)"><app-icon name="menu" /></button>
        <span class="adm-topbar-title">پنل مدیریت / {{ currentLabel() }}</span>
        <div class="adm-toolbar">
          <time>{{ today | faDate }}</time>
          <details>
            <summary aria-label="اعلان‌ها"><app-icon name="inbox" /> @if (api.chatUnread()) { <b>{{ api.chatUnread() }}</b> }</summary>
            <div class="adm-popover">
              <a routerLink="/admin/chats">گفت‌وگوهای خوانده‌نشده ({{ api.chatUnread() }})</a>
              <a routerLink="/admin/inquiries">استعلام‌های جدید ({{ api.newCount() }})</a>
              <a routerLink="/admin/orders">سفارش‌های در انتظار پیگیری ({{ api.orderTodo() }})</a>
            </div>
          </details>
          @if (api.current(); as me) {
            <details>
              <summary><span class="adm-me-avatar" aria-hidden="true">{{ me.name.charAt(0) }}</span><span class="adm-profile-name"><b>{{ me.name }}</b><small>{{ roleLabels[me.role] }}</small></span></summary>
              <div class="adm-popover"><a routerLink="/admin/users">حساب مدیریت</a><button type="button" (click)="logout()">خروج</button></div>
            </details>
          }
        </div>
      </header>
      <div class="adm-content"><router-outlet /></div>
    </div>
    <div class="adm-toasts" aria-live="polite">
      @for (t of toasts.items(); track t.id) { <div class="adm-toast" [class.err]="t.error">{{ t.text }}</div> }
    </div>
  `,
})
export class AdminShellComponent {
  protected readonly api = inject(AdminApi);
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly sections = computed(() => {
    const role = this.api.current()?.role;
    return SECTIONS.filter((s) => (role === 'support' ? s.staff : !s.developer || role === 'developer'));
  });
  protected readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly menu = signal(false);
  protected readonly today = new Date();
  private readonly url = signal(this.router.url);
  protected readonly isCurrent = (item: { path: string }) => {
    const url = this.url().split(/[?#]/)[0];
    return url === item.path || item.path !== '/admin' && url.startsWith(item.path + '/');
  };
  protected readonly currentLabel = computed(() => this.sections().find(this.isCurrent)?.label ?? 'نمای کلی');
  protected readonly groups = computed(() => GROUPS.map((group) => ({
    ...group,
    items: this.sections().filter((section) => group.paths.some((path) => path === section.path)),
  })).filter((group) => group.items.length));

  constructor() {
    inject(SeoService).set({ title: 'پنل مدیریت', path: '/admin', noindex: true });
    if (!this.api.isSupport()) void this.api.dashboard().catch(() => {});
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        this.url.set(e.urlAfterRedirects);
        this.menu.set(false);
      }
    });
    // 30 minutes without activity → sign out (the server enforces the same limit)
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const stop = watchIdle('admin', {
        ping: () => this.api.me(),
        timeout: () => void this.signOut('idle'),
      });
      destroy.onDestroy(stop);

      // New support chat messages: badge in the menu and a toast, wherever the admin is in the panel
      let known = -1;
      const pollChats = () =>
        this.api.refreshChatUnread().then(() => {
          const n = this.api.chatUnread();
          if (known >= 0 && n > known && !this.router.url.startsWith('/admin/chats')) this.toasts.show('پیام تازه در گفت‌وگوهای پشتیبانی');
          known = n;
        }, () => {});
      void pollChats();
      void this.api.orders().catch(() => undefined);
      const chatTimer = setInterval(pollChats, 20_000);
      destroy.onDestroy(() => clearInterval(chatTimer));
    });
  }

  private async signOut(reason?: 'idle') {
    await this.api.logout().catch(() => {});
    await this.router.navigate(['/account/login'], { queryParams: { next: '/admin', ...(reason ? { reason } : {}) } });
  }

  logout() {
    return this.signOut();
  }
}
