import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { PlatformsService } from './platforms.service.js';

class CreatePlatformDto {
  @IsString() slug!: string;
  @IsString() name!: string;
  @IsString() shortTag!: string;
  @IsString() badgeText!: string;
  @IsString() description!: string;
  @IsString() eligibility!: string;
  @IsOptional() @IsString() timelineJson?: string;
  @IsOptional() @IsString() accentColor?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

class UpdatePlatformDto {
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() shortTag?: string;
  @IsOptional() @IsString() badgeText?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() eligibility?: string;
  @IsOptional() @IsString() timelineJson?: string;
  @IsOptional() @IsString() accentColor?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

@Controller('platforms')
export class PlatformsController {
  constructor(private readonly platformsService: PlatformsService) {}

  @Get()
  findPublic() {
    return this.platformsService.findPublic();
  }

  @UseGuards(AdminGuard)
  @Get('admin/all')
  findAllAdmin() {
    return this.platformsService.findAllAdmin();
  }

  @UseGuards(AdminGuard)
  @Post()
  create(@Body() dto: CreatePlatformDto) {
    return this.platformsService.create(dto);
  }

  @UseGuards(AdminGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePlatformDto) {
    return this.platformsService.update(id, dto);
  }

  @UseGuards(AdminGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.platformsService.remove(id);
  }
}
