import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';

import { Accent, Colors } from '@/constants/theme';

/**
 * Settings is its own stack so pages reachable from it (History today, more later) push on top
 * with a back button instead of needing a tab of their own.
 */
export default function SettingsLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="index" />
      <Stack.Screen
        name="history"
        options={{
          headerShown: true,
          // The page draws its own large title, so the native bar only carries the back button.
          title: '',
          headerBackTitle: 'Settings',
          headerShadowVisible: false,
          headerTintColor: Accent.primary,
          headerStyle: { backgroundColor: colors.background },
        }}
      />
    </Stack>
  );
}
