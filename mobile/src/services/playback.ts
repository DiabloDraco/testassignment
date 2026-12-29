import { Platform } from 'react-native';
import { listenMode } from './audio-mode';

interface Player {
  play: () => void;
  pause: () => void;
}

let current: Player | null = null;

/** Одновременно звучит только одно сообщение, голосовое или кружок. */
export function playAlone(player: Player): void {
  if (current !== player) silence();
  current = player;
  if (Platform.OS !== 'ios') return player.play();
  // После записи iPhone может остаться в режиме разговора: звук там тихий
  void listenMode().then(() => {
    if (current === player) player.play();
  });
}

/** Плеер убрали с экрана: управлять им больше нельзя. */
export function forgetPlayer(player: Player): void {
  if (current === player) current = null;
}

/** Начинается запись: своё же голосовое в неё попасть не должно. */
export function silence(): void {
  const player = current;
  current = null;
  player?.pause();
}
