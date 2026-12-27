import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { ChatService, ChatTurn } from './chat.service.js';

class SendChatDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message!: string;

  @IsOptional()
  @IsArray()
  history?: ChatTurn[];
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
    return this.chatService.reply(dto.message, dto.history ?? []);
  }
}
