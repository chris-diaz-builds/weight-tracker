import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AddWeightModal } from '@/components/add-weight-modal';
import { ProgressChart } from '@/components/progress-chart';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, formatWeight, toUnit, useWeights } from '@/lib/weight-store';

const RANGES = [
  { label: '1W', days: 7 },
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: 'All', days: Infinity },
] as const;

export default function DashboardScreen() {
  const theme = useTheme();
  const { entries, goalKg, unit } = useWeights();
  const [rangeIndex, setRangeIndex] = useState(2);
  const [adding, setAdding] = useState(false);

  const range = RANGES[rangeIndex];
  const cutoff = Date.now() - range.days * 24 * 60 * 60 * 1000;
  const visible = entries.filter((e) => new Date(e.date).getTime() >= cutoff);

  const start = entries[0];
  const current = entries[entries.length - 1];

  const changeKg = start && current ? current.kg - start.kg : 0;
  const remainingKg = current && goalKg != null ? current.kg - goalKg : null;
  // Works for both losing and gaining: how far from start toward the goal.
  const progress =
    start && current && goalKg != null && start.kg !== goalKg
      ? Math.min(Math.max((start.kg - current.kg) / (start.kg - goalKg), 0), 1)
      : 0;

  const signed = (kg: number) =>
    `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${Math.abs(toUnit(kg, unit)).toFixed(1)} ${unit}`;

  return (
    <Screen
      title="Overview"
      right={
        <Pressable
          onPress={() => setRangeIndex((i) => (i + 1) % RANGES.length)}
          style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="smallBold">{range.label}</ThemedText>
        </Pressable>
      }>
      <View style={styles.statsRow}>
        <Stat label="Start" value={start ? formatWeight(start.kg, unit) : '—'} sub={start && formatDate(start.date, true)} />
        <Stat
          label="Current"
          value={current ? formatWeight(current.kg, unit) : '—'}
          sub={current && formatDate(current.date, true)}
          highlight
        />
        {goalKg != null ? (
          <Stat label="Target" value={formatWeight(goalKg, unit)} />
        ) : (
          <Pressable style={styles.stat} onPress={() => router.push('/settings')}>
            <ThemedText themeColor="textSecondary">Target</ThemedText>
            <ThemedText type="smallBold" style={{ color: Accent.primary }}>
              Set goal
            </ThemedText>
          </Pressable>
        )}
      </View>

      <ThemedView type="backgroundElement" style={styles.chartCard}>
        {entries.length === 0 ? (
          <View style={styles.empty}>
            <ThemedText themeColor="textSecondary" style={styles.center}>
              No weigh-ins yet. Tap + to log your starting weight.
            </ThemedText>
          </View>
        ) : (
          <ProgressChart entries={visible} goalKg={goalKg} unit={unit} />
        )}
      </ThemedView>

      <View style={styles.bottomRow}>
        <Metric label="Change" value={entries.length ? signed(changeKg) : '—'} />
        <Pressable
          onPress={() => setAdding(true)}
          accessibilityLabel="Log weight"
          style={[styles.fab, { backgroundColor: Accent.primary }]}>
          <ThemedText style={styles.fabPlus}>+</ThemedText>
        </Pressable>
        <Metric
          label="Remaining"
          align="right"
          value={
            remainingKg == null
              ? '—'
              : Math.abs(toUnit(remainingKg, unit)) < 0.05
                ? 'Goal reached!'
                : formatWeight(Math.abs(remainingKg), unit)
          }
        />
      </View>

      <View style={styles.progressRow}>
        <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <ThemedText type="smallBold" style={{ color: Accent.primary }}>
          {Math.round(progress * 100)}%
        </ThemedText>
      </View>

      <AddWeightModal visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}

function Stat({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string | null;
  highlight?: boolean;
}) {
  return (
    <View style={styles.stat}>
      <ThemedText themeColor="textSecondary">{label}</ThemedText>
      <ThemedText
        type="smallBold"
        style={[styles.statValue, highlight && { color: Accent.primary }]}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {value}
      </ThemedText>
      {sub ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sub}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Metric({ label, value, align }: { label: string; value: string; align?: 'right' }) {
  return (
    <View style={[styles.metric, align === 'right' && { alignItems: 'flex-end' }]}>
      <ThemedText themeColor="textSecondary">{label}</ThemedText>
      <ThemedText type="smallBold" style={styles.metricValue}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: 999 },
  statsRow: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, alignItems: 'center', gap: Spacing.half },
  statValue: { fontSize: 20, lineHeight: 28 },
  chartCard: { borderRadius: Spacing.four, padding: Spacing.two, minHeight: 260 },
  empty: { height: 244, justifyContent: 'center', padding: Spacing.four },
  center: { textAlign: 'center' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metric: { flex: 1, gap: Spacing.half },
  metricValue: { fontSize: 20, lineHeight: 28 },
  fab: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPlus: { color: '#fff', fontSize: 40, lineHeight: 44 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5, backgroundColor: Accent.primary },
});
