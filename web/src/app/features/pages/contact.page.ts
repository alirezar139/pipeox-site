import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { Product } from '../../core/models';
import { I18n, TPipe } from '../../core/i18n';
import { SeoService } from '../../core/seo.service';
import { SiteStore } from '../../core/site.store';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { QuoteFormComponent } from '../../shared/quote/quote-form.component';
import { ContactChannelsComponent } from '../../layout/contact-channels.component';
import { IRAN_REFERENCE_CONTACT } from '../../layout/iran-reference-contact';


@Component({
  selector: 'app-contact-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeroComponent, QuoteFormComponent, TPipe, ContactChannelsComponent, NgTemplateOutlet],
  styles: `
    .figma-contact { padding: 48px 0; }
    .contact-cards { margin-block: 20px 34px; }
    .contact-intro { display: none; }
    .contact-mobile-title { display: none; }
    .contact-phone .fa-phone, .contact-phone-separator { display: none; }
    .contact-secondary-phones a { display: block; }
    .figma-contact-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.8fr); gap: 22px; align-items: start; }
    .contact-info, .contact-map { padding: 22px; border-radius: 18px; background: #f9f3e7; }
    .contact-map { position: relative; display: block; padding: 0; overflow: hidden; }
    .contact-map img { display: block; width: 100%; }
    .contact-map span { position: absolute; top: 52%; right: 4.5%; width: 31%; padding: 4px; border-radius: 6px; background: #f7af63; font-size: clamp(11px, 1.12vw, 21px); text-align: center; }
    .contact-message { width: min(1058px, 100%); margin: 35px auto 0; }
    @media (max-width: 760px) {
      .figma-contact { display: flex; flex-direction: column; width: 100%; padding: 0; color: #172d40; background: #f9f3e7; }
      .figma-contact-grid { grid-template-columns: 1fr; gap: 0; }
      .contact-cards { direction: ltr; order: -1; min-height: 126px; align-items: start; margin: 0; padding: 22px 18px; }
      .contact-intro { display: block; min-height: 120px; padding: 18px 22px 12px; }
      .contact-intro h1 { margin: 0; min-height: 46px; font-size: 22px; }
      .contact-intro p { margin: 12px 0 0; color: #506070; font-size: 14px; }
      .contact-desktop-title, .contact-phone .latin-phone, .contact-message:not(:target) { display: none; }
      .contact-mobile-title { display: block; min-height: 44px; margin: 0 0 12px; font-size: 21px; }
      .contact-info { padding: 18px 22px 10px; min-height: 234px; border-radius: 0; }
      .contact-info p { margin: 0 0 14px; font-size: 14px; }
      .contact-phone .fa-phone, .contact-phone-separator { display: inline; }
      .contact-phone .fa-phone { unicode-bidi: isolate; }
      .contact-primary-phone { font-weight: 700; }
      .contact-secondary-phones { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .contact-secondary-phones a { display: inline; }
      .contact-map { margin: 18px 22px 30px; }
      .contact-message { width: calc(100% - 44px); margin-block: 0 27px; }
    }
  `,
  template: `
    @if (i18n.lang() === 'fa') {
      <section class="wrap figma-contact">
        <div class="contact-intro"><h1>راه‌های ارتباطی با پایپکس</h1><p>برای مشاوره، استعلام و همکاری در کنار شما هستیم.</p></div>
        <app-contact-channels class="contact-cards" [labels]="true" [originalColors]="true" [fallbackEmail]="reference.email" />
        <div class="figma-contact-grid">
          <div class="contact-info">
            <h2 class="contact-desktop-title">مشخصات شرکت</h2>
            <h2 class="contact-mobile-title">اطلاعات تماس</h2>
            <p>{{ c().address || reference.address }}</p>
            @if (phones()[0]; as phone) {
              <p class="contact-primary-phone"><ng-container [ngTemplateOutlet]="phoneLink" [ngTemplateOutletContext]="{ $implicit: phone }" /></p>
            }
            @if (phones().length > 1) {
              <p class="contact-secondary-phones">
                @for (phone of phones().slice(1); track phone; let first = $first) {
                  @if (!first) { <span class="contact-phone-separator" aria-hidden="true">|</span> }
                  <ng-container [ngTemplateOutlet]="phoneLink" [ngTemplateOutletContext]="{ $implicit: phone }" />
                }
              </p>
            }
            @if (c().email) { <p><a [href]="'mailto:' + c().email" dir="ltr">{{ c().email }}</a></p> }
            @if (c().hours) { <p>{{ c().hours }}</p> }
          </div>
          <a class="contact-map" [href]="mapLink()" rel="noopener" target="_blank">
            <img src="/assets/img/figma-home/contact-map.webp" alt="موقعیت دفتر پایپکس" width="1000" height="408" loading="lazy">
            <span>مشاهده روی نقشه</span>
          </a>
        </div>
        <div class="contact-message" id="contact-message"><app-quote-form heading="برای ما پیام بگذارید" [message]="true" [anchor]="true" /></div>
      </section>
      <ng-template #phoneLink let-phone>
        <a class="contact-phone" [href]="'tel:' + tel(phone)" dir="ltr"><span class="latin-phone">{{ phone }}</span><span class="fa-phone">{{ persianDigits(phone) }}</span></a>
      </ng-template>
    } @else {
    <app-page-hero [heading]="'contact.title' | t" [eyebrow]="'eb.contact' | t" [crumbs]="crumbs" [lead]="'contact.lead' | t" />
    <section class="section section-tight">
      <div class="wrap detail-grid contact-grid">
        <div class="detail-main">
          @if (hasContact()) {
            <h2 class="sub-title">{{ 'contact.ways' | t }}</h2>
            <div class="type-grid">
              @if (c().phone) { <a class="type-card" [href]="'tel:' + tel(c().phone)"><b>{{ 'contact.phone' | t }}</b><span dir="ltr">{{ c().phone }}</span></a> }
              @if (c().whatsapp) { <a class="type-card" [href]="'https://wa.me/' + tel(c().whatsapp)" rel="noopener" target="_blank"><b>{{ 'footer.whatsapp' | t }}</b><span>{{ 'contact.whatsappText' | t }}</span></a> }
              @if (c().email) { <a class="type-card" [href]="'mailto:' + c().email"><b>{{ 'contact.email' | t }}</b><span dir="ltr">{{ c().email }}</span></a> }
              @if (c().address) { <div class="type-card"><b>{{ 'contact.address' | t }}</b><span>{{ c().address }}</span></div> }
              @if (c().hours) { <div class="type-card"><b>{{ 'contact.hours' | t }}</b><span>{{ c().hours }}</span></div> }
            </div>
          }

          <h2 class="sub-title">{{ 'contact.specify' | t }}</h2>
          <div class="specs">
            <div class="spec"><span>{{ 'contact.sp1' | t }}</span><b>API / ASTM / ASME / EN</b></div>
            <div class="spec"><span>{{ 'contact.sp2' | t }}</span><b>{{ 'contact.sp2v' | t }}</b></div>
            <div class="spec"><span>{{ 'contact.sp3' | t }}</span><b>NPS / OD / WT / SCH</b></div>
            <div class="spec"><span>{{ 'contact.sp4' | t }}</span><b>{{ 'contact.sp4v' | t }}</b></div>
            <div class="spec"><span>{{ 'contact.sp5' | t }}</span><b>{{ 'contact.sp5v' | t }}</b></div>
            <div class="spec"><span>{{ 'contact.sp6' | t }}</span><b>MTC / Test / Inspection</b></div>
          </div>

          <h2 class="sub-title">{{ 'contact.after' | t }}</h2>
          <ol class="mini-steps">
            <li><b>{{ 'contact.a1' | t }}</b><span>{{ 'contact.a1Text' | t }}</span></li>
            <li><b>{{ 'contact.a2' | t }}</b><span>{{ 'contact.a2Text' | t }}</span></li>
            <li><b>{{ 'contact.a3' | t }}</b><span>{{ 'contact.a3Text' | t }}</span></li>
          </ol>
        </div>
        <div class="detail-side">
          <app-quote-form [products]="products()" [anchor]="true" />
        </div>
      </div>
    </section>
    }
  `,
})
export class ContactPage {
  readonly products = input.required<Product[]>();
  protected readonly c = computed(() => this.site.settings().contact);
  protected readonly reference = IRAN_REFERENCE_CONTACT;
  protected readonly phones = computed(() => this.c().phone ? [this.c().phone] : this.reference.phones);
  protected readonly hasContact = computed(() => Object.values(this.c()).some(Boolean));
  protected readonly i18n = inject(I18n);
  protected readonly mapLink = computed(() => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(this.c().address || this.reference.address));
  protected readonly crumbs = [
    { label: this.i18n.t('nav.home'), url: '/' },
    { label: this.i18n.t('contact.crumb'), url: '/contact' },
  ];
  private readonly site = inject(SiteStore);
  protected tel = (v: string) => v.replace(/[^\d+]/g, '');
  protected persianDigits = (v: string) => v.replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('contact.title'),
      description: this.i18n.t('contact.seoDesc'),
      path: '/contact',
      breadcrumbs: this.crumbs,
    });
  }
}
