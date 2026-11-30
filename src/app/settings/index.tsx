import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, CardShadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePhotos } from '@/lib/photo-store';
import { fromUnit, parseWeight, toUnit, useWeights, type Unit } from '@/lib/weight-store';

const UNITS: Unit[] = ['lbs', 'kg'];

export default function SettingsScreen() {
  const theme = useTheme();
  const { name, setName, unit, setUnit, goalKg, setGoalKg, resetAll } = useWeights();
  const { clearPhotos } = usePhotos();
  const [goalText, setGoalText] = useState(goalKg == null ? '' : toUnit(goalKg, unit).toFixed(1));
  // null means "show the saved name"; a string is an in-progress edit.
  const [nameDraft, setNameDraft] = useState<string | null>(null);

  const commitName = () => {
    if (nameDraft != null) setName(nameDraft.trim());
    setNameDraft(null);
  };

  const changeUnit = (next: Unit) => {
    setUnit(next);
    if (goalKg != null) setGoalText(toUnit(goalKg, next).toFixed(1));
  };

  const commitGoal = () => {
    const parsed = parseWeight(goalText);
    if (parsed == null) {
      // Empty clears the goal; anything else invalid snaps back to the saved value.
      if (goalText.trim() === '') setGoalKg(null);
      else setGoalText(goalKg == null ? '' : toUnit(goalKg, unit).toFixed(1));
      return;
    }
    setGoalKg(fromUnit(parsed, unit));
    setGoalText(parsed.toFixed(1));
  };

  const confirmReset = () =>
    Alert.alert('Reset all data?', 'This deletes every weigh-in, progress photo and your goal. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          resetAll();
          clearPhotos();
          setGoalText('');
        },
      },
    ]);

  return (
    <Screen title="Settings">
      <ThemedView type="card" style={[styles.card, CardShadow]}>
        <ThemedText type="smallBold">Your name</ThemedText>
        <View style={[styles.inputRow, { backgroundColor: theme.backgroundSelected }]}>
          <TextInput
            value={nameDraft ?? name}
            onChangeText={setNameDraft}
            onBlur={commitName}
            onSubmitEditing={commitName}
            placeholder="Not set"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={24}
            returnKeyType="done"
            style={[styles.input, { color: theme.text }]}
          />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Shown in the dashboard header.
        </ThemedText>
      </ThemedView>

      <ThemedView type="card" style={[styles.card, CardShadow]}>
        <ThemedText type="smallBold">Units</ThemedText>
        <View style={styles.segments}>
          {UNITS.map((u) => (
            <Pressable
              key={u}
              onPress={() => changeUnit(u)}
              style={[
                styles.segment,
                { backgroundColor: u === unit ? Accent.primary : theme.backgroundSelected },
              ]}>
              <ThemedText type="smallBold" style={u === unit ? { color: '#fff' } : undefined}>
                {u}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </ThemedView>

      <ThemedView type="card" style={[styles.card, CardShadow]}>
        <ThemedText type="smallBold">Goal weight</ThemedText>
        <View style={[styles.inputRow, { backgroundColor: theme.backgroundSelected }]}>
          <TextInput
            value={goalText}
            onChangeText={setGoalText}
            onBlur={commitGoal}
            onSubmitEditing={commitGoal}
            placeholder="Not set"
            placeholderTextColor={theme.textSecondary}
            keyboardType="decimal-pad"
            returnKeyType="done"
            style={[styles.input, { color: theme.text }]}
          />
          <ThemedText themeColor="textSecondary">{unit}</ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Your start weight is your first weigh-in. Leave the goal empty to clear it.
        </ThemedText>
      </ThemedView>

      <Pressable
        onPress={() => router.push('/settings/history')}
        accessibilityRole="button"
        accessibilityLabel="History"
        style={({ pressed }) => pressed && styles.pressed}>
        <ThemedView type="card" style={[styles.card, styles.linkRow, CardShadow]}>
          <ThemedText type="smallBold">History</ThemedText>
          <ThemedText style={styles.chevron} themeColor="textSecondary">
            ›
          </ThemedText>
        </ThemedView>
      </Pressable>

      <Pressable onPress={confirmReset} style={[styles.card, CardShadow, styles.danger, { backgroundColor: theme.card }]}>
        <ThemedText type="smallBold" style={{ color: Accent.danger }}>
          Reset all data
        </ThemedText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.four },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chevron: { fontSize: 24, lineHeight: 28 },
  pressed: { opacity: 0.7 },
  segments: { flexDirection: 'row', gap: Spacing.two },
  segment: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two, borderRadius: Spacing.two },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
  },
  input: { flex: 1, fontSize: 18, paddingVertical: Spacing.three },
  danger: { alignItems: 'center', borderWidth: 1, borderColor: Accent.danger },
});
