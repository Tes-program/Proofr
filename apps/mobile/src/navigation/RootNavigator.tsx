import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { LoadingView } from '../components/LoadingView';
import { DashboardScreen } from '../screens/DashboardScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegistrationScreen } from '../screens/RegistrationScreen';

export type AuthStackParamList = {
  Login: undefined;
  Registration: undefined;
};

export type AppStackParamList = {
  Dashboard: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

export function RootNavigator() {
  const { state } = useAuth();

  if (state.status === 'loading') {
    return <LoadingView />;
  }

  return (
    <NavigationContainer>
      {state.status === 'signedIn' ? (
        <AppStack.Navigator>
          <AppStack.Screen
            name="Dashboard"
            component={DashboardScreen}
            options={{ title: 'PROOFR' }}
          />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator>
          <AuthStack.Screen name="Login" component={LoginScreen} options={{ title: 'Log in' }} />
          <AuthStack.Screen
            name="Registration"
            component={RegistrationScreen}
            options={{ title: 'Register your business' }}
          />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
