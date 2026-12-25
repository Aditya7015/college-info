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
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { CoursesService } from './courses.service.js';

class CreateCourseDto {
  @IsOptional() @IsString() platformId?: string | null;
  @IsString() slug!: string;
  @IsString() title!: string;
  @IsString() subtitle!: string;
  @IsInt() @Min(0) priceInr!: number;
  @IsInt() @Min(0) originalPriceInr!: number;
  @IsOptional() @IsString() badge?: string | null;
  @IsString() featuresJson!: string;
  @IsOptional() @IsString() thumbnailStyle?: string;
  @IsOptional() @IsString() previewVideoUrl?: string | null;
  @IsOptional() @IsBoolean() isFeatured?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

class UpdateCourseDto {
  @IsOptional() @IsString() platformId?: string | null;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() subtitle?: string;
  @IsOptional() @IsInt() @Min(0) priceInr?: number;
  @IsOptional() @IsInt() @Min(0) originalPriceInr?: number;
  @IsOptional() @IsString() badge?: string | null;
  @IsOptional() @IsString() featuresJson?: string;
  @IsOptional() @IsString() thumbnailStyle?: string;
  @IsOptional() @IsString() previewVideoUrl?: string | null;
  @IsOptional() @IsBoolean() isFeatured?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  findPublic() {
    return this.coursesService.findPublic();
  }

  @UseGuards(AdminGuard)
  @Get('admin/all')
  findAllAdmin() {
    return this.coursesService.findAllAdmin();
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.coursesService.findBySlug(slug);
  }

  @UseGuards(AdminGuard)
  @Post()
  create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  @UseGuards(AdminGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCourseDto) {
    return this.coursesService.update(id, dto);
  }

  @UseGuards(AdminGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.coursesService.remove(id);
  }
}
