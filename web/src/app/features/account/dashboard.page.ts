import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth.store';
import { FaDatePipe, FaNumPipe, toAsciiDigits, TomanPipe } from '../../core/format';
import { ApiService, type OrderSummary } from '../../core/http/api.service';
import { I18n, LinkPipe, TPipe } from '../../core/i18n';
import type { MessageKey } from '../../core/messages';
import type { Account, ApiError, InquiryStatus } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { SiteStore } from '../../core/site.store';
import { IconComponent } from '../../shared/icon.component';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { PasswordToggleComponent } from '../../shared/password-toggle.component';
import { AccountRequestComponent } from './account-request.component';
import { AccountPreferencesComponent } from './account-preferences.component';

interface MyInquiry {
  _id: string;
  category: string;
  details: string;
  status: InquiryStatus;
  createdAt: string;
  attachment: { name: string } | null;
  additionalAttachments?: { name: string }[];
  proforma?: { name: string } | null;
}

/** How a customer sees each internal status. */
const CUSTOMER_STATUS = {
  new: 'acc.st.new',
  contacted: 'acc.st.contacted',
  quoted: 'acc.st.quoted',
  won: 'acc.st.won',
  closed: 'acc.st.closed',
} as const satisfies Record<InquiryStatus, string>;

const CUSTOMER_VIEWS = [
  { view: 'dashboard', title: 'داشبورد مشتریان', label: 'داشبورد', icon: 'home' },
  { view: 'request', title: 'ثبت درخواست جدید', label: 'ثبت درخواست جدید', icon: 'plus' },
  { view: 'orders', title: 'سفارش‌های من', label: 'سفارش‌های من', icon: 'box' },
  { view: 'quotes', title: 'استعلام‌ها و پیش‌فاکتورها', label: 'استعلام‌ها و پیش‌فاکتورها', icon: 'doc' },
  { view: 'profile', title: 'حساب کاربری', label: 'حساب کاربری', icon: 'user' },
  { view: 'support', title: 'پشتیبانی و تیکت', label: 'پشتیبانی و تیکت', icon: 'headset' },
  { view: 'requests', title: 'درخواست‌های من', label: 'درخواست‌های من', icon: 'list' },
  { view: 'notifications', title: 'اعلان‌ها', label: 'اعلان‌ها', icon: 'inbox' },
] as const;

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, IconComponent, PageHeroComponent, FaDatePipe, FaNumPipe, TomanPipe, PasswordToggleComponent, TPipe, LinkPipe, NgTemplateOutlet, AccountRequestComponent, AccountPreferencesComponent],
  host: { '[class.customer-layout]': "i18n.lang() === 'fa'" },
  styleUrl: './customer-mobile.css',
  template: `
    @if (i18n.lang() === 'fa') {
      <aside class="customer-nav" [class.open]="menuOpen()">
        <a class="customer-wordmark" routerLink="/" dir="ltr">PIPE<span>O</span>X</a>
        <p>پنل مشتریان</p>
        <nav aria-label="پنل مشتریان">
          @for (item of views; track item.view) {
            <a routerLink="/account" [queryParams]="item.view === 'dashboard' ? {} : { view: item.view }"
              [attr.aria-current]="current().view === item.view ? 'page' : null" (click)="menuOpen.set(false)">
              <app-icon [name]="item.icon" />{{ item.label }}
            </a>
          }
        </nav>
        <a class="customer-back" routerLink="/"><app-icon name="arrow" />بازگشت به سایت</a>
        <button type="button" class="customer-back" (click)="logout()"><app-icon name="logout" />خروج از حساب</button>
      </aside>
      <div class="customer-main">
        <header class="customer-mobile-header">
          <a class="customer-wordmark" routerLink="/" dir="ltr">PIPE<span>O</span>X</a>
          <a routerLink="/" class="customer-mobile-back"><app-icon name="calendar" /><span>نمای سایت</span></a>
        </header>
        <header class="customer-topbar"><button type="button" aria-label="باز کردن منوی مشتریان" [attr.aria-expanded]="menuOpen()" (click)="menuOpen.set(!menuOpen())"><app-icon [name]="menuOpen() ? 'close' : 'menu'" /></button>
          <strong>{{ current().title }}</strong><a routerLink="/">خانه</a><span> / پنل کاربری</span>
        </header>
        <div class="customer-content">
          <h1 class="customer-desktop">{{ current().title }}</h1>
          <h1 class="customer-mobile">{{ mobileHeading() }}</h1>
          @if (requestSent()) { <p class="customer-success" role="status">درخواست شما ثبت شد و در فهرست استعلام‌ها قابل مشاهده است.</p> }
          @if (loadingError()) { <p class="customer-error" role="alert">دریافت اطلاعات حساب ناموفق بود. <button class="customer-secondary" type="button" (click)="load()">تلاش دوباره</button></p> }
          @switch (current().view) {
            @case ('request') {
              <p>برای دریافت استعلام قیمت و پیش‌فاکتور، اطلاعات و فایل درخواست خود را تکمیل و ارسال کنید.</p>
              <app-account-request (sent)="onRequestSent()" />
            }
            @case ('orders') {
              <p>پیگیری وضعیت سفارش‌ها و مشاهدهٔ پیش‌فاکتور</p>
              <ng-container [ngTemplateOutlet]="orderList" />
            }
            @case ('quotes') {
              <div class="customer-desktop">
                <p>سوابق درخواست‌های استعلام قیمت و پیش‌فاکتورها</p>
                <ng-container [ngTemplateOutlet]="inquiryList" />
                @if (orders().length) {
                  <h2 class="customer-subtitle">پیش‌فاکتور سفارش‌ها</h2>
                  <ng-container [ngTemplateOutlet]="orderList" />
                }
              </div>
              <div class="customer-mobile">
                <p class="customer-caption">مشاهده و دانلود فایل‌های دریافتی</p>
                @if (loading() || quotedCount()) {
                  <ng-container [ngTemplateOutlet]="inquiryList" [ngTemplateOutletContext]="{ quoted: true }" />
                } @else {
                  <section class="customer-mobile-card customer-mobile-empty"><b>هنوز پیش‌فاکتوری دریافت نکرده‌اید</b><p>پس از آماده شدن، فایل PDF در این قسمت قرار می‌گیرد.</p><span>بدون نیاز به پرداخت</span></section>
                }
              </div>
            }
            @case ('requests') {
              <p class="customer-caption">سوابق درخواست‌های استعلام قیمت</p>
              @if (loading() || inquiries().length) {
                <ng-container [ngTemplateOutlet]="inquiryList" />
              } @else {
                <section class="customer-mobile-card customer-mobile-empty"><b>هنوز درخواستی ثبت نشده است</b><p>درخواست‌های جدید شما در این بخش نمایش داده می‌شوند.</p></section>
              }
              <a class="customer-primary customer-mobile-action" routerLink="/account" [queryParams]="{ view: 'request' }">ثبت درخواست جدید</a>
              <p class="customer-caption">وضعیت‌ها: در انتظار بررسی، در حال استعلام، آماده</p>
            }
            @case ('notifications') {
              <p class="customer-caption">آخرین اطلاع‌رسانی‌های درخواست‌ها</p>
              @if (loading()) {
                <p class="customer-panel" role="status">در حال بارگیری اعلان‌ها…</p>
              } @else if (notifications().length) {
                <div class="customer-mobile-links">
                  @for (inquiry of notifications(); track inquiry._id) {
                    <a routerLink="/account" [queryParams]="{ view: inquiry.proforma ? 'quotes' : 'requests' }">
                      {{ inquiry.category }} · {{ statusLabel[inquiry.status] | t }} <app-icon name="chevron" />
                    </a>
                  }
                </div>
              } @else {
                <section class="customer-mobile-card customer-mobile-empty"><b>اعلان جدیدی ندارید</b><p>اطلاع‌رسانی وضعیت درخواست‌ها اینجا نمایش داده می‌شود.</p></section>
              }
            }
            @case ('profile') {
              <div class="customer-mobile">
                <p class="customer-caption">مشاهده و ویرایش مشخصات</p>
                @if (!editingProfile()) {
                  <dl class="customer-mobile-identity">
                    <dt>نام و نام خانوادگی</dt><dd>{{ auth.user()?.name || '—' }}</dd>
                    <dt>شماره موبایل</dt><dd>{{ auth.user()?.phone || '—' }}</dd>
                    <dt>نام شرکت (اختیاری)</dt><dd>{{ auth.user()?.company || '—' }}</dd>
                    <dt>شهر</dt><dd>{{ city() || '—' }}</dd>
                  </dl>
                }
                <button class="customer-primary customer-mobile-action" type="button" (click)="toggleProfile()">{{ editingProfile() ? 'بازگشت به اطلاعات حساب' : 'ویرایش اطلاعات' }}</button>
              </div>
              <div [class.customer-desktop]="!editingProfile()">
              <p class="customer-desktop">مشاهده و ویرایش مشخصات حساب</p>
              <div class="customer-profile-tabs" aria-label="بخش‌های حساب کاربری">
                @for (tab of profileTabs; track tab.key) {
                  <button class="customer-secondary" type="button" [attr.aria-pressed]="profileTab() === tab.key" (click)="profileTab.set(tab.key)">{{ tab.label }}</button>
                }
              </div>
              @if (profileTab() === 'security') {
                <ng-container [ngTemplateOutlet]="profileForms" [ngTemplateOutletContext]="{ $implicit: 'security' }" />
              } @else {
                @if (profileTab() === 'identity') {
                  <ng-container [ngTemplateOutlet]="profileForms" [ngTemplateOutletContext]="{ $implicit: 'identity' }" />
                }
                <app-account-preferences [section]="profileTab() === 'addresses' ? 'addresses' : profileTab() === 'channels' ? 'channels' : 'identity'" />
              }
              </div>
              @if (editingProfile()) {
                <button class="customer-mobile customer-secondary" type="button" (click)="logout()">خروج از حساب</button>
              }
            }
            @case ('support') {
              <section class="customer-panel customer-desktop">
                <h2>پشتیبانی و ارتباط با ما</h2>
                <p>از صفحهٔ تماس، راه ارتباطی خود را انتخاب کنید یا از گفت‌وگوی پشتیبانی استفاده کنید.</p>
                <a class="customer-primary" routerLink="/contact">راه‌های ارتباط با ما</a>
              </section>
              <div class="customer-mobile">
                <p class="customer-caption">راه‌های ارتباط با کارشناسان پایپکس</p>
                <div class="customer-mobile-links">
                  @for (channel of supportChannels(); track channel.label) {
                    @if (channel.url) {
                      <a [href]="channel.url">{{ channel.label }}<app-icon name="chevron" /></a>
                    } @else {
                      <span>{{ channel.label }}</span>
                    }
                  }
                  <a routerLink="/contact" fragment="contact-message">فرم تماس<app-icon name="chevron" /></a>
                </div>
              </div>
            }
            @default {
              <div class="customer-mobile">
                <p class="customer-caption">درخواست‌ها و پیش‌فاکتورهای خود را مدیریت کنید</p>
                <div class="customer-mobile-stats">
                  <a class="customer-mobile-card" routerLink="/account" [queryParams]="{ view: 'requests' }"><b>{{ inquiries().length | faNum }}</b><span>درخواست‌های من</span></a>
                  <a class="customer-mobile-card" routerLink="/account" [queryParams]="{ view: 'quotes' }"><b>{{ quotedCount() | faNum }}</b><span>پیش‌فاکتورها</span></a>
                </div>
                <a class="customer-primary customer-mobile-action" routerLink="/account" [queryParams]="{ view: 'request' }"><b>ثبت درخواست پیش‌فاکتور جدید</b><small>ارسال لیست کالا برای دریافت قیمت</small></a>
                <h2 class="customer-mobile-access">دسترسی‌های سریع من</h2>
                <nav class="customer-mobile-links" aria-label="دسترسی سریع">
                  @for (item of mobileTabs.slice(1).concat(notificationsTab); track item.view) {
                    <a routerLink="/account" [queryParams]="{ view: item.view }">{{ item.title }}<app-icon name="chevron" /></a>
                  }
                </nav>
              </div>
              <div class="customer-desktop customer-desktop-dashboard">
              <p>خوش آمدید، وضعیت درخواست‌ها و سفارش‌های شما در یک نگاه</p>
              <div class="customer-stats">
                <a class="customer-panel" routerLink="/account" [queryParams]="{ view: 'orders' }"><b>{{ orders().length | faNum }}</b><span>سفارش‌های من</span></a>
                <a class="customer-panel" routerLink="/account" [queryParams]="{ view: 'quotes' }"><b>{{ quotedCount() | faNum }}</b><span>پیش‌فاکتور دریافت‌شده</span></a>
                <a class="customer-panel" routerLink="/account" [queryParams]="{ view: 'requests' }"><b>{{ openCount() | faNum }}</b><span>در حال بررسی</span></a>
                <a class="customer-panel" routerLink="/account" [queryParams]="{ view: 'requests' }"><b>{{ inquiries().length | faNum }}</b><span>کل درخواست‌ها</span></a>
              </div>
              <section class="customer-panel customer-recent-table">
                <h2>آخرین درخواست‌های استعلام</h2>
                <table>
                  <thead><tr><th>شماره درخواست</th><th>تاریخ</th><th>نوع کالا</th><th>فایل</th><th>وضعیت</th></tr></thead>
                  <tbody>
                    @for (inquiry of visibleInquiries(); track inquiry._id) {
                      <tr><td>#{{ inquiry._id.slice(-6).toUpperCase() }}</td><td>{{ inquiry.createdAt | faDate }}</td><td>{{ inquiry.category }}</td><td>{{ inquiry.attachment?.name || '—' }}</td><td>{{ statusLabel[inquiry.status] | t }}</td></tr>
                    } @empty {
                      <tr><td colspan="5">{{ loading() ? 'در حال بارگیری درخواست‌ها…' : 'هنوز درخواستی ثبت نشده است.' }}</td></tr>
                    }
                  </tbody>
                </table>
              </section>
              <section class="customer-panel customer-desktop-steps">
                <h2>مراحل خرید از پایپکس</h2>
                <ol>
                  @for (step of purchaseSteps; track step; let index = $index) {
                    <li><span>{{ (index + 1) | faNum }}</span>{{ step }}</li>
                  }
                </ol>
              </section>
              </div>
            }
          }
        </div>
        <footer class="customer-mobile-copyright"><div dir="ltr">© PIPEOX {{ copyrightYear }}</div><div>تمام حقوق محفوظ است.</div></footer>
        <nav class="customer-mobile-tabs" aria-label="پنل مشتریان">
          @for (item of mobileTabs; track item.view) {
            <a routerLink="/account" [queryParams]="item.view === 'dashboard' ? {} : { view: item.view }"
              [attr.aria-current]="current().view === item.view ? 'page' : null"><app-icon [name]="item.icon" />{{ item.label }}</a>
          }
        </nav>
      </div>
    } @else {
    <app-page-hero [heading]="'acc.mine' | t" [eyebrow]="'eb.account' | t" [crumbs]="[{ label: 'nav.home' | t, url: '/' }, { label: 'acc.mine' | t, url: '/account' }]" />
    <section class="section section-tight">
      <div class="wrap account-grid">
        <div class="account-main">
          @if (welcome) { <p class="notice notice-ok">{{ 'acc.welcome' | t }}</p> }
          @if (orders().length) {
            <h2 class="sub-title">{{ 'acc.orders' | t }}</h2>
            <ol class="inq-list order-list">
              @for (o of orders(); track o._id) {
                <li class="inq" [class]="'o-' + o.status">
                  <a class="order-link" [routerLink]="('/account/orders/' + o._id) | link">
                    <div class="inq-top">
                      <span class="inq-id">#{{ o.number | faNum }}</span>
                      <span class="inq-status">{{ stKey(o.status) | t }}</span>
                    </div>
                    <b>{{ (o.total ?? o.subtotal) | toman }}</b>
                    <small>{{ o.createdAt | faDate }} · {{ 'acc.itemsCount' | t: { n: (o.count | faNum) } }} · {{ 'acc.details2' | t }} ←</small>
                  </a>
                </li>
              }
            </ol>
          }
          <div class="account-head">
            <h2 class="sub-title">{{ 'acc.requests' | t }}</h2>
            <a class="pill pill-orange" [routerLink]="'/contact' | link"><app-icon name="plus" /><span>{{ 'acc.newRequest' | t }}</span></a>
          </div>

          @if (loading()) {
            <div class="skeleton-list"><i></i><i></i><i></i></div>
          } @else if (!inquiries().length) {
            <div class="empty-card">
              <b>{{ 'acc.noRequests' | t }}</b>
              <p>{{ 'acc.noRequestsText' | t }}</p>
            </div>
          } @else {
            <ol class="inq-list">
              @for (q of inquiries(); track q._id) {
                <li class="inq" [class]="'s-' + q.status">
                  <div class="inq-top">
                    <span class="inq-id">#{{ q._id.slice(-6).toUpperCase() }}</span>
                    <span class="inq-status">{{ statusLabel[q.status] | t }}</span>
                  </div>
                  <b>{{ q.category || ('acc.request' | t) }}</b>
                  @if (q.details) { <p class="pre-line">{{ q.details.length > 300 ? q.details.slice(0, 300) + '…' : q.details }}</p> }
                  <small>{{ q.createdAt | faDate }}@if (q.attachment) { · {{ q.attachment.name }} }</small>
                </li>
              }
            </ol>
          }
        </div>

        <ng-container [ngTemplateOutlet]="profileForms" />
      </div>
    </section>
    }

    <ng-template #profileForms let-section>
        <div class="account-side">
          @if (section !== 'security') {
          <form class="side-card account-card" (ngSubmit)="saveProfile()" novalidate>
            <b>{{ 'acc.details' | t }}</b>
            <p class="account-email" dir="ltr">{{ auth.user()?.email }}</p>
            @if (profileMsg(); as m) { <p class="notice" [class]="m.ok ? 'notice notice-ok' : 'notice notice-error'">{{ m.text }}</p> }
            <label class="field"><app-icon name="user" /><input name="name" [(ngModel)]="profile.name" [placeholder]="'quote.name' | t" [attr.aria-label]="'quote.name' | t" maxlength="100" required></label>
            <label class="field"><app-icon name="phone" /><input type="tel" name="phone" [(ngModel)]="profile.phone" [placeholder]="'quote.phone' | t" [attr.aria-label]="'quote.phone' | t" maxlength="30" required></label>
            <label class="field"><app-icon name="list" /><input name="company" [(ngModel)]="profile.company" [placeholder]="'acc.companyShort' | t" [attr.aria-label]="'acc.companyShort' | t" maxlength="150"></label>
            <button class="btn btn-block" type="submit" [disabled]="busy()"><span>{{ 'acc.save' | t }}</span></button>
          </form>
          }
          @if (section !== 'identity') {
          <form class="side-card account-card" (ngSubmit)="changePassword()" novalidate>
            <b>{{ 'acc.changePassword' | t }}</b>
            @if (passwordMsg(); as m) { <p class="notice" [class]="m.ok ? 'notice notice-ok' : 'notice notice-error'">{{ m.text }}</p> }
            <label class="field"><app-icon name="lock" /><input #pwCur type="password" name="current" [(ngModel)]="pw.current" [placeholder]="'acc.currentPassword' | t" [attr.aria-label]="'acc.currentPassword' | t" autocomplete="current-password" required><app-pw-toggle [for]="pwCur" /></label>
            <label class="field"><app-icon name="lock" /><input #pwNew type="password" name="password" [(ngModel)]="pw.password" [placeholder]="'acc.newPassword8' | t" [attr.aria-label]="'acc.newPassword8' | t" autocomplete="new-password" minlength="8" required><app-pw-toggle [for]="pwNew" /></label>
            <button class="btn btn-block btn-ghost" type="submit" [disabled]="busy()"><span>{{ 'acc.changeBtn' | t }}</span></button>
            <small class="muted-note">{{ 'acc.otherDevices' | t }}</small>
          </form>

          <button type="button" class="link-more logout-btn" (click)="logout()"><app-icon name="logout" />{{ 'acc.logout' | t }}</button>
          }
        </div>
    </ng-template>
    <ng-template #orderList>
      @if (loading()) { <p class="customer-panel" role="status">در حال بارگیری سفارش‌ها…</p> }
      @else {
        <section class="customer-panel">
          <div class="customer-filters">
            <label>جست‌وجوی سفارش <input type="search" [ngModel]="orderSearch()" (ngModelChange)="orderSearch.set($event)" placeholder="شماره سفارش"></label>
            <label>وضعیت <select [ngModel]="orderStatus()" (ngModelChange)="orderStatus.set($event)">
              <option value="">همه وضعیت‌ها</option>
              @for (status of orderStatuses(); track status) { <option [value]="status">{{ stKey(status) | t }}</option> }
            </select></label>
          </div>
          <ul class="customer-items">
            @for (order of filteredOrders(); track order._id) {
              <li><a [routerLink]="['/account/orders', order._id]">
                <span><b>سفارش {{ order.number | faNum }}</b><small>{{ order.createdAt | faDate }}</small></span>
                <span>{{ stKey(order.status) | t }}</span><span>{{ (order.total ?? order.subtotal) | toman }}</span>
                <app-icon name="chevron" />
              </a></li>
            } @empty { <li class="customer-empty">{{ orders().length ? 'سفارشی مطابق فیلترها پیدا نشد.' : 'هنوز سفارشی ثبت نشده است.' }}</li> }
          </ul>
        </section>
      }
    </ng-template>
    <ng-template #inquiryList let-quoted="quoted">
      @if (loading()) { <p class="customer-panel" role="status">در حال بارگیری درخواست‌ها…</p> }
      @else {
        <section class="customer-panel">
          @if (current().view === 'quotes' && !quoted) {
            <div class="customer-filters">
              <label>جست‌وجوی استعلام <input type="search" [ngModel]="inquirySearch()" (ngModelChange)="inquirySearch.set($event)" placeholder="گروه محصول، متن یا شناسه"></label>
              <label>وضعیت <select [ngModel]="inquiryStatus()" (ngModelChange)="inquiryStatus.set($event)">
                <option value="">همه وضعیت‌ها</option>
                @for (status of inquiryStatuses; track status) { <option [value]="status">{{ statusLabel[status] | t }}</option> }
              </select></label>
            </div>
          }
          <ul class="customer-items">
            @for (inquiry of quoted ? quotedInquiries() : visibleInquiries(); track inquiry._id) {
              <li><details>
                <summary><span><b>{{ inquiry.category || ('acc.request' | t) }}</b><small>#{{ inquiry._id.slice(-6).toUpperCase() }} · {{ inquiry.createdAt | faDate }}</small></span>
                  <span>{{ statusLabel[inquiry.status] | t }}</span><app-icon name="chevron" /></summary>
                <p class="pre-line">{{ inquiry.details }}</p>
                @if (inquiry.attachment) { <p><app-icon name="clip" /> {{ inquiry.attachment.name }}</p> }
                @for (file of inquiry.additionalAttachments ?? []; track $index) { <p><app-icon name="clip" /> {{ file.name }}</p> }
                @if (inquiry.proforma; as file) {
                  <div class="customer-proforma"><strong>{{ file.name }}</strong>
                    <a class="customer-secondary" [href]="'/api/account/inquiries/' + inquiry._id + '/proforma'" target="_blank" rel="noopener">مشاهدهٔ پیش‌فاکتور</a>
                    <a class="customer-secondary" [href]="'/api/account/inquiries/' + inquiry._id + '/proforma?download=1'">دانلود پیش‌فاکتور</a>
                  </div>
                }
              </details></li>
            } @empty { <li class="customer-empty">{{ inquiries().length ? 'درخواستی مطابق فیلترها پیدا نشد.' : 'هنوز درخواستی ثبت نشده است.' }}</li> }
          </ul>
        </section>
      }
    </ng-template>
  `,
})
export class DashboardPage {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly site = inject(SiteStore);
  protected readonly i18n = inject(I18n);
  readonly view = input<string>();
  protected readonly views = CUSTOMER_VIEWS;
  protected readonly current = computed(() => CUSTOMER_VIEWS.find((item) => item.view === this.view()) ?? CUSTOMER_VIEWS[0]);
  protected readonly mobileTabs = [
    { view: 'dashboard', title: 'پنل کاربری من', label: 'داشبورد', icon: 'grid' },
    { view: 'requests', title: 'درخواست‌های من', label: 'درخواست‌ها', icon: 'list' },
    { view: 'quotes', title: 'پیش‌فاکتورهای دریافتی', label: 'پیش‌فاکتورها', icon: 'doc' },
    { view: 'support', title: 'پشتیبانی و ارتباط با ما', label: 'پشتیبانی', icon: 'headset' },
    { view: 'profile', title: 'اطلاعات حساب کاربری', label: 'حساب من', icon: 'user' },
  ];
  protected readonly notificationsTab = { view: 'notifications', title: 'اعلان‌ها', label: 'اعلان‌ها', icon: 'inbox' };
  protected readonly mobileHeading = computed(() => this.mobileTabs.find((item) => item.view === this.current().view)?.title ?? this.current().title);
  protected readonly copyrightYear = new Date().getFullYear();
  protected readonly editingProfile = signal(false);
  protected readonly city = signal('');
  protected readonly supportChannels = computed(() => {
    const contact = this.site.settings().contact;
    const whatsapp = contact.whatsapp.replace(/[^\d]/g, '').replace(/^0/, '98');
    return [
      { label: 'واتساپ', url: whatsapp ? 'https://wa.me/' + whatsapp : '' },
      { label: 'تلگرام', url: contact.telegram || '' },
      { label: 'ایمیل', url: 'mailto:' + (contact.email || 'Pipeox.info@gmail.com') },
      { label: 'اینستاگرام', url: '' },
    ];
  });
  protected readonly menuOpen = signal(false);
  protected readonly profileTabs = [
    { key: 'identity', label: 'اطلاعات حساب' }, { key: 'addresses', label: 'آدرس‌ها' },
    { key: 'channels', label: 'روش‌های دریافت پیام' }, { key: 'security', label: 'امنیت حساب' },
  ] as const;
  protected readonly profileTab = signal<(typeof this.profileTabs)[number]['key']>('identity');
  protected readonly requestSent = signal(false);
  protected readonly loadingError = signal(false);
  protected readonly inquirySearch = signal('');
  protected readonly inquiryStatus = signal('');
  protected readonly orderSearch = signal('');
  protected readonly orderStatus = signal('');

