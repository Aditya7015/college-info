import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { ChatProfileInput, ChatService, ChatTurn } from './chat.service.js';

class ChatProfileDto implements ChatProfileInput {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2000000)
  rank?: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  homeState?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  counseling?: string;
}

class SendChatDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message!: string;

  @IsOptional()
  @IsArray()
  history?: ChatTurn[];

  @IsOptional()
  @ValidateNested()
  @Type(() => ChatProfileDto)
  profile?: ChatProfileDto;
}

class PredictorInsightsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2000000)
  rank!: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  homeState?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  counseling?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  round?: number;
}

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('status')
  getStatus() {
    return this.chatService.getStatus();
  }

  @UseGuards(AdminGuard)
  @Get('diagnose')
  diagnose() {
    return this.chatService.diagnose();
  }

  @Post()
  sendMessage(@Body() dto: SendChatDto) {
    return this.chatService.reply(dto.message, dto.history ?? [], dto.profile);
  }

  @Post('insights')
  getPredictorInsights(@Body() dto: PredictorInsightsDto) {
    return this.chatService.getPredictorInsights(dto);
  }
}
