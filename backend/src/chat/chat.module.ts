import { Module } from '@nestjs/common';
import { PredictorModule } from '../predictor/predictor.module.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

@Module({
  imports: [PredictorModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
