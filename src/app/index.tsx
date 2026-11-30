import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AddWeightModal } from '@/components/add-weight-modal';
import { ProgressChart } from '@/components/progress-chart';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, CardShadow, Spacing } from '@/constants/theme';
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
    <Screen title="Overview">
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

      <Pressable
        onPress={() => setAdding(true)}
        accessibilityRole="button"
        accessibilityLabel="Log weight"
        style={({ pressed }) => [styles.logButton, pressed && { opacity: 0.85 }]}>
        <ThemedText style={styles.logPlus}>+</ThemedText>
        <ThemedText style={styles.logText}>Log weight</ThemedText>
      </Pressable>

      <ThemedView type="card" style={[styles.chartCard, CardShadow]}>
        <View style={styles.rangeRow}>
          {RANGES.map((r, i) => {
            const selected = i === rangeIndex;
            return (
              <Pressable
                key={r.label}
                onPress={() => setRangeIndex(i)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.rangeOption, selected && { backgroundColor: Accent.primary }]}>
                <ThemedText
                  type="smallBold"
                  style={selected ? styles.rangeTextSelected : { color: theme.textSecondary }}>
                  {r.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        {entries.length === 0 ? (
          <View style={styles.empty}>
            <ThemedText themeColor="textSecondary" style={styles.center}>
              No weigh-ins yet. Tap Log weight to add your starting weight.
            </ThemedText>
          </View>
        ) : (
          <ProgressChart entries={visible} goalKg={goalKg} unit={unit} />
        )}
      </ThemedView>

      <ThemedView type="card" style={[styles.summary, CardShadow]}>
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
  logButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    height: 56,
    borderRadius: 999,
    backgroundColor: Accent.primary,
  },
  logPlus: { color: '#fff', fontSize: 28, lineHeight: 32 },
  logText: { color: '#fff', fontSize: 18, lineHeight: 24, fontWeight: '600' },
  rangeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingBottom: Spacing.two },
  rangeOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: 999,
  },
  rangeTextSelected: { color: '#fff' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5, backgroundColor: Accent.primary },
});
