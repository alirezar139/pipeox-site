import { DesignTextPipe } from '../core/design-text';
import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, Injector, input, signal } from '@angular/core';
import { IconComponent } from '../shared/icon.component';
import { QuoteFormComponent } from '../shared/quote/quote-form.component';

const BANNERS = {
  home: { desktop: 'hero-desktop', mobile: 'hero-mobile', title: '' },
  products: { desktop: 'hero-products', mobile: 'hero-products-mobile', title: 'محصولات پایپکس' },
  contact: { desktop: 'hero-contact', mobile: 'hero-contact-mobile', title: 'ارتباط با ما' },
  insights: { desktop: 'hero-insights', mobile: 'hero-insights', title: 'مقالات' },
  about: { desktop: 'hero-about', mobile: 'hero-about', title: 'درباره ما' },
  projects: { desktop: 'hero-projects', mobile: 'hero-projects', title: 'گالری' },
};

export type FigmaPage = keyof typeof BANNERS;

@Component({
  selector: 'app-figma-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, IconComponent, QuoteFormComponent],
  templateUrl: './figma-hero.component.html',
  styleUrl: './figma-hero.component.css',
})
export class FigmaHeroComponent {
  readonly page = input.required<FigmaPage>();
  protected readonly banners = BANNERS;
  protected readonly quoteOpen = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected image(file: string) {
    return '/assets/img/figma-home/' + file + '.webp';
  }

  openQuote() {
    const scroll = () => {
      if (this.quoteOpen()) this.host.nativeElement.querySelector('#figma-quote')?.scrollIntoView({ block: 'start' });
    };
    if (this.quoteOpen()) {
      scroll();
      return;
    }
    this.quoteOpen.set(true);
    afterNextRender(scroll, { injector: this.injector });
  }

  closeQuote() {
    this.quoteOpen.set(false);
  }
}
