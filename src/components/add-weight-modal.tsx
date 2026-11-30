import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  Alert,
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
import { pickPhoto, usePhotos, type PickedPhoto } from '@/lib/photo-store';
import { fromUnit, parseWeight, useWeights } from '@/lib/weight-store';

type Props = { visible: boolean; onClose: () => void };

// An empty accessory view replaces the system "Done" button that iOS floats over numeric keypads.
const NO_ACCESSORY = 'log-weight-no-accessory';

export function AddWeightModal({ visible, onClose }: Props) {
  const theme = useTheme();
  const { unit, addEntry } = useWeights();
  const { addPhoto } = usePhotos();
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);

  const parsed = parseWeight(text);

  const close = () => {
    setText('');
    setPhoto(null);
    onClose();
  };

  const save = () => {
    if (parsed == null) return;
    const kg = fromUnit(parsed, unit);
    addEntry(kg);
    // The weight is saved first; a photo that fails to save shouldn't lose it.
    if (photo) {
      addPhoto({ ...photo, date: new Date().toISOString() }, kg).catch(() =>
        Alert.alert('Weight saved', 'The photo could not be saved. You can add it from the Photos tab.'),
      );
    }
    close();
  };

  const attach = (source: 'camera' | 'library') =>
    pickPhoto(source)
      .then((picked) => picked && setPhoto(picked))
      .catch(() => Alert.alert('Could not add photo', 'Something went wrong. Please try again.'));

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
          {photo ? (
            <View style={[styles.attached, { backgroundColor: theme.backgroundElement }]}>
              <Image source={{ uri: photo.uri }} style={styles.thumb} contentFit="cover" />
              <ThemedText type="smallBold" style={styles.attachedText}>
                Photo attached
              </ThemedText>
              <Pressable onPress={() => setPhoto(null)} accessibilityRole="button" accessibilityLabel="Remove photo">
                <ThemedText type="smallBold" style={{ color: Accent.danger }}>
                  Remove
                </ThemedText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.buttons}>
              <Pressable
                onPress={() => attach('camera')}
                accessibilityRole="button"
                style={[styles.photoButton, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="smallBold">Take photo</ThemedText>
              </Pressable>
              <Pressable
                onPress={() => attach('library')}
                accessibilityRole="button"
                style={[styles.photoButton, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="smallBold">Library</ThemedText>
              </Pressable>
            </View>
          )}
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
  photoButton: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two, borderRadius: 999 },
  attached: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Spacing.three,
  },
  thumb: { width: 36, height: 48, borderRadius: Spacing.two },
  attachedText: { flex: 1 },
});
