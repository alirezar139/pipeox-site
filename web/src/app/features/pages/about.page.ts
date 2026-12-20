import { DesignTextPipe } from '../../core/design-text';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../../core/i18n';
import { SeoService } from '../../core/seo.service';
import { SiteStore } from '../../core/site.store';
import { IconComponent } from '../../shared/icon.component';


@Component({
  selector: 'app-about-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DesignTextPipe, IconComponent],
  styleUrl: './about-figma.css',
  template: `
    <div class="figma-about">
      <div class="figma-about-intro">
        <section class="about-story">
          <h1>{{ 'پایپُکس؛ تجربه‌ای ماندگار، نگاهی نو به تأمین لوله و اتصالات' | designText }}</h1>
          <p>{{ 'مجموعه پایپُکس با تکیه بر بیش از ۱۲ سال تجربه تخصصی در حوزه فروش و تأمین لوله و اتصالات ساختمانی و صنعتی، با مدیریت سهراب نخکش شکل گرفته است.' | designText }}</p>
          <p>{{ 'این مجموعه با شناخت نیازهای بازار و بهره‌گیری از تجربه سال‌ها فعالیت در این صنعت، در زمینه تأمین و عرضه انواع لوله و اتصالات پنج‌لایه، اتصالات جوشی، اتصالات گالوانیزه، لوله و اتصالات پلیکا و شیرآلات چدنی و برنجی فعالیت می‌کند.' | designText }}</p>
          <p>{{ 'پایپُکس با استقرار دفتر مرکزی خود در بازار بزرگ تهران، تلاش دارد با رویکردی نوین، فرآیند انتخاب، استعلام قیمت و تأمین محصولات را برای مشتریان ساده‌تر، شفاف‌تر و مطمئن‌تر سازد.' | designText }}</p>
        </section>
        <img src="/assets/img/figma-home/hero-mobile.webp" [alt]="'پایپکس' | designText" loading="lazy">
      </div>
      @if (s().projects.video; as video) {
        <a class="about-video" [href]="video" target="_blank" rel="noopener"><app-icon name="play" />{{ 'مشاهدهٔ ویدیو' | designText }}</a>
      }
      <section class="about-vision">
        <h2>{{ 'مأموریت ما' | designText }}</h2>
        <h3>{{ 'تجربه‌ای ساده، شفاف و مطمئن در مسیر تأمین' | designText }}</h3>
        <p>{{ 'در پایپُکس، باور داریم که تأمین لوله و اتصالات باید فرآیندی ساده، سریع و بدون پیچیدگی باشد. از همین رو، تلاش کرده‌ایم با ایجاد بستری هوشمند و کاربرپسند، امکان ثبت درخواست انواع محصولات و برندهای موردنظر را با بیشترین سهولت و شفافیت برای مشتریان فراهم کنیم.' | designText }}</p>
        <p>{{ 'هدف ما فراتر از فروش محصولات است؛ تلاش می‌کنیم با ارائه استعلام قیمت و پیش‌فاکتور در کوتاه‌ترین زمان ممکن، همراه با پشتیبانی مستمر و پاسخ‌گویی ۲۴ ساعته، تجربه‌ای مطمئن و رضایت‌بخش از آغاز درخواست تا پایان فرآیند تأمین رقم بزنیم.' | designText }}</p>
        <h2>{{ 'چشم‌انداز ما' | designText }}</h2>
        <h3>{{ 'فراتر از تأمین، به‌سوی آینده‌ای مشترک' | designText }}</h3>
        <p>{{ 'چشم‌انداز پایپُکس، توسعه بستری پویا و آینده‌نگر است که در آن روابط تجاری فراتر از خرید و فروش شکل می‌گیرند.' | designText }}</p>
        <p>{{ 'ما در مسیر گسترش فعالیت‌های خود، به دنبال ایجاد فرصت‌های تازه برای مشارکت، همکاری‌های بلندمدت و جذب سرمایه‌گذاران هستیم؛ فرصتی برای آنکه علاقه‌مندان و فعالان این صنعت بتوانند در قالب قراردادهای شفاف و توافق‌های مشترک، در توسعه فعالیت‌های پایپُکس سهیم شوند و از منافع اقتصادی حاصل از این همکاری بهره‌مند گردند.' | designText }}</p>
        <p>{{ 'در پایپُکس، آینده را تنها نمی‌سازیم؛ آن را با شرکای تجاری خود به اشتراک می‌گذاریم.' | designText }}</p>
      </section>
      <section class="about-mission-banner">
        <h2>{{ 'ماموریت ما' | designText }}</h2>
        <p>{{ 'تامین مطمئن، سریع و شفاف نیازهای پروژه‌های ساختمانی و صنعتی با استفاده از فناوری و شبکه تامین حرفه‌ای است.' | designText }}</p>
      </section>
    </div>
  `,
})
export class AboutPage {
  protected readonly s = inject(SiteStore).settings;
  protected readonly i18n = inject(I18n);
  protected readonly crumbs = [
    { label: this.i18n.t('nav.home'), url: '/' },
    { label: this.i18n.t('nav.about'), url: '/about' },
  ];

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('about.title'),
      description: this.i18n.t('about.seoDesc'),
      path: '/about',
      breadcrumbs: this.crumbs,
    });
  }
}
