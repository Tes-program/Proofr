import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MerchantRegistrationInput } from '@proofr/shared-types';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { login as apiLogin } from '../api/auth';
import { registerMerchant } from '../api/merchants';

const STORAGE_KEY = 'proofr.auth';

interface StoredAuth {
  token: string;
  merchantId: string;
}

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; token: string; merchantId: string };

interface AuthContextValue {
  state: AuthState;
  login: (email: string, password: string) => Promise<void>;
  register: (input: MerchantRegistrationInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      let raw: string | null = null;
      try {
        raw = await AsyncStorage.getItem(STORAGE_KEY);
      } catch {
        raw = null;
      }
      if (cancelled) return;

      if (!raw) {
        setState({ status: 'signedOut' });
        return;
      }

      try {
        const parsed = JSON.parse(raw) as StoredAuth;
        setState({ status: 'signedIn', token: parsed.token, merchantId: parsed.merchantId });
      } catch {
        setState({ status: 'signedOut' });
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = async (auth: StoredAuth): Promise<void> => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    setState({ status: 'signedIn', token: auth.token, merchantId: auth.merchantId });
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      login: async (email, password) => {
        const result = await apiLogin({ email, password });
        await persist({ token: result.accessToken, merchantId: result.merchantId });
      },
      register: async (input) => {
        await registerMerchant(input);
        const result = await apiLogin({ email: input.email, password: input.password });
        await persist({ token: result.accessToken, merchantId: result.merchantId });
      },
      logout: async () => {
        await AsyncStorage.removeItem(STORAGE_KEY);
        setState({ status: 'signedOut' });
      },
    }),
    [state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
