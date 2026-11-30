import { BlurView } from 'expo-blur';
import { useState } from 'react';
import {
  InputAccessoryView,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fromUnit, parseWeight, useWeights } from '@/lib/weight-store';

type Props = { visible: boolean; onClose: () => void };

// An empty accessory view replaces the system "Done" button that iOS floats over numeric keypads.
const NO_ACCESSORY = 'log-weight-no-accessory';

export function AddWeightModal({ visible, onClose }: Props) {
  const theme = useTheme();
  const { unit, addEntry } = useWeights();
  const [text, setText] = useState('');

  const parsed = parseWeight(text);

  const close = () => {
    setText('');
    onClose();
  };

  const save = () => {
    if (parsed == null) return;
    addEntry(fromUnit(parsed, unit));
    close();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Tapping outside the card closes it. The blur is light so the page stays recognizable. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Close"
          accessibilityRole="button">
          <BlurView intensity={3} tint="default" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.dim]} />
        </Pressable>

        <View style={[styles.sheet, { backgroundColor: theme.card }]}>
          <ThemedText type="subtitle" style={styles.title}>
            Log weight
          </ThemedText>
          <View style={[styles.inputRow, { backgroundColor: theme.backgroundElement }]}>
            <TextInput
              autoFocus
              value={text}
              onChangeText={setText}
              onSubmitEditing={save}
              placeholder="0.0"
              placeholderTextColor={theme.textSecondary}
              keyboardType="decimal-pad"
              returnKeyType="done"
              inputAccessoryViewID={Platform.OS === 'ios' ? NO_ACCESSORY : undefined}
              style={[styles.input, { color: theme.text }]}
            />
            <ThemedText themeColor="textSecondary">{unit}</ThemedText>
          </View>
          <View style={styles.buttons}>
            <Pressable
              onPress={close}
              style={[styles.button, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold">Cancel</ThemedText>
            </Pressable>
            <Pressable
              onPress={save}
              disabled={parsed == null}
              style={[
                styles.button,
                { backgroundColor: Accent.primary, opacity: parsed == null ? 0.4 : 1 },
              ]}>
              <ThemedText type="smallBold" style={styles.saveText}>
                Save
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
      {Platform.OS === 'ios' ? (
        <InputAccessoryView nativeID={NO_ACCESSORY}>
          <View />
        </InputAccessoryView>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.four },
  dim: { backgroundColor: 'rgba(15, 30, 60, 0.12)' },
  sheet: {
    width: '100%',
    maxWidth: 360,
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Spacing.four + Spacing.one,
    shadowColor: '#0F1E3C',
    shadowOpacity: 0.22,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  title: { fontSize: 28, lineHeight: 36 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  input: { flex: 1, fontSize: 30, fontWeight: '600', paddingVertical: Spacing.three },
  buttons: { flexDirection: 'row', gap: Spacing.two },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  saveText: { color: '#fff' },
});
