import { DesignTextPipe } from '../../core/design-text';
import { I18n, LinkPipe } from '../../core/i18n';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ArticleSummary } from '../../core/models';
import { IconComponent } from '../../shared/icon.component';
import { FIGMA_CATEGORIES } from '../products/figma-categories';
import { brandPath } from '../products/brand-paths';

const HOME_ARTICLES = [
  {
    title: 'راهنمای انتخاب لوله مناسب برای ساختمان',
    description: 'نکاتی درباره انتخاب لوله‌کشی مناسب برای تأسیسات ساختمان و پروژه‌های عمرانی.',
    slug: '',
  },
  {
    title: 'تفاوت پوش‌فیت و پلیکا در تأسیسات ساختمان',
    description: 'مقایسه روش‌های اتصال، ویژگی‌ها و کاربرد سیستم‌های فاضلابی متداول.',
    slug: '',
  },
  {
    title: 'نگهداری سیستم گرمایشی و افزایش طول عمر',
    description: 'بررسی روش‌های افزایش بازدهی و نگهداری تجهیزات تأسیساتی ساختمان.',
    slug: 'heating-system-maintenance',
  },
] as const;

@Component({
  selector: 'app-figma-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, LinkPipe, RouterLink, IconComponent],
  templateUrl: './figma-home.component.html',
  styleUrls: ['./figma-home.component.css', './figma-home.mobile.css'],
})
export class FigmaHomeComponent {
  protected readonly i18n = inject(I18n);
  readonly articles = input.required<ArticleSummary[]>();
  protected readonly homeArticles = computed(() => HOME_ARTICLES.map((article) => ({
    ...article,
    slug: article.slug || this.articles().find((published) => published.title === article.title)?.slug || '',
  })));
  protected readonly brandPath = brandPath;
  protected readonly active = signal<number>(0);
  protected readonly desktopBrands = computed(() => FIGMA_CATEGORIES[this.active()].brands.slice().reverse());
  protected readonly categories = FIGMA_CATEGORIES;
  protected readonly mobileCategories = [0, 2, 1, 6, 4, 7, 5, 3].map((index) => FIGMA_CATEGORIES[index]);
  protected readonly mobileBrands = [
    { title: 'نیوپایپ', latin: 'NewPipe', color: '#203d7d' },
    { title: 'سوپرپایپ', latin: 'Superpipe', color: '#ce1f2a' },
    { title: 'بهتراشان', latin: 'Behterashan', color: '#0a8e8e' },
    { title: 'پلی‌ران', latin: 'Poliran', color: '#173f70' },
  ];
  protected readonly brands = [
    { title: 'پلی‌ران', latin: 'Poliran', mark: 'P' },
    { title: 'وینوپلاستیک', latin: 'Vinoplastic', mark: 'V' },
    { title: 'گلپایگان', latin: 'PG Golpayegan', mark: 'PG' },
    { title: 'بهتراشان', latin: 'Behterashan', mark: 'B' },
    { title: 'میراب', latin: 'Mirab', mark: 'M' },
    { title: 'بنکن', latin: 'Benkan', mark: 'B' },
    { title: 'پینتاش', latin: 'Pintas', mark: 'P' },
    { title: 'کیتز ایران', latin: 'Kitz Iran', mark: 'K' },
    { title: 'سیم ایتالیا', latin: 'CIM Italy', mark: 'C' },
    { title: 'رایان', latin: 'Rayan', mark: 'R' },
  ];
  protected readonly galleryImages = [1, 2, 3, 4];
  protected readonly galleryIndex = signal(0);
  protected readonly gallery = computed(() => this.galleryImages.map((_, index) =>
    this.galleryImages[(this.galleryIndex() + index) % this.galleryImages.length]));
  protected readonly benefits = [
    { icon: 'calendar', title: 'صرفه‌جویی', mobile: 'برندهای معتبر', text: 'در زمان و هزینه' },
    { icon: 'shield', title: 'خرید مطمئن', mobile: 'تنوع کامل', text: 'ضمانت اصالت کالا' },
    { icon: 'check-circle', title: 'قیمت مناسب', mobile: 'استعلام سریع', text: 'خرید مستقیم' },
    { icon: 'headset', title: 'پشتیبانی تخصصی', mobile: 'تأمین و ارسال', text: 'مشاوره قبل از خرید' },
  ];

  protected image(file: string) {
    return '/assets/img/figma-home/' + file + '.webp';
  }

  protected moveGallery(direction: number) {
    this.galleryIndex.update((index) => (index + direction + this.galleryImages.length) % this.galleryImages.length);
  }
}
