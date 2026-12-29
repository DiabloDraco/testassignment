import { type Attachment, t } from '@chat/shared';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform, Share } from 'react-native';
import SaveAs from '../../modules/save-as';
import { copyFiles } from '@/utils/copy-file';
import { attachmentSource } from './attachment-source';

const DEFAULT_TYPE = 'application/octet-stream';

/** Имя прислал собеседник: путь из него делать нельзя. */
const safeName = (name: string) =>
  name
    // eslint-disable-next-line no-control-regex
    .replace(/[/\\:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/^\.+/, '_')
    .slice(-120) || t('файл');

/** Кладёт файл в кеш приложения. Скачанный раньше второй раз не качает. */
async function fetchToCache(attachment: Attachment): Promise<File> {
  const { uri, headers } = attachmentSource(attachment);
  if (!headers) return new File(uri);
  const folder = new Directory(
    Paths.cache,
    'attachments',
    attachment.url.replace(/\W/g, '_'),
  );
  folder.create({ intermediates: true, idempotent: true });
  const file = new File(folder, safeName(attachment.name));
  if (file.exists && file.size === attachment.size) return file;
  try {
    return await File.downloadFileAsync(uri, file, {
      headers,
      idempotent: true,
    });
  } catch (error) {
    throw new Error(t('Не удалось скачать файл'), { cause: error });
  }
}

/** Открывает файл в подходящем приложении на телефоне. */
export async function openAttachment(attachment: Attachment): Promise<void> {
  const file = await fetchToCache(attachment);
  try {
    await file.preview({
      title: attachment.name,
      mimeType: attachment.type || undefined,
    });
  } catch (error) {
    throw new Error(t('На телефоне нет приложения для такого файла'), {
      cause: error,
    });
  }
}

/** Спрашивает у человека, куда сохранить. false, если он передумал. */
export async function saveAttachment(attachment: Attachment): Promise<boolean> {
  if (Platform.OS === 'ios') return share(attachment);
  const target = await pickTarget(
    safeName(attachment.name),
    attachment.type.split(';')[0] || DEFAULT_TYPE,
  );
  if (!target) return false;
  const file = await fetchToCache(attachment);
  try {
    await copyFiles([file], target);
  } catch (error) {
    throw new Error(t('Не удалось сохранить файл'), { cause: error });
  }
  return true;
}

/** На iPhone файл сохраняют через «Поделиться»: в «Файлы» или в «Фото». */
async function share(attachment: Attachment): Promise<boolean> {
  const file = await fetchToCache(attachment);
  const { action } = await Share.share({ url: file.uri });
  return action === Share.sharedAction;
}

/** Новый пустой файл там, где укажет человек. null, если он передумал. */
async function pickTarget(name: string, type: string): Promise<File | null> {
  if (SaveAs) {
    const uri = await SaveAs.pickAsync(name, type);
    return uri ? new File(uri) : null;
  }
  // Expo Go: своего модуля в нём нет, поэтому выбирают папку, а не имя файла
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return null;
  }
  return folder.createFile(name, type);
}
