import { DesignTextPipe } from '../../core/design-text';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth.store';
import { toAsciiDigits } from '../../core/format';
import { ApiService } from '../../core/http/api.service';
import { I18n, LinkPipe, TPipe } from '../../core/i18n';
import type { ApiError, Product } from '../../core/models';
import { SiteStore } from '../../core/site.store';
import { CaptchaComponent } from '../captcha.component';
import { IconComponent } from '../icon.component';

const MAX_MB = 8;
const ACCEPT = '.pdf,.xlsx,.xls,.docx,.doc,.csv,.jpg,.jpeg,.png';

/**
 * Inquiry card (contact page and product pages).
 * Logged-in customers get name/phone prefilled and the inquiry is linked to their account.
 */
@Component({
  selector: 'app-quote-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, FormsModule, IconComponent, RouterLink, CaptchaComponent, TPipe, LinkPipe, NgTemplateOutlet],
  host: { class: 'quote glass', '[attr.id]': 'anchor() ? "contact" : null', '[class.quote-figma]': 'figma() || message()', '[class.quote-message]': 'message()', '[class.hero-quote]': 'hero()', '[class.brand-reference-quote]': 'brandReference()' },
  template: `
    @if (figma() && !brandReference()) { <strong class="quote-kicker">{{ 'درخواست پیش‌فاکتور' | designText }}</strong> }
    <h2>{{ title() }}</h2>
    <p class="quote-standard-lead">{{ (brandReference() || homeBanner() ? 'درخواست خود را در چند مرحله ثبت کنید تا کارشناسان ما در سریع‌ترین زمان با شما تماس بگیرند.' : message() ? 'برای راهنمایی خرید، پیگیری سفارش یا ثبت انتقاد و شکایت، موضوع و پیام خود را بنویسید. همهٔ فیلدها الزامی‌اند.' : ('quote.lead' | t)) | designText }}</p>
    @if (hero()) { <p class="quote-mobile-lead">{{ 'مشخصات درخواست خود را تکمیل کنید تا پیش‌فاکتور در کوتاه‌ترین زمان برای شما ارسال شود.' | designText }}</p> }

    @if (sent()) {
      <div class="quote-done" role="status">
        <span class="quote-done-icon"><app-icon name="check-circle" /></span>
        <b>{{ 'quote.sent' | t }}</b>
        <p>{{ 'quote.sentText' | t }}@if (auth.user()) {{{ 'quote.trackPre' | t }}<a [routerLink]="'/account' | link">{{ 'acc.mine' | t }}</a>{{ 'quote.trackPost' | t }}}</p>
        <button type="button" class="btn btn-ghost btn-block" (click)="reset()">{{ 'quote.another' | t }}</button>
      </div>
    } @else {
      <form class="formgrid" (ngSubmit)="submit()" novalidate>
        <label class="field" [class.invalid]="error()?.field === 'name'">
          <app-icon name="user" />
          <input name="name" [(ngModel)]="name" required maxlength="100" autocomplete="name" [placeholder]="(mobileLayout() ? '* ' : '') + ('quote.name' | t)" [attr.aria-label]="'quote.name' | t" [attr.aria-invalid]="error()?.field === 'name' || null">
        </label>
        <label class="field" [class.invalid]="error()?.field === 'phone'">
          <app-icon name="phone" />
          <input name="phone" [(ngModel)]="phone" required type="tel" inputmode="tel" maxlength="30" autocomplete="tel" [placeholder]="(brandReference() ? 'شماره موبایل' : (mobileLayout() ? '* ' : '') + ('quote.phone' | t)) | designText" [attr.aria-label]="'quote.phone' | t" [attr.aria-invalid]="error()?.field === 'phone' || null">
        </label>
        @if (message()) {
          <label class="field"><app-icon name="mail" /><input name="email" type="email" [(ngModel)]="replyEmail" maxlength="190" [placeholder]="'ایمیل' | designText" [attr.aria-label]="'ایمیل' | designText" autocomplete="email"></label>
          <label class="field"><app-icon name="list" /><input name="subject" [(ngModel)]="subject" required maxlength="100" [placeholder]="'موضوع پیام' | designText" [attr.aria-label]="'موضوع پیام' | designText"></label>
        } @else if (figma()) {
          <fieldset class="quote-delivery">
            <legend>
              <span class="quote-delivery-desktop">{{ brandReference() || homeBanner() ? '⌁ ' : '' }} {{ 'پیش‌فاکتور از چه طریقی برایتان ارسال شود؟' | designText }}</span>
              <button type="button" class="quote-delivery-mobile" [attr.aria-expanded]="methodsOpen()" (click)="methodsOpen.set(!methodsOpen())">{{ 'انتخاب پیام‌رسان' | designText }} <span aria-hidden="true">{{ methodsOpen() ? '⌃' : '⌄' }}</span></button>
            </legend>
            <div [class.delivery-collapsed]="!methodsOpen()">
              @for (method of methods; track method.name) {
                <label>
                  <input type="radio" name="delivery" [value]="method.name" [ngModel]="selectedDelivery()" (ngModelChange)="delivery.set($event)" [attr.aria-label]="(mobileLayout() ? method.mobileName : method.name) | designText">
                  @if (hero()) {
                    <img class="quote-channel-image" [src]="'/assets/img/figma-home/contact-' + method.icon + '.webp'" alt="" width="28" height="28">
                  }
                  <span>{{ (mobileLayout() ? method.mobileName : method.name) | designText }}</span>
                </label>
              }
            </div>
          </fieldset>
          @if (delivery() && (!mobileLayout() || delivery() !== 'واتساپ')) {
            <label class="field quote-recipient">
              <app-icon name="user" />
              <input name="recipient" [(ngModel)]="recipient" maxlength="100" [placeholder]="'شماره یا شناسهٔ دریافت پیش‌فاکتور' | designText" [attr.aria-label]="'شماره یا شناسهٔ دریافت پیش‌فاکتور' | designText">
            </label>
          }
        } @else {
        <label class="field">
          <app-icon name="list" />
          <select name="category" [(ngModel)]="category" [attr.aria-label]="'quote.category' | t">
            <option value="">{{ 'quote.category' | t }}</option>
            @for (p of products(); track p._id) { <option [value]="p.title">{{ p.title }}</option> }
            <option [value]="'quote.projectSupply' | t">{{ 'quote.projectSupply' | t }}</option>
          </select>
        </label>
        }
        @if (figma()) { <ng-container [ngTemplateOutlet]="attachment" /> }
        <label class="field field-area">
          <app-icon name="doc" />
          <textarea name="details" [(ngModel)]="details" rows="3" [attr.maxlength]="message() ? 2700 : figma() ? 2800 : 3000"
            [attr.aria-label]="(message() ? 'متن پیام' : ('quote.details' | t)) | designText" [placeholder]="(message() ? 'متن پیام' : mobileLayout() ? 'توضیحات' : figma() ? 'توضیحات (اختیاری)' : ('quote.detailsHint' | t)) | designText"></textarea>
        </label>
        @if (!figma() && !message()) { <ng-container [ngTemplateOutlet]="attachment" /> }
        <ng-template #attachment>
          <label class="field file-field" [class.has-file]="file()" [class.invalid]="error()?.field === 'attachment'">
            <input type="file" [accept]="accept" (change)="pick($event)">
            @if (brandReference()) {
              <strong class="reference-upload-title">{{ 'بارگذاری فایل' | designText }}</strong>
              <span class="reference-upload-detail"><app-icon name="cloud-upload" /><small>{{ file()?.name ?? ('فایل PDF، اکسل یا تصویر را انتخاب کنید' | designText) }}</small></span>
            } @else {
              <app-icon name="clip" />
              <span class="file-label">{{ file()?.name ?? (('quote.attach' | t) | designText) }}</span>
              @if (hero()) {
                <span class="mobile-upload-copy">
                  <strong><app-icon name="clip" /> {{ 'بارگذاری فایل' | designText }}</strong>
                  <span class="quote-dropzone"><small>{{ file()?.name ?? ('انتخاب یا کشیدن فایل به اینجا' | designText) }}</small><b><app-icon name="folder" /> {{ 'انتخاب فایل' | designText }}</b></span>
                </span>
                <span class="desktop-upload-copy"><strong><app-icon name="cloud-upload" /> {{ 'بارگذاری فایل' | designText }}</strong><small>{{ file()?.name ?? ('فایل PDF، اکسل یا تصویر را انتخاب کنید' | designText) }}</small></span>
              }
            }
          </label>
        </ng-template>
        <div class="hp" aria-hidden="true"><label>Website <input name="website" [(ngModel)]="website" tabindex="-1" autocomplete="off"></label></div>
        @if (!(brandReference() || hero()) || showCaptcha()) {
          @if (brandReference() || hero()) { <p class="reference-captcha-note" role="status">{{ 'برای ارسال درخواست، کد امنیتی را وارد کنید.' | designText }}</p> }
          <app-captcha [invalid]="error()?.field === 'captcha'" />
        }
        <button class="btn btn-block" type="submit" [disabled]="busy()">
          @if (brandReference() && !busy()) {
            <span>{{ 'ارسال درخواست پیش فاکتور' | designText }}</span><app-icon name="arrow" />
          } @else if (homeBanner() && !busy()) {
            <span class="quote-submit-desktop">{{ 'ارسال درخواست پیش‌فاکتور' | designText }} <app-icon name="arrow" /></span>
            <span class="quote-submit-mobile"><app-icon name="send-outline" /> {{ 'quote.send' | t }}</span>
          } @else {
            <app-icon [name]="mobileLayout() ? 'send-outline' : 'send'" /><span>{{ (message() && !busy() ? 'ارسال پیام' : ((busy() ? 'quote.sending' : 'quote.send') | t)) | designText }}</span>
          }
        </button>
      </form>
      @if (!message() && !brandReference()) { <div class="formnote">{{ 'quote.fileNote' | t }}</div> }
      @if (error(); as e) { <div class="status" data-type="error" role="alert">{{ e.message }}</div> }
    }
  `,
})
export class QuoteFormComponent {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(ApiService);
  private readonly site = inject(SiteStore);
  private readonly i18n = inject(I18n);

