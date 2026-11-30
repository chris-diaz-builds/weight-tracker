import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';

import { Accent, Colors } from '@/constants/theme';

/** Photos is its own stack so a photo and the compare view push on top with a back button. */
export default function PhotosLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const pushed = {
    headerShown: true,
    // Pages draw their own large title, so the native bar only carries the back button.
    title: '',
    headerBackTitle: 'Photos',
    headerShadowVisible: false,
    headerTintColor: Accent.primary,
    headerStyle: { backgroundColor: colors.background },
  } as const;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" options={pushed} />
      <Stack.Screen name="compare" options={pushed} />
    </Stack>
  );
}
