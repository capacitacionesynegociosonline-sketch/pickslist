import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

function normalizeOrigin(value: string): string {
  const unquoted = value.trim().replace(/^['\"]|['\"]$/g, '');

  try {
    return new URL(unquoted).origin;
  } catch {
    return unquoted.replace(/\/$/, '');
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const corsOriginsRaw =
    process.env.CORS_ORIGINS ??
    process.env.CORS_ORIGIN ??
    process.env.FRONTEND_URL ??
    'http://localhost:3001';

  const allowedOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => normalizeOrigin(origin))
    .filter(Boolean);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      // Allow server-to-server and CLI requests that do not send Origin.
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalizedOrigin = normalizeOrigin(origin);
      const isAllowed = allowedOrigins.includes(normalizedOrigin);

      callback(isAllowed ? null : new Error('Not allowed by CORS'), isAllowed);
    },
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
