import * as bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import {
  MerchantEntity,
  MerchantSchema,
} from '../merchants/schemas/merchant.schema';
import {
  TransactionEntity,
  TransactionSchema,
} from '../transactions/schemas/transaction.schema';

const DEMO_PASSWORD = 'demo-password-123';
const DAY_MS = 24 * 60 * 60 * 1000;

interface DemoMerchantSeed {
  businessName: string;
  ownerFullName: string;
  email: string;
  phone: string;
  kycStatus: 'PENDING' | 'SUBMITTED';
  monnifyAccountReference: string | null;
  monnifyReservedAccounts: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  }[];
}

/**
 * Seeds 3 demo merchants with a realistic transaction history — including
 * one flagged transaction — so the live demo never depends on triggering
 * real sandbox transfers on stage. Safe to re-run: clears prior demo data
 * first.
 */
export async function seedDatabase(mongoUri: string): Promise<void> {
  await mongoose.connect(mongoUri);

  const MerchantModel = mongoose.model(MerchantEntity.name, MerchantSchema);
  const TransactionModel = mongoose.model(
    TransactionEntity.name,
    TransactionSchema,
  );

  await MerchantModel.deleteMany({});
  await TransactionModel.deleteMany({});

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const merchantSeeds: DemoMerchantSeed[] = [
    {
      businessName: 'Amaka Foods',
      ownerFullName: 'Amaka Obi',
      email: 'amaka@demo.proofr.app',
      phone: '+2348012340001',
      kycStatus: 'SUBMITTED',
      monnifyAccountReference: 'PROOFR-DEMO-AMAKA',
      monnifyReservedAccounts: [
        {
          bankName: 'Wema Bank',
          accountNumber: '9010000001',
          accountName: 'Amaka Foods',
        },
      ],
    },
    {
      businessName: 'Chuka Electronics',
      ownerFullName: 'Chuka Nwosu',
      email: 'chuka@demo.proofr.app',
      phone: '+2348012340002',
      kycStatus: 'SUBMITTED',
      monnifyAccountReference: 'PROOFR-DEMO-CHUKA',
      monnifyReservedAccounts: [
        {
          bankName: 'Sterling Bank',
          accountNumber: '9010000002',
          accountName: 'Chuka Electronics',
        },
      ],
    },
    {
      businessName: 'Bisi Fabrics',
      ownerFullName: 'Bisi Adeyemi',
      email: 'bisi@demo.proofr.app',
      phone: '+2348012340003',
      kycStatus: 'PENDING',
      monnifyAccountReference: null,
      monnifyReservedAccounts: [],
    },
  ];

  const created = await MerchantModel.insertMany(
    merchantSeeds.map((seed) => ({ ...seed, passwordHash })),
  );
  const amaka = created[0];
  const chuka = created[1];
  if (!amaka || !chuka) {
    throw new Error('Expected at least 2 demo merchants to be created.');
  }

  const now = Date.now();

  const amakaTransactions = [
    ...Array.from({ length: 8 }, (_, i) => ({
      merchantId: amaka._id,
      monnifyTransactionReference: `MNFY-DEMO-AMAKA-${i}`,
      accountReference: 'PROOFR-DEMO-AMAKA',
      amount: 8000 + i * 1500,
      paymentSourceAccountNumber: `012345670${i}`,
      paymentSourceAccountName: `Customer ${i + 1}`,
      paymentSourceBankName: 'GTBank',
      paidOn: new Date(now - (10 - i) * DAY_MS),
      verified: true,
      fraudFlags: [],
      rawPayload: { demo: true },
    })),
    {
      // A self-funding flag for the demo fraud queue: payer account matches
      // the merchant's own reserved account.
      merchantId: amaka._id,
      monnifyTransactionReference: 'MNFY-DEMO-AMAKA-FLAGGED',
      accountReference: 'PROOFR-DEMO-AMAKA',
      amount: 50000,
      paymentSourceAccountNumber: '9010000001',
      paymentSourceAccountName: 'Amaka Foods',
      paymentSourceBankName: 'Wema Bank',
      paidOn: new Date(now - 1 * DAY_MS),
      verified: false,
      fraudFlags: ['SELF_FUNDING'],
      rawPayload: { demo: true },
    },
  ];

  const chukaTransactions = Array.from({ length: 5 }, (_, i) => ({
    merchantId: chuka._id,
    monnifyTransactionReference: `MNFY-DEMO-CHUKA-${i}`,
    accountReference: 'PROOFR-DEMO-CHUKA',
    amount: 20000 + i * 3000,
    paymentSourceAccountNumber: `055550${i}0${i}`,
    paymentSourceAccountName: `Buyer ${i + 1}`,
    paymentSourceBankName: 'Zenith Bank',
    paidOn: new Date(now - (5 - i) * DAY_MS),
    verified: true,
    fraudFlags: [],
    rawPayload: { demo: true },
  }));

  await TransactionModel.insertMany([
    ...amakaTransactions,
    ...chukaTransactions,
  ]);

  console.log(
    `Seeded ${created.length} merchants and`,
    amakaTransactions.length + chukaTransactions.length,
    'transactions.',
  );
  console.log(`Demo login password for every merchant: ${DEMO_PASSWORD}`);
  merchantSeeds.forEach((m) => console.log(`  - ${m.email}`));
}

if (require.main === module) {
  const uri = process.env['MONGODB_URI'];
  if (!uri) {
    console.error(
      'MONGODB_URI is not set — copy apps/api/.env.example to apps/api/.env first.',
    );
    process.exit(1);
  }

  seedDatabase(uri)
    .then(() => mongoose.disconnect())
    .then(() => {
      console.log('Done.');
      process.exit(0);
    })
    .catch((error: unknown) => {
      console.error('Seed failed:', error);
      process.exit(1);
    });
}
