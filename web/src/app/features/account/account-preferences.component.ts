import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthStore } from '../../core/auth.store';
import { ApiService } from '../../core/http/api.service';
import type { ApiError, CustomerAddress, CustomerPreferences } from '../../core/models';

export const RESPONSE_CHANNELS = ['واتساپ', 'تلگرام', 'جیمیل / ایمیل', 'اینستاگرام'] as const;

@Component({
  selector: 'app-account-preferences',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './account-preferences.component.html',
})
export class AccountPreferencesComponent {
  readonly section = input.required<'identity' | 'addresses' | 'channels'>();
  private readonly auth = inject(AuthStore);
  private readonly api = inject(ApiService);
  protected readonly preferences = signal<CustomerPreferences | null>(null);
  protected readonly editing = signal<CustomerAddress | null>(null);
  protected readonly deleting = signal<string | null>(null);
  protected readonly feedback = signal<{ error: boolean; message: string } | null>(null);
  protected readonly busy = signal(false);
  protected readonly channels = RESPONSE_CHANNELS;

  constructor() {
    void this.api.customerPreferences().then(
      (data) => this.preferences.set(data),
      (error: ApiError) => this.feedback.set({ error: true, message: error.message || 'دریافت اطلاعات حساب ناموفق بود.' }),
    );
  }

  protected addAddress() {
    this.deleting.set(null);
    this.editing.set({
      id: crypto.randomUUID(), label: '', name: this.auth.user()?.name ?? '', phone: this.auth.user()?.phone ?? '',
      province: '', city: '', postalCode: '', address: '',
    });
  }

  protected changeChannel(data: CustomerPreferences, channel: string) {
    const selected = data.channels;
    this.preferences.set({
      ...data,
      channels: selected.includes(channel) ? selected.filter((item) => item !== channel) : [...selected, channel],
    });
  }

  protected async saveAddress(data: CustomerPreferences, value: CustomerAddress) {
    const addresses = data.addresses.some((item) => item.id === value.id)
      ? data.addresses.map((item) => item.id === value.id ? value : item)
      : [...data.addresses, value];
    if (await this.save({ ...data, addresses })) this.editing.set(null);
  }

  protected async deleteAddress(data: CustomerPreferences, id: string) {
    if (await this.save({ ...data, addresses: data.addresses.filter((item) => item.id !== id) })) this.deleting.set(null);
  }

  protected async save(data: CustomerPreferences) {
    if (this.busy()) return false;
    this.busy.set(true);
    this.feedback.set(null);
    try {
      this.preferences.set(await this.api.saveCustomerPreferences(data));
      this.feedback.set({ error: false, message: 'تغییرات ذخیره شد.' });
      return true;
    } catch (error) {
      this.feedback.set({ error: true, message: (error as ApiError).message || 'ذخیرهٔ تغییرات ناموفق بود.' });
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
