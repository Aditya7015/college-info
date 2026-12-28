import { Body, Controller, Get, Headers, Post, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { WhatsappService } from './whatsapp.service.js';

class WhatsappWebhookDto {
  @IsString()
  @MinLength(6)
  @MaxLength(32)
  phone!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  text!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  pushName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  messageId?: string;
}

class WhatsappTestDto {
  @IsString()
  @MinLength(10)
  @MaxLength(20)
  phone!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message!: string;
}

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Post('webhook')
  handleWebhook(
    @Headers('x-whatsapp-secret') secret: string | undefined,
    @Body() dto: WhatsappWebhookDto,
  ) {
    this.whatsappService.verifyWebhookSecret(secret);
    return this.whatsappService.handleIncomingMessage({
      phone: dto.phone,
      text: dto.text,
      pushName: dto.pushName,
    });
  }

  @UseGuards(AdminGuard)
  @Get('status')
  getStatus() {
    return this.whatsappService.getWorkerStatus();
  }

  @UseGuards(AdminGuard)
  @Post('test')
  sendTest(@Body() dto: WhatsappTestDto) {
    return this.whatsappService.sendText(dto.phone, dto.message);
  }
}
