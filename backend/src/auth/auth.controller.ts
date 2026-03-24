import { Body, Controller, ForbiddenException, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Public registration is disabled.
   * Accounts are created by admins (POST /users) or automatically
   * via the Hotmart webhook (POST /webhooks/hotmart).
   */
  @Post('register')
  register() {
    throw new ForbiddenException(
      'El registro público está deshabilitado. Contacta a un administrador.',
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
