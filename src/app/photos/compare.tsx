import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, CardShadow, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { photoUri, usePhotos, type Photo } from '@/lib/photo-store';
import { weightForPhoto } from '@/lib/photo-utils';
import { formatDate, formatWeight, toUnit, useWeights } from '@/lib/weight-store';

type Mode = 'side' | 'slider';
type Slot = 'before' | 'after';

const DAY_MS = 24 * 60 * 60 * 1000;

export default function CompareScreen() {
  const theme = useTheme();
  const { photos } = usePhotos();
  const { entries, unit } = useWeights();
  const { width } = useWindowDimensions();

  const [mode, setMode] = useState<Mode>('side');
  const [slot, setSlot] = useState<Slot>('before');
  // Default to the first and the latest photo: the whole journey at a glance.
  const [beforeId, setBeforeId] = useState(photos[0]?.id);
  const [afterId, setAfterId] = useState(photos[photos.length - 1]?.id);

  const before = photos.find((p) => p.id === beforeId) ?? photos[0];
  const after = photos.find((p) => p.id === afterId) ?? photos[photos.length - 1];

  const contentWidth = Math.min(width, MaxContentWidth) - Spacing.three * 2;

  if (!before || !after) {
    return (
      <Screen title="Compare" safeTop={false}>
        <ThemedText themeColor="textSecondary">Add a photo to start comparing.</ThemedText>
      </Screen>
    );
  }

  const choose = (p: Photo) => (slot === 'before' ? setBeforeId(p.id) : setAfterId(p.id));

  const wBefore = weightForPhoto(before, entries);
  const wAfter = weightForPhoto(after, entries);
  const diff = wBefore != null && wAfter != null ? toUnit(wAfter - wBefore, unit) : null;
  const days = Math.round(Math.abs(new Date(after.date).getTime() - new Date(before.date).getTime()) / DAY_MS);

  return (
    <Screen title="Compare" safeTop={false}>
      <Segmented
        options={[
          { value: 'side', label: 'Side by side' },
          { value: 'slider', label: 'Slider' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'side' ? (
        <View style={styles.side}>
          {([['Before', before], ['After', after]] as const).map(([label, p]) => (
            <View key={label} style={styles.sideCol}>
              <Image
                source={{ uri: photoUri(p) }}
                style={[styles.sideImage, { aspectRatio: 3 / 4 }]}
                contentFit="cover"
              />
              <ThemedText type="smallBold">{label}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatDate(p.date, true)}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : (
        <>
          <Slider before={before} after={after} width={contentWidth} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Drag the handle to reveal Before ({formatDate(before.date)}) and After ({formatDate(after.date)})
          </ThemedText>
        </>
      )}

      <ThemedView type="card" style={[styles.card, CardShadow]}>
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary">
            Time between
          </ThemedText>
          <ThemedText type="smallBold">
            {days} {days === 1 ? 'day' : 'days'}
          </ThemedText>
        </View>
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary">
            Weight
          </ThemedText>
          <ThemedText type="smallBold">
            {wBefore != null ? formatWeight(wBefore, unit) : '—'} → {wAfter != null ? formatWeight(wAfter, unit) : '—'}
          </ThemedText>
        </View>
        {diff != null && Math.abs(diff) >= 0.05 && (
          <View style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary">
              Change
            </ThemedText>
            <ThemedText type="smallBold" style={{ color: diff < 0 ? Accent.success : Accent.danger }}>
              {diff > 0 ? '+' : '−'}
              {Math.abs(diff).toFixed(1)} {unit}
            </ThemedText>
          </View>
        )}
      </ThemedView>

      <ThemedText type="smallBold">Choose photos</ThemedText>
      <Segmented
        options={[
          { value: 'before', label: 'Before' },
          { value: 'after', label: 'After' },
        ]}
        value={slot}
        onChange={setSlot}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {photos.map((p) => {
          const selected = p.id === (slot === 'before' ? before.id : after.id);
          return (
            <Pressable
              key={p.id}
              onPress={() => choose(p)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`Photo from ${formatDate(p.date, true)}`}>
              <Image
                source={{ uri: photoUri(p) }}
                style={[styles.stripImage, selected && { borderColor: Accent.primary, borderWidth: 3 }]}
                contentFit="cover"
              />
              <ThemedText type="small" style={[styles.center, { color: theme.textSecondary }]}>
                {formatDate(p.date)}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

/** After sits underneath; Before is revealed from the left up to the drag handle. */
function Slider({ before, after, width }: { before: Photo; after: Photo; width: number }) {
  const height = width * (4 / 3);
  const x = useSharedValue(width / 2);

  const pan = Gesture.Pan()
    .onBegin((e) => {
      x.value = Math.min(Math.max(e.x, 0), width);
    })
    .onUpdate((e) => {
      x.value = Math.min(Math.max(e.x, 0), width);
    });

  const clip = useAnimatedStyle(() => ({ width: x.value }));
  const handle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - 1.5 }] }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - 18 }] }));

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.slider, { width, height }]}>
        <Image source={{ uri: photoUri(after) }} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Animated.View style={[styles.clip, clip]}>
          <Image source={{ uri: photoUri(before) }} style={{ width, height }} contentFit="cover" />
        </Animated.View>
        <Animated.View style={[styles.handle, { height }, handle]} />
        <Animated.View style={[styles.knob, { top: height / 2 - 18 }, knob]}>
          <ThemedText type="smallBold" style={styles.knobText}>
            ◂▸
          </ThemedText>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.backgroundElement }]}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && { backgroundColor: Accent.primary }]}>
            <ThemedText type="smallBold" style={selected ? { color: '#fff' } : { color: theme.textSecondary }}>
              {o.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  segmented: { flexDirection: 'row', padding: Spacing.one, borderRadius: 999 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two, borderRadius: 999 },
  side: { flexDirection: 'row', gap: Spacing.two },
  sideCol: { flex: 1, gap: Spacing.half },
  sideImage: { width: '100%', borderRadius: Spacing.three, marginBottom: Spacing.one },
  slider: { borderRadius: Spacing.four, overflow: 'hidden', alignSelf: 'center' },
  clip: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  handle: { position: 'absolute', left: 0, top: 0, width: 3, backgroundColor: '#fff' },
  knob: {
    position: 'absolute',
    left: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Accent.primary,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobText: { color: '#fff', fontSize: 12, lineHeight: 16 },
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.four },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strip: { gap: Spacing.two, paddingBottom: Spacing.two },
  stripImage: { width: 72, height: 96, borderRadius: Spacing.two },
});
