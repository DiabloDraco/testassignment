import { type ReactNode, useEffect, useState } from 'react';
import { Animated, TextInput, type TextInputProps, View } from 'react-native';
import { createStyles, useColors } from '@/theme/use-theme';
import { FONT, Label, MAX_FONT_SCALE } from './Label';

interface Props extends TextInputProps {
  label: string;
  hint?: string;
  /** Кнопка внутри поля справа */
  action?: ReactNode;
}

const RAISE_MS = 150;

/** Поле с подписью, которая поднимается на рамку, когда в нём есть текст. */
export function TextField({ label, hint, action, style, ...input }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const raised = focused || Boolean(input.value);
  const [lift] = useState(() => new Animated.Value(raised ? 1 : 0));

  useEffect(() => {
    Animated.timing(lift, {
      toValue: raised ? 1 : 0,
      duration: RAISE_MS,
      useNativeDriver: false,
    }).start();
  }, [lift, raised]);

  return (
    <View style={styles.field}>
      <View style={[styles.box, focused && styles.boxFocused]}>
        <TextInput
          {...input}
          accessibilityLabel={label}
          accessibilityHint={hint}
          cursorColor={colors.accent}
          selectionColor={`${colors.accent}55`}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          onFocus={(event) => {
            setFocused(true);
            input.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            input.onBlur?.(event);
          }}
          style={[styles.input, style]}
        />
        {action}
        <Animated.Text
          importantForAccessibility="no"
          maxFontSizeMultiplier={1}
          numberOfLines={1}
          pointerEvents="none"
          style={[
            styles.label,
            {
              color: focused ? colors.accent : colors.hint,
              top: lift.interpolate({
                inputRange: [0, 1],
                outputRange: [16, -9],
              }),
              fontSize: lift.interpolate({
                inputRange: [0, 1],
                outputRange: [16, 12],
              }),
            },
          ]}
        >
          {label}
        </Animated.Text>
      </View>
      {hint && (
        <Label size={13} color={colors.hint} style={styles.hint}>
          {hint}
        </Label>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  field: { marginBottom: 20 },
  // Толщина рамки не меняется, поэтому текст не сдвигается
  box: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 10,
    paddingRight: 4,
  },
  boxFocused: { borderColor: colors.accent },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontFamily: FONT,
    fontSize: 16,
    color: colors.text,
  },
  label: {
    position: 'absolute',
    left: 10,
    paddingHorizontal: 5,
    fontFamily: FONT,
    backgroundColor: colors.paper,
  },
  hint: { marginTop: 6, marginHorizontal: 16 },
}));
