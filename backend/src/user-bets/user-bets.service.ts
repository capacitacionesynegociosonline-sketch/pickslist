import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertUserBetDto } from './dto/upsert-user-bet.dto';

@Injectable()
export class UserBetsService {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(userId: number, predictionId: number, dto: UpsertUserBetDto) {
    const prediction = await this.prisma.prediction.findUnique({
      where: { id: predictionId },
      select: { id: true },
    });
    if (!prediction) throw new NotFoundException('Predicción no encontrada');

    return this.prisma.userBet.upsert({
      where: { userId_predictionId: { userId, predictionId } },
      create: { userId, predictionId, followed: dto.followed, amount: dto.amount },
      update: { followed: dto.followed, amount: dto.amount },
    });
  }
}
