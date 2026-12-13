import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaDatePipe, FaNumPipe } from '../../../core/format';
import { IconComponent } from '../../../shared/icon.component';
import { AdminApi, type Dashboard, STATUS_LABELS } from '../admin-api.service';

@Component({
  selector: 'app-admin-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, FaNumPipe, FaDatePipe],
  styleUrl: './dashboard-figma.css',
  template: `
    <div class="adm-head"><div><h1>داشبورد مدیریت</h1><p>نمای کلی عملکرد فروش و درخواست‌های مشتریان</p></div></div>
    @if (d(); as d) {
      <div class="adm-stats">
        <a class="adm-stat adm-stat-hot" routerLink="/admin/inquiries" [queryParams]="{ status: 'new' }">
          <app-icon name="inbox" /><b>{{ d.newInquiries | faNum }}</b><span>استعلام جدید</span>
        </a>
        <a class="adm-stat" routerLink="/admin/inquiries"><app-icon name="calendar" /><b>{{ d.weekInquiries | faNum }}</b><span>استعلام در ۷ روز اخیر</span></a>
        <a class="adm-stat" routerLink="/admin/inquiries" [queryParams]="{ status: 'quoted' }"><app-icon name="doc" /><b>{{ d.proformas | faNum }}</b><span>پیش‌فاکتورهای صادرشده</span></a>
        <a class="adm-stat" routerLink="/admin/customers"><app-icon name="users" /><b>{{ d.customers | faNum }}</b><span>مشتری ثبت‌نام‌شده</span></a>
      </div>
      <div class="overview-grid">
        <section class="adm-card">
          <div class="adm-card-head">
            <h2>روند ثبت درخواست‌ها</h2>
            <select class="chart-filter" aria-label="بازهٔ گزارش" (change)="period.set($any($event.target).value === '7' ? 7 : 30)">
              <option value="30">۳۰ روز گذشته</option><option value="7">۷ روز گذشته</option>
            </select>
          </div>
          <div class="daily-chart" dir="ltr" role="list" aria-label="تعداد درخواست‌ها در هر روز">
            @for (day of days(); track day.date) {
              <div role="listitem" [attr.aria-label]="(day.date | faDate: 'short') + '، ' + (day.count | faNum) + ' درخواست'" [title]="(day.date | faDate: 'short') + ' — ' + (day.count | faNum)">
                <i [style.height.%]="day.count * 100 / maxDay()"></i>
              </div>
            }
          </div>
          <div class="chart-dates"><span>{{ days()[0].date | faDate: 'short' }}</span><span>{{ days()[days().length - 1].date | faDate: 'short' }}</span></div>
        </section>
        <section class="adm-card">
          <div class="adm-card-head"><h2>وضعیت درخواست‌ها</h2></div>
          <div class="status-chart">
            @for (row of statuses(); track row.key) {
              <div>
                <div><span>{{ row.label }}</span><b>{{ row.count | faNum }}</b></div>
                <i><span [style.width.%]="d.totalInquiries ? row.count * 100 / d.totalInquiries : 0"></span></i>
              </div>
            }
          </div>
        </section>
      </div>
      <div class="overview-grid">
      <section class="adm-card">
        <div class="adm-card-head"><h2>آخرین استعلام‌ها</h2><a routerLink="/admin/inquiries">مشاهده همه ←</a></div>
        @if (!d.latest.length) {
          <p class="adm-empty">هنوز استعلامی ثبت نشده است.</p>
        } @else {
          <ul class="adm-latest">
            @for (q of d.latest; track q._id) {
              <li>
                <span class="adm-dot" [class]="'adm-dot s-' + q.status"></span>
                <b>{{ q.name }}</b><span class="adm-muted">{{ q.category || 'بدون گروه' }}</span>
                <span class="adm-badge" [class]="'adm-badge s-' + q.status">{{ labels[q.status] }}</span>
                <time>{{ q.createdAt | faDate: 'time' }}</time>
              </li>
            }
          </ul>
        }
      </section>

      <section class="adm-card adm-quick">
        <h2>اقدامات سریع</h2>
        <div>
          <a class="adm-btn adm-btn-ghost" routerLink="/admin/inquiries"><app-icon name="doc" /> مدیریت پیش‌فاکتورها</a>
          <a class="adm-btn" routerLink="/admin/articles/new"><app-icon name="plus" /> مطلب جدید</a>
          <a class="adm-btn adm-btn-ghost" routerLink="/admin/products/new"><app-icon name="plus" /> محصول جدید</a>
          <a class="adm-btn adm-btn-ghost" routerLink="/admin/settings"><app-icon name="settings" /> ویرایش متن‌های سایت</a>
        </div>
      </section>
      </div>
    } @else if (error()) {
      <p class="adm-error" role="alert">دریافت اطلاعات داشبورد ناموفق بود. صفحه را دوباره بارگیری کنید.</p>
    } @else {
      <div class="adm-skeleton"></div>
    }
  `,
})
export class AdminDashboardPage {
  private readonly api = inject(AdminApi);
  protected readonly d = signal<Dashboard | null>(null);
  protected readonly labels = STATUS_LABELS;
  protected readonly error = signal(false);
  protected readonly period = signal(30);
  protected readonly days = computed(() => {
    const counts = new Map((this.d()?.daily ?? []).map(({ date, count }) => [date, count]));
    const period = this.period();
    const formatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' });
    const now = Date.now();
    return Array.from({ length: period }, (_, i) => {
      const date = formatter.format(now - (period - i - 1) * 86_400_000);
      return { date, count: counts.get(date) ?? 0 };
    });
  });
  protected readonly maxDay = computed(() => Math.max(1, ...this.days().map(({ count }) => count)));
  protected readonly statuses = computed(() => Object.entries(STATUS_LABELS).map(([key, label]) => ({
    key, label, count: this.d()?.byStatus?.[key as keyof typeof STATUS_LABELS] ?? 0,
  })));

  constructor() {
    this.api.dashboard().then((d) => this.d.set(d), () => this.error.set(true));
  }
}
