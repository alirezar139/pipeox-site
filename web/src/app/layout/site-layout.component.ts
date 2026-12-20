import { DesignTextPipe } from '../core/design-text';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, Injector, signal, untracked, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from '../core/auth.store';
import { I18n, LinkPipe, stripLang, TPipe } from '../core/i18n';
import { watchIdle } from '../core/idle-watch';
import { FooterComponent } from './footer.component';
import { FigmaHeroComponent, type FigmaPage } from './figma-hero.component';
import { HeaderComponent } from './header.component';
import { SupportFabComponent } from './support-fab.component';
import { IconComponent } from '../shared/icon.component';
import { QuoteDialogComponent } from '../shared/quote/quote-dialog.component';
import { BRAND_LINKS } from '../features/products/brand-paths';

const FIGMA_PAGES: Readonly<Record<string, FigmaPage>> = {
  '/': 'home', '/products': 'products', '/contact': 'contact',
  '/insights': 'insights', '/about': 'about', '/projects': 'projects',
};

/** Public website shell: header, page, footer. */
@Component({
  selector: 'app-site-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, RouterOutlet, RouterLink, RouterLinkActive, HeaderComponent, FooterComponent, SupportFabComponent, LinkPipe, TPipe, FigmaHeroComponent, IconComponent, QuoteDialogComponent],
  host: {
    '[class.figma-public]': 'figmaPage() !== undefined || isBrand() || isAuth() || isContinuation() || path() === "/account"',
    '[class.figma-continuation]': 'isContinuation()',
    '[class.iran-reference-shell]': "isBrandDetail() || figmaPage() === 'home' || figmaPage() === 'products' || figmaPage() === 'insights'",
  },
  template: `
    <a class="skip-link" [routerLink]="path() | link" queryParamsHandling="preserve" fragment="main">{{ 'layout.skip' | t }}</a>
    <app-header [quoteAnchor]="!!figmaPage() || isBrand()" [designHeader]="isFigmaDesign()" [iranReference]="isFigmaDesign() || isArticle()" (quoteRequested)="openQuote()" />
    <main id="main">
      @if (figmaPage(); as page) {
        <app-figma-hero [page]="page" />
      }
      @if (figmaPage() || isBrand()) {
        <nav class="design-bottom" [attr.aria-label]="'nav.main' | t">
          <a [routerLink]="'/' | link" routerLinkActive="current" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page"><app-icon name="home" />{{ i18n.rtl() ? 'صفحه اصلی' : ('nav.home' | t) }}</a>
          <a [routerLink]="'/products' | link" routerLinkActive="current" ariaCurrentWhenActive="page"><app-icon name="layers" />{{ 'nav.products' | t }}</a>
          <button type="button" (click)="openQuote()"><app-icon name="doc-add" /><span>{{ 'درخواست' | designText }}<br>{{ 'پیش‌فاکتور' | designText }}</span></button>
          <a [routerLink]="'/contact' | link" routerLinkActive="current" ariaCurrentWhenActive="page"><app-icon name="headset" />{{ i18n.rtl() ? 'ارتباط با ما' : ('nav.contact' | t) }}</a>
          <a [routerLink]="(auth.user() ? '/account' : '/account/login') | link"><app-icon name="user" />{{ i18n.rtl() ? 'پروفایل' : ('nav.myAccount' | t) }}</a>
        </nav>
      }
      <router-outlet />
      @if (figmaPage() || isBrand()) {
        <app-quote-dialog [selectedProduct]="quoteBrand()" />
      }
    </main>
    <app-footer [iranReference]="isFigmaDesign() || isArticle()" />
    <app-support-fab />
  `,
})
export class SiteLayoutComponent {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly url = signal(this.router.currentNavigation()?.finalUrl?.toString() ?? this.router.url);
  private readonly doc = inject(DOCUMENT);
  private readonly hero = viewChild(FigmaHeroComponent);
  private readonly quoteDialog = viewChild(QuoteDialogComponent);
  protected readonly i18n = inject(I18n);
  protected readonly path = computed(() => stripLang(this.url()).split(/[?#]/)[0].replace(/\/$/, '') || '/');
  protected readonly figmaPage = computed(() => FIGMA_PAGES[this.path()]);
  protected readonly isBrand = computed(() => /^\/brands(?:\/[^/]+)?$/.test(this.path()));
  protected readonly isFigmaDesign = computed(() => !!this.figmaPage() || this.isBrand());
  protected readonly isBrandDetail = computed(() => this.isBrand() && this.path() !== '/brands');
  protected readonly isArticle = computed(() => /^\/insights\/[^/]+$/.test(this.path()));
  protected readonly quoteBrand = computed(() => BRAND_LINKS.find((brand) => this.path() === '/brands/' + brand.slug)?.name ?? '');
  protected readonly isAuth = computed(() => /^\/account\/(login|register|forgot|reset)$/.test(this.path()));
  protected readonly isContinuation = computed(() => /^(?:\/(?:products|insights)\/[^/]+|\/account\/orders\/[^/]+|\/(?:cart|checkout))$/.test(this.path()));

  protected openQuote() {
    if (this.figmaPage() !== 'home' && this.doc.defaultView?.matchMedia?.('(max-width: 760px)').matches) {
      this.quoteDialog()?.open();
      return;
    }
    const hero = this.hero();
    if (hero) hero.openQuote();
    else if (this.path() === '/brands') void this.router.navigate([this.i18n.link('/contact')], { fragment: 'figma-quote' });
    else this.doc.getElementById('figma-quote')?.scrollIntoView({ block: 'start' });
  }

  constructor() {
    const doc = this.doc;
    const router = this.router;
    const injector = inject(Injector);
    // The homepage header floats over the hero (styles keyed on body.is-home)
    const mark = (url: string) => doc.body.classList.toggle('is-home', /^\/((en|de)\/?)?$/.test(url.split(/[?#]/)[0]));
    mark(this.url());
    router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        const previousPath = this.path();
        this.url.set(e.urlAfterRedirects);
        if (previousPath !== this.path()) this.hero()?.closeQuote();
        this.quoteDialog()?.close();
        if (this.doc.defaultView?.matchMedia && e.urlAfterRedirects.endsWith('#figma-quote')) {
          afterNextRender(() => {
            if (this.url() === e.urlAfterRedirects) this.openQuote();
          }, { injector });
        }
        mark(e.urlAfterRedirects);
      }
    });
    const auth = this.auth;
    const i18n = this.i18n;
    afterNextRender(() => void auth.refresh());

    // Signed-in customers: 30 minutes without activity → sign out (the server enforces the same limit)
    let stop: (() => void) | null = null;
    effect(() => {
      const signedIn = !!auth.user();
      untracked(() => {
        stop?.();
        stop = null;
        if (!signedIn) return;
        stop = watchIdle('customer', {
          ping: () => auth.refresh(true),
          timeout: async () => {
            await auth.logout().catch(() => auth.set(null));
            if (/^\/((en|de)\/)?account/.test(router.url)) await router.navigate([i18n.link('/account/login')], { queryParams: { reason: 'idle' } });
          },
        });
      });
    });
    inject(DestroyRef).onDestroy(() => stop?.());
  }
}
