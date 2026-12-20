import { DesignTextPipe } from '../core/design-text';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/http/api.service';
import { SiteStore } from '../core/site.store';
import { FaNumPipe } from '../core/format';
import { I18n, LinkPipe, TPipe } from '../core/i18n';
import { CaptchaComponent } from '../shared/captcha.component';
import { ContactChannelsComponent } from './contact-channels.component';
import { LogoComponent } from './logo.component';
import { NAV } from './nav';
import { IRAN_REFERENCE_CONTACT } from './iran-reference-contact';

@Component({
  selector: 'app-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, RouterLink, FormsModule, LogoComponent, CaptchaComponent, TPipe, LinkPipe, FaNumPipe, ContactChannelsComponent],
  host: { class: 'site-footer' },
  template: `
    <div class="figma-footer">
      <div class="figma-footer-brand"><a class="figma-wordmark" [routerLink]="'/' | link" [attr.aria-label]="'nav.home' | t" dir="ltr">
          @if (iranReference()) {
            <img class="reference-wordmark" src="/assets/img/figma-home/pipeox-wordmark.svg" alt="" width="100" height="22">
            <span class="reference-mobile-wordmark">PIPE<span>O</span>X</span>
          } @else { PIPE<span>O</span>X }
        </a>
        <p>{{ 'پایپکس' | designText }} <span class="figma-mobile-only">|</span> {{ 'پلتفرم هوشمند تأمین لوله و اتصالات ساختمانی و صنعتی' | designText }}</p>
      </div>
      <div class="figma-footer-shortcuts">
        <strong>{{ 'دسترسی سریع' | designText }}</strong>
        <nav [attr.aria-label]="'دسترسی سریع' | designText">
          <a [routerLink]="'/' | link">{{ 'صفحه اصلی' | designText }}</a><a [routerLink]="'/products' | link">{{ 'محصولات' | designText }}</a>
          <a [routerLink]="'/brands' | link">{{ 'برندها' | designText }}</a><a [routerLink]="'/insights' | link">{{ 'مقالات' | designText }}</a>
          <a [routerLink]="'/about' | link">{{ 'درباره ما' | designText }}</a><a [routerLink]="'/contact' | link">{{ 'ارتباط با ما' | designText }}</a>
        </nav>
      </div>
      @if (footerAddress(); as address) { <div class="figma-footer-location"><strong>{{ i18n.rtl() ? 'موقعیت ما' : ('contact.address' | t) }}</strong><p>{{ address }}</p></div> }
      <div class="figma-footer-contact"><strong>{{ 'nav.contact' | t }}</strong>
        <p>
          @for (phone of footerPhones(); track phone) { <a [href]="'tel:' + tel(phone)" dir="ltr">{{ phone }}</a><br> }
          @if (footerEmail(); as email) { <a [href]="'mailto:' + email" dir="ltr">{{ email }}</a> }
        </p>
      </div>
      <div class="figma-footer-social"><strong>{{ i18n.rtl() ? 'با ما در ارتباط باشید' : ('contact.ways' | t) }}</strong>
        <app-contact-channels [fallbackEmail]="iranReference() ? reference.email : ''" />
        <small class="figma-mobile-only" dir="ltr">© PIPEOX</small>
      </div>
    </div>
    <div class="footer-glow" aria-hidden="true"></div>
    <div class="wrap-footer footer-main">
      <nav class="footer-links" [attr.aria-label]="'nav.footer' | t">
        @for (item of nav; track item.path) { <a [routerLink]="item.path | link">{{ item.key | t }}</a> }
      </nav>
      <form class="newsletter" (ngSubmit)="subscribe()" novalidate>
        <div class="newsletter-field">
          <input type="email" name="email" [(ngModel)]="email" dir="ltr" [placeholder]="'footer.emailPlaceholder' | t" [attr.aria-label]="'footer.emailPlaceholder' | t" required autocomplete="email">
          <input class="hp-input" name="website" [(ngModel)]="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button type="submit" [disabled]="busy()">{{ 'footer.subscribe' | t }}</button>
        </div>
        @if (email) { <app-captcha [invalid]="status()?.field === 'captcha'" /> }
        <div class="newsletter-copy">
          <b>{{ s().newsletter.title }}</b>
          <span>{{ s().newsletter.text }}</span>
        </div>
        @if (status(); as st) { <p class="newsletter-status" role="status" [attr.data-type]="st.type">{{ st.text }}</p> }
      </form>
      <app-logo />
    </div>
    @if (hasContact()) {
      <div class="wrap-footer footer-contact">
        @if (s().contact.phone) { <a [href]="'tel:' + tel(s().contact.phone)" dir="ltr">{{ s().contact.phone }}</a> }
        @if (s().contact.email) { <a [href]="'mailto:' + s().contact.email" dir="ltr">{{ s().contact.email }}</a> }
        @if (s().contact.whatsapp) { <a [href]="'https://wa.me/' + tel(s().contact.whatsapp)" rel="noopener" target="_blank">{{ 'footer.whatsapp' | t }}</a> }
        @if (s().contact.address) { <span>{{ s().contact.address }}</span> }
      </div>
    }
    <div class="copyright">
      <div class="wrap-footer"><span>© {{ '' + year | faNum }} — {{ 'footer.rights' | t }}</span></div>
    </div>
  `,
})
export class FooterComponent {
  readonly iranReference = input(false);
  protected readonly reference = IRAN_REFERENCE_CONTACT;
  protected readonly nav = NAV;
  protected readonly s = inject(SiteStore).settings;
  protected readonly footerAddress = computed(() => this.s().contact.address || (this.iranReference() ? this.reference.address : ''));
  protected readonly footerEmail = computed(() => this.s().contact.email || (this.iranReference() ? this.reference.email : ''));
  protected readonly footerPhones = computed(() => {
    const phone = this.s().contact.phone;
    return phone ? [phone] : this.iranReference() ? this.reference.phones : [];
  });
  private readonly api = inject(ApiService);
  protected readonly i18n = inject(I18n);
  protected readonly year = new Date().getFullYear();
  protected readonly hasContact = computed(() => {
    const c = this.s().contact;
    return !!(c.phone || c.email || c.whatsapp || c.address);
  });
  protected email = '';
  protected website = '';
  protected readonly busy = signal(false);
  protected readonly status = signal<{ type: 'ok' | 'error'; text: string; field?: string } | null>(null);
  private readonly captcha = viewChild(CaptchaComponent);

  protected tel = (v: string) => v.replace(/[^\d+]/g, '');

  async subscribe() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email.trim())) {
      return this.status.set({ type: 'error', text: this.i18n.t('footer.badEmail') });
    }
    this.busy.set(true);
    try {
      await this.api.subscribe(this.email.trim(), this.website, this.captcha()?.fields() ?? {});
      this.email = '';
      this.status.set({ type: 'ok', text: this.i18n.t('footer.subscribed') });
    } catch (e) {
      const err = e as { message: string; field?: string };
      this.status.set({ type: 'error', text: err.message, field: err.field });
      void this.captcha()?.reload();
    } finally {
      this.busy.set(false);
    }
  }
}
