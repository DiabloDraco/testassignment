import { createContext, useContext } from 'react';
import type { GestureResponderEvent } from 'react-native';

type OpenMenu = (event: GestureResponderEvent) => void;

const MessageMenuContext = createContext<OpenMenu | undefined>(undefined);

export const MessageMenuProvider = MessageMenuContext.Provider;

/**
 * Открывает меню сообщения. Касание фото или кружка занято просмотром и до
 * пузыря не доходит, поэтому долгое нажатие они обрабатывают сами.
 * Вне переписки меню нет.
 */
export const useMessageMenuOpener = () => useContext(MessageMenuContext);
