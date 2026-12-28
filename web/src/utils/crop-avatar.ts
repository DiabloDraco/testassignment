import { t } from '@chat/shared';
const SIZE = 512;

/** Вырезает квадрат из середины и сжимает: сервер хранит уже готовое фото. */
export async function cropAvatar(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error(
      t('Не получилось открыть файл. Подойдёт JPEG, PNG или WebP'),
    );
  });
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(SIZE, side);
  const context = canvas.getContext('2d')!;
  // В JPEG нет прозрачности: без подложки прозрачный фон стал бы чёрным
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error(t('Не получилось сжать фото'))),
      'image/jpeg',
      0.88,
    ),
  );
}
