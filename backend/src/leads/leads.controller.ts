import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { LeadsService } from './leads.service.js';

class CreateLeadDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsString() @MinLength(7) @MaxLength(25) phone!: string;
  @IsOptional() @IsEmail() @MaxLength(120) email?: string;
  @IsOptional() @IsString() @MaxLength(40) examRank?: string;
  @IsString() @MinLength(2) @MaxLength(100) targetCounseling!: string;
  @IsOptional() @IsString() @MaxLength(1000) message?: string;
}

class UpdateLeadStatusDto {
  @IsIn(['NEW', 'CONTACTED', 'CONVERTED'])
  status!: string;
}

@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  create(@Body() dto: CreateLeadDto) {
    return this.leadsService.create(dto);
  }

  @UseGuards(AdminGuard)
  @Get()
  findAllAdmin() {
    return this.leadsService.findAllAdmin();
  }

  @UseGuards(AdminGuard)
  @Patch(':id')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateLeadStatusDto) {
    return this.leadsService.updateStatus(id, dto.status);
  }
}
