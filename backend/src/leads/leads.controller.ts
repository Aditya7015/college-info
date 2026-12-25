import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard.js';
import { LeadsService } from './leads.service.js';

class CreateLeadDto {
  @IsString() name!: string;
  @IsString() phone!: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() examRank?: string;
  @IsString() targetCounseling!: string;
  @IsOptional() @IsString() message?: string;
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
