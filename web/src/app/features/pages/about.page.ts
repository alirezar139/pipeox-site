import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n, TPipe } from '../../core/i18n';
import { SeoService } from '../../core/seo.service';
import { SiteStore } from '../../core/site.store';
import { IconComponent } from '../../shared/icon.component';
import { GlowDirective, RevealDirective } from '../../shared/motion.directives';
import { PageHeroComponent } from '../../shared/page-hero.component';


@Component({
  selector: 'app-about-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeroComponent, IconComponent, RevealDirective, GlowDirective, TPipe],
  styleUrl: './about-figma.css',
  template: `
    @if (i18n.lang() === 'fa') {
      <div class="figma-about">
        <div class="figma-about-intro">
          <section class="about-story">
            <h1>پایپُکس؛ تجربه‌ای ماندگار، نگاهی نو به تأمین لوله و اتصالات</h1>
            <p>مجموعه پایپُکس با تکیه بر بیش از ۱۲ سال تجربه تخصصی در حوزه فروش و تأمین لوله و اتصالات ساختمانی و صنعتی، با مدیریت سهراب نخکش شکل گرفته است.</p>
            <p>این مجموعه با شناخت نیازهای بازار و بهره‌گیری از تجربه سال‌ها فعالیت در این صنعت، در زمینه تأمین و عرضه انواع لوله و اتصالات پنج‌لایه، اتصالات جوشی، اتصالات گالوانیزه، لوله و اتصالات پلیکا و شیرآلات چدنی و برنجی فعالیت می‌کند.</p>
            <p>پایپُکس با استقرار دفتر مرکزی خود در بازار بزرگ تهران، تلاش دارد با رویکردی نوین، فرآیند انتخاب، استعلام قیمت و تأمین محصولات را برای مشتریان ساده‌تر، شفاف‌تر و مطمئن‌تر سازد.</p>
          </section>
          <img src="/assets/img/figma-home/hero-mobile.webp" alt="پایپکس" loading="lazy">
        </div>
        @if (s().projects.video; as video) {
          <a class="about-video" [href]="video" target="_blank" rel="noopener"><app-icon name="play" />مشاهدهٔ ویدیو</a>
        }
        <section class="about-vision">
          <h2>مأموریت ما</h2>
          <h3>تجربه‌ای ساده، شفاف و مطمئن در مسیر تأمین</h3>
          <p>در پایپُکس، باور داریم که تأمین لوله و اتصالات باید فرآیندی ساده، سریع و بدون پیچیدگی باشد. از همین رو، تلاش کرده‌ایم با ایجاد بستری هوشمند و کاربرپسند، امکان ثبت درخواست انواع محصولات و برندهای موردنظر را با بیشترین سهولت و شفافیت برای مشتریان فراهم کنیم.</p>
          <p>هدف ما فراتر از فروش محصولات است؛ تلاش می‌کنیم با ارائه استعلام قیمت و پیش‌فاکتور در کوتاه‌ترین زمان ممکن، همراه با پشتیبانی مستمر و پاسخ‌گویی ۲۴ ساعته، تجربه‌ای مطمئن و رضایت‌بخش از آغاز درخواست تا پایان فرآیند تأمین رقم بزنیم.</p>
          <h2>چشم‌انداز ما</h2>
          <h3>فراتر از تأمین، به‌سوی آینده‌ای مشترک</h3>
          <p>چشم‌انداز پایپُکس، توسعه بستری پویا و آینده‌نگر است که در آن روابط تجاری فراتر از خرید و فروش شکل می‌گیرند.</p>
          <p>ما در مسیر گسترش فعالیت‌های خود، به دنبال ایجاد فرصت‌های تازه برای مشارکت، همکاری‌های بلندمدت و جذب سرمایه‌گذاران هستیم؛ فرصتی برای آنکه علاقه‌مندان و فعالان این صنعت بتوانند در قالب قراردادهای شفاف و توافق‌های مشترک، در توسعه فعالیت‌های پایپُکس سهیم شوند و از منافع اقتصادی حاصل از این همکاری بهره‌مند گردند.</p>
          <p>در پایپُکس، آینده را تنها نمی‌سازیم؛ آن را با شرکای تجاری خود به اشتراک می‌گذاریم.</p>
        </section>
        <section class="about-mission-banner">
          <h2>ماموریت ما</h2>
          <p>تامین مطمئن، سریع و شفاف نیازهای پروژه‌های ساختمانی و صنعتی با استفاده از فناوری و شبکه تامین حرفه‌ای است.</p>
        </section>
      </div>
    } @else {
      <app-page-hero [heading]="'about.title' | t" [eyebrow]="'eb.why' | t" [crumbs]="crumbs" [lead]="'about.lead' | t" />

    <section class="section">
      <div class="wrap capgrid">
        <div class="capimage" appReveal><img src="/assets/img/steel-pipes-stack.jpg" [alt]="'about.imgAlt' | t" loading="lazy" width="1100" height="740"></div>
        <div class="capcopy" appReveal>
          <div class="eyebrow">{{ 'eb.approach' | t }}</div>
          <h2>{{ 'about.approach' | t }}</h2>
          <p>{{ 'about.approachText' | t }}</p>
          <div class="caplist">
            <div class="cap"><span class="cap-icon"><app-icon name="check-circle" /></span><b>{{ 'about.c1' | t }}</b><span>{{ 'about.c1Text' | t }}</span></div>
            <div class="cap"><span class="cap-icon"><app-icon name="list" /></span><b>{{ 'about.c2' | t }}</b><span>{{ 'about.c2Text' | t }}</span></div>
            <div class="cap"><span class="cap-icon"><app-icon name="doc" /></span><b>{{ 'about.c3' | t }}</b><span>{{ 'about.c3Text' | t }}</span></div>
            <div class="cap"><span class="cap-icon"><app-icon name="headset" /></span><b>{{ 'about.c4' | t }}</b><span>{{ 'about.c4Text' | t }}</span></div>
          </div>
        </div>
      </div>
    </section>

    <div class="flowline" aria-hidden="true"><i></i></div>

    <section class="section">
      <div class="wrap">
        <div class="section-head" appReveal>
          <div><div class="eyebrow">{{ 'eb.how' | t }}</div><h2>{{ 'about.how' | t }}</h2></div>
          <p>{{ 'about.howLead' | t }}</p>
        </div>
        <ol class="steps">
          @for (st of steps; track st.n) {
            <li class="step" appReveal><span class="n">{{ st.n }}</span><h3>{{ st.title | t }}</h3><p>{{ st.text | t }}</p></li>
          }
        </ol>
      </div>
    </section>

    <section class="section section-alt">
      <div class="wrap">
        <div class="section-head" appReveal><div><div class="eyebrow">{{ 'eb.values' | t }}</div><h2>{{ 'about.values' | t }}</h2></div></div>
        <div class="tile-features tile features-wide" appReveal appGlow>
          @for (f of s().features; track $index) {
            <div class="feature"><span class="feature-icon"><app-icon [name]="f.icon" /></span><b>{{ f.title }}</b><small>{{ f.text }}</small></div>
          }
        </div>
      </div>
    </section>
    }
  `,
})
export class AboutPage {
  protected readonly s = inject(SiteStore).settings;
  protected readonly i18n = inject(I18n);
  protected readonly crumbs = [
    { label: this.i18n.t('nav.home'), url: '/' },
    { label: this.i18n.t('nav.about'), url: '/about' },
  ];
  protected readonly steps = [
    { n: '01', title: 'about.s1', text: 'about.s1Text' },
    { n: '02', title: 'about.s2', text: 'about.s2Text' },
    { n: '03', title: 'about.s3', text: 'about.s3Text' },
    { n: '04', title: 'about.s4', text: 'about.s4Text' },
  ] as const;

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('about.title'),
      description: this.i18n.t('about.seoDesc'),
      path: '/about',
      breadcrumbs: this.crumbs,
    });
  }
}
