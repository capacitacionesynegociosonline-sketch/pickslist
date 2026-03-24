import { PrismaClient, PredictionResult, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function daysAgo(n: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - n));
}

async function upsertJornada(date: Date, isAvailable: boolean) {
  const j = await prisma.jornada.upsert({
    where: { date },
    update: { isAvailable },
    create: { date, isAvailable },
  });
  await prisma.prediction.deleteMany({ where: { jornadaId: j.id } });
  return j;
}

async function main() {
  // ── Users ──────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('123456', 10);

  await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: { password: passwordHash, role: UserRole.ADMIN },
    create: { email: 'admin@demo.com', password: passwordHash, role: UserRole.ADMIN },
  });

  await prisma.user.upsert({
    where: { email: 'user@demo.com' },
    update: { password: passwordHash, role: UserRole.USER },
    create: { email: 'user@demo.com', password: passwordHash, role: UserRole.USER },
  });

  // ── Today (2 picks pendientes) ──────────────────────────────────────────────
  const today = await upsertJornada(daysAgo(0), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'futbol', league: 'La Liga',
        match: 'Barcelona vs Real Madrid',
        betType: 'Doble oportunidad 1X', odds: 1.55, stake: 4,
        matchTime: '20:00',
        betLink: 'https://example.com/pick/barca-real',
        result: PredictionResult.PENDING, jornadaId: today.id,
      },
      {
        sportType: 'nba', league: 'NBA',
        match: 'Oklahoma City Thunder vs Denver Nuggets',
        betType: 'Over 220.5', odds: 1.87, stake: 5,
        matchTime: '21:30',
        betLink: 'https://example.com/pick/okc-den',
        result: PredictionResult.PENDING, jornadaId: today.id,
      },
    ],
  });

  // ── Day -1 ──────────────────────────────────────────────────────────────────
  const d1 = await upsertJornada(daysAgo(1), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'futbol', league: 'Champions League',
        match: 'Manchester City vs PSG',
        betType: 'Ganador Manchester City', odds: 1.72, stake: 5,
        matchTime: '21:00',
        betLink: 'https://example.com/pick/mci-psg',
        result: PredictionResult.WON, jornadaId: d1.id,
      },
      {
        sportType: 'tenis', league: 'ATP Masters 1000',
        match: 'Alcaraz vs Zverev',
        betType: 'Alcaraz gana en 2 sets', odds: 2.10, stake: 3,
        matchTime: '17:00',
        betLink: 'https://example.com/pick/alcaraz-zverev',
        result: PredictionResult.LOST, jornadaId: d1.id,
      },
      {
        sportType: 'nba', league: 'NBA',
        match: 'Boston Celtics vs Miami Heat',
        betType: 'Handicap Boston -5.5', odds: 1.90, stake: 4,
        matchTime: '19:30',
        betLink: 'https://example.com/pick/bos-mia',
        result: PredictionResult.WON, jornadaId: d1.id,
      },
    ],
  });

  // ── Day -2 ──────────────────────────────────────────────────────────────────
  const d2 = await upsertJornada(daysAgo(2), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'futbol', league: 'Premier League',
        match: 'Arsenal vs Chelsea',
        betType: 'Ambos equipos marcan', odds: 1.75, stake: 5,
        matchTime: '13:30',
        betLink: 'https://example.com/pick/ars-che',
        result: PredictionResult.WON, jornadaId: d2.id,
      },
      {
        sportType: 'futbol', league: 'Serie A',
        match: 'Juventus vs AC Milan',
        betType: 'Más de 2.5 goles', odds: 1.95, stake: 4,
        matchTime: '20:45',
        betLink: 'https://example.com/pick/juv-mil',
        result: PredictionResult.LOST, jornadaId: d2.id,
      },
    ],
  });

  // ── Day -3 ──────────────────────────────────────────────────────────────────
  const d3 = await upsertJornada(daysAgo(3), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'nfl', league: 'NFL',
        match: 'Kansas City Chiefs vs San Francisco 49ers',
        betType: 'Ganador Kansas City', odds: 1.68, stake: 6,
        matchTime: '18:25',
        betLink: 'https://example.com/pick/kc-sf',
        result: PredictionResult.WON, jornadaId: d3.id,
      },
      {
        sportType: 'futbol', league: 'Bundesliga',
        match: 'Bayern München vs Borussia Dortmund',
        betType: 'Ganador Bayern', odds: 1.60, stake: 5,
        matchTime: '18:30',
        betLink: 'https://example.com/pick/bay-bvb',
        // Partido suspendido por mal tiempo → apuesta devuelta
        result: PredictionResult.VOID, jornadaId: d3.id,
      },
      {
        sportType: 'mlb', league: 'MLB',
        match: 'New York Yankees vs Los Angeles Dodgers',
        betType: 'Under 8.5 carreras', odds: 1.88, stake: 3,
        matchTime: '22:10',
        betLink: 'https://example.com/pick/nyy-lad',
        result: PredictionResult.WON, jornadaId: d3.id,
      },
    ],
  });

  // ── Day -5 ──────────────────────────────────────────────────────────────────
  const d5 = await upsertJornada(daysAgo(5), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'futbol', league: 'Ligue 1',
        match: 'Olympique Lyon vs Monaco',
        betType: 'Doble oportunidad X2', odds: 1.80, stake: 4,
        matchTime: '21:00',
        betLink: 'https://example.com/pick/lyon-mon',
        result: PredictionResult.LOST, jornadaId: d5.id,
      },
      {
        sportType: 'ufc', league: 'UFC',
        match: 'Islam Makhachev vs Dustin Poirier',
        betType: 'Makhachev gana por finalización', odds: 2.30, stake: 3,
        matchTime: '23:00',
        betLink: 'https://example.com/pick/makh-poi',
        result: PredictionResult.WON, jornadaId: d5.id,
      },
      {
        sportType: 'tenis', league: 'WTA 1000',
        match: 'Iga Swiatek vs Aryna Sabalenka',
        betType: 'Swiatek gana el set 1', odds: 1.65, stake: 5,
        matchTime: '15:00',
        betLink: 'https://example.com/pick/swi-sab',
        result: PredictionResult.WON, jornadaId: d5.id,
      },
    ],
  });

  // ── Day -7 ──────────────────────────────────────────────────────────────────
  const d7 = await upsertJornada(daysAgo(7), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'futbol', league: 'La Liga',
        match: 'Atlético Madrid vs Sevilla',
        betType: 'Atlético gana a cero', odds: 2.05, stake: 4,
        matchTime: '21:00',
        betLink: 'https://example.com/pick/atl-sev',
        result: PredictionResult.WON, jornadaId: d7.id,
      },
      {
        sportType: 'nba', league: 'NBA',
        match: 'Golden State Warriors vs Phoenix Suns',
        betType: 'Over 230.5', odds: 1.92, stake: 5,
        matchTime: '22:00',
        betLink: 'https://example.com/pick/gsw-phx',
        result: PredictionResult.LOST, jornadaId: d7.id,
      },
      {
        sportType: 'futbol', league: 'Champions League',
        match: 'Real Madrid vs Liverpool',
        betType: 'Más de 2.5 goles', odds: 1.78, stake: 6,
        matchTime: '21:00',
        betLink: 'https://example.com/pick/rma-liv',
        result: PredictionResult.WON, jornadaId: d7.id,
      },
    ],
  });

  // ── Day -10 ─────────────────────────────────────────────────────────────────
  const d10 = await upsertJornada(daysAgo(10), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'hockey', league: 'NHL',
        match: 'Toronto Maple Leafs vs Montreal Canadiens',
        betType: 'Ganador Toronto (puck line)', odds: 1.85, stake: 4,
        matchTime: '19:00',
        betLink: 'https://example.com/pick/tor-mtl',
        // Jugador estrella descalificado, apuesta anulada
        result: PredictionResult.VOID, jornadaId: d10.id,
      },
      {
        sportType: 'futbol', league: 'Premier League',
        match: 'Manchester United vs Tottenham',
        betType: 'Ambos equipos marcan', odds: 1.70, stake: 5,
        matchTime: '16:00',
        betLink: 'https://example.com/pick/mnu-tot',
        result: PredictionResult.WON, jornadaId: d10.id,
      },
      {
        sportType: 'nfl', league: 'NFL',
        match: 'Baltimore Ravens vs Miami Dolphins',
        betType: 'Over 45.5 puntos', odds: 1.95, stake: 4,
        matchTime: '21:25',
        betLink: 'https://example.com/pick/bal-mia',
        result: PredictionResult.LOST, jornadaId: d10.id,
      },
    ],
  });

  // ── Day -14 ─────────────────────────────────────────────────────────────────
  const d14 = await upsertJornada(daysAgo(14), true);
  await prisma.prediction.createMany({
    data: [
      {
        sportType: 'futbol', league: 'Serie A',
        match: 'Inter Milan vs AS Roma',
        betType: 'Ganador Inter', odds: 1.72, stake: 6,
        matchTime: '20:45',
        betLink: 'https://example.com/pick/inter-rom',
        result: PredictionResult.WON, jornadaId: d14.id,
      },
      {
        sportType: 'tenis', league: 'ATP 500',
        match: 'Medvedev vs Rublev',
        betType: 'Más de 22.5 juegos', odds: 1.88, stake: 4,
        matchTime: '13:00',
        betLink: 'https://example.com/pick/med-rub',
        result: PredictionResult.WON, jornadaId: d14.id,
      },
      {
        sportType: 'nba', league: 'NBA',
        match: 'Milwaukee Bucks vs Cleveland Cavaliers',
        betType: 'Handicap Bucks -3.5', odds: 1.90, stake: 3,
        matchTime: '20:00',
        betLink: 'https://example.com/pick/mil-cle',
        result: PredictionResult.LOST, jornadaId: d14.id,
      },
    ],
  });

  console.log('✅ Seed completado');
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
