import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { CoursesModule } from './courses/courses.module.js';
import { EmailModule } from './email/email.module.js';
import { EnrollmentsModule } from './enrollments/enrollments.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { PlatformsModule } from './platforms/platforms.module.js';
import { PredictorModule } from './predictor/predictor.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { SocialModule } from './social/social.module.js';
import { WhatsappModule } from './whatsapp/whatsapp.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    PlatformsModule,
    PredictorModule,
    CoursesModule,
    EnrollmentsModule,
    LeadsModule,
    SettingsModule,
    SocialModule,
    ChatModule,
    WhatsappModule,
    EmailModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