  readonly heading = input<string>();
  readonly selectedProduct = input('');
  readonly products = input<Product[]>([]);
  /** Gives the card id="contact" (target of in-page links). */
  readonly anchor = input(false);
  readonly figma = input(false);
  readonly message = input(false);
  readonly hero = input(false);
  readonly homeBanner = input(false);
  readonly brandReference = input(false);

  protected readonly title = computed(() => this.heading() ?? this.i18n.t('quote.title'));
  protected readonly accept = ACCEPT;

  protected readonly name = signal('');
  protected readonly phone = signal('');
  protected readonly category = signal('');
  protected readonly details = signal('');
  protected readonly methods = [
    { name: 'بله', mobileName: 'بله', icon: 'bale' },
    { name: 'روبیکا', mobileName: 'روبیکا', icon: 'rubika' },
    { name: 'واتساپ', mobileName: 'واتساپ', icon: 'whatsapp' },
    { name: 'تلگرام', mobileName: 'تلگرام', icon: 'telegram' },
    { name: 'Gmail', mobileName: 'جیمیل', icon: 'gmail' },
  ];
  protected readonly mobileLayout = signal(false);
  protected readonly methodsOpen = signal(true);
  protected readonly delivery = signal('');
  protected readonly selectedDelivery = computed(() => this.delivery() || (this.mobileLayout() ? 'واتساپ' : ''));
  protected readonly recipient = signal('');
  protected readonly replyEmail = signal('');
  protected readonly subject = signal('');
  protected readonly website = signal('');
  protected readonly file = signal<File | null>(null);
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly showCaptcha = signal(false);
  private readonly captcha = viewChild(CaptchaComponent);

