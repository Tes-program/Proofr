import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { useAuth } from '../context/AuthContext';
import type { AuthStackParamList } from '../navigation/RootNavigator';
import { RegistrationScreen } from './RegistrationScreen';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

type Props = NativeStackScreenProps<AuthStackParamList, 'Registration'>;

function renderScreen() {
  const navigation = { navigate: jest.fn() } as unknown as Props['navigation'];
  const route = {} as Props['route'];
  return render(<RegistrationScreen navigation={navigation} route={route} />);
}

const validFields = {
  'reg-business-name': 'Amaka Foods',
  'reg-owner-name': 'Amaka Obi',
  'reg-email': 'amaka@example.com',
  'reg-phone': '+2348012345678',
  'reg-password': 'supersecret123',
};

describe('RegistrationScreen', () => {
  it('rejects an invalid email locally and never calls register', async () => {
    const register = jest.fn();
    mockedUseAuth.mockReturnValue({
      state: { status: 'signedOut' },
      login: jest.fn(),
      register,
      logout: jest.fn(),
    });

    const { getByTestId, findByTestId } = renderScreen();

    fireEvent.changeText(getByTestId('reg-business-name'), validFields['reg-business-name']);
    fireEvent.changeText(getByTestId('reg-owner-name'), validFields['reg-owner-name']);
    fireEvent.changeText(getByTestId('reg-email'), 'not-an-email');
    fireEvent.changeText(getByTestId('reg-phone'), validFields['reg-phone']);
    fireEvent.changeText(getByTestId('reg-password'), validFields['reg-password']);
    fireEvent.press(getByTestId('registration-submit-button'));

    await findByTestId('registration-error');
    expect(register).not.toHaveBeenCalled();
  });

  it('submits a valid form, including optional bvn, and calls register', async () => {
    const register = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue({
      state: { status: 'signedOut' },
      login: jest.fn(),
      register,
      logout: jest.fn(),
    });

    const { getByTestId } = renderScreen();

    fireEvent.changeText(getByTestId('reg-business-name'), validFields['reg-business-name']);
    fireEvent.changeText(getByTestId('reg-owner-name'), validFields['reg-owner-name']);
    fireEvent.changeText(getByTestId('reg-email'), validFields['reg-email']);
    fireEvent.changeText(getByTestId('reg-phone'), validFields['reg-phone']);
    fireEvent.changeText(getByTestId('reg-password'), validFields['reg-password']);
    fireEvent.changeText(getByTestId('reg-bvn'), '12345678901');
    fireEvent.press(getByTestId('registration-submit-button'));

    await waitFor(() => {
      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'amaka@example.com', bvn: '12345678901' }),
      );
    });
  });

  it('omits bvn/nin from the payload entirely when left blank', async () => {
    const register = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue({
      state: { status: 'signedOut' },
      login: jest.fn(),
      register,
      logout: jest.fn(),
    });

    const { getByTestId } = renderScreen();

    fireEvent.changeText(getByTestId('reg-business-name'), validFields['reg-business-name']);
    fireEvent.changeText(getByTestId('reg-owner-name'), validFields['reg-owner-name']);
    fireEvent.changeText(getByTestId('reg-email'), validFields['reg-email']);
    fireEvent.changeText(getByTestId('reg-phone'), validFields['reg-phone']);
    fireEvent.changeText(getByTestId('reg-password'), validFields['reg-password']);
    fireEvent.press(getByTestId('registration-submit-button'));

    await waitFor(() => expect(register).toHaveBeenCalled());
    const submitted = register.mock.calls[0]?.[0];
    expect(submitted).not.toHaveProperty('bvn');
    expect(submitted).not.toHaveProperty('nin');
  });
});
