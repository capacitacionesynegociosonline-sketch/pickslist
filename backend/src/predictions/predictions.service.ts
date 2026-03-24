import { Injectable } from '@nestjs/common';
import { PredictionResult } from '@prisma/client';
import { CreatePredictionDto } from './dto/create-prediction.dto';
import { UpdatePredictionDto } from './dto/update-prediction.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PredictionsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.prediction.findMany({
      include: { jornada: true },
      orderBy: { id: 'desc' },
    });
  }

  update(id: number, dto: UpdatePredictionDto) {
    return this.prisma.prediction.update({
      where: { id },
      data: dto,
      include: { jornada: true },
    });
  }

  delete(id: number) {
    return this.prisma.prediction.delete({ where: { id } });
  }

  async create(dto: CreatePredictionDto) {
    const jornadaDate = this.toUtcDateOnly(new Date(dto.date));

    const jornada = await this.prisma.jornada.upsert({
      where: { date: jornadaDate },
      create: {
        date: jornadaDate,
        isAvailable: false,
      },
      update: {},
    });

    return this.prisma.prediction.create({
      data: {
        sportType: dto.sportType,
        match: dto.match,
        betType: dto.betType,
        odds: dto.odds,
        stake: dto.stake,
        matchTime: dto.matchTime,
        league: dto.league,
        analysis: dto.analysis,
        betLink: dto.betLink,
        result: dto.result,
        jornadaId: jornada.id,
      },
      include: {
        jornada: true,
      },
    });
  }

  private toUtcDateOnly(date: Date) {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }
}
