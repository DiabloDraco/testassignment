import Svg, { Path } from 'react-native-svg';
import { useT } from '@/stores/settings-store';

interface Props {
  read: boolean;
  color: string;
}

export function Ticks({ read, color }: Props) {
  const t = useT();
  return (
    <Svg
      width={18}
      height={12}
      viewBox="0 0 18 12"
      accessible
      accessibilityLabel={read ? t('Прочитано') : t('Доставлено')}
    >
      <Path
        d={
          read
            ? 'M1 6.5l3.5 3.5L11 2.5M8.5 9l1 1L16 2.5'
            : 'M1 6.5l3.5 3.5L11 2.5'
        }
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
