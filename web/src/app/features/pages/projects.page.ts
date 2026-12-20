import { DesignTextPipe } from '../../core/design-text';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import type { Project } from '../../core/models';
import { I18n } from '../../core/i18n';
import { SeoService } from '../../core/seo.service';
import { SiteStore } from '../../core/site.store';


@Component({
  selector: 'app-projects-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe],
  styles: `
    .figma-gallery { width: min(1400px, 73.7%, calc(100% - 34px)); padding: 44px 0 64px; }
    .figma-gallery h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .gallery-filters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 20px 0 30px; }
    .gallery-filters button { justify-self: center; padding: 8px 18px; border: 0; border-radius: 8px; background: transparent; cursor: pointer; }
    .gallery-filters button:hover, .gallery-filters button[aria-pressed="true"] { text-decoration: underline; text-decoration-color: #e87913; text-underline-offset: 6px; }
    .gallery-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(15, clamp(12px, 4vw, 72px)); gap: 13px; }
    .gallery-grid > a { grid-area: var(--tile-area); display: block; min-width: 0; overflow: hidden; border: 1px solid #c8c0b7; border-radius: 9px; background: white; }
    .gallery-grid img { display: block; width: 100%; height: 100%; object-fit: contain; }
    .gallery-video img { width: min(100%, 560px); border-radius: 14px; margin-block: 12px; }
    @media (max-width: 760px) {
      .figma-gallery { width: calc(100% - 34px); padding-top: 20px; }
      .gallery-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: auto; gap: 10px; }
      .gallery-grid > a { grid-area: auto; aspect-ratio: 1.15; }
    }
  `,
  template: `
    <section class="wrap figma-gallery">
      <h1>{{ 'گالری' | designText }}</h1>
      <div class="gallery-filters" [attr.aria-label]="'دسته‌بندی گالری' | designText">
        <button type="button" [attr.aria-pressed]="filter() === 'products'" (click)="filter.set('products')">{{ 'محصولات' | designText }}</button>
        <button type="button" [attr.aria-pressed]="filter() === 'video'" (click)="filter.set('video')">{{ 'ویدیو' | designText }}</button>
        <button type="button" [attr.aria-pressed]="filter() === 'projects'" (click)="filter.set('projects')">{{ 'پروژه‌ها' | designText }}</button>
      </div>
      @switch (filter()) {
        @case ('products') {
          <div class="gallery-grid">
            @for (tile of galleryTiles; track tile.path; let index = $index) {
              <a [href]="tile.path" [style.--tile-area]="tile.area">
                <img [src]="tile.path" [alt]="i18n.rtl() ? tile.alt : ('گالری محصولات' | designText) + ' ' + (index + 1)" [attr.loading]="index < 2 ? 'eager' : 'lazy'">
              </a>
            }
          </div>
        }
        @case ('video') {
          @if (settings().projects.video; as video) {
            <a class="gallery-video" [href]="video" target="_blank" rel="noopener">
              <img src="/assets/img/home/projects.jpg" alt="" loading="lazy">{{ 'مشاهده ویدیو' | designText }}
            </a>
          } @else { <p>{{ 'ویدیویی برای نمایش ثبت نشده است.' | designText }}</p> }
        }
        @case ('projects') {
          <div class="project-grid">
            @for (pr of projects(); track pr._id) {
              <article class="project-card">
                @if (pr.image) { <img [src]="pr.image" [alt]="pr.title" loading="lazy" width="600" height="400"> }
                <div><h2>{{ pr.title }}</h2><p>{{ pr.scope }}</p></div>
              </article>
            } @empty { <p>{{ 'پروژه‌ای برای نمایش ثبت نشده است.' | designText }}</p> }
          </div>
        }
      }
    </section>
  `,
})
export class ProjectsPage {
  readonly projects = input.required<Project[]>();
  protected readonly i18n = inject(I18n);
  protected readonly settings = inject(SiteStore).settings;
  protected readonly filter = signal<'products' | 'video' | 'projects'>('products');
  protected readonly galleryTiles = [
    { path: '/assets/img/figma-home/gallery-1.webp', area: '1 / 1 / 4 / 5', alt: 'اتصال لوله در گالری پایپکس' },
    { path: '/assets/img/figma-home/gallery-2.webp', area: '1 / 5 / 4 / 13', alt: 'قطعهٔ فلزی لوله‌کشی در گالری پایپکس' },
    { path: '/assets/img/figma-home/gallery-3.webp', area: '4 / 1 / 9 / 5', alt: 'بست لوله' },
    { path: '/assets/img/figma-home/gallery-4.webp', area: '4 / 5 / 8 / 8', alt: 'زانوی جوشی' },
    { path: '/assets/img/figma-brands/iran-etesal-gallery-4.webp', area: '4 / 8 / 8 / 13', alt: 'اتصال فولادی ایران اتصال' },
    { path: '/assets/img/figma-brands/gsp-gallery-2.webp', area: '9 / 1 / 13 / 5', alt: 'بست لولهٔ جی‌اس‌پی' },
    { path: '/assets/img/figma-brands/newpipe-gallery-2.webp', area: '8 / 5 / 12 / 10', alt: 'اتصال لولهٔ نیوپایپ' },
    { path: '/assets/img/figma-brands/superpipe-gallery-2.webp', area: '8 / 10 / 13 / 13', alt: 'اتصال لولهٔ سوپرپایپ' },
    { path: '/assets/img/figma-brands/benkan-gallery-2.webp', area: '13 / 1 / 16 / 5', alt: 'اتصال جوشی بنکن' },
    { path: '/assets/img/figma-brands/behterashan-gallery-3.webp', area: '12 / 5 / 16 / 10', alt: 'اتصال لولهٔ بهتراشان' },
    { path: '/assets/img/figma-brands/iran-etesal-gallery-2.webp', area: '13 / 10 / 16 / 13', alt: 'اتصال مانیسمان ایران اتصال' },
  ];
  protected readonly crumbs = [
    { label: this.i18n.t('nav.home'), url: '/' },
    { label: this.i18n.t('nav.projects'), url: '/projects' },
  ];

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('projects.title'),
      description: this.i18n.t('projects.seoDesc'),
      path: '/projects',
      breadcrumbs: this.crumbs,
    });
  }
}
