import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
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

  @Post('voice')
  @UseInterceptors(
    FileInterceptor('audio', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async sendVoiceMessage(
    @UploadedFile()
    file: { buffer: Buffer; mimetype: string; originalname: string } | undefined,
    @Body()
    body: {
      history?: string;
      profile?: string;
      includeAudio?: string;
    },
  ) {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Please record an audio message first.');
    }

    const transcript = await this.chatService.transcribeAudio(
      file.buffer,
      file.mimetype || 'audio/webm',
      file.originalname || 'voice.webm',
    );

    if (!transcript) {
      throw new BadRequestException(
        'Could not hear speech clearly. Please speak a bit closer to the mic.',
      );
    }

    let parsedHistory: ChatTurn[] = [];
    if (body?.history) {
      try {
        const raw = JSON.parse(body.history);
        if (Array.isArray(raw)) {
          parsedHistory = raw.slice(-12);
        }
      } catch {
        parsedHistory = [];
      }
    }

    let parsedProfile: ChatProfileInput | undefined;
    if (body?.profile) {
      try {
        const raw = JSON.parse(body.profile);
        if (raw && typeof raw === 'object') {
          parsedProfile = raw as ChatProfileInput;
        }
      } catch {
        parsedProfile = undefined;
      }
    }

    const result = await this.chatService.reply(
      transcript,
      parsedHistory,
      parsedProfile,
    );

    let audioBase64: string | undefined;
    if (body?.includeAudio !== 'false') {
      const audioBuf = await this.chatService.synthesizeSpeech(result.reply);
      if (audioBuf) {
        audioBase64 = audioBuf.toString('base64');
      }
    }

    return {
      transcript,
      ...result,
      ...(audioBase64
        ? { audioBase64, audioMimeType: 'audio/mpeg' }
        : {}),
    };
  }

  @Post('voice-base64')
  async sendVoiceBase64(
    @Body()
    body: {
      audioBase64?: string;
      mimeType?: string;
      filename?: string;
      history?: ChatTurn[];
      profile?: ChatProfileInput;
      includeAudio?: boolean;
    },
  ) {
    const rawB64 = (body?.audioBase64 ?? '').trim();
    if (!rawB64) {
      throw new BadRequestException('Please record an audio message first.');
    }
    const cleanB64 = rawB64.includes(',') ? rawB64.split(',').pop() ?? '' : rawB64;
    const buffer = Buffer.from(cleanB64, 'base64');
    if (!buffer.length) {
      throw new BadRequestException('Recorded audio was empty.');
    }

    const transcript = await this.chatService.transcribeAudio(
      buffer,
      body?.mimeType || 'audio/m4a',
      body?.filename || 'voice.m4a',
    );

    if (!transcript) {
      throw new BadRequestException(
        'Could not hear speech clearly. Please speak a bit closer to the mic.',
      );
    }

    const result = await this.chatService.reply(
      transcript,
      Array.isArray(body?.history) ? body.history.slice(-12) : [],
      body?.profile,
    );

    let audioBase64: string | undefined;
    if (body?.includeAudio) {
      const audioBuf = await this.chatService.synthesizeSpeech(result.reply);
      if (audioBuf) {
        audioBase64 = audioBuf.toString('base64');
      }
    }

    return {
      transcript,
      ...result,
      ...(audioBase64
        ? { audioBase64, audioMimeType: 'audio/mpeg' }
        : {}),
    };
  }

  @Post('tts')
  async synthesizeSpeech(
    @Body() body: { text?: string; voice?: string },
  ) {
    const text = (body?.text ?? '').trim();
    if (!text) {
      throw new BadRequestException('Text is required for speech synthesis.');
    }
    const audioBuf = await this.chatService.synthesizeSpeech(
      text.slice(0, 1000),
      body?.voice,
    );
    return {
      audioBase64: audioBuf ? audioBuf.toString('base64') : null,
      mimeType: 'audio/mpeg',
    };
  }
}
