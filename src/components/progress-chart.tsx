import { Fragment, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, toUnit, type Entry, type Unit } from '@/lib/weight-store';

type Props = {
  /** Oldest to newest. */
  entries: Entry[];
  goalKg: number | null;
  unit: Unit;
  height?: number;
};

const PAD = { left: 8, right: 12, top: 18, bottom: 28 };

export function ProgressChart({ entries, goalKg, unit, height = 260 }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const values = entries.map((e) => toUnit(e.kg, unit));
  const goal = goalKg == null ? null : toUnit(goalKg, unit);
  const domain = goal == null ? values : [...values, goal];

  let lo = domain.length ? Math.min(...domain) : 0;
  let hi = domain.length ? Math.max(...domain) : 1;
  const pad = Math.max((hi - lo) * 0.15, 1);
  lo -= pad;
  hi += pad;

  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = height - PAD.top - PAD.bottom;
  const t0 = entries.length ? new Date(entries[0].date).getTime() : 0;
  const t1 = entries.length ? new Date(entries[entries.length - 1].date).getTime() : 1;

  const x = (iso: string) =>
    entries.length < 2
      ? PAD.left + plotW / 2
      : PAD.left + ((new Date(iso).getTime() - t0) / Math.max(t1 - t0, 1)) * plotW;
  const y = (v: number) => PAD.top + ((hi - v) / (hi - lo)) * plotH;

  const ticks = [0, 1, 2].map((i) => lo + ((hi - lo) * (i + 0.5)) / 3);
  const path = entries.map((e, i) => `${i ? 'L' : 'M'}${x(e.date)} ${y(values[i])}`).join(' ');
  const last = entries[entries.length - 1];

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <Fragment key={t}>
              <Line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke={theme.backgroundSelected}
                strokeWidth={1}
              />
              <SvgText x={PAD.left} y={y(t) - 5} fontSize={12} fill={theme.textSecondary}>
                {Math.round(t)}
              </SvgText>
            </Fragment>
          ))}

          {goal != null && (
            <Line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(goal)}
              y2={y(goal)}
              stroke={Accent.success}
              strokeWidth={2}
              strokeDasharray="6 5"
            />
          )}

          {entries.length > 1 && (
            <Path
              d={path}
              stroke={Accent.primary}
              strokeWidth={3}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {last && (
            <Circle cx={x(last.date)} cy={y(values[values.length - 1])} r={6} fill={Accent.primary} />
          )}

          {entries.length > 0 && (
            <>
              <SvgText x={PAD.left} y={height - 8} fontSize={12} fill={theme.textSecondary}>
                {formatDate(entries[0].date)}
              </SvgText>
              {entries.length > 1 && (
                <SvgText
                  x={width - PAD.right}
                  y={height - 8}
                  fontSize={12}
                  textAnchor="end"
                  fill={theme.textSecondary}>
                  {formatDate(last.date)}
                </SvgText>
              )}
            </>
          )}
        </Svg>
      )}
    </View>
  );
}
