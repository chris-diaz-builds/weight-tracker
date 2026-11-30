import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, CardShadow, MaxContentWidth, Spacing } from '@/constants/theme';
import { pickPhoto, photoUri, usePhotos } from '@/lib/photo-store';
import { formatDate } from '@/lib/weight-store';

const COLUMNS = 3;
const GAP = Spacing.two;

export default function PhotosScreen() {
  const { photos, addPhoto } = usePhotos();
  const { width } = useWindowDimensions();
  const [saving, setSaving] = useState(false);

  const cell = (Math.min(width, MaxContentWidth) - Spacing.three * 2 - GAP * (COLUMNS - 1)) / COLUMNS;

  const add = async (source: 'camera' | 'library') => {
    try {
      const picked = await pickPhoto(source);
      if (!picked) return;
      setSaving(true);
      await addPhoto(picked, null);
    } catch {
      Alert.alert('Could not save photo', 'Something went wrong while saving. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const chooseSource = () =>
    Alert.alert('Add progress photo', undefined, [
      { text: 'Take photo', onPress: () => add('camera') },
      { text: 'Choose from library', onPress: () => add('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  // Newest first in the grid.
  const grid = [...photos].reverse();

  return (
    <Screen
      title="Photos"
      right={
        <Pressable
          onPress={chooseSource}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Add photo"
          style={({ pressed }) => [styles.addButton, (pressed || saving) && { opacity: 0.7 }]}>
          {saving ? <ActivityIndicator color="#fff" /> : <ThemedText style={styles.addPlus}>+</ThemedText>}
        </Pressable>
      }>
      {photos.length === 0 ? (
        <ThemedView type="card" style={[styles.empty, CardShadow]}>
          <ThemedText type="subtitle" style={styles.emptyTitle}>
            Start with a “before” photo
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.center}>
            Take a progress photo now, then add more over time and compare them side by side.
          </ThemedText>
          <Pressable onPress={chooseSource} style={styles.primary} accessibilityRole="button">
            <ThemedText type="smallBold" style={styles.primaryText}>
              Add first photo
            </ThemedText>
          </Pressable>
        </ThemedView>
      ) : (
        <>
          {photos.length >= 2 && (
            <Pressable
              onPress={() => router.push('/photos/compare')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.compare, pressed && { opacity: 0.85 }]}>
              <ThemedText type="smallBold" style={styles.primaryText}>
                Compare photos
              </ThemedText>
            </Pressable>
          )}
          <View style={[styles.grid, { gap: GAP }]}>
            {grid.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => router.push({ pathname: '/photos/[id]', params: { id: p.id } })}
                accessibilityRole="button"
                accessibilityLabel={`Photo from ${formatDate(p.date, true)}`}
                style={{ width: cell, height: cell * (4 / 3) }}>
                <Image source={{ uri: photoUri(p) }} style={styles.thumb} contentFit="cover" />
                <View style={styles.dateTag}>
                  <ThemedText type="small" style={styles.dateText}>
                    {formatDate(p.date)}
                  </ThemedText>
                </View>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlus: { color: '#fff', fontSize: 28, lineHeight: 32, fontWeight: '500' },
  empty: { alignItems: 'center', gap: Spacing.three, padding: Spacing.four, borderRadius: Spacing.four },
  emptyTitle: { fontSize: 24, lineHeight: 32, textAlign: 'center' },
  center: { textAlign: 'center' },
  primary: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 999,
    backgroundColor: Accent.primary,
  },
  primaryText: { color: '#fff' },
  compare: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 999,
    backgroundColor: Accent.primary,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  thumb: { flex: 1, borderRadius: Spacing.three },
  dateTag: {
    position: 'absolute',
    left: Spacing.one,
    bottom: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  dateText: { color: '#fff', fontSize: 12, lineHeight: 18 },
});
