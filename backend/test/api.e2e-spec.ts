import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { KafkaService } from '../src/infrastructure/kafka/kafka.service';

describe('NexTick HTTP API', () => {
  let app: INestApplication<Server>;
  let server: Server;
  const kafka = { isAvailable: jest.fn(() => true) };
  const database = { isAvailable: () => true, query: jest.fn().mockResolvedValue({ rows: [] }) };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseService)
      .useValue(database)
      .overrideProvider(KafkaService)
      .useValue(kafka)
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('reports a failed dependency and recovers on the next health check', async () => {
    kafka.isAvailable.mockReturnValueOnce(false);
    await request(server).get('/health').expect(503);
    const response = await request(server).get('/health').expect(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      dependencies: { kafka: true, questdb: true },
    });
  });

  it('validates and normalizes the candle query before reading QuestDB', async () => {
    await request(server).get('/candles?symbol=BTCUSDT&limit=2001').expect(400);
    expect(database.query).not.toHaveBeenCalled();
    const response = await request(server).get('/candles?symbol=btcusdt&limit=5').expect(200);
    expect(response.body).toMatchObject({ success: true, symbol: 'BTCUSDT', interval: '1m' });
    expect(database.query).toHaveBeenCalledTimes(1);
  });
});
