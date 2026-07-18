import { ConfigModule } from '@nestjs/config';
import { INestApplication } from '@nestjs/common';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { MerchantsService } from '../merchants/merchants.service';
import { MonnifyService } from '../monnify/monnify.service';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import { AuthModule } from './auth.module';

describe('AuthController (integration)', () => {
  const mongoContext = new MongoMemoryTestContext();
  let app: INestApplication;
  let connection: Connection;

  const registrationBody = {
    businessName: 'Amaka Foods',
    ownerFullName: 'Amaka Obi',
    email: 'amaka@example.com',
    phone: '+2348012345678',
    password: 'supersecret123',
  };

  beforeAll(async () => {
    process.env['JWT_SECRET'] = 'test-jwt-secret';
    process.env['JWT_EXPIRES_IN_SECONDS'] = '3600';

    const uri = await mongoContext.start();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(uri),
        AuthModule,
      ],
    })
      .overrideProvider(MonnifyService)
      .useValue({ reserveAccount: jest.fn() })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
    connection = moduleRef.get<Connection>(getConnectionToken());
  });

  afterEach(async () => {
    await connection.dropDatabase();
  });

  afterAll(async () => {
    await connection.close();
    await app.close();
    await mongoContext.stop();
  });

  it('logs in with correct credentials on the happy path', async () => {
    const merchantsService = app.get(MerchantsService);
    await merchantsService.register(registrationBody);

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: registrationBody.email,
        password: registrationBody.password,
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('accessToken');
    expect(response.body).toHaveProperty('merchantId');
  });

  it('rejects an invalid login payload (missing password) with 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'amaka@example.com' });

    expect(response.status).toBe(400);
  });

  it('rejects a login with the wrong password with 401', async () => {
    const merchantsService = app.get(MerchantsService);
    await merchantsService.register(registrationBody);

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: registrationBody.email, password: 'wrong-password' });

    expect(response.status).toBe(401);
  });
});
