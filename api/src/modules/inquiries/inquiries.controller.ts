import {
  Body, Controller, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, Req, Res, UnsupportedMediaTypeException, UploadedFile, UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { trusted, Types, type Model } from 'mongoose';
import { existsSync } from 'node:fs';
import { z } from 'zod';
import { sendCsv } from '../../common/utils/csv.js';
import { ATTACHMENT_TYPES, detectType, safeDisplayName, type UploadedFileData } from '../../common/utils/files.js';
import { objectId } from '../../common/utils/text.js';
import { AdminGuard, StaffGuard, CurrentUser, CustomerGuard, OptionalCustomerGuard } from '../auth/guards.js';
import { StorageService } from '../media/storage.service.js';
import { CaptchaService } from '../captcha/captcha.module.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { UserDocument } from '../users/user.schema.js';
import { Inquiry, inquiryInput, type InquiryInput, type InquiryStatus, inquiryUpdate, STATUSES } from './inquiry.schema.js';

const STATUS_FA: Record<string, string> = { new: 'جدید', contacted: 'تماس گرفته شد', quoted: 'پیشنهاد ارسال شد', won: 'منجر به فروش', closed: 'بسته شد' };

@Controller()
export class InquiriesController {
  constructor(
    @InjectModel(Inquiry.name) private readonly inquiries: Model<Inquiry>,
    private readonly storage: StorageService,
    private readonly notify: NotificationsService,
    private readonly captcha: CaptchaService,
  ) {}

  /* ───────── Public: submit ───────── */

  @Throttle({ default: { limit: 5, ttl: 3_600_000 } })
  @UseGuards(OptionalCustomerGuard)
  @UseInterceptors(FileInterceptor('attachment', { limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 10 } }))
  @HttpCode(200)
  @Post('inquiries')
  async create(
    @Body({ schema: inquiryInput }) body: InquiryInput,
    @Req() req: Request,
    @CurrentUser() user?: UserDocument,
    @UploadedFile() file?: UploadedFileData,
  ) {
    return this.saveRequest(body, req, user, file ? [file] : []);
  }

  @Throttle({ default: { limit: 5, ttl: 3_600_000 } })
  @UseGuards(CustomerGuard)
  @UseInterceptors(FilesInterceptor('attachments', 5, { limits: { fileSize: 20 * 1024 * 1024, files: 5, fields: 10 } }))
  @HttpCode(200)
  @Post('account/inquiries')
  async createCustomerRequest(
    @Body({ schema: inquiryInput }) body: InquiryInput,
    @Req() req: Request,
    @CurrentUser() user: UserDocument,
    @UploadedFiles() files: UploadedFileData[],
  ) {
    return this.saveRequest(body, req, user, files ?? []);
  }

  private async saveRequest(body: InquiryInput, req: Request, user: UserDocument | undefined, files: UploadedFileData[]) {
    if (body.website) return { ok: true }; // honeypot: pretend success to bots
    this.captcha.verify(req.body);
    if (files.some((file) => !detectType(file.originalname, file.buffer, ATTACHMENT_TYPES))) {
      throw new UnsupportedMediaTypeException({ message: 'نوع فایل پیوست پذیرفته نمی‌شود.', field: 'attachment' });
    }
    const filesStored = await Promise.all(files.map(async (file) => ({
      stored: (await this.storage.saveAttachment(file)).stored,
      name: safeDisplayName(file.originalname),
      size: file.size,
    })));
    const [mainAttachment, ...additionalAttachments] = filesStored;

    const doc = await this.inquiries.create({
      name: body.name,
      phone: body.phone,
      category: body.category,
      details: body.details,
      page: body.page,
      attachment: mainAttachment ?? null,
      additionalAttachments,
      ip: req.ip ?? '',
      userAgent: (req.get('user-agent') ?? '').slice(0, 300),
      user: user?._id ?? null,
    });

    void this.notify.notifyStaff(
      `استعلام جدید از ${body.name}`,
      [
        `استعلام جدید #${doc.id.slice(-6)}`,
        `نام: ${body.name}`,
        `تلفن: ${body.phone}`,
        body.category && `گروه محصول: ${body.category}`,
        body.details && `توضیحات: ${body.details}`,
        filesStored.length && `پیوست: ${filesStored.map(({ name }) => name).join('، ')}`,
        user && `حساب کاربری: ${user.email}`,
        body.page && `صفحه: ${body.page}`,
      ].filter(Boolean).join('\n'),
    );
    return { ok: true };
  }

  /* ───────── Customer: own inquiries ───────── */

  @UseGuards(CustomerGuard)
  @Get('account/inquiries')
  mine(@CurrentUser() user: UserDocument) {
    return this.inquiries
      .find({ user: user._id })
      .sort({ _id: -1 })
      .select('category details status createdAt attachment.name additionalAttachments.name proforma.name')
      .lean();
  }

  @UseGuards(CustomerGuard)
  @Get('account/inquiries/:id/proforma')
  async customerProforma(
    @Param('id', { schema: objectId }) id: string,
    @CurrentUser() user: UserDocument,
    @Query('download') download: string,
    @Res() res: Response,
  ) {
    const inquiry = await this.inquiries.findOne({ _id: id, user: user._id }).select('proforma').lean();
    this.sendProforma(res, inquiry?.proforma, download === '1');
  }

  /* ───────── Admin ───────── */

  @UseGuards(StaffGuard)
  @Get('admin/inquiries')
  async list(
    @Query('status', { schema: z.enum(STATUSES).optional() }) status?: InquiryStatus,
    @Query('user', { schema: objectId.optional() }) user?: string,
  ) {
    const filter = { ...(status ? { status } : {}), ...(user ? { user } : {}) };
    const [items, counts] = await Promise.all([
      this.inquiries.find(filter).sort({ _id: -1 }).limit(300).populate('user', 'email name').select('-ip -userAgent -attachment.stored -additionalAttachments.stored -proforma.stored').lean(),
      this.inquiries.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ]);
    return { items, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) };
  }

  @UseGuards(StaffGuard)
  @Patch('admin/inquiries/:id')
  async update(@Param('id', { schema: objectId }) id: string, @Body({ schema: inquiryUpdate }) body: z.infer<typeof inquiryUpdate>) {
    if (!(await this.inquiries.findByIdAndUpdate(id, body))) throw new NotFoundException();
    return { ok: true };
  }

  @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 0 } }))
  @Post('admin/inquiries/:id/proforma')
  async issueProforma(@Param('id', { schema: objectId }) id: string, @UploadedFile() file?: UploadedFileData) {
    if (!file || !detectType(file.originalname, file.buffer, { pdf: ATTACHMENT_TYPES.pdf })) {
      throw new UnsupportedMediaTypeException('فایل پیش‌فاکتور باید PDF باشد.');
    }
    if (!(await this.inquiries.exists({ _id: id, user: trusted({ $ne: null }) }))) {
      throw new NotFoundException('درخواست متعلق به یک حساب مشتری پیدا نشد.');
    }
    const { stored } = await this.storage.saveAttachment(file);
    const result = await this.inquiries.collection.updateOne(
      { _id: new Types.ObjectId(id), user: { $ne: null } },
      [{ $set: {
        proforma: { $literal: { stored, name: safeDisplayName(file.originalname), size: file.size } },
        status: { $cond: [{ $in: ['$status', ['new', 'contacted']] }, 'quoted', '$status'] },
        updatedAt: '$$NOW',
      } }],
    );
    if (!result.matchedCount) throw new NotFoundException();
    return { ok: true };
  }

  @UseGuards(StaffGuard)
  @Get('admin/inquiries/:id/proforma')
  async adminProforma(@Param('id', { schema: objectId }) id: string, @Res() res: Response) {
    const inquiry = await this.inquiries.findById(id).select('proforma').lean();
    this.sendProforma(res, inquiry?.proforma, false);
  }

  private sendProforma(res: Response, file: Inquiry['proforma'] | undefined, download: boolean) {
    const full = file && this.storage.attachmentPath(file.stored);
    if (!file || !full || !existsSync(full)) throw new NotFoundException('پیش‌فاکتور پیدا نشد.');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(file.name)}`);
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(full);
  }

  @UseGuards(StaffGuard)
  @Get('admin/inquiries/:id/attachment')
  async attachment(
    @Param('id', { schema: objectId }) id: string,
    @Query('index', { schema: z.coerce.number().int().min(0).max(4).default(0) }) index: number,
    @Res() res: Response,
  ) {
    const inq = await this.inquiries.findById(id).lean();
    const file = index === 0 ? inq?.attachment : inq?.additionalAttachments?.[index - 1];
    const full = file && this.storage.attachmentPath(file.stored);
    if (!file || !full || !existsSync(full)) throw new NotFoundException('فایل پیدا نشد.');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`);
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(full);
  }

  @UseGuards(AdminGuard)
  @Get('admin/inquiries/export.csv')
  async export(@Res() res: Response) {
    const rows = await this.inquiries.find().sort({ _id: -1 }).populate<{ user: { email: string } | null }>('user', 'email').lean();
    sendCsv(res, 'pipeox-inquiries', ['تاریخ', 'نام', 'تلفن', 'ایمیل حساب', 'گروه محصول', 'توضیحات', 'پیوست', 'وضعیت', 'یادداشت', 'صفحه'],
      rows.map((r) => [r.createdAt, r.name, r.phone, r.user?.email ?? '', r.category, r.details, r.attachment?.name ?? '', STATUS_FA[r.status], r.notes, r.page]));
  }
}
