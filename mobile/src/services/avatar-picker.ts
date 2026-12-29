import { t } from '@chat/shared';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const SIZE = 512;

/** Человек сам вырезает квадрат. null, если передумал. */
export async function pickAvatar(): Promise<Blob | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
  });
  const picked = result.canceled ? undefined : result.assets[0];
  if (!picked) return null;
  try {
    return await shrink(picked.uri);
  } catch (error) {
    throw new Error(
      t('Не получилось открыть файл. Подойдёт JPEG, PNG или WebP'),
      { cause: error },
    );
  }
}

/** Середина картинки, не больше 512 на 512: сервер хранит уже готовое фото. */
async function shrink(uri: string): Promise<Blob> {
  const { width, height } =
    await ImageManipulator.manipulate(uri).renderAsync();
  const side = Math.min(width, height);
  const size = Math.min(SIZE, side);
  const image = await ImageManipulator.manipulate(uri)
    .crop({
      originX: Math.floor((width - side) / 2),
      originY: Math.floor((height - side) / 2),
      width: side,
      height: side,
    })
    .resize({ width: size, height: size })
    .renderAsync();
  const saved = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.88,
  });
  return new File(saved.uri);
}
