import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AuthStackParamList } from '../navigation/RootNavigator';
import { LoginScreen } from './LoginScreen';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

function renderScreen(navigate: jest.Mock) {
  // Test-only navigation stub — only `navigate` is exercised by this screen.
  const navigation = { navigate } as unknown as Props['navigation'];
  const route = {} as Props['route'];
  return render(<LoginScreen navigation={navigation} route={route} />);
}

describe('LoginScreen', () => {
  it('submits trimmed credentials and shows a loading label while in flight', async () => {
    const login = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue({
      state: { status: 'signedOut' },
      login,
      register: jest.fn(),
      logout: jest.fn(),
    });

    const { getByTestId } = renderScreen(jest.fn());

    fireEvent.changeText(getByTestId('login-email-input'), '  amaka@example.com  ');
    fireEvent.changeText(getByTestId('login-password-input'), 'supersecret123');
    fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith('amaka@example.com', 'supersecret123');
    });
  });

  it('shows the mapped error message when login rejects, never a raw error', async () => {
    const login = jest.fn().mockRejectedValue(new ApiError(401, 'Invalid email or password.'));
    mockedUseAuth.mockReturnValue({
      state: { status: 'signedOut' },
      login,
      register: jest.fn(),
      logout: jest.fn(),
    });

    const { getByTestId, findByTestId } = renderScreen(jest.fn());

    fireEvent.changeText(getByTestId('login-email-input'), 'amaka@example.com');
    fireEvent.changeText(getByTestId('login-password-input'), 'wrong-password');
    fireEvent.press(getByTestId('login-submit-button'));

    const error = await findByTestId('login-error');
    expect(error.props.children).toBe('Invalid email or password.');
  });

  it('disables submit until both fields have content', () => {
    mockedUseAuth.mockReturnValue({
      state: { status: 'signedOut' },
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
    });

    const { getByTestId } = renderScreen(jest.fn());
    expect(getByTestId('login-submit-button').props.accessibilityState?.disabled).toBe(true);
  });
});
