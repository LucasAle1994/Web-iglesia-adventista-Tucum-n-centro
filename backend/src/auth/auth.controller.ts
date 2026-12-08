import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CurrentUser } from './decorators/current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard, type AuthenticatedRequest } from './guards/jwt-auth.guard';
import { AuthService, type AuthTokens, type SafeUser } from './auth.service';
import { readCookie } from './security/cookie.util';

const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';
const ACCESS_COOKIE_PATH = '/api/v1';
const REFRESH_COOKIE_PATH = '/api/v1/auth';
const ACCESS_MAX_AGE = 15 * 60 * 1000;
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({ summary: 'Inicia una sesión administrativa' })
  @ApiOkResponse({ description: 'Sesión iniciada; tokens enviados en cookies seguras.' })
  @ApiUnauthorizedResponse({ description: 'Credenciales inválidas.' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: SafeUser }> {
    this.assertAllowedOrigin(request);
    const tokens = await this.authService.login(dto.email, dto.password, {
      userAgent: request.headers['user-agent']?.slice(0, 512) ?? null,
      ipAddress: request.ip ?? null,
    });
    this.setSessionCookies(response, tokens);
    return { user: tokens.user };
  }

  @Post('refresh')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({ summary: 'Renueva y rota la sesión' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: SafeUser }> {
    this.assertAllowedOrigin(request);
    const refreshToken = readCookie(request, REFRESH_COOKIE);
    if (!refreshToken) {
      throw new ForbiddenException('No hay una sesión renovable.');
    }

    const tokens = await this.authService.refresh(refreshToken);
    this.setSessionCookies(response, tokens);
    return { user: tokens.user };
  }

  @Post('logout')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoca la sesión actual' })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.assertAllowedOrigin(request);
    await this.authService.logout(readCookie(request, REFRESH_COOKIE));
    this.clearSessionCookies(response);
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth(ACCESS_COOKIE)
  @ApiOperation({ summary: 'Devuelve el usuario autenticado' })
  async me(@CurrentUser() user: AuthenticatedRequest['user']): Promise<{ user: SafeUser }> {
    if (!user) throw new ForbiddenException('Usuario no disponible.');
    return { user: await this.authService.getProfile(user.id) };
  }

  private assertAllowedOrigin(request: Request): void {
    const origin = request.headers.origin;
    const allowedOrigins = this.config
      .getOrThrow<string>('CORS_ORIGIN')
      .split(',')
      .map((value) => value.trim());

    if (!origin || !allowedOrigins.includes(origin)) {
      throw new ForbiddenException('Origen no autorizado.');
    }
  }

  private setSessionCookies(response: Response, tokens: AuthTokens): void {
    const sameSite = this.config.get<'strict' | 'lax' | 'none'>('AUTH_COOKIE_SAME_SITE') ?? 'strict';
    const secure = this.config.get<string>('NODE_ENV') === 'production' || sameSite === 'none';
    response.cookie(ACCESS_COOKIE, tokens.accessToken, {
      httpOnly: true,
      secure,
      sameSite,
      path: ACCESS_COOKIE_PATH,
      maxAge: ACCESS_MAX_AGE,
    });
    response.cookie(REFRESH_COOKIE, tokens.refreshToken, {
      httpOnly: true,
      secure,
      sameSite,
      path: REFRESH_COOKIE_PATH,
      maxAge: REFRESH_MAX_AGE,
    });
  }

  private clearSessionCookies(response: Response): void {
    const sameSite = this.config.get<'strict' | 'lax' | 'none'>('AUTH_COOKIE_SAME_SITE') ?? 'strict';
    const secure = this.config.get<string>('NODE_ENV') === 'production' || sameSite === 'none';
    response.clearCookie(ACCESS_COOKIE, {
      httpOnly: true,
      secure,
      sameSite,
      path: ACCESS_COOKIE_PATH,
    });
    response.clearCookie(REFRESH_COOKIE, {
      httpOnly: true,
      secure,
      sameSite,
      path: REFRESH_COOKIE_PATH,
    });
  }
}