  constructor() {
    const doc = inject(DOCUMENT);
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!this.hero()) return;
      const viewport = doc.defaultView?.matchMedia('(max-width: 760px)');
      if (!viewport) return;
      const sync = () => this.mobileLayout.set(viewport.matches);
      sync();
      viewport.addEventListener('change', sync);
      destroy.onDestroy(() => viewport.removeEventListener('change', sync));
    });
    effect(() => this.category.set(this.selectedProduct()));
    effect(() => {
      const u = this.auth.user();
      if (u) {
        if (!untracked(this.name)) this.name.set(u.name);
        if (!untracked(this.phone)) this.phone.set(u.phone);
      }
    });
  }

  pick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0] ?? null;
    this.error.set(f && f.size > MAX_MB * 1024 * 1024 ? { statusCode: 413, message: this.i18n.t('quote.fileTooBig', { n: MAX_MB }), field: 'attachment' } : null);
    this.file.set(this.error() ? null : f);
  }

  async submit() {
    if (this.busy()) return;
    const phoneDigits = toAsciiDigits(this.phone()).replace(/\D/g, '');
    if (this.name().trim().length < 2) return this.error.set({ statusCode: 400, message: this.i18n.t('quote.needName'), field: 'name' });
    if (phoneDigits.length < 8) return this.error.set({ statusCode: 400, message: this.i18n.t('quote.badPhone'), field: 'phone' });
    if (this.message()) {
      if (!this.subject().trim() || !this.details().trim()) {
        return this.error.set({ statusCode: 400, message: 'موضوع و متن پیام را وارد کنید.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.replyEmail().trim())) {
        return this.error.set({ statusCode: 400, message: 'آدرس ایمیل معتبر وارد کنید.' });
      }
    }
    if ((this.brandReference() || this.hero()) && !this.showCaptcha()) {
      this.error.set(null);
      this.showCaptcha.set(true);
      return;
    }

    const data = new FormData();
    data.set('name', this.name());
    data.set('phone', this.phone());
    data.set('category', this.message() ? this.subject().trim() : this.category());
    const delivery = this.figma() && this.selectedDelivery();
    const recipient = this.recipient().trim();
    data.set('details', this.message() && this.replyEmail().trim() ? 'ایمیل پاسخ: ' + this.replyEmail().trim() + '\n' + this.details() : delivery
      ? `روش دریافت پیش‌فاکتور: ${delivery}${recipient ? ' — ' + recipient : ''}\n${this.details()}`
      : this.details());
    data.set('page', location.pathname);
    data.set('website', this.website());
    const cap = this.captcha()?.fields();
    if (cap) {
      data.set('captchaId', cap.captchaId);
      data.set('captcha', cap.captcha);
    }
    const f = this.file();
    if (f) data.set('attachment', f);

    this.busy.set(true);
    this.error.set(null);
    try {
      await this.api.sendInquiry(data);
      this.sent.set(true);
    } catch (e) {
      const err = e as ApiError;
      void this.captcha()?.reload(); // each captcha is single-use
      const tel = this.site.settings().contact.phone;
      this.error.set({ ...err, message: err.message + (tel && err.statusCode >= 500 ? this.i18n.t('quote.urgent', { tel }) : '') });
    } finally {
      this.busy.set(false);
    }
  }

  reset() {
    this.details.set('');
    this.file.set(null);
    this.delivery.set('');
    this.recipient.set('');
    this.subject.set('');
    this.replyEmail.set('');
    this.showCaptcha.set(false);
    this.sent.set(false);
  }
}
