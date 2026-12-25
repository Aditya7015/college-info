import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { SettingsService } from './settings.service.js';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getAll() {
    return this.settingsService.getAllMap();
  }

  @UseGuards(AdminGuard)
  @Get('admin')
  getAdminAll() {
    return this.settingsService.getAdminMap();
  }

  @UseGuards(AdminGuard)
  @Patch()
  updateMany(@Body() body: Record<string, string>) {
    return this.settingsService.updateMany(body);
  }
}
