import { t } from '@chat/shared';

/**
 * Текст ошибки для человека. Свои ошибки уже переведены, а у ошибок телефона
 * есть code, и написаны они для разработчика.
 */
export const errorText = (reason: unknown): string =>
  reason instanceof Error && reason.name === 'Error' && !('code' in reason)
    ? reason.message
    : t('Что-то пошло не так');
