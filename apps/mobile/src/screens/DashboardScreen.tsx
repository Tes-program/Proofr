import type { Merchant, RevenueSummary } from '@proofr/shared-types';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { ApiError } from '../api/client';
import { getMerchant } from '../api/merchants';
import { generateReport, getRevenueSummary } from '../api/reports';
import { EmptyState } from '../components/EmptyState';
import { ErrorView } from '../components/ErrorView';
import { LoadingView } from '../components/LoadingView';
import { useAuth } from '../context/AuthContext';
import { formatNaira, trendBarHeight } from '../utils/format';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; merchant: Merchant; revenueSummary: RevenueSummary };

export function DashboardScreen() {
  const { state, logout } = useAuth();
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const token = state.status === 'signedIn' ? state.token : null;
  const merchantId = state.status === 'signedIn' ? state.merchantId : null;

  const load = useCallback(async (): Promise<void> => {
    if (!token || !merchantId) return;
    setLoadState({ status: 'loading' });
    try {
      const [merchant, revenueSummary] = await Promise.all([
        getMerchant(merchantId, token),
        getRevenueSummary(merchantId, token),
      ]);
      setLoadState({ status: 'loaded', merchant, revenueSummary });
    } catch (err) {
      setLoadState({
        status: 'error',
        message: err instanceof ApiError ? err.message : 'Something went wrong. Please try again.',
      });
    }
  }, [token, merchantId]);

  useEffect(() => {
    void load();
  }, [load]);

  const onShareReport = async (): Promise<void> => {
    if (!token || !merchantId) return;
    setSharing(true);
    setShareError(null);
    try {
      const report = await generateReport(merchantId, token);
      await Share.share({
        message: `Here's my PROOFR revenue report: ${report.shareableUrl}`,
        url: report.shareableUrl,
      });
    } catch (err) {
      setShareError(
        err instanceof ApiError ? err.message : 'Could not generate a report. Please try again.',
      );
    } finally {
      setSharing(false);
    }
  };

  if (loadState.status === 'loading') {
    return <LoadingView />;
  }

  if (loadState.status === 'error') {
    return <ErrorView message={loadState.message} onRetry={load} />;
  }

  const { merchant, revenueSummary } = loadState;
  const hasTransactions = revenueSummary.transactionCount > 0;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
    >
      <Text style={styles.businessName} testID="dashboard-business-name">
        {merchant.businessName}
      </Text>
      <Text style={styles.kycStatus}>KYC status: {merchant.kycStatus}</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Reserved account</Text>
        {merchant.monnifyReservedAccounts.length === 0 ? (
          <EmptyState
            title="No reserved account yet"
            message="Submit your BVN or NIN during registration to get a collection account."
          />
        ) : (
          merchant.monnifyReservedAccounts.map((account) => (
            <View key={account.accountNumber} style={styles.accountRow}>
              <Text style={styles.accountNumber}>{account.accountNumber}</Text>
              <Text style={styles.accountMeta}>
                {account.bankName} - {account.accountName}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Revenue summary (last 90 days)</Text>
        {!hasTransactions ? (
          <EmptyState
            title="No transactions yet"
            message="Once payments start coming into your reserved account, your revenue summary will show up here."
          />
        ) : (
          <>
            <Row label="Gross inflow" value={formatNaira(revenueSummary.grossInflow)} />
            <Row label="Verified revenue" value={formatNaira(revenueSummary.verifiedRevenue)} />
            <Row label="Flagged amount" value={formatNaira(revenueSummary.flaggedAmount)} />
            <Row label="Transactions" value={String(revenueSummary.transactionCount)} />
            <View style={styles.confidenceBadge} testID="confidence-score">
              <Text style={styles.confidenceText}>
                Confidence score: {revenueSummary.revenueConfidenceScore}/100
              </Text>
            </View>
            {revenueSummary.dailyTrend.length > 0 ? (
              <View style={styles.trendContainer} testID="daily-trend">
                {revenueSummary.dailyTrend.map((point) => (
                  <View key={point.date.toISOString()} style={styles.trendBarWrapper}>
                    <View
                      style={[
                        styles.trendBar,
                        { height: trendBarHeight(point.grossInflow, revenueSummary.dailyTrend) },
                      ]}
                    />
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </View>

      {shareError ? (
        <Text style={styles.error} testID="share-error">
          {shareError}
        </Text>
      ) : null}
      <Pressable
        testID="share-report-button"
        style={[styles.button, sharing && styles.buttonDisabled]}
        disabled={sharing}
        onPress={onShareReport}
      >
        <Text style={styles.buttonText}>
          {sharing ? 'Generating...' : 'Generate & share report'}
        </Text>
      </Pressable>

      <Pressable testID="logout-button" onPress={logout}>
        <Text style={styles.link}>Log out</Text>
      </Pressable>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24 },
  businessName: { fontSize: 22, fontWeight: '700' },
  kycStatus: { fontSize: 14, color: '#666', marginBottom: 16 },
  card: { backgroundColor: '#F5F7FA', borderRadius: 12, padding: 16, marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  accountRow: { marginBottom: 8 },
  accountNumber: { fontSize: 18, fontWeight: '700', letterSpacing: 1 },
  accountMeta: { fontSize: 13, color: '#666' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  rowLabel: { color: '#444' },
  rowValue: { fontWeight: '600' },
  confidenceBadge: {
    marginTop: 8,
    marginBottom: 12,
    alignSelf: 'flex-start',
    backgroundColor: '#E5EEFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  confidenceText: { color: '#1F6FEB', fontWeight: '700' },
  trendContainer: { flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: 4 },
  trendBarWrapper: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  trendBar: { width: '100%', backgroundColor: '#1F6FEB', borderRadius: 4 },
  error: { color: '#B00020', marginBottom: 12 },
  button: {
    backgroundColor: '#1F6FEB',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: 'white', fontWeight: '700' },
  link: { color: '#1F6FEB', textAlign: 'center' },
});
