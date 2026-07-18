// transformIgnorePatterns is deliberately left to the jest-expo preset's own
// default — it's tuned to the exact RN/Expo package set for this SDK version,
// and a hand-written pattern here previously broke on @react-native/js-polyfills.
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['@react-native-async-storage/async-storage/jest/async-storage-mock'],
  // jest-expo's per-file transform cost is heavy; running all suites together
  // can push an individual async test past the 5s default under load even
  // though it resolves in under 2s in isolation.
  testTimeout: 15000,
};
