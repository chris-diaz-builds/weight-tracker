import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, CardShadow, MaxContentWidth, Spacing } from '@/constants/theme';
import { photoUri, usePhotos } from '@/lib/photo-store';
import { weightForPhoto } from '@/lib/photo-utils';
import { formatDate, formatWeight, toUnit, useWeights } from '@/lib/weight-store';

export default function PhotoDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { photos, removePhoto } = usePhotos();
  const { entries, unit } = useWeights();
  const { width } = useWindowDimensions();

  const startIndex = Math.max(photos.findIndex((p) => p.id === id), 0);
  const [index, setIndex] = useState(startIndex);

  const pageWidth = Math.min(width, MaxContentWidth) - Spacing.three * 2;
  const photo = photos[Math.min(index, photos.length - 1)];
  if (!photo) return <Screen title="Photo" safeTop={false}>{null}</Screen>;

  const first = photos[0];
  const weight = weightForPhoto(photo, entries);
  const firstWeight = weightForPhoto(first, entries);
  const change = weight != null && firstWeight != null && photo.id !== first.id ? weight - firstWeight : null;
  const diff = change != null ? toUnit(change, unit) : null;

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth));

  const confirmDelete = () =>
    Alert.alert('Delete this photo?', 'It will be removed from your device. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (photos.length === 1) router.back();
          else setIndex((i) => Math.max(0, Math.min(i, photos.length - 2)));
          removePhoto(photo.id);
        },
      },
    ]);

  return (
    <Screen title={formatDate(photo.date, true)} safeTop={false}>
      <FlatList
        data={photos}
        keyExtractor={(p) => p.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={startIndex}
        getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
        onMomentumScrollEnd={onScrollEnd}
        style={{ width: pageWidth, height: pageWidth * (4 / 3) }}
        renderItem={({ item }) => (
          <Image
            source={{ uri: photoUri(item) }}
            style={{ width: pageWidth, height: pageWidth * (4 / 3), borderRadius: Spacing.four }}
            contentFit="cover"
          />
        )}
      />

      {photos.length > 1 && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {index + 1} of {photos.length} · swipe to browse
        </ThemedText>
      )}

      <ThemedView type="card" style={[styles.card, CardShadow]}>
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary">
            Weight
          </ThemedText>
          <ThemedText type="smallBold">{weight != null ? formatWeight(weight, unit) : '—'}</ThemedText>
        </View>
        {diff != null && Math.abs(diff) >= 0.05 && (
          <View style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary">
              Since first photo
            </ThemedText>
            <ThemedText type="smallBold" style={{ color: diff < 0 ? Accent.success : Accent.danger }}>
              {diff > 0 ? '+' : '−'}
              {Math.abs(diff).toFixed(1)} {unit}
            </ThemedText>
          </View>
        )}
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary">
            Taken
          </ThemedText>
          <ThemedText type="smallBold">
            {formatDate(photo.date, true)},{' '}
            {new Date(photo.date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
          </ThemedText>
        </View>
      </ThemedView>

      <Pressable onPress={confirmDelete} accessibilityRole="button" style={styles.delete}>
        <ThemedText type="smallBold" style={{ color: Accent.danger }}>
          Delete photo
        </ThemedText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.four },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  delete: { alignItems: 'center', paddingVertical: Spacing.three },
});
