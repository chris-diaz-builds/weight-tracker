import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

type Props = {
  title: string;
  right?: ReactNode;
  /** Set false for pages under a native header, which already covers the top safe area. */
  safeTop?: boolean;
  children: ReactNode;
};

/** Shared page chrome: themed background, safe area, title row and scrolling body. */
export function Screen({ title, right, safeTop = true, children }: Props) {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={safeTop ? ['top', 'left', 'right'] : ['left', 'right']}>
        <View style={styles.titleRow}>
          <ThemedText type="subtitle" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
            {title}
          </ThemedText>
          {right}
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth, paddingHorizontal: Spacing.three },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.three,
  },
  title: { flexShrink: 1 },
  body: { gap: Spacing.three, paddingBottom: BottomTabInset + Spacing.five },
});
