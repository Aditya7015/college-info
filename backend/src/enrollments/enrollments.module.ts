import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module.js';
import { WhatsappModule } from '../whatsapp/whatsapp.module.js';
import { EnrollmentsController } from './enrollments.controller.js';
import { EnrollmentsService } from './enrollments.service.js';

@Module({
  imports: [WhatsappModule, EmailModule],
  controllers: [EnrollmentsController],
  providers: [EnrollmentsService],
})
export class EnrollmentsModule {}
