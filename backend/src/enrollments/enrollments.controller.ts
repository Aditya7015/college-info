import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { IsEmail, IsIn, IsOptional, IsString } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { EnrollmentsService } from './enrollments.service.js';

class CreateEnrollmentDto {
  @IsString() studentName!: string;
  @IsEmail() email!: string;
  @IsString() phone!: string;
  @IsOptional() @IsString() examRank?: string;
  @IsOptional() @IsString() category?: string;
  @IsString() courseId!: string;
  @IsOptional() @IsString() utrNumber?: string;
  @IsOptional() @IsString() notes?: string;
}

class SubmitUtrDto {
  @IsString() utrNumber!: string;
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

  @Post()
  create(@Body() dto: CreateEnrollmentDto) {
    return this.enrollmentsService.create(dto);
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
    const expected =
      process.env.UPI_WEBHOOK_SECRET ?? 'college-info-upi-webhook-secret';
    if (secret !== expected) {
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
