import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import * as crypto from 'node:crypto';
import { AdminGuard } from '../auth/admin.guard.js';
import { EnrollmentsService } from './enrollments.service.js';

class CreateEnrollmentDto {
  @IsString() @MinLength(2) @MaxLength(120) studentName!: string;
  @IsEmail() @MaxLength(120) email!: string;
  @IsString() @MinLength(7) @MaxLength(25) phone!: string;
  @IsOptional() @IsString() @MaxLength(40) examRank?: string;
  @IsOptional() @IsString() @MaxLength(40) category?: string;
  @IsString() @MaxLength(80) courseId!: string;
  @IsOptional() @IsString() @MaxLength(60) utrNumber?: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

class VerifyRazorpayDto {
  @IsString() @MaxLength(80) razorpay_order_id!: string;
  @IsString() @MaxLength(80) razorpay_payment_id!: string;
  @IsString() @MaxLength(200) razorpay_signature!: string;
}

class SubmitUtrDto {
  @IsString() @MinLength(6) @MaxLength(50) utrNumber!: string;
}

class UpdateEnrollmentStatusDto {
  @IsIn(['PENDING', 'VERIFIED', 'REJECTED'])
  paymentStatus!: string;
}

class UpiWebhookDto {
  @IsString() utrNumber!: string;
  @IsIn(['VERIFIED', 'FAILED']) status!: 'VERIFIED' | 'FAILED';
}

@Controller('enrollments')
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get('payment-config')
  getPaymentConfig() {
    return this.enrollmentsService.getPaymentConfig();
  }

  @Post()
  create(@Body() dto: CreateEnrollmentDto) {
    return this.enrollmentsService.create(dto);
  }

  @Post(':id/razorpay/verify')
  verifyRazorpay(@Param('id') id: string, @Body() dto: VerifyRazorpayDto) {
    return this.enrollmentsService.verifyRazorpayPayment(id, dto);
  }

  @Post('webhook/razorpay')
  handleRazorpayWebhook(
    @Headers('x-razorpay-signature') signature: string | undefined,
    @Req() req: { rawBody?: Buffer },
    @Body() body: any,
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(body);
    return this.enrollmentsService.handleRazorpayWebhook(signature, raw, body);
  }

  @Patch(':id/utr')
  submitUtr(@Param('id') id: string, @Body() dto: SubmitUtrDto) {
    return this.enrollmentsService.submitUtr(id, dto.utrNumber);
  }

  @Get('status/:id')
  getStatus(@Param('id') id: string) {
    return this.enrollmentsService.getStatus(id);
  }

  @Post('webhook/upi')
  handleWebhook(
    @Headers('x-upi-secret') secret: string | undefined,
    @Body() dto: UpiWebhookDto,
  ) {
    const expected = process.env.UPI_WEBHOOK_SECRET?.trim();
    if (!expected || !secret) {
      throw new UnauthorizedException('Invalid webhook secret');
    }
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(secret, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid webhook secret');
    }
    return this.enrollmentsService.handleUpiWebhook(dto.utrNumber, dto.status);
  }

  @UseGuards(AdminGuard)
  @Get()
  findAllAdmin() {
    return this.enrollmentsService.findAllAdmin();
  }

  @UseGuards(AdminGuard)
  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateEnrollmentStatusDto) {
    return this.enrollmentsService.updateStatus(id, dto.paymentStatus);
  }
}
