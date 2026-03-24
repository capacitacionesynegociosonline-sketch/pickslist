import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { HotmartModule } from './hotmart/hotmart.module';
import { JornadasModule } from './jornadas/jornadas.module';
import { PredictionsModule } from './predictions/predictions.module';
import { PrismaModule } from './prisma/prisma.module';
import { UserBetsModule } from './user-bets/user-bets.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    UsersModule,
    AuthModule,
    JornadasModule,
    PredictionsModule,
    HotmartModule,
    UserBetsModule,
  ],
})
export class AppModule {}
