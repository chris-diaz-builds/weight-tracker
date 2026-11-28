import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fromUnit, parseWeight, useWeights } from '@/lib/weight-store';

type Props = { visible: boolean; onClose: () => void };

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
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { backgroundColor: theme.background }]}>
          <ThemedText type="subtitle">Log weight</ThemedText>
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
              style={[styles.button, { backgroundColor: Accent.primary, opacity: parsed == null ? 0.4 : 1 }]}>
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                Save
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    gap: Spacing.three,
    padding: Spacing.four,
    paddingBottom: Spacing.five,
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  input: { flex: 1, fontSize: 32, fontWeight: '600', paddingVertical: Spacing.three },
  buttons: { flexDirection: 'row', gap: Spacing.two },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
});
