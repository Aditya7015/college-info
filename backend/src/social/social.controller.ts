import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { SocialService } from './social.service.js';

class CreateHighlightDto {
  @IsIn(['INSTAGRAM', 'LINKEDIN', 'YOUTUBE'])
  platform!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsString()
  url!: string;

  @IsOptional()
  @IsString()
  metricLabel?: string;
}

@Controller('social')
export class SocialController {
  constructor(private readonly socialService: SocialService) {}

  @Get('feed')
  getPublicFeed() {
    return this.socialService.getPublicFeed();
  }

  @UseGuards(AdminGuard)
  @Get('highlights')
  findAllAdmin() {
    return this.socialService.findAllAdmin();
  }

  @UseGuards(AdminGuard)
  @Post('highlights')
  createHighlight(@Body() dto: CreateHighlightDto) {
    return this.socialService.createHighlight(dto);
  }

  @UseGuards(AdminGuard)
  @Delete('highlights/:id')
  removeHighlight(@Param('id') id: string) {
    return this.socialService.removeHighlight(id);
  }
}
