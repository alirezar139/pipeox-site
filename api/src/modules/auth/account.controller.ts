import { BadRequestException, Body, Controller, Get, HttpCode, Patch, Post, Put, Res, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { hashPassword, verifyPassword } from '../../common/security/password.js';
import { password, phone, requiredText, text } from '../../common/utils/text.js';
import { toAccount, User, type UserDocument } from '../users/user.schema.js';
import { CurrentUser, CustomerGuard } from './guards.js';
import { SessionService } from './session.service.js';

const profileSchema = z.object({ name: requiredText(100, 'لطفاً نام خود را وارد کنید.'), phone, company: text(150).default('') });
const passwordSchema = z.object({ current: z.string().max(200), password });
const customerPreferences = z.object({
  type: z.enum(['personal', 'company']),
  nationalId: text(20),
  economicCode: text(20),
  buyer: text(100),
  companyPhone: text(30),
  channels: z.array(z.enum(['واتساپ', 'تلگرام', 'جیمیل / ایمیل', 'اینستاگرام'])).max(4),
  addresses: z.array(z.object({
    id: z.uuid(),
    label: requiredText(60, 'نام آدرس را وارد کنید.'),
    name: requiredText(100, 'نام تحویل‌گیرنده را وارد کنید.'),
    phone,
    province: requiredText(60, 'استان را وارد کنید.'),
    city: requiredText(60, 'شهر را وارد کنید.'),
    address: requiredText(350, 'نشانی را کامل وارد کنید.'),
    postalCode: text(10),
  })).max(10),
});

/** Logged-in customer: profile and password. (Their inquiries: InquiriesController.) */
@UseGuards(CustomerGuard)
@Controller('account')
export class AccountController {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    private readonly sessions: SessionService,
  ) {}

  @Patch('profile')
  async profile(@CurrentUser() me: UserDocument, @Body({ schema: profileSchema }) body: z.infer<typeof profileSchema>) {
    Object.assign(me, body);
    await me.save();
    return { user: toAccount(me) };
  }

  @Get('preferences')
  preferences(@CurrentUser() me: UserDocument) {
    return me.preferences ?? { type: 'personal', nationalId: '', economicCode: '', buyer: '', companyPhone: '', addresses: [], channels: [] };
  }

  @Put('preferences')
  async savePreferences(@CurrentUser() me: UserDocument, @Body({ schema: customerPreferences }) body: z.infer<typeof customerPreferences>) {
    if (new Set(body.addresses.map(({ id }) => id)).size !== body.addresses.length) {
      throw new BadRequestException('شناسهٔ آدرس‌ها تکراری است.');
    }
    me.preferences = { ...body, channels: [...new Set(body.channels)] };
    await me.save();
    return me.preferences;
  }

  @Throttle({ default: { limit: 10, ttl: 900_000 } })
  @HttpCode(200)
  @Post('password')
  async password(
    @CurrentUser() me: UserDocument,
    @Body({ schema: passwordSchema }) body: z.infer<typeof passwordSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const withHash = await this.users.findById(me._id).select('+passwordHash');
    if (!withHash || !(await verifyPassword(body.current, withHash.passwordHash))) {
      throw new BadRequestException({ message: 'رمز عبور فعلی درست نیست.', field: 'current' });
    }
    withHash.passwordHash = await hashPassword(body.password);
    withHash.tokenVersion += 1; // signs out other devices
    await withHash.save();
    await this.sessions.startCustomer(res, String(withHash._id), withHash.tokenVersion);
    return { ok: true };
  }
}
