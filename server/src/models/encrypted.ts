import type { Model } from 'sequelize';
import type { AttachmentView } from '../schemas/attachments.schema.js';
import type { Cipher } from '../utils/cipher.js';

/** Описание файла в базе: открыто только то, по чему база ищет. */
export interface SealedView extends Pick<
  AttachmentView,
  'kind' | 'size' | 'url'
> {
  /** Имя файла и всё остальное */
  sealed: string;
}

export const sealView = (
  cipher: Cipher,
  { kind, size, url, ...rest }: AttachmentView,
): SealedView => ({
  kind,
  size,
  url,
  sealed: cipher.encrypt(JSON.stringify(rest)),
});

const openView = (
  cipher: Cipher,
  { sealed, ...open }: SealedView,
): AttachmentView => ({
  ...(JSON.parse(cipher.decrypt(sealed)) as Pick<
    AttachmentView,
    'name' | 'type'
  >),
  ...open,
});

/** Поле, которое в коде открыто, а в базе зашифровано. */
export const encryptedText = (cipher: Cipher, field: string) => ({
  get(this: Model): string | null | undefined {
    const stored = this.getDataValue(field) as string | null | undefined;
    return stored && cipher.decrypt(stored);
  },
  set(this: Model, text: string | null) {
    this.setDataValue(field, text === null ? null : cipher.encrypt(text));
  },
});

export const encryptedJson = (cipher: Cipher, field: string) => ({
  get(this: Model): unknown {
    const stored = this.getDataValue(field) as string | null | undefined;
    return stored && JSON.parse(cipher.decrypt(stored));
  },
  set(this: Model, value: unknown) {
    this.setDataValue(field, value && cipher.encrypt(JSON.stringify(value)));
  },
});

export const encryptedView = (cipher: Cipher, field: string) => ({
  get(this: Model): AttachmentView | null | undefined {
    const stored = this.getDataValue(field) as SealedView | null | undefined;
    return stored && openView(cipher, stored);
  },
  set(this: Model, view: AttachmentView | null) {
    this.setDataValue(field, view && sealView(cipher, view));
  },
});
