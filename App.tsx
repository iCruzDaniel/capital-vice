import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { Inter_500Medium, Inter_700Bold } from '@expo-google-fonts/inter';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from './src/app/providers';
import { ToastHost, ToastProvider } from './src/ui/components/Toast';
import { AppNavigator } from './src/ui/navigation/AppNavigator';
import { HabitFormProvider } from './src/ui/navigation/HabitFormHost';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    SpaceGrotesk_700Bold,
    Inter_500Medium,
    Inter_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: '#FFF1CC' }} />;
  }

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AppProvider>
          <HabitFormProvider>
            <StatusBar style="dark" />
            <AppNavigator />
          </HabitFormProvider>
        </AppProvider>
        <ToastHost />
      </ToastProvider>
    </SafeAreaProvider>
  );
}
