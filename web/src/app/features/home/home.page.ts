import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { ArticleSummary, Product } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { FigmaHomeComponent } from './figma-home.component';

@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FigmaHomeComponent],
  template: `<app-figma-home [articles]="data().articles" />`,
})
export class HomePage {
  /** From the route resolver (home.routes). */
  readonly data = input.required<{ products: Product[]; articles: ArticleSummary[] }>();
  constructor() {
    const seo = inject(SeoService);
    seo.set({ path: '/', jsonLd: [seo.organization()] });
  }
}
