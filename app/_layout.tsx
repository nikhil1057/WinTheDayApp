import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useScheduleStore } from '@/store/useScheduleStore';

export default function RootLayout() {
  const loadFromStorage = useScheduleStore((s) => s.loadFromStorage);
  const [fontsLoaded] = useFonts(Ionicons.font);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0c0c0f' },
          animation: 'slide_from_right',
        }}
      />
    </SafeAreaProvider>
  );
}
