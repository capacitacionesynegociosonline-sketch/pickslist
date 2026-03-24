import { Body, Controller, Param, ParseIntPipe, Put, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { UpsertUserBetDto } from './dto/upsert-user-bet.dto';
import { UserBetsService } from './user-bets.service';

@Controller('user-bets')
@UseGuards(JwtAuthGuard)
export class UserBetsController {
  constructor(private readonly userBetsService: UserBetsService) {}

  @Put(':predictionId')
  upsert(
    @CurrentUser() user: JwtPayload,
    @Param('predictionId', ParseIntPipe) predictionId: number,
    @Body() dto: UpsertUserBetDto,
  ) {
    return this.userBetsService.upsert(user.sub, predictionId, dto);
  }
}
