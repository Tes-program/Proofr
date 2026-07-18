import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  // rawBody is required to verify the Monnify webhook signature against the
  // exact bytes received, before any JSON parsing happens.
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Open CORS for the hackathon timeline — every consumer (mobile, web) is
  // ours and there's no cookie-based session to protect. Tighten to an
  // explicit origin allow-list before any non-demo deployment.
  app.enableCors({ origin: true });

  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('PORT');
  await app.listen(port);
  Logger.log(`PROOFR API listening on port ${port}`, 'Bootstrap');
}

bootstrap().catch((error: unknown) => {
  Logger.error(
    'Failed to bootstrap PROOFR API',
    error instanceof Error ? error.stack : String(error),
  );
  process.exit(1);
});
