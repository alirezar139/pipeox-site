import { DesignTextPipe } from '../../core/design-text';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ArticleSummary } from '../../core/models';
import { I18n, LinkPipe } from '../../core/i18n';
import { SeoService } from '../../core/seo.service';
import { FIGMA_ARTICLES } from './figma-articles';


@Component({
  selector: 'app-insights-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, LinkPipe, RouterLink],
  styleUrl: './insights-figma.css',
  template: `
    <section class="figma-insights">
      <article class="figma-featured-article">
        <div class="figma-featured-copy">
          <h2>{{ featured.title | designText }}</h2>
          @for (paragraph of featuredParagraphs; track paragraph) {
            <p lang="fa" dir="rtl">{{ paragraph }}</p>
          }
          <a class="figma-study" [routerLink]="('/insights/' + featured.slug) | link">{{ 'مطالعه مقاله' | designText }} <span aria-hidden="true">←</span></a>
        </div>
        <img class="figma-featured-image" src="/assets/img/figma-home/insights-feature.webp" alt="" width="745" height="444">
      </article>
      <div class="figma-insights-grid" [attr.aria-label]="'مقالات' | designText">
        @for (article of cards(); track article.slug) {
          <article>
            <a class="figma-article-card" [routerLink]="('/insights/' + article.slug) | link">
              @if (article.image) {
                <img class="figma-card-media" [src]="article.image" [alt]="article.imageAlt" loading="lazy" width="417" height="218">
              } @else {
                <div class="figma-card-media"></div>
              }
              <h2>{{ article.title | designText }}</h2>
              <span class="figma-read-more" aria-hidden="true">{{ 'ادامه مطلب' | designText }} <span>⋯</span></span>
            </a>
          </article>
        }
      </div>
    </section>
  `,
})
export class InsightsPage {
  readonly articles = input.required<ArticleSummary[]>();
  protected readonly i18n = inject(I18n);
  protected readonly featured = FIGMA_ARTICLES[0];
  protected readonly featuredParagraphs = this.featured.intro.split('\n\n');
  protected readonly cards = computed(() => [
    ...FIGMA_ARTICLES.map(({ slug, title }) => ({
      slug,
      title,
      image: '/assets/img/figma-home/' + slug + '.webp',
      imageAlt: '',
    })),
    ...this.articles().filter(({ slug }) => !FIGMA_ARTICLES.some((article) => article.slug === slug)),
  ]);
  protected readonly crumbs = [
    { label: this.i18n.t('nav.home'), url: '/' },
    { label: this.i18n.t('nav.insights'), url: '/insights' },
  ];

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('insights.title'),
      description: this.i18n.t('insights.seoDesc'),
      path: '/insights',
      breadcrumbs: this.crumbs,
    });
  }
}
