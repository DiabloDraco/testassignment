import type { File } from 'expo-file-system';
import { FileMode } from 'expo-file-system';

const CHUNK_BYTES = 1024 * 1024;

/**
 * Пишет файлы один за другим в уже созданный файл.
 * Порциями: в память видео может не поместиться.
 */
export async function copyFiles(sources: File[], to: File): Promise<void> {
  const target = to.open(FileMode.Truncate);
  try {
    for (const from of sources) {
      const source = from.open(FileMode.ReadOnly);
      try {
        for (let left = from.size; left > 0; left -= CHUNK_BYTES) {
          await target.writeBytes(
            await source.readBytes(Math.min(left, CHUNK_BYTES)),
          );
        }
      } finally {
        source.close();
      }
    }
  } finally {
    target.close();
  }
}
