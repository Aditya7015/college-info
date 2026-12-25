import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AppService } from './app.service.js';

const PUBLIC_APK_URL =
  process.env.MOBILE_APK_URL ||
  'https://college-info-sepia.vercel.app/college-info.apk';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth() {
    return { status: 'ok', service: 'college-info-api' };
  }

  @Get('app/info')
  getMobileAppInfo() {
    return {
      name: 'College Info',
      version: '1.0.0',
      packageName: 'com.collegeinfo.app',
      platform: 'android',
      sizeBytes: 39181770,
      sizeLabel: '37.4 MB',
      downloadUrl: PUBLIC_APK_URL,
    };
  }

  @Get('app/download')
  downloadMobileApp(@Res() res: Response) {
    return res.redirect(302, PUBLIC_APK_URL);
  }
}
