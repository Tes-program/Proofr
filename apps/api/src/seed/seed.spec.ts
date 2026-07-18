import mongoose from 'mongoose';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import { seedDatabase } from './seed';

describe('seedDatabase', () => {
  const mongoContext = new MongoMemoryTestContext();

  afterEach(async () => {
    await mongoose.disconnect();
    await mongoContext.stop();
  });

  it('seeds 3 demo merchants and their transactions, including one flagged transaction', async () => {
    const uri = await mongoContext.start();
    await seedDatabase(uri);

    const merchantCount = await mongoose.connection
      .collection('merchants')
      .countDocuments();
    expect(merchantCount).toBe(3);

    const transactionCount = await mongoose.connection
      .collection('transactions')
      .countDocuments();
    expect(transactionCount).toBe(14); // 8 + 1 flagged for Amaka, 5 for Chuka

    const flagged = await mongoose.connection
      .collection('transactions')
      .findOne({ monnifyTransactionReference: 'MNFY-DEMO-AMAKA-FLAGGED' });
    expect(flagged).not.toBeNull();
    expect(flagged?.['fraudFlags']).toContain('SELF_FUNDING');
  });

  it('is safe to re-run — clears prior demo data instead of accumulating duplicates', async () => {
    const uri = await mongoContext.start();
    await seedDatabase(uri);
    await seedDatabase(uri);

    const merchantCount = await mongoose.connection
      .collection('merchants')
      .countDocuments();
    expect(merchantCount).toBe(3);
  });
});
