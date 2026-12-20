import { DesignTextPipe } from '../core/design-text';
import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthStore } from '../core/auth.store';
import { CartStore } from '../core/cart.store';
import { FaNumPipe } from '../core/format';
import { I18n, LANG_LIST, LANG_META, LinkPipe, TPipe, type Lang } from '../core/i18n';
import { SiteStore } from '../core/site.store';
import { BRAND_LINKS, brandPath } from '../features/products/brand-paths';
import { FIGMA_CATEGORIES } from '../features/products/figma-categories';
import { IconComponent } from '../shared/icon.component';
import { LogoComponent } from './logo.component';
import { HEADER_NAV } from './nav';
import { IRAN_REFERENCE_CONTACT } from './iran-reference-contact';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, RouterLink, RouterLinkActive, IconComponent, LogoComponent, TPipe, LinkPipe, FaNumPipe],
  host: {
    class: 'site-header',
    '[class.scrolled]': 'scrolled() || menuOpen()',
    '(window:scroll)': 'onScroll()',
    '(document:keydown.escape)': 'menuOpen.set(false); langOpen.set(false); closeBrands(); productsOpen.set(false)',
    '(document:click)': 'langOpen.set(false); closeBrands(); productsOpen.set(false)',
  },
  template: `
    <div class="wrap-header nav">
      <app-logo />
      <a class="figma-wordmark" [routerLink]="'/' | link" [attr.aria-label]="'nav.home' | t" dir="ltr">
        @if (iranReference()) {
          <img class="reference-wordmark" src="/assets/img/figma-home/pipeox-wordmark.svg" alt="" width="208" height="46">
          <span class="reference-mobile-wordmark">PIPE<span>O</span>X</span>
        } @else { PIPE<span>O</span>X }
      </a>
      <nav class="links" id="navlinks" [class.open]="menuOpen()" [attr.aria-label]="'nav.main' | t">
        @for (item of nav; track item.path) {
          <a [routerLink]="item.path | link" routerLinkActive="active" ariaCurrentWhenActive="page"
            [routerLinkActiveOptions]="{ exact: item.exact }" (click)="menuOpen.set(false)">{{ item.key | t }}</a>
        }
      </nav>
      <nav class="figma-links" [attr.aria-label]="'nav.main' | t">
        <a [routerLink]="'/' | link" routerLinkActive="current" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">{{ 'صفحه اصلی' | designText }}</a>
        <div class="product-menu-anchor">
          <a [routerLink]="'/products' | link">{{ 'محصولات' | designText }}</a>
          <button class="brands-trigger" type="button" [attr.aria-label]="'دسته‌بندی محصولات' | designText" aria-controls="header-catalog" [attr.aria-expanded]="productsOpen()"
            (click)="$event.stopPropagation(); langOpen.set(false); closeBrands(); productsOpen.set(!productsOpen())"><app-icon name="chevron" /></button>
          @if (productsOpen()) {
            <nav class="header-catalog" id="header-catalog" [attr.aria-label]="'دسته‌بندی محصولات' | designText" (click)="$event.stopPropagation()">
              <div class="header-catalog-tabs">
                <a [routerLink]="'/products' | link" (click)="productsOpen.set(false)">{{ 'دسته‌بندی محصولات' | designText }}</a>
                @for (category of categories; track category.title; let index = $index) {
                  <button type="button" [attr.aria-pressed]="activeCategory() === index" (click)="activeCategory.set(index)" (pointerenter)="activeCategory.set(index)">
                    {{ (category.title) | designText }} <app-icon name="chevron" />
                  </button>
                }
              </div>
              <div class="header-catalog-brands">
                @for (brand of categories[activeCategory()].brands.slice().reverse(); track brand.title) {
                  <article>
                    <img [src]="'/assets/img/figma-home/' + brand.image + '.webp'" alt="" width="216" height="174">
                    <strong>{{ (brand.title) | designText }}</strong>
                    <a [routerLink]="brandPath(brand.title) | link" (click)="productsOpen.set(false)">{{ 'مشاهده جزئیات' | designText }}</a>
                  </article>
                }
              </div>
            </nav>
          }
        </div>
        <details #brandDisclosure class="brand-disclosure" (click)="$event.stopPropagation()">
          <summary class="brands-trigger" aria-controls="brand-menu" (click)="langOpen.set(false); productsOpen.set(false)">{{ 'برند' | designText }} <app-icon name="chevron" /></summary>
          <nav class="brands-menu" id="brand-menu" [attr.aria-label]="'برندهای پایپکس' | designText">
            <h2>{{ 'برندهای پایپکس' | designText }}</h2>
            <p>{{ 'برند موردنظر خود را انتخاب کنید.' | designText }}</p>
            <div>
              @for (brand of brands; track brand.slug) {
                <a [routerLink]="('/brands/' + brand.slug) | link" (click)="closeBrands()">{{ (brand.name) | designText }}</a>
              }
            </div>
          </nav>
        </details>
        <a [routerLink]="'/projects' | link">{{ 'گالری' | designText }}</a>
        <a [routerLink]="'/insights' | link">{{ 'مقالات' | designText }}</a>
        <a [routerLink]="'/about' | link">{{ 'درباره ما' | designText }}</a>
        <a [routerLink]="'/contact' | link">{{ 'ارتباط با ما' | designText }}</a>
      </nav>
      <div class="nav-actions">
        <form class="search" role="search" (submit)="search($event, q.value)">
          <label for="site-search" class="search-ico"><app-icon name="search" /></label>
          <input #q id="site-search" type="search" name="q" [placeholder]="(designHeader() && i18n.rtl() ? 'جستجوی محصولات...' : ('nav.search' | t)) | designText" [attr.aria-label]="'nav.searchLabel' | t" autocomplete="off">
        </form>
        @if (designHeader()) {
          @let desktopPhone = site.settings().contact.phone || reference.headerPhone;
          @let mobilePhone = site.settings().contact.phone || reference.phones[1];
          <a class="figma-phone figma-phone-desktop" [href]="'tel:' + tel(desktopPhone)" dir="ltr">{{ desktopPhone }}</a>
          <a class="figma-phone figma-phone-mobile" [href]="'tel:' + tel(mobilePhone)" dir="ltr"><app-icon name="phone" />{{ mobilePhone }}</a>
        }
        <div class="lang-switch" (click)="$event.stopPropagation()">
          <button type="button" class="lang-btn" (click)="closeBrands(); productsOpen.set(false); langOpen.update((v) => !v)" [attr.aria-expanded]="langOpen()" aria-haspopup="true"
            [attr.aria-label]="('nav.language' | t) + ': ' + meta[i18n.lang()].label">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>
            <span>{{ meta[i18n.lang()].short }}</span>
          </button>
          @if (langOpen()) {
            <ul class="lang-menu" role="menu">
              @for (l of langs; track l) {
                <li role="none">
                  <a role="menuitem" [attr.href]="languageUrl(l)" [attr.hreflang]="l" [attr.lang]="l" [class.on]="l === i18n.lang()"
                    (click)="switchTo($event, l)">
                    <b>{{ meta[l].short }}</b><span>{{ meta[l].label }}</span>
                  </a>
                </li>
              }
            </ul>
          }
        </div>
        <a class="pill pill-ghost nav-account" routerLinkActive="is-active" [routerLink]="(auth.user() ? '/account' : '/account/login') | link"
          [attr.aria-label]="(auth.user() ? 'nav.myAccount' : 'nav.login') | t"
          [attr.title]="auth.user()?.email ?? ('nav.login' | t)">
          <app-icon name="user" /><span>{{ (auth.user() ? 'nav.myAccount' : 'nav.login') | t }}</span>
        </a>
        @if (!designHeader() && cart.count()) {
          <a class="pill pill-ghost nav-cart" routerLinkActive="is-active" [routerLink]="'/cart' | link" [attr.aria-label]="('nav.cart' | t) + ' (' + cart.count() + ')'">
            <app-icon name="cart" /><em>{{ cart.count() | faNum }}</em>
          </a>
        }
        <span class="nav-sep" aria-hidden="true"></span>
        @if (quoteAnchor()) {
          <a class="figma-quote-link" href="#figma-quote" (click)="$event.preventDefault(); quoteRequested.emit()">{{ 'درخواست پیش‌فاکتور' | designText }}</a>
        } @else {
          <a class="figma-quote-link" [routerLink]="'/contact' | link">{{ i18n.rtl() ? 'درخواست پیش‌فاکتور' : ('nav.ctaShort' | t) }}</a>
        }
        <a class="btn-cta" [routerLink]="'/contact' | link" routerLinkActive="is-active" ariaCurrentWhenActive="page">
          <span class="cta-full">{{ 'nav.cta' | t }}</span><span class="cta-short">{{ 'nav.ctaShort' | t }}</span><i class="btn-dot"><app-icon name="arrow" /></i>
        </a>
        <button class="hamb" type="button" [attr.aria-label]="(menuOpen() ? 'nav.closeMenu' : 'nav.openMenu') | t" aria-controls="navlinks"
          [attr.aria-expanded]="menuOpen()" (click)="menuOpen.update((v) => !v)">
          <app-icon [name]="menuOpen() ? 'close' : 'menu'" />
        </button>
      </div>
    </div>
  `,
})
export class HeaderComponent {
  readonly quoteAnchor = input(false);
  readonly designHeader = input(false);
  readonly iranReference = input(false);
  readonly quoteRequested = output<void>();
  protected readonly reference = IRAN_REFERENCE_CONTACT;
  protected readonly nav = HEADER_NAV;
  protected readonly langs = LANG_LIST;
  protected readonly brands = BRAND_LINKS;
  private readonly brandDisclosure = viewChild<ElementRef<HTMLDetailsElement>>('brandDisclosure');
  protected readonly categories = FIGMA_CATEGORIES;
  protected readonly brandPath = brandPath;
  protected readonly productsOpen = signal(false);
  protected readonly activeCategory = signal(0);
  protected readonly meta = LANG_META;
  protected readonly auth = inject(AuthStore);
  protected readonly cart = inject(CartStore);
  protected readonly i18n = inject(I18n);
  protected readonly router = inject(Router);
  protected readonly site = inject(SiteStore);
  protected tel = (v: string) => v.replace(/[^\d+]/g, '');
  protected readonly scrolled = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly langOpen = signal(false);

  constructor() {
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        this.menuOpen.set(false);
        this.langOpen.set(false);
        this.closeBrands();
        this.productsOpen.set(false);
      }
    });
  }

  protected closeBrands() {
    const details = this.brandDisclosure()?.nativeElement;
    if (details) details.open = false;
  }

  onScroll() {
    this.scrolled.set(window.scrollY > 24);
  }

  search(e: Event, value: string) {
    e.preventDefault();
    this.router.navigate([this.i18n.link('/products')], { queryParams: { q: value.trim() || null } });
  }

  protected languageUrl(lang: Lang) {
    const url = this.router.url;
    return this.i18n.switchUrl(url, lang);
  }

  switchTo(e: MouseEvent, lang: Lang) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    this.langOpen.set(false);
    if (lang !== this.i18n.lang()) void this.router.navigateByUrl(this.languageUrl(lang));
  }
}
