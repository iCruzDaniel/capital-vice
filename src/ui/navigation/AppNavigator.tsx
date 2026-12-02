import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { NeoNav } from '../components/NeoNav';
import { HomeScreen } from '../screens/HomeScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { VaultScreen } from '../screens/VaultScreen';
import { COLORS } from '../theme/tokens';

export type RootTabParamList = {
  Inicio: undefined;
  Registrar: { mode?: 'EARN' | 'SPEND' } | undefined;
  'Bóveda': undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.bg,
    card: COLORS.white,
    text: COLORS.ink,
    border: COLORS.ink,
    primary: COLORS.yellow,
  },
};

export function AppNavigator() {
  return (
    <NavigationContainer theme={theme}>
      <Tab.Navigator
        tabBar={(props) => <NeoNav {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: COLORS.bg } }}
      >
        <Tab.Screen name="Inicio" component={HomeScreen} />
        <Tab.Screen name="Registrar" component={RegisterScreen} />
        <Tab.Screen name="Bóveda" component={VaultScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
