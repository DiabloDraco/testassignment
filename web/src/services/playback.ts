let current: HTMLMediaElement | null = null;

/** Одновременно звучит только одно сообщение, голосовое или кружок. */
export function playAlone(element: HTMLMediaElement): Promise<void> {
  if (current !== element) current?.pause();
  current = element;
  return element.play();
}
