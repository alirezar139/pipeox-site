import { DesignTextPipe } from '../../core/design-text';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Product } from '../../core/models';
import { I18n, LinkPipe, TPipe } from '../../core/i18n';
import { SeoService } from '../../core/seo.service';
import { ProductCardComponent } from '../../shared/cards';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { IconComponent } from '../../shared/icon.component';
import { FIGMA_CATEGORIES } from './figma-categories';
import { brandPath } from './brand-paths';


@Component({
  selector: 'app-products-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, PageHeroComponent, ProductCardComponent, RouterLink, TPipe, LinkPipe, IconComponent],
  styleUrl: './products-figma.css',
  template: `
    @if (!q()) {
      <section class="figma-catalog wrap" aria-labelledby="products-heading">
        <h1 id="products-heading">{{ 'محصولات پایپکس' | designText }}</h1>
        <a class="mobile-brands-link" [routerLink]="'/brands' | link">{{ 'مشاهدهٔ همهٔ برندها' | designText }} <app-icon name="chevron" /></a>
        <div class="figma-catalog-grid">
          @for (category of categories; track category.key) {
            <details name="product-category" [class.mobile-category]="category.mobileOnly" [style.--mobile-order]="category.mobileOrder"
              [attr.id]="'category-' + category.key" [open]="selectedCategory() === category.key">
              <summary>
                <img [src]="'/assets/img/figma-home/' + category.image + '.webp'" alt="" loading="lazy">
                <span class="desktop-category">{{ i18n.rtl() ? 'محصولات ' : '' }}{{ (category.desktopLabel) | designText }}</span>
                <span class="mobile-category-label">{{ (category.mobileLabel) | designText }}</span>
                <span class="category-cta">{{ 'مشاهده برندها' | designText }}</span><app-icon name="chevron-down" />
              </summary>
              <div class="category-brands">
                @for (brand of category.brands; track brand.title) {
                  <a [routerLink]="brandPath(brand.title) | link">{{ (brand.title) | designText }} <app-icon name="chevron" /></a>
                }
              </div>
            </details>
          }
        </div>
      </section>
      <section class="catalog-gallery" aria-labelledby="catalog-gallery-title">
        <div class="catalog-gallery-copy">
          <h2 id="catalog-gallery-title">{{ 'گالری ما' | designText }}</h2>
          <p>{{ 'محصولات و برندهای متنوع' | designText }}<br>{{ 'ساختمانی و صنعتی ما را کاوش کنید.' | designText }}</p>
          <a [routerLink]="'/projects' | link">{{ 'مشاهده گالری' | designText }}</a>
        </div>
        @for (image of galleryImages; track $index) {
          <div class="catalog-gallery-image" [style.left.%]="image.frame[0] / 1415 * 100" [style.top.%]="image.frame[1] / 800 * 100"
            [style.width.%]="image.frame[2] / 1415 * 100" [style.height.%]="image.frame[3] / 800 * 100" [style.z-index]="image.layer">
            <img [src]="'/assets/img/figma-home/catalog-gallery-' + ($index + 1) + '.webp'" alt="" loading="lazy"
              [class.cropped]="image.crop"
              [style.width.%]="image.crop ? 100 / image.crop[0] : null" [style.height.%]="image.crop ? 100 / image.crop[1] : null"
              [style.left.%]="image.crop ? -100 * image.crop[2] / image.crop[0] : null" [style.top.%]="image.crop ? -100 * image.crop[3] / image.crop[1] : null">
          </div>
        }
      </section>
    } @else {
      <app-page-hero [heading]="'products.title' | t" [eyebrow]="'eb.products' | t" [crumbs]="crumbs" [lead]="'products.lead' | t" />
    <section class="section section-tight">
      <div class="wrap">
        @if (q()) {
          <p class="search-note">{{ 'products.results' | t: { q: q() } }} — <a [routerLink]="'/products' | link">{{ 'products.showAll' | t }}</a></p>
        }
        <div class="products">
          @for (p of filtered(); track p._id) {
            <app-product-card [product]="p" [index]="indexOf(p)" />
          }
        </div>
        @if (!filtered().length) {
          <p class="no-results">{{ 'products.none' | t }} <a [routerLink]="'/contact' | link">{{ 'products.direct' | t }}</a></p>
        }
      </div>
    </section>
    }
  `,
})
export class ProductsPage {
  readonly products = input.required<Product[]>();
  /** ?q= from the header search box. */
  readonly q = input<string>('');
  readonly category = input<string>();
  protected readonly selectedCategory = this.category;
  protected readonly i18n = inject(I18n);
  protected readonly brandPath = brandPath;
  // Figma image fills use normalized crop width, height, x and y within each frame.
  protected readonly galleryImages = [
    { frame: [14, 38, 385, 546], layer: 5, crop: [.7051, 1, .2700, 0] },
    { frame: [834, 517, 427, 256], layer: 6, crop: [1, .8993, 0, .05035] },
    { frame: [207, 348, 335, 401], layer: 1, crop: [.5570, 1, .2851, 0] },
    { frame: [1112, 474, 275, 270], layer: 2, crop: [.5093, 1, .4907, 0] },
    { frame: [691, 419, 249, 279], layer: 4, crop: [.3922, 1, .5372, 0] },
    { frame: [452, 287, 408, 264], layer: 3, crop: null },
  ] as const;
  protected readonly categories = [
    ...[0, 1, 6, 2, 4, 7, 5, 3, 8].map((index) => ({
      ...FIGMA_CATEGORIES[index], key: FIGMA_CATEGORIES[index].image, mobileOnly: false,
      desktopLabel: index === 8 ? 'استخری UPVC' : FIGMA_CATEGORIES[index].title,
      mobileLabel: ['لوله و اتصالات پنج‌لایه', 'لوله و اتصالات پوش‌فیت', 'لوله و اتصالات پلیکا', 'فلکه چدنی', 'لوله و اتصالات جوشی', 'فلکه برنجی', 'لوله و اتصالات گالوانیزه', 'بست', 'لوله و اتصالات استخری'][index],
      mobileOrder: [0, 1, 2, 6, 4, 7, 3, 5, 9][index],
    })),
    { desktopLabel: 'لوله و اتصالات تک‌لایه سفید', mobileLabel: 'لوله و اتصالات تک‌لایه سفید', image: 'multilayer', key: 'single-layer', brands: [FIGMA_CATEGORIES[0].brands[1]], mobileOnly: true, mobileOrder: 8 },
  ];
  protected readonly crumbs = [
    { label: this.i18n.t('nav.home'), url: '/' },
    { label: this.i18n.t('nav.products'), url: '/products' },
  ];

  protected readonly filtered = computed(() => {
    const q = (this.q() ?? '').trim().toLowerCase();
    if (!q) return this.products();
    return this.products().filter((p) => [p.title, p.keywords, p.summary, p.code].join(' ').toLowerCase().includes(q));
  });
  protected indexOf = (p: Product) => this.products().indexOf(p) + 1;

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('products.title'),
      description: this.i18n.t('products.seoDesc'),
      path: '/products',
      breadcrumbs: this.crumbs,
    });
  }
}
