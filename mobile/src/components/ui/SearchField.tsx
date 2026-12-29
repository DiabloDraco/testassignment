import type { Ref } from 'react';
import {
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { Icon } from './icons';
import { IconButton } from './IconButton';
import { FONT, MAX_FONT_SCALE } from './Label';

interface Props extends TextInputProps {
  ref?: Ref<TextInputInstance>;
  value: string;
  onChangeText: (value: string) => void;
}

export function SearchField({ value, onChangeText, ...input }: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.search}>
      <Icon name="search" size={20} color={colors.hint} />
      <TextInput
        {...input}
        value={value}
        onChangeText={onChangeText}
        placeholder={t('Найти человека')}
        placeholderTextColor={colors.hint}
        accessibilityLabel={t('Найти человека по имени или логину')}
        autoCapitalize="none"
        autoCorrect={false}
        cursorColor={colors.accent}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={styles.input}
      />
      {value !== '' && (
        <IconButton
          icon="close"
          label={t('Закрыть')}
          onPress={() => onChangeText('')}
        />
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  search: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    borderRadius: 22,
    backgroundColor: colors.hover,
  },
  input: {
    flex: 1,
    height: 44,
    paddingVertical: 0,
    paddingHorizontal: 10,
    fontFamily: FONT,
    fontSize: 16,
    color: colors.text,
  },
}));
