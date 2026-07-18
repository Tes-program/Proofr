import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MerchantRegistrationInputSchema } from '@proofr/shared-types';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AuthStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<AuthStackParamList, 'Registration'>;

interface FormState {
  businessName: string;
  ownerFullName: string;
  email: string;
  phone: string;
  password: string;
  bvn: string;
  nin: string;
}

const INITIAL_FORM: FormState = {
  businessName: '',
  ownerFullName: '',
  email: '',
  phone: '',
  password: '',
  bvn: '',
  nin: '',
};

export function RegistrationScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof FormState) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const onSubmit = async (): Promise<void> => {
    setError(null);

    const parsed = MerchantRegistrationInputSchema.safeParse({
      businessName: form.businessName.trim(),
      ownerFullName: form.ownerFullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      ...(form.bvn.trim() ? { bvn: form.bvn.trim() } : {}),
      ...(form.nin.trim() ? { nin: form.nin.trim() } : {}),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the information you entered.');
      return;
    }

    setSubmitting(true);
    try {
      await register(parsed.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Field
        label="Business name"
        value={form.businessName}
        onChangeText={update('businessName')}
        testID="reg-business-name"
      />
      <Field
        label="Owner full name"
        value={form.ownerFullName}
        onChangeText={update('ownerFullName')}
        testID="reg-owner-name"
      />
      <Field
        label="Email"
        value={form.email}
        onChangeText={update('email')}
        keyboardType="email-address"
        autoCapitalize="none"
        testID="reg-email"
      />
      <Field
        label="Phone"
        value={form.phone}
        onChangeText={update('phone')}
        keyboardType="phone-pad"
        testID="reg-phone"
      />
      <Field
        label="Password"
        value={form.password}
        onChangeText={update('password')}
        secureTextEntry
        testID="reg-password"
      />
      <Field
        label="BVN (optional)"
        value={form.bvn}
        onChangeText={update('bvn')}
        keyboardType="number-pad"
        testID="reg-bvn"
      />
      <Field
        label="NIN (optional)"
        value={form.nin}
        onChangeText={update('nin')}
        keyboardType="number-pad"
        testID="reg-nin"
      />

      {error ? (
        <Text style={styles.error} testID="registration-error">
          {error}
        </Text>
      ) : null}

      <Pressable
        testID="registration-submit-button"
        style={[styles.button, submitting && styles.buttonDisabled]}
        disabled={submitting}
        onPress={onSubmit}
      >
        <Text style={styles.buttonText}>{submitting ? 'Registering...' : 'Register'}</Text>
      </Pressable>
      <Pressable testID="go-to-login" onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Already registered? Log in</Text>
      </Pressable>
    </ScrollView>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  testID: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences';
}

function Field({
  label,
  value,
  onChangeText,
  testID,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
}: FieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24 },
  fieldContainer: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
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
