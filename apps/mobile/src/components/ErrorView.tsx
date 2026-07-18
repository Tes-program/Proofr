import { Pressable, StyleSheet, Text, View } from 'react-native';

interface ErrorViewProps {
  message: string;
  onRetry?: () => void;
}

/** The one place a screen shows an error — callers pass a mapped, user-safe message, never a raw error/stack. */
export function ErrorView({ message, onRetry }: ErrorViewProps) {
  return (
    <View style={styles.container} testID="error-view">
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} style={styles.button} testID="error-retry-button">
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  message: { fontSize: 16, textAlign: 'center', marginBottom: 16, color: '#B00020' },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#1F6FEB',
    borderRadius: 8,
  },
  buttonText: { color: 'white', fontWeight: '600' },
});
