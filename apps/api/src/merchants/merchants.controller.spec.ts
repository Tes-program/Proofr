import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { MonnifyService } from '../monnify/monnify.service';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import { MerchantsModule } from './merchants.module';

describe('MerchantsController (integration)', () => {
  const mongoContext = new MongoMemoryTestContext();
  let app: INestApplication;
  let jwtService: JwtService;
  let connection: Connection;

  beforeAll(async () => {
    process.env['JWT_SECRET'] = 'test-jwt-secret';
    process.env['JWT_EXPIRES_IN_SECONDS'] = '3600';
    process.env['ADMIN_API_KEY'] = 'test-admin-key';

    const uri = await mongoContext.start();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(uri),
        MerchantsModule,
      ],
    })
      .overrideProvider(MonnifyService)
      .useValue({ reserveAccount: jest.fn() })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
    jwtService = moduleRef.get(JwtService);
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

  const validBody = {
    businessName: 'Amaka Foods',
    ownerFullName: 'Amaka Obi',
    email: 'amaka@example.com',
    phone: '+2348012345678',
    password: 'supersecret123',
  };

  describe('POST /merchants/register', () => {
    it('registers a merchant on the happy path', async () => {
      const response = await request(app.getHttpServer())
        .post('/merchants/register')
        .send(validBody);

      expect(response.status).toBe(201);
      expect(response.body.email).toBe('amaka@example.com');
      expect(response.body.passwordHash).toBeUndefined();
      expect(response.body.bvn).toBeUndefined();
    });

    it('rejects an invalid payload (bad email) with 400', async () => {
      const response = await request(app.getHttpServer())
        .post('/merchants/register')
        .send({ ...validBody, email: 'not-an-email' });

      expect(response.status).toBe(400);
    });

    it('rejects a duplicate email with 409, not a raw Mongo error', async () => {
      await request(app.getHttpServer())
        .post('/merchants/register')
        .send(validBody);
      const response = await request(app.getHttpServer())
        .post('/merchants/register')
        .send(validBody);

      expect(response.status).toBe(409);
      expect(response.body.message).not.toMatch(/E11000/);
    });
  });

  describe('GET /merchants/:id', () => {
    it('returns 200 when the JWT subject matches the requested id', async () => {
      const registerResponse = await request(app.getHttpServer())
        .post('/merchants/register')
        .send(validBody);
      const merchantId = registerResponse.body.id as string;
      const token = await jwtService.signAsync({ sub: merchantId });

      const response = await request(app.getHttpServer())
        .get(`/merchants/${merchantId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(merchantId);
    });

    it('returns 403 when the JWT subject does not match the requested id', async () => {
      const registerResponse = await request(app.getHttpServer())
        .post('/merchants/register')
        .send(validBody);
      const merchantId = registerResponse.body.id as string;
      const token = await jwtService.signAsync({ sub: 'someone-else' });

      const response = await request(app.getHttpServer())
        .get(`/merchants/${merchantId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(403);
    });

    it('returns 401 with no token at all', async () => {
      const response = await request(app.getHttpServer()).get(
        '/merchants/507f1f77bcf86cd799439011',
      );
      expect(response.status).toBe(401);
    });
  });

  describe('GET /merchants (admin)', () => {
    it('returns 200 with a valid admin key', async () => {
      const response = await request(app.getHttpServer())
        .get('/merchants')
        .set('x-admin-key', 'test-admin-key');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('items');
    });

    it('returns 401 without an admin key', async () => {
      const response = await request(app.getHttpServer()).get('/merchants');
      expect(response.status).toBe(401);
    });
  });
});
