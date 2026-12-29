import {
  type AttachmentDraft,
  type AttachmentInfo,
  MAX_ATTACHMENT_BYTES,
  t,
} from '@chat/shared';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_FILES = 20;
/** Столько iPhone убирает с экрана окно выбора */
const PICKER_CLOSE_MS = 600;

export interface PreparedFiles {
  drafts: AttachmentDraft[];
  error: string | null;
}

interface PickedFile {
  uri: string;
  info: AttachmentInfo;
}

/** Файл с телефона. Сетевой слой читает его с диска сам, в память не грузит. */
export function createDraft(
  uri: string,
  info: AttachmentInfo,
): AttachmentDraft {
  const file = new File(uri);
  return {
    info,
    file: { uri, size: file.size, type: info.type } as unknown as Blob,
    previewUrl: uri,
    release: () => {
      try {
        // Это копия в кеше приложения, а не сам файл человека
        file.delete();
      } catch {
        // Система могла очистить кеш раньше
      }
    },
  };
}

/**
 * Открывает системный выбор и ждёт, пока он уйдёт с экрана. Иначе iPhone молча
 * не покажет окно, в котором подписывают и отправляют выбранное.
 */
async function choose<T>(open: () => Promise<T>): Promise<T> {
  let result: T;
  try {
    result = await open();
  } catch (error) {
    throw new Error(t('Не удалось открыть выбор файлов. Попробуйте ещё раз'), {
      cause: error,
    });
  }
  if (Platform.OS === 'ios')
    await new Promise((resolve) => setTimeout(resolve, PICKER_CLOSE_MS));
  return result;
}

/** null, если человек передумал выбирать. */
export async function pickMedia(): Promise<PreparedFiles | null> {
  const result = await choose(() =>
    ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_FILES,
      // iPhone иначе отдаст HEIC и HEVC, а их открывают не везде
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    }),
  );
  return result.canceled ? null : prepare(result.assets.map(describeMedia));
}

export async function pickFiles(): Promise<PreparedFiles | null> {
  const result = await choose(() =>
    DocumentPicker.getDocumentAsync({
      multiple: true,
      copyToCacheDirectory: true,
    }),
  );
  if (result.canceled) return null;
  return prepare(
    result.assets.map(({ uri, name, mimeType }) => ({
      uri,
      info: {
        kind: 'file',
        name: name || t('файл'),
        type: mimeType ?? 'application/octet-stream',
      },
    })),
  );
}

function describeMedia({
  uri,
  mimeType = '',
  fileName,
  width,
  height,
  duration,
}: ImagePicker.ImagePickerAsset): PickedFile {
  const type = mimeType.toLowerCase();
  const name = fileName || uri.split('/').at(-1) || t('файл');
  // Незнакомый формат, например HEIC, сервер показывать не станет: шлём файлом
  if (!width || !height) return { uri, info: { kind: 'file', name, type } };
  const frame = { width: Math.round(width), height: Math.round(height) };
  if (IMAGE_TYPES.includes(type))
    return { uri, info: { kind: 'image', name, type, ...frame } };
  if (VIDEO_TYPES.includes(type)) {
    const seconds = duration ? { duration: duration / 1000 } : {};
    return { uri, info: { kind: 'video', name, type, ...frame, ...seconds } };
  }
  return { uri, info: { kind: 'file', name, type } };
}

/** Отсеивает пустые и слишком большие файлы. */
function prepare(files: PickedFile[]): PreparedFiles {
  const drafts = files.map(({ uri, info }) => createDraft(uri, info));
  const fits = ({ file }: AttachmentDraft) =>
    file.size > 0 && file.size <= MAX_ATTACHMENT_BYTES;
  const fitting = drafts.filter(fits);
  drafts.filter((draft) => !fits(draft)).forEach((draft) => draft.release());
  return {
    drafts: fitting,
    error:
      fitting.length < files.length
        ? t('Пустые файлы и файлы больше 50 МБ отправить нельзя')
        : null,
  };
}
