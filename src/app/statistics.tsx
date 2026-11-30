import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CardShadow, Spacing } from '@/constants/theme';
import { formatDate, formatWeight, toUnit, useWeights } from '@/lib/weight-store';

const DAY = 24 * 60 * 60 * 1000;

export default function StatisticsScreen() {
  const { entries, goalKg, unit } = useWeights();

  if (entries.length === 0) {
    return (
      <Screen title="Statistics">
        <ThemedText themeColor="textSecondary">
          Log your first weigh-in on the Overview tab to see statistics here.
        </ThemedText>
      </Screen>
    );
  }

  const first = entries[0];
  const last = entries[entries.length - 1];
  const kgs = entries.map((e) => e.kg);
  const lowest = Math.min(...kgs);
  const highest = Math.max(...kgs);
  const average = kgs.reduce((a, b) => a + b, 0) / kgs.length;

  const signed = (kg: number) =>
    `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${Math.abs(toUnit(kg, unit)).toFixed(1)} ${unit}`;

  const days = (new Date(last.date).getTime() - new Date(first.date).getTime()) / DAY;
  // Only trust a weekly rate once there's about a week of data.
  const weeklyKg = days >= 7 ? ((last.kg - first.kg) / days) * 7 : null;

  let projected: string | null = null;
  if (weeklyKg != null && goalKg != null) {
    const toGo = goalKg - last.kg;
    if (Math.abs(toGo) < 0.05) projected = 'Reached';
    else if (weeklyKg * toGo > 0) projected = formatDate(new Date(Date.now() + (toGo / weeklyKg) * 7 * DAY).toISOString(), true);
    else projected = 'Not on track';
  }

  return (
    <Screen title="Statistics">
      <View style={styles.grid}>
        <Card label="Starting weight" value={formatWeight(first.kg, unit)} sub={formatDate(first.date, true)} />
        <Card label="Total change" value={signed(last.kg - first.kg)} />
        <Card label="Weigh-ins" value={String(entries.length)} />
        <Card label="Lowest" value={formatWeight(lowest, unit)} />
        <Card label="Highest" value={formatWeight(highest, unit)} />
        <Card label="Average" value={formatWeight(average, unit)} />
        <Card label="Per week" value={weeklyKg == null ? 'Need 7+ days' : signed(weeklyKg)} />
      </View>
      {goalKg != null && (
        <ThemedView type="card" style={[styles.wide, CardShadow]}>
          <ThemedText themeColor="textSecondary">Projected goal date</ThemedText>
          <ThemedText type="subtitle">{projected ?? 'Need 7+ days of data'}</ThemedText>
        </ThemedView>
      )}
    </Screen>
  );
}

function Card({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <ThemedView type="card" style={[styles.card, CardShadow]}>
      <ThemedText themeColor="textSecondary">{label}</ThemedText>
      <ThemedText type="smallBold" style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </ThemedText>
      {sub ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sub}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: {
    flexBasis: '48%',
    flexGrow: 1,
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Spacing.four,
  },
  value: { fontSize: 22, lineHeight: 30 },
  wide: { gap: Spacing.one, padding: Spacing.three, borderRadius: Spacing.four },
});
