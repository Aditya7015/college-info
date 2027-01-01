import { forwardRef, Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { EmailModule } from '../email/email.module.js';
import { WhatsappModule } from '../whatsapp/whatsapp.module.js';
import { AdminGuard } from './admin.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { OtpStoreService } from './otp-store.service.js';

@Global()
@Module({
  imports: [
    forwardRef(() => EmailModule),
    forwardRef(() => WhatsappModule),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'college-info-super-secret-local-jwt-key-2026',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AdminGuard, JwtAuthGuard, OtpStoreService],
  exports: [JwtModule, AdminGuard, JwtAuthGuard],
})
export class AuthModule {}
