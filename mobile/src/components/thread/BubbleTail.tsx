import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface Props {
  mine: boolean;
  color: string;
}

/** Хвостик у последнего сообщения в стопке. */
export function BubbleTail({ mine, color }: Props) {
  return (
    <Svg
      width={9}
      height={17}
      viewBox="0 0 9 17"
      style={[styles.tail, mine ? styles.right : styles.left]}
    >
      <Path d="M0 0C1 8 4 13 8.5 15.5 9.5 16.2 9 17 8 17H0z" fill={color} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  tail: { position: 'absolute', bottom: 0 },
  // Доля точки внахлёст: иначе на стыке видна щель
  right: { right: -8.5 },
  left: { left: -8.5, transform: [{ scaleX: -1 }] },
});
