import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { UserBetsController } from './user-bets.controller';
import { UserBetsService } from './user-bets.service';

@Module({
  imports: [PrismaModule],
  controllers: [UserBetsController],
  providers: [UserBetsService],
})
export class UserBetsModule {}
