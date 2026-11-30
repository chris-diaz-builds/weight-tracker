import { StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  Extrapolation,
  interpolate,
  LinearTransition,
  SlideOutLeft,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, CardShadow, Spacing } from '@/constants/theme';
import { formatDate, formatWeight, toUnit, useWeights } from '@/lib/weight-store';

export default function HistoryScreen() {
  const { entries, unit, removeEntry } = useWeights();

  // Newest first, each compared with the entry before it.
  const rows = entries.map((e, i) => ({ e, prev: i > 0 ? entries[i - 1] : null })).reverse();

  return (
    <Screen title="History" safeTop={false}>
      {rows.length === 0 ? (
        <ThemedText themeColor="textSecondary">No weigh-ins yet.</ThemedText>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Swipe left on an entry to delete it.
          </ThemedText>
          {rows.map(({ e, prev }) => {
            const diff = prev ? toUnit(e.kg - prev.kg, unit) : null;
            return (
              // The wrapper animates the row out when it's deleted and slides the rest up.
              <Animated.View
                key={e.id}
                style={styles.swipeWrapper}
                layout={LinearTransition.duration(220)}
                exiting={SlideOutLeft.duration(220)}>
                <ReanimatedSwipeable
                  friction={2}
                  overshootRight={false}
                  rightThreshold={72}
                  renderRightActions={(progress) => <DeleteAction progress={progress} />}
                  onSwipeableOpen={() => removeEntry(e.id)}>
                  {/* Padding keeps the card's shadow inside the swipeable's clipped area. */}
                  <View style={styles.shadowRoom}>
                    <ThemedView type="card" style={[styles.row, CardShadow]}>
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
                  </View>
                </ReanimatedSwipeable>
              </Animated.View>
            );
          })}
        </>
      )}
    </Screen>
  );
}

/** The red pane revealed behind a row as it's dragged left; fades and grows with the drag. */
function DeleteAction({ progress }: { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5, 1], [0, 0.7, 1], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.7, 1], Extrapolation.CLAMP) }],
  }));

  return (
    <View style={styles.action}>
      <Animated.View style={style}>
        <ThemedText type="smallBold" style={styles.actionText}>
          Delete
        </ThemedText>
      </Animated.View>
    </View>
  );
}

// Room for the card shadow (radius 10 + offset 2) so the swipeable doesn't clip it.
const SHADOW_ROOM = 14;

const styles = StyleSheet.create({
  // Cancels out shadowRoom so rows keep the same size and spacing as the other cards.
  swipeWrapper: { margin: -SHADOW_ROOM },
  shadowRoom: { padding: SHADOW_ROOM },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.four,
  },
  right: { alignItems: 'flex-end' },
  action: {
    width: 110,
    // Line up with the card itself, not the padded area around it.
    marginVertical: SHADOW_ROOM,
    marginRight: SHADOW_ROOM,
    marginLeft: Spacing.two,
    borderRadius: Spacing.four,
    backgroundColor: Accent.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { color: '#fff' },
});
