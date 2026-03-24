import { Injectable, NotFoundException } from '@nestjs/common';
import { PredictionResult } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JornadasService {
  constructor(private readonly prisma: PrismaService) {}

  async getTodayJornadaWithPredictions(userId: number, dateParam?: string) {
    const today = dateParam
      ? this.toUtcDateOnly(new Date(`${dateParam}T12:00:00Z`))
      : this.toUtcDateOnly(new Date());

    const jornada = await this.prisma.jornada.findUnique({
      where: { date: today },
      include: {
        predictions: {
          orderBy: { id: 'desc' },
          include: { userBets: { where: { userId } } },
        },
      },
    });

    if (!jornada) {
      return { date: today, isAvailable: false, predictions: [] };
    }

    const pendingPredictions = jornada.predictions.filter(
      (p) => p.result === 'PENDING',
    );

    if (pendingPredictions.length === 0) {
      return { date: today, isAvailable: false, predictions: [] };
    }

    return {
      ...jornada,
      isAvailable: true,
      predictions: pendingPredictions.map(({ userBets, ...p }) => ({
        ...p,
        userBet: userBets[0] ?? null,
      })),
    };
  }

  async getHistory(userId: number) {
    const today = this.toUtcDateOnly(new Date());

    const jornadas = await this.prisma.jornada.findMany({
      where: {
        predictions: { some: { result: { not: PredictionResult.PENDING } } },
      },
      include: {
        predictions: {
          orderBy: { id: 'asc' },
          include: { userBets: { where: { userId } } },
        },
      },
      orderBy: { date: 'desc' },
    });

    // Global tipster accumulators
    let totalStake = 0, totalProfit = 0, totalBets = 0, wins = 0, losses = 0, voids = 0;
    // Global personal accumulators
    let pStake = 0, pProfit = 0, pBets = 0, pWins = 0, pLosses = 0, pVoids = 0;

    // Monthly accumulators
    type MonthAcc = {
      totalStake: number; totalProfit: number; totalBets: number; wins: number; losses: number; voids: number;
      pStake: number; pProfit: number; pBets: number; pWins: number; pLosses: number; pVoids: number;
    };
    const monthAccMap = new Map<string, MonthAcc>();
    const monthOrder: string[] = [];

    const jornadasWithStats = jornadas.map((j) => {
      const monthKey = `${j.date.getUTCFullYear()}-${String(j.date.getUTCMonth() + 1).padStart(2, '0')}`;
      if (!monthAccMap.has(monthKey)) {
        monthAccMap.set(monthKey, {
          totalStake: 0, totalProfit: 0, totalBets: 0, wins: 0, losses: 0, voids: 0,
          pStake: 0, pProfit: 0, pBets: 0, pWins: 0, pLosses: 0, pVoids: 0,
        });
        monthOrder.push(monthKey);
      }
      const mAcc = monthAccMap.get(monthKey)!;

      const predictions = j.predictions.map((p) => {
        const stake = Number(p.stake);
        const odds = Number(p.odds);
        let profit: number | null = null;
        let roi: number | null = null;
        const userBet = p.userBets[0] ?? null;
        let personalProfit: number | null = null;
        let personalRoi: number | null = null;

        if (p.result === PredictionResult.WON) {
          profit = stake * (odds - 1);
          roi = (odds - 1) * 100;
        } else if (p.result === PredictionResult.LOST) {
          profit = -stake;
          roi = -100;
        } else if (p.result === PredictionResult.VOID) {
          profit = 0;
          roi = 0;
        }

        // Global & monthly tipster accumulators
        if (p.result !== PredictionResult.PENDING) {
          totalBets++; mAcc.totalBets++;
          totalStake += stake; mAcc.totalStake += stake;
          if (p.result === PredictionResult.WON) { wins++; mAcc.wins++; totalProfit += profit!; mAcc.totalProfit += profit!; }
          else if (p.result === PredictionResult.LOST) { losses++; mAcc.losses++; totalProfit += profit!; mAcc.totalProfit += profit!; }
          else if (p.result === PredictionResult.VOID) { voids++; mAcc.voids++; totalStake -= stake; mAcc.totalStake -= stake; }
        }

        // Global & monthly personal accumulators (only followed bets)
        if (userBet?.followed && p.result !== PredictionResult.PENDING) {
          const amount = Number(userBet.amount);
          if (p.result === PredictionResult.WON) {
            personalProfit = amount * (odds - 1);
            personalRoi = roi;
          } else if (p.result === PredictionResult.LOST) {
            personalProfit = -amount;
            personalRoi = -100;
          } else if (p.result === PredictionResult.VOID) {
            personalProfit = 0;
            personalRoi = 0;
          }
          pBets++; mAcc.pBets++;
          pStake += amount; mAcc.pStake += amount;
          if (p.result === PredictionResult.WON) { pWins++; mAcc.pWins++; pProfit += personalProfit!; mAcc.pProfit += personalProfit!; }
          else if (p.result === PredictionResult.LOST) { pLosses++; mAcc.pLosses++; pProfit += personalProfit!; mAcc.pProfit += personalProfit!; }
          else if (p.result === PredictionResult.VOID) { pVoids++; mAcc.pVoids++; pStake -= amount; mAcc.pStake -= amount; }
        }

        const { userBets, ...pData } = p;
        return { ...pData, userBet, profit, roi, personalProfit, personalRoi };
      });

      const dayStake = predictions
        .filter((p) => p.result !== PredictionResult.PENDING && p.result !== PredictionResult.VOID)
        .reduce((s, p) => s + Number(p.stake), 0);
      const dayProfit = predictions
        .filter((p) => p.profit !== null && p.result !== PredictionResult.VOID)
        .reduce((s, p) => s + (p.profit ?? 0), 0);
      const dayRoi = dayStake > 0 ? (dayProfit / dayStake) * 100 : null;

      const pDayStake = predictions
        .filter((p) => p.userBet?.followed && p.result !== PredictionResult.PENDING && p.result !== PredictionResult.VOID)
        .reduce((s, p) => s + Number(p.userBet!.amount), 0);
      const pDayProfit = predictions
        .filter((p) => p.userBet?.followed && p.personalProfit !== null && p.result !== PredictionResult.VOID)
        .reduce((s, p) => s + (p.personalProfit ?? 0), 0);
      const pDayRoi = pDayStake > 0 ? (pDayProfit / pDayStake) * 100 : null;

      return { ...j, predictions, dayProfit, dayRoi, pDayProfit, pDayRoi, monthKey };
    });

    const globalYield = totalStake > 0 ? (totalProfit / totalStake) * 100 : 0;
    const personalYield = pStake > 0 ? (pProfit / pStake) * 100 : 0;

    const months = monthOrder.map((key) => {
      const acc = monthAccMap.get(key)!;
      const [year, month] = key.split('-').map(Number);
      const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('es-ES', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
      return {
        monthKey: key,
        label,
        jornadas: jornadasWithStats.filter((j) => j.monthKey === key),
        stats: {
          totalBets: acc.totalBets,
          wins: acc.wins,
          losses: acc.losses,
          voids: acc.voids,
          totalProfit: acc.totalProfit,
          globalYield: acc.totalStake > 0 ? (acc.totalProfit / acc.totalStake) * 100 : 0,
        },
        personalStats: {
          totalBets: acc.pBets,
          wins: acc.pWins,
          losses: acc.pLosses,
          voids: acc.pVoids,
          totalProfit: acc.pProfit,
          personalYield: acc.pStake > 0 ? (acc.pProfit / acc.pStake) * 100 : 0,
        },
      };
    });

    // Include today's jornada for personal tracking (today's picks are PENDING but user may have followed them)
    const todayJornada = await this.prisma.jornada.findUnique({
      where: { date: today },
      include: {
        predictions: {
          orderBy: { id: 'asc' },
          include: { userBets: { where: { userId } } },
        },
      },
    });

    let todayTracked: typeof jornadasWithStats[number] | null = null;
    if (todayJornada) {
      const todayPredictions = todayJornada.predictions.map(({ userBets, ...p }) => ({
        ...p,
        userBet: userBets[0] ?? null,
        profit: null as number | null,
        roi: null as number | null,
        personalProfit: null as number | null,
        personalRoi: null as number | null,
      }));
      const followedToday = todayPredictions.filter((p) => p.userBet?.followed);
      if (followedToday.length > 0) {
        todayTracked = {
          ...todayJornada,
          predictions: todayPredictions,
          dayProfit: 0,
          dayRoi: null,
          pDayProfit: 0,
          pDayRoi: null,
          monthKey: `${todayJornada.date.getUTCFullYear()}-${String(todayJornada.date.getUTCMonth() + 1).padStart(2, '0')}`,
        };
      }
    }

    return {
      months,
      todayTracked,
      stats: { totalBets, wins, losses, voids, totalProfit, globalYield },
      personalStats: { totalBets: pBets, wins: pWins, losses: pLosses, voids: pVoids, totalProfit: pProfit, personalYield },
    };
  }

  async setAvailability(jornadaId: number, isAvailable: boolean) {
    const exists = await this.prisma.jornada.findUnique({
      where: { id: jornadaId },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException('Jornada no encontrada');
    }

    return this.prisma.jornada.update({
      where: { id: jornadaId },
      data: { isAvailable },
    });
  }

  private toUtcDateOnly(date: Date) {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }
}
