import { DesignTextPipe } from '../../core/design-text';
import { I18n, LinkPipe } from '../../core/i18n';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo.service';
import { IconComponent } from '../../shared/icon.component';
import { QuoteFormComponent } from '../../shared/quote/quote-form.component';
import { QuoteDialogComponent } from '../../shared/quote/quote-dialog.component';
import type { BrandDesign } from './brand-designs';
import { BRAND_LINKS } from './brand-paths';
import { BRAND_HERO_PLACEMENT } from './brand-hero-placement';
import { BRAND_MOBILE_CONTENT } from './brand-mobile-content';

@Component({
  selector: 'app-brand-page',
  host: { '[class.brand-reference]': '!!design()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, LinkPipe, RouterLink, IconComponent, QuoteFormComponent, QuoteDialogComponent],
  templateUrl: './brand.page.html',
  styleUrls: ['./brand.page.css', './brand-reference.css', './brand-mobile.css'],
})
export class BrandPage {
  protected readonly i18n = inject(I18n);
  readonly design = input<BrandDesign | null>();
  readonly slug = input('');
  protected readonly brands = BRAND_LINKS;
  protected readonly brandName = computed(() => this.brands.find((brand) => brand.slug === this.slug())?.name ?? this.design()?.title);
  protected readonly mobileContent = computed(() => BRAND_MOBILE_CONTENT[this.slug()]);
  protected readonly mobileName = computed(() => this.mobileContent()?.name ?? this.brandName());
  protected readonly placement = computed(() => BRAND_HERO_PLACEMENT[this.slug()] ?? BRAND_HERO_PLACEMENT['iran-etesal']);
  protected readonly illustration = computed(() => this.design()?.cover ?? (this.slug() === 'superpipe' ? 'superpipe-cover' : 'site-plan-cover'));
  protected readonly bio = computed(() => this.design()?.bio.flatMap((paragraph) => paragraph.split('\n')).filter(Boolean) ?? []);
  protected readonly hasBioHeading = computed(() => !!this.bio()[0] && this.bio()[0].length < 85);
  protected readonly hasExtendedBio = computed(() => this.slug() === 'golpayegan' || this.slug() === 'vinoplastic');
  protected readonly bioExpanded = signal(false);
  protected readonly bioSummary = computed(() => {
    const paragraphs = this.design()?.bio ?? [];
    const summary = this.hasExtendedBio() ? paragraphs.slice(0, -1) : paragraphs;
    return summary.flatMap((paragraph) => paragraph.split('\n')).filter(Boolean).slice(this.hasBioHeading() ? 1 : 0);
  });
  protected readonly bioDetails = computed(() => this.hasExtendedBio() ? this.design()?.bio.at(-1)?.split('\n') ?? [] : []);
  protected readonly requestType = signal('استعلام قیمت');
  private readonly document = inject(DOCUMENT);
  private readonly quoteDialog = viewChild(QuoteDialogComponent);
  protected readonly galleryIndex = signal(0);
  protected readonly photos = computed(() => {
    const design = this.design();
    if (!design) return [];
    // Some brand frames have empty gallery slots but include a product illustration.
    return design.gallery.length ? design.gallery : [design.mobileHero];
  });
  protected readonly morePhotos = signal(false);
  protected readonly mobilePhotos = computed(() => {
    const mobile = this.mobileContent()?.photos;
    return mobile ? [...mobile, ...this.photos().filter((photo) => !mobile.includes(photo))] : this.photos();
  });
  protected readonly orderedPhotos = computed(() => {
    const photos = this.photos();
    const index = this.galleryIndex();
    return [...photos.slice(index), ...photos.slice(0, index)].slice(0, 4);
  });

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const design = this.design();
      seo.set({ title: design?.title ?? 'برندهای پایپکس', description: design?.lead, path: design ? '/brands/' + this.slug() : '/brands', noindex: this.design() === null });
      this.requestType.set('استعلام قیمت');
      this.galleryIndex.set(0);
      this.morePhotos.set(false);
      this.bioExpanded.set(false);
      untracked(() => this.quoteDialog()?.close());
    });
  }

  protected asset(name: string) {
    return '/assets/img/figma-brands/' + name + '.webp';
  }

  protected changePhoto(direction: number) {
    const count = this.photos().length;
    if (count) this.galleryIndex.update((index) => (index + direction + count) % count);
  }

  protected requestDocument(event: MouseEvent, type: string) {
    this.requestType.set(type);
    event.preventDefault();
    if (!this.document.defaultView?.matchMedia('(max-width: 760px)').matches) {
      this.document.getElementById('figma-quote')?.scrollIntoView({ block: 'start' });
      return;
    }
    this.quoteDialog()?.open();
  }
}
