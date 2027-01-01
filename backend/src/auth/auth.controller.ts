import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AdminGuard } from './admin.guard.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

class LoginDto {
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(120)
  password!: string;
}

class SendOtpDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsString()
  @MinLength(7)
  @MaxLength(25)
  phone!: string;
}

class RegisterDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsString()
  @MinLength(7)
  @MaxLength(25)
  phone!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(120)
  password!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(6)
  otp!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  examRank?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  targetCounseling?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  homeState?: string;
}

class UpdateStudentProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  examRank?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  targetCounseling?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  homeState?: string;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  phone?: string;
}

class ForgotPasswordDto {
  @IsEmail()
  @MaxLength(120)
  email!: string;
}

class ResetPasswordDto {
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(6)
  otp!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(120)
  newPassword!: string;
}

class AdminVerifyOtpDto {
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(6)
  otp!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('admin/send-otp')
  adminSendOtp(@Body() dto: LoginDto) {
    return this.authService.adminSendLoginOtp(dto.email, dto.password);
  }

  @Post('admin/verify-otp')
  adminVerifyOtp(@Body() dto: AdminVerifyOtpDto) {
    return this.authService.adminVerifyLoginOtp(dto.email, dto.otp);
  }

  @Post('send-otp')
  sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendSignupOtp(dto);
  }

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.registerStudent(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.sendForgotPasswordOtp(dto.email);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @UseGuards(AdminGuard)
  @Get('me')
  me(@Req() req: { user: unknown }) {
    return { user: req.user };
  }

  @UseGuards(JwtAuthGuard)
  @Get('student/me')
  studentMe(@Req() req: { user: { sub: string } }) {
    return this.authService.getProfile(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('student/me')
  updateStudentMe(
    @Req() req: { user: { sub: string } },
    @Body() dto: UpdateStudentProfileDto,
  ) {
    return this.authService.updateProfile(req.user.sub, dto);
  }

  @UseGuards(AdminGuard)
  @Get('students')
  listStudents() {
    return this.authService.listStudentsAdmin();
  }
}
