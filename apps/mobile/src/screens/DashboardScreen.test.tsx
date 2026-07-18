import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ApiError } from '../api/client';
import { getMerchant } from '../api/merchants';
import { getRevenueSummary } from '../api/reports';
import { useAuth } from '../context/AuthContext';
import { DashboardScreen } from './DashboardScreen';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));
jest.mock('../api/merchants', () => ({ getMerchant: jest.fn() }));
jest.mock('../api/reports', () => ({ getRevenueSummary: jest.fn(), generateReport: jest.fn() }));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedGetMerchant = getMerchant as jest.MockedFunction<typeof getMerchant>;
const mockedGetRevenueSummary = getRevenueSummary as jest.MockedFunction<typeof getRevenueSummary>;

const merchant = {
  id: 'merchant-1',
  businessName: 'Amaka Foods',
  ownerFullName: 'Amaka Obi',
  email: 'amaka@example.com',
  phone: '+2348012345678',
  kycStatus: 'SUBMITTED' as const,
  monnifyAccountReference: 'PROOFR-ACC-1',
  monnifyReservedAccounts: [
    { bankName: 'Wema Bank', accountNumber: '1234567890', accountName: 'Amaka Foods' },
  ],
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const revenueSummaryWithData = {
  merchantId: 'merchant-1',
  periodStart: new Date('2025-10-19T00:00:00.000Z'),
  periodEnd: new Date('2026-01-17T00:00:00.000Z'),
  grossInflow: 55000,
  verifiedRevenue: 49000,
  flaggedAmount: 6000,
  transactionCount: 6,
  dailyTrend: [
    { date: new Date('2026-01-01T00:00:00.000Z'), grossInflow: 15000, verifiedRevenue: 10000 },
  ],
  revenueConfidenceScore: 89,
};

const emptyRevenueSummary = {
  ...revenueSummaryWithData,
  grossInflow: 0,
  verifiedRevenue: 0,
  flaggedAmount: 0,
  transactionCount: 0,
  dailyTrend: [],
  revenueConfidenceScore: 80,
};

function mockSignedIn() {
  mockedUseAuth.mockReturnValue({
    state: { status: 'signedIn', token: 'test-token', merchantId: 'merchant-1' },
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
  });
}

describe('DashboardScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows loading, then the merchant and formatted revenue numbers', async () => {
    mockSignedIn();
    mockedGetMerchant.mockResolvedValue(merchant);
    mockedGetRevenueSummary.mockResolvedValue(revenueSummaryWithData);

    const { getByTestId, findByTestId, findByText } = render(<DashboardScreen />);

    expect(getByTestId('loading-view')).toBeTruthy();

    const businessName = await findByTestId('dashboard-business-name');
    expect(businessName.props.children).toBe('Amaka Foods');
    expect(await findByText(/89\/100/)).toBeTruthy();
  });

  it('shows the empty-transactions state when transactionCount is 0, not a blank screen', async () => {
    mockSignedIn();
    mockedGetMerchant.mockResolvedValue(merchant);
    mockedGetRevenueSummary.mockResolvedValue(emptyRevenueSummary);

    const { findByText } = render(<DashboardScreen />);

    await waitFor(async () => {
      expect(await findByText('No transactions yet')).toBeTruthy();
    });
  });

  it('shows a mapped error state with a working retry, never a raw error', async () => {
    mockSignedIn();
    mockedGetMerchant
      .mockRejectedValueOnce(
        new ApiError(500, 'Something went wrong on our end. Please try again shortly.'),
      )
      .mockResolvedValueOnce(merchant);
    mockedGetRevenueSummary.mockResolvedValue(revenueSummaryWithData);

    const { findByTestId } = render(<DashboardScreen />);

    const errorView = await findByTestId('error-view');
    expect(errorView).toBeTruthy();

    fireEvent.press(await findByTestId('error-retry-button'));

    await waitFor(() => expect(mockedGetMerchant).toHaveBeenCalledTimes(2));
  });
});
