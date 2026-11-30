import Svg, { Circle, G, Polygon, Polyline } from 'react-native-svg';

type Props = {
  direction: 'down' | 'up';
  color: string;
  size?: number;
};

/** A filled circle with a zig-zag trend arrow. The "up" version is the "down" one flipped. */
export function TrendIcon({ direction, color, size = 28 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Circle cx={12} cy={12} r={12} fill={color} />
      <G transform={direction === 'up' ? 'translate(0 24) scale(1 -1)' : undefined}>
        {/*
          Scale the arrow up so it fills more of the badge, then shift it so the middle of its
          bounding box (about 11.84, 9.97 after scaling) lands on the circle's center (12, 12).
        */}
        <G transform="translate(-2.84 -0.97) scale(1.25)">
          <Polyline
            points="6.5,7 10.5,11 12.5,9 15.5,12"
            fill="none"
            stroke="#fff"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Polygon points="18,14.5 16.9,10 13.5,13.4" fill="#fff" />
        </G>
      </G>
    </Svg>
  );
}
