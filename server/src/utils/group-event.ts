/** Что случилось с группой. Лежит в ленте вместе с сообщениями. */
export interface GroupEvent {
  type:
    | 'created'
    | 'renamed'
    | 'photo'
    | 'photo-removed'
    | 'added'
    | 'removed'
    | 'left';
  /** Кто это сделал. Все имена такие, какими были в тот момент */
  actor: string;
  /** Кого добавили или исключили */
  people?: string[];
  /** Название группы */
  title?: string;
}

/**
 * То же словами: для приложений, которые о группах ещё не знают.
 * Новые составляют надпись сами, на языке человека.
 */
export function describeEvent({
  type,
  actor,
  people = [],
  title,
}: GroupEvent): string {
  const names = people.join(', ');
  return {
    created: `${actor} создал(а) группу «${title}»`,
    renamed: `${actor} изменил(а) название группы на «${title}»`,
    photo: `${actor} обновил(а) фото группы`,
    'photo-removed': `${actor} удалил(а) фото группы`,
    added: `${actor} добавил(а): ${names}`,
    removed: `${actor} исключил(а): ${names}`,
    left: `${actor} покинул(а) группу`,
  }[type];
}