  protected readonly statusLabel = CUSTOMER_STATUS;
  protected readonly welcome = !!this.router.currentNavigation()?.extras.state?.['welcome'];
  protected readonly inquiries = signal<MyInquiry[]>([]);
  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly quotedInquiries = computed(() => this.inquiries().filter((item) => !!item.proforma));
  protected readonly quotedCount = computed(() => this.quotedInquiries().length);
  protected readonly openCount = computed(() => this.inquiries().filter((item) => item.status === 'new' || item.status === 'contacted').length);
  protected readonly purchaseSteps = ['ثبت درخواست', 'بررسی و استعلام', 'دریافت پیش‌فاکتور', 'تأیید سفارش', 'پرداخت و ارسال'];
  protected readonly notifications = computed(() => this.inquiries().filter((item) => item.status !== 'new' || !!item.proforma));
  protected readonly inquiryStatuses = Object.keys(CUSTOMER_STATUS) as InquiryStatus[];
  protected readonly orderStatuses = computed(() => [...new Set(this.orders().map((item) => item.status))]);
  protected readonly filteredOrders = computed(() => {
    const search = toAsciiDigits(this.orderSearch().trim());
    const status = this.orderStatus();
    return this.orders().filter((item) => (!status || item.status === status) && String(item.number).includes(search));
  });
  protected readonly visibleInquiries = computed(() => {
    if (this.current().view === 'dashboard') return this.inquiries().slice(0, 5);
    const search = this.inquirySearch().trim().toLowerCase();
    const status = this.inquiryStatus();
    return this.inquiries().filter((item) => (!status || item.status === status) && [item._id, item.category, item.details]
      .some((value) => value.toLowerCase().includes(search)));
  });
  protected stKey = (s: string) => `order.st.${s}` as MessageKey;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly profileMsg = signal<{ ok: boolean; text: string } | null>(null);
  protected readonly passwordMsg = signal<{ ok: boolean; text: string } | null>(null);

