import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module.js';
import { CacheService } from '../common/cache.service.js';
import { WhatsappController } from './whatsapp.controller.js';
import { WhatsappService } from './whatsapp.service.js';

@Module({
  imports: [ChatModule],
  controllers: [WhatsappController],
  providers: [WhatsappService, CacheService],
  exports: [WhatsappService],
})
export class WhatsappModule {}
