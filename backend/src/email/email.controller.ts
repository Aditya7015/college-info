import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { EmailService } from './email.service.js';

class SendCampaignDto {
  @IsIn(['all', 'leads', 'enrolled', 'custom'])
  audience!: 'all' | 'leads' | 'enrolled' | 'custom';

  @IsString()
  subject!: string;

  @IsString()
  headline!: string;

  @IsString()
  body!: string;

  @IsOptional()
  @IsString()
  ctaText?: string;

  @IsOptional()
  @IsString()
  ctaUrl?: string;

  @IsOptional()
  @IsString()
  customEmails?: string;
}

class TestEmailDto {
  @IsString()
  to!: string;
}

@UseGuards(AdminGuard)
@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Get('stats')
  getStats() {
    return this.emailService.getStats();
  }

  @Post('campaign')
  sendCampaign(@Body() dto: SendCampaignDto) {
    return this.emailService.sendPromotionalCampaign(dto);
  }

  @Post('test')
  sendTest(@Body() dto: TestEmailDto) {
    return this.emailService.sendEmail({
      to: dto.to.trim(),
      subject: 'College Info Email Service Test',
      html: '<p>Your <strong>@collegeinfo.app</strong> transactional &amp; promotional email service is working!</p>',
      text: 'Your @collegeinfo.app transactional & promotional email service is working!',
    });
  }
}
