import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { formatDate, formatWeight, toUnit, useWeights, type Entry } from '@/lib/weight-store';

export default function HistoryScreen() {
  const { entries, unit, removeEntry } = useWeights();

  const confirmDelete = (e: Entry) =>
    Alert.alert('Delete entry?', `${formatWeight(e.kg, unit)} on ${formatDate(e.date, true)}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeEntry(e.id) },
    ]);

  // Newest first, each compared with the entry before it.
  const rows = entries.map((e, i) => ({ e, prev: i > 0 ? entries[i - 1] : null })).reverse();

  return (
    <Screen title="History">
      {rows.length === 0 ? (
        <ThemedText themeColor="textSecondary">No weigh-ins yet.</ThemedText>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Tap an entry to delete it.
          </ThemedText>
          {rows.map(({ e, prev }) => {
            const diff = prev ? toUnit(e.kg - prev.kg, unit) : null;
            return (
              <Pressable key={e.id} onPress={() => confirmDelete(e)}>
                <ThemedView type="backgroundElement" style={styles.row}>
                  <View>
                    <ThemedText type="smallBold">{formatDate(e.date, true)}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {new Date(e.date).toLocaleTimeString(undefined, {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </ThemedText>
                  </View>
                  <View style={styles.right}>
                    <ThemedText type="smallBold">{formatWeight(e.kg, unit)}</ThemedText>
                    {diff != null && Math.abs(diff) >= 0.05 && (
                      <ThemedText
                        type="small"
                        style={{ color: diff < 0 ? Accent.success : Accent.danger }}>
                        {diff > 0 ? '+' : '−'}
                        {Math.abs(diff).toFixed(1)}
                      </ThemedText>
                    )}
                  </View>
                </ThemedView>
              </Pressable>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  right: { alignItems: 'flex-end' },
});
