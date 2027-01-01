import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EmailQueueService } from './email-queue.service.js';
import { EmailController } from './email.controller.js';
import { EmailService } from './email.service.js';

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [EmailController],
  providers: [EmailService, EmailQueueService],
  exports: [EmailService],
})
export class EmailModule {}
