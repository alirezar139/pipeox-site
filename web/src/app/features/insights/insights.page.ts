import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ArticleSummary } from '../../core/models';
import { I18n, TPipe } from '../../core/i18n';
import { SeoService } from '../../core/seo.service';
import { StoryCardComponent } from '../../shared/cards';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { FIGMA_ARTICLES } from './figma-articles';


@Component({
  selector: 'app-insights-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeroComponent, StoryCardComponent, TPipe, RouterLink],
  styleUrl: './insights-figma.css',
  template: `
    @if (i18n.lang() === 'fa') {
      <section class="figma-insights">
        <article class="figma-featured-article">
          <div class="figma-featured-copy">
            <h2>{{ featured.title }}</h2>
            @for (paragraph of featuredParagraphs; track paragraph) {
              <p>{{ paragraph }}</p>
            }
            <a class="figma-study" [routerLink]="['/insights', featured.slug]">مطالعه مقاله <span aria-hidden="true">←</span></a>
          </div>
          <img class="figma-featured-image" src="/assets/img/figma-home/insights-feature.webp" alt="" width="745" height="444">
        </article>
        <div class="figma-insights-grid" aria-label="مقالات">
          @for (article of cards(); track article.slug) {
            <article>
              <a class="figma-article-card" [routerLink]="['/insights', article.slug]">
                @if (article.image) {
                  <img class="figma-card-media" [src]="article.image" [alt]="article.imageAlt" loading="lazy" width="417" height="218">
                } @else {
                  <div class="figma-card-media"></div>
                }
                <h2>{{ article.title }}</h2>
                <span class="figma-read-more" aria-hidden="true">ادامه مطلب <span>⋯</span></span>
              </a>
            </article>
          }
        </div>
      </section>
    } @else {
    <app-page-hero [heading]="'insights.title' | t" [eyebrow]="'eb.insightsAll' | t" [crumbs]="crumbs" [lead]="'insights.lead' | t" />
    <section class="section section-tight">
      <div class="wrap">
        @if (!articles().length) { <p class="no-results">{{ 'insights.none' | t }}</p> }
        <div class="news news-list">
          @for (a of articles(); track a._id) { <app-story-card [article]="a" /> }
        </div>
      </div>
    </section>
    }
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
