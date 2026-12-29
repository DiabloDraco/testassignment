import {
  type GestureResponderEvent,
  Keyboard,
  type ViewInstance,
} from 'react-native';

export interface Point {
  x: number;
  y: number;
}

/** Вдруг система не сообщит, что клавиатура закрылась */
const HIDE_TIMEOUT_MS = 600;
/** За это время экран занимает место клавиатуры */
const LAYOUT_MS = 50;

const topOf = (view: ViewInstance) =>
  new Promise<number>((resolve) => view.measureInWindow((_x, y) => resolve(y)));

function hideKeyboard(): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      subscription.remove();
      setTimeout(resolve, LAYOUT_MS);
    };
    const timer = setTimeout(finish, HIDE_TIMEOUT_MS);
    const subscription = Keyboard.addListener('keyboardDidHide', finish);
    Keyboard.dismiss();
  });
}

/**
 * Где открыть меню. Окно меню закрывает клавиатуру, и всё под ним съезжает
 * вниз. Поэтому сначала закрываем её сами и сдвигаем точку вслед за тем, на что нажали.
 */
export async function menuPoint(
  { nativeEvent: { pageX, pageY } }: GestureResponderEvent,
  pressed: ViewInstance | null,
): Promise<Point> {
  if (!pressed || !Keyboard.isVisible()) return { x: pageX, y: pageY };
  const before = await topOf(pressed);
  await hideKeyboard();
  const after = await topOf(pressed);
  return { x: pageX, y: pageY + after - before };
}
