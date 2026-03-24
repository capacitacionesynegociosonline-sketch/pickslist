import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { UpdateJornadaAvailabilityDto } from './dto/update-jornada-availability.dto';
import { JornadasService } from './jornadas.service';

@Controller('jornadas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class JornadasController {
  constructor(private readonly jornadasService: JornadasService) {}

  @Get('today')
  getToday(
    @CurrentUser() user: JwtPayload,
    @Query('date') date?: string,
  ) {
    return this.jornadasService.getTodayJornadaWithPredictions(user.sub, date);
  }

  @Get('history')
  getHistory(@CurrentUser() user: JwtPayload) {
    return this.jornadasService.getHistory(user.sub);
  }

  @Patch(':id/availability')
  @Roles(UserRole.ADMIN)
  updateAvailability(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateJornadaAvailabilityDto,
  ) {
    return this.jornadasService.setAvailability(id, dto.isAvailable);
  }
}
