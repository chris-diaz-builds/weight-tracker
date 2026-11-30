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
import { formatWeight, toUnit, useWeights } from '@/lib/weight-store';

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
  const now = Date.now();
  const cutoff = now - range.days * 24 * 60 * 60 * 1000;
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

  // Change over the last 7 days, measured from the latest weigh-in at least a week old
  // (or the first weigh-in when there's less than a week of history).
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const baseline = [...entries].reverse().find((e) => new Date(e.date).getTime() <= weekAgo) ?? start;
  const weekKg = baseline && current && baseline.id !== current.id ? current.kg - baseline.kg : null;
  const weekly = (() => {
    if (weekKg == null) return { text: '—', color: undefined };
    const amount = Math.abs(toUnit(weekKg, unit)).toFixed(1);
    if (Number(amount) === 0) return { text: 'No change', color: undefined };
    const lost = weekKg < 0;
    // Green when moving toward the goal; with no goal, treat losing as the good direction.
    const wantsGain = goalKg != null && current != null && goalKg > current.kg;
    return {
      text: `${amount} ${unit} ${lost ? 'lost' : 'gained'}`,
      color: lost !== wantsGain ? Accent.success : Accent.danger,
    };
  })();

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
      <Pressable style={styles.goal} onPress={() => router.push('/settings')}>
        <ThemedText themeColor="textSecondary">Goal weight</ThemedText>
        {goalKg != null ? (
          <ThemedText type="subtitle" style={styles.goalValue}>
            {formatWeight(goalKg, unit)}
          </ThemedText>
        ) : (
          <ThemedText type="smallBold" style={{ color: Accent.primary }}>
            Set a goal
          </ThemedText>
        )}
      </Pressable>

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

      <ThemedView type="backgroundElement" style={styles.summary}>
        <View style={styles.summaryItem}>
          <ThemedText type="small" themeColor="textSecondary">
            Current weight
          </ThemedText>
          <ThemedText type="smallBold" style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
            {current ? formatWeight(current.kg, unit) : '—'}
          </ThemedText>
        </View>
        <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
        <View style={styles.summaryItem}>
          <ThemedText type="small" themeColor="textSecondary">
            Past 7 days
          </ThemedText>
          <ThemedText
            type="smallBold"
            style={[styles.summaryValue, weekly.color && { color: weekly.color }]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {weekly.text}
          </ThemedText>
        </View>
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
  goal: { alignItems: 'center', gap: Spacing.half },
  goalValue: { fontSize: 32, lineHeight: 40 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.four,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
  },
  summaryItem: { flex: 1, alignItems: 'center', gap: Spacing.half },
  summaryValue: { fontSize: 20, lineHeight: 28 },
  divider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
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
