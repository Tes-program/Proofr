import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import { DuplicateMerchantEmailException } from '../common/exceptions/domain-exceptions';
import { MonnifyService } from '../monnify/monnify.service';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import { MerchantsService } from './merchants.service';
import { MerchantEntity, MerchantSchema } from './schemas/merchant.schema';

describe('MerchantsService', () => {
  const mongoContext = new MongoMemoryTestContext();
  let service: MerchantsService;
  let connection: Connection;
  let monnifyService: { reserveAccount: jest.Mock };

  const registrationInput = {
    businessName: 'Amaka Foods',
    ownerFullName: 'Amaka Obi',
    email: 'Amaka@Example.com',
    phone: '+2348012345678',
    password: 'supersecret123',
  };

  beforeAll(async () => {
    const uri = await mongoContext.start();
    monnifyService = { reserveAccount: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri),
        MongooseModule.forFeature([
          { name: MerchantEntity.name, schema: MerchantSchema },
        ]),
      ],
      providers: [
        MerchantsService,
        { provide: MonnifyService, useValue: monnifyService },
      ],
    }).compile();

    service = moduleRef.get(MerchantsService);
    connection = moduleRef.get<Connection>(getConnectionToken());
  });

  afterEach(async () => {
    await connection.dropDatabase();
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await connection.close();
    await mongoContext.stop();
  });

  describe('register', () => {
    it('registers a merchant without bvn/nin as PENDING and never calls Monnify', async () => {
      const merchant = await service.register(registrationInput);

      expect(merchant.kycStatus).toBe('PENDING');
      expect(merchant.email).toBe('amaka@example.com');
      expect(merchant.monnifyReservedAccounts).toEqual([]);
      expect(monnifyService.reserveAccount).not.toHaveBeenCalled();
    });

    it('reserves an account and sets kycStatus to SUBMITTED when bvn is supplied', async () => {
      monnifyService.reserveAccount.mockResolvedValue({
        accountReference: 'PROOFR-abc',
        accounts: [
          {
            bankCode: '035',
            bankName: 'Wema Bank',
            accountNumber: '1234567890',
            accountName: 'Amaka Foods',
          },
        ],
        status: 'ACTIVE',
      });

      const merchant = await service.register({
        ...registrationInput,
        bvn: '12345678901',
      });

      expect(merchant.kycStatus).toBe('SUBMITTED');
      expect(merchant.monnifyAccountReference).toBe('PROOFR-abc');
      expect(merchant.monnifyReservedAccounts).toEqual([
        {
          bankName: 'Wema Bank',
          accountNumber: '1234567890',
          accountName: 'Amaka Foods',
        },
      ]);
      // never marked VERIFIED — no live verification call is made, by design.
      expect(merchant.kycStatus).not.toBe('VERIFIED');
    });

    it('rejects a duplicate email registration and never calls Monnify on the second attempt', async () => {
      await service.register(registrationInput);

      await expect(
        service.register({ ...registrationInput, bvn: '12345678901' }),
      ).rejects.toBeInstanceOf(DuplicateMerchantEmailException);
      expect(monnifyService.reserveAccount).not.toHaveBeenCalled();
    });

    it('treats email comparison as case-insensitive for duplicate detection', async () => {
      await service.register(registrationInput);

      await expect(
        service.register({ ...registrationInput, email: 'AMAKA@EXAMPLE.COM' }),
      ).rejects.toBeInstanceOf(DuplicateMerchantEmailException);
    });
  });

  describe('findById', () => {
    it('returns the merchant for a valid id', async () => {
      const created = await service.register(registrationInput);
      const found = await service.findById(created.id);
      expect(found.email).toBe('amaka@example.com');
    });

    it('throws for an id that does not exist', async () => {
      await expect(
        service.findById('507f1f77bcf86cd799439011'),
      ).rejects.toThrow();
    });
  });

  describe('list', () => {
    it('paginates merchants and reports an accurate total/hasMore', async () => {
      for (let i = 0; i < 3; i += 1) {
        await service.register({
          ...registrationInput,
          email: `merchant${i}@example.com`,
        });
      }

      const page1 = await service.list({ page: 1, limit: 2 });
      expect(page1.items).toHaveLength(2);
      expect(page1.total).toBe(3);
      expect(page1.hasMore).toBe(true);

      const page2 = await service.list({ page: 2, limit: 2 });
      expect(page2.items).toHaveLength(1);
      expect(page2.hasMore).toBe(false);
    });
  });
});
