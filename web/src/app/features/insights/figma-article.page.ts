import { DesignTextPipe } from '../../core/design-text';
import { LinkPipe } from '../../core/i18n';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo.service';
import { FIGMA_ARTICLES } from './figma-articles';

@Component({
  selector: 'app-figma-article-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, LinkPipe, RouterLink],
  template: `
    <article class="figma-article">
      <nav class="crumbs" [attr.aria-label]="'مسیر صفحه' | designText"><a [routerLink]="'/' | link">{{ 'صفحه اصلی' | designText }}</a><span>/</span><a [routerLink]="'/insights' | link">{{ 'مقالات' | designText }}</a><span>/</span><span>{{ article().title | designText }}</span></nav>
      <header>
        <h1>{{ article().title | designText }}</h1>
        <p>{{ article().subtitle }}</p>
        <small>{{ article().category }}</small>
      </header>
      <div class="article-banner">
        <img [src]="banner()" alt="" width="1380" height="320">
        <div><h2>{{ article().bannerTitle }}</h2><p>{{ article().bannerSubtitle }}</p></div>
      </div>
      <div class="article-layout">
        <nav class="article-contents" [attr.aria-label]="'فهرست مطالب' | designText">
          <strong>{{ 'فهرست مطالب' | designText }}</strong>
          @for (section of article().sections; track section.title; let index = $index) {
            <a [routerLink]="[]" [fragment]="'section-' + index" queryParamsHandling="preserve">{{ section.title }}</a>
          }
        </nav>
        <div class="article-copy">
          <p lang="fa" dir="rtl">{{ article().intro }}</p>
          @for (section of article().sections; track section.title; let index = $index) {
            <section lang="fa" dir="rtl" [id]="'section-' + index">
              <h2>{{ section.title }}</h2>
              <p>{{ section.text }}</p>
              @if (section.note) { <aside>{{ section.note }}</aside> }
            </section>
          }
          <a class="article-back" [routerLink]="'/insights' | link">{{ 'بازگشت به مقالات ←' | designText }}</a>
        </div>
      </div>
      <p class="article-callout">{{ article().cta }}</p>
      <section class="article-pdf">
        <div><h2>{{ 'دانلود نسخه PDF مقاله' | designText }}</h2><p>{{ 'نسخهٔ کامل مقاله را برای مطالعه ذخیره کنید.' | designText }}</p></div>
        <a [href]="'/assets/articles/' + article().slug + '.pdf'" download>{{ 'دانلود نسخه PDF ↓' | designText }}</a>
      </section>
      <section class="article-related">
        <h2>{{ 'مقالات مرتبط' | designText }}</h2>
        @for (item of related(); track item.slug) {
          <a [routerLink]="('/insights/' + item.slug) | link">{{ (item.title) | designText }} <span>{{ 'مطالعه مقاله ←' | designText }}</span></a>
        }
      </section>
      <section class="article-contact">
        <div><h2>{{ 'استعلام قیمت لوله و اتصالات' | designText }}</h2><p>{{ 'برای دریافت پیش‌فاکتور با کارشناسان پایپکس در ارتباط باشید.' | designText }}</p></div>
        <a [routerLink]="'/contact' | link" fragment="figma-quote">{{ 'درخواست پیش‌فاکتور ←' | designText }}</a>
      </section>
    </article>
  `,
  styleUrl: './figma-article.css',
})
export class FigmaArticlePage {
  readonly slug = input.required<string>();
  protected readonly article = computed(() => FIGMA_ARTICLES.find((item) => item.slug === this.slug()) ?? FIGMA_ARTICLES[0]);
  protected readonly banner = computed(() => '/assets/img/figma-home/' + this.article().slug + '.webp');
  protected readonly related = computed(() => FIGMA_ARTICLES.filter((item) => item.slug !== this.slug()));

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const article = this.article();
      seo.set({ title: article.title, description: article.subtitle, image: this.banner(), path: '/insights/' + article.slug, type: 'article' });
    });
  }
}
