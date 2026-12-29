import { z } from 'zod';
import { hasLength, optional } from '../utils/validate.js';

export const ATTACHMENT_KINDS = [
  'image',
  'video',
  'voice',
  'circle',
  'file',
] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

const pixels = optional(z.number().int().min(1).max(50_000));

const MAX_PARTS = 100;
const part = z.object({
  /** Сколько байт файла занимает */
  size: z.number().int().min(1),
  duration: z.number().min(0).max(86_400),
});

/** Описание файла. Клиент присылает его в заголовке, а в теле идёт сам файл. */
export const attachmentSchema = z.object({
  kind: z.enum(ATTACHMENT_KINDS),
  name: z.string().refine(hasLength(1, 255), 'Имя файла: от 1 до 255 символов'),
  type: z.string().max(100),
  /** Размер кадра: клиент заранее оставит под него место в ленте */
  width: pixels,
  height: pixels,
  /** Длительность в секундах */
  duration: optional(z.number().min(0).max(86_400)),
  /** Громкость голосового по времени, от 0 до 100 */
  waveform: optional(z.array(z.number().int().min(0).max(100)).max(100)),
  /** Кружок, в котором переворачивали камеру: видео лежат в файле подряд */
  parts: optional(z.array(part).min(2).max(MAX_PARTS)),
});

export type AttachmentInfo = z.output<typeof attachmentSchema>;

/** Файл, как его видят участники диалога. */
export interface AttachmentView extends AttachmentInfo {
  size: number;
  /** Путь на этом же сервере */
  url: string;
}
