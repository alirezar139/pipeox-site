import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toAsciiDigits } from '../core/format';
import { SiteStore } from '../core/site.store';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-contact-channels',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'contact-channels', '[class.contact-channels-labels]': 'labels()' },
  template: `
    @for (channel of channels(); track channel.name) {
      @if (channel.href) {
        <a [href]="channel.href" [target]="channel.external ? '_blank' : null" rel="noopener" [attr.aria-label]="channel.name" [title]="channel.name">
          @if (channel.image) { <img [src]="images + channel.image" alt="" width="21" height="21"> }
          @else { <app-icon [name]="channel.icon" /> }
          <span>{{ channel.name }}</span>
        </a>
      } @else {
        <span class="channel-disabled" [title]="channel.name" [attr.aria-label]="channel.name" aria-disabled="true">
          @if (channel.image) { <img [src]="images + channel.image" alt="" width="21" height="21"> }
          @else { <app-icon [name]="channel.icon" /> }
          <span>{{ channel.name }}</span>
        </span>
      }
    }
  `,
})
export class ContactChannelsComponent {
  readonly labels = input(false);
  readonly originalColors = input(false);
  readonly fallbackEmail = input('');
  protected readonly images = '/assets/img/figma-home/';
  private readonly site = inject(SiteStore);
  protected readonly channels = computed(() => {
    const contact = this.site.settings().contact;
    const whatsapp = toAsciiDigits(contact.whatsapp).replace(/\D/g, '');
    const email = contact.email || this.fallbackEmail();
    const channels = [
      { key: 'whatsapp', name: 'واتساپ', image: 'social-whatsapp.webp', icon: '', href: whatsapp ? 'https://wa.me/' + whatsapp : '', external: true },
      { key: 'telegram', name: 'تلگرام', image: 'social-telegram.webp', icon: '', href: contact.telegram, external: true },
      { key: 'gmail', name: 'جیمیل', image: 'social-gmail.webp', icon: '', href: email ? 'mailto:' + email : '', external: false },
      { key: 'rubika', name: 'روبیکا', image: '', icon: 'square-r', href: contact.rubika, external: true },
      { key: 'bale', name: 'بله', image: '', icon: 'message-circle-check', href: contact.bale, external: true },
    ];
    return this.originalColors() ? channels.map((channel) => ({ ...channel, image: 'contact-' + channel.key + '.webp' })) : channels;
  });
}