  protected profile = { name: '', phone: '', company: '' };
  protected pw = { current: '', password: '' };

  constructor() {
    inject(SeoService).set({ title: this.i18n.t('acc.mine'), path: '/account', noindex: true });
    const u = this.auth.user();
    if (u) this.profile = { name: u.name, phone: u.phone, company: u.company };
    void this.loadCity();
    this.load();
  }

  protected async load() {
    this.loading.set(true);
    this.loadingError.set(false);
    try {
      const [inquiries, orders] = await Promise.allSettled([this.api.get<MyInquiry[]>('/api/account/inquiries'), this.api.myOrders()]);
      if (inquiries.status === 'fulfilled') this.inquiries.set(inquiries.value);
      if (orders.status === 'fulfilled') this.orders.set(orders.value);
      this.loadingError.set(inquiries.status === 'rejected' || orders.status === 'rejected');
    } finally {
      this.loading.set(false);
    }
  }

  protected onRequestSent() {
    this.requestSent.set(true);
    void this.load();
    void this.router.navigate(['/account'], { queryParams: { view: 'requests' } });
  }

  protected toggleProfile() {
    this.editingProfile.update((editing) => !editing);
    if (!this.editingProfile()) void this.loadCity();
  }

  private async loadCity() {
    const preferences = await this.api.customerPreferences().catch(() => null);
    this.city.set(preferences?.addresses[0]?.city ?? '');
  }

  async saveProfile() {
    this.busy.set(true);
    try {
      const r = await this.api.patch<{ user: Account }>('/api/account/profile', this.profile);
      this.auth.set(r.user);
      this.profileMsg.set({ ok: true, text: this.i18n.t('acc.saved') });
    } catch (e) {
      this.profileMsg.set({ ok: false, text: (e as ApiError).message });
    } finally {
      this.busy.set(false);
    }
  }

  async changePassword() {
    this.busy.set(true);
    try {
      await this.api.post('/api/account/password', this.pw);
      this.pw = { current: '', password: '' };
      this.passwordMsg.set({ ok: true, text: this.i18n.t('acc.changed') });
    } catch (e) {
      this.passwordMsg.set({ ok: false, text: (e as ApiError).message });
    } finally {
      this.busy.set(false);
    }
  }

  async logout() {
    const id = this.auth.user()?.id;
    await this.auth.logout();
    if (id) { try { sessionStorage.removeItem('pipeox:request-draft:' + id); } catch { /* Browser storage is optional. */ } }
    await this.router.navigateByUrl(this.i18n.link('/'));
  }
}
