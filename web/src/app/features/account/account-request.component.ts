import { ChangeDetectionStrategy, Component, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthStore } from '../../core/auth.store';
import { toAsciiDigits } from '../../core/format';
import { ApiService } from '../../core/http/api.service';
import type { ApiError, CustomerAddress } from '../../core/models';
import { CaptchaComponent } from '../../shared/captcha.component';
import { IconComponent } from '../../shared/icon.component';
import { FIGMA_CATEGORIES } from '../products/figma-categories';
import { RESPONSE_CHANNELS } from './account-preferences.component';

@Component({
  selector: 'app-account-request',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CaptchaComponent, IconComponent],
  templateUrl: './account-request.component.html',
})
export class AccountRequestComponent {
  private readonly auth = inject(AuthStore);
  private readonly api = inject(ApiService);
  private readonly captcha = viewChild(CaptchaComponent);
  private readonly user = this.auth.user();
  private readonly draftKey = 'pipeox:request-draft:' + this.user?.id;
  protected readonly categories = FIGMA_CATEGORIES;
  protected readonly regions = ['تهران', 'البرز', 'اصفهان', 'خراسان رضوی', 'فارس', 'آذربایجان شرقی', 'سایر'];
  protected readonly methods = RESPONSE_CHANNELS;
  protected readonly addresses = signal<CustomerAddress[]>([]);
  protected readonly channels = signal<string[]>([]);
  protected readonly files = signal<File[]>([]);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly draftSaved = signal(false);
  protected form = this.initialForm();
  protected website = '';
  readonly sent = output<void>();

  constructor() {
    let restored = false;
    try {
      const saved = this.user && sessionStorage.getItem(this.draftKey);
      if (saved) {
        const draft = JSON.parse(saved);
        for (const key of Object.keys(this.form) as (keyof typeof this.form)[]) {
          if (typeof draft.form?.[key] === 'string') this.form[key] = draft.form[key];
        }
        if (Array.isArray(draft.channels)) this.channels.set(this.methods.filter((method) => draft.channels.includes(method)));
        restored = true;
      }
    } catch { /* An unavailable or corrupt browser draft leaves the account defaults in place. */ }
    void this.api.customerPreferences().then((data) => {
      this.addresses.set(data.addresses);
      if (!restored && !this.channels().length) this.channels.set(data.channels);
    }, () => {});
  }

  protected applyAddress(id: string) {
    const address = this.addresses().find((item) => item.id === id);
    if (!address) return;
    this.form.address = address.address.slice(0, 220);
    this.form.city = address.city;
    this.form.postal = address.postalCode;
    this.form.province = address.province;
  }

  private initialForm() {
    return {
      name: this.user?.name ?? '', phone: this.user?.phone ?? '', company: this.user?.company ?? '',
      postal: '', province: '', city: '', address: '', title: '', category: '', brand: '',
      type: '', timing: '', details: '', recipient: '',
    };
  }

  protected selectMethod(method: string) {
    this.channels.update((channels) => channels.includes(method) ? channels.filter((item) => item !== method) : [...channels, method]);
  }

  protected saveDraft() {
    if (!this.user) return;
    try {
      sessionStorage.setItem(this.draftKey, JSON.stringify({ form: this.form, channels: this.channels() }));
      this.error.set('');
      this.draftSaved.set(true);
    } catch {
      this.error.set('ذخیرهٔ پیش‌نویس در این مرورگر در دسترس نیست.');
    }
  }

  protected pick(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length > 5 || files.some((file) => file.size > 20 * 1024 * 1024)) {
      input.value = '';
      this.files.set([]);
      this.error.set('حداکثر ۵ فایل، هر فایل تا ۲۰ مگابایت، قابل ارسال است.');
      return;
    }
    this.files.set(files);
    this.error.set('');
  }

  protected async submit() {
    if (this.busy()) return;
    const form = this.form;
    this.error.set('');
    if (form.name.trim().length < 2 || !/^09\d{9}$/.test(toAsciiDigits(form.phone).replace(/[\s-]/g, ''))) {
      this.error.set('نام و شمارهٔ همراه معتبر وارد کنید.');
      return;
    }
    if (!form.title.trim() || !form.category || (!form.details.trim() && !this.files().length)) {
      this.error.set('عنوان، دسته‌بندی و توضیحات یا فایل درخواست را کامل کنید.');
      return;
    }
    const fields = [
      ['عنوان', form.title], ['شرکت', form.company], ['کد پستی', form.postal],
      ['استان', form.province], ['شهر', form.city], ['آدرس تحویل', form.address],
      ['برند', form.brand], ['نوع درخواست', form.type], ['زمان تأمین', form.timing],
      ['روش دریافت پاسخ', ['داخل پنل', ...this.channels()].join('، ')],
      ['شناسهٔ ارتباطی', this.channels().length ? form.recipient : ''], ['توضیحات', form.details],
    ].filter(([, value]) => value.trim());
    const body = new FormData();
    body.set('name', form.name);
    body.set('phone', form.phone);
    body.set('category', form.category);
    body.set('details', fields.map(([label, value]) => label + ': ' + value.trim()).join('\n'));
    body.set('website', this.website);
    body.set('page', '/account?view=request');
    const captcha = this.captcha()?.fields();
    if (captcha) {
      body.set('captcha', captcha.captcha);
      body.set('captchaId', captcha.captchaId);
    }
    for (const file of this.files()) body.append('attachments', file);
    this.busy.set(true);
    try {
      await this.api.sendCustomerInquiry(body);
      this.form = this.initialForm();
      this.files.set([]);
      this.channels.set([]);
      this.draftSaved.set(false);
      try { sessionStorage.removeItem(this.draftKey); } catch { /* The submitted request is already saved on the server. */ }
      this.sent.emit();
    } catch (error) {
      this.error.set((error as ApiError).message || 'ارسال درخواست انجام نشد.');
      void this.captcha()?.reload();
    } finally {
      this.busy.set(false);
    }
  }
}
